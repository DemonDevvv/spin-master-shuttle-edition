import {
  BLADE_ORDER,
  createDailyMissions,
  createDefaultEnhances,
  createDefaultSave,
  createEmptyEnemyKills,
  DRONE_ORDER,
  ENHANCE_ORDER,
  getTodayKey,
  LEGACY_SAVE_KEY,
  MAX_EQUIPPED_DRONES,
  MAX_EQUIPPED_RELICS,
  MAX_RINGS,
  RELIC_ORDER,
  SAVE_KEY,
  SAVE_VERSION,
  SKIN_DEFS,
  STARTER_BLADES,
  WORLD_ORDER,
} from './config';
import { LANG_ORDER } from './i18n';
import { BladeType, CoreSkinId, DroneId, LangCode, RelicId, RingConfig, SaveData } from './types';

function clampRing(raw: Partial<RingConfig> | undefined, fallback: RingConfig): RingConfig {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : fallback.enabled,
    direction: raw.direction === 'cw' || raw.direction === 'ccw' ? raw.direction : fallback.direction,
    bladeType:
      typeof raw.bladeType === 'string' && BLADE_ORDER.includes(raw.bladeType as RingConfig['bladeType'])
        ? (raw.bladeType as RingConfig['bladeType'])
        : fallback.bladeType,
    count:
      typeof raw.count === 'number' && Number.isFinite(raw.count)
        ? Math.min(7, Math.max(1, Math.round(raw.count)))
        : fallback.count,
    radiusScale: typeof raw.radiusScale === 'number' ? Math.min(1.12, Math.max(0.92, raw.radiusScale)) : 1,
  };
}

function num(v: unknown, fallback: number, min = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.floor(v)) : fallback;
}

export function clearLegacySave(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_SAVE_KEY);
  } catch {
    // Ignore cleanly offline
  }
}

export function wipeAllSaveData(): SaveData {
  const fresh = createDefaultSave();
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(LEGACY_SAVE_KEY);
      window.localStorage.removeItem(SAVE_KEY);
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage quota issues cleanly offline
    }
  }
  return fresh;
}

