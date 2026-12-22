import {
  BladeType,
  CoreSkinId,
  GameMode,
  ModifierId,
  PermNodeId,
  RingConfig,
  SaveData,
  SkillId,
  SynergyId,
} from './types';

export const SAVE_KEY = 'spin_master_shuttle_v2';
export const SAVE_VERSION = 2;
export const LEGACY_SAVE_KEY = 'spin_master_shuttle_v1';

// Logical virtual coordinate space (expanded 9:16 portrait arena)
export const ARENA_W = 540;
export const ARENA_H = 960;
export const CORE_X = 270;
export const CORE_Y = 480;
export const CORE_RADIUS = 38;
export const UPGRADES_PER_HEART = 14;
export const BASE_HEART_REGEN_SEC = 35;
export const LEVEL_COST_MULT = 1.15;
export const BOSS_RUSH_COIN_MULT = 0.45; // -55% coins in Boss Rush (+20% vs previous -75% nerf)

export interface BladeDefinition {
  id: BladeType;
  name: string;
  short: string;
  desc: string;
  color: string;
  glow: string;
  edge: string;
  baseDmg: number;
  reach: number;
  hitCd: number;
  unlockCost: number;
  baseUpgradeCost: number;
  costMult: number;
}

export const BLADE_ORDER: BladeType[] = ['steel', 'ice', 'fire', 'electric', 'saw', 'orbit'];

export const BLADE_DEFS: Record<BladeType, BladeDefinition> = {
  steel: {
    id: 'steel',
    name: 'Acero',
    short: 'ACE',
    desc: 'Corte equilibrado con crítico sólido',
    color: '#cbd5e1',
    glow: '#38bdf8',
    edge: '#f8fafc',
    baseDmg: 18,
    reach: 22,
    hitCd: 0.24,
    unlockCost: 0,
    baseUpgradeCost: 45,
    costMult: 1.32,
  },
  ice: {
    id: 'ice',
    name: 'Hielo',
    short: 'HIE',
    desc: 'Ralentiza un 42% y congela en crítico',
    color: '#67e8f9',
    glow: '#06b6d4',
    edge: '#ecfeff',
    baseDmg: 16,
    reach: 24,
    hitCd: 0.25,
    unlockCost: 0,
    baseUpgradeCost: 55,
    costMult: 1.34,
  },
  fire: {
    id: 'fire',
    name: 'Fuego',
    short: 'FUE',
    desc: 'Aplica quemadura continua devastadora',
    color: '#fb923c',
    glow: '#f97316',
    edge: '#ffedd5',
    baseDmg: 17,
    reach: 23,
    hitCd: 0.24,
    unlockCost: 0,
    baseUpgradeCost: 60,
    costMult: 1.35,
  },
  electric: {
    id: 'electric',
    name: 'Eléctrica',
    short: 'ELE',
    desc: 'Descarga con rebotes en cadena (hasta 3)',
    color: '#facc15',
    glow: '#eab308',
    edge: '#fef9c3',
    baseDmg: 15,
    reach: 22,
    hitCd: 0.27,
    unlockCost: 0,
    baseUpgradeCost: 70,
    costMult: 1.36,
  },
  saw: {
    id: 'saw',
    name: 'Sierra',
    short: 'SIE',
    desc: 'Multigolpe veloz ideal contra jefes',
    color: '#f43f5e',
    glow: '#fb7185',
    edge: '#ffe4e6',
    baseDmg: 13,
    reach: 25,
    hitCd: 0.13,
    unlockCost: 0,
    baseUpgradeCost: 85,
    costMult: 1.38,
  },
  orbit: {
    id: 'orbit',
    name: 'Órbita Amplia',
    short: 'ORB',
    desc: 'Lanza larga que barre zonas exteriores',
    color: '#a78bfa',
    glow: '#8b5cf6',
    edge: '#ede9fe',
    baseDmg: 22,
    reach: 38,
    hitCd: 0.28,
    unlockCost: 0,
    baseUpgradeCost: 90,
    costMult: 1.38,
  },
};

