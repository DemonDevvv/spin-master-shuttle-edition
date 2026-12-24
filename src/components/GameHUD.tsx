import { CSSProperties, useEffect, useState } from 'react';
import {
  Bomb,
  Clock,
  Coins,
  Crosshair,
  Crown,
  Diamond,
  Disc,
  Flame,
  Heart,
  Pause,
  Play,
  Shield,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  CHAOS_EVENT_DEFS,
  formatCompactCoins,
  MODIFIER_DEFS,
  POWERUP_HUD_DEFS,
  POWERUP_HUD_ORDER,
  resolveSynergy,
  RING_SYNERGY_DEFS,
  SKILL_DEFS,
  SKILL_ORDER,
  WORLD_DEFS,
} from '../game/config';
import { getDict } from '../game/i18n';
import { STORY_CHAPTERS } from '../game/story';
import { HudSnapshot, SkillId } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  onSkill: (id: SkillId) => void;
  onShuttleBurst: () => void;
  onDash: () => void;
  onOpenUpgrades: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onCycleSpeed: () => void;
  onToggleAutoSkills: () => void;
  onSetRingSpread?: (spread: number) => void;
  onToggleShowHitboxes?: () => void;
}

function SkillIcon({ id, className, style }: { id: SkillId; className?: string; style?: CSSProperties }) {
  if (id === 'pulse') return <Zap className={className} style={style} />;
  if (id === 'overdrive') return <Flame className={className} style={style} />;
  if (id === 'storm') return <Sparkles className={className} style={style} />;
  if (id === 'blackhole') return <Disc className={className} style={style} />;
  if (id === 'laser') return <Crosshair className={className} style={style} />;
  if (id === 'chrono') return <Clock className={className} style={style} />;
  if (id === 'meteor') return <Bomb className={className} style={style} />;
  if (id === 'prismbeam') return <Sun className={className} style={style} />;
  if (id === 'overlord') return <Crown className={className} style={style} />;
  return <Shield className={className} style={style} />;
}

