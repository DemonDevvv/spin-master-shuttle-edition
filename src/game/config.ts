import {
  AchievementId,
  BladeType,
  ChaosEventId,
  CoreSkinId,
  DailyMissionState,
  DifficultyId,
  EnemyType,
  EnhanceId,
  GameMode,
  HazardType,
  ModifierId,
  PermNodeId,
  RelicId,
  RingConfig,
  RingSynergyId,
  SaveData,
  SkillId,
  SynergyId,
  WorldId,
} from './types';

export const SAVE_KEY = 'spin_master_shuttle_v2';
export const SAVE_VERSION = 2;
export const LEGACY_SAVE_KEY = 'spin_master_shuttle_v1';

// Logical virtual coordinate space (9:16 portrait arena)
export const ARENA_W = 540;
export const ARENA_H = 960;
export const CORE_X = 270;
export const CORE_Y = 480;
export const CORE_RADIUS = 38;
export const MAX_CAMPAIGN_STAGES = 25;
export const MAX_EQUIPPED_RELICS = 3;
export const UPGRADES_PER_HEART = 14;
export const BASE_HEART_REGEN_SEC = 35;
export const LEVEL_COST_MULT = 1.15;
export const BOSS_RUSH_COIN_MULT = 0.45;
export const DASH_COOLDOWN_SEC = 2.5;
export const SHUTTLE_BURST_DURATION = 4.5;
export const STAGE_DIFFICULTY_STEP = 0.03; // +3% dificultad por cada stage
export const ALCHEMY_GOLD_TO_ESSENCE_COST = 400;
export const ALCHEMY_ESSENCE_GAIN = 5;
export const STARTER_BLADES: BladeType[] = ['steel', 'ice'];

export function getAlchemyCost(hasAlchemistOrb: boolean): number {
  return hasAlchemistOrb ? Math.round(ALCHEMY_GOLD_TO_ESSENCE_COST * 0.75) : ALCHEMY_GOLD_TO_ESSENCE_COST;
}

export interface PowerUpMeta {
  id: 'fury' | 'haste' | 'midas' | 'crit_core' | 'aegis' | 'chrono' | 'clone' | 'vamp';
  label: string;
  color: string;
  duration: number;
}

export const POWERUP_HUD_ORDER: PowerUpMeta['id'][] = [
  'fury',
  'haste',
  'midas',
  'crit_core',
  'aegis',
  'chrono',
  'clone',
  'vamp',
];

export const POWERUP_HUD_DEFS: Record<PowerUpMeta['id'], PowerUpMeta> = {
  fury: { id: 'fury', label: 'FURIA ×2', color: '#fb7185', duration: 7 },
  haste: { id: 'haste', label: 'TURBINA', color: '#22d3ee', duration: 7 },
  midas: { id: 'midas', label: 'MIDAS ×2', color: '#fbbf24', duration: 8 },
  crit_core: { id: 'crit_core', label: 'CRÍT+', color: '#e879f9', duration: 6 },
  aegis: { id: 'aegis', label: 'ÉGIDA', color: '#34d399', duration: 3.5 },
  chrono: { id: 'chrono', label: 'CRONO', color: '#c084fc', duration: 4.5 },
  clone: { id: 'clone', label: 'CLON', color: '#38bdf8', duration: 7 },
  vamp: { id: 'vamp', label: 'VAMPIRO', color: '#f43f5e', duration: 8 },
};

export interface ChaosEventDef {
  id: Exclude<ChaosEventId, 'none'>;
  name: string;
  short: string;
  desc: string;
  color: string;
  duration: number;
}

export const CHAOS_EVENT_ORDER: Exclude<ChaosEventId, 'none'>[] = [
  'meteor_shower',
  'golden_tide',
  'time_warp',
  'total_frenzy',
  'shadow_horde',
  'chaos_overdrive',
];

export const CHAOS_EVENT_DEFS: Record<Exclude<ChaosEventId, 'none'>, ChaosEventDef> = {
  meteor_shower: {
    id: 'meteor_shower',
    name: 'Lluvia de Meteoros',
    short: 'METEOROS',
    desc: 'Impactos cósmicos que arrasan enemigos en área',
    color: '#fb923c',
    duration: 10,
  },
  golden_tide: {
    id: 'golden_tide',
    name: 'Marea Dorada',
    short: 'MAREA ×2.5',
    desc: 'Oro ×2.5 y aparición de Mímico Dorado',
    color: '#facc15',
    duration: 11,
  },
  time_warp: {
    id: 'time_warp',
    name: 'Inversión Temporal',
    short: 'TIEMPO',
    desc: 'Enemigos al 55% de velocidad y enfriamientos -40%',
    color: '#c084fc',
    duration: 9,
  },
  total_frenzy: {
    id: 'total_frenzy',
    name: 'Frenesí Total',
    short: 'FRENESÍ',
    desc: 'Anillos +65% velocidad y críticos +20%',
    color: '#fb7185',
    duration: 10,
  },
  shadow_horde: {
    id: 'shadow_horde',
    name: 'Horda de Sombras',
    short: 'SOMBRAS',
    desc: 'Oleada élite con doble probabilidad de Esencia',
    color: '#a78bfa',
    duration: 10,
  },
  chaos_overdrive: {
    id: 'chaos_overdrive',
    name: 'Sobrecarga Caótica',
    short: 'CAOS ×2',
    desc: 'Daño ×1.8, descargas aleatorias y recarga Shuttle',
    color: '#f472b6',
    duration: 9,
  },
};

