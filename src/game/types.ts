export type GamePhase = 'title' | 'playing' | 'paused' | 'stage_clear' | 'gameover' | 'victory';

export type GameMode = 'campaign' | 'infinite' | 'bossrush' | 'daily' | 'chaos' | 'story' | 'horde' | 'rush';

export type LangCode = 'es' | 'en' | 'pt' | 'fr' | 'de' | 'it' | 'ja' | 'ko' | 'zh' | 'ru';

export type ComboRank = 'C' | 'B' | 'A' | 'S' | 'SS' | 'Ω';

export type DroneId =
  | 'drone_laser'
  | 'drone_frost'
  | 'drone_repair'
  | 'drone_nova'
  | 'drone_vamp'
  | 'drone_gold'
  | 'drone_plasma'
  | 'drone_sniper'
  | 'drone_shield'
  | 'drone_chaos'
  | 'drone_aurora'
  | 'drone_everest'
  | 'drone_quasar'
  | 'drone_valkyrie'
  | 'drone_obsidian'
  | 'drone_zenith';

export type WorldId =
  | 'cryo'
  | 'magma'
  | 'volt'
  | 'eclipse'
  | 'aether'
  | 'abyss'
  | 'chrono_city'
  | 'omega_rift'
  | 'celestial_forge'
  | 'singularity_core';

export type DifficultyId = 'relax' | 'normal' | 'shuttle' | 'chaos' | 'omega' | 'impossible' | 'zenith';

export type GraphicsQuality = 'low' | 'standard' | 'ultra';

export type BladeType =
  | 'steel'
  | 'ice'
  | 'fire'
  | 'electric'
  | 'saw'
  | 'orbit'
  | 'vortex'
  | 'crystal'
  | 'plasma'
  | 'void'
  | 'solar'
  | 'chaos'
  | 'eclipse'
  | 'gravity'
  | 'chrono'
  | 'omega'
  | 'nova_star'
  | 'blood_scythe'
  | 'quantum_disc'
  | 'infinity_blade'
  | 'nova_core'
  | 'rift_edge'
  | 'pulse_glaive'
  | 'dragon_fang'
  | 'astral_lance'
  | 'hyper_zenith'
  | 'everest_frost'
  | 'titan_hammer'
  | 'aurora_arc'
  | 'monolith_edge'
  | 'supernova_saw'
  | 'quasar_ring'
  | 'valkyrie_spear'
  | 'obsidian_fang'
  | 'nebula_whip'
  | 'zenith_omega';

export type RingDirection = 'cw' | 'ccw';

export type SkillId =
  | 'pulse'
  | 'overdrive'
  | 'storm'
  | 'vault'
  | 'blackhole'
  | 'laser'
  | 'chrono'
  | 'meteor'
  | 'prismbeam'
  | 'overlord';

export type SynergyId =
  | 'tornado'
  | 'nova'
  | 'fracture'
  | 'singularity'
  | 'cataclysm'
  | 'timelock'
  | 'apocalypse'
  | 'genesis';

export type RingSynergyId =
  | 'thermal_shock'
  | 'superconductor'
  | 'solar_storm'
  | 'quantum_rift'
  | 'solar_eclipse'
  | 'chaos_convergence'
  | 'frost_saw'
  | 'thunder_vortex'
  | 'event_horizon'
  | 'time_eclipse'
  | 'omega_nova'
  | 'chrono_storm'
  | 'crimson_eclipse'
  | 'quantum_nova'
  | 'infinity_paradox'
  | 'temporal_void'
  | 'cosmic_dragon'
  | 'hyper_eclipse'
  | 'astral_matrix'
  | 'zenith_singularity'
  | 'everest_storm'
  | 'titan_crush'
  | 'supernova_fury'
  | 'valkyrie_blood'
  | 'nebula_zenith'
  | 'glacial_monolith'
  | 'aurora_quasar'
  | 'obsidian_nova'
  | 'titan_valkyrie'
  | 'everest_zenith';

export type EnemyType =
  | 'basic'
  | 'armored'
  | 'sprinter'
  | 'explosive'
  | 'splitter'
  | 'ghost'
  | 'shielder'
  | 'sniper'
  | 'healer'
  | 'parasite'
  | 'teleporter'
  | 'necro'
  | 'magnetar'
  | 'mimic'
  | 'twin'
  | 'colossus'
  | 'bomber'
  | 'juggernaut'
  | 'phantom_ace'
  | 'void_leech'
  | 'prism_knight'
  | 'boss';

export type EliteAffix = 'none' | 'armored' | 'swift' | 'vampiric' | 'explosive';

export type ChaosEventId =
  | 'none'
  | 'meteor_shower'
  | 'golden_tide'
  | 'time_warp'
  | 'total_frenzy'
  | 'shadow_horde'
  | 'chaos_overdrive'
  | 'omega_apocalypse'
  | 'rainbow_frenzy';

