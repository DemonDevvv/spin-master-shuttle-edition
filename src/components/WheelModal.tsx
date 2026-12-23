import { useEffect, useRef, useState } from 'react';
import { Coins, Diamond, RotateCw, Sparkles, X } from 'lucide-react';
import { WHEEL_SPIN_COST, WHEEL_WEDGES, WheelWedgeDef } from '../game/config';
import { getDict } from '../game/i18n';
import { HudSnapshot } from '../game/types';

interface WheelModalProps {
  open: boolean;
  hud: HudSnapshot;
  onClose: () => void;
  onSpinWheel: (useFree: boolean) => { index: number; wedge: WheelWedgeDef } | null;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function sectorPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function WheelModal({ open, hud, onClose, onSpinWheel }: WheelModalProps) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [wonWedge, setWonWedge] = useState<WheelWedgeDef | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (!open) return null;

  const t = getDict(hud.lang);
  const canSpinFree = hud.wheelFreeReady;
  const canSpinPaid = hud.coins >= WHEEL_SPIN_COST;
  const canSpin = !spinning && (canSpinFree || canSpinPaid);
  const wedgeAngle = 360 / WHEEL_WEDGES.length;

  const handleSpin = () => {
    if (!canSpin) return;
    const result = onSpinWheel(canSpinFree);
    if (!result) return;

    setSpinning(true);
    setWonWedge(null);

    const centerAngle = result.index * wedgeAngle + wedgeAngle / 2;
    const desiredMod = (360 - (centerAngle % 360) + 360) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (desiredMod - currentMod + 360) % 360;
    setRotation((prev) => prev + 360 * 5 + delta);

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setSpinning(false);
      setWonWedge(result.wedge);
      timerRef.current = null;
    }, 3450);
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-[#020612]/88 animate-fade-in-fast">
      <div className="w-full max-w-[360px] rounded-2xl border-2 border-amber-300/55 bg-[#07152e] p-4 shadow-[0_20px_56px_rgba(0,0,0,0.9)]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-sky-400/20">
          <div className="min-w-0">
            <h2 className="text-sm font-black text-amber-200 flex items-center gap-1.5 truncate">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              {t.wheelTitle}
            </h2>
            <div className="mt-0.5 flex items-center gap-2.5 text-[11px] font-bold tabular-nums">
              <span className="text-amber-300 flex items-center gap-1">
                <Coins className="w-3 h-3" />
                {hud.coins}
              </span>
              <span className="text-violet-300 flex items-center gap-1">
                <Diamond className="w-3 h-3" />
                {hud.crystals}
              </span>
              <span className="text-fuchsia-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                {hud.chaosEssence}
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={spinning}
            onClick={onClose}
            aria-label={t.storyClose}
            className="h-10 w-10 rounded-lg border border-sky-400/35 bg-[#0b2042] flex items-center justify-center text-sky-100 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Wheel SVG + Fixed Top Pointer */}
        <div className="relative my-3 flex items-center justify-center">
          {/* Top Pointer */}
          <div
            className="absolute -top-1.5 z-20 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[16px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-[0_2px_6px_rgba(251,191,36,0.9)]"
            aria-hidden="true"
          />

          <div
            className="w-[244px] h-[244px] rounded-full p-1 border-4 border-amber-300/60 bg-[#050d20] shadow-[0_0_28px_rgba(251,191,36,0.22)]"
          >
            <svg
              viewBox="0 0 240 240"
              className="w-full h-full"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 3.4s cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
              }}
            >
              {WHEEL_WEDGES.map((w, i) => {
                const start = i * wedgeAngle;
                const end = start + wedgeAngle;
                const mid = start + wedgeAngle / 2;
                const textPos = polarToCartesian(120, 120, 76, mid);
                return (
                  <g key={w.id}>
                    <path
                      d={sectorPath(120, 120, 114, start, end)}
                      fill={w.color}
                      stroke="#07152e"
                      strokeWidth="2"
                    />
                    <text
                      x={textPos.x}
                      y={textPos.y}
                      fill="#050c1d"
                      fontSize="10.5"
                      fontWeight="900"
                      textAnchor="middle"
                      dominantBaseline="central"
                      transform={`rotate(${mid}, ${textPos.x}, ${textPos.y})`}
                    >
                      {w.label}
                    </text>
                  </g>
                );
              })}
              <circle cx="120" cy="120" r="22" fill="#07152e" stroke="#fde047" strokeWidth="3" />
              <text
                x="120"
                y="120"
                fill="#fde047"
                fontSize="13"
                fontWeight="900"
                textAnchor="middle"
                dominantBaseline="central"
              >
                Ω
              </text>
            </svg>
          </div>
        </div>

        {/* Reward Callout */}
        <div className="min-h-[38px] mb-2.5 flex items-center justify-center rounded-xl border border-sky-400/20 bg-[#0a1d3d] px-3 py-1.5 text-center">
          {wonWedge ? (
            <span className="text-xs font-black text-amber-200 tabular-nums">
              ¡Premio: {wonWedge.label}!
              {wonWedge.kind === 'jackpot' ? ' (+1500 oro · +12 ♦ · +12 E)' : ''}
            </span>
          ) : (
            <span className="text-[11px] font-semibold text-sky-200/80">
              {canSpinFree ? t.wheelSpinFree : `1 giro cuesta ${WHEEL_SPIN_COST} oro`}
            </span>
          )}
        </div>

        {/* Spin CTA */}
        <button
          type="button"
          disabled={!canSpin}
          onClick={handleSpin}
          className={`h-11 w-full rounded-xl font-black text-sm flex items-center justify-center gap-2 tabular-nums transition-transform cursor-pointer ${
            canSpin
              ? canSpinFree
                ? 'bg-gradient-to-r from-emerald-400 to-cyan-300 text-slate-950 active:scale-[0.98]'
                : 'bg-gradient-to-r from-amber-400 to-orange-300 text-slate-950 active:scale-[0.98]'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }`}
        >
          <RotateCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
          {spinning
            ? t.wheelSpinning
            : canSpinFree
            ? t.wheelSpinFree
            : t.wheelSpinPaid}
        </button>
      </div>
    </div>
  );
}
