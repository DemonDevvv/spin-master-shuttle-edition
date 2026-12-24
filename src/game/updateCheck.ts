export const LOCAL_VERSION_CODE = 12;
export const LOCAL_VERSION_NAME = '6.3.0';

const REPO_OWNER = 'DemonDevvv';
const REPO_NAME = 'spin-master-shuttle-edition';

// Build metadata injected automatically by GitHub Actions when packaging APK/EXE/OTA.
const rawRunNum = Number(import.meta.env?.VITE_BUILD_RUN_NUMBER ?? 0);
export const LOCAL_RUN_NUMBER = Number.isFinite(rawRunNum) && rawRunNum > 0 ? Math.floor(rawRunNum) : 0;

// Public raw manifest and stable fallback archive served directly from the `ota` branch (no login required).
export const OTA_MANIFEST_URL = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/ota/ota.json`;
export const OTA_FALLBACK_ZIP_URL = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/ota/dist.zip`;

// Secondary fallback metadata from `main/version.json`.
export const VERSION_CHECK_URL = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/main/version.json`;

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

function isOfficialOtaZipUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    const officialPath = new RegExp(
      `^/${REPO_OWNER}/${REPO_NAME}/ota/(?:dist\\.zip|dist-b[1-9]\\d*\\.zip)export const LOCAL_VERSION_CODE = 12;
export const LOCAL_VERSION_NAME = '6.3.0';

const REPO_OWNER = 'DemonDevvv';
const REPO_NAME = 'spin-master-shuttle-edition';

// Build metadata injected automatically by GitHub Actions when packaging APK/EXE/OTA.
const rawRunNum = Number(import.meta.env?.VITE_BUILD_RUN_NUMBER ?? 0);
export const LOCAL_RUN_NUMBER = Number.isFinite(rawRunNum) && rawRunNum > 0 ? Math.floor(rawRunNum) : 0;

// Public raw manifest and stable fallback archive served directly from the `ota` branch (no login required).
export const OTA_MANIFEST_URL = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/ota/ota.json`;
export const OTA_FALLBACK_ZIP_URL = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/ota/dist.zip`;

// Secondary fallback metadata from `main/version.json`.
export const VERSION_CHECK_URL = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/main/version.json`;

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


    );
    return (
      url.protocol === 'https:' &&
      url.hostname === 'raw.githubusercontent.com' &&
      !url.username &&
      !url.password &&
      !url.port &&
      !url.search &&
      !url.hash &&
      officialPath.test(url.pathname)
    );
  } catch {
    return false;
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
  if (!plugin?.download || !plugin?.set || !isOfficialOtaZipUrl(info.otaZipUrl)) {
    throw new Error('URL OTA no oficial o actualización no disponible.');
  }
  const checksum = normalizeSha256(info.otaChecksum);
  if (!checksum) {
    throw new Error('Manifiesto OTA sin checksum SHA-256 válido.');
  }
  const versionTag = info.runNumber ? `${info.versionName}-b${info.runNumber}` : `${info.versionName}-c${info.versionCode}`;
  const candidateUrls = [...new Set([info.otaZipUrl, OTA_FALLBACK_ZIP_URL].filter(isOfficialOtaZipUrl))];

  let bundle: { id: string; version?: string } | null = null;
  let lastDownloadErr: unknown = null;
  for (const url of candidateUrls) {
    try {
      bundle = await plugin.download({
        url,
        version: versionTag,
        checksum,
      });
      if (bundle?.id) break;
    } catch (err) {
      lastDownloadErr = err;
    }
  }
  if (!bundle?.id) {
    if (lastDownloadErr !== null) {
      throw new Error(`Descarga: ${formatUpdateError(lastDownloadErr)}`);
    }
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
  if (!data || !isOfficialOtaZipUrl(data.zipUrl) || !normalizeSha256(data.checksum)) return null;
  return data;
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
  };
}

export async function checkForUpdate(timeoutMs = 2000): Promise<RemoteVersionInfo | null> {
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

    // 1) Preferred: direct OTA bundle manifest published on the `ota` branch (no GitHub login needed)
    if (ota && typeof ota.runNumber === 'number' && ota.runNumber > 0) {
      const otaIsNewer =
        (LOCAL_RUN_NUMBER > 0 && ota.runNumber > LOCAL_RUN_NUMBER) ||
        (typeof ota.versionCode === 'number' && ota.versionCode > LOCAL_VERSION_CODE);
      if (otaIsNewer) {
        const noteLine = (ota.notes ?? '').split('\n')[0].trim();
        return {
          versionCode: typeof ota.versionCode === 'number' ? ota.versionCode : LOCAL_VERSION_CODE,
          versionName: ota.versionName?.trim() || LOCAL_VERSION_NAME,
          title: ota.title?.trim() || 'Actualización disponible',
          notes: noteLine || 'Nueva versión lista para instalar en la app.',
          otaZipUrl: ota.zipUrl,
          otaChecksum: normalizeSha256(ota.checksum),
          artifacts: ['OTA'],
          runNumber: ota.runNumber,
        };
      }
    }

    // 2) Fallback: version.json check paired with OTA metadata if available
    if (remoteMeta && remoteMeta.versionCode > LOCAL_VERSION_CODE) {
      return {
        ...remoteMeta,
        otaZipUrl: ota?.zipUrl,
        otaChecksum: normalizeSha256(ota?.checksum),
        artifacts: ota?.zipUrl ? ['OTA'] : undefined,
        runNumber: ota?.runNumber,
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