export type EnhanceId =
  | 'chaos_edge'
  | 'astral_echo'
  | 'shuttle_battery'
  | 'aether_aegis'
  | 'dark_fortune'
  | 'living_overdrive'
  | 'blade_resonance'
  | 'essence_siphon'
  | 'synergy_forge'
  | 'omega_core'
  | 'chrono_matrix'
  | 'story_wisdom'
  | 'drone_command'
  | 'card_master'
  | 'omega_luck'
  | 'shield_regen'
  | 'v5_titan'
  | 'prism_amp'
  | 'impossible_will'
  | 'lucky_spin'
  | 'overlord_aura'
  | 'infinite_greed'
  | 'everest_power'
  | 'zenith_bane'
  | 'aurora_speed'
  | 'quasar_charge'
  | 'obsidian_crit'
  | 'valkyrie_grace';

export type ModifierId =
  | 'none'
  | 'coin_rain'
  | 'tactical_fog'
  | 'frenzy'
  | 'magnetic_field'
  | 'reverse_gravity'
  | 'total_eclipse'
  | 'overheat'
  | 'blitz'
  | 'elite_rain'
  | 'cosmic_pulse'
  | 'pure_chaos'
  | 'hyper_speed'
  | 'double_boss'
  | 'neon_storm'
  | 'ultra_greed';

export type CoreSkinId =
  | 'glacier'
  | 'solar'
  | 'volt'
  | 'void'
  | 'jade'
  | 'prism'
  | 'obsidian'
  | 'aurora'
  | 'chaos'
  | 'aether'
  | 'omega'
  | 'eclipse_v4'
  | 'chrono_v4'
  | 'nebula'
  | 'crimson_king'
  | 'cyber_neon'
  | 'golden_god'
  | 'infinity_core'
  | 'dragon_gold'
  | 'fnf_funk'
  | 'celestial_v5'
  | 'impossible_red'
  | 'prism_diamond'
  | 'void_king'
  | 'everest_peak'
  | 'aurora_boreal'
  | 'zenith_crown_skin'
  | 'obsidian_eclipse'
  | 'quasar_pulse'
  | 'valkyrie_gold'
  | 'supernova_v7'
  | 'titan_cobalt';

export type RelicId =
  | 'cryo_fang'
  | 'solar_dynamo'
  | 'prism_lens'
  | 'phoenix_seal'
  | 'gold_magnet'
  | 'turbo_gear'
  | 'synergy_charm'
  | 'void_shard'
  | 'chaos_crown'
  | 'vamp_heart'
  | 'time_anchor'
  | 'aether_mirror'
  | 'harmony_core'
  | 'alchemist_orb'
  | 'omega_sigil'
  | 'chrono_heart'
  | 'star_compass'
  | 'gravity_anchor'
  | 'vamp_fang_v4'
  | 'omega_battery'
  | 'lucky_dice'
  | 'giant_ring'
  | 'mirror_shield'
  | 'nova_prism'
  | 'titan_heart'
  | 'void_prism'
  | 'fnf_mic'
  | 'zenith_crown'
  | 'hyper_magnet'
  | 'omega_mirror'
  | 'everest_crest'
  | 'glacier_lens'
  | 'aurora_core'
  | 'titan_gauntlet'
  | 'summit_compass'
  | 'quasar_cell'
  | 'obsidian_tooth'
  | 'nebula_cloak'
  | 'valkyrie_feather'
  | 'monolith_seal'
  | 'zenith_halo'
  | 'everest_heart';

export type TacticalCardId =
  | 'card_omega_dmg'
  | 'card_turbo_spin'
  | 'card_extra_blade'
  | 'card_crit_surge'
  | 'card_aegis_shield'
  | 'card_vamp_touch'
  | 'card_gold_rush'
  | 'card_crystal_rain'
  | 'card_drone_overclock'
  | 'card_cooldown_cut'
  | 'card_chain_bolt'
  | 'card_nova_blast'
  | 'card_v5_frenzy'
  | 'card_hyper_blade'
  | 'card_void_burst'
  | 'card_impossible_guard'
  | 'card_luck_overload'
  | 'card_prism_chain'
  | 'card_everest_shield'
  | 'card_titan_slam'
  | 'card_aurora_zap'
  | 'card_quasar_rush'
  | 'card_zenith_gold'
  | 'card_monolith_reach'
  | 'card_obsidian_exec'
  | 'card_valkyrie_siphon';

export type PickupType =
  | 'nutrient'
  | 'medkit'
  | 'magnet'
  | 'chrono'
  | 'fury'
  | 'haste'
  | 'midas'
  | 'crit_core'
  | 'aegis'
  | 'nuke'
  | 'clone'
  | 'vamp'
  | 'chaos_orb'
  | 'freeze_all';