export interface SkinDefinition {
  id: CoreSkinId;
  name: string;
  desc: string;
  cost: number;
  currency: 'coins' | 'crystals';
  primary: string;
  secondary: string;
  accent: string;
  trail: string;
}

export const SKIN_DEFS: Record<CoreSkinId, SkinDefinition> = {
  glacier: {
    id: 'glacier',
    name: 'Cristal Glaciar',
    desc: 'Núcleo criogénico clásico',
    cost: 0,
    currency: 'coins',
    primary: '#38bdf8',
    secondary: '#e0f2fe',
    accent: '#0ea5e9',
    trail: 'rgba(56, 189, 248, 0.45)',
  },
  solar: {
    id: 'solar',
    name: 'Reactor Solar',
    desc: 'Plasma dorado en ignición',
    cost: 280,
    currency: 'coins',
    primary: '#fb923c',
    secondary: '#fef3c7',
    accent: '#f59e0b',
    trail: 'rgba(251, 146, 60, 0.45)',
  },
  volt: {
    id: 'volt',
    name: 'Voltio Cero',
    desc: 'Condensador de arco azul',
    cost: 520,
    currency: 'coins',
    primary: '#facc15',
    secondary: '#fefce8',
    accent: '#22d3ee',
    trail: 'rgba(250, 204, 21, 0.42)',
  },
  void: {
    id: 'void',
    name: 'Vacío Astral',
    desc: 'Prisma cuántico violeta',
    cost: 12,
    currency: 'crystals',
    primary: '#a78bfa',
    secondary: '#f3e8ff',
    accent: '#c084fc',
    trail: 'rgba(167, 139, 250, 0.48)',
  },
  jade: {
    id: 'jade',
    name: 'Jade Dinámico',
    desc: 'Esmeralda de alta frecuencia',
    cost: 20,
    currency: 'crystals',
    primary: '#34d399',
    secondary: '#d1fae5',
    accent: '#10b981',
    trail: 'rgba(52, 211, 153, 0.45)',
  },
  prism: {
    id: 'prism',
    name: 'Corona Prisma',
    desc: 'Núcleo espectral definitivo',
    cost: 36,
    currency: 'crystals',
    primary: '#f472b6',
    secondary: '#ffffff',
    accent: '#38bdf8',
    trail: 'rgba(244, 114, 182, 0.5)',
  },
};

export interface SkillDefinition {
  id: SkillId;
  name: string;
  short: string;
  keyHint: string;
  cooldown: number;
  duration: number;
  accent: string;
  bgActive: string;
  border: string;
  desc: string;
}

export const SKILL_ORDER: SkillId[] = ['pulse', 'overdrive', 'storm', 'vault'];

// Strictly fixed base cooldowns matching specification: 1s, 5s, 9s, 10s
export const SKILL_DEFS: Record<SkillId, SkillDefinition> = {
  pulse: {
    id: 'pulse',
    name: 'Pulso',
    short: 'CORTE',
    keyHint: '1',
    cooldown: 1,
    duration: 0.35,
    accent: '#38bdf8',
    bgActive: 'rgba(14, 165, 233, 0.25)',
    border: '#38bdf8',
    desc: 'Onda expansiva de corte veloz desde el núcleo',
  },
  overdrive: {
    id: 'overdrive',
    name: 'Giro+',
    short: 'TURBO',
    keyHint: '2',
    cooldown: 5,
    duration: 3.2,
    accent: '#f59e0b',
    bgActive: 'rgba(245, 158, 11, 0.25)',
    border: '#fbbf24',
    desc: 'Acelera anillos +110% y potencia críticos',
  },
  storm: {
    id: 'storm',
    name: 'Tormenta',
    short: 'HOJAS',
    keyHint: '3',
    cooldown: 9,
    duration: 2.8,
    accent: '#f43f5e',
    bgActive: 'rgba(244, 63, 94, 0.25)',
    border: '#fb7185',
    desc: 'Desata ráfagas radiales de cuchillas fantasma',
  },
  vault: {
    id: 'vault',
    name: 'Bóveda',
    short: 'ESCUDO',
    keyHint: '4',
    cooldown: 10,
    duration: 4.0,
    accent: '#34d399',
    bgActive: 'rgba(16, 185, 129, 0.25)',
    border: '#34d399',
    desc: 'Escudo cristalino que absorbe golpes y empuja',
  },
};

