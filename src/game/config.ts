import {
  AchievementId,
  BladeType,
  ChaosEventId,
  ComboRank,
  CoreSkinId,
  DailyMissionState,
  DifficultyId,
  DroneId,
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
  TacticalCardId,
  WorldId,
} from './types';
import { detectInitialLang } from './i18n';

export const SAVE_KEY = 'spin_master_shuttle_v2';
export const SAVE_VERSION = 2;
export const LEGACY_SAVE_KEY = 'spin_master_shuttle_v1';

// Logical virtual coordinate space (9:16 portrait arena)
export const ARENA_W = 540;
export const ARENA_H = 960;
export const CORE_X = 270;
export const CORE_Y = 480;
export const CORE_RADIUS = 38;
export const MAX_CAMPAIGN_STAGES = 70;
export const MAX_RINGS = 16;
export const MAX_EQUIPPED_RELICS = 3;
export const MAX_EQUIPPED_DRONES = 2;
export const UPGRADES_PER_HEART = 14;
export const BASE_HEART_REGEN_SEC = 35;
export const LEVEL_COST_MULT = 1.15;
export const BOSS_RUSH_COIN_MULT = 0.45;
export const CAMPAIGN_ECONOMY_SCALE = 0.44; // -56% en campaña y recompensas altas
export const DASH_COOLDOWN_SEC = 2.5;
export const SHUTTLE_BURST_DURATION = 4.5;
export const STAGE_DIFFICULTY_STEP = 0.11; // +11% dificultad por cada stage
export const ALCHEMY_GOLD_TO_ESSENCE_COST = 400;
export const ALCHEMY_ESSENCE_GAIN = 5;
export const STARTER_BLADES: BladeType[] = ['steel', 'ice'];

export function getAlchemyCost(hasAlchemistOrb: boolean): number {
  return hasAlchemistOrb ? Math.round(ALCHEMY_GOLD_TO_ESSENCE_COST * 0.75) : ALCHEMY_GOLD_TO_ESSENCE_COST;
}

export function getComboRank(streak: number): ComboRank {
  if (streak >= 50) return 'Ω';
  if (streak >= 35) return 'SS';
  if (streak >= 22) return 'S';
  if (streak >= 14) return 'A';
  if (streak >= 7) return 'B';
  return 'C';
}

export function getComboRankBonus(rank: ComboRank): number {
  if (rank === 'Ω') return 1.6;
  if (rank === 'SS') return 1.4;
  if (rank === 'S') return 1.25;
  if (rank === 'A') return 1.15;
  if (rank === 'B') return 1.07;
  return 1.0;
}

export interface DroneDefinition {
  id: DroneId;
  name: string;
  desc: string;
  cost: number;
  currency: 'coins' | 'crystals';
  color: string;
  fireCd: number;
}

export const WHEEL_SPIN_COST = 250;

export interface WheelWedgeDef {
  id: string;
  label: string;
  color: string;
  kind: 'coins' | 'crystals' | 'essence' | 'jackpot';
  coins: number;
  crystals: number;
  essence: number;
}

export const WHEEL_WEDGES: WheelWedgeDef[] = [
  { id: 'w1', label: '75 Oro', color: '#f59e0b', kind: 'coins', coins: 75, crystals: 0, essence: 0 },
  { id: 'w2', label: '1 ♦', color: '#8b5cf6', kind: 'crystals', coins: 0, crystals: 1, essence: 0 },
  { id: 'w3', label: '2 Esencia', color: '#e879f9', kind: 'essence', coins: 0, crystals: 0, essence: 2 },
  { id: 'w4', label: '140 Oro', color: '#eab308', kind: 'coins', coins: 140, crystals: 0, essence: 0 },
  { id: 'w5', label: '4 Esencia', color: '#ec4899', kind: 'essence', coins: 0, crystals: 0, essence: 4 },
  { id: 'w6', label: '240 Oro', color: '#fb923c', kind: 'coins', coins: 240, crystals: 0, essence: 0 },
  { id: 'w7', label: '4 ♦', color: '#38bdf8', kind: 'crystals', coins: 0, crystals: 4, essence: 0 },
  { id: 'w8', label: 'OMEGA!', color: '#f43f5e', kind: 'jackpot', coins: 320, crystals: 5, essence: 5 },
];

export interface TacticalCardDef {
  id: TacticalCardId;
  name: string;
  desc: string;
  color: string;
  tag: string;
}

export const TACTICAL_CARD_ORDER: TacticalCardId[] = [
  'card_omega_dmg',
  'card_turbo_spin',
  'card_extra_blade',
  'card_crit_surge',
  'card_aegis_shield',
  'card_vamp_touch',
  'card_gold_rush',
  'card_crystal_rain',
  'card_drone_overclock',
  'card_cooldown_cut',
  'card_chain_bolt',
  'card_nova_blast',
  'card_v5_frenzy',
  'card_hyper_blade',
  'card_void_burst',
  'card_impossible_guard',
  'card_luck_overload',
  'card_prism_chain',
  'card_everest_shield',
  'card_titan_slam',
  'card_aurora_zap',
  'card_quasar_rush',
  'card_zenith_gold',
  'card_monolith_reach',
  'card_obsidian_exec',
  'card_valkyrie_siphon',
];

export const TACTICAL_CARD_DEFS: Record<TacticalCardId, TacticalCardDef> = {
  card_omega_dmg: { id: 'card_omega_dmg', name: 'Filo Titanio', desc: '+22% daño global este run', color: '#fb7185', tag: 'ATAQUE' },
  card_turbo_spin: { id: 'card_turbo_spin', name: 'Hélice Sónica', desc: '+22% velocidad de giro', color: '#38bdf8', tag: 'VELOC.' },
  card_extra_blade: { id: 'card_extra_blade', name: 'Arsenal Extra', desc: '+1 cuchilla en cada anillo', color: '#facc15', tag: 'ANILLO' },
  card_crit_surge: { id: 'card_crit_surge', name: 'Ojo de Águila', desc: '+12% prob. crítico y +28% daño crít.', color: '#e879f9', tag: 'CRÍT.' },
  card_aegis_shield: { id: 'card_aegis_shield', name: 'Bóveda Solar', desc: '+2 Escudos y cura +2 ♥ ahora', color: '#34d399', tag: 'DEFENSA' },
  card_vamp_touch: { id: 'card_vamp_touch', name: 'Sifón Carmesí', desc: 'Regenera +1 ♥ cada 26 bajas', color: '#f43f5e', tag: 'VIDA' },
  card_gold_rush: { id: 'card_gold_rush', name: 'Fiebre del Oro', desc: '+20% oro y +30 oro inmediato', color: '#fbbf24', tag: 'BOTÍN' },
  card_crystal_rain: { id: 'card_crystal_rain', name: 'Lluvia Estelar', desc: '+2 ♦ Cristales y +1 Esencia ahora', color: '#a78bfa', tag: 'TESORO' },
  card_drone_overclock: { id: 'card_drone_overclock', name: 'Red de Drones', desc: '+35% potencia y cadencia Drones', color: '#22d3ee', tag: 'DRON' },
  card_cooldown_cut: { id: 'card_cooldown_cut', name: 'Reloj Cero', desc: '-18% recarga de todas las Skills', color: '#2dd4bf', tag: 'SKILL' },
  card_chain_bolt: { id: 'card_chain_bolt', name: 'Núcleo Rayo', desc: 'Cada golpe dispara rayos en cadena', color: '#fde047', tag: 'RAYO' },
  card_nova_blast: { id: 'card_nova_blast', name: 'Pulso Nova', desc: 'Explosión radial cada 6 impactos', color: '#fb923c', tag: 'ÁREA' },
  card_v5_frenzy: { id: 'card_v5_frenzy', name: 'Frenesí V5', desc: '+28% daño global y +18% giro', color: '#f43f5e', tag: 'ULTRA' },
  card_hyper_blade: { id: 'card_hyper_blade', name: 'Forja Hiper', desc: '+1 cuchilla extra y +15% daño global', color: '#38bdf8', tag: 'ANILLO+' },
  card_void_burst: { id: 'card_void_burst', name: 'Vacío Explosivo', desc: '+18% daño Skill y bajas explosivas', color: '#a855f7', tag: 'CAOS' },
  card_impossible_guard: { id: 'card_impossible_guard', name: 'Muralla Imposible', desc: '+3 Escudos y cura +2 ♥ ahora', color: '#34d399', tag: 'TANQUE' },
  card_luck_overload: { id: 'card_luck_overload', name: 'Sobrecarga Suerte', desc: '+30% oro y +2 ♦ +2 Esencia ya', color: '#fbbf24', tag: 'FORTUNA' },
  card_prism_chain: { id: 'card_prism_chain', name: 'Cadena Prismática', desc: '+30% daño crítico y arco prismático', color: '#e879f9', tag: 'PRISMA' },
  card_everest_shield: { id: 'card_everest_shield', name: 'Cumbre Égida', desc: '+4 Escudos y +2 ♥ ahora mismo', color: '#67e8f9', tag: 'EVEREST' },
  card_titan_slam: { id: 'card_titan_slam', name: 'Golpe Titán', desc: '+32% daño global y onda de choque', color: '#3b82f6', tag: 'TITÁN' },
  card_aurora_zap: { id: 'card_aurora_zap', name: 'Arco Aurora', desc: 'Rayos polares en cadena y +15% velocidad', color: '#2dd4bf', tag: 'AURORA' },
  card_quasar_rush: { id: 'card_quasar_rush', name: 'Pulso Quásar', desc: '-20% cooldowns y +22% velocidad de giro', color: '#a855f7', tag: 'QUÁSAR' },
  card_zenith_gold: { id: 'card_zenith_gold', name: 'Tesoro Cénit', desc: '+35% oro, +3 ♦ y +3 Esencia ya', color: '#fde047', tag: 'CÉNIT' },
  card_monolith_reach: { id: 'card_monolith_reach', name: 'Alcance Monolito', desc: '+14% alcance orbital y +1 cuchilla', color: '#818cf8', tag: 'ÓRBITA+' },
  card_obsidian_exec: { id: 'card_obsidian_exec', name: 'Ejecución Oscura', desc: '+28% daño contra Jefes y Élites', color: '#f43f5e', tag: 'EJECUTA' },
  card_valkyrie_siphon: { id: 'card_valkyrie_siphon', name: 'Aliento Valquiria', desc: '+1 ♥ cada 20 bajas y +18% daño', color: '#fbbf24', tag: 'VITAL' },
};

export function createEmptyActiveCards(): Record<TacticalCardId, number> {
  return {
    card_omega_dmg: 0,
    card_turbo_spin: 0,
    card_extra_blade: 0,
    card_crit_surge: 0,
    card_aegis_shield: 0,
    card_vamp_touch: 0,
    card_gold_rush: 0,
    card_crystal_rain: 0,
    card_drone_overclock: 0,
    card_cooldown_cut: 0,
    card_chain_bolt: 0,
    card_nova_blast: 0,
    card_v5_frenzy: 0,
    card_hyper_blade: 0,
    card_void_burst: 0,
    card_impossible_guard: 0,
    card_luck_overload: 0,
    card_prism_chain: 0,
    card_everest_shield: 0,
    card_titan_slam: 0,
    card_aurora_zap: 0,
    card_quasar_rush: 0,
    card_zenith_gold: 0,
    card_monolith_reach: 0,
    card_obsidian_exec: 0,
    card_valkyrie_siphon: 0,
  };
}

