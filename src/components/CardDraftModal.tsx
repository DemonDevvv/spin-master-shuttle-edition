import { Sparkles } from 'lucide-react';
import { TACTICAL_CARD_DEFS } from '../game/config';
import { getDict } from '../game/i18n';
import { HudSnapshot, TacticalCardId } from '../game/types';

interface CardDraftModalProps {
  hud: HudSnapshot;
  onPickCard: (card: TacticalCardId) => void;
}

export function CardDraftModal({ hud, onPickCard }: CardDraftModalProps) {
  if (hud.phase !== 'playing' || !hud.pendingCards || hud.pendingCards.length === 0) {
    return null;
  }

  const t = getDict(hud.lang);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-[#020612]/86 animate-fade-in-fast">
      <div className="w-full max-w-[360px] rounded-2xl border-2 border-amber-300/60 bg-[#07152e] p-4 shadow-[0_20px_54px_rgba(0,0,0,0.9)]">
        <div className="text-center pb-2.5 border-b border-sky-400/20">
          <div className="inline-flex items-center gap-1.5 text-amber-300 text-sm font-black tracking-wide">
            <Sparkles className="w-4 h-4 shrink-0" />
            {t.cardDraftTitle}
          </div>
          <p className="mt-0.5 text-[11px] text-sky-200/80">{t.cardDraftSub}</p>
        </div>

        <div className="mt-3 flex flex-col gap-2.5">
          {hud.pendingCards.map((cardId) => {
            const def = TACTICAL_CARD_DEFS[cardId];
            if (!def) return null;
            const stacks = hud.activeCards?.[cardId] ?? 0;
            return (
              <button
                key={cardId}
                type="button"
                onClick={() => onPickCard(cardId)}
                className="min-h-[68px] w-full text-left rounded-xl border-2 bg-[#0a1d3d] hover:bg-[#102b57] active:scale-[0.98] transition-all p-3 flex items-center justify-between gap-3 cursor-pointer"
                style={{ borderColor: `${def.color}99` }}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="px-1.5 py-0.5 rounded text-[9px] font-black tracking-wider text-slate-950 shrink-0"
                      style={{ backgroundColor: def.color }}
                    >
                      {def.tag}
                    </span>
                    <span className="text-sm font-black text-white truncate">{def.name}</span>
                  </div>
                  <p className="mt-1 text-[11.5px] text-slate-200/90 leading-snug">{def.desc}</p>
                </div>
                {stacks > 0 && (
                  <span className="px-2 py-1 rounded-lg border border-sky-400/35 bg-[#061226] text-[11px] font-black text-sky-300 tabular-nums shrink-0">
                    ×{stacks}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
