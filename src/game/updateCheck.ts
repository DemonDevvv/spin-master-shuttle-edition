export const LOCAL_VERSION_CODE = 10;
export const LOCAL_VERSION_NAME = '6.1.0';

const REPO_OWNER = 'DemonDevvv';
const REPO_NAME = 'spin-master-shuttle-edition';
const WORKFLOW_FILE = 'build-apk-exe.yml';

// Build metadata injected automatically by GitHub Actions when packaging APK/EXE/OTA.
const rawRunNum = Number(import.meta.env?.VITE_BUILD_RUN_NUMBER ?? 0);
export const LOCAL_RUN_NUMBER = Number.isFinite(rawRunNum) && rawRunNum > 0 ? Math.floor(rawRunNum) : 0;

// Public raw manifest served directly from the auto-published `ota` branch (no login required).
export const OTA_MANIFEST_URL = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/ota/ota.json`;
// Stable alias is published alongside every numbered OTA archive. It lets older
// installations recover if a numbered archive was pruned or its URL was malformed.
export const OTA_FALLBACK_ZIP_URL = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/ota/dist.zip`;

// Secondary fallback metadata from `main/version.json`.
export const VERSION_CHECK_URL = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/main/version.json`;

// GitHub Actions API endpoint for latest successful APK & EXE workflow run.
export const ACTIONS_RUNS_URL = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/actions/workflows/${WORKFLOW_FILE}/runs?status=success&per_page=3`;

