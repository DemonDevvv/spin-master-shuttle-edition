import { createDefaultSave, LEGACY_SAVE_KEY, SAVE_KEY, SAVE_VERSION } from './config';
import { RingConfig, SaveData } from './types';

function clampRing(raw: Partial<RingConfig> | undefined, fallback: RingConfig): RingConfig {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const validBlades: RingConfig['bladeType'][] = ['steel', 'ice', 'fire', 'electric', 'saw', 'orbit'];
  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : fallback.enabled,
    direction: raw.direction === 'cw' || raw.direction === 'ccw' ? raw.direction : fallback.direction,
    bladeType: typeof raw.bladeType === 'string' && validBlades.includes(raw.bladeType as RingConfig['bladeType'])
      ? (raw.bladeType as RingConfig['bladeType'])
      : fallback.bladeType,
    count: typeof raw.count === 'number' && Number.isFinite(raw.count) ? Math.min(7, Math.max(1, Math.round(raw.count))) : fallback.count,
    radiusScale: typeof raw.radiusScale === 'number' ? Math.min(1.12, Math.max(0.92, raw.radiusScale)) : 1,
  };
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

export function loadSaveData(): SaveData {
  const defaults = createDefaultSave();
  if (typeof window === 'undefined') return defaults;
  try {
    // Ensure old v1 progress is wiped cleanly per reset request
    window.localStorage.removeItem(LEGACY_SAVE_KEY);

    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== SAVE_VERSION) {
      return defaults;
    }

    const rings: [RingConfig, RingConfig, RingConfig] = [
      clampRing(parsed.rings?.[0], defaults.rings[0]),
      clampRing(parsed.rings?.[1], defaults.rings[1]),
      clampRing(parsed.rings?.[2], defaults.rings[2]),
    ];
    rings[0].enabled = true;

    const mergedPresets = defaults.presets.map((defPreset, idx) => {
      const p = parsed.presets?.[idx];
      if (!p || typeof p !== 'object') return defPreset;
      const pRings: [RingConfig, RingConfig, RingConfig] = [
        clampRing(p.rings?.[0], defPreset.rings[0]),
        clampRing(p.rings?.[1], defPreset.rings[1]),
        clampRing(p.rings?.[2], defPreset.rings[2]),
      ];
      pRings[0].enabled = true;
      return {
        id: idx,
        name: typeof p.name === 'string' && p.name.trim() ? p.name.slice(0, 14) : defPreset.name,
        coreSkin: p.coreSkin || defPreset.coreSkin,
        rotationMode: p.rotationMode === 'cw' || p.rotationMode === 'ccw' || p.rotationMode === 'counter' ? p.rotationMode : defPreset.rotationMode,
        rings: pRings,
      };
    }) as SaveData['presets'];

    const clampStage = (v: unknown) =>
      typeof v === 'number' && Number.isFinite(v) ? Math.max(1, Math.floor(v)) : 1;

    return {
      version: SAVE_VERSION,
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : defaults.coins,
      crystals: typeof parsed.crystals === 'number' && Number.isFinite(parsed.crystals) ? Math.max(0, Math.floor(parsed.crystals)) : defaults.crystals,
      coreLevel: typeof parsed.coreLevel === 'number' && Number.isFinite(parsed.coreLevel) ? Math.max(1, Math.floor(parsed.coreLevel)) : 1,
      bladeLevels: { ...defaults.bladeLevels, ...(parsed.bladeLevels || {}) },
      rings,
      rotationMode: parsed.rotationMode === 'cw' || parsed.rotationMode === 'ccw' || parsed.rotationMode === 'counter' ? parsed.rotationMode : defaults.rotationMode,
      selectedSkin: parsed.selectedSkin || defaults.selectedSkin,
      unlockedSkins: Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0 ? Array.from(new Set(['glacier', ...parsed.unlockedSkins])) : defaults.unlockedSkins,
      tree: { ...defaults.tree, ...(parsed.tree || {}) },
      presets: mergedPresets,
      bestStage: {
        campaign: clampStage(parsed.bestStage?.campaign),
        infinite: clampStage(parsed.bestStage?.infinite),
        bossrush: clampStage(parsed.bestStage?.bossrush),
      },
      lastStage: {
        campaign: clampStage(parsed.lastStage?.campaign),
        infinite: clampStage(parsed.lastStage?.infinite),
        bossrush: clampStage(parsed.lastStage?.bossrush),
      },
      bestScore: { ...defaults.bestScore, ...(parsed.bestScore || {}) },
      bestStreak: typeof parsed.bestStreak === 'number' ? Math.max(0, parsed.bestStreak) : 0,
      totalKills: typeof parsed.totalKills === 'number' ? Math.max(0, parsed.totalKills) : 0,
      totalBosses: typeof parsed.totalBosses === 'number' ? Math.max(0, parsed.totalBosses) : 0,
      totalUpgradesPurchased:
        typeof parsed.totalUpgradesPurchased === 'number' && Number.isFinite(parsed.totalUpgradesPurchased)
          ? Math.max(0, Math.floor(parsed.totalUpgradesPurchased))
          : 0,
      settings: {
        muted: Boolean(parsed.settings?.muted ?? defaults.settings.muted),
        vibration: Boolean(parsed.settings?.vibration ?? defaults.settings.vibration),
        trails: Boolean(parsed.settings?.trails ?? defaults.settings.trails),
        speed: parsed.settings?.speed === 1.5 || parsed.settings?.speed === 2 ? parsed.settings.speed : 1,
      },
    };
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
