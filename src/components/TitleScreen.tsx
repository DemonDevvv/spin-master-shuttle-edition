import { Layers, Palette, Play, Trophy, Volume2, VolumeX } from 'lucide-react';
import { MODE_LABELS } from '../game/config';
import { GameMode, HudSnapshot } from '../game/types';

interface TitleScreenProps {
  hud: HudSnapshot;
  onSelectMode: (mode: GameMode) => void;
  onStart: () => void;
  onStartFresh: () => void;
  onOpenTab: (tab: 'upgrades' | 'rings' | 'extras') => void;
  onToggleMute: () => void;
}

export function TitleScreen({ hud, onSelectMode, onStart, onStartFresh, onOpenTab, onToggleMute }: TitleScreenProps) {
  const modes: GameMode[] = ['campaign', 'infinite', 'bossrush'];
  const isInfinite = hud.mode === 'infinite';
  const resumeStage = isInfinite ? 1 : Math.max(1, hud.lastStage?.[hud.mode] ?? 1);

  return (
    <div className="absolute inset-0 flex flex-col justify-between safe-top safe-bottom px-5 py-4 pointer-events-none">
      {/* Top quiet bar: Best record + Mute */}
      <div className="flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-2 text-xs text-sky-200/85 tabular-nums">
          <Trophy className="w-3.5 h-3.5 text-amber-300" />
          <span>
            {isInfinite ? `Récord: ${hud.bestScore.infinite} pts` : `Récord: Stage ${hud.bestStage[hud.mode]}`}
          </span>
          <span aria-hidden="true" className="text-sky-500/60">·</span>
          <span className="text-amber-300 font-bold">{hud.coins} oro</span>
        </div>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={hud.muted ? 'Activar sonido' : 'Silenciar'}
          className="h-9 w-9 rounded-lg border border-sky-400/35 bg-[#07152e]/85 flex items-center justify-center text-sky-200 cursor-pointer active:scale-95 transition-transform"
        >
          {hud.muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Center top lockup above live spinning crystal core */}
      <div className="flex-1 flex flex-col items-center justify-start pt-5 text-center pointer-events-none">
        <svg viewBox="0 0 340 84" className="w-full max-w-[300px] h-auto drop-shadow-[0_6px_18px_rgba(14,165,233,0.4)]" aria-label="Spin Master Shuttle Edition">
          <defs>
            <linearGradient id="smTitleGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <path d="M22 42 L44 36 L44 48 Z" fill="#38bdf8" opacity="0.85" />
          <path d="M318 42 L296 36 L296 48 Z" fill="#38bdf8" opacity="0.85" />
          <text
            x="170"
            y="43"
            textAnchor="middle"
            fill="url(#smTitleGrad)"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="900"
            fontSize="38"
            letterSpacing="2"
          >
            SPIN MASTER
          </text>
          <text
            x="170"
            y="68"
            textAnchor="middle"
            fill="#bae6fd"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="700"
            fontSize="13"
            letterSpacing="5.5"
          >
            SHUTTLE EDITION
          </text>
        </svg>
      </div>

      {/* Bottom controls staged cleanly below the spinning arena centerpiece */}
      <div className="pointer-events-auto flex flex-col gap-3 pb-1">
        {/* Mode segmented selector */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#07142b]/92 border border-sky-400/25">
          {modes.map((m) => {
            const active = hud.mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => onSelectMode(m)}
                className={`py-2 px-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-sky-200/80 hover:text-white'
                }`}
              >
                {MODE_LABELS[m].name}
              </button>
            );
          })}
        </div>

        {/* Primary CTA */}
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={onStart}
            className="h-13 w-full rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-black text-base tracking-wider flex items-center justify-center gap-2 shadow-[0_6px_22px_rgba(14,165,233,0.45)] hover:brightness-105 active:scale-[0.98] transition-transform cursor-pointer"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            {resumeStage > 1 ? `CONTINUAR · STAGE ${resumeStage}` : 'JUGAR'}
          </button>
          {resumeStage > 1 && (
            <button
              type="button"
              onClick={onStartFresh}
              className="py-1 text-center text-[11px] font-bold text-sky-300/85 hover:text-sky-200 cursor-pointer"
            >
              Empezar desde Stage 1
            </button>
          )}
        </div>

        {/* Secondary workshop shortcuts */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onOpenTab('rings')}
            className="h-10 rounded-lg border border-sky-400/30 bg-[#081936]/90 text-sky-100 text-xs font-bold flex items-center justify-center gap-1.5 hover:border-sky-300 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-sky-300" />
            Anillos
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('extras')}
            className="h-10 rounded-lg border border-sky-400/30 bg-[#081936]/90 text-sky-100 text-xs font-bold flex items-center justify-center gap-1.5 hover:border-sky-300 cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5 text-violet-300" />
            Skins
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('upgrades')}
            className="h-10 rounded-lg border border-sky-400/30 bg-[#081936]/90 text-sky-100 text-xs font-bold flex items-center justify-center gap-1.5 hover:border-sky-300 cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-300" />
            Mejoras
          </button>
        </div>

        {/* Single flat control hint line */}
        <p className="text-center text-[11px] text-sky-200/70">
          Desliza para mover · Flechas · 1–4 Habilidades · Esc Pausa
        </p>
      </div>
    </div>
  );
}