export function sanitizeSaveObject(parsed: Partial<SaveData> | null | undefined): SaveData {
  const defaults = createDefaultSave();
  if (!parsed || typeof parsed !== 'object') return defaults;

  const rings: RingConfig[] = Array.from({ length: MAX_RINGS }, (_, i) =>
    clampRing(parsed.rings?.[i], defaults.rings[i])
  );
  rings[0].enabled = true;

  const mergedPresets = defaults.presets.map((defPreset, idx) => {
    const p = parsed.presets?.[idx];
    if (!p || typeof p !== 'object') return defPreset;
    const pRings: RingConfig[] = Array.from({ length: MAX_RINGS }, (_, i) =>
      clampRing(p.rings?.[i], defPreset.rings[i])
    );
    pRings[0].enabled = true;
    const skinOk = p.coreSkin && p.coreSkin in SKIN_DEFS ? p.coreSkin : defPreset.coreSkin;
    return {
      id: idx,
      name: typeof p.name === 'string' && p.name.trim() ? p.name.slice(0, 14) : defPreset.name,
      coreSkin: skinOk,
      rotationMode:
        p.rotationMode === 'cw' || p.rotationMode === 'ccw' || p.rotationMode === 'counter'
          ? p.rotationMode
          : defPreset.rotationMode,
      rings: pRings,
    };
  }) as SaveData['presets'];

  const validSkins: CoreSkinId[] = Array.isArray(parsed.unlockedSkins)
    ? Array.from(new Set<CoreSkinId>(['glacier', ...parsed.unlockedSkins.filter((s): s is CoreSkinId => s in SKIN_DEFS)]))
    : defaults.unlockedSkins;

  const validRelics = Array.isArray(parsed.unlockedRelics)
    ? Array.from(new Set(parsed.unlockedRelics.filter((r): r is RelicId => RELIC_ORDER.includes(r as RelicId))))
    : [];

  const equippedRelics = Array.isArray(parsed.equippedRelics)
    ? Array.from(new Set(parsed.equippedRelics.filter((r): r is RelicId => validRelics.includes(r)))).slice(
        0,
        MAX_EQUIPPED_RELICS
      )
    : [];

  const validDrones = Array.isArray(parsed.unlockedDrones)
    ? Array.from(new Set(parsed.unlockedDrones.filter((d): d is DroneId => DRONE_ORDER.includes(d as DroneId))))
    : [];

  const equippedDrones = Array.isArray(parsed.equippedDrones)
    ? Array.from(new Set(parsed.equippedDrones.filter((d): d is DroneId => validDrones.includes(d)))).slice(
        0,
        MAX_EQUIPPED_DRONES
      )
    : [];

  const droneLevels: Record<DroneId, number> = {
    drone_laser: num(parsed.droneLevels?.drone_laser, 1, 1),
    drone_frost: num(parsed.droneLevels?.drone_frost, 1, 1),
    drone_repair: num(parsed.droneLevels?.drone_repair, 1, 1),
    drone_nova: num(parsed.droneLevels?.drone_nova, 1, 1),
    drone_vamp: num(parsed.droneLevels?.drone_vamp, 1, 1),
    drone_gold: num(parsed.droneLevels?.drone_gold, 1, 1),
    drone_plasma: num(parsed.droneLevels?.drone_plasma, 1, 1),
    drone_sniper: num(parsed.droneLevels?.drone_sniper, 1, 1),
    drone_shield: num(parsed.droneLevels?.drone_shield, 1, 1),
    drone_chaos: num(parsed.droneLevels?.drone_chaos, 1, 1),
    drone_aurora: num(parsed.droneLevels?.drone_aurora, 1, 1),
    drone_everest: num(parsed.droneLevels?.drone_everest, 1, 1),
    drone_quasar: num(parsed.droneLevels?.drone_quasar, 1, 1),
    drone_valkyrie: num(parsed.droneLevels?.drone_valkyrie, 1, 1),
    drone_obsidian: num(parsed.droneLevels?.drone_obsidian, 1, 1),
    drone_zenith: num(parsed.droneLevels?.drone_zenith, 1, 1),
  };

  const storyRaw = parsed.story;
  const cleanStars: Record<number, number> = {};
  if (storyRaw?.stars && typeof storyRaw.stars === 'object') {
    for (const [k, v] of Object.entries(storyRaw.stars)) {
      const ch = Number(k);
      if (Number.isFinite(ch) && ch >= 1 && ch <= 60 && typeof v === 'number' && v >= 1) {
        cleanStars[ch] = Math.min(3, Math.floor(v));
      }
    }
  }
  const story: SaveData['story'] = {
    unlockedChapter: Math.min(60, num(storyRaw?.unlockedChapter, 1, 1)),
    stars: cleanStars,
    claimedMilestones: Array.isArray(storyRaw?.claimedMilestones)
      ? Array.from(new Set(storyRaw.claimedMilestones.filter((m): m is number => typeof m === 'number')))
      : [],
    lastChapter: Math.min(60, num(storyRaw?.lastChapter, 1, 1)),
  };

  const today = getTodayKey();
  const sameDay = parsed.daily?.dateKey === today && Array.isArray(parsed.daily?.missions) && parsed.daily.missions.length === 3;
  const daily: SaveData['daily'] = {
    dateKey: today,
    completedChallenge: sameDay ? Boolean(parsed.daily?.completedChallenge) : false,
    streakDays: num(parsed.daily?.streakDays, 0),
    lastClaimDate: typeof parsed.daily?.lastClaimDate === 'string' ? parsed.daily.lastClaimDate : '',
    freeWheelDate: typeof parsed.daily?.freeWheelDate === 'string' ? parsed.daily.freeWheelDate : '',
    missions: sameDay ? parsed.daily!.missions : createDailyMissions(today),
  };

  const enhances = createDefaultEnhances();
  if (parsed.enhances && typeof parsed.enhances === 'object') {
    for (const id of ENHANCE_ORDER) {
      enhances[id] = num(parsed.enhances[id], 0);
    }
  }

  const bladeLevels = { ...defaults.bladeLevels, ...(parsed.bladeLevels || {}) };
  const inferredUnlocked = new Set<BladeType>(STARTER_BLADES);
  if (Array.isArray(parsed.unlockedBlades)) {
    for (const b of parsed.unlockedBlades) {
      if (BLADE_ORDER.includes(b as BladeType)) inferredUnlocked.add(b as BladeType);
    }
  }
  for (const r of rings) {
    if (r.enabled) inferredUnlocked.add(r.bladeType);
  }
  for (const bt of BLADE_ORDER) {
    if ((bladeLevels[bt] || 1) > 1) inferredUnlocked.add(bt);
  }

  const rawCoins = num(parsed.coins, defaults.coins);
  const safeCoins = rawCoins >= 900_000_000_000 ? defaults.coins : rawCoins;

  return {
    version: SAVE_VERSION,
    coins: safeCoins,
    crystals: num(parsed.crystals, defaults.crystals),
    chaosEssence: num(parsed.chaosEssence, 0),
    ascensions: num(parsed.ascensions, 0),
    coreLevel: num(parsed.coreLevel, 1, 1),
    unlockedBlades: Array.from(inferredUnlocked),
    bladeLevels,
    enhances,
    rings,
    rotationMode:
      parsed.rotationMode === 'cw' || parsed.rotationMode === 'ccw' || parsed.rotationMode === 'counter'
        ? parsed.rotationMode
        : defaults.rotationMode,
    selectedWorld:
      parsed.selectedWorld && WORLD_ORDER.includes(parsed.selectedWorld) ? parsed.selectedWorld : defaults.selectedWorld,
    difficulty:
      parsed.difficulty === 'relax' ||
      parsed.difficulty === 'normal' ||
      parsed.difficulty === 'shuttle' ||
      parsed.difficulty === 'chaos' ||
      parsed.difficulty === 'omega' ||
      parsed.difficulty === 'impossible' ||
      parsed.difficulty === 'zenith'
        ? parsed.difficulty
        : defaults.difficulty,
    selectedSkin: parsed.selectedSkin && parsed.selectedSkin in SKIN_DEFS ? parsed.selectedSkin : defaults.selectedSkin,
    unlockedSkins: validSkins,
    unlockedRelics: validRelics,
    equippedRelics,
    unlockedDrones: validDrones,
    equippedDrones,
    droneLevels,
    unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? Array.from(new Set(parsed.unlockedAchievements)) : [],
    claimedAchievements: Array.isArray(parsed.claimedAchievements) ? Array.from(new Set(parsed.claimedAchievements)) : [],
    enemyKillsByType: { ...createEmptyEnemyKills(), ...(parsed.enemyKillsByType || {}) },
    tree: { ...defaults.tree, ...(parsed.tree || {}) },
    presets: mergedPresets,
    bestStage: {
      campaign: num(parsed.bestStage?.campaign, 1, 1),
      infinite: num(parsed.bestStage?.infinite, 1, 1),
      bossrush: num(parsed.bestStage?.bossrush, 1, 1),
      daily: num(parsed.bestStage?.daily, 1, 1),
      chaos: num(parsed.bestStage?.chaos, 1, 1),
      story: num(parsed.bestStage?.story, 1, 1),
      horde: num(parsed.bestStage?.horde, 1, 1),
      rush: num(parsed.bestStage?.rush, 1, 1),
    },
    lastStage: {
      campaign: num(parsed.lastStage?.campaign, 1, 1),
      infinite: num(parsed.lastStage?.infinite, 1, 1),
      bossrush: num(parsed.lastStage?.bossrush, 1, 1),
      daily: num(parsed.lastStage?.daily, 1, 1),
      chaos: num(parsed.lastStage?.chaos, 1, 1),
      story: num(parsed.lastStage?.story, 1, 1),
      horde: num(parsed.lastStage?.horde, 1, 1),
      rush: num(parsed.lastStage?.rush, 1, 1),
    },
    bestScore: { ...defaults.bestScore, ...(parsed.bestScore || {}) },
    bestStreak: num(parsed.bestStreak, 0),
    totalRuns: num(parsed.totalRuns, 0),
    totalKills: num(parsed.totalKills, 0),
    totalBosses: num(parsed.totalBosses, 0),
    totalElites: num(parsed.totalElites, 0),
    totalChaosEvents: num(parsed.totalChaosEvents, 0),
    totalMimics: num(parsed.totalMimics, 0),
    totalDamage: num(parsed.totalDamage, 0),
    totalTimeSec: typeof parsed.totalTimeSec === 'number' && Number.isFinite(parsed.totalTimeSec) ? Math.max(0, parsed.totalTimeSec) : 0,
    totalSynergies: num(parsed.totalSynergies, 0),
    totalShuttleBursts: num(parsed.totalShuttleBursts, 0),
    totalUpgradesPurchased: num(parsed.totalUpgradesPurchased, 0),
    totalAlchemyUses: num(parsed.totalAlchemyUses, 0),
    totalWheelSpins: num(parsed.totalWheelSpins, 0),
    totalCardsPicked: num(parsed.totalCardsPicked, 0),
    story,
    daily,
    fnfUnlocked: Boolean(parsed.fnfUnlocked),
    fnfBestScore: num(parsed.fnfBestScore, 0),
    settings: {
      muted: Boolean(parsed.settings?.muted ?? defaults.settings.muted),
      vibration: Boolean(parsed.settings?.vibration ?? defaults.settings.vibration),
      trails: Boolean(parsed.settings?.trails ?? defaults.settings.trails),
      speed: parsed.settings?.speed === 1.5 || parsed.settings?.speed === 2 ? parsed.settings.speed : 1,
      graphics:
        parsed.settings?.graphics === 'low' || parsed.settings?.graphics === 'ultra' || parsed.settings?.graphics === 'standard'
          ? parsed.settings.graphics
          : 'standard',
      lang:
        typeof parsed.settings?.lang === 'string' && LANG_ORDER.includes(parsed.settings.lang as LangCode)
          ? (parsed.settings.lang as LangCode)
          : defaults.settings.lang,
      autoSkills: Boolean(parsed.settings?.autoSkills ?? false),
      tutorialSeen: Boolean(parsed.settings?.tutorialSeen ?? false),
      ringSpread:
        typeof parsed.settings?.ringSpread === 'number' && !Number.isNaN(parsed.settings.ringSpread)
          ? Math.max(0, Math.min(1, parsed.settings.ringSpread))
          : defaults.settings.ringSpread ?? 0.35,
      showHitboxes: Boolean(parsed.settings?.showHitboxes ?? false),
    },
  };
}

export function loadSaveData(): SaveData {
  const defaults = createDefaultSave();
  if (typeof window === 'undefined') return defaults;
  try {
    window.localStorage.removeItem(LEGACY_SAVE_KEY);
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return sanitizeSaveObject(parsed);
  } catch {
    return defaults;
  }
}

export function persistSaveData(data: SaveData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota issues cleanly offline
  }
}

export function exportSaveJson(data: SaveData): string {
  return JSON.stringify(data, null, 2);
}

export function importSaveJson(rawText: string): SaveData | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<SaveData>;
    if (!parsed || typeof parsed !== 'object') return null;
    const clean = sanitizeSaveObject(parsed);
    persistSaveData(clean);
    return clean;
  } catch {
    return null;
  }
}
