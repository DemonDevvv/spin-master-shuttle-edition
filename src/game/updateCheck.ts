export const LOCAL_VERSION_CODE = 2;
export const LOCAL_VERSION_NAME = '2.0.0';

// Raw GitHub URL used to check for newer releases without a backend server.
export const VERSION_CHECK_URL =
  'https://raw.githubusercontent.com/DemonDevvv/spin-master-shuttle-edition/main/version.json';

export const DEFAULT_DOWNLOAD_URL =
  'https://github.com/DemonDevvv/spin-master-shuttle-edition/releases/latest';

export interface RemoteVersionInfo {
  versionCode: number;
  versionName: string;
  title: string;
  notes: string;
  downloadUrl: string;
}

export async function checkForUpdate(timeoutMs = 2000): Promise<RemoteVersionInfo | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(VERSION_CHECK_URL, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const data = (await res.json()) as Partial<RemoteVersionInfo>;
    const remoteCode = typeof data?.versionCode === 'number' && Number.isFinite(data.versionCode) ? data.versionCode : 0;
    if (remoteCode <= LOCAL_VERSION_CODE) return null;

    const safeUrl =
      typeof data.downloadUrl === 'string' &&
      (data.downloadUrl.startsWith('https://') || data.downloadUrl.startsWith('http://'))
        ? data.downloadUrl
        : DEFAULT_DOWNLOAD_URL;

    return {
      versionCode: remoteCode,
      versionName: typeof data.versionName === 'string' && data.versionName.trim() ? data.versionName.trim() : `${remoteCode}.0.0`,
      title: typeof data.title === 'string' && data.title.trim() ? data.title.trim() : 'Actualización disponible',
      notes: typeof data.notes === 'string' ? data.notes.trim() : '',
      downloadUrl: safeUrl,
    };
  } catch {
    // Offline mode or timeout: fail silently without slowing down boot
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}