export const DEFAULT_DOWNLOAD_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}/actions/workflows/${WORKFLOW_FILE}`;

export interface RemoteVersionInfo {
  versionCode: number;
  versionName: string;
  title: string;
  notes: string;
  downloadUrl: string;
  otaZipUrl?: string;
  otaChecksum?: string;
  artifacts?: string[]; // e.g. ['OTA'] or ['APK', 'EXE']
  runNumber?: number;
}

interface CapacitorUpdaterPlugin {
  notifyAppReady?: () => Promise<unknown>;
  download?: (options: { url: string; version: string; checksum: string }) => Promise<{ id: string; version?: string }>;
  set?: (options: { id: string }) => Promise<unknown>;
}

interface WindowWithCapacitor extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      CapacitorUpdater?: CapacitorUpdaterPlugin;
    };
  };
}

interface OtaManifest {
  versionCode?: number;
  versionName?: string;
  runNumber?: number;
  title?: string;
  notes?: string;
  zipUrl?: string;
  checksum?: string;
}

interface GitHubWorkflowRun {
  id: number;
  run_number: number;
  html_url: string;
  head_commit?: { message?: string };
}

interface GitHubArtifact {
  name: string;
  expired: boolean;
}

function isSafeHttpUrl(url: unknown): url is string {
  return typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'));
}

/** Accept only the repository's published OTA ZIPs; discard punctuation accidentally
 * appended by older error/manifest formatting before handing a URL to Capacitor. */
function normalizeOtaZipUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cleaned = value.trim().replace(/[.)\]]+$/, '');
  try {
    const url = new URL(cleaned);
    const expectedPrefix = '/DemonDevvv/spin-master-shuttle-edition/ota/';
    const fileName = url.pathname.startsWith(expectedPrefix) ? url.pathname.slice(expectedPrefix.length) : '';
    const validFile = fileName === 'dist.zip' || /^dist-b\d+\.zip$/.test(fileName);
    if (url.protocol !== 'https:' || url.hostname !== 'raw.githubusercontent.com') return undefined;
    if (url.search || url.hash || !validFile) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}
function getUpdaterPlugin(): CapacitorUpdaterPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as WindowWithCapacitor).Capacitor;
  const plugin = cap?.Plugins?.CapacitorUpdater;
  if (!plugin || typeof plugin.download !== 'function' || typeof plugin.set !== 'function') {
    return null;
  }
  return plugin;
}

/** True when running inside the Capacitor Android APK with the OTA updater plugin loaded. */
export function isOtaSupported(): boolean {
  return getUpdaterPlugin() !== null;
}

/** Confirms to the native CapacitorUpdater plugin that the current bundle started cleanly. */
export function notifyOtaAppReady(): void {
  const plugin = getUpdaterPlugin();
  if (plugin && typeof plugin.notifyAppReady === 'function') {
    plugin.notifyAppReady().catch(() => {
      // Ignore silently on non-native environments
    });
  }
}

function normalizeSha256(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const clean = value.trim().toLowerCase();
  return /^[a-f0-9]{64}$/.test(clean) ? clean : undefined;
}

/** Extracts a readable error string from Capacitor/JS errors. */
export function formatUpdateError(err: unknown): string {
  if (err && typeof err === 'object') {
    const rec = err as { message?: unknown; code?: unknown };
    if (typeof rec.message === 'string' && rec.message.trim()) {
      const code = typeof rec.code === 'string' && rec.code.trim() ? ` [${rec.code.trim()}]` : '';
      return `${rec.message.trim()}${code}`.slice(0, 220);
    }
  }
  if (typeof err === 'string' && err.trim()) {
    return err.trim().slice(0, 220);
  }
  return 'Error desconocido';
}

/** Downloads and applies the OTA zip directly inside the Android APK and reloads the app. */
export async function applyOtaUpdate(info: RemoteVersionInfo): Promise<void> {
  const plugin = getUpdaterPlugin();
  if (!plugin?.download || !plugin?.set) {
    throw new Error('OTA no disponible en este dispositivo.');
  }
  const checksum = normalizeSha256(info.otaChecksum);
  if (!checksum) {
    throw new Error('Manifiesto OTA sin checksum SHA-256 válido.');
  }
  const versionTag = info.runNumber ? `${info.versionName}-b${info.runNumber}` : `${info.versionName}-c${info.versionCode}`;
  const primaryUrl = normalizeOtaZipUrl(info.otaZipUrl);
  const urls = [...new Set([primaryUrl, OTA_FALLBACK_ZIP_URL].filter((url): url is string => Boolean(url)))];
  if (urls.length === 0) throw new Error('El manifiesto no contiene una URL OTA válida.');
  let bundle: { id: string; version?: string } | undefined;
  let lastError: unknown;
  for (const url of urls) {
    try {
      bundle = await plugin.download({ url, version: versionTag, checksum });
      if (bundle?.id) break;
    } catch (err) {
      lastError = err;
    }
  }
  if (!bundle?.id) {
    throw new Error(`Descarga: ${formatUpdateError(lastError ?? 'No se pudo descargar el paquete OTA')}`);
  }
  if (!bundle?.id) {
    throw new Error('Descarga incompleta (sin id de paquete).');
  }
  try {
    await plugin.set({ id: bundle.id });
  } catch (err) {
    throw new Error(`Instalación: ${formatUpdateError(err)}`);
  }
}

async function fetchOtaManifest(signal: AbortSignal): Promise<OtaManifest | null> {
  const res = await fetch(OTA_MANIFEST_URL, {
    cache: 'no-store',
    signal,
  });
  if (!res.ok) return null;
  const data = (await res.json()) as OtaManifest;
  if (!data || !normalizeOtaZipUrl(data.zipUrl)) return null;
  data.zipUrl = normalizeOtaZipUrl(data.zipUrl);
  return data;
}

async function fetchLatestActionsBuild(
  signal: AbortSignal
): Promise<{ run: GitHubWorkflowRun; artifacts: string[] } | null> {
  const res = await fetch(ACTIONS_RUNS_URL, {
    cache: 'no-store',
    signal,
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) return null;

  const json = (await res.json()) as { workflow_runs?: GitHubWorkflowRun[] };
  const runs = Array.isArray(json.workflow_runs) ? json.workflow_runs : [];

  for (const run of runs) {
    if (!run?.id || !run?.run_number || !isSafeHttpUrl(run.html_url)) continue;
    const artRes = await fetch(
      `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/actions/runs/${run.id}/artifacts`,
      {
        cache: 'no-store',
        signal,
        headers: { Accept: 'application/vnd.github+json' },
      }
    );
    if (!artRes.ok) continue;
    const artJson = (await artRes.json()) as { artifacts?: GitHubArtifact[] };
    const active = (Array.isArray(artJson.artifacts) ? artJson.artifacts : []).filter((a) => !a.expired);
    const labels: string[] = [];
    if (active.some((a) => /apk/i.test(a.name))) labels.push('APK');
    if (active.some((a) => /exe/i.test(a.name))) labels.push('EXE');
    if (labels.length > 0) return { run, artifacts: labels };
  }
  return null;
}

async function fetchRemoteVersionJson(signal: AbortSignal): Promise<RemoteVersionInfo | null> {
  const res = await fetch(VERSION_CHECK_URL, {
    cache: 'no-store',
    signal,
  });
  if (!res.ok) return null;
  const data = (await res.json()) as Partial<RemoteVersionInfo>;
  const remoteCode = typeof data?.versionCode === 'number' && Number.isFinite(data.versionCode) ? data.versionCode : 0;
  if (remoteCode <= 0) return null;

  return {
    versionCode: remoteCode,
    versionName:
      typeof data.versionName === 'string' && data.versionName.trim() ? data.versionName.trim() : `${remoteCode}.0.0`,
    title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : 'Actualización disponible',
    notes: typeof data.notes === 'string' ? data.notes.trim() : '',
    downloadUrl: isSafeHttpUrl(data.downloadUrl) ? data.downloadUrl : DEFAULT_DOWNLOAD_URL,
  };
}

export async function checkForUpdate(timeoutMs = 2000): Promise<RemoteVersionInfo | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const [otaResult, actionsResult, versionResult] = await Promise.allSettled([
      fetchOtaManifest(controller.signal),
      fetchLatestActionsBuild(controller.signal),
      fetchRemoteVersionJson(controller.signal),
    ]);

    const ota = otaResult.status === 'fulfilled' ? otaResult.value : null;
    const latestBuild = actionsResult.status === 'fulfilled' ? actionsResult.value : null;
    const remoteMeta = versionResult.status === 'fulfilled' ? versionResult.value : null;

    // 1) Preferred: direct OTA bundle manifest pushed to the `ota` branch (no GitHub login needed)
    if (ota && typeof ota.runNumber === 'number' && ota.runNumber > 0) {
      // A newer workflow run is not enough: the OTA branch can briefly contain
      // an older bundle while a release build is still running. Never install it
      // over a newer version.json release.
      const otaIsNewer =
        typeof ota.versionCode === 'number'
          ? ota.versionCode > LOCAL_VERSION_CODE
          : LOCAL_RUN_NUMBER > 0 && ota.runNumber > LOCAL_RUN_NUMBER;
      if (otaIsNewer) {
        const noteLine = (ota.notes ?? '').split('\n')[0].trim();
        return {
          versionCode: typeof ota.versionCode === 'number' ? ota.versionCode : LOCAL_VERSION_CODE,
          versionName: ota.versionName?.trim() || LOCAL_VERSION_NAME,
          title: ota.title?.trim() || 'Actualización disponible',
          notes: noteLine || 'Nueva versión lista para instalar en la app.',
          downloadUrl: latestBuild?.run.html_url ?? DEFAULT_DOWNLOAD_URL,
          otaZipUrl: ota.zipUrl,
          otaChecksum: normalizeSha256(ota.checksum),
          artifacts: isOtaSupported() ? ['OTA'] : latestBuild?.artifacts ?? ['OTA'],
          runNumber: ota.runNumber,
        };
      }
    }

    // 2) Fallback: newer Actions build without OTA manifest
    if (
      LOCAL_RUN_NUMBER > 0 &&
      latestBuild &&
      latestBuild.run.run_number > LOCAL_RUN_NUMBER &&
      (!remoteMeta || remoteMeta.versionCode <= LOCAL_VERSION_CODE)
    ) {
      const commitLine = (latestBuild.run.head_commit?.message ?? '').split('\n')[0].trim();
      return {
        versionCode: remoteMeta && remoteMeta.versionCode > LOCAL_VERSION_CODE ? remoteMeta.versionCode : LOCAL_VERSION_CODE,
        versionName: remoteMeta && remoteMeta.versionCode > LOCAL_VERSION_CODE ? remoteMeta.versionName : LOCAL_VERSION_NAME,
        title: 'Actualización disponible',
        notes: commitLine || 'Nueva compilación lista para descargar.',
        downloadUrl: latestBuild.run.html_url,
        artifacts: latestBuild.artifacts,
        runNumber: latestBuild.run.run_number,
      };
    }

    // 3) Fallback: version.json check
    if (remoteMeta && remoteMeta.versionCode > LOCAL_VERSION_CODE) {
      return {
        ...remoteMeta,
        downloadUrl:
          ota && ota.versionCode === remoteMeta.versionCode
            ? latestBuild?.run.html_url ?? remoteMeta.downloadUrl ?? DEFAULT_DOWNLOAD_URL
            : remoteMeta.downloadUrl ?? DEFAULT_DOWNLOAD_URL,
        otaZipUrl: ota && ota.versionCode === remoteMeta.versionCode ? ota.zipUrl : undefined,
        otaChecksum: ota && ota.versionCode === remoteMeta.versionCode ? normalizeSha256(ota.checksum) : undefined,
        artifacts:
          ota && ota.versionCode === remoteMeta.versionCode
            ? (isOtaSupported() ? ['OTA'] : latestBuild?.artifacts)
            : undefined,
        runNumber: ota && ota.versionCode === remoteMeta.versionCode ? ota.runNumber : latestBuild?.run.run_number,
      };
    }

    return null;
  } catch {
    // Offline mode or timeout: fail silently without slowing down boot
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}
