import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Disc, Music, Play, RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import { audio } from '../game/audio';
import { HudSnapshot } from '../game/types';

export interface FnfRewardResult {
  songId: string;
  score: number;
  accuracy: number;
  won: boolean;
  coinsEarned: number;
  crystalsEarned: number;
  essenceEarned: number;
}

interface FnfSecretModalProps {
  open: boolean;
  hud: HudSnapshot;
  onClose: () => void;
  onComplete: (result: FnfRewardResult) => void;
}

type LaneIndex = 0 | 1 | 2 | 3;

interface SongDef {
  id: 'tutorial' | 'dadbattle' | 'ballistic';
  title: string;
  opponentName: string;
  bpm: number;
  difficultyLabel: string;
  accent: string;
  durationSec: number;
  rewardMult: number;
  baseScale: number[];
}

interface ChartNote {
  id: number;
  time: number;
  lane: LaneIndex;
  freq: number;
  isOpponent: boolean;
  hit: boolean;
  missed: boolean;
}

const FNF_SONGS: SongDef[] = [
  {
    id: 'tutorial',
    title: 'Tutorial Spin',
    opponentName: 'Core Girl',
    bpm: 108,
    difficultyLabel: 'Fácil',
    accent: '#38bdf8',
    durationSec: 24,
    rewardMult: 1,
    baseScale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
  },
  {
    id: 'dadbattle',
    title: 'Dadbattle Core',
    opponentName: 'Daddy Vortex',
    bpm: 138,
    difficultyLabel: 'Normal',
    accent: '#c084fc',
    durationSec: 27,
    rewardMult: 1.8,
    baseScale: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0],
  },
  {
    id: 'ballistic',
    title: 'Ballistic Omega',
    opponentName: 'Whitty Ω',
    bpm: 172,
    difficultyLabel: 'Imposible',
    accent: '#f43f5e',
    durationSec: 30,
    rewardMult: 3.2,
    baseScale: [196.0, 233.08, 261.63, 293.66, 349.23, 392.0, 466.16],
  },
];

const LANE_META: {
  lane: LaneIndex;
  label: string;
  keyHint: string;
  color: string;
  bg: string;
}[] = [
  { lane: 0, label: 'IZQ', keyHint: '← / A', color: '#e879f9', bg: 'rgba(232, 121, 249, 0.22)' },
  { lane: 1, label: 'ABJ', keyHint: '↓ / S', color: '#22d3ee', bg: 'rgba(34, 211, 238, 0.22)' },
  { lane: 2, label: 'ARR', keyHint: '↑ / W', color: '#4ade80', bg: 'rgba(74, 222, 128, 0.22)' },
  { lane: 3, label: 'DER', keyHint: '→ / D', color: '#fb7185', bg: 'rgba(251, 113, 133, 0.22)' },
];

function LaneArrowIcon({ lane, className, style }: { lane: LaneIndex; className?: string; style?: React.CSSProperties }) {
  if (lane === 0) return <ArrowLeft className={className} style={style} />;
  if (lane === 1) return <ArrowDown className={className} style={style} />;
  if (lane === 2) return <ArrowUp className={className} style={style} />;
  return <ArrowRight className={className} style={style} />;
}

function buildSongChart(song: SongDef): ChartNote[] {
  const beatDur = 60 / song.bpm;
  const stepDur = song.id === 'ballistic' ? beatDur * 0.5 : song.id === 'dadbattle' ? beatDur * 0.5 : beatDur;
  const notes: ChartNote[] = [];
  let nid = 1;
  // Deterministic PRNG per song
  let seed = song.bpm * 97 + song.id.charCodeAt(0) * 131;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Call-and-response 4-beat phrases
  const startLead = 1.6;
  const totalBeats = Math.floor((song.durationSec - startLead - 1.2) / beatDur);
  const phraseBeats = 4;

  for (let bStart = 0; bStart < totalBeats; bStart += phraseBeats * 2) {
    const stepsPerPhrase = Math.round((phraseBeats * beatDur) / stepDur);
    const phrasePattern: { stepOffset: number; lane: LaneIndex; freq: number }[] = [];

    for (let s = 0; s < stepsPerPhrase; s++) {
      const density = song.id === 'ballistic' ? 0.78 : song.id === 'dadbattle' ? 0.62 : 0.72;
      if (s === 0 || rand() < density) {
        const lane = Math.floor(rand() * 4) as LaneIndex;
        const freq = song.baseScale[(lane + Math.floor(rand() * song.baseScale.length)) % song.baseScale.length];
        phrasePattern.push({ stepOffset: s, lane, freq });
      }
    }

    // Opponent turn (first 4 beats)
    for (const p of phrasePattern) {
      const t = startLead + bStart * beatDur + p.stepOffset * stepDur;
      if (t < song.durationSec - 0.8) {
        notes.push({
          id: nid++,
          time: t,
          lane: p.lane,
          freq: p.freq * 0.75,
          isOpponent: true,
          hit: false,
          missed: false,
        });
      }
    }

    // Player turn (next 4 beats - mirrors pattern with occasional double on harder tracks)
    for (const p of phrasePattern) {
      const t = startLead + (bStart + phraseBeats) * beatDur + p.stepOffset * stepDur;
      if (t < song.durationSec - 0.5) {
        notes.push({
          id: nid++,
          time: t,
          lane: p.lane,
          freq: p.freq,
          isOpponent: false,
          hit: false,
          missed: false,
        });
      }
    }
  }

  return notes.sort((a, b) => a.time - b.time);
}

