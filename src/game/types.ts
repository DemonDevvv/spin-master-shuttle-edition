export type GamePhase = 'title' | 'playing' | 'paused' | 'stage_clear' | 'gameover' | 'victory';

export type GameMode = 'campaign' | 'infinite' | 'bossrush';

export type BladeType = 'steel' | 'ice' | 'fire' | 'electric' | 'saw' | 'orbit';

export type RingDirection = 'cw' | 'ccw';

export type SkillId = 'pulse' | 'overdrive' | 'storm' | 'vault';

export type SynergyId = 'tornado' | 'nova' | 'fracture';

export type EnemyType = 'basic' | 'armored' | 'sprinter' | 'explosive' | 'splitter' | 'ghost' | 'boss';

export type ModifierId = 'none' | 'coin_rain' | 'tactical_fog' | 'frenzy' | 'magnetic_field' | 'reverse_gravity';

export type CoreSkinId = 'glacier' | 'solar' | 'volt' | 'void' | 'jade' | 'prism';

export interface RingConfig {
  enabled: boolean;
  direction: RingDirection;
  bladeType: BladeType;
  count: number;
  radiusScale: number;
}

export interface BuildPreset {
  id: number;
  name: string;
  coreSkin: CoreSkinId;
  rings: [RingConfig, RingConfig, RingConfig];
  rotationMode: 'cw' | 'ccw' | 'counter';
}

export type PermNodeId =
  | 'core_power'
  | 'blade_speed'
  | 'crit_matrix'
  | 'coin_magnet'
  | 'cooldown_sync'
  | 'hull_vitality'
  | 'heart_regen'
  | 'synergy_amp'
  | 'elemental_mastery';

export interface PermanentTreeState {
  core_power: number;
  blade_speed: number;
  crit_matrix: number;
  coin_magnet: number;
  cooldown_sync: number;
  hull_vitality: number;
  heart_regen: number;
  synergy_amp: number;
  elemental_mastery: number;
}

export interface SaveData {
  version: number;
  coins: number;
  crystals: number;
  coreLevel: number;
  bladeLevels: Record<BladeType, number>;
  rings: [RingConfig, RingConfig, RingConfig];
  rotationMode: 'cw' | 'ccw' | 'counter';
  selectedSkin: CoreSkinId;
  unlockedSkins: CoreSkinId[];
  tree: PermanentTreeState;
  presets: [BuildPreset, BuildPreset, BuildPreset];
  bestStage: Record<GameMode, number>;
  lastStage: Record<GameMode, number>;
  bestScore: Record<GameMode, number>;
  bestStreak: number;
  totalKills: number;
  totalBosses: number;
  totalUpgradesPurchased: number;
  settings: {
    muted: boolean;
    vibration: boolean;
    trails: boolean;
    speed: 1 | 1.5 | 2;
  };
}

export interface RunUpgrades {
  damage: number;
  speed: number;
  blades: number;
  crit: number;
  regen: number;
  greed: number;
}

export interface SkillHudState {
  id: SkillId;
  cooldownLeft: number;
  cooldownTotal: number;
  activeLeft: number;
  activeTotal: number;
  triggerSeq: number;
}

export interface BossHudState {
  name: string;
  hp: number;
  maxHp: number;
  stage: number;
  phase: number;
}

export interface BannerEvent {
  id: number;
  title: string;
  subtitle: string;
  tone: 'cyan' | 'amber' | 'rose' | 'emerald' | 'violet';
}

export interface RunStats {
  damageDealt: number;
  dps: number;
  crits: number;
  kills: number;
  bossesKilled: number;
  bestStreak: number;
  currentStreak: number;
  synergiesTriggered: number;
  coinsEarned: number;
  crystalsEarned: number;
  elapsedTime: number;
  score: number;
  stageReached: number;
  canContinue: boolean;
  continuesUsed: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  stage: number;
  progress: number; // 0..1
  killsInStage: number;
  killsTarget: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  multiplier: number;
  streak: number;
  coins: number;
  runCoins: number;
  crystals: number;
  speed: 1 | 1.5 | 2;
  muted: boolean;
  vibration: boolean;
  trails: boolean;
  modifier: ModifierId;
  boss: BossHudState | null;
  skills: Record<SkillId, SkillHudState>;
  synergyWindowLeft: number;
  lastSkillId: SkillId | null;
  banner: BannerEvent | null;
  stats: RunStats;
  runUpgrades: RunUpgrades;
  coreLevel: number;
  bladeLevels: Record<BladeType, number>;
  rings: [RingConfig, RingConfig, RingConfig];
  rotationMode: 'cw' | 'ccw' | 'counter';
  selectedSkin: CoreSkinId;
  unlockedSkins: CoreSkinId[];
  tree: PermanentTreeState;
  presets: [BuildPreset, BuildPreset, BuildPreset];
  bestStage: Record<GameMode, number>;
  lastStage: Record<GameMode, number>;
  bestScore: Record<GameMode, number>;
  continueCost: number;
  totalUpgrades: number;
  bonusHeartsFromUpgrades: number;
  upgradesPerHeart: number;
  regenInterval: number;
  regenTimer: number;
}

export interface EnemyEntity {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  reward: number;
  angle: number;
  spin: number;
  hitFlash: number;
  slowTimer: number;
  burnTimer: number;
  burnDps: number;
  burnTickAccum: number;
  freezeTimer: number;
  ghostTimer: number;
  ghostAlpha: number;
  isSplitChild: boolean;
  bossPhase: number;
  bossActionTimer: number;
  bossTelegraphTimer: number;
  bossTelegraphType: 'none' | 'slam' | 'dash' | 'summon' | 'barrage';
  bossDashAngle: number;
  bossDashingTimer: number;
  lastBladeHitMap: Record<string, number>;
  squash: number;
  wobbleSeed: number;
}

export interface EnemyProjectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface PhantomBlade {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  damage: number;
  color: string;
  life: number;
  pierce: number;
  hitIds: number[];
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  drag: number;
  shape: 'dot' | 'spark' | 'shard' | 'ring';
  angle: number;
  spin: number;
}

export interface CoinDrop {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  isCrystal: boolean;
  life: number;
  magnetized: boolean;
  bobPhase: number;
}

export interface FloatingNumber {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  isCrit: boolean;
}

export interface LightningArc {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ShockwaveRing {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  lineWidth: number;
  life: number;
  maxLife: number;
  damage: number;
  kind: 'visual' | 'pulse' | 'explosion' | 'nova' | 'fracture';
  hitIds: number[];
}
