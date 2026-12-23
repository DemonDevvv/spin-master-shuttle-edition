import { ArrowRight, BookOpen, Coins, Home, Play, RotateCcw, Star, Trophy, Wrench } from 'lucide-react';
import { DIFFICULTY_DEFS, formatCompactCoins, WORLD_DEFS } from '../game/config';
import { getDict } from '../game/i18n';
import { HudSnapshot } from '../game/types';

interface EndModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onNextStage: () => void;
  onContinue: () => void;
  onRestart: () => void;
  onOpenUpgrades: () => void;
  onReturnTitle: () => void;
  onStoryOutro?: (chapterId: number) => void;
}

export function EndModal({
  hud,
  onResume,
  onNextStage,
  onContinue,
  onRestart,
  onOpenUpgrades,
  onReturnTitle,
  onStoryOutro,
}: EndModalProps) {
  if (hud.phase !== 'paused' && hud.phase !== 'stage_clear' && hud.phase !== 'gameover' && hud.phase !== 'victory') {
    return null;
  }

  const t = getDict(hud.lang);
  const isDaily = hud.mode === 'daily';
  const isChaos = hud.mode === 'chaos';
  const isStory = hud.mode === 'story';
  const isHorde = hud.mode === 'horde';
  const isRush = hud.mode === 'rush';
  const storyStars = isStory ? hud.story.stars[hud.storyChapterId] || 0 : 0;
  const titleMap = {
    paused: t.pauseTitle,
    stage_clear: isDaily
      ? t.stageClearTitle
      : isStory
      ? `${t.storyChapterLabel} ${hud.storyChapterId}`
      : isHorde
      ? `OLEADA ${hud.stage}`
      : isChaos
      ? `CAOS ${hud.stage}`
      : `${t.stageClearTitle} · ${hud.stage}`,
    gameover: t.gameOverTitle,
    victory: isStory
      ? t.storyVictoryTitle
      : isRush
      ? `${t.modeRush} · ${t.victoryTitle}`
      : isDaily
      ? t.dailyChallenge
      : t.victoryTitle,
  };

  const accentMap = {
    paused: 'text-sky-300',
    stage_clear: 'text-emerald-300',
    gameover: 'text-rose-400',
    victory: 'text-amber-300',
  };

  const statRows = [
    { label: 'DPS medio', value: formatCompactCoins(hud.stats.dps).replace(/g$/, '') },
    { label: 'Críticos', value: String(hud.stats.crits) },
    { label: 'Mejor racha', value: String(hud.stats.bestStreak) },
    { label: 'Sobrecargas', value: String(hud.stats.shuttleBurstsUsed) },
    { label: 'Sinergias', value: String(hud.stats.synergiesTriggered) },
    { label: 'Oro ganado', value: formatCompactCoins(hud.stats.coinsEarned).replace(/g$/, '') },
    { label: 'Élites', value: String(hud.stats.elitesKilled) },
    { label: 'Ev. Caos', value: String(hud.stats.chaosEventsTriggered) },
    { label: 'Esencia', value: String(hud.stats.essenceEarned) },
  ];

  const worldDef = WORLD_DEFS[hud.world];
  const diffDef = DIFFICULTY_DEFS[hud.difficulty];

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-[#020612]/84 animate-fade-in-fast">
      <div className="w-full max-w-[360px] rounded-2xl border-2 border-sky-400/50 bg-[#07152e] p-5 shadow-[0_18px_48px_rgba(0,0,0,0.85)]">
        <div className="text-center">
          {hud.phase === 'victory' && <Trophy className="w-8 h-8 text-amber-300 mx-auto mb-1" />}
          <h2 className={`text-xl font-black tracking-wide ${accentMap[hud.phase]}`}>
            {titleMap[hud.phase]}
          </h2>
          {isStory && (hud.phase === 'stage_clear' || hud.phase === 'victory') && (
            <div className="mt-1.5 flex items-center justify-center gap-1">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-5 h-5 ${s <= storyStars ? 'fill-amber-300 text-amber-300' : 'text-slate-600'}`}
                />
              ))}
            </div>
          )}
          <p className="mt-1 text-xs text-sky-200/80 tabular-nums">
            {worldDef.name} · {diffDef.name}
          </p>
          <p className="mt-0.5 text-[11px] text-sky-300/70 tabular-nums">
            {hud.mode === 'infinite' || isRush
              ? `${t.scoreLabel}: ${formatCompactCoins(hud.stats.score).replace(/g$/, '')} · ${t.recordLabel} ${formatCompactCoins(hud.bestScore[hud.mode]).replace(/g$/, '')}`
              : `${t.scoreLabel}: ${formatCompactCoins(hud.stats.score).replace(/g$/, '')} · ${t.recordLabel} ${hud.bestStage[hud.mode]}`}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {statRows.map((s) => (
            <div key={s.label} className="rounded-xl border border-sky-400/20 bg-[#0b2042] px-2 py-2 text-center">
              <div className="text-sm font-black text-white tabular-nums">{s.value}</div>
              <div className="text-[10px] text-sky-200/70">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {hud.phase === 'paused' && (
            <button
              type="button"
              onClick={onResume}
              className="h-11 w-full rounded-xl bg-sky-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              {t.resume}
            </button>
          )}

          {hud.phase === 'stage_clear' && (
            <>
              {isStory && onStoryOutro && (
                <button
                  type="button"
                  onClick={() => onStoryOutro(hud.storyChapterId)}
                  className="h-11 w-full rounded-xl bg-gradient-to-r from-amber-400 to-rose-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  {t.storyContinue}
                </button>
              )}
              <button
                type="button"
                onClick={onNextStage}
                className="h-11 w-full rounded-xl bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {t.nextStage}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenUpgrades}
                className="h-10 w-full rounded-xl border border-sky-400/40 bg-[#0d2750] text-sky-100 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5 text-sky-300" />
                {t.improveFirst}
              </button>
            </>
          )}

          {hud.phase === 'gameover' && (
            <>
              <button
                type="button"
                onClick={onContinue}
                className="h-11 w-full rounded-xl bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer tabular-nums"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                {t.quickContinue}
                <span className="flex items-center gap-0.5 text-xs font-extrabold opacity-80">
                  (<Coins className="w-3 h-3" />
                  {hud.coins >= hud.continueCost ? hud.continueCost : t.free})
                </span>
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="h-10 w-full rounded-xl bg-sky-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.restartRun}
              </button>
            </>
          )}

          {hud.phase === 'victory' && (
            <button
              type="button"
              onClick={onRestart}
              className="h-11 w-full rounded-xl bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t.playAgain}
            </button>
          )}

          <div className="grid grid-cols-2 gap-2 pt-0.5">
            {hud.phase !== 'stage_clear' && (
              <button
                type="button"
                onClick={onRestart}
                className="h-9 rounded-xl border border-sky-400/25 bg-[#0a1d3d] text-sky-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.restart}
              </button>
            )}
            <button
              type="button"
              onClick={onReturnTitle}
              className={`h-9 rounded-xl border border-sky-400/25 bg-[#0a1d3d] text-sky-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                hud.phase === 'stage_clear' ? 'col-span-2' : ''
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              {t.mainMenu}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