export interface EnhanceDef {
  id: EnhanceId;
  name: string;
  desc: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  color: string;
  format: (lvl: number) => string;
}

export const ENHANCE_ORDER: EnhanceId[] = [
  'chaos_edge',
  'astral_echo',
  'shuttle_battery',
  'aether_aegis',
  'dark_fortune',
  'living_overdrive',
  'blade_resonance',
  'essence_siphon',
  'synergy_forge',
];

export const ENHANCE_DEFS: Record<EnhanceId, EnhanceDef> = {
  chaos_edge: {
    id: 'chaos_edge',
    name: 'Filo del Caos',
    desc: 'Aumenta el daño total de todas tus cuchillas',
    maxLevel: 15,
    baseCost: 4,
    costStep: 3,
    color: '#fb7185',
    format: (l) => `+${l * 12}%`,
  },
  astral_echo: {
    id: 'astral_echo',
    name: 'Eco Astral',
    desc: 'Probabilidad de repetir un corte con daño fantasma',
    maxLevel: 10,
    baseCost: 5,
    costStep: 4,
    color: '#38bdf8',
    format: (l) => `${l * 6}%`,
  },
  shuttle_battery: {
    id: 'shuttle_battery',
    name: 'Batería Shuttle',
    desc: 'Acelera la carga de Sobrecarga y Medidor Caos',
    maxLevel: 10,
    baseCost: 4,
    costStep: 4,
    color: '#facc15',
    format: (l) => `+${l * 12}%`,
  },
  aether_aegis: {
    id: 'aether_aegis',
    name: 'Égida Etérea',
    desc: 'Comienzas cada partida con escudo cristalino extra',
    maxLevel: 8,
    baseCost: 6,
    costStep: 5,
    color: '#34d399',
    format: (l) => `+${l} ESC`,
  },
  dark_fortune: {
    id: 'dark_fortune',
    name: 'Fortuna Oscura',
    desc: 'Más oro, cristales y probabilidad de Esencia Caos',
    maxLevel: 12,
    baseCost: 5,
    costStep: 3,
    color: '#e879f9',
    format: (l) => `+${l * 10}%`,
  },
  living_overdrive: {
    id: 'living_overdrive',
    name: 'Furia Viviente',
    desc: 'Aumenta la velocidad base de giro y duración de Power-Ups',
    maxLevel: 10,
    baseCost: 5,
    costStep: 4,
    color: '#fb923c',
    format: (l) => `+${l * 8}%`,
  },
  blade_resonance: {
    id: 'blade_resonance',
    name: 'Resonancia Orbital',
    desc: 'Amplía el radio y alcance de corte de todos los anillos',
    maxLevel: 10,
    baseCost: 5,
    costStep: 4,
    color: '#2dd4bf',
    format: (l) => `+${l * 4}%`,
  },
  essence_siphon: {
    id: 'essence_siphon',
    name: 'Sifón de Esencia',
    desc: 'Más Esencia en jefes/élites y mayor aparición de Orbe Caos',
    maxLevel: 8,
    baseCost: 6,
    costStep: 4,
    color: '#a855f7',
    format: (l) => `+${l * 12}%`,
  },
  synergy_forge: {
    id: 'synergy_forge',
    name: 'Forja de Sinergias',
    desc: 'Potencia el daño de sinergias de anillos y combos de habilidad',
    maxLevel: 10,
    baseCost: 5,
    costStep: 4,
    color: '#22d3ee',
    format: (l) => `+${l * 15}%`,
  },
};

export function getEnhanceCost(id: EnhanceId, level: number): number {
  const def = ENHANCE_DEFS[id];
  return def.baseCost + level * def.costStep;
}

export function getAscensionMultiplier(ascensions: number): number {
  return 1 + Math.max(0, ascensions) * 0.15;
}

export function canAscend(save: Pick<SaveData, 'bestStage' | 'coreLevel'>): boolean {
  return save.bestStage.campaign >= 10 || save.bestStage.chaos >= 6 || save.coreLevel >= 5;
}

export function getAscensionEssenceReward(
  save: Pick<SaveData, 'bestStage' | 'coreLevel' | 'totalBosses' | 'ascensions'>
): number {
  return Math.max(
    10,
    Math.floor(8 + save.bestStage.campaign * 1.4 + save.bestStage.chaos * 1.6 + save.coreLevel * 1.5 + save.totalBosses * 0.5)
  );
}

export interface WorldDefinition {
  id: WorldId;
  name: string;
  short: string;
  desc: string;
  bgInner: string;
  bgMid: string;
  bgOuter: string;
  gridColor: string;
  accent: string;
  starColor: string;
  defaultHazard: HazardType;
  hpMult: number;
  rewardMult: number;
}

export const WORLD_ORDER: WorldId[] = ['cryo', 'magma', 'volt', 'eclipse', 'aether', 'abyss'];