export interface SynergyDefinition {
  id: SynergyId;
  name: string;
  desc: string;
  color: string;
}

export const SYNERGY_DEFS: Record<SynergyId, SynergyDefinition> = {
  tornado: {
    id: 'tornado',
    name: 'Tornado de Cuchillas',
    desc: 'Vórtice atrayente que tritura a toda la arena',
    color: '#fb7185',
  },
  nova: {
    id: 'nova',
    name: 'Nova Cinética',
    desc: 'Detonación radial masiva con críticos asegurados',
    color: '#fbbf24',
  },
  fracture: {
    id: 'fracture',
    name: 'Fractura Cero',
    desc: 'Congela y fractura armaduras con daño porcentual',
    color: '#67e8f9',
  },
};

export function resolveSynergy(a: SkillId, b: SkillId): SynergyId | null {
  if (a === b) return null;
  const pair = [a, b].sort().join('+');
  if (pair === 'overdrive+storm' || pair === 'pulse+storm') return 'tornado';
  if (pair === 'overdrive+pulse' || pair === 'overdrive+vault') return 'nova';
  if (pair === 'pulse+vault' || pair === 'storm+vault') return 'fracture';
  return null;
}

export interface ModifierDefinition {
  id: ModifierId;
  name: string;
  short: string;
  color: string;
  desc: string;
}

export const MODIFIER_DEFS: Record<ModifierId, ModifierDefinition> = {
  none: { id: 'none', name: 'Estándar', short: 'STD', color: '#38bdf8', desc: 'Condiciones normales de arena' },
  coin_rain: { id: 'coin_rain', name: 'Lluvia de Monedas', short: 'ORO+', color: '#facc15', desc: 'Caen monedas extra constantemente' },
  tactical_fog: { id: 'tactical_fog', name: 'Niebla Táctica', short: 'NIEBLA', color: '#94a3b8', desc: 'Visibilidad reducida fuera del radar' },
  frenzy: { id: 'frenzy', name: 'Frenesí', short: 'FRENESÍ', color: '#fb7185', desc: '+30% velocidad general y +45% botín' },
  magnetic_field: { id: 'magnetic_field', name: 'Campo Magnético', short: 'IMÁN', color: '#a78bfa', desc: 'Atrae monedas y desvía enemigos' },
  reverse_gravity: { id: 'reverse_gravity', name: 'Gravedad Invertida', short: 'GRAV-', color: '#34d399', desc: 'Trayectorias espirales invertidas' },
};

export const MODIFIER_ROTATION: ModifierId[] = [
  'none',
  'coin_rain',
  'frenzy',
  'magnetic_field',
  'tactical_fog',
  'reverse_gravity',
];

export interface PermNodeDef {
  id: PermNodeId;
  name: string;
  desc: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  currency: 'coins' | 'crystals';
  format: (lvl: number) => string;
}

