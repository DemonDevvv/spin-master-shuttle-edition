import { useEffect, useState } from 'react';
import { BookOpen, ChevronRight, Coins, Diamond, Lock, Play, ShieldAlert, Sparkles, Star, X } from 'lucide-react';
import { getDict } from '../game/i18n';
import {
  getStoryChapter,
  STORY_ACTS,
  STORY_CHAPTERS,
  STORY_CHARACTERS,
  STORY_MILESTONES,
} from '../game/story';
import { HudSnapshot } from '../game/types';

export type StoryCutsceneState = {
  chapterId: number;
  kind: 'intro' | 'outro';
};

interface StoryModalProps {
  open: boolean;
  hud: HudSnapshot;
  cutscene: StoryCutsceneState | null;
  onClose: () => void;
  onSelectChapter: (chapterId: number) => void;
  onClaimMilestone: (chapters: number) => void;
  onCutsceneFinish: (chapterId: number, kind: 'intro' | 'outro') => void;
}

export function StoryModal({
  open,
  hud,
  cutscene,
  onClose,
  onSelectChapter,
  onClaimMilestone,
  onCutsceneFinish,
}: StoryModalProps) {
  const t = getDict(hud.lang);
  const currentUnlockedAct = Math.min(STORY_ACTS.length, Math.max(1, Math.ceil((hud.story.unlockedChapter || 1) / 5)));
  const [selectedAct, setSelectedAct] = useState(currentUnlockedAct);
  const [lineIdx, setLineIdx] = useState(0);

  useEffect(() => {
    if (cutscene) {
      setLineIdx(0);
    }
  }, [cutscene?.chapterId, cutscene?.kind]);

  useEffect(() => {
    if (open && !cutscene) {
      setSelectedAct(currentUnlockedAct);
    }
  }, [open, cutscene, currentUnlockedAct]);

  if (!open && !cutscene) return null;

  // ---------- CUTSCENE DIALOGUE MODE ----------
  if (cutscene) {
    const ch = getStoryChapter(cutscene.chapterId);
    const lines = cutscene.kind === 'intro' ? ch.intro : ch.outro;
    const safeIdx = Math.min(lineIdx, Math.max(0, lines.length - 1));
    const currentLine = lines[safeIdx];
    const speaker = STORY_CHARACTERS[currentLine.speaker];
    const isLast = safeIdx >= lines.length - 1;

    return (
      <div className="absolute inset-0 z-50 flex flex-col justify-end p-3 bg-[#020612]/88 animate-fade-in-fast">
        <div className="w-full rounded-2xl border-2 border-sky-400/55 bg-[#07152e]/98 p-4 shadow-[0_18px_52px_rgba(0,0,0,0.9)]">
          {/* Header: Chapter badge + Skip */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-sky-400/20">
            <div className="min-w-0">
              <div className="text-[10px] font-black tracking-widest uppercase text-sky-300">
                {t.storyActLabel} {ch.act} · {t.storyChapterLabel} {ch.id}
              </div>
              <div className="text-sm font-black text-white truncate">{ch.title}</div>
            </div>
            <button
              type="button"
              onClick={() => onCutsceneFinish(ch.id, cutscene.kind)}
              className="px-2.5 py-1 rounded-lg border border-sky-400/30 bg-[#0b2042] text-[11px] font-bold text-sky-200 hover:border-sky-300 cursor-pointer shrink-0"
            >
              {t.storySkip}
            </button>
          </div>

          {/* Character crest + dialogue box */}
          <div className="mt-3 flex items-start gap-3">
            <div
              className="w-14 h-14 rounded-xl border-2 flex flex-col items-center justify-center shrink-0 shadow-lg"
              style={{
                borderColor: speaker.color,
                background: `radial-gradient(circle at 30% 30%, ${speaker.color}40, #050c1d 80%)`,
              }}
            >
              <span className="text-lg font-black leading-none" style={{ color: speaker.color }}>
                {speaker.crest}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-xs font-black" style={{ color: speaker.color }}>
                  {speaker.name}
                </span>
                <span className="text-[10px] text-slate-400 font-semibold">{speaker.role}</span>
              </div>
              <p className="mt-1.5 text-[13px] leading-snug text-slate-100 min-h-[54px]">
                “{currentLine.text}”
              </p>
            </div>
          </div>

          {/* Progress dots + Next/Play action */}
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {lines.map((_, i) => (
                <span
                  key={i}
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width: i === safeIdx ? 18 : 6,
                    backgroundColor: i === safeIdx ? speaker.color : 'rgba(148,163,184,0.35)',
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                if (isLast) onCutsceneFinish(ch.id, cutscene.kind);
                else setLineIdx((n) => n + 1);
              }}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
            >
              {isLast ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-slate-950" />
                  {cutscene.kind === 'intro' ? t.storyPlay : t.storyContinue}
                </>
              ) : (
                <>
                  {t.storyNext}
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- STORY HUB MODE ----------
  const actDef = STORY_ACTS.find((a) => a.act === selectedAct) ?? STORY_ACTS[0];
  const actChapters = STORY_CHAPTERS.filter((c) => c.act === selectedAct);
  const completedCount = Object.values(hud.story.stars).filter((s) => s > 0).length;
  const totalStars = Object.values(hud.story.stars).reduce((acc, s) => acc + s, 0);

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-[#040b1b]/96 safe-top safe-bottom animate-fade-in-fast">
      {/* Header */}
      <div className="px-3.5 pt-3 pb-2 border-b border-sky-400/25 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-[15px] font-black text-white flex items-center gap-1.5 truncate">
            <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
            {t.storyHubTitle}
          </h2>
          <p className="text-[10.5px] text-sky-200/75 tabular-nums flex items-center gap-2">
            <span>{completedCount}/{STORY_CHAPTERS.length} {t.storyChapterLabel}</span>
            <span className="text-amber-300 font-bold flex items-center gap-0.5">
              <Star className="w-3 h-3 fill-amber-300" />
              {totalStars}/{STORY_CHAPTERS.length * 3}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.storyClose}
          className="h-9 w-9 rounded-lg border border-sky-400/35 bg-[#0b2042] flex items-center justify-center text-sky-100 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Acts Selector (12 Acts) */}
      <div className="px-3 pt-2.5">
        <div className="grid grid-cols-6 gap-1">
          {STORY_ACTS.map((act) => {
            const active = act.act === selectedAct;
            const actStart = (act.act - 1) * 5 + 1;
            const unlocked = hud.story.unlockedChapter >= actStart;
            return (
              <button
                key={act.act}
                type="button"
                onClick={() => setSelectedAct(act.act)}
                className={`py-1.5 rounded-lg border text-[10px] font-black cursor-pointer transition-colors ${
                  active
                    ? 'text-slate-950 border-transparent'
                    : unlocked
                    ? 'bg-[#091a38] text-sky-200 border-sky-400/25'
                    : 'bg-[#061024] text-slate-500 border-slate-700/60'
                }`}
                style={{ backgroundColor: active ? act.color : undefined }}
              >
                {t.storyActLabel[0]}
                {act.act}
              </button>
            );
          })}
        </div>
        <div className="mt-2 rounded-xl border border-sky-400/20 bg-[#081733] px-3 py-2">
          <div className="text-xs font-black" style={{ color: actDef.color }}>
            {actDef.title}
          </div>
          <div className="text-[10.5px] text-slate-300/85">{actDef.desc}</div>
        </div>
      </div>

      {/* Chapters list (5 per Act) */}
      <div className="flex-1 overflow-y-auto px-3 py-2.5 flex flex-col gap-2">
        {actChapters.map((ch) => {
          const unlocked = ch.id <= hud.story.unlockedChapter;
          const stars = hud.story.stars[ch.id] || 0;
          return (
            <button
              key={ch.id}
              type="button"
              disabled={!unlocked}
              onClick={() => onSelectChapter(ch.id)}
              className={`w-full text-left rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                !unlocked
                  ? 'border-slate-800 bg-[#060f20] opacity-60 cursor-not-allowed'
                  : ch.isBoss
                  ? 'border-rose-400/50 bg-[#1a0b1a] hover:border-rose-300 cursor-pointer'
                  : 'border-sky-400/30 bg-[#0a1d3e] hover:border-sky-300 cursor-pointer'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[10px] font-black tabular-nums px-1.5 py-0.5 rounded ${
                      ch.isBoss ? 'bg-rose-500/25 text-rose-300' : 'bg-sky-500/20 text-sky-300'
                    }`}
                  >
                    #{ch.id}
                  </span>
                  <span className="text-xs font-black text-white truncate">{ch.title}</span>
                  {ch.isBoss && <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                </div>
                <p className="mt-0.5 text-[10.5px] text-slate-300/80 truncate">{ch.subtitle}</p>
                <div className="mt-1 flex items-center gap-2 text-[10px] font-bold tabular-nums">
                  <span className="text-amber-300 flex items-center gap-0.5">
                    <Coins className="w-3 h-3" />
                    {ch.rewardCoins}
                  </span>
                  <span className="text-violet-300 flex items-center gap-0.5">
                    <Diamond className="w-3 h-3" />
                    {ch.rewardCrystals}
                  </span>
                  {ch.rewardEssence > 0 && (
                    <span className="text-fuchsia-300 flex items-center gap-0.5">
                      <Sparkles className="w-3 h-3" />
                      {ch.rewardEssence}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-1 shrink-0">
                {unlocked ? (
                  <>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= stars ? 'fill-amber-300 text-amber-300' : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-black text-cyan-300 flex items-center gap-0.5">
                      <Play className="w-3 h-3 fill-cyan-300" />
                      {t.storyPlay}
                    </span>
                  </>
                ) : (
                  <Lock className="w-4 h-4 text-slate-500" />
                )}
              </div>
            </button>
          );
        })}

        {/* Story Milestones Section */}
        <div className="mt-2 pt-2 border-t border-sky-400/20">
          <div className="text-[11px] font-black text-amber-300 mb-1.5 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            {t.storyMilestones}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {STORY_MILESTONES.map((ms) => {
              const claimed = hud.story.claimedMilestones.includes(ms.chapters);
              const ready = !claimed && completedCount >= ms.chapters;
              return (
                <button
                  key={ms.chapters}
                  type="button"
                  disabled={!ready}
                  onClick={() => onClaimMilestone(ms.chapters)}
                  className={`rounded-xl border p-2 text-left transition-colors ${
                    claimed
                      ? 'border-emerald-500/30 bg-emerald-950/25 opacity-70'
                      : ready
                      ? 'border-amber-300 bg-amber-500/15 cursor-pointer hover:bg-amber-500/25'
                      : 'border-slate-700/60 bg-[#071226] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-black">
                    <span className={claimed ? 'text-emerald-300' : ready ? 'text-amber-200' : 'text-slate-300'}>
                      {ms.chapters}/{STORY_CHAPTERS.length}
                    </span>
                    <span className={claimed ? 'text-emerald-300' : ready ? 'text-amber-300' : 'text-slate-500'}>
                      {claimed ? t.storyClaimed : ready ? t.storyClaim : t.storyLocked}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[9.5px] text-slate-300/80 tabular-nums">
                    +{ms.coins}🪙 +{ms.crystals}♦ +{ms.essence}✦
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