export function GameHUD({
  hud,
  onSkill,
  onShuttleBurst,
  onDash,
  onOpenUpgrades,
  onToggleMute,
  onTogglePause,
  onCycleSpeed,
  onToggleAutoSkills,
  onSetRingSpread,
  onToggleShowHitboxes,
}: GameHUDProps) {
  const [ringSliderOpen, setRingSliderOpen] = useState(false);
  const [bouncingSkill, setBouncingSkill] = useState<SkillId | null>(null);
  const [bounceSeq, setBounceSeq] = useState(0);

  const handleSkillPress = (id: SkillId) => {
    const sk = hud.skills[id];
    if (sk.cooldownLeft <= 0.01) {
      setBouncingSkill(id);
      setBounceSeq((n) => n + 1);
    }
    onSkill(id);
  };

  useEffect(() => {
    if (!bouncingSkill) return;
    const t = window.setTimeout(() => setBouncingSkill(null), 190);
    return () => window.clearTimeout(t);
  }, [bouncingSkill, bounceSeq]);

  const modDef = MODIFIER_DEFS[hud.modifier];
  const worldDef = WORLD_DEFS[hud.world];
  const isInfinite = hud.mode === 'infinite';
  const isDaily = hud.mode === 'daily';
  const progressPct = Math.round(Math.max(0, Math.min(1, hud.progress)) * 100);
  const mins = Math.floor(hud.stats.elapsedTime / 60);
  const secs = Math.floor(hud.stats.elapsedTime % 60);
  const clockText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const shuttlePct = Math.round(Math.max(0, Math.min(100, hud.shuttleCharge)));
  const shuttleReady = shuttlePct >= 100 && hud.shuttleActiveLeft <= 0;
  const chaosPct = Math.round(Math.max(0, Math.min(100, hud.chaosGauge)));
  const activeChaosDef = hud.activeChaosEvent !== 'none' ? CHAOS_EVENT_DEFS[hud.activeChaosEvent] : null;
  const dashOnCd = hud.dashCooldownLeft > 0.05;

  const diffShort =
    hud.difficulty === 'impossible'
      ? 'IMP Ω'
      : hud.difficulty === 'omega'
      ? 'MEGA Ω'
      : hud.difficulty === 'chaos'
      ? 'CAOS'
      : hud.difficulty === 'shuttle'
      ? 'PRO'
      : hud.difficulty === 'relax'
      ? 'REL'
      : '';

  const t = getDict(hud.lang);
  const rankColor =
    hud.rank === 'Ω'
      ? '#f43f5e'
      : hud.rank === 'SS'
      ? '#e879f9'
      : hud.rank === 'S'
      ? '#fbbf24'
      : hud.rank === 'A'
      ? '#38bdf8'
      : hud.rank === 'B'
      ? '#34d399'
      : '#94a3b8';

  const isRush = hud.mode === 'rush';
  const totalCardsPicked = Object.values(hud.activeCards || {}).reduce((acc, n) => acc + n, 0);
  const stageLabel = isInfinite
    ? `${t.modeInfinite.toUpperCase()} · ${clockText}`
    : isRush
    ? `⏱ ${Math.ceil(Math.max(0, hud.rushTimeLeft))}s`
    : hud.mode === 'horde'
    ? `OLEADA ${hud.stage}`
    : isDaily
    ? t.dailyChallenge
    : hud.mode === 'story'
    ? `CAP. ${hud.storyChapterId}/${STORY_CHAPTERS.length}`
    : hud.mode === 'chaos'
    ? `CAOS ${hud.stage}`
    : hud.mode === 'bossrush'
    ? `JEFE ${hud.stage}`
    : `STAGE ${hud.stage}/${hud.maxCampaignStages}`;

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
      {/* TOP BAR */}
      <header className="pointer-events-auto safe-top px-2.5 pt-2 pb-1.5 bg-gradient-to-b from-[#040a18]/95 via-[#061126]/88 to-transparent">
        <div className="flex items-center justify-between gap-2">
          {/* Left: Stage / Mode + World/Difficulty + Multiplier */}
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span
              className={`text-[13.5px] font-extrabold tracking-wide whitespace-nowrap tabular-nums ${
                isRush && hud.rushTimeLeft < 15
                  ? 'text-rose-400 animate-pulse'
                  : hud.mode === 'chaos'
                  ? 'text-fuchsia-300'
                  : hud.mode === 'horde'
                  ? 'text-emerald-300'
                  : 'text-sky-300'
              }`}
            >
              {stageLabel}
            </span>
            <span className="text-[10px] font-bold text-slate-300/80 whitespace-nowrap tabular-nums">
              {worldDef.short}
              {diffShort ? `·${diffShort}` : ''}
              {hud.stageDifficultyPct > 0 ? `·+${hud.stageDifficultyPct}%` : ''}
            </span>
            {hud.multiplier > 1 && (
              <span className="text-xs font-bold text-amber-300 whitespace-nowrap tabular-nums">
                ×{hud.multiplier.toFixed(hud.multiplier % 1 === 0 ? 0 : 1)}
              </span>
            )}
            {hud.streak >= 3 && (
              <span
                className="text-[11px] font-black px-1 rounded leading-tight whitespace-nowrap"
                style={{ color: rankColor, backgroundColor: `${rankColor}22`, border: `1px solid ${rankColor}55` }}
              >
                {hud.rank}
              </span>
            )}
            {hud.modifier !== 'none' && (
              <span
                className="text-[10.5px] font-semibold truncate"
                style={{ color: modDef.color }}
                title={modDef.desc}
              >
                · {modDef.short}
              </span>
            )}
          </div>

          {/* Right: Auto, Speed, Mute, Pause */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleAutoSkills}
              aria-label="Alternar Auto-Skills"
              className={`h-8 px-2 rounded-md border text-[10px] font-extrabold active:scale-95 transition-transform cursor-pointer ${
                hud.autoSkills
                  ? 'border-emerald-400/70 bg-emerald-500/25 text-emerald-200'
                  : 'border-slate-600/60 bg-[#0b1f40]/90 text-slate-400'
              }`}
            >
              AUTO
            </button>
            {onSetRingSpread && (
              <button
                type="button"
                onClick={() => setRingSliderOpen(!ringSliderOpen)}
                aria-label="Ajustar tamaño de anillos"
                title="Ajustar tamaño de anillos (1 a 30) y calibración de hitboxes"
                className={`h-8 px-2 rounded-md border flex items-center gap-1 text-[11px] font-bold active:scale-95 transition-all cursor-pointer tabular-nums ${
                  ringSliderOpen
                    ? 'border-sky-300 bg-sky-400 text-slate-950 font-black'
                    : 'border-sky-400/35 bg-[#0b1f40]/90 text-sky-200 hover:border-sky-300'
                }`}
              >
                <Disc className="w-3.5 h-3.5" />
                <span>{hud.ringSpread <= 0.05 ? '1A' : hud.ringSpread >= 0.95 ? '30A' : `${Math.round(1 + hud.ringSpread * 29)}A`}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onCycleSpeed}
              aria-label="Cambiar velocidad"
              className="h-8 px-2 rounded-md border border-sky-400/35 bg-[#0b1f40]/90 text-[11px] font-bold text-sky-200 hover:border-sky-300 active:scale-95 transition-transform tabular-nums cursor-pointer"
            >
              {hud.speed}x
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? 'Activar sonido' : 'Silenciar'}
              className="h-8 w-8 rounded-md border border-sky-400/30 bg-[#0b1f40]/90 flex items-center justify-center text-sky-200 hover:border-sky-300 active:scale-95 transition-transform cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={hud.phase === 'paused' ? 'Reanudar' : 'Pausar'}
              className="h-8 w-8 rounded-md border border-sky-400/30 bg-[#0b1f40]/90 flex items-center justify-center text-sky-200 hover:border-sky-300 active:scale-95 transition-transform cursor-pointer"
            >
              {hud.phase === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Live In-Combat Ring Spread & Hitbox Calibrator */}
        {ringSliderOpen && onSetRingSpread && (
          <div className="mt-1.5 p-2 rounded-xl border border-sky-400/40 bg-[#06152ec0] backdrop-blur-md shadow-lg space-y-1.5 animate-fade-in-fast">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-white">
              <span className="flex items-center gap-1 text-sky-200">
                <Disc className="w-3.5 h-3.5 text-sky-400" />
                Tamaño de Anillos (1 a 30)
              </span>
              <span className="text-amber-300 tabular-nums">
                {hud.ringSpread <= 0.02
                  ? '1 Anillo (Mega Compacto)'
                  : hud.ringSpread >= 0.98
                  ? '30 Anillos (Ultra Expandido)'
                  : `${Math.round(1 + hud.ringSpread * 29)} Anillos (${Math.round(64 + hud.ringSpread * 206)}px)`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={hud.ringSpread ?? 0.35}
              onChange={(e) => onSetRingSpread(parseFloat(e.target.value))}
              className="w-full accent-sky-400 h-1.5 rounded-lg bg-slate-800 cursor-pointer"
            />
            <div className="flex items-center justify-between gap-1 pt-0.5">
              <div className="flex gap-1">
                {[
                  { label: '1 Anillo', val: 0 },
                  { label: 'Compacto', val: 0.35 },
                  { label: 'Amplio', val: 0.65 },
                  { label: '30 Anillos', val: 1.0 },
                ].map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => onSetRingSpread(p.val)}
                    className={`py-0.5 px-1.5 rounded text-[9px] font-bold cursor-pointer transition-colors ${
                      Math.abs((hud.ringSpread ?? 0.35) - p.val) < 0.05
                        ? 'bg-sky-400 text-slate-950 font-black'
                        : 'bg-[#0f2a56] text-sky-200 border border-sky-400/20'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              {onToggleShowHitboxes && (
                <button
                  type="button"
                  onClick={onToggleShowHitboxes}
                  className={`py-0.5 px-2 rounded text-[9px] font-bold cursor-pointer border ${
                    hud.showHitboxes
                      ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200 font-black'
                      : 'border-slate-700 bg-slate-900/80 text-slate-400 hover:text-white'
                  }`}
                >
                  {hud.showHitboxes ? 'Hitbox ON' : 'Ver Hitbox'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Phase progress bar (hidden in Infinite mode unless a boss is active) */}
        {!isInfinite && (
          <div className="mt-1.5 h-2 w-full rounded-full bg-[#0c1d38] border border-sky-500/25 overflow-hidden">
            <div
              className="h-full transition-all duration-150 ease-out"
              style={{
                width: `${progressPct}%`,
                background: hud.boss
                  ? 'linear-gradient(90deg, #f43f5e, #fb923c)'
                  : 'linear-gradient(90deg, #0ea5e9, #67e8f9)',
              }}
            />
          </div>
        )}

        {/* Sub-row: Hearts/Lives + Shield + Status + Coins + Crystals */}
        <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="flex items-center gap-0.5" aria-label={`Vidas: ${hud.hp} de ${hud.maxHp}`}>
              {Array.from({ length: Math.min(8, hud.maxHp) }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-3.5 h-3.5 ${
                    i < hud.hp ? 'fill-rose-500 text-rose-400' : 'fill-slate-800 text-slate-600'
                  }`}
                />
              ))}
              {hud.maxHp > 8 && (
                <span className="ml-1 font-bold text-rose-300 tabular-nums">
                  {hud.hp}/{hud.maxHp}
                </span>
              )}
            </div>
            {hud.shieldHp > 0 && (
              <span className="flex items-center gap-0.5 text-emerald-300 font-bold tabular-nums">
                <Shield className="w-3.5 h-3.5" />
                {hud.shieldHp}
              </span>
            )}
            {hud.phoenixAvailable && (
              <span className="text-[10px] font-bold text-rose-300 whitespace-nowrap">Fénix</span>
            )}
            {hud.hp < hud.maxHp && (
              <span className="text-[10.5px] font-bold text-emerald-300/90 tabular-nums whitespace-nowrap">
                +♥{Math.ceil(Math.max(0, hud.regenInterval - hud.regenTimer))}s
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 tabular-nums">
            <span className="flex items-center gap-1 font-bold text-amber-300">
              <Coins className="w-3.5 h-3.5" />
              {formatCompactCoins(hud.coins).replace(/g$/, '')}
            </span>
            <span className="flex items-center gap-1 font-bold text-violet-300">
              <Diamond className="w-3.5 h-3.5" />
              {hud.crystals}
            </span>
            {(hud.chaosEssence > 0 || hud.mode === 'chaos') && (
              <span className="flex items-center gap-0.5 font-bold text-fuchsia-300">
                <Sparkles className="w-3.5 h-3.5" />
                {hud.chaosEssence}
              </span>
            )}
          </div>
        </div>

        {/* Boss health bar (visible only on boss encounters) */}
        {hud.boss && (
          <div className="mt-1.5 px-2 py-1 rounded-md border border-rose-500/45 bg-[#1c0814]/90">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-rose-300 truncate">{hud.boss.name}</span>
              <span className="text-rose-100 tabular-nums">
                {hud.boss.hp} / {hud.boss.maxHp}
              </span>
            </div>
            <div className="mt-1 h-2 w-full rounded-full bg-rose-950 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300 transition-all duration-100"
                style={{ width: `${Math.max(0, Math.min(100, (hud.boss.hp / hud.boss.maxHp) * 100))}%` }}
              />
            </div>
          </div>
        )}
      </header>

      {/* CENTER TRANSIENT BANNER (Stage / Boss / Synergy) */}
      {hud.banner && (
        <div
          key={hud.banner.id}
          className="pointer-events-none absolute left-3 right-3 top-[128px] flex justify-center animate-banner-pop z-20"
        >
          <div
            className="px-4 py-1.5 rounded-lg border text-center"
            style={{
              backgroundColor: 'rgba(6, 15, 34, 0.92)',
              borderColor:
                hud.banner.tone === 'rose'
                  ? 'rgba(251, 113, 133, 0.7)'
                  : hud.banner.tone === 'amber'
                  ? 'rgba(251, 191, 36, 0.7)'
                  : hud.banner.tone === 'emerald'
                  ? 'rgba(52, 211, 153, 0.7)'
                  : hud.banner.tone === 'violet'
                  ? 'rgba(192, 132, 252, 0.7)'
                  : 'rgba(56, 189, 248, 0.7)',
            }}
          >
            <div
              className="text-xs font-extrabold tracking-wide"
              style={{
                color:
                  hud.banner.tone === 'rose'
                    ? '#fda4af'
                    : hud.banner.tone === 'amber'
                    ? '#fde68a'
                    : hud.banner.tone === 'emerald'
                    ? '#6ee7b7'
                    : hud.banner.tone === 'violet'
                    ? '#e9d5ff'
                    : '#7dd3fc',
              }}
            >
              {hud.banner.title}
            </div>
            <div className="text-[11px] text-slate-200/90">{hud.banner.subtitle}</div>
          </div>
        </div>
      )}

      {/* BOTTOM FIXED DOCK: Active Power-Ups + Utility bar + 4 Fixed-Size Skill Buttons + MEJORAS */}
      <footer className="pointer-events-auto safe-bottom px-2 pt-1.5 pb-2 bg-gradient-to-t from-[#040915]/98 via-[#061229]/92 to-transparent">
        {/* Live active Power-Ups bar (renders only when at least one power-up is active) */}
        {(() => {
          const activePups = POWERUP_HUD_ORDER.filter((id) => (hud.powerUps?.[id] ?? 0) > 0.05);
          if (activePups.length === 0) return null;
          return (
            <div className="mb-1.5 flex flex-wrap items-center justify-center gap-1">
              {activePups.map((id) => {
                const meta = POWERUP_HUD_DEFS[id];
                const left = hud.powerUps[id];
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9.5px] font-extrabold tracking-tight tabular-nums bg-slate-950/85"
                    style={{ borderColor: `${meta.color}88`, color: meta.color }}
                  >
                    {meta.label} {left.toFixed(1)}s
                  </span>
                );
              })}
            </div>
          );
        })()}

        {/* Compact Tactical Utility Row (Shuttle Burst + Chaos Gauge/Event + Dash + Mejoras) */}
        <div className="mb-1 grid grid-cols-12 gap-1 items-center">
          <button
            type="button"
            onClick={onShuttleBurst}
            disabled={!shuttleReady}
            aria-label="Sobrecarga Shuttle"
            className={`relative col-span-4 h-8 rounded-lg border overflow-hidden flex items-center justify-center gap-1 text-[9.5px] font-extrabold tracking-tight transition-colors cursor-pointer disabled:cursor-default ${
              hud.shuttleActiveLeft > 0
                ? 'border-amber-300 bg-amber-400/25 text-amber-200'
                : shuttleReady
                ? 'border-amber-300 bg-amber-400 text-slate-950'
                : 'border-sky-400/25 bg-[#07152c]/90 text-sky-200/80'
            }`}
          >
            {hud.shuttleActiveLeft <= 0 && !shuttleReady && (
              <div
                className="pointer-events-none absolute inset-y-0 left-0 bg-amber-400/25 transition-all duration-150"
                style={{ width: `${shuttlePct}%` }}
              />
            )}
            <Zap className="relative w-3 h-3 shrink-0" />
            <span className="relative whitespace-nowrap tabular-nums">
              {hud.shuttleActiveLeft > 0
                ? `${hud.shuttleActiveLeft.toFixed(1)}s`
                : shuttleReady
                ? 'SHUTTLE!'
                : `SH. ${shuttlePct}%`}
            </span>
          </button>

          <div
            className="relative col-span-3 h-8 rounded-lg border overflow-hidden flex items-center justify-center gap-1 text-[9.5px] font-extrabold tracking-tight tabular-nums bg-[#120724]/90"
            style={{
              borderColor: activeChaosDef ? `${activeChaosDef.color}cc` : 'rgba(232, 121, 249, 0.35)',
              color: activeChaosDef ? activeChaosDef.color : '#f0abfc',
            }}
            title={activeChaosDef ? `${activeChaosDef.name}: ${activeChaosDef.desc}` : 'Medidor de Evento del Caos'}
          >
            {!activeChaosDef && (
              <div
                className="pointer-events-none absolute inset-y-0 left-0 bg-fuchsia-500/25 transition-all duration-150"
                style={{ width: `${chaosPct}%` }}
              />
            )}
            {activeChaosDef && (
              <div
                className="pointer-events-none absolute inset-y-0 left-0 opacity-25 transition-all duration-150"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.chaosEventLeft / activeChaosDef.duration) * 100))}%`,
                  backgroundColor: activeChaosDef.color,
                }}
              />
            )}
            <Sparkles className="relative w-3 h-3 shrink-0" />
            <span className="relative whitespace-nowrap">
              {activeChaosDef ? `${activeChaosDef.short} ${hud.chaosEventLeft.toFixed(0)}s` : `${chaosPct}%`}
            </span>
          </div>

          <button
            type="button"
            onClick={onDash}
            disabled={dashOnCd}
            aria-label="Dash táctico"
            className={`col-span-2 h-8 rounded-lg border flex items-center justify-center gap-0.5 text-[9.5px] font-extrabold whitespace-nowrap tabular-nums cursor-pointer disabled:cursor-default ${
              dashOnCd
                ? 'border-slate-700/80 bg-[#071225]/90 text-slate-400'
                : 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30'
            }`}
          >
            <Wind className="w-3 h-3 shrink-0" />
            {dashOnCd ? `${hud.dashCooldownLeft.toFixed(1)}s` : 'DASH'}
          </button>

          <button
            type="button"
            onClick={onOpenUpgrades}
            aria-label="Abrir mejoras"
            className="col-span-3 h-8 rounded-lg border border-sky-400/75 bg-[#0c264d]/95 hover:bg-[#113364] text-white text-[9.5px] font-extrabold flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer px-1"
          >
            <Wrench className="w-3 h-3 text-sky-300 shrink-0" />
            <span className="truncate">{t.btnUpgradesShort}</span>
          </button>
        </div>

        {/* Quiet single-line synergy/status hint without resizing dock */}
        <div className="h-4 mb-1 flex items-center justify-center overflow-hidden">
          {hud.parasiteAttached ? (
            <span className="text-[10px] font-extrabold tracking-wide text-lime-300 whitespace-nowrap">
              ¡Parásito adherido! Pulsa 1 (Pulso) para soltarlo
            </span>
          ) : hud.synergyWindowLeft > 0 && hud.lastSkillId ? (
            <span className="text-[10px] font-bold tracking-wide text-amber-300 tabular-nums whitespace-nowrap">
              Encadena otra habilidad en {hud.synergyWindowLeft.toFixed(1)}s para sinergia
            </span>
          ) : hud.lifetime.totalRuns <= 2 && hud.stage === 1 && hud.stats.kills < 5 ? (
            <span className="text-[10px] font-bold text-cyan-300/90 whitespace-nowrap">
              Arrastra con el dedo o usa Flechas para mover el núcleo
            </span>
          ) : (
            <span className="text-[10px] font-medium text-sky-300/65 tabular-nums truncate">
              {isInfinite || isRush ? `${hud.stats.kills} bajas` : `${hud.killsInStage}/${hud.killsTarget}`}
              {' · '}Racha {hud.streak}
              {' · '}{hud.stats.dps} DPS
              {totalCardsPicked > 0 ? ` · ${totalCardsPicked} Cartas` : ''}
              {hud.ascensions > 0 ? ` · A${hud.ascensions}` : ''}
              {hud.activeRingSynergies.length >= 2
                ? ` · ${hud.activeRingSynergies.length} Sin. (+25%)`
                : hud.activeRingSynergies.length === 1
                ? ` · ${RING_SYNERGY_DEFS[hud.activeRingSynergies[0]].name} (+10%)`
                : ''}
            </span>
          )}
        </div>

        {/* STRICT FIXED-SIZE 5x2 GRID: 10 active skills */}
        <div className="grid grid-cols-5 gap-1 items-stretch">
          {SKILL_ORDER.map((id) => {
            const def = SKILL_DEFS[id];
            const st = hud.skills[id];
            const onCd = st.cooldownLeft > 0.01;
            const isActive = st.activeLeft > 0.01;
            const ratio = onCd ? Math.min(1, st.cooldownLeft / Math.max(0.01, st.cooldownTotal)) : 0;
            const cdText = st.cooldownLeft >= 1 ? String(Math.ceil(st.cooldownLeft)) : st.cooldownLeft.toFixed(1);
            const synergyReady =
              !onCd &&
              hud.lastSkillId !== null &&
              hud.lastSkillId !== id &&
              hud.synergyWindowLeft > 0 &&
              resolveSynergy(hud.lastSkillId, id) !== null;
            const isBouncing = bouncingSkill === id;

            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSkillPress(id)}
                aria-label={`${def.name} (${onCd ? `enfriamiento ${cdText}s` : 'lista'})`}
                className={`skill-btn-v5 rounded-xl border-2 cursor-pointer ${isBouncing ? 'skill-btn-bounce' : ''}`}
                style={{
                  backgroundColor: isActive ? def.bgActive : 'rgba(9, 24, 50, 0.94)',
                  borderColor: synergyReady ? '#fde047' : onCd ? 'rgba(71, 85, 105, 0.65)' : def.border,
                }}
              >
                <SkillIcon
                  id={id}
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: onCd ? '#64748b' : def.accent }}
                />
                <span
                  className="text-[9px] font-extrabold leading-none tracking-tight whitespace-nowrap truncate max-w-full px-0.5"
                  style={{ color: onCd ? '#94a3b8' : '#f1f5f9' }}
                >
                  {def.name}
                </span>
                <span
                  className="text-[8px] font-bold leading-none tabular-nums"
                  style={{ color: synergyReady ? '#fde047' : onCd ? '#64748b' : def.accent }}
                >
                  {def.cooldown}s
                </span>

                {onCd && (
                  <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[10px]">
                    <div
                      className="absolute inset-0 bg-[#020617]/78 origin-bottom"
                      style={{ transform: `scaleY(${ratio})` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-sm font-black text-white tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                        {cdText}
                      </span>
                    </div>
                  </div>
                )}

                {isActive && (
                  <div className="pointer-events-none absolute top-0 left-0 right-0 h-1 overflow-hidden">
                    <div
                      className="h-full origin-left"
                      style={{
                        backgroundColor: def.accent,
                        transform: `scaleX(${Math.min(1, st.activeLeft / Math.max(0.01, st.activeTotal))})`,
                      }}
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </footer>
    </div>
  );
}
