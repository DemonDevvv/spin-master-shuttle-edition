import { Layers, Palette, Play, Sparkles, Trophy, Volume2, VolumeX } from 'lucide-react';
import { DIFFICULTY_DEFS, DIFFICULTY_ORDER, MODE_LABELS, WORLD_DEFS, WORLD_ORDER } from '../game/config';
import { LOCAL_VERSION_NAME } from '../game/updateCheck';
import { DifficultyId, GameMode, HudSnapshot, WorldId } from '../game/types';

interface TitleScreenProps {
  hud: HudSnapshot;
  onSelectMode: (mode: GameMode) => void;
  onSelectWorld: (world: WorldId) => void;
  onSelectDifficulty: (diff: DifficultyId) => void;
  onStart: () => void;
  onStartFresh: () => void;
  onOpenTab: (tab: 'upgrades' | 'rings' | 'relics' | 'missions' | 'extras') => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  hud,
  onSelectMode,
  onSelectWorld,
  onSelectDifficulty,
  onStart,
  onStartFresh,
  onOpenTab,
  onToggleMute,
}: TitleScreenProps) {
  const modes: GameMode[] = ['campaign', 'infinite', 'bossrush', 'daily', 'chaos'];
  const isInfinite = hud.mode === 'infinite';
  const isDaily = hud.mode === 'daily';
  const resumeStage = isInfinite || isDaily ? 1 : Math.max(1, hud.lastStage?.[hud.mode] ?? 1);
  const worldDef = WORLD_DEFS[hud.world];

  const worldShortMap: Record<WorldId, string> = {
    cryo: 'CRIO',
    magma: 'MAG',
    volt: 'VOLT',
    eclipse: 'ECL',
    aether: 'ETÉR',
    abyss: 'ABIS',
  };

  return (
    <div className="absolute inset-0 flex flex-col justify-between safe-top safe-bottom px-4 py-3 pointer-events-none">
      {/* Top quiet bar: Best record + Version + Mute */}
      <div className="flex items-center justify-between pointer-events-auto gap-2">
        <div className="flex items-center gap-1.5 text-[11px] text-sky-200/85 tabular-nums min-w-0 truncate">
          <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="truncate">
            {isInfinite
              ? `Récord ${hud.bestScore.infinite}`
              : isDaily
              ? `Racha ${hud.daily.streakDays}d`
              : `Récord ${hud.bestStage[hud.mode]}/${hud.mode === 'campaign' ? hud.maxCampaignStages : '∞'}`}
          </span>
          <span aria-hidden="true" className="text-sky-500/60">·</span>
          <span className="text-amber-300 font-bold">{hud.coins} oro</span>
          {hud.chaosEssence > 0 && (
            <>
              <span aria-hidden="true" className="text-sky-500/60">·</span>
              <span className="text-fuchsia-300 font-bold">{hud.chaosEssence}E</span>
            </>
          )}
          {hud.ascensions > 0 && (
            <>
              <span aria-hidden="true" className="text-sky-500/60">·</span>
              <span className="text-emerald-300 font-bold">A{hud.ascensions}</span>
            </>
          )}
          <span aria-hidden="true" className="text-sky-500/60">·</span>
          <span className="text-sky-300/70 font-mono text-[10px]">v{LOCAL_VERSION_NAME}</span>
        </div>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={hud.muted ? 'Activar sonido' : 'Silenciar'}
          className="h-9 w-9 rounded-lg border border-sky-400/35 bg-[#07152e]/85 flex items-center justify-center text-sky-200 cursor-pointer active:scale-95 transition-transform shrink-0"
        >
          {hud.muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Center top lockup above live spinning crystal core */}
      <div className="flex-1 flex flex-col items-center justify-start pt-3 text-center pointer-events-none">
        <svg viewBox="0 0 340 84" className="w-full max-w-[290px] h-auto drop-shadow-[0_6px_18px_rgba(14,165,233,0.4)]" aria-label="Spin Master Shuttle Edition">
          <defs>
            <linearGradient id="smTitleGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="50%" stopColor={worldDef.accent} />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <path d="M22 42 L44 36 L44 48 Z" fill={worldDef.accent} opacity="0.85" />
          <path d="M318 42 L296 36 L296 48 Z" fill={worldDef.accent} opacity="0.85" />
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
            fill="#f5d0fe"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="700"
            fontSize="12"
            letterSpacing="3.8"
          >
            ENHANCES &amp; SPINS V3.1
          </text>
        </svg>
      </div>

      {/* Bottom controls staged cleanly below the spinning arena centerpiece */}
      <div className="pointer-events-auto flex flex-col gap-2 pb-1">
        {/* Mode segmented selector (5 modes) */}
        <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#07142b]/92 border border-sky-400/25">
          {modes.map((m) => {
            const active = hud.mode === m;
            const label = m === 'bossrush' ? 'Boss' : MODE_LABELS[m].name;
            return (
              <button
                key={m}
                type="button"
                onClick={() => onSelectMode(m)}
                title={MODE_LABELS[m].desc}
                className={`py-1.5 px-0.5 rounded-lg text-[10.5px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? m === 'chaos'
                      ? 'bg-fuchsia-400 text-slate-950'
                      : 'bg-sky-400 text-slate-950'
                    : 'text-sky-200/80 hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Compact World (6) & Difficulty (4) pickers */}
        <div className="flex flex-col gap-1">
          <div className="grid grid-cols-6 gap-0.5 p-0.5 rounded-lg bg-[#07142b]/88 border border-sky-400/20">
            {WORLD_ORDER.map((wId) => {
              const w = WORLD_DEFS[wId];
              const active = hud.world === wId;
              return (
                <button
                  key={wId}
                  type="button"
                  onClick={() => onSelectWorld(wId)}
                  title={w.name}
                  className={`py-1 rounded text-[9px] font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                    active ? 'text-slate-950' : 'text-slate-300/80 hover:text-white'
                  }`}
                  style={{ backgroundColor: active ? w.accent : 'transparent' }}
                >
                  {worldShortMap[wId]}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-4 gap-0.5 p-0.5 rounded-lg bg-[#07142b]/88 border border-sky-400/20">
            {DIFFICULTY_ORDER.map((dId) => {
              const d = DIFFICULTY_DEFS[dId];
              const active = hud.difficulty === dId;
              return (
                <button
                  key={dId}
                  type="button"
                  onClick={() => onSelectDifficulty(dId)}
                  title={d.desc}
                  className={`py-1 rounded text-[9.5px] font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                    active ? 'text-slate-950' : 'text-slate-300/80 hover:text-white'
                  }`}
                  style={{ backgroundColor: active ? d.color : 'transparent' }}
                >
                  {d.name === 'Pesadilla' ? 'Pro' : d.name}
                </button>
              );
            })}
          </div>
          <p className="text-center text-[10px] text-sky-200/75 truncate px-1">
            {MODE_LABELS[hud.mode].desc}
          </p>
        </div>

        {/* Primary CTA */}
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={onStart}
            className="h-12 w-full rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-black text-[15px] tracking-wider flex items-center justify-center gap-2 shadow-[0_6px_22px_rgba(14,165,233,0.42)] hover:brightness-105 active:scale-[0.98] transition-transform cursor-pointer"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            {isDaily
              ? hud.daily.completedChallenge
                ? 'REPETIR RETO DIARIO'
                : 'RETO DIARIO'
              : resumeStage > 1
              ? `CONTINUAR · STAGE ${resumeStage}`
              : 'JUGAR'}
          </button>
          {resumeStage > 1 && (
            <button
              type="button"
              onClick={onStartFresh}
              className="py-0.5 text-center text-[11px] font-bold text-sky-300/85 hover:text-sky-200 cursor-pointer"
            >
              Empezar desde Stage 1
            </button>
          )}
        </div>

        {/* Secondary workshop shortcuts */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => onOpenTab('rings')}
            className="h-9 rounded-lg border border-sky-400/30 bg-[#081936]/90 text-sky-100 text-[11px] font-bold flex items-center justify-center gap-1 hover:border-sky-300 whitespace-nowrap cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            Anillos
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('relics')}
            className="h-9 rounded-lg border border-sky-400/30 bg-[#081936]/90 text-sky-100 text-[11px] font-bold flex items-center justify-center gap-1 hover:border-sky-300 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            Reliquias
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('missions')}
            className="h-9 rounded-lg border border-sky-400/30 bg-[#081936]/90 text-sky-100 text-[11px] font-bold flex items-center justify-center gap-1 hover:border-sky-300 whitespace-nowrap cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            Logros{hud.unclaimedCount > 0 ? ` (${hud.unclaimedCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('extras')}
            className="h-9 rounded-lg border border-sky-400/30 bg-[#081936]/90 text-sky-100 text-[11px] font-bold flex items-center justify-center gap-1 hover:border-sky-300 whitespace-nowrap cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5 text-violet-300 shrink-0" />
            Más
          </button>
        </div>

        {/* Single flat control hint line */}
        <p className="text-center text-[10.5px] text-sky-200/70">
          Arrastra · Doble toque/Shift Dash · Espacio Shuttle · 1–4 Skills
        </p>
      </div>
    </div>
  );
}
