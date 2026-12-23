import React from 'react';
import { Download, Sparkles } from 'lucide-react';
import { RemoteVersionInfo } from '../game/updateCheck';

interface UpdateBannerProps {
  info: RemoteVersionInfo;
  onDismiss: () => void;
}

export const UpdateBanner: React.FC<UpdateBannerProps> = ({ info, onDismiss }) => {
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
              v{info.versionName}
            </span>
          </div>
          {info.notes && (
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-300/90">
              {info.notes}
            </p>
          )}
          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onDismiss}
              className="whitespace-nowrap rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 transition active:scale-95 hover:bg-slate-800 hover:text-slate-100"
            >
              Más tarde
            </button>
            <a
              href={info.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300/50 bg-amber-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 transition active:scale-95 hover:bg-amber-300"
            >
              <Download className="h-3.5 w-3.5" />
              Descargar
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