export const WORLD_DEFS: Record<WorldId, WorldDefinition> = {
  cryo: {
    id: 'cryo',
    name: 'Bahía Criogénica',
    short: 'CRIO',
    desc: 'Hielo táctico equilibrado · Portales gélidos',
    bgInner: '#0f2957',
    bgMid: '#081734',
    bgOuter: '#040a18',
    gridColor: 'rgba(56, 189, 248, 0.08)',
    accent: '#38bdf8',
    starColor: 'rgba(125, 211, 252,',
    defaultHazard: 'ice_portal',
    hpMult: 1,
    rewardMult: 1,
  },
  magma: {
    id: 'magma',
    name: 'Forja Volcánica',
    short: 'MAGMA',
    desc: 'Enemigos +18% vida · +25% oro · Grietas de fuego',
    bgInner: '#4c1610',
    bgMid: '#240b09',
    bgOuter: '#0e0404',
    gridColor: 'rgba(251, 146, 60, 0.085)',
    accent: '#fb923c',
    starColor: 'rgba(253, 186, 116,',
    defaultHazard: 'fire_rift',
    hpMult: 1.18,
    rewardMult: 1.25,
  },
  volt: {
    id: 'volt',
    name: 'Nexo Voltaico',
    short: 'VOLT',
    desc: 'Enemigos +28% vida · +35% oro · Bobinas Tesla',
    bgInner: '#1c2b59',
    bgMid: '#0d1533',
    bgOuter: '#050817',
    gridColor: 'rgba(250, 204, 21, 0.08)',
    accent: '#facc15',
    starColor: 'rgba(254, 240, 138,',
    defaultHazard: 'tesla_coil',
    hpMult: 1.28,
    rewardMult: 1.35,
  },
  eclipse: {
    id: 'eclipse',
    name: 'Eclipse Astral',
    short: 'ECLIPSE',
    desc: 'Enemigos +42% vida · +55% oro · Más cristales',
    bgInner: '#2e154c',
    bgMid: '#160926',
    bgOuter: '#07030f',
    gridColor: 'rgba(192, 132, 252, 0.09)',
    accent: '#c084fc',
    starColor: 'rgba(216, 180, 254,',
    defaultHazard: 'tesla_coil',
    hpMult: 1.42,
    rewardMult: 1.55,
  },
  aether: {
    id: 'aether',
    name: 'Santuario Etéreo',
    short: 'ETÉREO',
    desc: 'Enemigos +38% vida · +45% oro · Más Esencia',
    bgInner: '#103f4d',
    bgMid: '#07202b',
    bgOuter: '#020b10',
    gridColor: 'rgba(45, 212, 191, 0.09)',
    accent: '#2dd4bf',
    starColor: 'rgba(153, 246, 228,',
    defaultHazard: 'ice_portal',
    hpMult: 1.38,
    rewardMult: 1.45,
  },
  abyss: {
    id: 'abyss',
    name: 'Fosa del Abismo',
    short: 'ABISMO',
    desc: 'Enemigos +50% vida · +65% oro · Alta tasa Élites',
    bgInner: '#470f23',
    bgMid: '#1e0610',
    bgOuter: '#080105',
    gridColor: 'rgba(244, 63, 94, 0.1)',
    accent: '#f43f5e',
    starColor: 'rgba(253, 164, 175,',
    defaultHazard: 'fire_rift',
    hpMult: 1.5,
    rewardMult: 1.65,
  },
};

export interface DifficultyDef {
  id: DifficultyId;
  name: string;
  desc: string;
  hpMult: number;
  speedMult: number;
  rewardMult: number;
  color: string;
}

export const DIFFICULTY_ORDER: DifficultyId[] = ['relax', 'normal', 'shuttle', 'chaos'];

export const DIFFICULTY_DEFS: Record<DifficultyId, DifficultyDef> = {
  relax: {
    id: 'relax',
    name: 'Relax',
    desc: 'Enemigos -20% vida y velocidad',
    hpMult: 0.8,
    speedMult: 0.82,
    rewardMult: 1.0,
    color: '#34d399',
  },
  normal: {
    id: 'normal',
    name: 'Normal',
    desc: 'Balance clásico Shuttle · +25% oro',
    hpMult: 1.0,
    speedMult: 1.0,
    rewardMult: 1.25,
    color: '#38bdf8',
  },
  shuttle: {
    id: 'shuttle',
    name: 'Pesadilla',
    desc: 'Alta intensidad · +65% oro y más cristales',
    hpMult: 1.35,
    speedMult: 1.16,
    rewardMult: 1.65,
    color: '#fb7185',
  },
  chaos: {
    id: 'chaos',
    name: 'Caos',
    desc: 'Brutal · +120% oro, élites y Esencia extra',
    hpMult: 1.6,
    speedMult: 1.28,
    rewardMult: 2.2,
    color: '#e879f9',
  },
};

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