export function getPilotInfo(save: Pick<SaveData, 'totalKills' | 'totalBosses' | 'ascensions' | 'story'>): {
  level: number;
  title: string;
  bonusPct: number;
} {
  const storyStars = Object.values(save.story?.stars || {}).reduce((a, b) => a + b, 0);
  const pts = Math.floor(save.totalKills / 55) + save.totalBosses * 2 + (save.ascensions || 0) * 14 + storyStars * 1.5;
  const level = Math.max(1, Math.min(99, 1 + Math.floor(pts / 12)));
  const title =
    level >= 40
      ? 'Arquitecto Ω'
      : level >= 25
      ? 'Leyenda Estelar'
      : level >= 15
      ? 'Comandante'
      : level >= 7
      ? 'Centinela'
      : 'Recluta';
  return {
    level,
    title,
    bonusPct: Math.min(40, Math.round((level - 1) * 1.5)),
  };
}

export const DRONE_ORDER: DroneId[] = [
  'drone_laser',
  'drone_frost',
  'drone_repair',
  'drone_nova',
  'drone_vamp',
  'drone_gold',
  'drone_plasma',
  'drone_sniper',
  'drone_shield',
  'drone_chaos',
  'drone_aurora',
  'drone_everest',
  'drone_quasar',
  'drone_valkyrie',
  'drone_obsidian',
  'drone_zenith',
];

export const DRONE_DEFS: Record<DroneId, DroneDefinition> = {
  drone_laser: {
    id: 'drone_laser',
    name: 'Dron Láser',
    desc: 'Dispara rayos perforantes al enemigo más cercano',
    cost: 420,
    currency: 'coins',
    color: '#38bdf8',
    fireCd: 1.15,
  },
  drone_frost: {
    id: 'drone_frost',
    name: 'Dron Crio',
    desc: 'Lanza esquirlas heladas que ralentizan y congelan',
    cost: 14,
    currency: 'crystals',
    color: '#67e8f9',
    fireCd: 1.55,
  },
  drone_repair: {
    id: 'drone_repair',
    name: 'Dron Médico',
    desc: 'Genera +1 escudo periódico y acelera regeneración',
    cost: 22,
    currency: 'crystals',
    color: '#34d399',
    fireCd: 18,
  },
  drone_nova: {
    id: 'drone_nova',
    name: 'Dron Nova',
    desc: 'Lanza bombas de plasma explosivas en área',
    cost: 760,
    currency: 'coins',
    color: '#fb923c',
    fireCd: 2.1,
  },
  drone_vamp: {
    id: 'drone_vamp',
    name: 'Dron Vampiro',
    desc: 'Absorbe vida al disparar y cura +1 ♥ periódicamente',
    cost: 28,
    currency: 'crystals',
    color: '#f43f5e',
    fireCd: 1.65,
  },
  drone_gold: {
    id: 'drone_gold',
    name: 'Dron Midas',
    desc: 'Atrae monedas por toda la arena y +25% botín de oro',
    cost: 950,
    currency: 'coins',
    color: '#fbbf24',
    fireCd: 1.85,
  },
  drone_plasma: {
    id: 'drone_plasma',
    name: 'Dron Plasma Ω',
    desc: 'Descarga plasma verde que perfora armaduras y escudos',
    cost: 1250,
    currency: 'coins',
    color: '#4ade80',
    fireCd: 1.35,
  },
  drone_sniper: {
    id: 'drone_sniper',
    name: 'Dron Francotirador',
    desc: 'Prioriza jefes y élites con disparos críticos ×3',
    cost: 42,
    currency: 'crystals',
    color: '#e879f9',
    fireCd: 2.25,
  },
  drone_shield: {
    id: 'drone_shield',
    name: 'Dron Guardián',
    desc: 'Borra proyectiles cercanos y restaura escudos más rápido',
    cost: 48,
    currency: 'crystals',
    color: '#2dd4bf',
    fireCd: 12,
  },
  drone_chaos: {
    id: 'drone_chaos',
    name: 'Dron Caos V5',
    desc: 'Aplica fuego, hielo y rayos al azar + +6% Caos',
    cost: 60,
    currency: 'crystals',
    color: '#f472b6',
    fireCd: 1.45,
  },
  drone_aurora: {
    id: 'drone_aurora',
    name: 'Dron Aurora V7',
    desc: 'Arcos polares en cadena que congelan y dañan en área',
    cost: 72,
    currency: 'crystals',
    color: '#2dd4bf',
    fireCd: 1.25,
  },
  drone_everest: {
    id: 'drone_everest',
    name: 'Dron Everest',
    desc: 'Onda glacial protectora + congela + +1 escudo periódico',
    cost: 84,
    currency: 'crystals',
    color: '#67e8f9',
    fireCd: 1.75,
  },
  drone_quasar: {
    id: 'drone_quasar',
    name: 'Dron Quásar',
    desc: 'Haces de plasma cósmico de alto impacto que perforan todo',
    cost: 2800,
    currency: 'coins',
    color: '#a855f7',
    fireCd: 1.1,
  },
  drone_valkyrie: {
    id: 'drone_valkyrie',
    name: 'Dron Valquiria',
    desc: 'Cura +1 ♥ periódicamente y dispara lanzas doradas críticas',
    cost: 96,
    currency: 'crystals',
    color: '#fbbf24',
    fireCd: 1.4,
  },
  drone_obsidian: {
    id: 'drone_obsidian',
    name: 'Dron Obsidiana',
    desc: 'Aplica marca crítica ×3.5 a Jefes, Élites y Escudados',
    cost: 3600,
    currency: 'coins',
    color: '#f43f5e',
    fireCd: 1.5,
  },
  drone_zenith: {
    id: 'drone_zenith',
    name: 'Dron Cénit Ω',
    desc: 'Supremacía V7: rayos prismáticos, oro +35% y recarga Shuttle',
    cost: 120,
    currency: 'crystals',
    color: '#fde047',
    fireCd: 0.95,
  },
};

