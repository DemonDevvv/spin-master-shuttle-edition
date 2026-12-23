export const LOCAL_VERSION_CODE = 11;
export const LOCAL_VERSION_NAME = '6.2.0';

const REPO_OWNER = 'DemonDevvv';
const REPO_NAME = 'spin-master-shuttle-edition';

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
export interface RemoteVersionInfo {
  versionCode: number;
  versionName: string;
  title: string;
  notes: string;
  otaZipUrl?: string;
  otaChecksum?: string;
  artifacts?: string[]; // e.g. ['OTA']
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


async function fetchRemoteVersionJson(signal: AbortSignal): Promise<{ versionCode: number; notes: string } | null> {
  const res = await fetch(VERSION_CHECK_URL, { cache: 'no-store', signal });
  if (!res.ok) return null;
  const data = (await res.json()) as { versionCode?: unknown; notes?: unknown };
  const versionCode = typeof data.versionCode === 'number' && Number.isFinite(data.versionCode) ? data.versionCode : 0;
  if (versionCode <= 0) return null;
  return { versionCode, notes: typeof data.notes === 'string' ? data.notes.trim() : '' };
}

export async function checkForUpdate(timeoutMs = 3500): Promise<RemoteVersionInfo | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const [otaResult, versionResult] = await Promise.allSettled([
      fetchOtaManifest(controller.signal),
      fetchRemoteVersionJson(controller.signal),
    ]);
    const ota = otaResult.status === 'fulfilled' ? otaResult.value : null;
    const remoteMeta = versionResult.status === 'fulfilled' ? versionResult.value : null;
    if (!ota || typeof ota.versionCode !== 'number' || ota.versionCode <= LOCAL_VERSION_CODE) return null;
    if (remoteMeta && remoteMeta.versionCode !== ota.versionCode) return null;
    const checksum = normalizeSha256(ota.checksum);
    const zipUrl = normalizeOtaZipUrl(ota.zipUrl);
    if (!checksum || !zipUrl) return null;
    return {
      versionCode: ota.versionCode,
      versionName: ota.versionName?.trim() || `${ota.versionCode}.0.0`,
      title: ota.title?.trim() || 'Actualización disponible',
      notes: (ota.notes ?? remoteMeta?.notes ?? '').split('\\n')[0].trim() || 'Nueva versión lista para instalar.',
      otaZipUrl: zipUrl,
      otaChecksum: checksum,
      artifacts: isOtaSupported() ? ['OTA'] : [],
      runNumber: typeof ota.runNumber === 'number' ? ota.runNumber : undefined,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}