export const BLADE_ORDER: BladeType[] = [
  'steel',
  'ice',
  'fire',
  'electric',
  'saw',
  'orbit',
  'vortex',
  'crystal',
  'plasma',
  'void',
  'solar',
  'chaos',
];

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
    desc: 'Ralentiza 42% y congela en crítico',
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
    desc: 'Quemadura continua que funde armaduras',
    color: '#fb923c',
    glow: '#f97316',
    edge: '#ffedd5',
    baseDmg: 17,
    reach: 23,
    hitCd: 0.24,
    unlockCost: 120,
    baseUpgradeCost: 60,
    costMult: 1.35,
  },
  electric: {
    id: 'electric',
    name: 'Eléctrica',
    short: 'ELE',
    desc: 'Descarga con rebotes en cadena',
    color: '#facc15',
    glow: '#eab308',
    edge: '#fef9c3',
    baseDmg: 15,
    reach: 22,
    hitCd: 0.27,
    unlockCost: 180,
    baseUpgradeCost: 70,
    costMult: 1.36,
  },
  saw: {
    id: 'saw',
    name: 'Sierra',
    short: 'SIE',
    desc: 'Multigolpe veloz ideal contra jefes y escudos',
    color: '#f43f5e',
    glow: '#fb7185',
    edge: '#ffe4e6',
    baseDmg: 13,
    reach: 25,
    hitCd: 0.13,
    unlockCost: 240,
    baseUpgradeCost: 85,
    costMult: 1.38,
  },
  orbit: {
    id: 'orbit',
    name: 'Órbita',
    short: 'ORB',
    desc: 'Lanza larga que barre zonas exteriores',
    color: '#a78bfa',
    glow: '#8b5cf6',
    edge: '#ede9fe',
    baseDmg: 22,
    reach: 38,
    hitCd: 0.28,
    unlockCost: 300,
    baseUpgradeCost: 90,
    costMult: 1.38,
  },
  vortex: {
    id: 'vortex',
    name: 'Vórtice',
    short: 'VOR',
    desc: 'Atrae enemigos cercanos y golpea en área',
    color: '#2dd4bf',
    glow: '#14b8a6',
    edge: '#ccfbf1',
    baseDmg: 16,
    reach: 29,
    hitCd: 0.26,
    unlockCost: 380,
    baseUpgradeCost: 95,
    costMult: 1.37,
  },
  crystal: {
    id: 'crystal',
    name: 'Cristal',
    short: 'CRI',
    desc: 'Perfora armaduras y dispara esquirlas',
    color: '#e879f9',
    glow: '#c026d3',
    edge: '#fae8ff',
    baseDmg: 21,
    reach: 25,
    hitCd: 0.26,
    unlockCost: 480,
    baseUpgradeCost: 100,
    costMult: 1.39,
  },
  plasma: {
    id: 'plasma',
    name: 'Plasma',
    short: 'PLA',
    desc: 'Atraviesa escudos e inflige daño energético',
    color: '#4ade80',
    glow: '#22c55e',
    edge: '#dcfce7',
    baseDmg: 24,
    reach: 27,
    hitCd: 0.29,
    unlockCost: 600,
    baseUpgradeCost: 110,
    costMult: 1.4,
  },
  void: {
    id: 'void',
    name: 'Vacío',
    short: 'VAC',
    desc: 'Atrae y ejecuta enemigos con menos de 14% vida',
    color: '#a78bfa',
    glow: '#7c3aed',
    edge: '#ede9fe',
    baseDmg: 25,
    reach: 28,
    hitCd: 0.27,
    unlockCost: 780,
    baseUpgradeCost: 120,
    costMult: 1.41,
  },
  solar: {
    id: 'solar',
    name: 'Solar',
    short: 'SOL',
    desc: 'Estallido radiante que quema e ignora escudo parcial',
    color: '#fbbf24',
    glow: '#f59e0b',
    edge: '#fef9c3',
    baseDmg: 26,
    reach: 29,
    hitCd: 0.28,
    unlockCost: 920,
    baseUpgradeCost: 125,
    costMult: 1.41,
  },
  chaos: {
    id: 'chaos',
    name: 'Caos',
    short: 'CAO',
    desc: 'Efecto elemental aleatorio en cada impacto',
    color: '#f472b6',
    glow: '#db2777',
    edge: '#fdf2f8',
    baseDmg: 28,
    reach: 28,
    hitCd: 0.24,
    unlockCost: 1200,
    baseUpgradeCost: 135,
    costMult: 1.42,
  },
};

export interface RingSynergyDef {
  id: RingSynergyId;
  name: string;
  desc: string;
  pairLabel: string;
  color: string;
}

export const RING_SYNERGY_ORDER: RingSynergyId[] = [
  'thermal_shock',
  'superconductor',
  'frost_saw',
  'solar_storm',
  'thunder_vortex',
  'quantum_rift',
  'solar_eclipse',
  'chaos_convergence',
];

export const RING_SYNERGY_PAIRS: Record<RingSynergyId, [BladeType, BladeType]> = {
  thermal_shock: ['ice', 'fire'],
  superconductor: ['ice', 'electric'],
  frost_saw: ['ice', 'saw'],
  solar_storm: ['fire', 'vortex'],
  thunder_vortex: ['electric', 'vortex'],
  quantum_rift: ['crystal', 'plasma'],
  solar_eclipse: ['solar', 'void'],
  chaos_convergence: ['chaos', 'crystal'],
};

export const RING_SYNERGY_DEFS: Record<RingSynergyId, RingSynergyDef> = {
  thermal_shock: {
    id: 'thermal_shock',
    name: 'Choque Térmico',
    pairLabel: 'Hielo + Fuego',
    desc: 'Golpear enemigos congelados o quemados genera explosión de vapor x1.6',
    color: '#38bdf8',
  },
  superconductor: {
    id: 'superconductor',
    name: 'Superconductor',
    pairLabel: 'Hielo + Eléctrica',
    desc: 'Los rayos en cadena congelan y dañan +25% extra',
    color: '#facc15',
  },
  frost_saw: {
    id: 'frost_saw',
    name: 'Ventisca Aserrada',
    pairLabel: 'Hielo + Sierra',
    desc: 'Sierra inflige +35% daño a ralentizados/congelados y lanza esquirlas',
    color: '#67e8f9',
  },
  solar_storm: {
    id: 'solar_storm',
    name: 'Tormenta Solar',
    pairLabel: 'Fuego + Vórtice',
    desc: 'Vórtice propaga quemaduras a enemigos cercanos',
    color: '#fb923c',
  },
  thunder_vortex: {
    id: 'thunder_vortex',
    name: 'Ciclón Voltaico',
    pairLabel: 'Eléctrica + Vórtice',
    desc: 'Vórtice descarga rayos en cadena sobre enemigos atraídos',
    color: '#2dd4bf',
  },
  quantum_rift: {
    id: 'quantum_rift',
    name: 'Fisura Cuántica',
    pairLabel: 'Cristal + Plasma',
    desc: '+15% probabilidad de crítico verdadero ignorando armadura',
    color: '#e879f9',
  },
  solar_eclipse: {
    id: 'solar_eclipse',
    name: 'Eclipse Solar',
    pairLabel: 'Solar + Vacío',
    desc: 'Micro-explosiones gravitatorias de fuego en cada golpe',
    color: '#fbbf24',
  },
  chaos_convergence: {
    id: 'chaos_convergence',
    name: 'Convergencia Caótica',
    pairLabel: 'Caos + Cristal',
    desc: 'Cada 5 golpes dispara un rayo prismático y +8% Caos',
    color: '#f472b6',
  },
};

