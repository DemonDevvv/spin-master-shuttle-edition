import { Hand, Layers, Sparkles, X, Zap } from 'lucide-react';
import { getDict } from '../game/i18n';
import { HudSnapshot } from '../game/types';

interface HowToPlayModalProps {
  open: boolean;
  hud: HudSnapshot;
  onClose: () => void;
  onMarkSeen: () => void;
  onToggleAutoSkills: () => void;
}

export function HowToPlayModal({
  open,
  hud,
  onClose,
  onMarkSeen,
  onToggleAutoSkills,
}: HowToPlayModalProps) {
  if (!open) return null;
  const t = getDict(hud.lang);

  const handleDone = () => {
    if (!hud.tutorialSeen) onMarkSeen();
    onClose();
  };

  const steps = [
    {
      icon: Hand,
      color: '#38bdf8',
      title: t.guideStep1Title,
      desc: t.guideStep1Desc,
    },
    {
      icon: Zap,
      color: '#fbbf24',
      title: t.guideStep2Title,
      desc: t.guideStep2Desc,
    },
    {
      icon: Layers,
      color: '#e879f9',
      title: t.guideStep3Title,
      desc: t.guideStep3Desc,
    },
  ];

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-[#020612]/88 animate-fade-in-fast">
      <div className="w-full max-w-[360px] rounded-2xl border-2 border-sky-400/55 bg-[#07152e] p-4 shadow-[0_20px_54px_rgba(0,0,0,0.88)]">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-sky-400/20">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
            <h2 className="text-sm font-black text-white truncate">{t.guideTitle}</h2>
          </div>
          <button
            type="button"
            onClick={handleDone}
            aria-label={t.storyClose}
            className="h-10 w-10 rounded-lg border border-sky-400/35 bg-[#0b2042] flex items-center justify-center text-sky-100 hover:border-sky-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 space-y-2.5">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.title}
                className="rounded-xl border border-sky-400/25 bg-[#0a1d3d] p-2.5 flex items-start gap-2.5"
              >
                <div
                  className="w-9 h-9 rounded-lg border flex items-center justify-center shrink-0"
                  style={{
                    borderColor: `${s.color}66`,
                    backgroundColor: `${s.color}1a`,
                  }}
                >
                  <Icon className="w-4 h-4" style={{ color: s.color }} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-white leading-tight">{s.title}</div>
                  <p className="mt-0.5 text-[11px] text-slate-300/90 leading-snug">{s.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 rounded-xl border border-emerald-400/35 bg-[#081d2c] p-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-black text-emerald-200">Auto-Skills (1 Dedo)</div>
            <div className="text-[10.5px] text-slate-300/80 leading-tight">
              Activa habilidades y Shuttle automáticamente
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleAutoSkills}
            className={`h-10 px-3 rounded-lg text-xs font-black shrink-0 cursor-pointer transition-colors ${
              hud.autoSkills
                ? 'bg-emerald-400 text-slate-950'
                : 'border border-slate-600 bg-[#0b2042] text-slate-300'
            }`}
          >
            {hud.autoSkills ? t.autoSkillsOn : t.autoSkillsOff}
          </button>
        </div>

        <button
          type="button"
          onClick={handleDone}
          className="mt-3 h-11 w-full rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 font-black text-sm tracking-wide cursor-pointer active:scale-[0.98] transition-transform"
        >
          {t.guideStartBtn}
        </button>
      </div>
    </div>
  );
}