export const PERM_NODES: PermNodeDef[] = [
  {
    id: 'core_power',
    name: 'Poder de Habilidades',
    desc: 'Daño extra de Pulso, Tormenta y Bóveda',
    maxLevel: 15,
    baseCost: 55,
    costStep: 38,
    currency: 'coins',
    format: (l) => `+${l * 15}%`,
  },
  {
    id: 'blade_speed',
    name: 'Alcance Orbital',
    desc: 'Expande el radio de corte de los 3 anillos',
    maxLevel: 10,
    baseCost: 70,
    costStep: 52,
    currency: 'coins',
    format: (l) => `+${l * 4}%`,
  },
  {
    id: 'crit_matrix',
    name: 'Daño Crítico',
    desc: 'Aumenta el multiplicador al acertar críticos',
    maxLevel: 12,
    baseCost: 85,
    costStep: 58,
    currency: 'coins',
    format: (l) => `${(1.75 + l * 0.16).toFixed(2)}×`,
  },
  {
    id: 'hull_vitality',
    name: 'Corazón Extra',
    desc: 'Vida máxima permanente adicional',
    maxLevel: 3,
    baseCost: 480,
    costStep: 420,
    currency: 'coins',
    format: (l) => `+${l} ♥`,
  },
  {
    id: 'heart_regen',
    name: 'Regeneración Vital',
    desc: 'Reduce el tiempo para regenerar +1 ♥ (base 35s)',
    maxLevel: 6,
    baseCost: 135,
    costStep: 110,
    currency: 'coins',
    format: (l) => `${Math.max(12, 35 - l * 3.5).toFixed(l % 2 === 1 ? 1 : 0)}s`,
  },
  {
    id: 'coin_magnet',
    name: 'Imán de Monedas',
    desc: 'Amplía el radio automático de recogida',
    maxLevel: 10,
    baseCost: 65,
    costStep: 45,
    currency: 'coins',
    format: (l) => `+${l * 26}px`,
  },
  {
    id: 'cooldown_sync',
    name: 'Recarga Táctica',
    desc: 'Reduce el enfriamiento efectivo de habilidades',
    maxLevel: 10,
    baseCost: 4,
    costStep: 3,
    currency: 'crystals',
    format: (l) => `-${l * 3}%`,
  },
  {
    id: 'synergy_amp',
    name: 'Poder de Sinergia',
    desc: 'Potencia el daño de combos encadenados (< 3s)',
    maxLevel: 10,
    baseCost: 5,
    costStep: 4,
    currency: 'crystals',
    format: (l) => `+${l * 20}%`,
  },
  {
    id: 'elemental_mastery',
    name: 'Maestría Elemental',
    desc: 'Intensifica hielo, quemadura, rayos y sierra',
    maxLevel: 12,
    baseCost: 4,
    costStep: 4,
    currency: 'crystals',
    format: (l) => `+${l * 15}%`,
  },
];

export const RING_BASE_RADIUS = [68, 102, 136];
export const RING_UNLOCK_COST = [0, Math.round(120 * LEVEL_COST_MULT), Math.round(420 * LEVEL_COST_MULT)];
export const RING_EXTRA_BLADE_COST = [
  Math.round(55 * LEVEL_COST_MULT),
  Math.round(110 * LEVEL_COST_MULT),
  Math.round(210 * LEVEL_COST_MULT),
  Math.round(360 * LEVEL_COST_MULT),
];

export function getCoreUpgradeCost(level: number): number {
  return Math.round(40 * LEVEL_COST_MULT * Math.pow(1.28, level - 1));
}

export function getBladeUpgradeCost(type: BladeType, level: number): number {
  const def = BLADE_DEFS[type];
  return Math.round(def.baseUpgradeCost * LEVEL_COST_MULT * Math.pow(def.costMult, level - 1));
}

export function getPermNodeCost(node: PermNodeDef, currentLevel: number): number {
  return Math.round((node.baseCost + currentLevel * node.costStep) * LEVEL_COST_MULT);
}

export function getRunUpgradeCost(kind: keyof SaveData['settings'] | string, level: number): number {
  const baseMap: Record<string, number> = {
    damage: 25,
    speed: 30,
    blades: 65,
    crit: 35,
    regen: 75,
    greed: 40,
  };
  const base = baseMap[kind] ?? 35;
  return Math.round(base * LEVEL_COST_MULT * Math.pow(1.4, level));
}