export function detectRingSynergies(rings: [RingConfig, RingConfig, RingConfig]): RingSynergyId[] {
  const active = new Set<BladeType>();
  for (const r of rings) {
    if (r.enabled) active.add(r.bladeType);
  }
  const out: RingSynergyId[] = [];
  for (const id of RING_SYNERGY_ORDER) {
    const [a, b] = RING_SYNERGY_PAIRS[id];
    if (active.has(a) && active.has(b)) out.push(id);
  }
  return out;
}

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
  obsidian: {
    id: 'obsidian',
    name: 'Obsidiana Carmesí',
    desc: 'Forja oscura con filo rojo',
    cost: 900,
    currency: 'coins',
    primary: '#f43f5e',
    secondary: '#ffe4e6',
    accent: '#e11d48',
    trail: 'rgba(244, 63, 94, 0.5)',
  },
  aurora: {
    id: 'aurora',
    name: 'Aurora Boreal',
    desc: 'Destello polar esmeralda-cian',
    cost: 42,
    currency: 'crystals',
    primary: '#2dd4bf',
    secondary: '#f0fdfa',
    accent: '#818cf8',
    trail: 'rgba(45, 212, 191, 0.5)',
  },
  chaos: {
    id: 'chaos',
    name: 'Singularidad Caos',
    desc: 'Núcleo magenta-ámbar inestable de V3',
    cost: 50,
    currency: 'crystals',
    primary: '#f472b6',
    secondary: '#fef08a',
    accent: '#a855f7',
    trail: 'rgba(244, 114, 182, 0.55)',
  },
  aether: {
    id: 'aether',
    name: 'Corona Etérea',
    desc: 'Luz cian-índigo de Ascensión',
    cost: 1200,
    currency: 'coins',
    primary: '#67e8f9',
    secondary: '#ffffff',
    accent: '#6366f1',
    trail: 'rgba(103, 232, 249, 0.52)',
  },
};

export interface RelicDefinition {
  id: RelicId;
  name: string;
  desc: string;
  cost: number;
  currency: 'coins' | 'crystals';
  color: string;
}

export const RELIC_ORDER: RelicId[] = [
  'cryo_fang',
  'solar_dynamo',
  'prism_lens',
  'phoenix_seal',
  'gold_magnet',
  'turbo_gear',
  'synergy_charm',
  'void_shard',
  'chaos_crown',
  'vamp_heart',
  'time_anchor',
  'aether_mirror',
  'harmony_core',
  'alchemist_orb',
];

export const RELIC_DEFS: Record<RelicId, RelicDefinition> = {
  cryo_fang: {
    id: 'cryo_fang',
    name: 'Colmillo Crio',
    desc: '+30% daño contra enemigos ralentizados o congelados',
    cost: 320,
    currency: 'coins',
    color: '#67e8f9',
  },
  solar_dynamo: {
    id: 'solar_dynamo',
    name: 'Dínamo Solar',
    desc: 'Carga Sobrecarga Shuttle +35% más rápido',
    cost: 420,
    currency: 'coins',
    color: '#fb923c',
  },
  prism_lens: {
    id: 'prism_lens',
    name: 'Lente Prisma',
    desc: '+8% prob. crítico y +0.25× daño crítico',
    cost: 10,
    currency: 'crystals',
    color: '#e879f9',
  },
  phoenix_seal: {
    id: 'phoenix_seal',
    name: 'Sello del Fénix',
    desc: 'Revive 1 vez por partida con escudo y onda expansiva',
    cost: 18,
    currency: 'crystals',
    color: '#fb7185',
  },
  gold_magnet: {
    id: 'gold_magnet',
    name: 'Imán Dorado',
    desc: '+25% monedas y atracción automática extra',
    cost: 360,
    currency: 'coins',
    color: '#facc15',
  },
  turbo_gear: {
    id: 'turbo_gear',
    name: 'Engranaje Turbo',
    desc: '+22% velocidad de giro de todos los anillos',
    cost: 520,
    currency: 'coins',
    color: '#34d399',
  },
  synergy_charm: {
    id: 'synergy_charm',
    name: 'Amuleto Sinergia',
    desc: '+35% daño en combos de habilidades y ventana 4.2s',
    cost: 14,
    currency: 'crystals',
    color: '#38bdf8',
  },
  void_shard: {
    id: 'void_shard',
    name: 'Fragmento Vacío',
    desc: '-18% enfriamiento de habilidades y Dash táctico',
    cost: 22,
    currency: 'crystals',
    color: '#a78bfa',
  },
  chaos_crown: {
    id: 'chaos_crown',
    name: 'Corona del Caos',
    desc: '+45% carga del Medidor Caos y +25% Esencia',
    cost: 26,
    currency: 'crystals',
    color: '#f472b6',
  },
  vamp_heart: {
    id: 'vamp_heart',
    name: 'Corazón Vampírico',
    desc: 'Cada 45 bajas recupera +1 ♥ (o escudo si estás lleno)',
    cost: 680,
    currency: 'coins',
    color: '#f43f5e',
  },
  time_anchor: {
    id: 'time_anchor',
    name: 'Ancla Temporal',
    desc: '+40% duración de Power-Ups y Eventos Caos',
    cost: 24,
    currency: 'crystals',
    color: '#c084fc',
  },
  aether_mirror: {
    id: 'aether_mirror',
    name: 'Espejo Etéreo',
    desc: '18% prob. de reflejar proyectiles enemigos como daño',
    cost: 760,
    currency: 'coins',
    color: '#2dd4bf',
  },
  harmony_core: {
    id: 'harmony_core',
    name: 'Núcleo Armónico',
    desc: '+25% daño global por cada sinergia de anillos activa',
    cost: 28,
    currency: 'crystals',
    color: '#22d3ee',
  },
  alchemist_orb: {
    id: 'alchemist_orb',
    name: 'Orbe del Alquimista',
    desc: '-25% coste de Alquimia (300g → +5 E) y +2 Esencia en jefes',
    cost: 640,
    currency: 'coins',
    color: '#c084fc',
  },
};

