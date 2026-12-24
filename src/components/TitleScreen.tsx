import { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Globe,
  HelpCircle,
  Layers,
  Music,
  Palette,
  Play,
  RotateCw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { DIFFICULTY_DEFS, DIFFICULTY_ORDER, formatCompactCoins, MODE_LABELS, WORLD_DEFS, WORLD_ORDER } from '../game/config';
import { getDict, LANG_META, LANG_ORDER } from '../game/i18n';
import { STORY_CHAPTERS } from '../game/story';
import { LOCAL_VERSION_NAME } from '../game/updateCheck';
import { DifficultyId, GameMode, HudSnapshot, LangCode, WorldId } from '../game/types';

interface TitleScreenProps {
  hud: HudSnapshot;
  onSelectMode: (mode: GameMode) => void;
  onSelectWorld: (world: WorldId) => void;
  onSelectDifficulty: (diff: DifficultyId) => void;
  onStart: () => void;
  onStartFresh: () => void;
  onOpenStory: () => void;
  onOpenGuide: () => void;
  onOpenWheel: () => void;
  onUnlockFnf: () => void;
  onOpenFnf: () => void;
  onToggleAutoSkills: () => void;
  onOpenTab: (tab: 'upgrades' | 'rings' | 'relics' | 'missions' | 'extras') => void;
  onToggleMute: () => void;
  onSetLang: (lang: LangCode) => void;
}

export function TitleScreen({
  hud,
  onSelectMode,
  onSelectWorld,
  onSelectDifficulty,
  onStart,
  onStartFresh,
  onOpenStory,
  onOpenGuide,
  onOpenWheel,
  onUnlockFnf,
  onOpenFnf,
  onToggleAutoSkills,
  onOpenTab,
  onToggleMute,
  onSetLang,
}: TitleScreenProps) {
  const [tapCount, setTapCount] = useState(0);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleTitleTap = () => {
    if (hud.fnfUnlocked) {
      onOpenFnf();
      return;
    }
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    const next = tapCount + 1;
    if (next >= 5) {
      setTapCount(0);
      onUnlockFnf();
      onOpenFnf();
      return;
    }
    setTapCount(next);
    resetTimerRef.current = window.setTimeout(() => {
      setTapCount(0);
    }, 2200);
  };
  const t = getDict(hud.lang);
  const modes: GameMode[] = ['campaign', 'infinite', 'bossrush', 'daily', 'chaos', 'horde', 'rush'];
  const isInfinite = hud.mode === 'infinite';
  const isDaily = hud.mode === 'daily';
  const isRush = hud.mode === 'rush';
  const resumeStage = isInfinite || isDaily || isRush ? 1 : Math.max(1, hud.lastStage?.[hud.mode] ?? 1);
  const worldDef = WORLD_DEFS[hud.world];
  const storyDone = Object.values(hud.story.stars).filter((s) => s > 0).length;
  const cycleLang = () => {
    const idx = LANG_ORDER.indexOf(hud.lang);
    const next = LANG_ORDER[(idx + 1) % LANG_ORDER.length];
    onSetLang(next);
  };

  const worldShortMap: Record<WorldId, string> = {
    cryo: 'CRIO',
    magma: 'MAG',
    volt: 'VOLT',
    eclipse: 'ECL',
    aether: 'ETÉR',
    abyss: 'ABIS',
    chrono_city: 'CRON',
    omega_rift: 'OMEG',
    celestial_forge: 'FORG',
    singularity_core: 'SING',
  };

  return (
    <div className="absolute inset-0 flex flex-col justify-between safe-top safe-bottom px-3.5 py-2.5 pointer-events-none">
      {/* Top quiet bar: Record + Coins + Version + Guide/FNF/Lang/Mute */}
      <div className="flex items-center justify-between pointer-events-auto gap-1.5">
        <div className="flex items-center gap-1.5 text-[10.5px] text-sky-200/85 tabular-nums min-w-0 truncate">
          <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="truncate">
            {isInfinite || isRush
              ? `${t.recordLabel} ${formatCompactCoins(hud.bestScore[hud.mode] ?? 0)}`
              : isDaily
              ? `${hud.daily.streakDays}d`
              : `${t.recordLabel} ${hud.bestStage[hud.mode] ?? 1}/${hud.mode === 'campaign' ? hud.maxCampaignStages : '∞'}`}
          </span>
          <span aria-hidden="true" className="text-sky-500/60">·</span>
          <span className="text-amber-300 font-bold">{formatCompactCoins(hud.coins)}</span>
          {hud.chaosEssence > 0 && (
            <>
              <span aria-hidden="true" className="text-sky-500/60">·</span>
              <span className="text-fuchsia-300 font-bold">{hud.chaosEssence}E</span>
            </>
          )}
          <span aria-hidden="true" className="text-sky-500/60">·</span>
          <span className="text-sky-300/70 font-mono text-[9.5px]">v{LOCAL_VERSION_NAME}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {hud.fnfUnlocked && (
            <button
              type="button"
              onClick={onOpenFnf}
              aria-label={t.fnfSecretBtn}
              title={t.fnfSecretBtn}
              className="h-9 px-2 rounded-lg border border-fuchsia-400/55 bg-fuchsia-500/20 flex items-center gap-1 text-[10px] font-black text-fuchsia-200 cursor-pointer active:scale-95 transition-transform shrink-0"
            >
              <Music className="w-3.5 h-3.5 text-cyan-300" />
              {t.fnfSecretBtn}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenGuide}
            aria-label={t.howToPlay}
            title={t.howToPlay}
            className="h-9 w-9 rounded-lg border border-sky-400/35 bg-[#07152e]/85 flex items-center justify-center text-cyan-300 cursor-pointer active:scale-95 transition-transform shrink-0"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={cycleLang}
            aria-label={t.language}
            title={LANG_META[hud.lang].label}
            className="h-9 px-2 rounded-lg border border-sky-400/35 bg-[#07152e]/85 flex items-center gap-1 text-[10px] font-black text-sky-200 cursor-pointer active:scale-95 transition-transform"
          >
            <Globe className="w-3.5 h-3.5 text-cyan-300" />
            {LANG_META[hud.lang].short}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'Activar sonido' : 'Silenciar'}
            className="h-9 w-9 rounded-lg border border-sky-400/35 bg-[#07152e]/85 flex items-center justify-center text-sky-200 cursor-pointer active:scale-95 transition-transform shrink-0"
          >
            {hud.muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Center top lockup above live spinning crystal core (5-tap triggers FNF Secret Mode) */}
      <div className="flex-1 flex flex-col items-center justify-start pt-2 text-center pointer-events-none">
        <button
          type="button"
          onClick={handleTitleTap}
          aria-label="Spin Master Pusiese Plusest V5"
          className="pointer-events-auto cursor-pointer select-none bg-transparent border-0 p-0 active:scale-[0.98] transition-transform"
        >
          <svg viewBox="0 0 340 82" className="w-full max-w-[285px] h-auto drop-shadow-[0_6px_18px_rgba(14,165,233,0.4)]" aria-hidden="true">
            <defs>
              <linearGradient id="smTitleGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#e0f2fe" />
                <stop offset="50%" stopColor={worldDef.accent} />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
            </defs>
            <path d="M22 40 L44 34 L44 46 Z" fill={worldDef.accent} opacity="0.85" />
            <path d="M318 40 L296 34 L296 46 Z" fill={worldDef.accent} opacity="0.85" />
            <text
              x="170"
              y="41"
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
              y="65"
              textAnchor="middle"
              fill="#f5d0fe"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
              fontWeight="700"
              fontSize="11.2"
              letterSpacing="3.1"
            >
              EVEREST ZENITH V6.2
            </text>
          </svg>
        </button>
        <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] font-bold text-amber-200/90 tabular-nums">
          <Award className="w-3.5 h-3.5 text-amber-300" />
          <span>
            {t.pilotRankLabel} Nv.{hud.pilotLevel} · {hud.pilotTitle}
          </span>
          {hud.pilotBonusPct > 0 && (
            <span className="text-emerald-300 font-extrabold">(+{hud.pilotBonusPct}%)</span>
          )}
          {tapCount >= 2 && !hud.fnfUnlocked && (
            <span className="text-fuchsia-300 font-black tabular-nums">· ♪ {tapCount}/5</span>
          )}
        </div>
      </div>

      {/* Bottom controls staged cleanly below the spinning arena centerpiece */}
      <div className="pointer-events-auto flex flex-col gap-1.5 pb-0.5">
        {/* 7 Modes + 1-Tap Auto-Skills Toggle */}
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#07142b]/92 border border-sky-400/25">
          {modes.map((m) => {
            const active = hud.mode === m;
            const label =
              m === 'campaign'
                ? t.modeCampaign
                : m === 'infinite'
                ? t.modeInfinite
                : m === 'bossrush'
                ? t.modeBoss
                : m === 'daily'
                ? t.modeDaily
                : m === 'chaos'
                ? t.modeChaos
                : m === 'horde'
                ? t.modeHorde
                : t.modeRush;
            return (
              <button
                key={m}
                type="button"
                onClick={() => onSelectMode(m)}
                title={MODE_LABELS[m].desc}
                className={`py-1.5 px-1 rounded-lg text-[10px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? m === 'chaos'
                      ? 'bg-fuchsia-400 text-slate-950'
                      : m === 'horde'
                      ? 'bg-emerald-400 text-slate-950'
                      : m === 'rush'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-sky-400 text-slate-950'
                    : 'text-sky-200/80 hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onToggleAutoSkills}
            title="Activa habilidades y Shuttle automáticamente"
            className={`py-1.5 px-1 rounded-lg text-[10px] font-extrabold transition-colors whitespace-nowrap flex items-center justify-center gap-0.5 cursor-pointer ${
              hud.autoSkills
                ? 'bg-emerald-400/25 border border-emerald-400/60 text-emerald-200'
                : 'border border-slate-700/70 text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="w-2.5 h-2.5 shrink-0" />
            {hud.autoSkills ? t.autoSkillsOn : t.autoSkillsOff}
          </button>
        </div>

        {/* 10 Worlds (2x5) & 6 Difficulties */}
        <div className="flex flex-col gap-1">
          <div className="grid grid-cols-5 gap-0.5 p-0.5 rounded-lg bg-[#07142b]/88 border border-sky-400/20">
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
          <div className="grid grid-cols-7 gap-0.5 p-0.5 rounded-lg bg-[#07142b]/88 border border-sky-400/20">
            {DIFFICULTY_ORDER.map((dId) => {
              const d = DIFFICULTY_DEFS[dId];
              const active = hud.difficulty === dId;
              return (
                <button
                  key={dId}
                  type="button"
                  onClick={() => onSelectDifficulty(dId)}
                  title={d.desc}
                  className={`py-1 rounded text-[8px] font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                    active ? 'text-slate-950' : 'text-slate-300/80 hover:text-white'
                  }`}
                  style={{ backgroundColor: active ? d.color : 'transparent' }}
                >
                  {dId === 'zenith'
                    ? 'Cénit'
                    : dId === 'impossible'
                    ? 'Impos.'
                    : dId === 'omega'
                    ? 'Mega'
                    : d.name === 'Pesadilla'
                    ? 'Pro'
                    : d.name}
                </button>
              );
            })}
          </div>
          <p
            className={`text-center text-[10px] truncate px-1 ${
              hud.difficulty === 'zenith'
                ? 'text-purple-300 font-bold'
                : hud.difficulty === 'impossible' || hud.difficulty === 'omega'
                ? 'text-rose-300 font-bold'
                : 'text-sky-200/75'
            }`}
          >
            {hud.difficulty === 'zenith'
              ? 'Cénit V6: ¡20× Imposible! Enemigos 9M+ HP, jefes 150M+ HP (×25 botín)'
              : hud.difficulty === 'impossible'
              ? 'Imposible: enemigos 450k+ HP, jefes 7.5M+ HP · ¡Endgame absoluto!'
              : hud.difficulty === 'omega'
              ? 'Mega Ultra: recomendado con 12+ anillos y mejoras casi al máx.'
              : MODE_LABELS[hud.mode].desc}
          </p>
        </div>

        {/* Primary CTA + Story Mode + Cosmic Wheel */}
        <div className="flex flex-col gap-1">
          <div className="grid grid-cols-12 gap-1.5">
            <button
              type="button"
              onClick={onStart}
              className="col-span-6 h-12 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-black text-[13.5px] tracking-wide flex items-center justify-center gap-1.5 shadow-[0_6px_22px_rgba(14,165,233,0.42)] hover:brightness-105 active:scale-[0.98] transition-transform cursor-pointer px-2"
            >
              <Play className="w-4 h-4 fill-slate-950 shrink-0" />
              <span className="truncate">
                {isDaily
                  ? hud.daily.completedChallenge
                    ? t.repeatDaily
                    : t.dailyChallenge
                  : resumeStage > 1
                  ? `${t.continueStage} ${resumeStage}`
                  : t.play}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenStory}
              className="col-span-3 h-12 rounded-xl border border-amber-300/60 bg-gradient-to-br from-amber-500/25 to-rose-500/25 text-amber-200 font-black text-[10.5px] flex flex-col items-center justify-center leading-tight hover:brightness-110 active:scale-[0.98] transition-transform cursor-pointer px-1"
            >
              <span className="flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                {t.modeStory}
              </span>
              <span className="text-[9px] text-amber-100/85 tabular-nums">{storyDone}/{STORY_CHAPTERS.length}</span>
            </button>
            <button
              type="button"
              onClick={onOpenWheel}
              className={`col-span-3 h-12 rounded-xl border font-black text-[10.5px] flex flex-col items-center justify-center leading-tight hover:brightness-110 active:scale-[0.98] transition-transform cursor-pointer px-1 ${
                hud.wheelFreeReady
                  ? 'border-emerald-300 bg-gradient-to-br from-emerald-500/30 to-cyan-500/25 text-emerald-200'
                  : 'border-violet-400/50 bg-[#150c2e]/90 text-violet-200'
              }`}
            >
              <span className="flex items-center gap-1">
                <RotateCw className="w-3.5 h-3.5 shrink-0" />
                {t.wheelBtn}
              </span>
              <span className={`text-[9px] tabular-nums ${hud.wheelFreeReady ? 'text-emerald-300' : 'text-amber-300'}`}>
                {hud.wheelFreeReady ? t.free : '250g'}
              </span>
            </button>
          </div>
          {resumeStage > 1 && (
            <button
              type="button"
              onClick={onStartFresh}
              className="py-0.5 text-center text-[11px] font-bold text-sky-300/85 hover:text-sky-200 cursor-pointer"
            >
              {t.startFrom1}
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
            {t.btnRings}
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('relics')}
            className="h-9 rounded-lg border border-sky-400/30 bg-[#081936]/90 text-sky-100 text-[11px] font-bold flex items-center justify-center gap-1 hover:border-sky-300 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            {t.btnRelics}
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('missions')}
            className="h-9 rounded-lg border border-sky-400/30 bg-[#081936]/90 text-sky-100 text-[11px] font-bold flex items-center justify-center gap-1 hover:border-sky-300 whitespace-nowrap cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            {t.btnMissions}{hud.unclaimedCount > 0 ? ` (${hud.unclaimedCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('extras')}
            className="h-9 rounded-lg border border-sky-400/30 bg-[#081936]/90 text-sky-100 text-[11px] font-bold flex items-center justify-center gap-1 hover:border-sky-300 whitespace-nowrap cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5 text-violet-300 shrink-0" />
            {t.btnMore}
          </button>
        </div>

        {/* Single flat control hint line */}
        <p className="text-center text-[10px] text-sky-200/70 truncate">
          {t.controlHint}
        </p>
      </div>
    </div>
  );
}