export const MODE_LABELS: Record<GameMode, { name: string; desc: string }> = {
  campaign: { name: 'Campaña', desc: '15 fases con jefes cada 3 fases' },
  infinite: { name: 'Infinito', desc: 'Supervivencia continua sin fases ni límite' },
  bossrush: { name: 'Boss Rush', desc: 'Jefes continuos · -55% monedas, +cristales' },
};

export const BOSS_NAMES = [
  'Gólem Criogénico',
  'Titán de Escoria',
  'Arconte Voltaico',
  'Leviatán Orbital',
  'Soberano Prisma',
];

export const DEFAULT_RINGS: [RingConfig, RingConfig, RingConfig] = [
  { enabled: true, direction: 'cw', bladeType: 'steel', count: 3, radiusScale: 1 },
  { enabled: false, direction: 'ccw', bladeType: 'ice', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'cw', bladeType: 'saw', count: 2, radiusScale: 1 },
];

export function createDefaultSave(): SaveData {
  const cloneRings = (rings: [RingConfig, RingConfig, RingConfig]): [RingConfig, RingConfig, RingConfig] => [
    { ...rings[0] },
    { ...rings[1] },
    { ...rings[2] },
  ];
  return {
    version: SAVE_VERSION,
    coins: 90,
    crystals: 4,
    coreLevel: 1,
    bladeLevels: {
      steel: 1,
      ice: 1,
      fire: 1,
      electric: 1,
      saw: 1,
      orbit: 1,
    },
    rings: cloneRings(DEFAULT_RINGS),
    rotationMode: 'counter',
    selectedSkin: 'glacier',
    unlockedSkins: ['glacier'],
    tree: {
      core_power: 0,
      blade_speed: 0,
      crit_matrix: 0,
      coin_magnet: 0,
      cooldown_sync: 0,
      hull_vitality: 0,
      heart_regen: 0,
      synergy_amp: 0,
      elemental_mastery: 0,
    },
    presets: [
      {
        id: 0,
        name: 'Glaciar',
        coreSkin: 'glacier',
        rotationMode: 'counter',
        rings: [
          { enabled: true, direction: 'cw', bladeType: 'steel', count: 3, radiusScale: 1 },
          { enabled: true, direction: 'ccw', bladeType: 'ice', count: 2, radiusScale: 1 },
          { enabled: false, direction: 'cw', bladeType: 'orbit', count: 2, radiusScale: 1 },
        ],
      },
      {
        id: 1,
        name: 'Cazajefes',
        coreSkin: 'solar',
        rotationMode: 'cw',
        rings: [
          { enabled: true, direction: 'cw', bladeType: 'saw', count: 3, radiusScale: 1 },
          { enabled: true, direction: 'cw', bladeType: 'fire', count: 3, radiusScale: 1 },
          { enabled: false, direction: 'ccw', bladeType: 'electric', count: 2, radiusScale: 1 },
        ],
      },
      {
        id: 2,
        name: 'Tormenta',
        coreSkin: 'volt',
        rotationMode: 'counter',
        rings: [
          { enabled: true, direction: 'cw', bladeType: 'electric', count: 3, radiusScale: 1 },
          { enabled: true, direction: 'ccw', bladeType: 'orbit', count: 2, radiusScale: 1 },
          { enabled: true, direction: 'cw', bladeType: 'ice', count: 2, radiusScale: 1 },
        ],
      },
    ],
    bestStage: { campaign: 1, infinite: 1, bossrush: 1 },
    lastStage: { campaign: 1, infinite: 1, bossrush: 1 },
    bestScore: { campaign: 0, infinite: 0, bossrush: 0 },
    bestStreak: 0,
    totalKills: 0,
    totalBosses: 0,
    totalUpgradesPurchased: 0,
    settings: {
      muted: false,
      vibration: true,
      trails: true,
      speed: 1,
    },
  };
}