export interface AchievementDef {
  id: AchievementId;
  name: string;
  desc: string;
  rewardCoins: number;
  rewardCrystals: number;
}

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  { id: 'first_blood', name: 'Primer Corte', desc: 'Elimina tu primer enemigo', rewardCoins: 50, rewardCrystals: 1 },
  { id: 'slayer_100', name: 'Cosechador', desc: 'Acumula 100 enemigos derrotados', rewardCoins: 180, rewardCrystals: 2 },
  { id: 'slayer_500', name: 'Leyenda Shuttle', desc: 'Acumula 500 enemigos derrotados', rewardCoins: 450, rewardCrystals: 5 },
  { id: 'boss_hunter', name: 'Cazajefes', desc: 'Derrota a tu primer jefe', rewardCoins: 160, rewardCrystals: 2 },
  { id: 'boss_master', name: 'Azote de Titanes', desc: 'Derrota 10 jefes en total', rewardCoins: 520, rewardCrystals: 6 },
  { id: 'synergy_spark', name: 'Alquimista', desc: 'Activa 3 sinergias de habilidad', rewardCoins: 180, rewardCrystals: 2 },
  { id: 'shuttle_burst', name: 'Sobrecarga Total', desc: 'Usa Sobrecarga Shuttle 3 veces', rewardCoins: 220, rewardCrystals: 3 },
  { id: 'ring_architect', name: 'Arquitecto Orbital', desc: 'Desbloquea los 3 anillos', rewardCoins: 300, rewardCrystals: 4 },
  { id: 'streak_25', name: 'Imparable', desc: 'Consigue una racha de 25 bajas', rewardCoins: 240, rewardCrystals: 3 },
  { id: 'collector_skins', name: 'Coleccionista', desc: 'Desbloquea 3 skins de núcleo', rewardCoins: 250, rewardCrystals: 3 },
  { id: 'relic_seeker', name: 'Buscador de Reliquias', desc: 'Desbloquea 2 reliquias Shuttle', rewardCoins: 260, rewardCrystals: 4 },
  { id: 'shuttle_clear', name: 'Maestro Pesadilla', desc: 'Supera una fase en Pesadilla', rewardCoins: 400, rewardCrystals: 5 },
  { id: 'chaos_tamer', name: 'Domador del Caos', desc: 'Activa 5 Eventos del Caos', rewardCoins: 450, rewardCrystals: 5 },
  { id: 'elite_hunter', name: 'Cazador de Élites', desc: 'Elimina 15 enemigos Élites', rewardCoins: 500, rewardCrystals: 6 },
  { id: 'ascended', name: 'Ascendido', desc: 'Realiza tu primera Ascensión', rewardCoins: 600, rewardCrystals: 8 },
  { id: 'mimic_caught', name: 'Cazatesoros', desc: 'Derrota un Mímico Dorado', rewardCoins: 380, rewardCrystals: 4 },
  { id: 'spin_collector', name: 'Armero Novato', desc: 'Desbloquea 6 spins de anillos', rewardCoins: 320, rewardCrystals: 4 },
  { id: 'spin_master', name: 'Maestro de Spins', desc: 'Desbloquea las 12 cuchillas de anillos', rewardCoins: 900, rewardCrystals: 10 },
  { id: 'synergy_architect', name: 'Doble Armonía', desc: 'Activa 2 sinergias de anillos a la vez', rewardCoins: 420, rewardCrystals: 5 },
  { id: 'alchemy_user', name: 'Transmutador', desc: 'Usa Alquimia Oro→Esencia 3 veces', rewardCoins: 350, rewardCrystals: 4 },
];

export interface BestiaryEntry {
  type: EnemyType;
  name: string;
  role: string;
  tip: string;
  color: string;
}

