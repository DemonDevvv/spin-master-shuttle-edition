import { useState } from 'react';
import {
  Check,
  Coins,
  Diamond,
  Download,
  Heart,
  Lock,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  Vibrate,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENT_DEFS,
  ALCHEMY_ESSENCE_GAIN,
  BESTIARY_ENTRIES,
  BLADE_DEFS,
  BLADE_ORDER,
  DRONE_DEFS,
  DRONE_ORDER,
  ENHANCE_DEFS,
  ENHANCE_ORDER,
  formatCompactCoins,
  getAlchemyCost,
  getAscensionMultiplier,
  getBladeUpgradeCost,
  getCoreUpgradeCost,
  getDailyStreakReward,
  getDroneUpgradeCost,
  getEnhanceCost,
  getPermNodeCost,
  getRunUpgradeCost,
  getTodayKey,
  MAX_EQUIPPED_DRONES,
  PERM_NODES,
  RELIC_DEFS,
  RELIC_ORDER,
  RING_EXTRA_BLADE_COST,
  RING_SYNERGY_DEFS,
  RING_SYNERGY_ORDER,
  RING_SYNERGY_PAIRS,
  RING_UNLOCK_COST,
  SKIN_DEFS,
} from '../game/config';
import { getDict, LANG_META, LANG_ORDER } from '../game/i18n';
import {
  AchievementId,
  BladeType,
  CoreSkinId,
  DroneId,
  EnhanceId,
  GraphicsQuality,
  HudSnapshot,
  LangCode,
  PermNodeId,
  RelicId,
  RingSynergyId,
  RunUpgrades,
} from '../game/types';

export type DrawerTab = 'upgrades' | 'rings' | 'relics' | 'missions' | 'extras';

interface UpgradeDrawerProps {
  open: boolean;
  tab: DrawerTab;
  hud: HudSnapshot;
  onTabChange: (tab: DrawerTab) => void;
  onClose: () => void;
  onBuyRunUpgrade: (kind: keyof RunUpgrades) => void;
  onUpgradeCore: () => void;
  onUnlockBlade: (type: BladeType) => void;
  onUpgradeBlade: (type: BladeType) => void;
  onUpgradeBladeMulti: (type: BladeType, count: number) => void;
  onApplyRingSynergy: (id: RingSynergyId) => void;
  onUnlockRing: (ringIdx: number) => void;
  onAddBlade: (ringIdx: number) => void;
  onSetRingBlade: (ringIdx: number, type: BladeType) => void;
  onToggleRingDir: (ringIdx: number) => void;
  onSetRotationMode: (mode: 'cw' | 'ccw' | 'counter') => void;
  onBuyPermNode: (id: PermNodeId) => void;
  onToggleOrBuyRelic: (id: RelicId) => void;
  onClaimAchievement: (id: AchievementId) => void;
  onClaimDailyMission: (id: string) => void;
  onClaimDailyStreak: () => void;
  onSelectSkin: (id: CoreSkinId) => void;
  onSavePreset: (idx: number) => void;
  onLoadPreset: (idx: number) => void;
  onSetGraphics: (q: GraphicsQuality) => void;
  onToggleVibration: () => void;
  onToggleTrails: () => void;
  onExportBackup: () => string;
  onImportBackup: (raw: string) => boolean;
  onResetProgress: () => void;
  onUpgradeEnhance: (id: EnhanceId) => void;
  onConvertGoldToEssence: () => void;
  onAscend: () => void;
  onRandomizeChaosBuild: () => void;
  onToggleOrBuyDrone: (id: DroneId) => void;
  onUpgradeDrone: (id: DroneId) => void;
  onSetLang: (lang: LangCode) => void;
  onOptimizeRings: () => void;
  onToggleAutoSkills: () => void;
  onSetRingSpread: (spread: number) => void;
  onToggleShowHitboxes: () => void;
}

