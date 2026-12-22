import { useState } from 'react';
import {
  Check,
  Coins,
  Diamond,
  Heart,
  Lock,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Sparkles,
  Trash2,
  Vibrate,
  X,
} from 'lucide-react';
import {
  BLADE_DEFS,
  BLADE_ORDER,
  getBladeUpgradeCost,
  getCoreUpgradeCost,
  getPermNodeCost,
  getRunUpgradeCost,
  PERM_NODES,
  RING_EXTRA_BLADE_COST,
  RING_UNLOCK_COST,
  SKIN_DEFS,
} from '../game/config';
import { BladeType, CoreSkinId, HudSnapshot, PermNodeId, RunUpgrades } from '../game/types';

export type DrawerTab = 'upgrades' | 'rings' | 'extras';

interface UpgradeDrawerProps {
  open: boolean;
  tab: DrawerTab;
  hud: HudSnapshot;
  onTabChange: (tab: DrawerTab) => void;
  onClose: () => void;
  onBuyRunUpgrade: (kind: keyof RunUpgrades) => void;
  onUpgradeCore: () => void;
  onUpgradeBlade: (type: BladeType) => void;
  onUnlockRing: (ringIdx: 1 | 2) => void;
  onAddBlade: (ringIdx: 0 | 1 | 2) => void;
  onSetRingBlade: (ringIdx: 0 | 1 | 2, type: BladeType) => void;
  onToggleRingDir: (ringIdx: 0 | 1 | 2) => void;
  onSetRotationMode: (mode: 'cw' | 'ccw' | 'counter') => void;
  onBuyPermNode: (id: PermNodeId) => void;
  onSelectSkin: (id: CoreSkinId) => void;
  onSavePreset: (idx: 0 | 1 | 2) => void;
  onLoadPreset: (idx: 0 | 1 | 2) => void;
  onToggleVibration: () => void;
  onToggleTrails: () => void;
  onResetProgress: () => void;
}

const RUN_UPGRADES: { id: keyof RunUpgrades; label: string; stat: string; max?: number }[] = [
  { id: 'damage', label: 'Furia', stat: '+20% daño temporal' },
  { id: 'speed', label: 'Turbo RPM', stat: '+14% giro temporal' },
  { id: 'blades', label: 'Hojas Extra', stat: '+1 por anillo' },
  { id: 'crit', label: 'Precisión', stat: '+4.5% prob. crítico' },
  { id: 'regen', label: 'Escudo Táctico', stat: '+1 escudo/fase', max: 4 },
  { id: 'greed', label: 'Botín Express', stat: '+18% monedas' },
];

