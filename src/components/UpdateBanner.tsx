import React, { useState } from 'react';
import { Download, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { applyOtaUpdate, formatUpdateError, isOtaSupported, RemoteVersionInfo } from '../game/updateCheck';

interface UpdateBannerProps {
  info: RemoteVersionInfo;
  onDismiss: () => void;
}

export const UpdateBanner: React.FC<UpdateBannerProps> = ({ info, onDismiss }) => {
  const [status, setStatus] = useState<'idle' | 'updating' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canApplyOta = Boolean(info.otaZipUrl && isOtaSupported());
  const buildLabel = info.runNumber ? `Build #${info.runNumber}` : `v${info.versionName}`;
  const artifactsLabel = info.artifacts && info.artifacts.length > 0 ? info.artifacts.join(' · ') : '';

  const handleOtaInstall = async () => {
    if (status === 'updating') return;
    setStatus('updating');
    setErrorMsg(null);
    try {
      await applyOtaUpdate(info);
      // CapacitorUpdater.set() reloads the WebView automatically with the new bundle.
    } catch (err) {
      setStatus('error');
      setErrorMsg(`No se pudo actualizar (${formatUpdateError(err)}).`);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-3 right-3 z-50 mx-auto max-w-md rounded-xl border border-amber-400/35 bg-slate-950/92 px-3.5 py-2.5 shadow-[0_12px_32px_rgba(2,6,23,0.65)] backdrop-blur-md"
      style={{ top: 'max(0.65rem, env(safe-area-inset-top))' }}
    >
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-500/15 text-amber-300">
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="truncate text-[13px] font-bold tracking-tight text-slate-100">
              {info.title || 'Actualización disponible'}
            </span>
            <span className="shrink-0 font-mono text-[11px] font-semibold text-amber-300 tabular-nums">
              {buildLabel}
              {artifactsLabel ? ` · ${artifactsLabel}` : ''}
            </span>
          </div>
          {info.notes && (
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-300/90">
              {info.notes}
            </p>
          )}
          {errorMsg && (
            <p className="mt-1 text-[10.5px] font-semibold text-rose-300">{errorMsg}</p>
          )}
          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onDismiss}
              disabled={status === 'updating'}
              className="whitespace-nowrap rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 transition active:scale-95 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-50"
            >
              Más tarde
            </button>
            {canApplyOta ? (
              <>
                {status === 'error' && (
                  <a
                    href={info.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-600/80 bg-slate-800/90 px-2.5 py-1.5 text-[11px] font-semibold text-slate-100 transition active:scale-95 hover:bg-slate-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    APK
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleOtaInstall}
                  disabled={status === 'updating'}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300/50 bg-amber-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 transition active:scale-95 hover:bg-amber-300 disabled:opacity-80"
                >
                  {status === 'updating' ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Actualizando…
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-3.5 w-3.5" />
                      {status === 'error' ? 'Reintentar' : 'Actualizar'}
                    </>
                  )}
                </button>
              </>
            ) : (
              <a
                href={info.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300/50 bg-amber-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 transition active:scale-95 hover:bg-amber-300"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