const TRACK_HEIGHT = 240;
const RECEPTOR_Y = 204;

export function FnfSecretModal({ open, hud, onClose, onComplete }: FnfSecretModalProps) {
  const [selectedSongId, setSelectedSongId] = useState<SongDef['id']>('tutorial');
  const [stageState, setStageState] = useState<'select' | 'playing' | 'result'>('select');
  const [songTime, setSongTime] = useState(0);
  const [health, setHealth] = useState(50); // 0..100 (50 balanced)
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [judgement, setJudgement] = useState<{ text: string; color: string; id: number } | null>(null);
  const [oppPose, setOppPose] = useState<LaneIndex | null>(null);
  const [playerPose, setPlayerPose] = useState<LaneIndex | null>(null);
  const [pressedLanes, setPressedLanes] = useState<Record<LaneIndex, boolean>>({ 0: false, 1: false, 2: false, 3: false });
  const [resultSummary, setResultSummary] = useState<FnfRewardResult | null>(null);
  const [, setChartVersion] = useState(0);

  const song = useMemo(() => FNF_SONGS.find((s) => s.id === selectedSongId) ?? FNF_SONGS[0], [selectedSongId]);

  const notesRef = useRef<ChartNote[]>([]);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const songTimeRef = useRef<number>(0);
  const lastStepBeatRef = useRef<number>(-1);
  const healthRef = useRef<number>(50);
  const scoreRef = useRef<number>(0);
  const comboRef = useRef<number>(0);
  const maxComboRef = useRef<number>(0);
  const hitsRef = useRef<{ sick: number; good: number; bad: number; miss: number }>({
    sick: 0,
    good: 0,
    bad: 0,
    miss: 0,
  });
  const judgeSeqRef = useRef(1);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const finishSong = useCallback(
    (won: boolean) => {
      stopLoop();
      const { sick, good, bad, miss } = hitsRef.current;
      const total = Math.max(1, sick + good + bad + miss);
      const weighted = sick * 100 + good * 75 + bad * 40;
      const accuracy = Math.round((weighted / (total * 100)) * 100);
      const finalScore = scoreRef.current;
      const coinsEarned = won
        ? Math.max(45, Math.min(240, Math.round((finalScore * 0.015 + accuracy * 0.8) * song.rewardMult)))
        : 15;
      const crystalsEarned = won ? (song.id === 'ballistic' ? 3 : song.id === 'dadbattle' ? 2 : 1) : 0;
      const essenceEarned = won
        ? song.id === 'ballistic' && accuracy >= 75
          ? 2
          : song.id === 'dadbattle' && accuracy >= 80
          ? 1
          : 0
        : 0;

      const res: FnfRewardResult = {
        songId: song.id,
        score: finalScore,
        accuracy,
        won,
        coinsEarned,
        crystalsEarned,
        essenceEarned,
      };
      setResultSummary(res);
      setStageState('result');
      onComplete(res);
    },
    [onComplete, song.id, song.rewardMult, stopLoop]
  );

  const startSong = useCallback(
    (targetSong: SongDef = song) => {
      audio.unlock();
      stopLoop();
      notesRef.current = buildSongChart(targetSong);
      startTimeRef.current = performance.now();
      songTimeRef.current = 0;
      lastStepBeatRef.current = -1;
      healthRef.current = 50;
      scoreRef.current = 0;
      comboRef.current = 0;
      maxComboRef.current = 0;
      hitsRef.current = { sick: 0, good: 0, bad: 0, miss: 0 };

      setSongTime(0);
      setHealth(50);
      setScore(0);
      setCombo(0);
      setMaxCombo(0);
      setJudgement(null);
      setOppPose(null);
      setPlayerPose(null);
      setResultSummary(null);
      setStageState('playing');
      setChartVersion((n) => n + 1);
    },
    [song, stopLoop]
  );

  const triggerLaneHit = useCallback(
    (lane: LaneIndex) => {
      if (stageState !== 'playing') return;
      audio.unlock();
      const nowT = songTimeRef.current;
      setPressedLanes((prev) => ({ ...prev, [lane]: true }));
      setPlayerPose(lane);
      window.setTimeout(() => {
        setPressedLanes((prev) => ({ ...prev, [lane]: false }));
      }, 110);

      // Find closest unhit player note in this lane
      let bestNote: ChartNote | null = null;
      let bestDiff = Infinity;
      for (const n of notesRef.current) {
        if (n.isOpponent || n.hit || n.missed || n.lane !== lane) continue;
        const diff = Math.abs(n.time - nowT);
        if (diff <= 0.19 && diff < bestDiff) {
          bestDiff = diff;
          bestNote = n;
        }
      }

      if (!bestNote) {
        // Ghost tap penalty
        audio.playFnfMiss();
        comboRef.current = 0;
        healthRef.current = Math.max(0, healthRef.current - 3);
        setCombo(0);
        setHealth(healthRef.current);
        setJudgement({ text: 'MISS', color: '#fb7185', id: judgeSeqRef.current++ });
        if (healthRef.current <= 0) {
          finishSong(false);
        }
        return;
      }

      bestNote.hit = true;
      audio.playFnfNote(bestNote.freq, 0.16, false);

      let pts = 350;
      let label = 'SICK!!';
      let color = '#22d3ee';
      let hpGain = 4.5;
      if (bestDiff <= 0.065) {
        hitsRef.current.sick += 1;
      } else if (bestDiff <= 0.125) {
        pts = 200;
        label = 'GOOD!';
        color = '#4ade80';
        hpGain = 3.0;
        hitsRef.current.good += 1;
      } else {
        pts = 90;
        label = 'BAD';
        color = '#fbbf24';
        hpGain = 1.2;
        hitsRef.current.bad += 1;
      }

      comboRef.current += 1;
      if (comboRef.current > maxComboRef.current) maxComboRef.current = comboRef.current;
      scoreRef.current += pts + Math.min(200, comboRef.current * 4);
      healthRef.current = Math.min(100, healthRef.current + hpGain);

      setCombo(comboRef.current);
      setMaxCombo(maxComboRef.current);
      setScore(scoreRef.current);
      setHealth(healthRef.current);
      setJudgement({ text: `${label} ${comboRef.current > 1 ? `×${comboRef.current}` : ''}`, color, id: judgeSeqRef.current++ });
      setChartVersion((n) => n + 1);
    },
    [finishSong, stageState]
  );

  // Main 60fps rhythm RAF loop
  useEffect(() => {
    if (!open || stageState !== 'playing') return;

    const beatDur = 60 / song.bpm;
    const halfBeat = beatDur / 2;

    const tick = (now: number) => {
      const elapsed = (now - startTimeRef.current) / 1000;
      songTimeRef.current = elapsed;
      setSongTime(elapsed);

      // Backing beat metronome
      const stepIdx = Math.floor(elapsed / halfBeat);
      if (stepIdx > lastStepBeatRef.current && elapsed > 0.25) {
        lastStepBeatRef.current = stepIdx;
        if (stepIdx % 4 === 0) audio.playFnfDrum('kick');
        else if (stepIdx % 4 === 2) audio.playFnfDrum('snare');
        else audio.playFnfDrum('hat');
      }

      // Trigger opponent notes automatically + check missed player notes
      let dirty = false;
      for (const n of notesRef.current) {
        if (n.isOpponent && !n.hit && elapsed >= n.time) {
          n.hit = true;
          dirty = true;
          audio.playFnfNote(n.freq, 0.14, true);
          setOppPose(n.lane);
        } else if (!n.isOpponent && !n.hit && !n.missed && elapsed - n.time > 0.19) {
          n.missed = true;
          dirty = true;
          hitsRef.current.miss += 1;
          comboRef.current = 0;
          healthRef.current = Math.max(0, healthRef.current - 7.5);
          audio.playFnfMiss();
          setCombo(0);
          setHealth(healthRef.current);
          setJudgement({ text: 'MISS', color: '#fb7185', id: judgeSeqRef.current++ });
          if (healthRef.current <= 0) {
            finishSong(false);
            return;
          }
        }
      }
      if (dirty) setChartVersion((v) => v + 1);

      if (elapsed >= song.durationSec) {
        finishSong(healthRef.current > 0);
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => stopLoop();
  }, [finishSong, open, song.bpm, song.durationSec, stageState, stopLoop]);

  // Keyboard controls (Arrows + WASD + DFJK)
  useEffect(() => {
    if (!open || stageState !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      let lane: LaneIndex | null = null;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') lane = 0;
      else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'KeyF') lane = 1;
      else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyJ') lane = 2;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'KeyK') lane = 3;
      if (lane !== null) {
        e.preventDefault();
        e.stopPropagation();
        triggerLaneHit(lane);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, stageState, triggerLaneHit]);

  useEffect(() => {
    if (!open) {
      stopLoop();
      setStageState('select');
    }
  }, [open, stopLoop]);

  if (!open) return null;

  const scrollWindowSec = song.id === 'ballistic' ? 1.05 : song.id === 'dadbattle' ? 1.28 : 1.55;
  const visiblePlayerNotes = notesRef.current.filter(
    (n) => !n.isOpponent && !n.hit && !n.missed && n.time - songTime <= scrollWindowSec && n.time - songTime >= -0.22
  );
  const progressPct = Math.min(100, Math.round((songTime / song.durationSec) * 100));
  const beatPulse = Math.abs(Math.sin((songTime * song.bpm * Math.PI) / 60));

  const rankBadge = (acc: number) =>
    acc >= 96 ? 'Ω' : acc >= 90 ? 'SS' : acc >= 82 ? 'S' : acc >= 70 ? 'A' : acc >= 55 ? 'B' : 'C';

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-[#06091a]/98 safe-top safe-bottom p-3 animate-fade-in-fast">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-fuchsia-400/30">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-fuchsia-500 to-cyan-400 flex items-center justify-center text-slate-950 shrink-0">
            <Music className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-black text-white tracking-wide truncate">FRIDAY NIGHT SPINNIN&apos;</h2>
            <p className="text-[10px] text-fuchsia-300 font-bold tabular-nums">
              Modo Secreto V5 · Récord: {hud.fnfBestScore}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            stopLoop();
            onClose();
          }}
          aria-label="Cerrar modo FNF"
          className="h-9 w-9 rounded-lg border border-fuchsia-400/35 bg-[#120b2c] flex items-center justify-center text-fuchsia-100 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* SONG SELECTOR */}
      {stageState === 'select' && (
        <div className="flex-1 flex flex-col justify-between py-3 gap-3 overflow-y-auto">
          <div className="space-y-2">
            <div className="text-xs font-extrabold text-cyan-200 px-0.5">Elige tu batalla musical:</div>
            {FNF_SONGS.map((s) => {
              const active = s.id === selectedSongId;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSongId(s.id)}
                  className={`w-full rounded-xl border-2 p-3 text-left transition-colors cursor-pointer ${
                    active ? 'bg-[#17123a]' : 'bg-[#0b1026] opacity-80 hover:opacity-100'
                  }`}
                  style={{ borderColor: active ? s.accent : 'rgba(100,116,139,0.4)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-white" style={{ color: s.accent }}>
                      {s.title}
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded bg-slate-900 text-slate-200 tabular-nums">
                      {s.bpm} BPM · {s.difficultyLabel}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-300">
                    <span>Rival: {s.opponentName}</span>
                    <span className="text-amber-300 font-bold tabular-nums">Premio ×{s.rewardMult}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-cyan-400/25 bg-[#0a132b] p-3 space-y-1.5 text-[11px] text-slate-200">
            <div className="font-black text-cyan-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Cómo jugar
            </div>
            <p className="leading-snug text-slate-300">
              Primero canta tu rival; después pulsa las 4 flechas en pantalla (o teclas <span className="text-white font-bold">← ↓ ↑ → / WASD / DFJK</span>) cuando bajen al receptor para ganar oro, cristales ♦ y Esencia.
            </p>
          </div>

          <button
            type="button"
            onClick={() => startSong(song)}
            className="h-12 w-full rounded-xl bg-gradient-to-r from-fuchsia-400 via-cyan-300 to-emerald-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-[0_6px_24px_rgba(232,121,249,0.4)] cursor-pointer active:scale-[0.98] transition-transform"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            ¡BATALLA FUNKIN&apos;! ({song.title})
          </button>
        </div>
      )}

      {/* ACTIVE RHYTHM STAGE */}
      {stageState === 'playing' && (
        <div className="flex-1 flex flex-col justify-between pt-2 gap-2">
          {/* Top Stats + FNF Tug-of-War Health Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-black tabular-nums px-0.5">
              <span className="text-amber-300">PTS: {score}</span>
              <span style={{ color: song.accent }}>{song.title} · {progressPct}%</span>
              <span className="text-cyan-300">COMBO ×{combo}</span>
            </div>

            {/* Tug-of-war Health Meter */}
            <div className="relative h-4 rounded-full border border-slate-500/70 bg-rose-600/80 overflow-hidden">
              <div
                className="absolute inset-y-0 right-0 bg-emerald-400 transition-all duration-75"
                style={{ width: `${Math.max(0, Math.min(100, health))}%` }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-slate-950 transition-all duration-75"
                style={{ left: `calc(${100 - health}% - 6px)` }}
              />
            </div>

            {/* Dual Animated Dancers Stage */}
            <div className="relative h-20 rounded-xl border border-fuchsia-400/25 bg-gradient-to-b from-[#140b2c] to-[#080f24] flex items-center justify-around px-3 overflow-hidden">
              {/* Opponent Dancer */}
              <div
                className="flex flex-col items-center transition-transform duration-75"
                style={{
                  transform: `scale(${1 + beatPulse * 0.06}) translate(${oppPose === 0 ? -6 : oppPose === 3 ? 6 : 0}px, ${oppPose === 1 ? 4 : oppPose === 2 ? -5 : 0}px)`,
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl border-2 flex items-center justify-center font-black text-white shadow-lg"
                  style={{ borderColor: song.accent, backgroundColor: `${song.accent}35` }}
                >
                  {oppPose !== null ? <LaneArrowIcon lane={oppPose} className="w-5 h-5" /> : <Disc className="w-5 h-5" />}
                </div>
                <span className="mt-0.5 text-[9.5px] font-bold text-rose-200">{song.opponentName}</span>
              </div>

              {/* Center Judgement Pop */}
              <div className="text-center min-w-[96px]">
                {judgement ? (
                  <div
                    key={judgement.id}
                    className="text-sm font-black tracking-wide animate-fade-in-fast"
                    style={{ color: judgement.color }}
                  >
                    {judgement.text}
                  </div>
                ) : (
                  <div className="text-[10px] font-bold text-slate-400">ESCUCHA Y RESPONDE</div>
                )}
              </div>

              {/* Player Dancer (Spin Boyfriend) */}
              <div
                className="flex flex-col items-center transition-transform duration-75"
                style={{
                  transform: `scale(${1 + beatPulse * 0.06}) translate(${playerPose === 0 ? -6 : playerPose === 3 ? 6 : 0}px, ${playerPose === 1 ? 4 : playerPose === 2 ? -5 : 0}px)`,
                }}
              >
                <div className="w-10 h-10 rounded-xl border-2 border-cyan-300 bg-cyan-400/25 flex items-center justify-center font-black text-cyan-200 shadow-lg">
                  {playerPose !== null ? <LaneArrowIcon lane={playerPose} className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                </div>
                <span className="mt-0.5 text-[9.5px] font-bold text-cyan-200">BF Núcleo</span>
              </div>
            </div>
          </div>

          {/* Falling Notes Highway */}
          <div
            className="relative flex-1 min-h-[240px] max-h-[270px] rounded-xl border border-sky-400/25 bg-[#050a1a] overflow-hidden grid grid-cols-4"
            style={{ height: TRACK_HEIGHT }}
          >
            {LANE_META.map((meta) => {
              const isPressed = pressedLanes[meta.lane];
              return (
                <div
                  key={meta.lane}
                  className="relative border-r last:border-r-0 border-slate-800/70"
                  style={{ backgroundColor: isPressed ? meta.bg : 'transparent' }}
                >
                  {/* Target Receptor at bottom */}
                  <div
                    className="absolute left-1/2 -translate-x-1/2 w-11 h-11 rounded-xl border-2 flex items-center justify-center transition-transform duration-75"
                    style={{
                      top: RECEPTOR_Y - 22,
                      borderColor: isPressed ? '#ffffff' : `${meta.color}99`,
                      backgroundColor: isPressed ? meta.color : 'rgba(15,23,42,0.75)',
                      transform: isPressed ? 'scale(1.08)' : 'scale(1)',
                    }}
                  >
                    <LaneArrowIcon lane={meta.lane} className="w-5 h-5" style={{ color: isPressed ? '#020617' : meta.color }} />
                  </div>
                </div>
              );
            })}

            {/* Active Falling Player Arrows */}
            {visiblePlayerNotes.map((n) => {
              const meta = LANE_META[n.lane];
              const dt = n.time - songTime;
              const y = RECEPTOR_Y - (dt / scrollWindowSec) * RECEPTOR_Y;
              const leftPct = n.lane * 25 + 12.5;
              return (
                <div
                  key={n.id}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-xl border-2 flex items-center justify-center shadow-md"
                  style={{
                    left: `${leftPct}%`,
                    top: y,
                    borderColor: '#ffffff',
                    backgroundColor: meta.color,
                  }}
                >
                  <LaneArrowIcon lane={n.lane} className="w-6 h-6 text-slate-950" />
                </div>
              );
            })}
          </div>

          {/* 4 Large Mobile Touch Lane Pads (≥56px touch target) */}
          <div className="grid grid-cols-4 gap-1.5 pb-1">
            {LANE_META.map((meta) => (
              <button
                key={meta.lane}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  triggerLaneHit(meta.lane);
                }}
                className="min-h-[58px] rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 font-black cursor-pointer active:scale-95 transition-transform select-none touch-none"
                style={{
                  borderColor: meta.color,
                  backgroundColor: pressedLanes[meta.lane] ? meta.color : `${meta.color}24`,
                  color: pressedLanes[meta.lane] ? '#020617' : meta.color,
                }}
              >
                <LaneArrowIcon lane={meta.lane} className="w-6 h-6" />
                <span className="text-[9px] opacity-85">{meta.keyHint}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* RESULT SUMMARY */}
      {stageState === 'result' && resultSummary && (
        <div className="flex-1 flex flex-col justify-center items-center text-center gap-4 px-2">
          <Trophy className={`w-12 h-12 ${resultSummary.won ? 'text-amber-300' : 'text-rose-400'}`} />
          <div>
            <h3 className={`text-xl font-black ${resultSummary.won ? 'text-emerald-300' : 'text-rose-400'}`}>
              {resultSummary.won ? '¡VICTORIA FUNKIN!' : '¡CASI! INTÉNTALO DE NUEVO'}
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              {song.title} · Rango{' '}
              <span className="text-amber-300 font-black">{rankBadge(resultSummary.accuracy)}</span>
            </p>
          </div>

          <div className="w-full grid grid-cols-3 gap-2 tabular-nums">
            <div className="rounded-xl border border-sky-400/25 bg-[#0b1736] p-2.5">
              <div className="text-sm font-black text-white">{resultSummary.score}</div>
              <div className="text-[10px] text-sky-200/75">Puntuación</div>
            </div>
            <div className="rounded-xl border border-sky-400/25 bg-[#0b1736] p-2.5">
              <div className="text-sm font-black text-cyan-300">{resultSummary.accuracy}%</div>
              <div className="text-[10px] text-sky-200/75">Precisión</div>
            </div>
            <div className="rounded-xl border border-sky-400/25 bg-[#0b1736] p-2.5">
              <div className="text-sm font-black text-fuchsia-300">×{maxCombo}</div>
              <div className="text-[10px] text-sky-200/75">Máx Combo</div>
            </div>
          </div>

          <div className="w-full rounded-xl border border-amber-300/40 bg-amber-400/10 px-3 py-2.5 text-xs font-black text-amber-200 tabular-nums">
            Recompensa: +{resultSummary.coinsEarned} oro · +{resultSummary.crystalsEarned} ♦ · +{resultSummary.essenceEarned} Esencia
          </div>

          <div className="w-full grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => startSong(song)}
              className="h-11 rounded-xl bg-cyan-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Repetir
            </button>
            <button
              type="button"
              onClick={() => setStageState('select')}
              className="h-11 rounded-xl border border-fuchsia-400/45 bg-[#160e33] text-fuchsia-200 font-black text-xs cursor-pointer"
            >
              Elegir Canción
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
