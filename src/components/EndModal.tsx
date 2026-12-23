import { ArrowRight, Coins, Home, Play, RotateCcw, Trophy, Wrench } from 'lucide-react';
import { DIFFICULTY_DEFS, WORLD_DEFS } from '../game/config';
import { HudSnapshot } from '../game/types';

interface EndModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onNextStage: () => void;
  onContinue: () => void;
  onRestart: () => void;
  onOpenUpgrades: () => void;
  onReturnTitle: () => void;
}

export function EndModal({
  hud,
  onResume,
  onNextStage,
  onContinue,
  onRestart,
  onOpenUpgrades,
  onReturnTitle,
}: EndModalProps) {
  if (hud.phase !== 'paused' && hud.phase !== 'stage_clear' && hud.phase !== 'gameover' && hud.phase !== 'victory') {
    return null;
  }

  const isDaily = hud.mode === 'daily';
  const isChaos = hud.mode === 'chaos';
  const titleMap = {
    paused: 'Pausa',
    stage_clear: isDaily
      ? 'Reto diario superado'
      : isChaos
      ? `CAOS ${hud.stage} superado`
      : `STAGE ${hud.stage} superado`,
    gameover: 'Núcleo destruido',
    victory: isDaily
      ? '¡Reto diario completado!'
      : isChaos
      ? '¡Caos dominado!'
      : '¡Campaña completada!',
  };

  const accentMap = {
    paused: 'text-sky-300',
    stage_clear: 'text-emerald-300',
    gameover: 'text-rose-400',
    victory: 'text-amber-300',
  };

  const statRows = [
    { label: 'DPS medio', value: String(hud.stats.dps) },
    { label: 'Críticos', value: String(hud.stats.crits) },
    { label: 'Mejor racha', value: String(hud.stats.bestStreak) },
    { label: 'Sobrecargas', value: String(hud.stats.shuttleBurstsUsed) },
    { label: 'Sinergias', value: String(hud.stats.synergiesTriggered) },
    { label: 'Oro ganado', value: String(hud.stats.coinsEarned) },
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
          <p className="mt-1 text-xs text-sky-200/80 tabular-nums">
            {worldDef.name} · {diffDef.name}
          </p>
          <p className="mt-0.5 text-[11px] text-sky-300/70 tabular-nums">
            {hud.mode === 'infinite'
              ? `Puntuación: ${hud.stats.score} · Récord ${hud.bestScore.infinite} pts`
              : `Puntuación: ${hud.stats.score} · Récord Stage ${hud.bestStage[hud.mode]}`}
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
              Reanudar
            </button>
          )}

          {hud.phase === 'stage_clear' && (
            <>
              <button
                type="button"
                onClick={onNextStage}
                className="h-11 w-full rounded-xl bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                Siguiente Stage
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenUpgrades}
                className="h-10 w-full rounded-xl border border-sky-400/40 bg-[#0d2750] text-sky-100 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5 text-sky-300" />
                Mejorar antes de avanzar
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
                CONTINUE rápido
                <span className="flex items-center gap-0.5 text-xs font-extrabold opacity-80">
                  (<Coins className="w-3 h-3" />
                  {hud.coins >= hud.continueCost ? hud.continueCost : 'Gratis'})
                </span>
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="h-10 w-full rounded-xl bg-sky-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reiniciar partida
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
              Jugar de nuevo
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
                Reiniciar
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
              Menú principal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