export function getDroneUpgradeCost(id: DroneId, level: number): number {
  const base = id === 'drone_laser' ? 160 : id === 'drone_frost' ? 200 : 240;
  return Math.round(base * Math.pow(1.45, Math.max(0, level - 1)));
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
  'omega_apocalypse',
  'rainbow_frenzy',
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
  omega_apocalypse: {
    id: 'omega_apocalypse',
    name: 'Apocalipsis Omega',
    short: 'APOCALIPSIS',
    desc: 'Bombardeo masivo de meteoros y rayos arcoíris 10s',
    color: '#f43f5e',
    duration: 10,
  },
  rainbow_frenzy: {
    id: 'rainbow_frenzy',
    name: 'Frenesí Arcoíris',
    short: 'ARCOÍRIS ×2',
    desc: '+80% giro, +30% crítico y ×2 monedas al instante',
    color: '#22d3ee',
    duration: 10,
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
  'omega_core',
  'chrono_matrix',
  'story_wisdom',
  'drone_command',
  'card_master',
  'omega_luck',
  'shield_regen',
  'v5_titan',
  'prism_amp',
  'impossible_will',
  'lucky_spin',
  'overlord_aura',
  'infinite_greed',
  'everest_power',
  'zenith_bane',
  'aurora_speed',
  'quasar_charge',
  'obsidian_crit',
  'valkyrie_grace',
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
    format: (l) => `+${l * 9}%`,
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
  omega_core: {
    id: 'omega_core',
    name: 'Núcleo Omega',
    desc: '+13% daño global y +10% daño crítico por nivel',
    maxLevel: 10,
    baseCost: 8,
    costStep: 6,
    color: '#fbbf24',
    format: (l) => `+${l * 13}%`,
  },
  chrono_matrix: {
    id: 'chrono_matrix',
    name: 'Matriz Crono',
    desc: 'Reduce el enfriamiento de habilidades y Dash',
    maxLevel: 8,
    baseCost: 7,
    costStep: 5,
    color: '#34d399',
    format: (l) => `-${l * 6}%`,
  },
  story_wisdom: {
    id: 'story_wisdom',
    name: 'Sabiduría Estelar',
    desc: '+18% oro, cristales y Esencia en todos los modos',
    maxLevel: 10,
    baseCost: 6,
    costStep: 5,
    color: '#c084fc',
    format: (l) => `+${l * 18}%`,
  },
  drone_command: {
    id: 'drone_command',
    name: 'Comando Dron',
    desc: '+18% daño y velocidad de disparo para tus Drones',
    maxLevel: 10,
    baseCost: 5,
    costStep: 4,
    color: '#38bdf8',
    format: (l) => `+${l * 18}%`,
  },
  card_master: {
    id: 'card_master',
    name: 'Maestría Táctica',
    desc: 'Potencia los bonos de todas las Cartas Tácticas',
    maxLevel: 8,
    baseCost: 6,
    costStep: 5,
    color: '#fb923c',
    format: (l) => `+${l * 15}%`,
  },
  omega_luck: {
    id: 'omega_luck',
    name: 'Suerte Omega',
    desc: 'Más cristales, power-ups y aparición de Mímicos',
    maxLevel: 8,
    baseCost: 6,
    costStep: 5,
    color: '#facc15',
    format: (l) => `+${l * 15}%`,
  },
  shield_regen: {
    id: 'shield_regen',
    name: 'Recarga Escudo',
    desc: 'Regenera +1 escudo automático periódicamente en combate',
    maxLevel: 6,
    baseCost: 8,
    costStep: 6,
    color: '#34d399',
    format: (l) => (l > 0 ? `${Math.max(10, 28 - l * 3)}s` : '0'),
  },
  v5_titan: {
    id: 'v5_titan',
    name: 'Titán V5',
    desc: '+15% daño global absoluto por nivel',
    maxLevel: 10,
    baseCost: 7,
    costStep: 6,
    color: '#f43f5e',
    format: (l) => `+${l * 15}%`,
  },
  prism_amp: {
    id: 'prism_amp',
    name: 'Prisma Amplificador',
    desc: '+14% potencia en todas las Skills y Sinergias',
    maxLevel: 10,
    baseCost: 6,
    costStep: 5,
    color: '#e879f9',
    format: (l) => `+${l * 14}%`,
  },
  impossible_will: {
    id: 'impossible_will',
    name: 'Voluntad Imposible',
    desc: '+20% daño contra Jefes, Élites y Escudos enemigos',
    maxLevel: 8,
    baseCost: 8,
    costStep: 6,
    color: '#dc2626',
    format: (l) => `+${l * 20}%`,
  },
  lucky_spin: {
    id: 'lucky_spin',
    name: 'Giro Afortunado',
    desc: '+18% daño crítico y mayor tasa de Power-Ups/Cristales',
    maxLevel: 10,
    baseCost: 6,
    costStep: 5,
    color: '#facc15',
    format: (l) => `+${l * 18}%`,
  },
  overlord_aura: {
    id: 'overlord_aura',
    name: 'Aura Soberano',
    desc: '+4% alcance orbital y +9% velocidad de giro por nivel',
    maxLevel: 10,
    baseCost: 7,
    costStep: 5,
    color: '#22d3ee',
    format: (l) => `+${l * 9}%`,
  },
  infinite_greed: {
    id: 'infinite_greed',
    name: 'Codicia Infinita',
    desc: '+22% oro extra en todos los modos por nivel',
    maxLevel: 10,
    baseCost: 6,
    costStep: 4,
    color: '#fbbf24',
    format: (l) => `+${l * 22}%`,
  },
  everest_power: {
    id: 'everest_power',
    name: 'Fuerza Everest',
    desc: '+24% daño global absoluto de todas las armas (V7)',
    maxLevel: 12,
    baseCost: 10,
    costStep: 7,
    color: '#67e8f9',
    format: (l) => `+${l * 24}%`,
  },
  zenith_bane: {
    id: 'zenith_bane',
    name: 'Azote del Cénit',
    desc: '+30% daño contra Jefes, Élites y modo Cénit Infinito',
    maxLevel: 10,
    baseCost: 12,
    costStep: 8,
    color: '#a855f7',
    format: (l) => `+${l * 30}%`,
  },
  aurora_speed: {
    id: 'aurora_speed',
    name: 'Velocidad Aurora',
    desc: '+12% velocidad de giro y +5% alcance orbital por nivel',
    maxLevel: 10,
    baseCost: 9,
    costStep: 6,
    color: '#2dd4bf',
    format: (l) => `+${l * 12}%`,
  },
  quasar_charge: {
    id: 'quasar_charge',
    name: 'Carga Quásar',
    desc: '-7% enfriamiento de habilidades y +18% recarga Shuttle',
    maxLevel: 8,
    baseCost: 10,
    costStep: 7,
    color: '#818cf8',
    format: (l) => `-${l * 7}%`,
  },
  obsidian_crit: {
    id: 'obsidian_crit',
    name: 'Filo Obsidiana',
    desc: '+3% prob. crítico y +25% daño crítico por nivel',
    maxLevel: 10,
    baseCost: 11,
    costStep: 7,
    color: '#f43f5e',
    format: (l) => `+${l * 25}%`,
  },
  valkyrie_grace: {
    id: 'valkyrie_grace',
    name: 'Gracia Valquiria',
    desc: '+28% oro, +18% potencia de Skills y +1 escudo inicial cada 2 nv.',
    maxLevel: 10,
    baseCost: 10,
    costStep: 6,
    color: '#fde047',
    format: (l) => `+${l * 28}%`,
  },
};

export function getEnhanceCost(id: EnhanceId, level: number): number {
  const def = ENHANCE_DEFS[id];
  return def.baseCost + level * def.costStep;
}

export function getAscensionMultiplier(ascensions: number): number {
  return 1 + Math.max(0, ascensions) * 0.12;
}

export function canAscend(save: Pick<SaveData, 'bestStage' | 'coreLevel'>): boolean {
  return save.bestStage.campaign >= 22 || save.bestStage.chaos >= 12 || save.coreLevel >= 9;
}

export function getAscensionEssenceReward(
  save: Pick<SaveData, 'bestStage' | 'coreLevel' | 'totalBosses' | 'ascensions'>
): number {
  return Math.max(
    8,
    Math.floor(4 + save.bestStage.campaign * 0.7 + save.bestStage.chaos * 0.9 + save.coreLevel * 0.8 + save.totalBosses * 0.35)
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

export const WORLD_ORDER: WorldId[] = [
  'cryo',
  'magma',
  'volt',
  'eclipse',
  'aether',
  'abyss',
  'chrono_city',
  'omega_rift',
  'celestial_forge',
  'singularity_core',
];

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
  chrono_city: {
    id: 'chrono_city',
    name: 'Metrópolis Cronos',
    short: 'CRONOS',
    desc: 'Enemigos +58% vida · +75% oro · Recarga rápida',
    bgInner: '#0c3b4a',
    bgMid: '#061d29',
    bgOuter: '#020a10',
    gridColor: 'rgba(34, 211, 238, 0.09)',
    accent: '#22d3ee',
    starColor: 'rgba(165, 243, 252,',
    defaultHazard: 'tesla_coil',
    hpMult: 1.58,
    rewardMult: 1.75,
  },
  omega_rift: {
    id: 'omega_rift',
    name: 'Grieta Infinita',
    short: 'OMEGA',
    desc: 'Enemigos +85% vida · +75% botín · Máxima intensidad',
    bgInner: '#3f2209',
    bgMid: '#1f0e04',
    bgOuter: '#0a0401',
    gridColor: 'rgba(251, 191, 36, 0.1)',
    accent: '#fbbf24',
    starColor: 'rgba(254, 240, 138,',
    defaultHazard: 'fire_rift',
    hpMult: 1.85,
    rewardMult: 1.75,
  },
  celestial_forge: {
    id: 'celestial_forge',
    name: 'Forja Celestial',
    short: 'CELESTE',
    desc: 'Enemigos +110% vida · +90% botín · Núcleo dorado V5',
    bgInner: '#133a5e',
    bgMid: '#091d36',
    bgOuter: '#030a14',
    gridColor: 'rgba(253, 224, 71, 0.09)',
    accent: '#fde047',
    starColor: 'rgba(254, 240, 138,',
    defaultHazard: 'tesla_coil',
    hpMult: 2.1,
    rewardMult: 1.9,
  },
  singularity_core: {
    id: 'singularity_core',
    name: 'Núcleo Singular',
    short: 'SINGULAR',
    desc: 'Enemigos +145% vida · +110% botín · Élite y Esencia máxima',
    bgInner: '#3d0b3a',
    bgMid: '#1b041c',
    bgOuter: '#070109',
    gridColor: 'rgba(244, 63, 94, 0.11)',
    accent: '#e879f9',
    starColor: 'rgba(245, 208, 254,',
    defaultHazard: 'fire_rift',
    hpMult: 2.45,
    rewardMult: 2.1,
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

export const DIFFICULTY_ORDER: DifficultyId[] = ['relax', 'normal', 'shuttle', 'chaos', 'omega', 'impossible', 'zenith'];

export const DIFFICULTY_DEFS: Record<DifficultyId, DifficultyDef> = {
  relax: {
    id: 'relax',
    name: 'Relax',
    desc: 'Enemigos -15% vida y velocidad · -15% oro',
    hpMult: 0.85,
    speedMult: 0.85,
    rewardMult: 0.85,
    color: '#34d399',
  },
  normal: {
    id: 'normal',
    name: 'Normal',
    desc: 'Balance clásico Shuttle (×1 botín)',
    hpMult: 1.0,
    speedMult: 1.0,
    rewardMult: 1.0,
    color: '#38bdf8',
  },
  shuttle: {
    id: 'shuttle',
    name: 'Pesadilla',
    desc: '+75% vida enemiga · +35% oro y más cristales',
    hpMult: 1.75,
    speedMult: 1.18,
    rewardMult: 1.35,
    color: '#fb7185',
  },
  chaos: {
    id: 'chaos',
    name: 'Caos',
    desc: '×4.5 vida enemiga · +80% oro, élites y Esencia extra',
    hpMult: 4.5,
    speedMult: 1.35,
    rewardMult: 1.8,
    color: '#e879f9',
  },
  omega: {
    id: 'omega',
    name: 'Mega Ultra',
    desc: 'Mín. 35k HP, jefes 550k+ HP · Recomendado: 12+ anillos al máx.',
    hpMult: 650,
    speedMult: 1.88,
    rewardMult: 3.0,
    color: '#f43f5e',
  },
  impossible: {
    id: 'impossible',
    name: 'Imposible',
    desc: 'Mín. 450k HP, jefes 7.5M+ HP, vel. ×2.38 y spam mortal (×4.8 botín)',
    hpMult: 8500,
    speedMult: 2.38,
    rewardMult: 4.8,
    color: '#dc2626',
  },
  zenith: {
    id: 'zenith',
    name: 'Cénit Infinito (V7)',
    desc: '¡20× Imposible! Mín. 10M HP, jefes 150M+ HP, vel. ×3.2 y caos total (×25 botín)',
    hpMult: 170000,
    speedMult: 3.2,
    rewardMult: 25.0,
    color: '#a855f7',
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
  'eclipse',
  'gravity',
  'chrono',
  'omega',
  'nova_star',
  'blood_scythe',
  'quantum_disc',
  'infinity_blade',
  'nova_core',
  'rift_edge',
  'pulse_glaive',
  'dragon_fang',
  'astral_lance',
  'hyper_zenith',
  'everest_frost',
  'titan_hammer',
  'aurora_arc',
  'monolith_edge',
  'supernova_saw',
  'quasar_ring',
  'valkyrie_spear',
  'obsidian_fang',
  'nebula_whip',
  'zenith_omega',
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
    unlockCost: 1400,
    baseUpgradeCost: 140,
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
    unlockCost: 2200,
    baseUpgradeCost: 165,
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
    unlockCost: 3200,
    baseUpgradeCost: 185,
    costMult: 1.42,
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
    unlockCost: 4800,
    baseUpgradeCost: 210,
    costMult: 1.43,
  },
  eclipse: {
    id: 'eclipse',
    name: 'Eclipse',
    short: 'ECL',
    desc: 'Filo dual luz/sombra que debilita escudos y ralentiza',
    color: '#c084fc',
    glow: '#9333ea',
    edge: '#f3e8ff',
    baseDmg: 29,
    reach: 29,
    hitCd: 0.25,
    unlockCost: 6800,
    baseUpgradeCost: 240,
    costMult: 1.44,
  },
  gravity: {
    id: 'gravity',
    name: 'Gravedad',
    short: 'GRV',
    desc: 'Atracción intensa + daño aplastante en área',
    color: '#818cf8',
    glow: '#4f46e5',
    edge: '#e0e7ff',
    baseDmg: 27,
    reach: 32,
    hitCd: 0.26,
    unlockCost: 9200,
    baseUpgradeCost: 260,
    costMult: 1.44,
  },
  chrono: {
    id: 'chrono',
    name: 'Crono',
    short: 'CRN',
    desc: 'Congela enemigos y reduce 0.15s tus cooldowns al golpear',
    color: '#2dd4bf',
    glow: '#0d9488',
    edge: '#ccfbf1',
    baseDmg: 26,
    reach: 28,
    hitCd: 0.24,
    unlockCost: 12500,
    baseUpgradeCost: 290,
    costMult: 1.45,
  },
  omega: {
    id: 'omega',
    name: 'Omega',
    short: 'Ω',
    desc: 'Cuchilla suprema: perfora armadura y encadena ondas solares',
    color: '#fbbf24',
    glow: '#22d3ee',
    edge: '#ffffff',
    baseDmg: 36,
    reach: 34,
    hitCd: 0.22,
    unlockCost: 18000,
    baseUpgradeCost: 340,
    costMult: 1.46,
  },
  nova_star: {
    id: 'nova_star',
    name: 'Estrella Nova',
    short: 'NOV',
    desc: 'Pulsa ondas luminosas expansivas cada 3 golpes',
    color: '#fde047',
    glow: '#f59e0b',
    edge: '#ffffff',
    baseDmg: 32,
    reach: 31,
    hitCd: 0.23,
    unlockCost: 24000,
    baseUpgradeCost: 380,
    costMult: 1.46,
  },
  blood_scythe: {
    id: 'blood_scythe',
    name: 'Guadaña Carmesí',
    short: 'CAR',
    desc: 'Corte amplio que regenera +1 ♥ cada 28 impactos',
    color: '#fb7185',
    glow: '#e11d48',
    edge: '#ffe4e6',
    baseDmg: 34,
    reach: 33,
    hitCd: 0.23,
    unlockCost: 32000,
    baseUpgradeCost: 420,
    costMult: 1.47,
  },
  quantum_disc: {
    id: 'quantum_disc',
    name: 'Disco Cuántico',
    short: 'CUA',
    desc: 'Doble corte ultrarrápido con crítico elevado',
    color: '#38bdf8',
    glow: '#818cf8',
    edge: '#f0f9ff',
    baseDmg: 30,
    reach: 30,
    hitCd: 0.16,
    unlockCost: 42000,
    baseUpgradeCost: 460,
    costMult: 1.47,
  },
  infinity_blade: {
    id: 'infinity_blade',
    name: 'Filo Infinito',
    short: '∞',
    desc: 'Cuchilla mítica arcoíris: fuego, hielo, rayo y perforación total',
    color: '#e879f9',
    glow: '#22d3ee',
    edge: '#ffffff',
    baseDmg: 45,
    reach: 38,
    hitCd: 0.18,
    unlockCost: 56000,
    baseUpgradeCost: 520,
    costMult: 1.48,
  },
  nova_core: {
    id: 'nova_core',
    name: 'Núcleo Nova V5',
    short: 'NV+',
    desc: 'Explosiones solares de área cada 2 golpes con alto impacto',
    color: '#fb923c',
    glow: '#fbbf24',
    edge: '#fffbeb',
    baseDmg: 52,
    reach: 38,
    hitCd: 0.18,
    unlockCost: 75000,
    baseUpgradeCost: 580,
    costMult: 1.49,
  },
  rift_edge: {
    id: 'rift_edge',
    name: 'Filo Grieta',
    short: 'GRI',
    desc: 'Desgarra armaduras y escudos; atrae y ejecuta bajo 16% vida',
    color: '#c084fc',
    glow: '#f43f5e',
    edge: '#fae8ff',
    baseDmg: 58,
    reach: 39,
    hitCd: 0.17,
    unlockCost: 105000,
    baseUpgradeCost: 650,
    costMult: 1.5,
  },
  pulse_glaive: {
    id: 'pulse_glaive',
    name: 'Guja Pulso',
    short: 'GJV',
    desc: 'Lanza de ondas sónicas que recarga 0.2s todas tus Skills',
    color: '#22d3ee',
    glow: '#34d399',
    edge: '#ecfeff',
    baseDmg: 64,
    reach: 41,
    hitCd: 0.16,
    unlockCost: 140000,
    baseUpgradeCost: 740,
    costMult: 1.5,
  },
  dragon_fang: {
    id: 'dragon_fang',
    name: 'Colmillo Dragón',
    short: 'DRG',
    desc: 'Aliento dracónico que quema masivamente y multiplica críticos',
    color: '#f43f5e',
    glow: '#fbbf24',
    edge: '#fff1f2',
    baseDmg: 74,
    reach: 40,
    hitCd: 0.16,
    unlockCost: 185000,
    baseUpgradeCost: 840,
    costMult: 1.52,
  },
  astral_lance: {
    id: 'astral_lance',
    name: 'Lanza Astral',
    short: 'AST',
    desc: 'Lanza estelar de enorme alcance que dispara rayos en cadena',
    color: '#818cf8',
    glow: '#38bdf8',
    edge: '#ffffff',
    baseDmg: 85,
    reach: 45,
    hitCd: 0.15,
    unlockCost: 240000,
    baseUpgradeCost: 960,
    costMult: 1.52,
  },
  hyper_zenith: {
    id: 'hyper_zenith',
    name: 'Cénit Hiper V5',
    short: 'ZEN',
    desc: 'Arma suprema V5: arcoíris elemental, perforación total y ondas',
    color: '#fde047',
    glow: '#e879f9',
    edge: '#ffffff',
    baseDmg: 105,
    reach: 46,
    hitCd: 0.14,
    unlockCost: 320000,
    baseUpgradeCost: 1120,
    costMult: 1.54,
  },
  everest_frost: {
    id: 'everest_frost',
    name: 'Escarcha Everest',
    short: 'EVR',
    desc: 'Glaciar perpetuo: congela 100% en crítico y atraviesa blindaje',
    color: '#7dd3fc',
    glow: '#0ea5e9',
    edge: '#f0f9ff',
    baseDmg: 128,
    reach: 44,
    hitCd: 0.14,
    unlockCost: 420000,
    baseUpgradeCost: 1320,
    costMult: 1.55,
  },
  titan_hammer: {
    id: 'titan_hammer',
    name: 'Martillo Titán',
    short: 'TIT',
    desc: 'Impacto sísmico que tritura escudos y genera ondas de choque',
    color: '#60a5fa',
    glow: '#2563eb',
    edge: '#dbeafe',
    baseDmg: 152,
    reach: 45,
    hitCd: 0.15,
    unlockCost: 560000,
    baseUpgradeCost: 1550,
    costMult: 1.55,
  },
  aurora_arc: {
    id: 'aurora_arc',
    name: 'Arco Aurora',
    short: 'AUR',
    desc: 'Hoz boreal que encadena rayos helados y acelera habilidades',
    color: '#2dd4bf',
    glow: '#06b6d4',
    edge: '#f0fdfa',
    baseDmg: 175,
    reach: 46,
    hitCd: 0.13,
    unlockCost: 720000,
    baseUpgradeCost: 1800,
    costMult: 1.56,
  },
  monolith_edge: {
    id: 'monolith_edge',
    name: 'Filo Monolito',
    short: 'MON',
    desc: 'Espada colosal de largo alcance que perfora armaduras y escudos',
    color: '#818cf8',
    glow: '#4f46e5',
    edge: '#eef2ff',
    baseDmg: 205,
    reach: 52,
    hitCd: 0.14,
    unlockCost: 940000,
    baseUpgradeCost: 2100,
    costMult: 1.56,
  },
  supernova_saw: {
    id: 'supernova_saw',
    name: 'Sierra Supernova',
    short: 'SUP',
    desc: 'Multigolpe estelar ultrarrápido con explosiones solares cada 2 golpes',
    color: '#fb923c',
    glow: '#f43f5e',
    edge: '#fff7ed',
    baseDmg: 235,
    reach: 46,
    hitCd: 0.10,
    unlockCost: 1200000,
    baseUpgradeCost: 2450,
    costMult: 1.57,
  },
  quasar_ring: {
    id: 'quasar_ring',
    name: 'Anillo Quásar',
    short: 'QUA',
    desc: 'Pulso gravitatorio cósmico que atrae y reduce cooldowns 0.25s',
    color: '#c084fc',
    glow: '#7c3aed',
    edge: '#faf5ff',
    baseDmg: 270,
    reach: 48,
    hitCd: 0.12,
    unlockCost: 1550000,
    baseUpgradeCost: 2850,
    costMult: 1.57,
  },
  valkyrie_spear: {
    id: 'valkyrie_spear',
    name: 'Lanza Valquiria',
    short: 'VAL',
    desc: 'Lanza dorada que cura +1 ♥ cada 18 golpes y perfora todo',
    color: '#fbbf24',
    glow: '#f59e0b',
    edge: '#fffbeb',
    baseDmg: 315,
    reach: 51,
    hitCd: 0.12,
    unlockCost: 1980000,
    baseUpgradeCost: 3300,
    costMult: 1.58,
  },
  obsidian_fang: {
    id: 'obsidian_fang',
    name: 'Colmillo Obsidiana',
    short: 'OBS',
    desc: 'Ejecuta bajo 20% vida y derrite escudos de Jefes y Élites',
    color: '#f43f5e',
    glow: '#881337',
    edge: '#ffe4e6',
    baseDmg: 360,
    reach: 49,
    hitCd: 0.12,
    unlockCost: 2500000,
    baseUpgradeCost: 3850,
    costMult: 1.58,
  },
  nebula_whip: {
    id: 'nebula_whip',
    name: 'Látigo Nebulosa',
    short: 'NEB',
    desc: 'Látigo prismático de enorme alcance con fuego, hielo y rayo',
    color: '#e879f9',
    glow: '#38bdf8',
    edge: '#ffffff',
    baseDmg: 420,
    reach: 54,
    hitCd: 0.11,
    unlockCost: 3200000,
    baseUpgradeCost: 4400,
    costMult: 1.59,
  },
  zenith_omega: {
    id: 'zenith_omega',
    name: 'Cénit Everest Ω',
    short: 'ΩV7',
    desc: 'Arma definitiva V7: ejecución, sanación, ondas, rayos y perforación total',
    color: '#fde047',
    glow: '#a855f7',
    edge: '#ffffff',
    baseDmg: 520,
    reach: 56,
    hitCd: 0.10,
    unlockCost: 4200000,
    baseUpgradeCost: 5200,
    costMult: 1.60,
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
  'event_horizon',
  'time_eclipse',
  'omega_nova',
  'chrono_storm',
  'crimson_eclipse',
  'quantum_nova',
  'infinity_paradox',
  'temporal_void',
  'cosmic_dragon',
  'hyper_eclipse',
  'astral_matrix',
  'zenith_singularity',
  'everest_storm',
  'titan_crush',
  'supernova_fury',
  'valkyrie_blood',
  'nebula_zenith',
  'glacial_monolith',
  'aurora_quasar',
  'obsidian_nova',
  'titan_valkyrie',
  'everest_zenith',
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
  event_horizon: ['gravity', 'void'],
  time_eclipse: ['chrono', 'eclipse'],
  omega_nova: ['omega', 'solar'],
  chrono_storm: ['chrono', 'electric'],
  crimson_eclipse: ['blood_scythe', 'eclipse'],
  quantum_nova: ['quantum_disc', 'nova_star'],
  infinity_paradox: ['infinity_blade', 'omega'],
  temporal_void: ['chrono', 'gravity'],
  cosmic_dragon: ['dragon_fang', 'solar'],
  hyper_eclipse: ['rift_edge', 'eclipse'],
  astral_matrix: ['astral_lance', 'quantum_disc'],
  zenith_singularity: ['hyper_zenith', 'infinity_blade'],
  everest_storm: ['everest_frost', 'aurora_arc'],
  titan_crush: ['titan_hammer', 'monolith_edge'],
  supernova_fury: ['supernova_saw', 'quasar_ring'],
  valkyrie_blood: ['valkyrie_spear', 'blood_scythe'],
  nebula_zenith: ['nebula_whip', 'zenith_omega'],
  glacial_monolith: ['everest_frost', 'monolith_edge'],
  aurora_quasar: ['aurora_arc', 'quasar_ring'],
  obsidian_nova: ['obsidian_fang', 'supernova_saw'],
  titan_valkyrie: ['titan_hammer', 'valkyrie_spear'],
  everest_zenith: ['everest_frost', 'zenith_omega'],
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
  event_horizon: {
    id: 'event_horizon',
    name: 'Horizonte Sucesos',
    pairLabel: 'Gravedad + Vacío',
    desc: 'Atrae y ejecuta enemigos con menos de 18% vida',
    color: '#818cf8',
  },
  time_eclipse: {
    id: 'time_eclipse',
    name: 'Eclipse Temporal',
    pairLabel: 'Crono + Eclipse',
    desc: 'Enemigos ralentizados reciben +40% daño verdadero',
    color: '#c084fc',
  },
  omega_nova: {
    id: 'omega_nova',
    name: 'Nova Omega',
    pairLabel: 'Omega + Solar',
    desc: 'Cada 4 golpes desata una onda explosiva dorada masiva',
    color: '#fbbf24',
  },
  chrono_storm: {
    id: 'chrono_storm',
    name: 'Tormenta Crono',
    pairLabel: 'Crono + Eléctrica',
    desc: 'Los rayos congelan enemigos y recargan +5% Shuttle',
    color: '#2dd4bf',
  },
  crimson_eclipse: {
    id: 'crimson_eclipse',
    name: 'Eclipse Carmesí',
    pairLabel: 'Guadaña + Eclipse',
    desc: 'Roba esencia vital y libera ondas sombrías explosivas',
    color: '#fb7185',
  },
  quantum_nova: {
    id: 'quantum_nova',
    name: 'Nova Cuántica',
    pairLabel: 'Cuántico + Nova',
    desc: 'Cada golpe crítico desata una explosión de luz',
    color: '#38bdf8',
  },
  infinity_paradox: {
    id: 'infinity_paradox',
    name: 'Paradoja Infinita',
    pairLabel: 'Infinito + Omega',
    desc: 'Desintegración total: +40% daño verdadero y rayos continuos',
    color: '#e879f9',
  },
  temporal_void: {
    id: 'temporal_void',
    name: 'Vacío Temporal',
    pairLabel: 'Crono + Gravedad',
    desc: 'Detiene el avance enemigo alrededor y atrae botín',
    color: '#818cf8',
  },
  cosmic_dragon: {
    id: 'cosmic_dragon',
    name: 'Aliento Dracónico',
    pairLabel: 'Dragón + Solar',
    desc: 'Llamarada solar masiva ×1.55 al impactar enemigos quemados',
    color: '#f43f5e',
  },
  hyper_eclipse: {
    id: 'hyper_eclipse',
    name: 'Grieta Eclipsada',
    pairLabel: 'Grieta + Eclipse',
    desc: 'Destroza escudos enemigos y libera ondas de vacío',
    color: '#c084fc',
  },
  astral_matrix: {
    id: 'astral_matrix',
    name: 'Matriz Astral',
    pairLabel: 'Astral + Cuántico',
    desc: 'Doble descarga de rayos estelares en cada crítico',
    color: '#818cf8',
  },
  zenith_singularity: {
    id: 'zenith_singularity',
    name: 'Cénit Infinito',
    pairLabel: 'Cénit + Infinito',
    desc: 'Supremacía V5: +50% daño verdadero y explosiones prismáticas',
    color: '#fde047',
  },
  everest_storm: {
    id: 'everest_storm',
    name: 'Tormenta Everest',
    pairLabel: 'Everest + Aurora',
    desc: 'Rayos glaciales que congelan y golpean +55% extra',
    color: '#7dd3fc',
  },
  titan_crush: {
    id: 'titan_crush',
    name: 'Impacto Monolito',
    pairLabel: 'Titán + Monolito',
    desc: 'Aplasta escudos enemigos y libera ondas sísmicas',
    color: '#60a5fa',
  },
  supernova_fury: {
    id: 'supernova_fury',
    name: 'Furia Supernova',
    pairLabel: 'Supernova + Quásar',
    desc: 'Cada 3 golpes detona una supernova gravitatoria ×1.8',
    color: '#fb923c',
  },
  valkyrie_blood: {
    id: 'valkyrie_blood',
    name: 'Pacto Valquiria',
    pairLabel: 'Valquiria + Guadaña',
    desc: 'Aumenta daño +35% y multiplica la curación vital',
    color: '#fbbf24',
  },
  nebula_zenith: {
    id: 'nebula_zenith',
    name: 'Cénit Nebular',
    pairLabel: 'Nebulosa + Cénit Ω',
    desc: 'Supremacía V7: +75% daño verdadero y rayos arcoíris constantes',
    color: '#e879f9',
  },
  glacial_monolith: {
    id: 'glacial_monolith',
    name: 'Monolito Glacial',
    pairLabel: 'Everest + Monolito',
    desc: '+50% daño verdadero a enemigos congelados o ralentizados',
    color: '#818cf8',
  },
  aurora_quasar: {
    id: 'aurora_quasar',
    name: 'Quásar Boreal',
    pairLabel: 'Aurora + Quásar',
    desc: 'Cada impacto recarga +6% Shuttle y encadena rayos polares',
    color: '#2dd4bf',
  },
  obsidian_nova: {
    id: 'obsidian_nova',
    name: 'Nova de Obsidiana',
    pairLabel: 'Obsidiana + Supernova',
    desc: 'Ejecuta bajo 22% vida con explosión carmesí radial',
    color: '#f43f5e',
  },
  titan_valkyrie: {
    id: 'titan_valkyrie',
    name: 'Guardia Divina',
    pairLabel: 'Titán + Valquiria',
    desc: '+45% daño contra Jefes y Élites + ondas doradas',
    color: '#fde047',
  },
  everest_zenith: {
    id: 'everest_zenith',
    name: 'Cumbre Eterna V7',
    pairLabel: 'Everest + Cénit Ω',
    desc: '+90% daño verdadero, explosión prismática y congelación total',
    color: '#38bdf8',
  },
};

export function detectRingSynergies(rings: RingConfig[]): RingSynergyId[] {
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
  omega: {
    id: 'omega',
    name: 'Omega Imperial',
    desc: 'Corona dorada-cian de Saga Omega V4',
    cost: 65,
    currency: 'crystals',
    primary: '#fbbf24',
    secondary: '#ffffff',
    accent: '#22d3ee',
    trail: 'rgba(251, 191, 36, 0.58)',
  },
  eclipse_v4: {
    id: 'eclipse_v4',
    name: 'Eclipse Carmesí',
    desc: 'Núcleo oscuro con anillo solar rojo',
    cost: 1500,
    currency: 'coins',
    primary: '#f43f5e',
    secondary: '#fde68a',
    accent: '#7c3aed',
    trail: 'rgba(244, 63, 94, 0.55)',
  },
  chrono_v4: {
    id: 'chrono_v4',
    name: 'Reloj Estelar',
    desc: 'Esfera de tiempo cian-esmeralda',
    cost: 48,
    currency: 'crystals',
    primary: '#2dd4bf',
    secondary: '#ecfeff',
    accent: '#38bdf8',
    trail: 'rgba(45, 212, 191, 0.55)',
  },
  nebula: {
    id: 'nebula',
    name: 'Nebulosa Infinita',
    desc: 'Polvo estelar rosa-índigo',
    cost: 1800,
    currency: 'coins',
    primary: '#e879f9',
    secondary: '#fdf4ff',
    accent: '#6366f1',
    trail: 'rgba(232, 121, 249, 0.55)',
  },
  crimson_king: {
    id: 'crimson_king',
    name: 'Rey Carmesí',
    desc: 'Armadura rubí de acero vivo',
    cost: 2100,
    currency: 'coins',
    primary: '#e11d48',
    secondary: '#ffe4e6',
    accent: '#fbbf24',
    trail: 'rgba(225, 29, 72, 0.55)',
  },
  cyber_neon: {
    id: 'cyber_neon',
    name: 'Nexo Neón',
    desc: 'Matriz holográfica cian-lima',
    cost: 55,
    currency: 'crystals',
    primary: '#22d3ee',
    secondary: '#ecfeff',
    accent: '#4ade80',
    trail: 'rgba(34, 211, 238, 0.55)',
  },
  golden_god: {
    id: 'golden_god',
    name: 'Sol Dorado',
    desc: 'Emperador áureo de luz pura',
    cost: 2800,
    currency: 'coins',
    primary: '#fbbf24',
    secondary: '#fefce8',
    accent: '#f97316',
    trail: 'rgba(251, 191, 36, 0.6)',
  },
  infinity_core: {
    id: 'infinity_core',
    name: 'Núcleo Infinito',
    desc: 'Cristal prismático de 8 dimensiones',
    cost: 80,
    currency: 'crystals',
    primary: '#e879f9',
    secondary: '#ffffff',
    accent: '#38bdf8',
    trail: 'rgba(232, 121, 249, 0.65)',
  },
  dragon_gold: {
    id: 'dragon_gold',
    name: 'Escama Dragón',
    desc: 'Núcleo dracónico rubí-oro de V5',
    cost: 3400,
    currency: 'coins',
    primary: '#f43f5e',
    secondary: '#fef3c7',
    accent: '#fbbf24',
    trail: 'rgba(244, 63, 94, 0.6)',
  },
  fnf_funk: {
    id: 'fnf_funk',
    name: 'Ritmo Funkin',
    desc: 'Neón de batalla musical BF Core',
    cost: 68,
    currency: 'crystals',
    primary: '#00ffff',
    secondary: '#ffffff',
    accent: '#c24b99',
    trail: 'rgba(0, 255, 255, 0.58)',
  },
  celestial_v5: {
    id: 'celestial_v5',
    name: 'Forja Celeste',
    desc: 'Aura divina dorada-cian de V5',
    cost: 4200,
    currency: 'coins',
    primary: '#fde047',
    secondary: '#ffffff',
    accent: '#38bdf8',
    trail: 'rgba(253, 224, 71, 0.6)',
  },
  impossible_red: {
    id: 'impossible_red',
    name: 'Marca Imposible',
    desc: 'Sello carmesí de dificultad extrema',
    cost: 95,
    currency: 'crystals',
    primary: '#dc2626',
    secondary: '#fee2e2',
    accent: '#f97316',
    trail: 'rgba(220, 38, 38, 0.65)',
  },
  prism_diamond: {
    id: 'prism_diamond',
    name: 'Diamante Prisma',
    desc: 'Refracción pura cristal-esmeralda',
    cost: 88,
    currency: 'crystals',
    primary: '#67e8f9',
    secondary: '#ffffff',
    accent: '#34d399',
    trail: 'rgba(103, 232, 249, 0.6)',
  },
  void_king: {
    id: 'void_king',
    name: 'Monarca Vacío',
    desc: 'Corona abismal púrpura-negro V5',
    cost: 110,
    currency: 'crystals',
    primary: '#a855f7',
    secondary: '#f5d0fe',
    accent: '#f43f5e',
    trail: 'rgba(168, 85, 247, 0.65)',
  },
  everest_peak: {
    id: 'everest_peak',
    name: 'Cumbre Everest',
    desc: 'Cristal glaciar de la cima más alta (V7)',
    cost: 6500,
    currency: 'coins',
    primary: '#7dd3fc',
    secondary: '#ffffff',
    accent: '#0284c7',
    trail: 'rgba(125, 211, 252, 0.68)',
  },
  aurora_boreal: {
    id: 'aurora_boreal',
    name: 'Aurora V7',
    desc: 'Cortina boreal esmeralda-turquesa-violeta',
    cost: 120,
    currency: 'crystals',
    primary: '#2dd4bf',
    secondary: '#ecfeff',
    accent: '#a855f7',
    trail: 'rgba(45, 212, 191, 0.68)',
  },
  zenith_crown_skin: {
    id: 'zenith_crown_skin',
    name: 'Corona Cénit',
    desc: 'Núcleo imperial dorado-púrpura de Everest V7',
    cost: 150,
    currency: 'crystals',
    primary: '#fde047',
    secondary: '#ffffff',
    accent: '#a855f7',
    trail: 'rgba(253, 224, 71, 0.72)',
  },
  obsidian_eclipse: {
    id: 'obsidian_eclipse',
    name: 'Eclipse Obsidiana',
    desc: 'Sello volcánico rubí sobre negro absoluto',
    cost: 8200,
    currency: 'coins',
    primary: '#f43f5e',
    secondary: '#ffe4e6',
    accent: '#881337',
    trail: 'rgba(244, 63, 94, 0.68)',
  },
  quasar_pulse: {
    id: 'quasar_pulse',
    name: 'Pulso Quásar',
    desc: 'Singularidad violeta-cian de alta energía',
    cost: 135,
    currency: 'crystals',
    primary: '#c084fc',
    secondary: '#faf5ff',
    accent: '#22d3ee',
    trail: 'rgba(192, 132, 252, 0.7)',
  },
  valkyrie_gold: {
    id: 'valkyrie_gold',
    name: 'Oro Valquiria',
    desc: 'Alas doradas celestiales con núcleo blanco',
    cost: 9600,
    currency: 'coins',
    primary: '#fbbf24',
    secondary: '#ffffff',
    accent: '#f59e0b',
    trail: 'rgba(251, 191, 36, 0.7)',
  },
  supernova_v7: {
    id: 'supernova_v7',
    name: 'Supernova V7',
    desc: 'Estrella en colapso naranja-fucsia-oro',
    cost: 145,
    currency: 'crystals',
    primary: '#fb923c',
    secondary: '#fef9c3',
    accent: '#e879f9',
    trail: 'rgba(251, 146, 60, 0.72)',
  },
  titan_cobalt: {
    id: 'titan_cobalt',
    name: 'Cobalto Titán',
    desc: 'Blindaje azul zafiro de los Titanes Everest',
    cost: 11200,
    currency: 'coins',
    primary: '#60a5fa',
    secondary: '#eff6ff',
    accent: '#1d4ed8',
    trail: 'rgba(96, 165, 250, 0.68)',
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
  'omega_sigil',
  'chrono_heart',
  'star_compass',
  'gravity_anchor',
  'vamp_fang_v4',
  'omega_battery',
  'lucky_dice',
  'giant_ring',
  'mirror_shield',
  'nova_prism',
  'titan_heart',
  'void_prism',
  'fnf_mic',
  'zenith_crown',
  'hyper_magnet',
  'omega_mirror',
  'everest_crest',
  'glacier_lens',
  'aurora_core',
  'titan_gauntlet',
  'summit_compass',
  'quasar_cell',
  'obsidian_tooth',
  'nebula_cloak',
  'valkyrie_feather',
  'monolith_seal',
  'zenith_halo',
  'everest_heart',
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
  omega_sigil: {
    id: 'omega_sigil',
    name: 'Sello Omega',
    desc: '+45% daño contra jefes y enemigos Élites',
    cost: 36,
    currency: 'crystals',
    color: '#fbbf24',
  },
  chrono_heart: {
    id: 'chrono_heart',
    name: 'Corazón Crono',
    desc: 'Al recibir daño congela enemigos cercanos (8s recarga)',
    cost: 920,
    currency: 'coins',
    color: '#2dd4bf',
  },
  star_compass: {
    id: 'star_compass',
    name: 'Brújula Estelar',
    desc: '+1 cristal y +1 Esencia extra en jefes y capítulos de Historia',
    cost: 30,
    currency: 'crystals',
    color: '#38bdf8',
  },
  gravity_anchor: {
    id: 'gravity_anchor',
    name: 'Ancla Gravitatoria',
    desc: '+30% daño a ralentizados/congelados y +20% monedas',
    cost: 880,
    currency: 'coins',
    color: '#818cf8',
  },
  vamp_fang_v4: {
    id: 'vamp_fang_v4',
    name: 'Colmillo Carmesí',
    desc: '+15% daño global y curación +1♥ cada 35 bajas',
    cost: 960,
    currency: 'coins',
    color: '#fb7185',
  },
  omega_battery: {
    id: 'omega_battery',
    name: 'Batería Omega',
    desc: 'Comienza con 100% Shuttle listo y recarga +25%',
    cost: 34,
    currency: 'crystals',
    color: '#facc15',
  },
  lucky_dice: {
    id: 'lucky_dice',
    name: 'Dado Cósmico',
    desc: 'Doble prob. de cristales y power-ups en enemigos',
    cost: 32,
    currency: 'crystals',
    color: '#34d399',
  },
  giant_ring: {
    id: 'giant_ring',
    name: 'Expansor Orbital',
    desc: '+15% alcance y radio de todos los anillos',
    cost: 1100,
    currency: 'coins',
    color: '#38bdf8',
  },
  mirror_shield: {
    id: 'mirror_shield',
    name: 'Escudo Espejo',
    desc: '+2 escudos iniciales y +30% reflejo de proyectiles',
    cost: 38,
    currency: 'crystals',
    color: '#67e8f9',
  },
  nova_prism: {
    id: 'nova_prism',
    name: 'Prisma Nova',
    desc: 'Tus habilidades liberan explosiones luminosas extra',
    cost: 42,
    currency: 'crystals',
    color: '#e879f9',
  },
  titan_heart: {
    id: 'titan_heart',
    name: 'Corazón Titán',
    desc: '+2 ♥ vida máxima y +18% daño global',
    cost: 1500,
    currency: 'coins',
    color: '#f43f5e',
  },
  void_prism: {
    id: 'void_prism',
    name: 'Prisma del Vacío',
    desc: '+25% daño de Skills y +10% prob. crítica',
    cost: 46,
    currency: 'crystals',
    color: '#a855f7',
  },
  fnf_mic: {
    id: 'fnf_mic',
    name: 'Micrófono Funkin',
    desc: '+25% velocidad de giro y +25% bonus por Combo',
    cost: 50,
    currency: 'crystals',
    color: '#00ffff',
  },
  zenith_crown: {
    id: 'zenith_crown',
    name: 'Corona Cénit',
    desc: '+45% daño contra Jefes y Élites + +20% Esencia',
    cost: 56,
    currency: 'crystals',
    color: '#fde047',
  },
  hyper_magnet: {
    id: 'hyper_magnet',
    name: 'Hiper Imán V5',
    desc: 'Atracción global de monedas en toda la arena +35% oro',
    cost: 1950,
    currency: 'coins',
    color: '#fbbf24',
  },
  omega_mirror: {
    id: 'omega_mirror',
    name: 'Espejo Omega',
    desc: '+25% reflejo de proyectiles y +2 escudos al iniciar',
    cost: 52,
    currency: 'crystals',
    color: '#2dd4bf',
  },
  everest_crest: {
    id: 'everest_crest',
    name: 'Cresta Everest',
    desc: '+28% daño global y +2 ♥ vida máxima',
    cost: 68,
    currency: 'crystals',
    color: '#7dd3fc',
  },
  glacier_lens: {
    id: 'glacier_lens',
    name: 'Lente Glaciar',
    desc: '+45% daño a ralentizados/congelados y +10% prob. crítico',
    cost: 4200,
    currency: 'coins',
    color: '#67e8f9',
  },
  aurora_core: {
    id: 'aurora_core',
    name: 'Núcleo Aurora',
    desc: '-20% enfriamiento de habilidades y +20% velocidad de giro',
    cost: 74,
    currency: 'crystals',
    color: '#2dd4bf',
  },
  titan_gauntlet: {
    id: 'titan_gauntlet',
    name: 'Guantelete Titán',
    desc: '+55% daño contra Jefes, Élites y Escudos enemigos',
    cost: 5600,
    currency: 'coins',
    color: '#60a5fa',
  },
  summit_compass: {
    id: 'summit_compass',
    name: 'Brújula Cumbre',
    desc: '+2 cristales y +2 Esencia extra en jefes y capítulos',
    cost: 64,
    currency: 'crystals',
    color: '#38bdf8',
  },
  quasar_cell: {
    id: 'quasar_cell',
    name: 'Célula Quásar',
    desc: '+35% potencia de Skills y +35% recarga Shuttle',
    cost: 80,
    currency: 'crystals',
    color: '#c084fc',
  },
  obsidian_tooth: {
    id: 'obsidian_tooth',
    name: 'Diente Obsidiana',
    desc: '+0.45× daño crítico y +30% daño global en modo Cénit/Imposible',
    cost: 7200,
    currency: 'coins',
    color: '#f43f5e',
  },
  nebula_cloak: {
    id: 'nebula_cloak',
    name: 'Manto Nebulosa',
    desc: '+3 escudos iniciales y +30% reflejo de proyectiles',
    cost: 78,
    currency: 'crystals',
    color: '#e879f9',
  },
  valkyrie_feather: {
    id: 'valkyrie_feather',
    name: 'Pluma Valquiria',
    desc: '+30% velocidad de giro y cura +1 ♥ cada 28 bajas',
    cost: 6800,
    currency: 'coins',
    color: '#fbbf24',
  },
  monolith_seal: {
    id: 'monolith_seal',
    name: 'Sello Monolito',
    desc: '+20% alcance orbital y +30% daño por cada sinergia activa',
    cost: 84,
    currency: 'crystals',
    color: '#818cf8',
  },
  zenith_halo: {
    id: 'zenith_halo',
    name: 'Halo Cénit',
    desc: '+45% monedas, +30% Esencia y +18% prob. crítico',
    cost: 96,
    currency: 'crystals',
    color: '#fde047',
  },
  everest_heart: {
    id: 'everest_heart',
    name: 'Corazón Everest',
    desc: '+3 ♥ vida máxima, +3 escudos iniciales y +32% daño global',
    cost: 110,
    currency: 'crystals',
    color: '#38bdf8',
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
  { id: 'first_blood', name: 'Primer Corte', desc: 'Elimina tu primer enemigo', rewardCoins: 20, rewardCrystals: 1 },
  { id: 'slayer_100', name: 'Cosechador', desc: 'Acumula 100 enemigos derrotados', rewardCoins: 55, rewardCrystals: 1 },
  { id: 'slayer_500', name: 'Leyenda Shuttle', desc: 'Acumula 500 enemigos derrotados', rewardCoins: 140, rewardCrystals: 3 },
  { id: 'boss_hunter', name: 'Cazajefes', desc: 'Derrota a tu primer jefe', rewardCoins: 50, rewardCrystals: 1 },
  { id: 'boss_master', name: 'Azote de Titanes', desc: 'Derrota 10 jefes en total', rewardCoins: 160, rewardCrystals: 4 },
  { id: 'synergy_spark', name: 'Alquimista', desc: 'Activa 3 sinergias de habilidad', rewardCoins: 55, rewardCrystals: 1 },
  { id: 'shuttle_burst', name: 'Sobrecarga Total', desc: 'Usa Sobrecarga Shuttle 3 veces', rewardCoins: 65, rewardCrystals: 2 },
  { id: 'ring_architect', name: 'Arquitecto Orbital', desc: 'Desbloquea 3 o más anillos', rewardCoins: 90, rewardCrystals: 2 },
  { id: 'streak_25', name: 'Imparable', desc: 'Consigue una racha de 25 bajas', rewardCoins: 70, rewardCrystals: 2 },
  { id: 'collector_skins', name: 'Coleccionista', desc: 'Desbloquea 3 skins de núcleo', rewardCoins: 75, rewardCrystals: 2 },
  { id: 'relic_seeker', name: 'Buscador de Reliquias', desc: 'Desbloquea 2 reliquias Shuttle', rewardCoins: 80, rewardCrystals: 2 },
  { id: 'shuttle_clear', name: 'Maestro Pesadilla', desc: 'Supera una fase en Pesadilla', rewardCoins: 120, rewardCrystals: 3 },
  { id: 'chaos_tamer', name: 'Domador del Caos', desc: 'Activa 5 Eventos del Caos', rewardCoins: 140, rewardCrystals: 3 },
  { id: 'elite_hunter', name: 'Cazador de Élites', desc: 'Elimina 15 enemigos Élites', rewardCoins: 150, rewardCrystals: 4 },
  { id: 'ascended', name: 'Ascendido', desc: 'Realiza tu primera Ascensión', rewardCoins: 185, rewardCrystals: 5 },
  { id: 'mimic_caught', name: 'Cazatesoros', desc: 'Derrota un Mímico Dorado', rewardCoins: 110, rewardCrystals: 3 },
  { id: 'spin_collector', name: 'Armero Novato', desc: 'Desbloquea 6 spins de anillos', rewardCoins: 95, rewardCrystals: 3 },
  { id: 'spin_master', name: 'Maestro de Spins', desc: 'Desbloquea 12 cuchillas de anillos', rewardCoins: 260, rewardCrystals: 6 },
  { id: 'synergy_architect', name: 'Doble Armonía', desc: 'Activa 2 sinergias de anillos a la vez', rewardCoins: 130, rewardCrystals: 3 },
  { id: 'alchemy_user', name: 'Transmutador', desc: 'Usa Alquimia Oro→Esencia 3 veces', rewardCoins: 105, rewardCrystals: 3 },
  { id: 'story_act1', name: 'Vanguardia', desc: 'Completa el Acto I del Modo Historia', rewardCoins: 145, rewardCrystals: 3 },
  { id: 'story_hero', name: 'Salvador Omega', desc: 'Completa el Capítulo 30 del Modo Historia', rewardCoins: 480, rewardCrystals: 10 },
  { id: 'omega_arsenal', name: 'Arsenal Omega', desc: 'Desbloquea Eclipse, Gravedad, Crono y Omega', rewardCoins: 420, rewardCrystals: 9 },
  { id: 'drone_commander', name: 'Comandante Dron', desc: 'Desbloquea 2 Drones Compañeros', rewardCoins: 165, rewardCrystals: 4 },
  { id: 'wheel_spinner', name: 'Suerte Cósmica', desc: 'Gira la Ruleta Cósmica 3 veces', rewardCoins: 110, rewardCrystals: 3 },
  { id: 'card_collector', name: 'Estratega', desc: 'Elige 5 Cartas Tácticas en combate', rewardCoins: 120, rewardCrystals: 3 },
  { id: 'mode_horde_10', name: 'Maestro de Oleadas', desc: 'Supera la Oleada 5 en Modo Oleadas', rewardCoins: 185, rewardCrystals: 4 },
  { id: 'mode_rush_master', name: 'Rayo Reloj', desc: 'Alcanza 1500 puntos en Contrarreloj', rewardCoins: 195, rewardCrystals: 5 },
  { id: 'all_drones_6', name: 'Flota Completa', desc: 'Desbloquea los 6 Drones clásicos', rewardCoins: 450, rewardCrystals: 10 },
  { id: 'story_act8', name: 'Leyenda Infinita', desc: 'Completa los 40 capítulos de Historia', rewardCoins: 850, rewardCrystals: 18 },
  { id: 'pilot_legend', name: 'Piloto Centinela', desc: 'Alcanza Nivel de Piloto 10', rewardCoins: 240, rewardCrystals: 5 },
  { id: 'infinity_wielder', name: 'Portador Infinito', desc: 'Desbloquea el Filo Infinito', rewardCoins: 550, rewardCrystals: 12 },
  { id: 'impossible_clear', name: 'Dios de lo Imposible', desc: 'Supera una fase en dificultad Imposible', rewardCoins: 1400, rewardCrystals: 24 },
  { id: 'fnf_master', name: 'Estrella Funkin', desc: 'Consigue 5,000+ pts en el modo secreto FNF', rewardCoins: 260, rewardCrystals: 6 },
  { id: 'ring_god_16', name: 'Señor de 16 Anillos', desc: 'Desbloquea los 16 anillos orbitales', rewardCoins: 1800, rewardCrystals: 30 },
  { id: 'skill_master_10', name: 'Estratega V5', desc: 'Usa Prisma Δ o Soberano en combate', rewardCoins: 130, rewardCrystals: 3 },
  { id: 'billion_dmg', name: 'Destructor Cósmico', desc: 'Acumula 10,000,000 daño total', rewardCoins: 750, rewardCrystals: 15 },
  { id: 'blade_god_26', name: 'Arsenal Supremo V5', desc: 'Desbloquea los 26 Spins disponibles', rewardCoins: 2000, rewardCrystals: 35 },
  { id: 'relic_30', name: 'Coleccionista Mítico', desc: 'Desbloquea 18 o más Reliquias', rewardCoins: 850, rewardCrystals: 16 },
  { id: 'drone_10', name: 'Enjambre Orbital', desc: 'Desbloquea los 10 Drones Compañeros', rewardCoins: 950, rewardCrystals: 18 },
  { id: 'world_10', name: 'Viajero Multiverso', desc: 'Combate con 10 habilidades o Cénit V5', rewardCoins: 280, rewardCrystals: 6 },
  { id: 'v5_legend', name: 'Leyenda Pusiese V5', desc: 'Alcanza Ascensión 2+ y Nivel Piloto 15+', rewardCoins: 1350, rewardCrystals: 22 },
  { id: 'everest_story_10', name: 'Forja Celestial', desc: 'Completa el Capítulo 50 del Modo Historia', rewardCoins: 1400, rewardCrystals: 26 },
  { id: 'everest_story_12', name: 'Conquistador Everest', desc: 'Completa los 60 capítulos de Historia', rewardCoins: 2800, rewardCrystals: 45 },
  { id: 'zenith_clear', name: 'Dios del Cénit', desc: 'Supera una fase en dificultad Cénit Infinito', rewardCoins: 3500, rewardCrystals: 55 },
  { id: 'blade_god_36', name: 'Arsenal Everest 36', desc: 'Desbloquea los 36 Spins disponibles', rewardCoins: 4200, rewardCrystals: 60 },
  { id: 'relic_42', name: 'Guardia de 42 Reliquias', desc: 'Desbloquea 28 o más Reliquias', rewardCoins: 1900, rewardCrystals: 32 },
  { id: 'drone_16', name: 'Armada Everest 16', desc: 'Desbloquea los 16 Drones Compañeros', rewardCoins: 2200, rewardCrystals: 38 },
  { id: 'synergy_30', name: 'Maestro de Sinergias', desc: 'Activa 4 o más sinergias de anillos a la vez', rewardCoins: 1600, rewardCrystals: 28 },
  { id: 'everest_streak_100', name: 'Racha Everest', desc: 'Consigue una racha de 100 bajas seguidas', rewardCoins: 1200, rewardCrystals: 24 },
  { id: 'everest_titan_kills', name: 'Matatitanes V7', desc: 'Derrota 50 jefes en total', rewardCoins: 2400, rewardCrystals: 40 },
  { id: 'everest_legend_v7', name: 'Leyenda Everest V7', desc: 'Alcanza Ascensión 4+ y Nivel Piloto 25+', rewardCoins: 3200, rewardCrystals: 50 },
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
  { type: 'twin', name: 'Gemelo Cuántico', role: 'Veloz', tip: 'Cambia de carril rápido; usa Tormenta o Eléctrica.', color: '#22d3ee' },
  { type: 'colossus', name: 'Coloso Blindado', role: 'Élite pesado', tip: 'Gran resistencia y escudo; suelta cristales extra.', color: '#f97316' },
  { type: 'bomber', name: 'Bombardero', role: 'Artillería', tip: 'Lanza disparos explosivos desde el borde.', color: '#f43f5e' },
  { type: 'juggernaut', name: 'Juggernaut V5', role: 'Acorazado+', tip: 'Coloso Imposible con gran escudo y embestida.', color: '#dc2626' },
  { type: 'phantom_ace', name: 'As Fantasma', role: 'Asalto+', tip: 'Parpadea e intenta flanquear rápido; usa Crio.', color: '#a78bfa' },
  { type: 'void_leech', name: 'Sanguijuela Vacío', role: 'Drenaje', tip: 'Drena velocidad si se pega; usa Pulso o Guja.', color: '#f472b6' },
  { type: 'prism_knight', name: 'Caballero Prisma', role: 'Élite V5', tip: 'Refleja disparos y protege aliados; rompe su escudo.', color: '#67e8f9' },
  { type: 'boss', name: 'Jefes V7', role: 'Amenaza', tip: '22 jefes únicos hasta Dios Everest Ω V7.', color: '#f43f5e' },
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

export const SKILL_ORDER: SkillId[] = [
  'pulse',
  'overdrive',
  'storm',
  'vault',
  'blackhole',
  'laser',
  'chrono',
  'meteor',
  'prismbeam',
  'overlord',
];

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
  blackhole: {
    id: 'blackhole',
    name: 'Vórtice',
    short: 'GRAV',
    keyHint: '5',
    cooldown: 12,
    duration: 3.8,
    accent: '#a855f7',
    bgActive: 'rgba(168, 85, 247, 0.26)',
    border: '#c084fc',
    desc: 'Pozo gravitacional que atrae y aplasta enemigos',
  },
  laser: {
    id: 'laser',
    name: 'Láser Ω',
    short: 'RAYO',
    keyHint: '6',
    cooldown: 8,
    duration: 0.9,
    accent: '#22d3ee',
    bgActive: 'rgba(34, 211, 238, 0.26)',
    border: '#67e8f9',
    desc: '6 hiper-rayos perforantes que queman toda la arena',
  },
  chrono: {
    id: 'chrono',
    name: 'Estasis',
    short: 'CRONO',
    keyHint: '7',
    cooldown: 14,
    duration: 3.2,
    accent: '#818cf8',
    bgActive: 'rgba(129, 140, 248, 0.26)',
    border: '#a5b4fc',
    desc: 'Congela enemigos y borra proyectiles +55% giro',
  },
  meteor: {
    id: 'meteor',
    name: 'Meteoro',
    short: 'IMPACTO',
    keyHint: '8',
    cooldown: 11,
    duration: 1.4,
    accent: '#fb923c',
    bgActive: 'rgba(251, 146, 60, 0.26)',
    border: '#fdba74',
    desc: '6 meteoros orbitales sobre los enemigos más fuertes',
  },
  prismbeam: {
    id: 'prismbeam',
    name: 'Prisma Δ',
    short: 'PRISMA',
    keyHint: '9',
    cooldown: 13,
    duration: 1.6,
    accent: '#e879f9',
    bgActive: 'rgba(232, 121, 249, 0.28)',
    border: '#f0abfc',
    desc: '8 haces arcoíris que queman, congelan y rompen escudos',
  },
  overlord: {
    id: 'overlord',
    name: 'Soberano',
    short: 'GIGANTE',
    keyHint: '0',
    cooldown: 16,
    duration: 4.5,
    accent: '#fde047',
    bgActive: 'rgba(253, 224, 71, 0.26)',
    border: '#fef08a',
    desc: '+32% tamaño de anillos, +45% velocidad y onda expansiva',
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
  singularity: {
    id: 'singularity',
    name: 'Singularidad Vacía',
    desc: 'Implosión gravitacional + descarga láser masiva',
    color: '#c084fc',
  },
  cataclysm: {
    id: 'cataclysm',
    name: 'Cataclismo Solar',
    desc: 'Lluvia de 10 meteoros + tormenta de cuchillas',
    color: '#fb923c',
  },
  timelock: {
    id: 'timelock',
    name: 'Bloqueo Temporal',
    desc: 'Estasis total +3 Escudo y -35% enfriamiento global',
    color: '#818cf8',
  },
  apocalypse: {
    id: 'apocalypse',
    name: 'Apocalipsis Prisma',
    desc: '12 meteoros prismáticos + 10 láseres arcoíris totales',
    color: '#e879f9',
  },
  genesis: {
    id: 'genesis',
    name: 'Génesis Soberano',
    desc: 'Cura +1 ♥, +3 Escudos, -45% cooldowns y nova dorada',
    color: '#fde047',
  },
};

export function resolveSynergy(a: SkillId, b: SkillId): SynergyId | null {
  if (a === b) return null;
  const pair = [a, b].sort().join('+');
  if (pair === 'overdrive+storm' || pair === 'pulse+storm') return 'tornado';
  if (pair === 'overdrive+pulse' || pair === 'overdrive+vault' || pair === 'laser+overdrive') return 'nova';
  if (pair === 'pulse+vault' || pair === 'storm+vault' || pair === 'chrono+pulse') return 'fracture';
  if (pair === 'blackhole+laser' || pair === 'blackhole+pulse' || pair === 'blackhole+overdrive' || pair === 'laser+pulse')
    return 'singularity';
  if (pair === 'meteor+storm' || pair === 'meteor+overdrive' || pair === 'laser+meteor' || pair === 'blackhole+meteor')
    return 'cataclysm';
  if (pair === 'chrono+vault' || pair === 'blackhole+chrono' || pair === 'chrono+laser' || pair === 'chrono+storm' || pair === 'chrono+meteor')
    return 'timelock';
  if (
    pair === 'laser+prismbeam' ||
    pair === 'meteor+prismbeam' ||
    pair === 'prismbeam+storm' ||
    pair === 'blackhole+prismbeam' ||
    pair === 'prismbeam+pulse'
  )
    return 'apocalypse';
  if (
    pair === 'overlord+vault' ||
    pair === 'chrono+overlord' ||
    pair === 'overdrive+overlord' ||
    pair === 'blackhole+overlord' ||
    pair === 'overlord+prismbeam' ||
    pair === 'overlord+pulse'
  )
    return 'genesis';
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
  hyper_speed: { id: 'hyper_speed', name: 'Hiper Velocidad', short: 'HIPER', color: '#38bdf8', desc: '+45% velocidad general y +60% oro' },
  double_boss: { id: 'double_boss', name: 'Doble Amenaza', short: 'DOBLE', color: '#f43f5e', desc: '+45% botín y élites de refuerzo frecuentes' },
  neon_storm: { id: 'neon_storm', name: 'Tormenta Neón', short: 'NEÓN', color: '#00ffff', desc: 'Arcos eléctricos periódicos en toda la arena' },
  ultra_greed: { id: 'ultra_greed', name: 'Ultra Codicia', short: 'ORO×2.4', color: '#fde047', desc: '2.4× monedas y mayor probabilidad de cristales' },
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
  'hyper_speed',
  'double_boss',
  'neon_storm',
  'ultra_greed',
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
    desc: 'Expande el radio de corte de todos tus anillos',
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

export const RING_BASE_RADIUS = [42, 47, 52, 57, 62, 67, 72, 77, 83, 88, 94, 99, 104, 110, 115, 120];
export const RING_UNLOCK_COST = [
  0,
  140,
  420,
  1260,
  3780,
  11340,
  34020,
  102060,
  306180,
  918540,
  2755620,
  8266860,
  24800580,
  74401740,
  223205220,
  669615660,
];

export function formatCompactCoins(amount: number): string {
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '')}Bg`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}Mg`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(amount >= 10_000 ? 0 : 1).replace(/\.0$/, '')}Kg`;
  return `${amount}g`;
}

export function getRingArenaRadius(ringIdx: number, rings: RingConfig[], ringSpread = 0.35): number {
  const enabledIndices: number[] = [];
  for (let i = 0; i < rings.length; i++) {
    if (rings[i].enabled) enabledIndices.push(i);
  }
  const activeCount = Math.max(1, enabledIndices.length);
  const spread = Math.max(0, Math.min(1, ringSpread));

  if (activeCount === 1) return 64;

  // spread = 0.0: Mega compacto (tamaño de 1 anillo: r=62..64)
  // spread = 0.35: Compacto equilibrado (12 anillos en espacio de 3: r=55..136)
  // spread = 1.0: Ultra expandido (tamaño de 30 anillos: r=42..270)
  const minOuterR = 64;
  const maxOuterR = 270;
  const minInnerR = 62;
  const maxInnerR = 42;

  const outerR = minOuterR + (maxOuterR - minOuterR) * spread;
  const innerR = minInnerR + (maxInnerR - minInnerR) * spread;

  const pos = enabledIndices.indexOf(ringIdx);
  if (pos >= 0) {
    return innerR + ((outerR - innerR) * pos) / (activeCount - 1);
  }
  return outerR + 10;
}

export function getRingBladeScale(rings: RingConfig[], ringSpread = 0.35): number {
  const activeCount = rings.filter((r) => r.enabled).length;
  const spread = Math.max(0, Math.min(1, ringSpread));
  const compactScale = activeCount <= 3 ? 1 : Math.max(0.42, 1 - (activeCount - 3) * 0.042);
  return compactScale + spread * (0.35 + (activeCount > 6 ? 0.22 : 0.08));
}

export const RING_EXTRA_BLADE_COST = [
  Math.round(55 * LEVEL_COST_MULT),
  Math.round(110 * LEVEL_COST_MULT),
  Math.round(210 * LEVEL_COST_MULT),
  Math.round(360 * LEVEL_COST_MULT),
];

export function getCoreUpgradeCost(level: number): number {
  return Math.round(45 * LEVEL_COST_MULT * Math.pow(1.33, level - 1));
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
    damage: 30,
    speed: 35,
    blades: 75,
    crit: 40,
    regen: 85,
    greed: 45,
  };
  const base = baseMap[kind] ?? 35;
  return Math.round(base * LEVEL_COST_MULT * Math.pow(1.42, level));
}

export const MODE_LABELS: Record<GameMode, { name: string; desc: string }> = {
  campaign: { name: 'Campaña', desc: '70 fases · +11% dificultad por stage · 23 jefes' },
  infinite: { name: 'Infinito', desc: 'Supervivencia continua sin fases ni límite' },
  bossrush: { name: 'Boss Rush', desc: '14 jefes continuos · +cristales y Esencia' },
  daily: { name: 'Diario', desc: 'Reto offline del día con gran recompensa' },
  chaos: { name: 'Caos', desc: 'Eventos Caos en vivo, élites y +45% recompensas' },
  story: { name: 'Historia', desc: '12 Actos · 60 capítulos con diálogos, estrellas y Jefes Everest V7' },
  horde: { name: 'Oleadas', desc: 'Elige 1 Carta Táctica nueva tras cada oleada' },
  rush: { name: 'Contrarreloj', desc: '90s de acción turbo con jefes rápidos y cristales' },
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
  'Arquitecto Crono',
  'Titán Omega',
  'Coloso de Obsidiana',
  'Espectro Infinito',
  'Dios del Vacío Ω',
  'Dragón Celestial',
  'Cromático FNF',
  'Tirano Imposible Ω',
  'Emperador Pusiese V5',
  'Titán del Everest',
  'Guardiana Aurora',
  'Emperador Quásar',
  'Dios Everest Ω V7',
];

export const DEFAULT_RINGS: RingConfig[] = [
  { enabled: true, direction: 'cw', bladeType: 'steel', count: 3, radiusScale: 1 },
  { enabled: false, direction: 'ccw', bladeType: 'ice', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'cw', bladeType: 'saw', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'ccw', bladeType: 'fire', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'cw', bladeType: 'electric', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'ccw', bladeType: 'omega', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'cw', bladeType: 'crystal', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'ccw', bladeType: 'plasma', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'cw', bladeType: 'void', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'ccw', bladeType: 'solar', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'cw', bladeType: 'chrono', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'ccw', bladeType: 'infinity_blade', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'cw', bladeType: 'nova_core', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'ccw', bladeType: 'rift_edge', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'cw', bladeType: 'pulse_glaive', count: 2, radiusScale: 1 },
  { enabled: false, direction: 'ccw', bladeType: 'hyper_zenith', count: 2, radiusScale: 1 },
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
      rewardCoins: 50,
      rewardCrystals: 1,
      claimed: false,
    },
    {
      id: `synergy_${dateKey}`,
      label: seed % 2 === 0 ? 'Activa 2 sinergias de habilidad' : 'Usa 2 veces Sobrecarga Shuttle',
      metric: seed % 2 === 0 ? 'synergies' : 'shuttle',
      target: 2,
      progress: 0,
      rewardCoins: 60,
      rewardCrystals: 2,
      claimed: false,
    },
    {
      id: `crits_${dateKey}`,
      label: `Consigue ${critTarget} golpes críticos`,
      metric: 'crits',
      target: critTarget,
      progress: 0,
      rewardCoins: 45,
      rewardCrystals: 1,
      claimed: false,
    },
  ];
}

export function getDailyStreakReward(day: number): { coins: number; crystals: number } {
  const idx = ((Math.max(1, day) - 1) % 7) + 1;
  return {
    coins: Math.round((50 + idx * 35) * 0.44),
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
    twin: 0,
    colossus: 0,
    bomber: 0,
    juggernaut: 0,
    phantom_ace: 0,
    void_leech: 0,
    prism_knight: 0,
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
    omega_core: 0,
    chrono_matrix: 0,
    story_wisdom: 0,
    drone_command: 0,
    card_master: 0,
    omega_luck: 0,
    shield_regen: 0,
    v5_titan: 0,
    prism_amp: 0,
    impossible_will: 0,
    lucky_spin: 0,
    overlord_aura: 0,
    infinite_greed: 0,
    everest_power: 0,
    zenith_bane: 0,
    aurora_speed: 0,
    quasar_charge: 0,
    obsidian_crit: 0,
    valkyrie_grace: 0,
  };
}

export function createDefaultSave(): SaveData {
  const today = getTodayKey();
  const cloneRings = (rings: RingConfig[]): RingConfig[] => rings.map((r) => ({ ...r }));
  return {
    version: SAVE_VERSION,
    coins: 45,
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
      eclipse: 1,
      gravity: 1,
      chrono: 1,
      omega: 1,
      nova_star: 1,
      blood_scythe: 1,
      quantum_disc: 1,
      infinity_blade: 1,
      nova_core: 1,
      rift_edge: 1,
      pulse_glaive: 1,
      dragon_fang: 1,
      astral_lance: 1,
      hyper_zenith: 1,
      everest_frost: 1,
      titan_hammer: 1,
      aurora_arc: 1,
      monolith_edge: 1,
      supernova_saw: 1,
      quasar_ring: 1,
      valkyrie_spear: 1,
      obsidian_fang: 1,
      nebula_whip: 1,
      zenith_omega: 1,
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
    unlockedDrones: [],
    equippedDrones: [],
    droneLevels: {
      drone_laser: 1,
      drone_frost: 1,
      drone_repair: 1,
      drone_nova: 1,
      drone_vamp: 1,
      drone_gold: 1,
      drone_plasma: 1,
      drone_sniper: 1,
      drone_shield: 1,
      drone_chaos: 1,
      drone_aurora: 1,
      drone_everest: 1,
      drone_quasar: 1,
      drone_valkyrie: 1,
      drone_obsidian: 1,
      drone_zenith: 1,
    },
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
        rings: cloneRings(DEFAULT_RINGS).map((r, i) =>
          i === 0 ? { ...r, enabled: true, bladeType: 'ice', count: 3 } : i === 1 ? { ...r, enabled: true, bladeType: 'fire', count: 2 } : r
        ),
      },
      {
        id: 1,
        name: 'Cazajefes',
        coreSkin: 'solar',
        rotationMode: 'cw',
        rings: cloneRings(DEFAULT_RINGS).map((r, i) =>
          i === 0
            ? { ...r, enabled: true, direction: 'cw', bladeType: 'saw', count: 3 }
            : i === 1
            ? { ...r, enabled: true, direction: 'cw', bladeType: 'plasma', count: 3 }
            : r
        ),
      },
      {
        id: 2,
        name: 'Shuttle',
        coreSkin: 'volt',
        rotationMode: 'counter',
        rings: cloneRings(DEFAULT_RINGS).map((r, i) =>
          i === 0
            ? { ...r, enabled: true, bladeType: 'electric', count: 3 }
            : i === 1
            ? { ...r, enabled: true, bladeType: 'vortex', count: 2 }
            : i === 2
            ? { ...r, enabled: true, bladeType: 'ice', count: 2 }
            : r
        ),
      },
      {
        id: 3,
        name: 'Eclipse',
        coreSkin: 'eclipse_v4',
        rotationMode: 'counter',
        rings: cloneRings(DEFAULT_RINGS).map((r, i) =>
          i === 0
            ? { ...r, enabled: true, bladeType: 'chrono', count: 3 }
            : i === 1
            ? { ...r, enabled: true, bladeType: 'eclipse', count: 3 }
            : i === 2
            ? { ...r, enabled: true, bladeType: 'gravity', count: 2 }
            : r
        ),
      },
      {
        id: 4,
        name: 'Omega',
        coreSkin: 'omega',
        rotationMode: 'counter',
        rings: cloneRings(DEFAULT_RINGS).map((r, i) =>
          i === 0
            ? { ...r, enabled: true, bladeType: 'omega', count: 4 }
            : i === 1
            ? { ...r, enabled: true, bladeType: 'solar', count: 3 }
            : i === 2
            ? { ...r, enabled: true, bladeType: 'void', count: 3 }
            : r
        ),
      },
    ],
    bestStage: { campaign: 1, infinite: 1, bossrush: 1, daily: 1, chaos: 1, story: 1, horde: 1, rush: 1 },
    lastStage: { campaign: 1, infinite: 1, bossrush: 1, daily: 1, chaos: 1, story: 1, horde: 1, rush: 1 },
    bestScore: { campaign: 0, infinite: 0, bossrush: 0, daily: 0, chaos: 0, story: 0, horde: 0, rush: 0 },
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
    totalWheelSpins: 0,
    totalCardsPicked: 0,
    story: {
      unlockedChapter: 1,
      stars: {},
      claimedMilestones: [],
      lastChapter: 1,
    },
    daily: {
      dateKey: today,
      completedChallenge: false,
      streakDays: 0,
      lastClaimDate: '',
      freeWheelDate: '',
      missions: createDailyMissions(today),
    },
    fnfUnlocked: false,
    fnfBestScore: 0,
    settings: {
      muted: false,
      vibration: true,
      trails: true,
      speed: 1,
      graphics: 'standard',
      lang: detectInitialLang(),
      autoSkills: false,
      tutorialSeen: false,
      ringSpread: 0.35,
      showHitboxes: false,
    },
  };
}