const RUN_UPGRADES: { id: keyof RunUpgrades; label: string; stat: string; max?: number }[] = [
  { id: 'damage', label: 'Furia', stat: '+15% daño temporal' },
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
  onUnlockBlade,
  onUpgradeBlade,
  onUpgradeBladeMulti,
  onApplyRingSynergy,
  onUnlockRing,
  onAddBlade,
  onSetRingBlade,
  onToggleRingDir,
  onSetRotationMode,
  onBuyPermNode,
  onToggleOrBuyRelic,
  onClaimAchievement,
  onClaimDailyMission,
  onClaimDailyStreak,
  onSelectSkin,
  onSavePreset,
  onLoadPreset,
  onSetGraphics,
  onToggleVibration,
  onToggleTrails,
  onExportBackup,
  onImportBackup,
  onResetProgress,
  onUpgradeEnhance,
  onConvertGoldToEssence,
  onAscend,
  onRandomizeChaosBuild,
  onToggleOrBuyDrone,
  onUpgradeDrone,
  onSetLang,
  onOptimizeRings,
  onToggleAutoSkills,
  onSetRingSpread,
  onToggleShowHitboxes,
}: UpgradeDrawerProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmAscend, setConfirmAscend] = useState(false);
  const [selectedRingIdx, setSelectedRingIdx] = useState(0);
  const [selectedBladeInfo, setSelectedBladeInfo] = useState<BladeType>('steel');
  const [backupText, setBackupText] = useState('');
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [extrasSub, setExtrasSub] = useState<'skins' | 'almanac' | 'stats'>('skins');

  if (!open) return null;

  const tr = getDict(hud.lang);
  const coreCost = getCoreUpgradeCost(hud.coreLevel);
  const perHeart = hud.upgradesPerHeart || 14;
  const modHeart = hud.totalUpgrades % perHeart;
  const todayKey = getTodayKey();
  const streakClaimable = hud.daily.lastClaimDate !== todayKey;
  const nextStreakDay = Math.min(7, hud.daily.streakDays + (streakClaimable ? 1 : 0));
  const streakReward = getDailyStreakReward(nextStreakDay);

  const handleExport = () => {
    const json = onExportBackup();
    setBackupText(json);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(json).then(
        () => setBackupMsg('Copia JSON generada y copiada.'),
        () => setBackupMsg('Copia JSON lista abajo para copiar.')
      );
    } else {
      setBackupMsg('Copia JSON lista abajo para copiar.');
    }
  };

  const handleImport = () => {
    if (!backupText.trim()) {
      setBackupMsg('Pega primero tu copia JSON.');
      return;
    }
    const ok = onImportBackup(backupText.trim());
    setBackupMsg(ok ? 'Progreso restaurado correctamente.' : 'JSON inválido o dañado.');
  };

  const unclaimedMissionsCount =
    (streakClaimable ? 1 : 0) +
    hud.daily.missions.filter((m) => !m.claimed && m.progress >= m.target).length +
    hud.unlockedAchievements.filter((id) => !hud.claimedAchievements.includes(id)).length;

  const affordableEnhancesCount = ENHANCE_ORDER.filter((id) => {
    const def = ENHANCE_DEFS[id];
    const lvl = hud.enhances?.[id] ?? 0;
    return lvl < def.maxLevel && hud.chaosEssence >= getEnhanceCost(id, lvl);
  }).length;

  const unlockedBladeSet = new Set<BladeType>(hud.unlockedBlades ?? ['steel', 'ice']);
  const inspectedDef = BLADE_DEFS[selectedBladeInfo];
  const inspectedUnlocked = unlockedBladeSet.has(selectedBladeInfo);
  const inspectedLvl = hud.bladeLevels[selectedBladeInfo] ?? 1;
  const inspectedUpgradeCost = getBladeUpgradeCost(selectedBladeInfo, inspectedLvl);
  const canUnlockInspected = !inspectedUnlocked && hud.coins >= inspectedDef.unlockCost;
  const canUpgradeInspected = inspectedUnlocked && hud.coins >= inspectedUpgradeCost;
  const hasAlchemistOrb = hud.equippedRelics.includes('alchemist_orb');
  const alchemyCost = getAlchemyCost(hasAlchemistOrb);
  const canAlchemy = hud.coins >= alchemyCost;
  const activeSynCount = hud.activeRingSynergies.length;

  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end bg-[#020612]/78 animate-fade-in-fast">
      <div className="max-h-[82%] w-full flex flex-col rounded-t-2xl border-t-2 border-sky-400/65 bg-[#061329] shadow-[0_-12px_40px_rgba(2,6,23,0.92)]">
        {/* Clean compact header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-sky-500/20">
          <div className="min-w-0">
            <h2 className="text-sm font-black text-white">{tr.workshopTitle}</h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[11px] tabular-nums">
              <span className="flex items-center gap-1 font-bold text-amber-300">
                <Coins className="w-3.5 h-3.5" />
                {formatCompactCoins(hud.coins).replace(/g$/, '')}
              </span>
              <span className="flex items-center gap-1 font-bold text-violet-300">
                <Diamond className="w-3.5 h-3.5" />
                {hud.crystals}
              </span>
              <span className="flex items-center gap-1 font-bold text-fuchsia-300">
                <Sparkles className="w-3.5 h-3.5" />
                {hud.chaosEssence}
              </span>
              <span className="flex items-center gap-1 font-bold text-rose-300">
                <Heart className="w-3 h-3 fill-rose-400" />
                {modHeart}/{perHeart}
              </span>
              {hud.ascensions > 0 && (
                <span className="text-emerald-300 font-bold">
                  A{hud.ascensions} ({Math.round(getAscensionMultiplier(hud.ascensions) * 100)}%)
                </span>
              )}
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

        {/* 5-tab selector */}
        <div className="grid grid-cols-5 gap-1 px-2 py-1.5 border-b border-sky-500/15 bg-[#050f22]">
          {(
            [
              { id: 'upgrades', label: affordableEnhancesCount > 0 ? `${tr.tabUpgrades}·${affordableEnhancesCount}` : tr.tabUpgrades },
              { id: 'rings', label: `${tr.tabRings}·${unlockedBladeSet.size}` },
              { id: 'relics', label: tr.tabRelics },
              { id: 'missions', label: unclaimedMissionsCount > 0 ? `${tr.tabMissions}·${unclaimedMissionsCount}` : tr.tabMissions },
              { id: 'extras', label: tr.tabExtras },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onTabChange(t.id)}
              className={`py-1.5 px-1 rounded-lg text-[10.5px] font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-sky-400 text-slate-950' : 'text-sky-200/75 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto game-scroll p-3 space-y-3">
          {/* TAB 1: MEJORAS */}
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

              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-bold text-cyan-200/85 px-0.5">Permanentes (únicas)</div>

                <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-cyan-400/40 bg-[#0d2852]">
                  <div>
                    <div className="text-xs font-black text-white">Núcleo · Nivel {hud.coreLevel}</div>
                    <div className="text-[10.5px] text-cyan-200/85">Daño base permanente (+12% por nivel)</div>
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
                    {formatCompactCoins(coreCost).replace(/g$/, '')}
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
                            {node.currency === 'coins' ? formatCompactCoins(cost).replace(/g$/, '') : cost}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* v3.1 Enhances del Caos (Esencia) + Alquimia */}
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <span className="text-[11px] font-bold text-fuchsia-300">
                    Enhances ({ENHANCE_ORDER.length}) · {hud.chaosEssence} E
                  </span>
                  <button
                    type="button"
                    disabled={!canAlchemy}
                    onClick={onConvertGoldToEssence}
                    className={`h-7 px-2 rounded-lg border text-[10px] font-extrabold flex items-center gap-1 tabular-nums cursor-pointer whitespace-nowrap ${
                      canAlchemy
                        ? 'border-amber-300/60 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
                        : 'border-slate-700 bg-slate-900/70 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins className="w-3 h-3" />
                    {alchemyCost} → +{ALCHEMY_ESSENCE_GAIN} E
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ENHANCE_ORDER.map((id) => {
                    const def = ENHANCE_DEFS[id];
                    const lvl = hud.enhances?.[id] ?? 0;
                    const maxed = lvl >= def.maxLevel;
                    const cost = getEnhanceCost(id, lvl);
                    const canAfford = !maxed && hud.chaosEssence >= cost;
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUpgradeEnhance(id)}
                        className={`p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                          maxed
                            ? 'border-fuchsia-400/50 bg-fuchsia-950/25 opacity-90 cursor-default'
                            : canAfford
                            ? 'border-fuchsia-400/45 bg-[#1a0a2e] hover:border-fuchsia-300'
                            : 'border-slate-700/60 bg-[#0d0718] opacity-65 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-extrabold truncate" style={{ color: def.color }}>
                            {def.name}
                          </span>
                          <span className="text-[9.5px] font-bold text-fuchsia-200 tabular-nums">
                            {lvl}/{def.maxLevel}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[9.5px] text-slate-300/85 leading-tight">{def.desc}</div>
                        <div className="mt-1 flex items-center justify-between text-[10px] font-black tabular-nums">
                          <span className="text-emerald-300">{def.format(lvl)}</span>
                          {maxed ? (
                            <span className="text-fuchsia-300">MAX</span>
                          ) : (
                            <span className="text-fuchsia-300 flex items-center gap-0.5">
                              <Sparkles className="w-2.5 h-2.5" />
                              {cost}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* V3 Ascensión (Prestige with inline confirm) */}
              <div className="rounded-xl border border-fuchsia-400/40 bg-gradient-to-r from-[#1d0b33] to-[#0f172a] p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-fuchsia-200">
                      Ascensión · Nivel {hud.ascensions}
                    </div>
                    <div className="text-[10px] text-slate-300/85 leading-snug mt-0.5">
                      Multiplicador permanente +{hud.ascensions * 12}% daño y oro. Reinicia monedas, nivel de núcleo y mejoras de oro a cambio de Esencia.
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/40 px-2 py-1 text-[10.5px] font-black text-fuchsia-200 tabular-nums">
                    +{hud.ascendEssenceReward} E
                  </span>
                </div>
                {!confirmAscend ? (
                  <button
                    type="button"
                    disabled={!hud.canAscend}
                    onClick={() => setConfirmAscend(true)}
                    className={`h-9 w-full rounded-lg text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                      hud.canAscend
                        ? 'bg-gradient-to-r from-fuchsia-400 to-amber-300 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {hud.canAscend ? `Ascender (+${hud.ascendEssenceReward} Esencia)` : 'Requiere Stage 22, Caos 12 o Núcleo 9'}
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmAscend(false)}
                      className="h-9 rounded-lg border border-slate-600 bg-[#091b38] text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmAscend(false);
                        onAscend();
                      }}
                      className="h-9 rounded-lg bg-fuchsia-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Confirmar Ascensión
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 2: ANILLOS (6 anillos compactos + 20 spins + sinergias) */}
          {tab === 'rings' && (() => {
            const safeRingIdx = Math.max(0, Math.min(hud.rings.length - 1, selectedRingIdx));
            const activeRing = hud.rings[safeRingIdx];
            const activeUnlockCost = RING_UNLOCK_COST[safeRingIdx] ?? 0;
            const activeExtraCost =
              RING_EXTRA_BLADE_COST[Math.max(0, Math.min(RING_EXTRA_BLADE_COST.length - 1, activeRing.count - 2))];
            const unlockedRingsCount = hud.rings.filter((r) => r.enabled).length;

            return (
              <div className="space-y-2">
                {/* Compact Ring Synergies */}
                <div className="rounded-xl border border-amber-400/25 bg-[#091b38] p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-bold text-amber-200 truncate">
                        Sinergias ({activeSynCount}/{RING_SYNERGY_ORDER.length})
                        {activeSynCount >= 2 ? (
                          <span className="ml-1 text-[9px] text-emerald-300">· +22% daño +10% Sh.</span>
                        ) : activeSynCount === 1 ? (
                          <span className="ml-1 text-[9px] text-cyan-300">· +10% daño</span>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={onOptimizeRings}
                        className="h-6 px-2 rounded-md border border-emerald-400/50 bg-emerald-500/20 text-emerald-200 text-[9.5px] font-extrabold flex items-center gap-1 hover:bg-emerald-500/30 cursor-pointer whitespace-nowrap"
                      >
                        <Wand2 className="w-2.5 h-2.5" />
                        {tr.optimizeBuild}
                      </button>
                      <button
                        type="button"
                        onClick={onRandomizeChaosBuild}
                        className="h-6 px-2 rounded-md border border-fuchsia-400/50 bg-fuchsia-500/20 text-fuchsia-200 text-[9.5px] font-extrabold flex items-center gap-1 hover:bg-fuchsia-500/30 cursor-pointer whitespace-nowrap"
                      >
                        <Shuffle className="w-2.5 h-2.5" />
                        {tr.chaosBuild}
                      </button>
                    </div>
                  </div>
                  <div className="max-h-[116px] overflow-y-auto game-scroll grid grid-cols-2 gap-1 pr-0.5">
                    {RING_SYNERGY_ORDER.map((sid) => {
                      const def = RING_SYNERGY_DEFS[sid];
                      const [bladeA, bladeB] = RING_SYNERGY_PAIRS[sid];
                      const hasA = unlockedBladeSet.has(bladeA);
                      const hasB = unlockedBladeSet.has(bladeB);
                      const ring2Open = hud.rings[1]?.enabled;
                      const active = hud.activeRingSynergies.includes(sid);
                      const canApply = !active && hasA && hasB && ring2Open;
                      const missingBlade = !hasA ? bladeA : !hasB ? bladeB : null;
                      const statusText = active
                        ? 'Activa'
                        : !hasA || !hasB
                        ? formatCompactCoins(BLADE_DEFS[missingBlade!].unlockCost)
                        : !ring2Open
                        ? 'A2'
                        : 'Usar';
                      return (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => {
                            if (missingBlade) setSelectedBladeInfo(missingBlade);
                            onApplyRingSynergy(sid);
                          }}
                          className={`rounded-lg border px-1.5 py-1 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-amber-300/75 bg-amber-400/15'
                              : canApply
                              ? 'border-sky-400/40 bg-[#081a36] hover:border-sky-300 active:scale-[0.98]'
                              : 'border-slate-700/50 bg-[#061124] opacity-75 hover:border-slate-500'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="text-[9.5px] font-extrabold truncate"
                              style={{ color: active ? def.color : hasA && hasB ? '#f1f5f9' : '#94a3b8' }}
                            >
                              {def.name}
                            </span>
                            <span
                              className={`text-[8px] font-black shrink-0 tabular-nums ${
                                active
                                  ? 'text-emerald-300'
                                  : canApply
                                  ? 'text-sky-300'
                                  : !ring2Open
                                  ? 'text-amber-300'
                                  : 'text-slate-400'
                              }`}
                            >
                              {statusText}
                            </span>
                          </div>
                          <div className="text-[8.5px] text-slate-300/80 truncate">{def.pairLabel} · {def.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Rotation Mode Bar */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#091b38] border border-sky-400/20">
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
                      className={`py-1 rounded-md text-[10px] font-bold cursor-pointer ${
                        hud.rotationMode === m.id ? 'bg-sky-400 text-slate-950' : 'text-sky-200 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* Ring Spread Slider (1 anillo / 62px a 30 anillos / 270px) + Calibrated Hitbox Toggle */}
                <div className="rounded-xl border border-sky-400/30 bg-[#091b38] p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] font-black text-sky-200">
                      Tamaño de Anillos (1 a 30)
                    </span>
                    <span className="text-[9.5px] font-extrabold text-amber-300 tabular-nums">
                      {hud.ringSpread <= 0.02
                        ? '1 Anillo (Mega Compacto)'
                        : hud.ringSpread >= 0.98
                        ? '30 Anillos (Ultra Expandido)'
                        : `${Math.round(1 + hud.ringSpread * 29)} Anillos (${Math.round(64 + hud.ringSpread * 206)}px)`}
                    </span>
                  </div>

                  {/* Slider bar */}
                  <div className="space-y-1">
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={hud.ringSpread ?? 0.35}
                      onChange={(e) => onSetRingSpread(parseFloat(e.target.value))}
                      className="w-full accent-sky-400 h-1.5 rounded-lg bg-slate-800 cursor-pointer"
                    />
                    <div className="flex justify-between text-[8px] text-slate-400 font-bold px-0.5">
                      <span>1 Anillo (62px)</span>
                      <span>Equilibrado (~136px)</span>
                      <span>30 Anillos (270px)</span>
                    </div>
                  </div>

                  {/* Preset buttons + Hitbox toggle */}
                  <div className="grid grid-cols-5 gap-1 pt-0.5">
                    {[
                      { label: '1 Anillo', val: 0 },
                      { label: 'Compacto', val: 0.35 },
                      { label: 'Amplio', val: 0.65 },
                      { label: '30 Anillos', val: 1.0 },
                    ].map((p) => {
                      const active = Math.abs((hud.ringSpread ?? 0.35) - p.val) < 0.05;
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => onSetRingSpread(p.val)}
                          className={`py-1 rounded text-[8.5px] font-bold cursor-pointer transition-colors ${
                            active
                              ? 'bg-sky-400 text-slate-950 font-black'
                              : 'bg-[#0f2a56] text-sky-200/90 hover:text-white border border-sky-400/20'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={onToggleShowHitboxes}
                      title="Muestra u oculta las cajas de colisión y cápsulas de corte en tiempo real"
                      className={`py-1 rounded text-[8.5px] font-bold cursor-pointer transition-colors border ${
                        hud.showHitboxes
                          ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200 font-black'
                          : 'border-slate-700 bg-[#071328] text-slate-400 hover:text-white'
                      }`}
                    >
                      {hud.showHitboxes ? 'Hitbox ON' : 'Ver Hitbox'}
                    </button>
                  </div>
                </div>

                {/* Compact 12-Ring Selector Grid */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5 text-[10.5px] font-bold text-sky-200/85">
                    <span>Anillos ({unlockedRingsCount}/{hud.rings.length}) · x3 coste/anillo</span>
                    <span className="text-slate-400 text-[9.5px]">
                      {hud.ringSpread <= 0.05 ? 'Modo 1 Anillo' : hud.ringSpread >= 0.95 ? 'Modo 30 Anillos' : 'Tamaño regulable'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {hud.rings.map((ring, rIdx) => {
                      const bDef = BLADE_DEFS[ring.bladeType];
                      const bLvl = hud.bladeLevels[ring.bladeType] || 1;
                      const uCost = RING_UNLOCK_COST[rIdx] ?? 0;
                      const isSel = safeRingIdx === rIdx;
                      const canAffordUnlock = !ring.enabled && hud.coins >= uCost;
                      return (
                        <button
                          key={rIdx}
                          type="button"
                          onClick={() => {
                            setSelectedRingIdx(rIdx);
                            if (ring.enabled) {
                              setSelectedBladeInfo(ring.bladeType);
                            } else if (hud.coins >= uCost) {
                              onUnlockRing(rIdx);
                            }
                          }}
                          className={`rounded-lg border px-1.5 py-1 text-left transition-colors cursor-pointer ${
                            isSel
                              ? 'border-sky-300 bg-[#123060]'
                              : ring.enabled
                              ? 'border-sky-400/25 bg-[#091c3b] hover:border-sky-400/60'
                              : canAffordUnlock
                              ? 'border-amber-400/55 bg-[#1b1506]'
                              : 'border-slate-700/60 bg-[#061124] opacity-75'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-0.5">
                            <span className="text-[9.5px] font-black text-white">A{rIdx + 1}</span>
                            {ring.enabled ? (
                              <span className="text-[8px] font-bold text-sky-300 tabular-nums">
                                {ring.count}h {ring.direction === 'cw' ? '↻' : '↺'}
                              </span>
                            ) : (
                              <Lock className={`w-2.5 h-2.5 ${canAffordUnlock ? 'text-amber-300' : 'text-slate-500'}`} />
                            )}
                          </div>
                          {ring.enabled ? (
                            <div className="mt-0.5 text-[8.5px] font-extrabold truncate" style={{ color: bDef.color }}>
                              {bDef.short}·N{bLvl}
                            </div>
                          ) : (
                            <div className={`mt-0.5 text-[8.5px] font-black tabular-nums truncate ${canAffordUnlock ? 'text-amber-300' : 'text-slate-500'}`}>
                              {formatCompactCoins(uCost)}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Ring Control Strip */}
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-sky-400/30 bg-[#0a1d3d]">
                    <div className="min-w-0">
                      <div className="text-[11px] font-black text-white truncate">
                        Anillo {safeRingIdx + 1}{' '}
                        {activeRing.enabled ? (
                          <span className="font-bold text-sky-300 tabular-nums">
                            · {activeRing.count}/6 hojas ·{' '}
                            <span style={{ color: BLADE_DEFS[activeRing.bladeType].color }}>
                              {BLADE_DEFS[activeRing.bladeType].name}
                            </span>
                          </span>
                        ) : (
                          <span className="font-bold text-slate-400">· Bloqueado</span>
                        )}
                      </div>
                    </div>
                    {!activeRing.enabled ? (
                      <button
                        type="button"
                        disabled={hud.coins < activeUnlockCost}
                        onClick={() => onUnlockRing(safeRingIdx)}
                        className={`h-7 px-2.5 rounded-lg text-[10px] font-black flex items-center gap-1 tabular-nums cursor-pointer shrink-0 ${
                          hud.coins >= activeUnlockCost
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Lock className="w-3 h-3" />
                        {formatCompactCoins(activeUnlockCost)}
                      </button>
                    ) : (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleRingDir(safeRingIdx)}
                          className="h-7 px-2 rounded-lg border border-sky-400/30 bg-[#0f2a56] text-sky-200 flex items-center gap-1 text-[9.5px] font-bold cursor-pointer"
                        >
                          {activeRing.direction === 'cw' ? (
                            <RotateCw className="w-3 h-3" />
                          ) : (
                            <RotateCcw className="w-3 h-3" />
                          )}
                          {activeRing.direction === 'cw' ? 'CW' : 'CCW'}
                        </button>
                        <button
                          type="button"
                          disabled={activeRing.count >= 6 || hud.coins < activeExtraCost}
                          onClick={() => onAddBlade(safeRingIdx)}
                          className={`h-7 px-2 rounded-lg text-[9.5px] font-black flex items-center gap-0.5 tabular-nums cursor-pointer ${
                            activeRing.count < 6 && hud.coins >= activeExtraCost
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Plus className="w-3 h-3" />
                          {activeRing.count >= 6 ? 'MAX' : formatCompactCoins(activeExtraCost)}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Single Compact Spin Picker for Selected Ring */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between px-0.5 text-[10.5px] font-bold text-sky-200/85">
                    <span>Spins ({unlockedBladeSet.size}/{BLADE_ORDER.length})</span>
                    <span className="text-[9.5px] text-slate-400">
                      {activeRing.enabled ? `Equipa en A${safeRingIdx + 1} e inspecciona` : 'Inspeccionar / desbloquear'}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {BLADE_ORDER.map((bt) => {
                      const def = BLADE_DEFS[bt];
                      const unlocked = unlockedBladeSet.has(bt);
                      const lvl = hud.bladeLevels[bt] || 1;
                      const equippedOnSelected = activeRing.enabled && activeRing.bladeType === bt;
                      const isInspected = selectedBladeInfo === bt;
                      const canUnlock = !unlocked && hud.coins >= def.unlockCost;
                      return (
                        <button
                          key={bt}
                          type="button"
                          onClick={() => {
                            setSelectedBladeInfo(bt);
                            if (unlocked && activeRing.enabled) onSetRingBlade(safeRingIdx, bt);
                          }}
                          title={def.desc}
                          className={`py-1 px-1 rounded-lg border text-center cursor-pointer transition-colors ${
                            equippedOnSelected
                              ? 'bg-[#13386d]'
                              : unlocked
                              ? 'bg-[#071630] border-slate-700/70 hover:border-sky-400/50'
                              : canUnlock
                              ? 'bg-[#181406] border-amber-400/45'
                              : 'bg-[#050d1c] border-slate-800 opacity-75'
                          }`}
                          style={{
                            borderColor: equippedOnSelected
                              ? def.color
                              : isInspected
                              ? `${def.color}aa`
                              : undefined,
                          }}
                        >
                          <div
                            className="text-[9px] font-extrabold truncate flex items-center justify-center gap-0.5"
                            style={{ color: unlocked ? def.color : '#94a3b8' }}
                          >
                            {!unlocked && <Lock className="w-2 h-2 shrink-0 text-amber-300" />}
                            <span className="truncate">{def.short}</span>
                          </div>
                          <div
                            className={`text-[8px] font-black tabular-nums ${
                              unlocked ? 'text-sky-200/80' : canUnlock ? 'text-amber-300' : 'text-slate-500'
                            }`}
                          >
                            {unlocked ? `N${lvl}` : formatCompactCoins(def.unlockCost)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Compact Spin Detail & Upgrade Card */}
                <div
                  className="rounded-xl border p-2 bg-[#0a1d3d]"
                  style={{ borderColor: `${inspectedDef.color}77` }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-black truncate" style={{ color: inspectedDef.color }}>
                          Spin {inspectedDef.name}
                        </span>
                        <span className="text-[9px] font-bold text-slate-300 tabular-nums shrink-0">
                          {inspectedUnlocked ? `N${inspectedLvl}` : 'Bloqueado'}
                        </span>
                      </div>
                      <p className="text-[9.5px] text-slate-200/90 leading-snug">{inspectedDef.desc}</p>
                      <div className="mt-0.5 flex flex-wrap gap-x-2.5 text-[9px] font-bold text-sky-200/85 tabular-nums">
                        <span>Daño: {Math.round(inspectedDef.baseDmg * (1 + (inspectedLvl - 1) * 0.15))}</span>
                        <span>Alcance: {inspectedDef.reach}px</span>
                        <span>{(1 / inspectedDef.hitCd).toFixed(1)}/s</span>
                      </div>
                    </div>
                    {!inspectedUnlocked ? (
                      <button
                        type="button"
                        disabled={!canUnlockInspected}
                        onClick={() => onUnlockBlade(selectedBladeInfo)}
                        className={`h-8 px-2.5 rounded-lg text-[10px] font-black shrink-0 flex items-center gap-1 tabular-nums cursor-pointer ${
                          canUnlockInspected
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Lock className="w-3 h-3" />
                        {formatCompactCoins(inspectedDef.unlockCost)}
                      </button>
                    ) : (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={!canUpgradeInspected}
                          onClick={() => onUpgradeBlade(selectedBladeInfo)}
                          className={`h-8 px-2 rounded-lg text-[10px] font-black flex items-center gap-1 tabular-nums cursor-pointer ${
                            canUpgradeInspected
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Coins className="w-3 h-3" />
                          {formatCompactCoins(inspectedUpgradeCost).replace(/g$/, '')}
                        </button>
                        <button
                          type="button"
                          disabled={!canUpgradeInspected}
                          onClick={() => onUpgradeBladeMulti(selectedBladeInfo, 5)}
                          title="Mejorar hasta 5 niveles seguidos"
                          className={`h-8 px-2 rounded-lg text-[10px] font-black tabular-nums cursor-pointer ${
                            canUpgradeInspected
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          +5
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* TAB 3: DRONES & RELIQUIAS */}
          {tab === 'relics' && (
            <div className="space-y-3">
              {/* V4.0 Companion Drones Section */}
              <div className="space-y-1.5 pb-2 border-b border-sky-400/20">
                <div className="flex items-center justify-between px-0.5 text-[11px]">
                  <span className="font-bold text-cyan-200">{tr.dronesTitle}</span>
                  <span className="font-bold text-sky-300 tabular-nums">
                    {hud.equippedDrones.length}/{MAX_EQUIPPED_DRONES}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {DRONE_ORDER.map((dId) => {
                    const def = DRONE_DEFS[dId];
                    const unlocked = hud.unlockedDrones.includes(dId);
                    const equipped = hud.equippedDrones.includes(dId);
                    const lvl = hud.droneLevels[dId] || 1;
                    const upgCost = getDroneUpgradeCost(dId, lvl);
                    const canBuy =
                      unlocked || (def.currency === 'coins' ? hud.coins >= def.cost : hud.crystals >= def.cost);
                    return (
                      <div
                        key={dId}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                          equipped
                            ? 'border-cyan-300/75 bg-cyan-400/10'
                            : unlocked
                            ? 'border-sky-400/30 bg-[#0a1d3d]'
                            : 'border-slate-700/60 bg-[#071225]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate" style={{ color: def.color }}>
                            {def.name} {unlocked ? `Nv.${lvl}` : ''}
                          </div>
                          <div className="text-[10px] text-slate-300/85 leading-snug">{def.desc}</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {unlocked && lvl < 10 && (
                            <button
                              type="button"
                              disabled={hud.coins < upgCost}
                              onClick={() => onUpgradeDrone(dId)}
                              className={`h-8 px-2 rounded-lg text-[10px] font-black tabular-nums cursor-pointer ${
                                hud.coins >= upgCost
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              ↑{formatCompactCoins(upgCost)}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => onToggleOrBuyDrone(dId)}
                            className={`h-8 px-2.5 rounded-lg text-[10.5px] font-black tabular-nums cursor-pointer ${
                              equipped
                                ? 'bg-emerald-400 text-slate-950'
                                : unlocked
                                ? 'bg-sky-400 text-slate-950'
                                : canBuy
                                ? def.currency === 'coins'
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-violet-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {equipped
                              ? tr.droneEquipped
                              : unlocked
                              ? tr.droneEquip
                              : def.currency === 'coins'
                              ? formatCompactCoins(def.cost)
                              : `${def.cost}♦`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between px-0.5 text-[11px]">
                <span className="font-bold text-amber-200">{tr.tabRelics} Shuttle</span>
                <span className="font-bold text-sky-300 tabular-nums">
                  {hud.equippedRelics.length}/{hud.maxEquippedRelics}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {RELIC_ORDER.map((rId) => {
                  const def = RELIC_DEFS[rId];
                  const unlocked = hud.unlockedRelics.includes(rId);
                  const equipped = hud.equippedRelics.includes(rId);
                  const canAfford =
                    unlocked || (def.currency === 'coins' ? hud.coins >= def.cost : hud.crystals >= def.cost);
                  return (
                    <div
                      key={rId}
                      className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border ${
                        equipped
                          ? 'border-amber-300/70 bg-amber-400/10'
                          : unlocked
                          ? 'border-sky-400/30 bg-[#0a1d3d]'
                          : 'border-slate-700/60 bg-[#071225]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate" style={{ color: def.color }}>
                          {def.name}
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-slate-300/85 leading-snug">{def.desc}</div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onToggleOrBuyRelic(rId)}
                        className={`h-8 px-3 rounded-lg text-[11px] font-black shrink-0 flex items-center gap-1 tabular-nums cursor-pointer ${
                          equipped
                            ? 'bg-emerald-400 text-slate-950'
                            : unlocked
                            ? 'bg-sky-400 text-slate-950'
                            : canAfford
                            ? def.currency === 'coins'
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-violet-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {equipped ? (
                          'Equipada'
                        ) : unlocked ? (
                          'Equipar'
                        ) : (
                          <>
                            {def.currency === 'coins' ? <Coins className="w-3 h-3" /> : <Diamond className="w-3 h-3" />}
                            {def.cost}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: MISIONES, RACHA DIARIA Y LOGROS */}
          {tab === 'missions' && (
            <div className="space-y-3">
              {/* 7-Day Offline Streak */}
              <div className="rounded-xl border border-amber-400/35 bg-[#0c2042] p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-amber-200">
                    Racha diaria · Día {Math.max(1, hud.daily.streakDays)}/7
                  </div>
                  <div className="text-[10.5px] text-sky-200/80 tabular-nums">
                    Premio hoy: +{streakReward.coins} oro · +{streakReward.crystals} ♦
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!streakClaimable}
                  onClick={onClaimDailyStreak}
                  className={`h-8 px-3 rounded-lg text-[11px] font-black shrink-0 cursor-pointer ${
                    streakClaimable ? 'bg-amber-400 text-slate-950' : 'bg-emerald-900/50 text-emerald-300 cursor-default'
                  }`}
                >
                  {streakClaimable ? 'Reclamar' : 'Reclamado'}
                </button>
              </div>

              {/* 3 Daily Missions */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-sky-200/85 px-0.5">Misiones de hoy (offline)</div>
                {hud.daily.missions.map((m) => {
                  const done = m.progress >= m.target;
                  const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
                  return (
                    <div key={m.id} className="rounded-xl border border-sky-400/20 bg-[#091b38] px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-white truncate">{m.label}</div>
                        <div className="mt-1 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div className="h-full bg-sky-400 transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-300/80 tabular-nums">
                          {Math.min(m.progress, m.target)}/{m.target} · +{m.rewardCoins} oro +{m.rewardCrystals} ♦
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!done || m.claimed}
                        onClick={() => onClaimDailyMission(m.id)}
                        className={`h-8 px-2.5 rounded-lg text-[10.5px] font-black shrink-0 cursor-pointer ${
                          m.claimed
                            ? 'bg-emerald-900/50 text-emerald-300 cursor-default'
                            : done
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {m.claimed ? 'Listo' : done ? 'Reclamar' : `${pct}%`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* 12 Achievements */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-emerald-200/85 px-0.5">
                  Logros ({hud.unlockedAchievements.length}/{ACHIEVEMENT_DEFS.length})
                </div>
                {ACHIEVEMENT_DEFS.map((a) => {
                  const unlocked = hud.unlockedAchievements.includes(a.id);
                  const claimed = hud.claimedAchievements.includes(a.id);
                  return (
                    <div
                      key={a.id}
                      className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
                        claimed
                          ? 'border-emerald-500/25 bg-emerald-950/15 opacity-80'
                          : unlocked
                          ? 'border-amber-400/50 bg-[#0d2750]'
                          : 'border-slate-700/50 bg-[#071225] opacity-75'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">{a.name}</div>
                        <div className="text-[10px] text-slate-300/80 truncate">
                          {a.desc} · +{a.rewardCoins} oro +{a.rewardCrystals} ♦
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked || claimed}
                        onClick={() => onClaimAchievement(a.id)}
                        className={`h-8 px-2.5 rounded-lg text-[10.5px] font-black shrink-0 cursor-pointer ${
                          claimed
                            ? 'bg-emerald-900/50 text-emerald-300 cursor-default'
                            : unlocked
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {claimed ? 'OK' : unlocked ? 'Reclamar' : 'Bloq.'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: MÁS (Skins, Presets, Gráficos, Bestiario, Estadísticas, Backup JSON, Reset) */}
          {tab === 'extras' && (
            <div className="space-y-3">
              {/* Sub-nav inside Extras */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#091b38] border border-sky-400/20">
                {(
                  [
                    { id: 'skins', label: 'Skins y Opc.' },
                    { id: 'almanac', label: 'Bestiario' },
                    { id: 'stats', label: 'Datos / Backup' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setExtrasSub(s.id)}
                    className={`py-1.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${
                      extrasSub === s.id ? 'bg-sky-400 text-slate-950' : 'text-sky-200 hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {extrasSub === 'skins' && (
                <>
                  <div className="grid grid-cols-4 gap-1.5">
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
                          className={`p-2 rounded-xl border flex flex-col items-center gap-1 text-center cursor-pointer ${
                            active ? 'border-sky-300 bg-[#123363]' : 'border-sky-400/20 bg-[#091b38]'
                          }`}
                        >
                          <span
                            className="w-6 h-6 rounded-full border-2"
                            style={{
                              background: `radial-gradient(circle, ${def.secondary}, ${def.primary} 60%, #0b1b34)`,
                              borderColor: def.accent,
                            }}
                          />
                          <span className="text-[9.5px] font-bold text-white leading-tight truncate w-full">{def.name}</span>
                          <span className="text-[9px] font-extrabold tabular-nums">
                            {active ? (
                              <span className="text-emerald-300">Activa</span>
                            ) : unlocked ? (
                              <span className="text-sky-300">Usar</span>
                            ) : (
                              <span className={def.currency === 'coins' ? 'text-amber-300' : 'text-violet-300'}>
                                {def.currency === 'coins' ? formatCompactCoins(def.cost) : `${def.cost}♦`}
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
                            onClick={() => onLoadPreset(idx)}
                            className="h-8 px-2.5 rounded-lg bg-sky-400 text-slate-950 text-[11px] font-black cursor-pointer"
                          >
                            Usar
                          </button>
                          <button
                            type="button"
                            onClick={() => onSavePreset(idx)}
                            aria-label="Guardar preset"
                            className="h-8 w-8 rounded-lg border border-sky-400/35 bg-[#0f2a56] text-sky-200 flex items-center justify-center cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 10-Language Selector (V4.0) */}
                  <div className="space-y-1">
                    <div className="text-[10.5px] font-bold text-sky-200/80 px-0.5">{tr.language} (10)</div>
                    <div className="grid grid-cols-5 gap-1">
                      {LANG_ORDER.map((lc) => {
                        const meta = LANG_META[lc];
                        const active = hud.lang === lc;
                        return (
                          <button
                            key={lc}
                            type="button"
                            onClick={() => onSetLang(lc)}
                            title={meta.label}
                            className={`h-8 rounded-lg border text-[10px] font-black cursor-pointer transition-colors ${
                              active
                                ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                                : 'border-sky-400/20 bg-[#091b38] text-sky-200'
                            }`}
                          >
                            {meta.short}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Graphics quality */}
                  <div className="space-y-1">
                    <div className="text-[10.5px] font-bold text-sky-200/80 px-0.5">{tr.graphicsLabel}</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'low', label: 'Ahorro' },
                          { id: 'standard', label: 'Estándar' },
                          { id: 'ultra', label: 'Ultra' },
                        ] as const
                      ).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => onSetGraphics(g.id)}
                          className={`h-9 rounded-lg border text-xs font-bold cursor-pointer ${
                            hud.graphics === g.id
                              ? 'border-sky-300 bg-sky-400 text-slate-950'
                              : 'border-sky-400/20 bg-[#091b38] text-sky-200'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleVibration}
                      className={`h-9 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        hud.vibration ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' : 'border-slate-700 bg-[#08152c] text-slate-400'
                      }`}
                    >
                      <Vibrate className="w-3.5 h-3.5 shrink-0" />
                      Vibr. {hud.vibration ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={onToggleTrails}
                      className={`h-9 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        hud.trails ? 'border-sky-400/50 bg-sky-500/15 text-sky-200' : 'border-slate-700 bg-[#08152c] text-slate-400'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      Estelas {hud.trails ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={onToggleAutoSkills}
                      className={`h-9 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        hud.autoSkills ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200' : 'border-slate-700 bg-[#08152c] text-slate-400'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5 shrink-0" />
                      {hud.autoSkills ? tr.autoSkillsOn : tr.autoSkillsOff}
                    </button>
                  </div>
                </>
              )}

              {extrasSub === 'almanac' && (
                <div className="space-y-1.5">
                  {BESTIARY_ENTRIES.map((e) => (
                    <div key={e.type} className="rounded-xl border border-sky-400/20 bg-[#091b38] px-3 py-2 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold" style={{ color: e.color }}>{e.name}</span>
                          <span className="text-[10px] text-slate-400">{e.role}</span>
                        </div>
                        <div className="text-[10.5px] text-slate-300/85 mt-0.5 leading-snug">{e.tip}</div>
                      </div>
                      <span className="shrink-0 text-[10.5px] font-black text-sky-200 tabular-nums">
                        {hud.enemyKillsByType[e.type] ?? 0}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {extrasSub === 'stats' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { label: 'Partidas', value: hud.lifetime.totalRuns },
                      { label: 'Bajas totales', value: hud.lifetime.totalKills },
                      { label: 'Jefes', value: hud.lifetime.totalBosses },
                      { label: 'Élites', value: hud.lifetime.totalElites },
                      { label: 'Ev. Caos', value: hud.lifetime.totalChaosEvents },
                      { label: 'Mímicos', value: hud.lifetime.totalMimics },
                      { label: 'Ascensiones', value: hud.ascensions },
                      { label: 'Mejor racha', value: hud.lifetime.bestStreak },
                      { label: 'Sinergias', value: hud.lifetime.totalSynergies },
                      { label: 'Alquimia', value: hud.lifetime.totalAlchemyUses },
                      { label: 'Spins', value: `${unlockedBladeSet.size}/${BLADE_ORDER.length}` },
                      { label: 'Shuttle', value: hud.lifetime.totalShuttleBursts },
                      { label: 'Piloto', value: `Nv.${hud.pilotLevel}` },
                      { label: 'Ruleta', value: hud.lifetime.totalWheelSpins },
                      { label: 'Cartas', value: hud.lifetime.totalCardsPicked },
                    ].map((s) => (
                      <div key={s.label} className="rounded-xl border border-sky-400/20 bg-[#091b38] p-2 text-center">
                        <div className="text-sm font-black text-white tabular-nums">{s.value}</div>
                        <div className="text-[9.5px] text-sky-200/75">{s.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Export / Import offline JSON backup */}
                  <div className="rounded-xl border border-sky-400/25 bg-[#091b38] p-2.5 space-y-2">
                    <div className="text-[11px] font-bold text-sky-200">Copia de seguridad local (JSON)</div>
                    <textarea
                      value={backupText}
                      onChange={(e) => setBackupText(e.target.value)}
                      rows={3}
                      placeholder="Pulsa Exportar para generar tu copia o pega aquí una copia para restaurar..."
                      className="w-full rounded-lg border border-sky-400/25 bg-[#050f22] p-2 text-[10px] font-mono text-sky-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleExport}
                        className="h-8 rounded-lg border border-sky-400/40 bg-[#0d2750] text-sky-100 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Exportar
                      </button>
                      <button
                        type="button"
                        onClick={handleImport}
                        className="h-8 rounded-lg bg-sky-400 text-slate-950 text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Importar
                      </button>
                    </div>
                    {backupMsg && <p className="text-[10.5px] text-emerald-300">{backupMsg}</p>}
                  </div>

                  {/* Reset */}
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
          )}
        </div>
      </div>
    </div>
  );
}