export interface ActivePowerUps {
  fury: number;
  haste: number;
  midas: number;
  crit_core: number;
  aegis: number;
  chrono: number;
  clone: number;
  vamp: number;
}

export type HazardType = 'ice_portal' | 'fire_rift' | 'tesla_coil';

export type AchievementId =
  | 'first_blood'
  | 'slayer_100'
  | 'slayer_500'
  | 'boss_hunter'
  | 'boss_master'
  | 'synergy_spark'
  | 'shuttle_burst'
  | 'ring_architect'
  | 'streak_25'
  | 'collector_skins'
  | 'relic_seeker'
  | 'shuttle_clear'
  | 'chaos_tamer'
  | 'elite_hunter'
  | 'ascended'
  | 'mimic_caught'
  | 'spin_collector'
  | 'spin_master'
  | 'synergy_architect'
  | 'alchemy_user'
  | 'story_act1'
  | 'story_hero'
  | 'omega_arsenal'
  | 'drone_commander'
  | 'wheel_spinner'
  | 'card_collector'
  | 'mode_horde_10'
  | 'mode_rush_master'
  | 'all_drones_6'
  | 'story_act8'
  | 'pilot_legend'
  | 'infinity_wielder'
  | 'impossible_clear'
  | 'fnf_master'
  | 'ring_god_16'
  | 'skill_master_10'
  | 'billion_dmg'
  | 'blade_god_26'
  | 'relic_30'
  | 'drone_10'
  | 'world_10'
  | 'v5_legend'
  | 'everest_story_10'
  | 'everest_story_12'
  | 'zenith_clear'
  | 'blade_god_36'
  | 'relic_42'
  | 'drone_16'
  | 'synergy_30'
  | 'everest_streak_100'
  | 'everest_titan_kills'
  | 'everest_legend_v7';

export type DailyMissionMetric = 'kills' | 'synergies' | 'shuttle' | 'crits' | 'bosses';

export interface DailyMissionState {
  id: string;
  label: string;
  metric: DailyMissionMetric;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardCrystals: number;
  claimed: boolean;
}

export interface DailyProgress {
  dateKey: string;
  completedChallenge: boolean;
  streakDays: number;
  lastClaimDate: string;
  freeWheelDate: string;
  missions: DailyMissionState[];
}