export const BESTIARY_ENTRIES: BestiaryEntry[] = [
  { type: 'basic', name: 'Bloque Base', role: 'Infantería', tip: 'Ideal para cargar racha y Sobrecarga.', color: '#38bdf8' },
  { type: 'armored', name: 'Acorazado', role: 'Tanque', tip: 'Fuego, Cristal y Plasma atraviesan su blindaje.', color: '#60a5fa' },
  { type: 'sprinter', name: 'Velocista', role: 'Asalto', tip: 'Usa Hielo o Dash para frenar su embestida.', color: '#fb7185' },
  { type: 'explosive', name: 'Detonador', role: 'Volátil', tip: 'Mátalo lejos para dañar a otros enemigos.', color: '#fb923c' },
  { type: 'splitter', name: 'Divisor', role: 'Enjambre', tip: 'Pulso o Vórtice limpian sus crías rápido.', color: '#34d399' },
  { type: 'ghost', name: 'Espectro', role: 'Fase', tip: 'Alterna invisibilidad; usa áreas y rayos.', color: '#c084fc' },
  { type: 'shielder', name: 'Escudado', role: 'Defensor', tip: 'Sierra y Plasma rompen su escudo frontal.', color: '#38bdf8' },
  { type: 'sniper', name: 'Francotirador', role: 'Distancia', tip: 'Esquiva su línea láser roja con Dash.', color: '#facc15' },
  { type: 'healer', name: 'Médico', role: 'Soporte', tip: 'Cura aliados cercanos: elimínalo primero.', color: '#4ade80' },
  { type: 'parasite', name: 'Parásito', role: 'Saboteador', tip: 'Si se adhiere frena tus anillos; usa Pulso.', color: '#e879f9' },
  { type: 'teleporter', name: 'Teleportador', role: 'Salto', tip: 'Se teletransporta hacia el núcleo; usa Crio o Pulso.', color: '#a78bfa' },
  { type: 'necro', name: 'Nigromante', role: 'Invocador', tip: 'Invoca esbirros oscuros; elimínalo pronto.', color: '#c084fc' },
  { type: 'magnetar', name: 'Magnetar', role: 'Gravedad', tip: 'Resiste empujes; usa Plasma, Vacío o Sierra.', color: '#2dd4bf' },
  { type: 'mimic', name: 'Mímico Dorado', role: 'Tesoro', tip: 'Huye rápido: suelta oro, cristal y Power-Up.', color: '#facc15' },
  { type: 'boss', name: 'Jefes Shuttle', role: 'Amenaza', tip: '9 patrones únicos incluyendo Heraldo y Soberano del Caos.', color: '#f43f5e' },
];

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
    desc: 'Onda expansiva que corta y despega parásitos',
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
  total_eclipse: { id: 'total_eclipse', name: 'Eclipse Total', short: 'ECLIPSE', color: '#c084fc', desc: 'Penumbra intensa y doble probabilidad de cristales' },
  overheat: { id: 'overheat', name: 'Sobrecalentamiento', short: 'CALOR', color: '#fb923c', desc: 'Enemigos rápidos que estallan en fuego al morir' },
  blitz: { id: 'blitz', name: 'Invasión Relámpago', short: 'BLITZ', color: '#22d3ee', desc: 'Más velocistas y drops triples de monedas' },
  elite_rain: { id: 'elite_rain', name: 'Lluvia de Élites', short: 'ÉLITES', color: '#fbbf24', desc: 'Triple probabilidad de élites y más Esencia' },
  cosmic_pulse: { id: 'cosmic_pulse', name: 'Pulso Cósmico', short: 'PULSO', color: '#2dd4bf', desc: 'Medidor Caos y Sobrecarga cargan +50%' },
  pure_chaos: { id: 'pure_chaos', name: 'Caos Puro', short: 'CAOS+', color: '#f472b6', desc: 'Todos los efectos intensificados · ×2 recompensa' },
};

