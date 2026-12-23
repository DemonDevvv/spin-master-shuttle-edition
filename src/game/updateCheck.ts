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