export interface StoryProgress {
  unlockedChapter: number;
  stars: Record<number, number>;
  claimedMilestones: number[];
  lastChapter: number;
}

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
  rings: RingConfig[];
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
  chaosEssence: number;
  ascensions: number;
  coreLevel: number;
  unlockedBlades: BladeType[];
  bladeLevels: Record<BladeType, number>;
  enhances: Record<EnhanceId, number>;
  rings: RingConfig[];
  rotationMode: 'cw' | 'ccw' | 'counter';
  selectedWorld: WorldId;
  difficulty: DifficultyId;
  selectedSkin: CoreSkinId;
  unlockedSkins: CoreSkinId[];
  unlockedRelics: RelicId[];
  equippedRelics: RelicId[];
  unlockedDrones: DroneId[];
  equippedDrones: DroneId[];
  droneLevels: Record<DroneId, number>;
  unlockedAchievements: AchievementId[];
  claimedAchievements: AchievementId[];
  enemyKillsByType: Record<EnemyType, number>;
  tree: PermanentTreeState;
  presets: BuildPreset[];
  bestStage: Record<GameMode, number>;
  lastStage: Record<GameMode, number>;
  bestScore: Record<GameMode, number>;
  bestStreak: number;
  totalRuns: number;
  totalKills: number;
  totalBosses: number;
  totalElites: number;
  totalChaosEvents: number;
  totalMimics: number;
  totalDamage: number;
  totalTimeSec: number;
  totalSynergies: number;
  totalShuttleBursts: number;
  totalUpgradesPurchased: number;
  totalAlchemyUses: number;
  totalWheelSpins: number;
  totalCardsPicked: number;
  story: StoryProgress;
  daily: DailyProgress;
  fnfUnlocked: boolean;
  fnfBestScore: number;
  settings: {
    muted: boolean;
    vibration: boolean;
    trails: boolean;
    speed: 1 | 1.5 | 2;
    graphics: GraphicsQuality;
    lang: LangCode;
    autoSkills: boolean;
    tutorialSeen: boolean;
    ringSpread: number;
    showHitboxes: boolean;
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
  kind: number;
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
  elitesKilled: number;
  chaosEventsTriggered: number;
  bestStreak: number;
  currentStreak: number;
  synergiesTriggered: number;
  shuttleBurstsUsed: number;
  coinsEarned: number;
  crystalsEarned: number;
  essenceEarned: number;
  elapsedTime: number;
  score: number;
  stageReached: number;
  canContinue: boolean;
  continuesUsed: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  world: WorldId;
  difficulty: DifficultyId;
  stage: number;
  maxCampaignStages: number;
  progress: number;
  killsInStage: number;
  killsTarget: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  shuttleCharge: number; // 0..100
  shuttleActiveLeft: number;
  chaosGauge: number; // 0..100
  activeChaosEvent: ChaosEventId;
  chaosEventLeft: number;
  dashCooldownLeft: number;
  dashCooldownTotal: number;
  chronoLeft: number;
  powerUps: ActivePowerUps;
  stageDifficultyPct: number;
  parasiteAttached: boolean;
  multiplier: number;
  streak: number;
  coins: number;
  runCoins: number;
  crystals: number;
  chaosEssence: number;
  ascensions: number;
  enhances: Record<EnhanceId, number>;
  canAscend: boolean;
  ascendEssenceReward: number;
  maxEquippedRelics: number;
  speed: 1 | 1.5 | 2;
  muted: boolean;
  vibration: boolean;
  trails: boolean;
  graphics: GraphicsQuality;
  lang: LangCode;
  autoSkills: boolean;
  tutorialSeen: boolean;
  ringSpread: number;
  showHitboxes: boolean;
  rank: ComboRank;
  storyChapterId: number;
  rushTimeLeft: number;
  pendingCards: TacticalCardId[];
  activeCards: Record<TacticalCardId, number>;
  wheelFreeReady: boolean;
  pilotLevel: number;
  pilotTitle: string;
  pilotBonusPct: number;
  modifier: ModifierId;
  activeRingSynergies: RingSynergyId[];
  boss: BossHudState | null;
  skills: Record<SkillId, SkillHudState>;
  synergyWindowLeft: number;
  lastSkillId: SkillId | null;
  banner: BannerEvent | null;
  stats: RunStats;
  runUpgrades: RunUpgrades;
  coreLevel: number;
  unlockedBlades: BladeType[];
  bladeLevels: Record<BladeType, number>;
  rings: RingConfig[];
  rotationMode: 'cw' | 'ccw' | 'counter';
  selectedSkin: CoreSkinId;
  unlockedSkins: CoreSkinId[];
  unlockedRelics: RelicId[];
  equippedRelics: RelicId[];
  unlockedDrones: DroneId[];
  equippedDrones: DroneId[];
  droneLevels: Record<DroneId, number>;
  unlockedAchievements: AchievementId[];
  claimedAchievements: AchievementId[];
  enemyKillsByType: Record<EnemyType, number>;
  tree: PermanentTreeState;
  presets: BuildPreset[];
  bestStage: Record<GameMode, number>;
  lastStage: Record<GameMode, number>;
  bestScore: Record<GameMode, number>;
  lifetime: {
    bestStreak: number;
    totalRuns: number;
    totalKills: number;
    totalBosses: number;
    totalElites: number;
    totalChaosEvents: number;
    totalMimics: number;
    totalDamage: number;
    totalTimeSec: number;
    totalSynergies: number;
    totalShuttleBursts: number;
    totalAlchemyUses: number;
    totalWheelSpins: number;
    totalCardsPicked: number;
  };
  story: StoryProgress;
  daily: DailyProgress;
  continueCost: number;
  totalUpgrades: number;
  bonusHeartsFromUpgrades: number;
  upgradesPerHeart: number;
  regenInterval: number;
  regenTimer: number;
  phoenixAvailable: boolean;
  unclaimedCount: number;
  fnfUnlocked: boolean;
  fnfBestScore: number;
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
  shieldHp: number;
  maxShieldHp: number;
  actionTimer: number;
  telegraphTimer: number;
  aimAngle: number;
  attachedToCore: boolean;
  isSplitChild: boolean;
  isElite: boolean;
  eliteAffix: EliteAffix;
  bossKind: number;
  bossPhase: number;
  bossActionTimer: number;
  bossTelegraphTimer: number;
  bossTelegraphType: 'none' | 'slam' | 'dash' | 'summon' | 'barrage' | 'meteor' | 'spiral';
  bossDashAngle: number;
  bossDashingTimer: number;
  lastBladeHitMap: Record<string, number>;
  squash: number;
  wobbleSeed: number;
}

export interface PickupEntity {
  active: boolean;
  type: PickupType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  bobPhase: number;
}

export interface ArenaHazard {
  active: boolean;
  type: HazardType;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  tickAccum: number;
}

export interface MeteorStrike {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  timer: number;
  duration: number;
  damage: number;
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
  kind: 'visual' | 'pulse' | 'explosion' | 'nova' | 'fracture' | 'heal' | 'shuttle';
  hitIds: number[];
}