export function UpgradeDrawer({
  open,
  tab,
  hud,
  onTabChange,
  onClose,
  onBuyRunUpgrade,
  onUpgradeCore,
  onUpgradeBlade,
  onUnlockRing,
  onAddBlade,
  onSetRingBlade,
  onToggleRingDir,
  onSetRotationMode,
  onBuyPermNode,
  onSelectSkin,
  onSavePreset,
  onLoadPreset,
  onToggleVibration,
  onToggleTrails,
  onResetProgress,
}: UpgradeDrawerProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const coreCost = getCoreUpgradeCost(hud.coreLevel);
  const perHeart = hud.upgradesPerHeart || 14;
  const modHeart = hud.totalUpgrades % perHeart;

  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end bg-[#020612]/78 animate-fade-in-fast">
      <div className="max-h-[78%] w-full flex flex-col rounded-t-2xl border-t-2 border-sky-400/65 bg-[#061329] shadow-[0_-12px_40px_rgba(2,6,23,0.92)]">
        {/* Clean compact header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-sky-500/20">
          <div className="min-w-0">
            <h2 className="text-sm font-black text-white">Mejoras</h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[11px] tabular-nums">
              <span className="flex items-center gap-1 font-bold text-amber-300">
                <Coins className="w-3.5 h-3.5" />
                {hud.coins}
              </span>
              <span className="flex items-center gap-1 font-bold text-violet-300">
                <Diamond className="w-3.5 h-3.5" />
                {hud.crystals}
              </span>
              <span className="flex items-center gap-1 font-bold text-rose-300">
                <Heart className="w-3 h-3 fill-rose-400" />
                {modHeart}/{perHeart}
              </span>
              <span className="text-emerald-300 font-semibold">
                Regen {hud.regenInterval.toFixed(hud.regenInterval % 1 === 0 ? 0 : 1)}s
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar mejoras"
            className="h-9 w-9 rounded-lg border border-sky-400/30 bg-[#0b2144] flex items-center justify-center text-sky-200 hover:border-sky-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Simple 3-tab selector */}
        <div className="grid grid-cols-3 gap-1 px-3 py-2 border-b border-sky-500/15 bg-[#050f22]">
          {(
            [
              { id: 'upgrades', label: 'Mejoras' },
              { id: 'rings', label: 'Anillos' },
              { id: 'extras', label: 'Skins y Presets' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onTabChange(t.id)}
              className={`py-2 px-2 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-sky-400 text-slate-950' : 'text-sky-200/75 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto game-scroll p-3 space-y-3">
          {/* TAB 1: MEJORAS (Simple 2-col run upgrades + Core + Permanent Tree) */}
          {tab === 'upgrades' && (
            <>
              <div className="text-[11px] font-bold text-sky-200/80 px-0.5">De partida (temporal)</div>
              <div className="grid grid-cols-2 gap-2">
                {RUN_UPGRADES.map((u) => {
                  const lvl = hud.runUpgrades[u.id];
                  const maxed = u.max !== undefined && lvl >= u.max;
                  const cost = getRunUpgradeCost(u.id, lvl);
                  const canAfford = !maxed && (hud.runCoins >= cost || hud.coins >= cost);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyRunUpgrade(u.id)}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        maxed
                          ? 'border-emerald-500/35 bg-emerald-950/20 opacity-85 cursor-default'
                          : canAfford
                          ? 'border-sky-400/35 bg-[#0a2044] hover:border-sky-300'
                          : 'border-slate-700/60 bg-[#07152c] opacity-65 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold text-white truncate">{u.label}</span>
                        <span className="text-[10px] font-bold text-sky-300 tabular-nums">
                          {u.max ? `N${lvl}/${u.max}` : `N${lvl}`}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-slate-300/85">{u.stat}</div>
                      <div className="mt-1.5 flex items-center gap-1 text-xs font-black tabular-nums">
                        {maxed ? (
                          <span className="text-emerald-300 flex items-center gap-1">
                            <Check className="w-3 h-3" /> MAX
                          </span>
                        ) : (
                          <span className="text-amber-300 flex items-center gap-1">
                            <Coins className="w-3 h-3" />
                            {cost}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Permanent unique upgrades */}
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-bold text-cyan-200/85 px-0.5">Permanentes (únicas)</div>

                <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-cyan-400/40 bg-[#0d2852]">
                  <div>
                    <div className="text-xs font-black text-white">Núcleo · Nivel {hud.coreLevel}</div>
                    <div className="text-[10.5px] text-cyan-200/85">Daño base permanente (+14% por nivel)</div>
                  </div>
                  <button
                    type="button"
                    disabled={hud.coins < coreCost}
                    onClick={onUpgradeCore}
                    className={`h-9 px-3 rounded-lg text-xs font-black flex items-center gap-1 tabular-nums cursor-pointer ${
                      hud.coins >= coreCost ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5" />
                    {coreCost}
                  </button>
                </div>

                {PERM_NODES.map((node) => {
                  const lvl = hud.tree[node.id];
                  const maxed = lvl >= node.maxLevel;
                  const cost = getPermNodeCost(node, lvl);
                  const canAfford = !maxed && (node.currency === 'coins' ? hud.coins >= cost : hud.crystals >= cost);
                  return (
                    <div
                      key={node.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-sky-400/20 bg-[#091b38]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-white truncate">{node.name}</span>
                          <span className="text-[10.5px] font-bold text-emerald-300 tabular-nums">
                            {node.format(lvl)}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-300/80 truncate">
                          {node.desc} · N{lvl}/{node.maxLevel}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyPermNode(node.id)}
                        className={`h-8 px-2.5 rounded-lg text-[11px] font-black flex items-center gap-1 shrink-0 tabular-nums cursor-pointer ${
                          maxed
                            ? 'bg-emerald-900/50 text-emerald-300 cursor-default'
                            : canAfford
                            ? node.currency === 'coins'
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-violet-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {maxed ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <>
                            {node.currency === 'coins' ? <Coins className="w-3 h-3" /> : <Diamond className="w-3 h-3" />}
                            {cost}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* TAB 2: ANILLOS & CUCHILLAS */}
          {tab === 'rings' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#091b38] border border-sky-400/20">
                {(
                  [
                    { id: 'cw', label: 'Horario' },
                    { id: 'ccw', label: 'Antihorario' },
                    { id: 'counter', label: 'Contrarrota' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSetRotationMode(m.id)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                      hud.rotationMode === m.id ? 'bg-sky-400 text-slate-950' : 'text-sky-200 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {([0, 1, 2] as const).map((rIdx) => {
                const ring = hud.rings[rIdx];
                const unlockCost = RING_UNLOCK_COST[rIdx];
                const extraCost =
                  RING_EXTRA_BLADE_COST[Math.max(0, Math.min(RING_EXTRA_BLADE_COST.length - 1, ring.count - 2))];
                return (
                  <div
                    key={rIdx}
                    className={`p-2.5 rounded-xl border ${
                      ring.enabled ? 'border-sky-400/30 bg-[#0a1d3d]' : 'border-slate-700/60 bg-[#071225]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-white">
                        Anillo {rIdx + 1}{' '}
                        {ring.enabled && (
                          <span className="text-sky-300 font-bold tabular-nums">· {ring.count} hojas</span>
                        )}
                      </span>
                      {!ring.enabled ? (
                        <button
                          type="button"
                          disabled={hud.coins < unlockCost}
                          onClick={() => onUnlockRing(rIdx as 1 | 2)}
                          className={`h-8 px-3 rounded-lg text-[11px] font-black flex items-center gap-1 tabular-nums cursor-pointer ${
                            hud.coins >= unlockCost ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Lock className="w-3 h-3" />
                          {unlockCost}
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleRingDir(rIdx)}
                            className="h-8 px-2 rounded-lg border border-sky-400/30 bg-[#0f2a56] text-sky-200 flex items-center gap-1 text-[10px] font-bold cursor-pointer"
                          >
                            {ring.direction === 'cw' ? <RotateCw className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                            {ring.direction === 'cw' ? 'CW' : 'CCW'}
                          </button>
                          <button
                            type="button"
                            disabled={ring.count >= 6 || hud.coins < extraCost}
                            onClick={() => onAddBlade(rIdx)}
                            className={`h-8 px-2.5 rounded-lg text-[10px] font-black flex items-center gap-1 tabular-nums cursor-pointer ${
                              ring.count < 6 && hud.coins >= extraCost
                                ? 'bg-emerald-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <Plus className="w-3 h-3" />
                            {ring.count >= 6 ? 'MAX' : extraCost}
                          </button>
                        </div>
                      )}
                    </div>

                    {ring.enabled && (
                      <div className="mt-2 grid grid-cols-3 gap-1.5">
                        {BLADE_ORDER.map((bt) => {
                          const def = BLADE_DEFS[bt];
                          const active = ring.bladeType === bt;
                          return (
                            <button
                              key={bt}
                              type="button"
                              onClick={() => onSetRingBlade(rIdx, bt)}
                              className={`py-1.5 px-2 rounded-lg border text-center cursor-pointer ${
                                active ? 'bg-[#123363]' : 'bg-[#071630] border-slate-700/70'
                              }`}
                              style={{ borderColor: active ? def.color : undefined }}
                            >
                              <div className="text-[10.5px] font-extrabold truncate" style={{ color: def.color }}>
                                {def.name}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Compact blade level row */}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {BLADE_ORDER.map((bt) => {
                  const def = BLADE_DEFS[bt];
                  const lvl = hud.bladeLevels[bt];
                  const cost = getBladeUpgradeCost(bt, lvl);
                  const canBuy = hud.coins >= cost;
                  return (
                    <button
                      key={bt}
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onUpgradeBlade(bt)}
                      className={`p-2 rounded-xl border text-center cursor-pointer ${
                        canBuy ? 'border-sky-400/30 bg-[#0a1d3d]' : 'border-slate-700/60 bg-[#071225] opacity-65 cursor-not-allowed'
                      }`}
                    >
                      <div className="text-[10.5px] font-extrabold truncate" style={{ color: def.color }}>
                        {def.short} · N{lvl}
                      </div>
                      <div className="mt-1 text-[10.5px] font-black text-amber-300 tabular-nums">
                        {cost}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: SKINS, PRESETS & OPCIONES */}
          {tab === 'extras' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(SKIN_DEFS) as CoreSkinId[]).map((skinId) => {
                  const def = SKIN_DEFS[skinId];
                  const unlocked = hud.unlockedSkins.includes(skinId);
                  const active = hud.selectedSkin === skinId;
                  const canAfford = unlocked || (def.currency === 'coins' ? hud.coins >= def.cost : hud.crystals >= def.cost);
                  return (
                    <button
                      key={skinId}
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onSelectSkin(skinId)}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 text-center cursor-pointer ${
                        active ? 'border-sky-300 bg-[#123363]' : 'border-sky-400/20 bg-[#091b38]'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-full border-2"
                        style={{
                          background: `radial-gradient(circle, ${def.secondary}, ${def.primary} 60%, #0b1b34)`,
                          borderColor: def.accent,
                        }}
                      />
                      <span className="text-[10px] font-bold text-white leading-tight truncate w-full">{def.name}</span>
                      <span className="text-[9.5px] font-extrabold tabular-nums">
                        {active ? (
                          <span className="text-emerald-300">Activa</span>
                        ) : unlocked ? (
                          <span className="text-sky-300">Usar</span>
                        ) : (
                          <span className={def.currency === 'coins' ? 'text-amber-300' : 'text-violet-300'}>
                            {def.cost} {def.currency === 'coins' ? 'oro' : '♦'}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                {hud.presets.map((p, idx) => (
                  <div key={p.id} className="px-3 py-2 rounded-xl border border-sky-400/25 bg-[#0a1d3d] flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white truncate">{p.name}</div>
                      <div className="text-[10px] text-sky-200/75 truncate">
                        {p.rings.filter((r) => r.enabled).map((r) => `${BLADE_DEFS[r.bladeType].short}×${r.count}`).join(' / ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoadPreset(idx as 0 | 1 | 2)}
                        className="h-8 px-2.5 rounded-lg bg-sky-400 text-slate-950 text-[11px] font-black cursor-pointer"
                      >
                        Usar
                      </button>
                      <button
                        type="button"
                        onClick={() => onSavePreset(idx as 0 | 1 | 2)}
                        aria-label="Guardar preset"
                        className="h-8 w-8 rounded-lg border border-sky-400/35 bg-[#0f2a56] text-sky-200 flex items-center justify-center cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onToggleVibration}
                  className={`h-10 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    hud.vibration ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' : 'border-slate-700 bg-[#08152c] text-slate-400'
                  }`}
                >
                  <Vibrate className="w-4 h-4" />
                  Vibración {hud.vibration ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={onToggleTrails}
                  className={`h-10 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    hud.trails ? 'border-sky-400/50 bg-sky-500/15 text-sky-200' : 'border-slate-700 bg-[#08152c] text-slate-400'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  Estelas {hud.trails ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="pt-1 border-t border-sky-500/15">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="h-9 w-full rounded-xl border border-rose-500/35 bg-rose-950/25 text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-rose-950/45 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Reiniciar todo el progreso
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="h-9 rounded-xl border border-slate-600 bg-[#091b38] text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        onResetProgress();
                      }}
                      className="h-9 rounded-xl bg-rose-500 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Sí, borrar todo
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