export const MODIFIER_ROTATION: ModifierId[] = [
  'none',
  'coin_rain',
  'frenzy',
  'magnetic_field',
  'tactical_fog',
  'reverse_gravity',
  'total_eclipse',
  'overheat',
  'blitz',
  'elite_rain',
  'cosmic_pulse',
  'pure_chaos',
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
    desc: 'Daño extra de Pulso, Tormenta, Bóveda y Shuttle',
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
    desc: 'Intensifica hielo, quemadura, rayos, vórtice y sierra',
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

export function getRunUpgradeCost(kind: string, level: number): number {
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
  campaign: { name: 'Campaña', desc: '25 fases con 9 jefes y 6 mundos Shuttle' },
  infinite: { name: 'Infinito', desc: 'Supervivencia continua sin fases ni límite' },
  bossrush: { name: 'Boss Rush', desc: '9 jefes continuos · -55% oro, +cristales y Esencia' },
  daily: { name: 'Diario', desc: 'Reto offline del día con gran recompensa' },
  chaos: { name: 'Caos', desc: 'Eventos Caos en vivo, élites y +80% recompensas' },
};

export const BOSS_NAMES = [
  'Gólem Criogénico',
  'Titán de Escoria',
  'Arconte Voltaico',
  'Leviatán Orbital',
  'Soberano Prisma',
  'Emperador de Magma',
  'Oráculo del Eclipse',
  'Heraldo del Abismo',
  'Soberano del Caos',
];

export const DEFAULT_RINGS: [RingConfig, RingConfig, RingConfig] = [
  { enabled: true, direction: 'cw', bladeType: 'steel', count: 3, radiusScale: 1 },
  { enabled: false, direction: 'ccw', bladeType: 'ice', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'cw', bladeType: 'saw', count: 2, radiusScale: 1 },
];

export function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDailyMissions(dateKey: string): DailyMissionState[] {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const killTarget = 45 + (seed % 3) * 15;
  const critTarget = 18 + (seed % 3) * 8;
  return [
    {
      id: `kills_${dateKey}`,
      label: `Elimina ${killTarget} enemigos`,
      metric: 'kills',
      target: killTarget,
      progress: 0,
      rewardCoins: 110,
      rewardCrystals: 1,
      claimed: false,
    },
    {
      id: `synergy_${dateKey}`,
      label: seed % 2 === 0 ? 'Activa 2 sinergias de habilidad' : 'Usa 2 veces Sobrecarga Shuttle',
      metric: seed % 2 === 0 ? 'synergies' : 'shuttle',
      target: 2,
      progress: 0,
      rewardCoins: 130,
      rewardCrystals: 2,
      claimed: false,
    },
    {
      id: `crits_${dateKey}`,
      label: `Consigue ${critTarget} golpes críticos`,
      metric: 'crits',
      target: critTarget,
      progress: 0,
      rewardCoins: 95,
      rewardCrystals: 1,
      claimed: false,
    },
  ];
}

export function getDailyStreakReward(day: number): { coins: number; crystals: number } {
  const idx = ((Math.max(1, day) - 1) % 7) + 1;
  return {
    coins: 50 + idx * 35,
    crystals: idx >= 7 ? 5 : idx >= 4 ? 2 : 1,
  };
}

export function createEmptyEnemyKills(): Record<EnemyType, number> {
  return {
    basic: 0,
    armored: 0,
    sprinter: 0,
    explosive: 0,
    splitter: 0,
    ghost: 0,
    shielder: 0,
    sniper: 0,
    healer: 0,
    parasite: 0,
    teleporter: 0,
    necro: 0,
    magnetar: 0,
    mimic: 0,
    boss: 0,
  };
}

export function createDefaultEnhances(): Record<EnhanceId, number> {
  return {
    chaos_edge: 0,
    astral_echo: 0,
    shuttle_battery: 0,
    aether_aegis: 0,
    dark_fortune: 0,
    living_overdrive: 0,
    blade_resonance: 0,
    essence_siphon: 0,
    synergy_forge: 0,
  };
}

export function createDefaultSave(): SaveData {
  const today = getTodayKey();
  const cloneRings = (rings: [RingConfig, RingConfig, RingConfig]): [RingConfig, RingConfig, RingConfig] => [
    { ...rings[0] },
    { ...rings[1] },
    { ...rings[2] },
  ];
  return {
    version: SAVE_VERSION,
    coins: 90,
    crystals: 4,
    chaosEssence: 0,
    ascensions: 0,
    coreLevel: 1,
    unlockedBlades: [...STARTER_BLADES],
    bladeLevels: {
      steel: 1,
      ice: 1,
      fire: 1,
      electric: 1,
      saw: 1,
      orbit: 1,
      vortex: 1,
      crystal: 1,
      plasma: 1,
      void: 1,
      solar: 1,
      chaos: 1,
    },
    enhances: createDefaultEnhances(),
    rings: cloneRings(DEFAULT_RINGS),
    rotationMode: 'counter',
    selectedWorld: 'cryo',
    difficulty: 'normal',
    selectedSkin: 'glacier',
    unlockedSkins: ['glacier'],
    unlockedRelics: [],
    equippedRelics: [],
    unlockedAchievements: [],
    claimedAchievements: [],
    enemyKillsByType: createEmptyEnemyKills(),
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
        name: 'Térmico',
        coreSkin: 'glacier',
        rotationMode: 'counter',
        rings: [
          { enabled: true, direction: 'cw', bladeType: 'ice', count: 3, radiusScale: 1 },
          { enabled: true, direction: 'ccw', bladeType: 'fire', count: 2, radiusScale: 1 },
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
          { enabled: true, direction: 'cw', bladeType: 'plasma', count: 3, radiusScale: 1 },
          { enabled: false, direction: 'ccw', bladeType: 'crystal', count: 2, radiusScale: 1 },
        ],
      },
      {
        id: 2,
        name: 'Shuttle',
        coreSkin: 'volt',
        rotationMode: 'counter',
        rings: [
          { enabled: true, direction: 'cw', bladeType: 'electric', count: 3, radiusScale: 1 },
          { enabled: true, direction: 'ccw', bladeType: 'vortex', count: 2, radiusScale: 1 },
          { enabled: true, direction: 'cw', bladeType: 'ice', count: 2, radiusScale: 1 },
        ],
      },
    ],
    bestStage: { campaign: 1, infinite: 1, bossrush: 1, daily: 1, chaos: 1 },
    lastStage: { campaign: 1, infinite: 1, bossrush: 1, daily: 1, chaos: 1 },
    bestScore: { campaign: 0, infinite: 0, bossrush: 0, daily: 0, chaos: 0 },
    bestStreak: 0,
    totalRuns: 0,
    totalKills: 0,
    totalBosses: 0,
    totalElites: 0,
    totalChaosEvents: 0,
    totalMimics: 0,
    totalDamage: 0,
    totalTimeSec: 0,
    totalSynergies: 0,
    totalShuttleBursts: 0,
    totalUpgradesPurchased: 0,
    totalAlchemyUses: 0,
    daily: {
      dateKey: today,
      completedChallenge: false,
      streakDays: 0,
      lastClaimDate: '',
      missions: createDailyMissions(today),
    },
    settings: {
      muted: false,
      vibration: true,
      trails: true,
      speed: 1,
      graphics: 'standard',
    },
  };
}
