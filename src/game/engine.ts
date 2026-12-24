import { audio } from './audio';
import {
  ACHIEVEMENT_DEFS,
  ALCHEMY_ESSENCE_GAIN,
  ARENA_H,
  ARENA_W,
  BASE_HEART_REGEN_SEC,
  BLADE_DEFS,
  BLADE_ORDER,
  BOSS_NAMES,
  BOSS_RUSH_COIN_MULT,
  CAMPAIGN_ECONOMY_SCALE,
  canAscend,
  CHAOS_EVENT_DEFS,
  CHAOS_EVENT_ORDER,
  CORE_RADIUS,
  CORE_X,
  CORE_Y,
  createDailyMissions,
  createEmptyActiveCards,
  DASH_COOLDOWN_SEC,
  detectRingSynergies,
  DIFFICULTY_DEFS,
  DRONE_DEFS,
  ENHANCE_DEFS,
  getAlchemyCost,
  getAscensionEssenceReward,
  getAscensionMultiplier,
  getBladeUpgradeCost,
  getComboRank,
  getComboRankBonus,
  getCoreUpgradeCost,
  getDailyStreakReward,
  getDroneUpgradeCost,
  getEnhanceCost,
  getPermNodeCost,
  getPilotInfo,
  getRingArenaRadius,
  getRingBladeScale,
  getRunUpgradeCost,
  getTodayKey,
  MAX_CAMPAIGN_STAGES,
  MAX_EQUIPPED_DRONES,
  MAX_EQUIPPED_RELICS,
  MAX_RINGS,
  MODIFIER_DEFS,
  MODIFIER_ROTATION,
  PERM_NODES,
  RELIC_DEFS,
  RELIC_ORDER,
  resolveSynergy,
  RING_EXTRA_BLADE_COST,
  RING_SYNERGY_DEFS,
  RING_SYNERGY_ORDER,
  RING_SYNERGY_PAIRS,
  RING_UNLOCK_COST,
  SHUTTLE_BURST_DURATION,
  SKILL_DEFS,
  SKILL_ORDER,
  SKIN_DEFS,
  STAGE_DIFFICULTY_STEP,
  STARTER_BLADES,
  SYNERGY_DEFS,
  TACTICAL_CARD_DEFS,
  TACTICAL_CARD_ORDER,
  UPGRADES_PER_HEART,
  WHEEL_SPIN_COST,
  WHEEL_WEDGES,
  WheelWedgeDef,
  WORLD_DEFS,
} from './config';
import { getStoryChapter, STORY_CHAPTERS, STORY_MILESTONES } from './story';
import { ObjectPools } from './pools';
import { exportSaveJson, importSaveJson, loadSaveData, persistSaveData, wipeAllSaveData } from './storage';
import {
  AchievementId,
  BannerEvent,
  BladeType,
  ChaosEventId,
  CoreSkinId,
  DailyMissionMetric,
  DifficultyId,
  DroneId,
  EliteAffix,
  EnemyEntity,
  EnemyType,
  EnhanceId,
  GameMode,
  GamePhase,
  GraphicsQuality,
  HudSnapshot,
  LangCode,
  ModifierId,
  PermNodeId,
  PickupType,
  RelicId,
  RingConfig,
  RingSynergyId,
  RunStats,
  RunUpgrades,
  SaveData,
  SkillHudState,
  SkillId,
  SynergyId,
  TacticalCardId,
  WorldId,
} from './types';

const MAX_ACTIVE_ENEMIES = 72;

interface BladeHitPoint {
  x: number;
  y: number;
  angle: number;
  type: BladeType;
  ringIdx: number;
  bladeIdx: number;
  radius: number;
  reach: number;
  thickness: number;
  tipX: number;
  tipY: number;
  tailX: number;
  tailY: number;
  dmg: number;
  key: string;
}

function distSqToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) {
    const d0x = px - x1;
    const d0y = py - y1;
    return d0x * d0x + d0y * d0y;
  }
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  const dpx = px - projX;
  const dpy = py - projY;
  return dpx * dpx + dpy * dpy;
}

export class SpinMasterEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snap: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudEmitAccum = 0;
  private resizeObserver: ResizeObserver | null = null;
  private dpr = 1;
  private viewW = ARENA_W;
  private viewH = ARENA_H;
  private arenaScale = 1;
  private offsetX = 0;
  private offsetY = 0;

  private pools = new ObjectPools();
  private save: SaveData;

  private phase: GamePhase = 'title';
  private mode: GameMode = 'campaign';
  private stage = 1;
  private killsInStage = 0;
  private killsTarget = 18;
  private hp = 5;
  private maxHp = 5;
  private shieldHp = 0;
  private multiplier = 1;
  private streakTimer = 0;
  private modifier: ModifierId = 'none';
  private modifierSpawnAccum = 0;

  private playerX = CORE_X;
  private playerY = CORE_Y;
  private targetX = CORE_X;
  private targetY = CORE_Y;
  private playerVx = 0;
  private playerVy = 0;
  private isDragging = false;
  private dragPointerId: number | null = null;
  private dragStartPx = 0;
  private dragStartPy = 0;
  private dragStartCoreX = CORE_X;
  private dragStartCoreY = CORE_Y;
  private dragMovedDist = 0;
  private heldKeys = new Set<string>();

  private coreAngle = 0;
  private corePulse = 0;
  private coreHitFlash = 0;
  private coreSquash = 0;
  private ringAngles = new Array<number>(MAX_RINGS).fill(0);
  private ringTrailAngles: number[][] = Array.from({ length: MAX_RINGS }, () => []);

  private enemies: EnemyEntity[] = [];
  private nextEnemyId = 1;
  private spawnTimer = 0.6;
  private bossSpawnedInStage = false;
  private infiniteModTimer = 0;
  private nextInfiniteBossKills = 40;
  private nextInfiniteCrystalKills = 30;
  private tornadoTimer = 0;
  private stormSpawnAccum = 0;

  // ULTRA V2 & V3 Chaos and Enhances state
  private shuttleCharge = 0;
  private shuttleActiveLeft = 0;
  private shuttleTickAccum = 0;
  private chaosGauge = 0;
  private activeChaosEvent: ChaosEventId = 'none';
  private chaosEventLeft = 0;
  private chaosEventTickAccum = 0;
  private chaosHitCounter = 0;
  private dashCooldownLeft = 0;
  private dashInvulnLeft = 0;
  private chronoLeft = 0;
  private furyLeft = 0;
  private hasteLeft = 0;
  private midasLeft = 0;
  private critCoreLeft = 0;
  private aegisLeft = 0;
  private cloneLeft = 0;
  private vampLeft = 0;
  private vampKillAccum = 0;
  private relicVampAccum = 0;
  private pickupSpawnTimer = 11;
  private hazardSpawnTimer = 9;
  private phoenixUsed = false;
  private renderedWorld: WorldId = 'cryo';
  // V4.0 Omega Saga state
  private storyChapterId = 1;
  private chronoHeartCd = 0;
  private omegaHitCounter = 0;
  private droneTimers: Record<DroneId, number> = {
    drone_laser: 0,
    drone_frost: 0,
    drone_repair: 0,
    drone_nova: 1.4,
    drone_vamp: 1.2,
    drone_gold: 1.5,
    drone_plasma: 0.8,
    drone_sniper: 1.3,
    drone_shield: 6.0,
    drone_chaos: 1.1,
    drone_aurora: 1.0,
    drone_everest: 1.5,
    drone_quasar: 0.9,
    drone_valkyrie: 1.2,
    drone_obsidian: 1.3,
    drone_zenith: 0.8,
  };
  private lastTapTime = 0;
  // V4.0 Ultra Mega Plus state
  private rushTimeLeft = 90;
  private rushBossKills = 20;
  private pendingCards: TacticalCardId[] = [];
  private activeCards: Record<TacticalCardId, number> = createEmptyActiveCards();
  private cardVampKills = 0;
  private cardNovaHits = 0;
  private bloodScytheHits = 0;
  private novaStarHits = 0;
  private novaCoreHits = 0;
  private supernovaSawHits = 0;
  private valkyrieSiphonKills = 0;
  private valkyrieRelicKills = 0;
  private lowHpHeartbeatTimer = 0;
  private vampFangKills = 0;
  private shieldRegenAccum = 0;
  private neonStormAccum = 0;
  private autoSkillTimer = 0.35;
  private allyMeteors: { x: number; y: number; radius: number; timer: number; duration: number; damage: number }[] = [];
  private laserBeams: { angle: number; life: number; maxLife: number; color: string; width: number }[] = [];
  private blackholeTickAccum = 0;

  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private worldTime = 0;
  private ambientStars: { x: number; y: number; s: number; a: number; v: number }[] = [];

  private skills: Record<SkillId, SkillHudState> = {
    pulse: { id: 'pulse', cooldownLeft: 0, cooldownTotal: 1, activeLeft: 0, activeTotal: 0.35, triggerSeq: 0 },
    overdrive: { id: 'overdrive', cooldownLeft: 0, cooldownTotal: 5, activeLeft: 0, activeTotal: 3.2, triggerSeq: 0 },
    storm: { id: 'storm', cooldownLeft: 0, cooldownTotal: 9, activeLeft: 0, activeTotal: 2.8, triggerSeq: 0 },
    vault: { id: 'vault', cooldownLeft: 0, cooldownTotal: 10, activeLeft: 0, activeTotal: 4.0, triggerSeq: 0 },
    blackhole: { id: 'blackhole', cooldownLeft: 0, cooldownTotal: 12, activeLeft: 0, activeTotal: 3.8, triggerSeq: 0 },
    laser: { id: 'laser', cooldownLeft: 0, cooldownTotal: 8, activeLeft: 0, activeTotal: 0.9, triggerSeq: 0 },
    chrono: { id: 'chrono', cooldownLeft: 0, cooldownTotal: 14, activeLeft: 0, activeTotal: 3.2, triggerSeq: 0 },
    meteor: { id: 'meteor', cooldownLeft: 0, cooldownTotal: 11, activeLeft: 0, activeTotal: 1.4, triggerSeq: 0 },
    prismbeam: { id: 'prismbeam', cooldownLeft: 0, cooldownTotal: 13, activeLeft: 0, activeTotal: 1.6, triggerSeq: 0 },
    overlord: { id: 'overlord', cooldownLeft: 0, cooldownTotal: 16, activeLeft: 0, activeTotal: 4.5, triggerSeq: 0 },
  };
  private lastSkillId: SkillId | null = null;
  private synergyWindowLeft = 0;

  private runUpgrades: RunUpgrades = {
    damage: 0,
    speed: 0,
    blades: 0,
    crit: 0,
    regen: 0,
    greed: 0,
  };
  private regenAccum = 0;
  private runCoins = 0;

  private stats: RunStats = this.createEmptyStats();
  private banner: BannerEvent | null = null;
  private bannerSeq = 1;
  private bannerTimer = 0;

  // Attract-mode target orbs for lively Title screen
  private demoOrbs: { angle: number; dist: number; hp: number; maxHp: number; color: string; r: number }[] = [];

  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private boundVisibilityChange: () => void;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Could not initialize 2D context');
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;

    this.save = loadSaveData();
    audio.setMuted(this.save.settings.muted);

    this.initAmbientStars();
    this.initDemoOrbs();
    this.buildBackgroundTexture();

    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundPointerUp = this.handlePointerUp.bind(this);
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = () => {
      this.heldKeys.clear();
      this.isDragging = false;
      this.dragPointerId = null;
    };
    this.boundVisibilityChange = () => {
      if (document.hidden) {
        this.heldKeys.clear();
        this.isDragging = false;
        this.dragPointerId = null;
        if (this.rafId !== null) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
        this.lastTimestamp = performance.now();
        return;
      }
      // Reset the clock so returning from another app never simulates a giant frame.
      this.lastTimestamp = performance.now();
      this.startLoop();
    };
    this.canvas.addEventListener('pointerdown', this.boundPointerDown);
    this.canvas.addEventListener('pointermove', this.boundPointerMove);
    this.canvas.addEventListener('pointerup', this.boundPointerUp);
    this.canvas.addEventListener('pointercancel', this.boundPointerUp);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    document.addEventListener('visibilitychange', this.boundVisibilityChange);

    this.handleResize();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      if (this.canvas.parentElement) {
        this.resizeObserver.observe(this.canvas.parentElement);
      }
    } else {
      window.addEventListener('resize', () => this.handleResize());
    }

    this.emitHud();
    this.startLoop();
  }

  private initAmbientStars(): void {
    this.ambientStars = [];
    for (let i = 0; i < 36; i++) {
      this.ambientStars.push({
        x: Math.random() * ARENA_W,
        y: Math.random() * ARENA_H,
        s: 0.9 + Math.random() * 1.8,
        a: 0.14 + Math.random() * 0.34,
        v: 6 + Math.random() * 14,
      });
    }
  }

  private initDemoOrbs(): void {
    this.demoOrbs = [
      { angle: 0.2, dist: 148, hp: 40, maxHp: 40, color: '#38bdf8', r: 16 },
      { angle: 2.1, dist: 165, hp: 65, maxHp: 65, color: '#fb923c', r: 18 },
      { angle: 4.0, dist: 138, hp: 50, maxHp: 50, color: '#a78bfa', r: 16 },
    ];
  }

  private createEmptyStats(): RunStats {
    return {
      damageDealt: 0,
      dps: 0,
      crits: 0,
      kills: 0,
      bossesKilled: 0,
      elitesKilled: 0,
      chaosEventsTriggered: 0,
      bestStreak: 0,
      currentStreak: 0,
      synergiesTriggered: 0,
      shuttleBurstsUsed: 0,
      coinsEarned: 0,
      crystalsEarned: 0,
      essenceEarned: 0,
      elapsedTime: 0,
      score: 0,
      stageReached: 1,
      canContinue: true,
      continuesUsed: 0,
    };
  }

  destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
    this.canvas.removeEventListener('pointermove', this.boundPointerMove);
    this.canvas.removeEventListener('pointerup', this.boundPointerUp);
    this.canvas.removeEventListener('pointercancel', this.boundPointerUp);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    document.removeEventListener('visibilitychange', this.boundVisibilityChange);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  private handleResize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(300, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = w;
    this.viewH = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);

    const scaleX = w / ARENA_W;
    const scaleY = h / ARENA_H;
    this.arenaScale = Math.min(scaleX, scaleY);
    this.offsetX = (w - ARENA_W * this.arenaScale) * 0.5;
    this.offsetY = (h - ARENA_H * this.arenaScale) * 0.5;
  }

  private startLoop(): void {
    if (document.hidden || this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      if (document.hidden) {
        this.rafId = null;
        return;
      }
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const clampedDt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.update(clampedDt);
      this.render();

      this.hudEmitAccum += clampedDt;
      if (this.hudEmitAccum >= 0.065) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  // ---------- Input Handlers ----------

  private toArenaCoords(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.offsetX) / this.arenaScale,
      y: (clientY - rect.top - this.offsetY) / this.arenaScale,
    };
  }

  private clampPlayerX(x: number): number {
    return Math.max(50, Math.min(ARENA_W - 50, x));
  }

  private clampPlayerY(y: number): number {
    return Math.max(142, Math.min(ARENA_H - 160, y));
  }

  private handlePointerDown(e: PointerEvent): void {
    audio.unlock();
    if (this.phase !== 'playing') return;
    const { x: ax, y: ay } = this.toArenaCoords(e.clientX, e.clientY);

    // Begin silky-smooth relative finger/mouse drag from anywhere on canvas
    this.isDragging = true;
    this.dragPointerId = e.pointerId;
    this.dragStartPx = ax;
    this.dragStartPy = ay;
    this.dragStartCoreX = this.playerX;
    this.dragStartCoreY = this.playerY;
    this.dragMovedDist = 0;
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore unsupported capture
    }

    // Also pull coins near initial touch immediately
    for (const c of this.pools.coins) {
      if (!c.active) continue;
      if (Math.hypot(c.x - ax, c.y - ay) < 58) {
        c.magnetized = true;
      }
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.isDragging || this.dragPointerId !== e.pointerId || this.phase !== 'playing') return;
    const { x: ax, y: ay } = this.toArenaCoords(e.clientX, e.clientY);
    const dx = ax - this.dragStartPx;
    const dy = ay - this.dragStartPy;
    this.dragMovedDist = Math.max(this.dragMovedDist, Math.hypot(dx, dy));
    this.targetX = this.clampPlayerX(this.dragStartCoreX + dx);
    this.targetY = this.clampPlayerY(this.dragStartCoreY + dy);
  }

  private handlePointerUp(e: PointerEvent): void {
    if (this.dragPointerId !== e.pointerId) return;
    const wasTap = this.dragMovedDist < 10;
    const { x: ax, y: ay } = this.toArenaCoords(e.clientX, e.clientY);
    this.isDragging = false;
    this.dragPointerId = null;
    try {
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    if (!wasTap || this.phase !== 'playing') return;

    // Double-tap anywhere triggers quick Tactical Dash toward tap location
    const nowMs = performance.now();
    if (nowMs - this.lastTapTime < 260) {
      this.lastTapTime = 0;
      const dx = ax - this.playerX;
      const dy = ay - this.playerY;
      this.triggerDash(dx, dy);
      return;
    }
    this.lastTapTime = nowMs;

    // Quick tap triggers tactile zap on nearest enemy or subtle ripple
    let closest: EnemyEntity | null = null;
    let bestDist = 56;
    for (const en of this.enemies) {
      const d = Math.hypot(en.x - ax, en.y - ay);
      if (d < en.radius + bestDist) {
        bestDist = d;
        closest = en;
      }
    }

    if (closest) {
      const tapDmg = Math.max(6, Math.round(this.getBaseBladeDamage('steel') * 0.42));
      this.damageEnemy(closest, tapDmg, 'steel', false, false);
      this.pools.spawnArc(this.playerX, this.playerY, closest.x, closest.y, '#7dd3fc', 0.11);
      this.pools.spawnBurst(closest.x, closest.y, '#7dd3fc', 5, 110, 'spark');
      audio.playZap();
    } else {
      this.pools.spawnWave(ax, ay, 34, 'rgba(56,189,248,0.45)', 0.24, 2, 'visual');
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    audio.unlock();
    this.heldKeys.add(e.code);

    if (this.phase === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        this.startNewRun(this.mode);
      }
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (this.phase === 'playing') this.setPaused(true);
      else if (this.phase === 'paused') this.setPaused(false);
      return;
    }

    if (this.phase !== 'playing') return;

    if (e.key === '1' || e.code === 'KeyQ') this.triggerSkill('pulse');
    else if (e.key === '2' || e.code === 'KeyW') this.triggerSkill('overdrive');
    else if (e.key === '3' || e.code === 'KeyE') this.triggerSkill('storm');
    else if (e.key === '4' || e.code === 'KeyR') this.triggerSkill('vault');
    else if (e.key === '5' || e.code === 'KeyT') this.triggerSkill('blackhole');
    else if (e.key === '6' || e.code === 'KeyY') this.triggerSkill('laser');
    else if (e.key === '7' || e.code === 'KeyU') this.triggerSkill('chrono');
    else if (e.key === '8' || e.code === 'KeyI') this.triggerSkill('meteor');
    else if (e.key === '9' || e.code === 'KeyO') this.triggerSkill('prismbeam');
    else if (e.key === '0' || e.code === 'KeyL') this.triggerSkill('overlord');
    else if (e.code === 'Space') {
      e.preventDefault();
      this.triggerShuttleBurst();
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      e.preventDefault();
      this.triggerDash();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.heldKeys.delete(e.code);
  }

  private updatePlayerMovement(rawDt: number): void {
    // Allow optional arrow/WASD steering on desktop alongside finger/mouse drag
    let kx = 0;
    let ky = 0;
    if (this.heldKeys.has('ArrowLeft')) kx -= 1;
    if (this.heldKeys.has('ArrowRight')) kx += 1;
    if (this.heldKeys.has('ArrowUp')) ky -= 1;
    if (this.heldKeys.has('ArrowDown')) ky += 1;
    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      const kbSpeed = 300;
      this.targetX = this.clampPlayerX(this.targetX + (kx / len) * kbSpeed * rawDt);
      this.targetY = this.clampPlayerY(this.targetY + (ky / len) * kbSpeed * rawDt);
    }

    const prevX = this.playerX;
    const prevY = this.playerY;
    const lerpFactor = 1 - Math.exp(-26 * rawDt);
    this.playerX += (this.targetX - this.playerX) * lerpFactor;
    this.playerY += (this.targetY - this.playerY) * lerpFactor;
    this.playerVx = (this.playerX - prevX) / Math.max(0.001, rawDt);
    this.playerVy = (this.playerY - prevY) / Math.max(0.001, rawDt);

    // Subtle crisp movement wake while sliding fast
    const moveSpeed = Math.hypot(this.playerVx, this.playerVy);
    if (moveSpeed > 95 && this.save.settings.trails && Math.random() < rawDt * 24) {
      const skin = SKIN_DEFS[this.save.selectedSkin];
      this.pools.spawnParticle(
        this.playerX + (Math.random() - 0.5) * 18,
        this.playerY + (Math.random() - 0.5) * 18,
        -this.playerVx * 0.14,
        -this.playerVy * 0.14,
        2.6,
        skin.primary,
        0.26,
        'dot',
        0.9
      );
    }
  }

  // ---------- Public Controls ----------

  setMode(mode: GameMode): void {
    audio.unlock();
    audio.playUiTap();
    this.mode = mode;
    this.emitHud();
  }

  setLanguage(lang: LangCode): void {
    this.save.settings.lang = lang;
    this.persist();
    this.emitHud();
  }

  toggleAutoSkills(): void {
    audio.unlock();
    audio.playUiTap();
    this.save.settings.autoSkills = !this.save.settings.autoSkills;
    this.showBanner(
      this.save.settings.autoSkills ? 'Auto-Skills ON' : 'Auto-Skills OFF',
      this.save.settings.autoSkills ? 'Habilidades automáticas en combate' : 'Control manual de habilidades',
      this.save.settings.autoSkills ? 'emerald' : 'cyan'
    );
    this.persist();
    this.emitHud();
  }

  markTutorialSeen(): void {
    if (this.save.settings.tutorialSeen) return;
    this.save.settings.tutorialSeen = true;
    this.persist();
    this.emitHud();
  }

  optimizeRings(): void {
    audio.unlock();
    const owned = this.save.unlockedBlades.length > 0 ? this.save.unlockedBlades : STARTER_BLADES;
    const ownedSet = new Set<BladeType>(owned);
    const rankedBlades = [...owned].sort((a, b) => {
      const da = BLADE_DEFS[a].baseDmg * (1 + ((this.save.bladeLevels[a] || 1) - 1) * 0.16);
      const db = BLADE_DEFS[b].baseDmg * (1 + ((this.save.bladeLevels[b] || 1) - 1) * 0.16);
      return db - da;
    });

    const unlockedSyns = RING_SYNERGY_ORDER.filter((sid) => {
      const [a, b] = RING_SYNERGY_PAIRS[sid];
      return ownedSet.has(a) && ownedSet.has(b);
    });

    if (this.save.rings[1].enabled && unlockedSyns.length > 0) {
      let bestSyn = unlockedSyns[0];
      let bestScore = -1;
      for (const sid of unlockedSyns) {
        const [a, b] = RING_SYNERGY_PAIRS[sid];
        const score = BLADE_DEFS[a].baseDmg + BLADE_DEFS[b].baseDmg;
        if (score > bestScore) {
          bestScore = score;
          bestSyn = sid;
        }
      }
      const [a, b] = RING_SYNERGY_PAIRS[bestSyn];
      this.save.rings[0].bladeType = a;
      this.save.rings[1].bladeType = b;
      const otherPool = rankedBlades.filter((x) => x !== a && x !== b);
      const fallbackPool = otherPool.length > 0 ? otherPool : rankedBlades;
      for (let i = 2; i < this.save.rings.length; i++) {
        this.save.rings[i].bladeType = fallbackPool[(i - 2) % fallbackPool.length];
      }
      this.applyRotationMode('counter');
      audio.playEnhance();
      this.showBanner(
        `Build Óptima: ${RING_SYNERGY_DEFS[bestSyn].name}`,
        `${BLADE_DEFS[a].name} + ${BLADE_DEFS[b].name}`,
        'emerald'
      );
    } else {
      for (let i = 0; i < this.save.rings.length; i++) {
        this.save.rings[i].bladeType = rankedBlades[i % rankedBlades.length];
      }
      this.applyRotationMode('counter');
      audio.playUpgrade();
      this.showBanner('Build Óptima aplicada', `${BLADE_DEFS[this.save.rings[0].bladeType].name} en cabeza`, 'emerald');
    }
    this.checkAchievements();
    this.persist();
    this.emitHud();
  }

  private dealTacticalCards(): void {
    const pool = [...TACTICAL_CARD_ORDER].sort(() => Math.random() - 0.5);
    this.pendingCards = pool.slice(0, 3);
    this.isDragging = false;
    this.dragPointerId = null;
    this.emitHud();
  }

  pickTacticalCard(card: TacticalCardId): void {
    audio.unlock();
    if (!this.pendingCards.includes(card)) return;
    this.pendingCards = [];
    this.activeCards[card] = (this.activeCards[card] || 0) + 1;
    this.save.totalCardsPicked = (this.save.totalCardsPicked || 0) + 1;
    const def = TACTICAL_CARD_DEFS[card];
    const cardMult = 1 + (this.save.enhances.card_master || 0) * 0.15;

    if (card === 'card_aegis_shield') {
      const shGain = Math.round(3 * cardMult);
      this.shieldHp = Math.min(10, this.shieldHp + shGain);
      this.hp = Math.min(this.maxHp, this.hp + 2);
      this.pools.spawnWave(this.playerX, this.playerY, 175, '#34d399', 0.4, 6, 'visual');
    } else if (card === 'card_impossible_guard') {
      const shGain = Math.round(4 * cardMult);
      this.shieldHp = Math.min(10, this.shieldHp + shGain);
      this.hp = Math.min(this.maxHp, this.hp + 3);
      this.pools.spawnWave(this.playerX, this.playerY, 210, '#34d399', 0.45, 7, 'visual');
    } else if (card === 'card_gold_rush') {
      const bonus = Math.round(40 * cardMult);
      this.save.coins += bonus;
      this.runCoins += bonus;
      this.stats.coinsEarned += bonus;
    } else if (card === 'card_crystal_rain') {
      const cr = Math.max(3, Math.round(3 * cardMult));
      const es = Math.max(2, Math.round(2 * cardMult));
      this.save.crystals += cr;
      this.stats.crystalsEarned += cr;
      this.save.chaosEssence = (this.save.chaosEssence || 0) + es;
      this.stats.essenceEarned += es;
    } else if (card === 'card_luck_overload') {
      const cr = Math.max(4, Math.round(4 * cardMult));
      const es = Math.max(4, Math.round(4 * cardMult));
      this.save.crystals += cr;
      this.stats.crystalsEarned += cr;
      this.save.chaosEssence = (this.save.chaosEssence || 0) + es;
      this.stats.essenceEarned += es;
    } else if (card === 'card_cooldown_cut' || card === 'card_quasar_rush') {
      for (const sid of SKILL_ORDER) {
        this.skills[sid].cooldownTotal = this.getEffectiveCooldown(sid);
        this.skills[sid].cooldownLeft = Math.min(this.skills[sid].cooldownLeft, this.skills[sid].cooldownTotal);
      }
    } else if (card === 'card_everest_shield') {
      const shGain = Math.round(4 * cardMult);
      this.shieldHp = Math.min(12, this.shieldHp + shGain);
      this.hp = Math.min(this.maxHp, this.hp + 2);
      this.pools.spawnWave(this.playerX, this.playerY, 220, '#67e8f9', 0.45, 7, 'visual');
    } else if (card === 'card_titan_slam') {
      audio.playScreenShockwave();
      this.pools.spawnWave(this.playerX, this.playerY, 280, '#60a5fa', 0.5, 9, 'nova', this.getSkillPower() * 95 * cardMult);
    } else if (card === 'card_zenith_gold') {
      const cr = Math.max(3, Math.round(3 * cardMult));
      const es = Math.max(3, Math.round(3 * cardMult));
      this.save.crystals += cr;
      this.stats.crystalsEarned += cr;
      this.save.chaosEssence = (this.save.chaosEssence || 0) + es;
      this.stats.essenceEarned += es;
    }

    audio.playAchievement();
    this.showBanner(`Carta: ${def.name}`, def.desc, 'amber');
    this.checkAchievements();
    this.persist();

    if (this.mode === 'horde' && this.phase === 'playing') {
      this.setupStage(this.stage + 1);
    }
    this.emitHud();
  }

  spinLuckyWheel(useFree: boolean): { index: number; wedge: WheelWedgeDef } | null {
    audio.unlock();
    this.refreshDailyIfNeeded();
    const today = getTodayKey();
    const freeReady = this.save.daily.freeWheelDate !== today;
    if (useFree) {
      if (!freeReady) {
        audio.playError();
        return null;
      }
      this.save.daily.freeWheelDate = today;
    } else {
      if (this.save.coins < WHEEL_SPIN_COST) {
        audio.playError();
        return null;
      }
      this.save.coins -= WHEEL_SPIN_COST;
    }

    const index = Math.floor(Math.random() * WHEEL_WEDGES.length);
    const wedge = WHEEL_WEDGES[index];
    this.save.coins += wedge.coins;
    this.save.crystals += wedge.crystals;
    this.save.chaosEssence = (this.save.chaosEssence || 0) + wedge.essence;
    this.save.totalWheelSpins = (this.save.totalWheelSpins || 0) + 1;

    this.checkAchievements();
    audio.playAchievement();
    this.showBanner(`¡Ruleta: ${wedge.label}!`, 'Premio añadido a tu almacén', wedge.kind === 'jackpot' ? 'amber' : 'emerald');
    this.persist();
    this.emitHud();
    return { index, wedge };
  }

  startStoryChapter(chapterId: number): void {
    const ch = getStoryChapter(chapterId);
    this.storyChapterId = ch.id;
    this.save.story.lastChapter = ch.id;
    this.save.selectedWorld = ch.world;
    this.startNewRun('story', ch.id);
  }

  claimStoryMilestone(chapters: number): boolean {
    const def = STORY_MILESTONES.find((m) => m.chapters === chapters);
    if (!def) return false;
    if (this.save.story.claimedMilestones.includes(chapters)) return false;
    const completed = Object.values(this.save.story.stars).filter((s) => s > 0).length;
    if (completed < chapters) {
      audio.playError();
      return false;
    }
    this.save.story.claimedMilestones.push(chapters);
    this.save.coins += def.coins;
    this.save.crystals += def.crystals;
    this.save.chaosEssence = (this.save.chaosEssence || 0) + def.essence;
    audio.playAchievement();
    this.showBanner(`Hito Historia: ${def.label}`, `+${def.coins}🪙 +${def.crystals}♦ +${def.essence}✦`, 'amber');
    this.persist();
    this.emitHud();
    return true;
  }

  toggleOrBuyDrone(id: DroneId): boolean {
    audio.unlock();
    if (!this.save.unlockedDrones.includes(id)) {
      const def = DRONE_DEFS[id];
      if (def.currency === 'coins') {
        if (this.save.coins < def.cost) {
          audio.playError();
          return false;
        }
        this.save.coins -= def.cost;
      } else {
        if (this.save.crystals < def.cost) {
          audio.playError();
          return false;
        }
        this.save.crystals -= def.cost;
      }
      this.save.unlockedDrones.push(id);
      this.save.droneLevels[id] = Math.max(1, this.save.droneLevels[id] || 1);
      if (this.save.equippedDrones.length < MAX_EQUIPPED_DRONES) {
        this.save.equippedDrones.push(id);
      }
      this.checkAchievements();
      audio.playUpgrade();
      this.showBanner(`¡Dron desbloqueado!`, `${def.name} listo para desplegar`, 'cyan');
      this.persist();
      this.emitHud();
      return true;
    }
    const idx = this.save.equippedDrones.indexOf(id);
    if (idx >= 0) {
      this.save.equippedDrones.splice(idx, 1);
    } else {
      if (this.save.equippedDrones.length >= MAX_EQUIPPED_DRONES) {
        this.save.equippedDrones.shift();
      }
      this.save.equippedDrones.push(id);
    }
    audio.playUiTap();
    this.persist();
    this.emitHud();
    return true;
  }

  upgradeDrone(id: DroneId): boolean {
    audio.unlock();
    if (!this.save.unlockedDrones.includes(id)) return false;
    const lvl = this.save.droneLevels[id] || 1;
    if (lvl >= 10) return false;
    const cost = getDroneUpgradeCost(id, lvl);
    if (this.save.coins < cost) {
      audio.playError();
      return false;
    }
    this.save.coins -= cost;
    this.save.droneLevels[id] = lvl + 1;
    audio.playUpgrade();
    this.persist();
    this.emitHud();
    return true;
  }

  setWorld(world: WorldId): void {
    audio.unlock();
    audio.playUiTap();
    this.save.selectedWorld = world;
    this.buildBackgroundTexture();
    this.persist();
    this.emitHud();
  }

  setDifficulty(difficulty: DifficultyId): void {
    audio.unlock();
    audio.playUiTap();
    this.save.difficulty = difficulty;
    this.persist();
    this.emitHud();
  }

  setGraphicsQuality(graphics: GraphicsQuality): void {
    audio.unlock();
    audio.playUiTap();
    this.save.settings.graphics = graphics;
    this.persist();
    this.emitHud();
  }

  private hasRelic(id: RelicId): boolean {
    return this.save.equippedRelics.includes(id);
  }

  toggleOrBuyRelic(id: RelicId): boolean {
    audio.unlock();
    if (this.save.unlockedRelics.includes(id)) {
      const idx = this.save.equippedRelics.indexOf(id);
      if (idx >= 0) {
        this.save.equippedRelics.splice(idx, 1);
      } else {
        if (this.save.equippedRelics.length >= MAX_EQUIPPED_RELICS) this.save.equippedRelics.shift();
        this.save.equippedRelics.push(id);
      }
      audio.playUiTap();
      this.persist();
      this.emitHud();
      return true;
    }
    const def = RELIC_DEFS[id];
    if (def.currency === 'coins') {
      if (this.save.coins < def.cost) {
        audio.playError();
        return false;
      }
      this.save.coins -= def.cost;
    } else {
      if (this.save.crystals < def.cost) {
        audio.playError();
        return false;
      }
      this.save.crystals -= def.cost;
    }
    this.save.unlockedRelics.push(id);
    if (this.save.equippedRelics.length < MAX_EQUIPPED_RELICS) {
      this.save.equippedRelics.push(id);
    }
    this.checkAchievements();
    audio.playUpgrade();
    this.persist();
    this.emitHud();
    return true;
  }

  upgradeEnhance(id: EnhanceId): boolean {
    audio.unlock();
    const def = ENHANCE_DEFS[id];
    const current = this.save.enhances[id] || 0;
    if (current >= def.maxLevel) {
      audio.playError();
      return false;
    }
    const cost = getEnhanceCost(id, current);
    if (this.save.chaosEssence < cost) {
      audio.playError();
      return false;
    }
    this.save.chaosEssence -= cost;
    this.save.enhances[id] = current + 1;
    this.save.totalUpgradesPurchased = (this.save.totalUpgradesPurchased || 0) + 1;
    audio.playEnhance();
    this.showBanner(`Enhance: ${def.name}`, `${def.format(current + 1)} permanente`, 'violet');
    this.persist();
    this.emitHud();
    return true;
  }

  performAscension(): boolean {
    audio.unlock();
    if (!canAscend(this.save)) {
      audio.playError();
      return false;
    }
    const reward = getAscensionEssenceReward(this.save);
    this.save.ascensions = (this.save.ascensions || 0) + 1;
    this.save.chaosEssence = (this.save.chaosEssence || 0) + reward;
    this.save.coins = 55;
    this.save.coreLevel = 1;
    for (const bt of BLADE_ORDER) {
      this.save.bladeLevels[bt] = 1;
    }
    this.checkAchievements();
    audio.playAscend();
    this.pools.spawnWave(this.playerX, this.playerY, 340, '#e879f9', 0.6, 12, 'visual');
    this.pools.spawnBurst(this.playerX, this.playerY, '#fde047', 30, 240, 'shard');
    this.showBanner(`¡ASCENSIÓN #${this.save.ascensions}!`, `+${reward} Esencia del Caos · +${this.save.ascensions * 15}% poder`, 'violet');
    this.persist();
    this.emitHud();
    return true;
  }

  convertGoldToEssence(): boolean {
    audio.unlock();
    const cost = getAlchemyCost(this.hasRelic('alchemist_orb'));
    if (this.save.coins < cost) {
      audio.playError();
      return false;
    }
    this.save.coins -= cost;
    this.save.chaosEssence = (this.save.chaosEssence || 0) + ALCHEMY_ESSENCE_GAIN;
    this.save.totalAlchemyUses = (this.save.totalAlchemyUses || 0) + 1;
    this.stats.essenceEarned += ALCHEMY_ESSENCE_GAIN;
    this.checkAchievements();
    audio.playEnhance();
    this.showBanner('Alquimia completa', `-${cost} oro · +${ALCHEMY_ESSENCE_GAIN} Esencia`, 'violet');
    this.persist();
    this.emitHud();
    return true;
  }

  applyRingSynergy(id: RingSynergyId): boolean {
    audio.unlock();
    const def = RING_SYNERGY_DEFS[id];
    const [a, b] = RING_SYNERGY_PAIRS[id];
    const ownedSet = new Set<BladeType>(this.save.unlockedBlades);
    if (!ownedSet.has(a) || !ownedSet.has(b)) {
      const missing: string[] = [];
      if (!ownedSet.has(a)) missing.push(BLADE_DEFS[a].name);
      if (!ownedSet.has(b)) missing.push(BLADE_DEFS[b].name);
      audio.playError();
      this.showBanner(`Falta spin: ${missing.join(' + ')}`, 'Desbloquéalo en la lista de cuchillas', 'amber');
      return false;
    }
    if (!this.save.rings[1].enabled) {
      audio.playError();
      this.showBanner('Desbloquea el Anillo 2', 'Las sinergias requieren al menos 2 anillos activos', 'amber');
      return false;
    }
    this.save.rings[0].bladeType = a;
    this.save.rings[0].direction = 'cw';
    this.save.rings[1].bladeType = b;
    this.save.rings[1].direction = 'ccw';
    this.save.rotationMode = 'counter';
    this.checkAchievements();
    audio.playEnhance();
    const activeCount = detectRingSynergies(this.save.rings).length;
    const bonusTxt = activeCount >= 2 ? ' · Armonía +25%' : ' · Armonía +10%';
    this.showBanner(`Sinergia activa: ${def.name}`, `${BLADE_DEFS[a].name} + ${BLADE_DEFS[b].name}${bonusTxt}`, 'cyan');
    this.persist();
    this.emitHud();
    return true;
  }

  randomizeChaosBuild(): void {
    audio.unlock();
    const owned = this.save.unlockedBlades.length > 0 ? this.save.unlockedBlades : STARTER_BLADES;
    const ownedSet = new Set<BladeType>(owned);
    const activeSyns = new Set(detectRingSynergies(this.save.rings));
    const unlockedSyns = RING_SYNERGY_ORDER.filter((sid) => {
      const [a, b] = RING_SYNERGY_PAIRS[sid];
      return ownedSet.has(a) && ownedSet.has(b);
    });

    const modes: Array<'counter' | 'cw' | 'ccw'> = ['counter', 'cw', 'ccw'];
    const currentMode = this.save.rotationMode;
    const nextModePool = modes.filter((m) => m !== currentMode);
    const chosenMode = nextModePool[Math.floor(Math.random() * nextModePool.length)] ?? 'counter';

    if (unlockedSyns.length > 0 && this.save.rings[1].enabled) {
      const differentSyns = unlockedSyns.filter((sid) => !activeSyns.has(sid));
      const pool = differentSyns.length > 0 ? differentSyns : unlockedSyns;
      const pickedSyn = pool[Math.floor(Math.random() * pool.length)];
      const [a, b] = RING_SYNERGY_PAIRS[pickedSyn];
      this.save.rings[0].bladeType = a;
      this.save.rings[1].bladeType = b;

      // Pick distinct blades for remaining rings, preferring one that completes a 2nd synergy
      const otherOwned = owned.filter((x) => x !== a && x !== b);
      const shuffledRest = [...otherOwned].sort(() => Math.random() - 0.5);
      const bonusThirds = otherOwned.filter((cand) =>
        RING_SYNERGY_ORDER.some((sid) => {
          const [p1, p2] = RING_SYNERGY_PAIRS[sid];
          return (p1 === cand && (p2 === a || p2 === b)) || (p2 === cand && (p1 === a || p1 === b));
        })
      );
      const third: BladeType =
        bonusThirds.length > 0
          ? bonusThirds[Math.floor(Math.random() * bonusThirds.length)]
          : shuffledRest[0] ?? owned[Math.floor(Math.random() * owned.length)];
      if (this.save.rings[2]) this.save.rings[2].bladeType = third;
      const tailPool = shuffledRest.length > 0 ? shuffledRest : owned;
      for (let i = 3; i < this.save.rings.length; i++) {
        this.save.rings[i].bladeType = tailPool[(i - 2) % tailPool.length];
      }
      this.applyRotationMode(chosenMode);

      this.checkAchievements();
      audio.playChaosEvent();
      const totalSyns = detectRingSynergies(this.save.rings).length;
      const synTitle = RING_SYNERGY_DEFS[pickedSyn].name;
      const extra = totalSyns >= 2 ? ` · ${totalSyns} sinergias` : '';
      this.showBanner(`Build Caos: ${synTitle}`, `${BLADE_DEFS[a].name} · ${BLADE_DEFS[b].name}${extra}`, 'violet');
    } else {
      // No unlocked synergy pair yet or Ring 2 locked: shuffle unlocked blades cleanly
      const shuffled = [...owned].sort(() => Math.random() - 0.5);
      const prevFirst = this.save.rings[0].bladeType;
      if (shuffled.length >= 2 && shuffled[0] === prevFirst) {
        [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
      }
      for (let i = 0; i < this.save.rings.length; i++) {
        this.save.rings[i].bladeType = shuffled[i % shuffled.length];
      }
      this.applyRotationMode(chosenMode);

      audio.playChaosEvent();
      const hint = !this.save.rings[1].enabled
        ? ' · Desbloquea Anillo 2 para sinergias'
        : ' · Desbloquea Fuego/Eléctrica/Sierra para sinergias';
      this.showBanner('Build Caos aplicada', `${BLADE_DEFS[this.save.rings[0].bladeType].name}${hint}`, 'violet');
    }
    this.persist();
    this.emitHud();
  }

  claimAchievement(id: AchievementId): boolean {
    audio.unlock();
    if (!this.save.unlockedAchievements.includes(id) || this.save.claimedAchievements.includes(id)) {
      return false;
    }
    const def = ACHIEVEMENT_DEFS.find((a) => a.id === id);
    if (!def) return false;
    this.save.claimedAchievements.push(id);
    this.save.coins += def.rewardCoins;
    this.save.crystals += def.rewardCrystals;
    audio.playAchievement();
    this.showBanner(`Logro: ${def.name}`, `+${def.rewardCoins} oro · +${def.rewardCrystals} ♦`, 'amber');
    this.persist();
    this.emitHud();
    return true;
  }

  claimDailyMission(id: string): boolean {
    audio.unlock();
    this.refreshDailyIfNeeded();
    const m = this.save.daily.missions.find((x) => x.id === id);
    if (!m || m.claimed || m.progress < m.target) return false;
    m.claimed = true;
    this.save.coins += m.rewardCoins;
    this.save.crystals += m.rewardCrystals;
    audio.playPickup();
    this.showBanner('Misión completada', `+${m.rewardCoins} oro · +${m.rewardCrystals} ♦`, 'emerald');
    this.persist();
    this.emitHud();
    return true;
  }

  claimDailyStreak(): boolean {
    audio.unlock();
    this.refreshDailyIfNeeded();
    const today = getTodayKey();
    if (this.save.daily.lastClaimDate === today) return false;
    this.save.daily.lastClaimDate = today;
    this.save.daily.streakDays = (this.save.daily.streakDays || 0) + 1;
    const reward = getDailyStreakReward(this.save.daily.streakDays);
    this.save.coins += reward.coins;
    this.save.crystals += reward.crystals;
    audio.playAchievement();
    this.showBanner(`Día ${this.save.daily.streakDays} reclamado`, `+${reward.coins} oro · +${reward.crystals} ♦`, 'amber');
    this.persist();
    this.emitHud();
    return true;
  }

  exportBackup(): string {
    return exportSaveJson(this.save);
  }

  importBackup(rawJson: string): boolean {
    const imported = importSaveJson(rawJson);
    if (!imported) {
      audio.playError();
      return false;
    }
    this.save = imported;
    audio.setMuted(this.save.settings.muted);
    this.buildBackgroundTexture();
    audio.playUpgrade();
    this.showBanner('Guardado restaurado', 'Progreso importado correctamente', 'emerald');
    this.emitHud();
    return true;
  }

  private refreshDailyIfNeeded(): void {
    const today = getTodayKey();
    if (this.save.daily.dateKey !== today) {
      this.save.daily = {
        dateKey: today,
        completedChallenge: false,
        streakDays: this.save.daily.streakDays || 0,
        lastClaimDate: this.save.daily.lastClaimDate || '',
        freeWheelDate: this.save.daily.freeWheelDate || '',
        missions: createDailyMissions(today),
      };
      this.persist();
    }
  }

  private bumpDailyMission(metric: DailyMissionMetric, delta = 1): void {
    this.refreshDailyIfNeeded();
    for (const m of this.save.daily.missions) {
      if (m.metric === metric && !m.claimed && m.progress < m.target) {
        m.progress = Math.min(m.target, m.progress + delta);
        if (m.progress >= m.target) {
          this.showBanner('¡Misión lista!', `${m.label} — reclámala en el Taller`, 'emerald');
        }
      }
    }
  }

  unlockFnfSecret(): void {
    if (this.save.fnfUnlocked) return;
    this.save.fnfUnlocked = true;
    audio.playAchievement();
    this.showBanner('¡SECRETO DESBLOQUEADO!', 'Modo Friday Night Funkin\' activado', 'cyan');
    this.persist();
    this.emitHud();
  }

  recordFnfReward(score: number, coins: number, crystals: number, essence: number): void {
    this.save.fnfUnlocked = true;
    if (score > (this.save.fnfBestScore || 0)) {
      this.save.fnfBestScore = score;
    }
    this.save.coins += Math.max(0, coins);
    this.save.crystals += Math.max(0, crystals);
    this.save.chaosEssence = (this.save.chaosEssence || 0) + Math.max(0, essence);
    this.checkAchievements();
    this.showBanner('¡Batalla FNF Superada!', `+${coins} oro · +${crystals} ♦ · +${essence} Esencia`, 'cyan');
    this.persist();
    this.emitHud();
  }

  private checkAchievements(): void {
    const unlock = (id: AchievementId) => {
      if (this.save.unlockedAchievements.includes(id)) return;
      this.save.unlockedAchievements.push(id);
      const def = ACHIEVEMENT_DEFS.find((a) => a.id === id);
      if (def) {
        audio.playAchievement();
        this.showBanner(`¡Logro! ${def.name}`, 'Reclama tu recompensa en el Taller', 'amber');
      }
    };
    if (this.save.totalKills >= 1) unlock('first_blood');
    if (this.save.totalKills >= 100) unlock('slayer_100');
    if (this.save.totalKills >= 500) unlock('slayer_500');
    if (this.save.totalBosses >= 1) unlock('boss_hunter');
    if (this.save.totalBosses >= 10) unlock('boss_master');
    if (this.save.totalSynergies >= 3) unlock('synergy_spark');
    if (this.save.totalShuttleBursts >= 3) unlock('shuttle_burst');
    if (this.save.rings.filter((r) => r.enabled).length >= 3) unlock('ring_architect');
    if (this.save.bestStreak >= 25) unlock('streak_25');
    if (this.save.unlockedSkins.length >= 3) unlock('collector_skins');
    if (this.save.unlockedRelics.length >= 2) unlock('relic_seeker');
    if ((this.save.totalChaosEvents || 0) >= 5) unlock('chaos_tamer');
    if ((this.save.totalElites || 0) >= 15) unlock('elite_hunter');
    if ((this.save.ascensions || 0) >= 1) unlock('ascended');
    if ((this.save.totalMimics || 0) >= 1) unlock('mimic_caught');
    if (this.save.unlockedBlades.length >= 6) unlock('spin_collector');
    if (this.save.unlockedBlades.length >= 12 || this.save.unlockedBlades.length >= BLADE_ORDER.length) {
      unlock('spin_master');
    }
    if (detectRingSynergies(this.save.rings).length >= 2) unlock('synergy_architect');
    if ((this.save.totalAlchemyUses || 0) >= 3) unlock('alchemy_user');
    // V4.0 & Ultra Mega Plus Achievements
    if ((this.save.story.stars[5] || 0) > 0) unlock('story_act1');
    if ((this.save.story.stars[30] || 0) > 0) unlock('story_hero');
    if ((this.save.story.stars[40] || 0) > 0) unlock('story_act8');
    if (
      this.save.unlockedBlades.includes('eclipse') &&
      this.save.unlockedBlades.includes('gravity') &&
      this.save.unlockedBlades.includes('chrono') &&
      this.save.unlockedBlades.includes('omega')
    ) {
      unlock('omega_arsenal');
    }
    if (this.save.unlockedDrones.length >= 2) unlock('drone_commander');
    if (this.save.unlockedDrones.length >= 6) unlock('all_drones_6');
    if ((this.save.totalWheelSpins || 0) >= 3) unlock('wheel_spinner');
    if ((this.save.totalCardsPicked || 0) >= 5) unlock('card_collector');
    if (this.save.bestStage.horde >= 5) unlock('mode_horde_10');
    if (this.save.bestScore.rush >= 1500) unlock('mode_rush_master');
    if (getPilotInfo(this.save).level >= 10) unlock('pilot_legend');
    if (this.save.unlockedBlades.includes('infinity_blade')) unlock('infinity_wielder');
    // V5 Achievements
    if ((this.save.fnfBestScore || 0) >= 5000) unlock('fnf_master');
    if (this.save.rings.filter((r) => r.enabled).length >= MAX_RINGS) unlock('ring_god_16');
    if (this.skills.prismbeam.triggerSeq > 0 || this.skills.overlord.triggerSeq > 0) unlock('skill_master_10');
    if ((this.save.totalDamage || 0) >= 10_000_000) unlock('billion_dmg');
    if (this.save.unlockedBlades.length >= BLADE_ORDER.length) unlock('blade_god_26');
    if (this.save.unlockedRelics.length >= 18) unlock('relic_30');
    if (this.save.unlockedDrones.length >= 10) unlock('drone_10');
    if (
      this.save.unlockedBlades.includes('hyper_zenith') ||
      (this.skills.prismbeam.triggerSeq > 0 && this.skills.overlord.triggerSeq > 0)
    ) {
      unlock('world_10');
    }
    if ((this.save.ascensions || 0) >= 2 && getPilotInfo(this.save).level >= 15) unlock('v5_legend');
    // V6/V7 Everest Achievements
    if ((this.save.story.stars[50] || 0) > 0) unlock('everest_story_10');
    if ((this.save.story.stars[60] || 0) > 0) unlock('everest_story_12');
    if (this.save.unlockedBlades.length >= BLADE_ORDER.length) unlock('blade_god_36');
    if (this.save.unlockedRelics.length >= RELIC_ORDER.length) unlock('relic_42');
    if (this.save.unlockedDrones.length >= 16) unlock('drone_16');
    if (detectRingSynergies(this.save.rings).length >= 4) unlock('synergy_30');
    if (this.save.bestStreak >= 100) unlock('everest_streak_100');
    if (this.save.totalBosses >= 50) unlock('everest_titan_kills');
    if ((this.save.ascensions || 0) >= 4 && getPilotInfo(this.save).level >= 25) unlock('everest_legend_v7');
  }

  private getPowerUpDurationMult(): number {
    return (this.hasRelic('time_anchor') ? 1.4 : 1) * (1 + (this.save.enhances.living_overdrive || 0) * 0.08);
  }

  private addChaosGauge(amount: number): void {
    if (this.activeChaosEvent !== 'none') return;
    const modMult = this.modifier === 'cosmic_pulse' || this.modifier === 'pure_chaos' ? 1.5 : 1;
    const modeMult = this.mode === 'chaos' ? 1.55 : 0.7;
    const relicMult = this.hasRelic('chaos_crown') ? 1.45 : 1;
    const enhMult = 1 + (this.save.enhances.shuttle_battery || 0) * 0.12;
    this.chaosGauge = Math.min(100, this.chaosGauge + amount * modMult * modeMult * relicMult * enhMult);
    if (this.chaosGauge >= 100) {
      this.triggerChaosEvent();
    }
  }

  triggerChaosEvent(forced?: Exclude<ChaosEventId, 'none'>): void {
    const id = forced ?? CHAOS_EVENT_ORDER[Math.floor(Math.random() * CHAOS_EVENT_ORDER.length)];
    const def = CHAOS_EVENT_DEFS[id];
    this.chaosGauge = 0;
    this.activeChaosEvent = id;
    this.chaosEventLeft = def.duration * (this.hasRelic('time_anchor') ? 1.4 : 1);
    this.chaosEventTickAccum = 0.25;
    this.stats.chaosEventsTriggered += 1;
    this.save.totalChaosEvents = (this.save.totalChaosEvents || 0) + 1;
    this.checkAchievements();
    audio.playChaosEvent();
    this.shakeIntensity = Math.max(this.shakeIntensity, 9);
    this.pools.spawnWave(this.playerX, this.playerY, 320, def.color, 0.52, 8, 'visual');
    this.showBanner(`CAOS: ${def.name}`, def.desc, 'violet');

    if (id === 'golden_tide') {
      this.spawnEnemy('mimic');
    } else if (id === 'shadow_horde') {
      for (let k = 0; k < 3; k++) {
        this.spawnEnemy(k === 0 ? 'teleporter' : k === 1 ? 'necro' : 'magnetar');
      }
    } else if (id === 'chaos_overdrive') {
      this.addShuttleCharge(35);
    } else if (id === 'omega_apocalypse') {
      this.spawnAllyMeteors(8, this.getSkillPower() * 52);
      this.fireLaserVolley(8, this.getSkillPower() * 44, '#f43f5e', 14);
    } else if (id === 'rainbow_frenzy') {
      this.addShuttleCharge(28);
      this.pools.spawnWave(this.playerX, this.playerY, 280, '#22d3ee', 0.45, 9, 'visual');
    }
  }

  private addShuttleCharge(amount: number): void {
    if (this.shuttleActiveLeft > 0) return;
    const synCount = detectRingSynergies(this.save.rings).length;
    const bonus =
      (this.hasRelic('solar_dynamo') ? 1.35 : 1) *
      (this.hasRelic('omega_battery') ? 1.25 : 1) *
      (this.hasRelic('quasar_cell') ? 1.35 : 1) *
      (1 + (this.save.enhances.shuttle_battery || 0) * 0.12 + (this.save.enhances.quasar_charge || 0) * 0.18) *
      (this.modifier === 'cosmic_pulse' || this.modifier === 'pure_chaos' ? 1.5 : 1) *
      (synCount >= 2 ? 1.1 : 1);
    const prev = this.shuttleCharge;
    this.shuttleCharge = Math.min(100, this.shuttleCharge + amount * bonus);
    if (prev < 100 && this.shuttleCharge >= 100) {
      audio.playPickup();
      this.pools.spawnWave(this.playerX, this.playerY, 150, '#fde047', 0.45, 5, 'visual');
      this.showBanner('¡SOBRECARGA LISTA!', 'Pulsa SHUTTLE o Espacio', 'amber');
    }
  }

  triggerShuttleBurst(): boolean {
    audio.unlock();
    if (this.phase !== 'playing' || this.shuttleCharge < 100 || this.shuttleActiveLeft > 0) {
      audio.playError();
      return false;
    }
    this.shuttleCharge = 0;
    this.shuttleActiveLeft = SHUTTLE_BURST_DURATION;
    this.shuttleTickAccum = 0.2;
    this.dashInvulnLeft = Math.max(this.dashInvulnLeft, 1.2);
    this.stats.shuttleBurstsUsed += 1;
    this.save.totalShuttleBursts += 1;
    this.bumpDailyMission('shuttle', 1);
    this.checkAchievements();
    audio.playShuttleBurst();
    this.vibrate(65);
    this.hitstopTimer = 0.065;
    this.shakeIntensity = Math.max(this.shakeIntensity, 12);
    this.pools.spawnWave(this.playerX, this.playerY, 390, '#fde047', 0.65, 16, 'shuttle', this.getSkillPower() * 95);
    this.pools.spawnBurst(this.playerX, this.playerY, '#fde047', 38, 280, 'shard');
    this.pools.projectiles.forEach((p) => (p.active = false));
    this.fireStormVolley(12, this.getSkillPower() * 34, '#fde047');
    // Detach any parasite immediately
    for (const en of this.enemies) en.attachedToCore = false;
    this.showBanner('¡ULTRA SHUTTLE!', 'Nutriente activado · Anillos gigantes', 'amber');
    this.persist();
    this.emitHud();
    return true;
  }

  triggerDash(dx?: number, dy?: number): boolean {
    audio.unlock();
    if (this.phase !== 'playing' || this.dashCooldownLeft > 0.01) return false;
    let dirX = dx ?? 0;
    let dirY = dy ?? 0;
    if (Math.hypot(dirX, dirY) < 8) {
      if (this.heldKeys.has('ArrowLeft')) dirX -= 1;
      if (this.heldKeys.has('ArrowRight')) dirX += 1;
      if (this.heldKeys.has('ArrowUp')) dirY -= 1;
      if (this.heldKeys.has('ArrowDown')) dirY += 1;
    }
    if (Math.hypot(dirX, dirY) < 0.1) {
      dirX = this.playerVx;
      dirY = this.playerVy;
    }
    const len = Math.hypot(dirX, dirY);
    if (len < 0.1) {
      dirY = -1;
    } else {
      dirX /= len;
      dirY /= len;
    }
    const cdRed = (this.hasRelic('void_shard') ? 0.82 : 1) * (this.hasRelic('aurora_core') ? 0.8 : 1);
    this.dashCooldownLeft = DASH_COOLDOWN_SEC * cdRed;
    this.dashInvulnLeft = 0.28;
    const dist = 122;
    this.pools.spawnBurst(this.playerX, this.playerY, '#7dd3fc', 10, 120, 'spark');
    this.targetX = this.clampPlayerX(this.playerX + dirX * dist);
    this.targetY = this.clampPlayerY(this.playerY + dirY * dist);
    this.playerX = this.clampPlayerX(this.playerX + dirX * dist * 0.55);
    this.playerY = this.clampPlayerY(this.playerY + dirY * dist * 0.55);
    this.pools.spawnWave(this.playerX, this.playerY, 72, '#38bdf8', 0.24, 3, 'visual');
    audio.playDash();
    this.vibrate(18);
    this.emitHud();
    return true;
  }

  startNewRun(mode: GameMode = this.mode, forceStage?: number): void {
    audio.unlock();
    audio.playUiTap();
    this.refreshDailyIfNeeded();
    this.mode = mode;
    this.save.totalRuns = (this.save.totalRuns || 0) + 1;
    const startStage =
      mode === 'infinite' || mode === 'daily' || mode === 'rush' || mode === 'horde'
        ? 1
        : mode === 'story'
        ? Math.max(1, Math.min(STORY_CHAPTERS.length, forceStage !== undefined ? Math.floor(forceStage) : this.save.story.lastChapter || 1))
        : forceStage !== undefined
        ? Math.max(1, Math.floor(forceStage))
        : Math.max(1, this.save.lastStage[mode] || 1);
    if (mode === 'story') {
      const ch = getStoryChapter(startStage);
      this.storyChapterId = ch.id;
      this.save.story.lastChapter = ch.id;
      this.save.selectedWorld = ch.world;
    }
    this.stage = startStage;
    this.playerX = CORE_X;
    this.playerY = CORE_Y;
    this.targetX = CORE_X;
    this.targetY = CORE_Y;
    this.playerVx = 0;
    this.playerVy = 0;
    this.isDragging = false;
    this.dragPointerId = null;
    this.runUpgrades = { damage: 0, speed: 0, blades: 0, crit: 0, regen: 0, greed: 0 };
    this.maxHp = this.getComputedMaxHp();
    this.hp = this.maxHp;
    this.shieldHp = Math.min(
      14,
      (this.save.enhances.aether_aegis || 0) +
        Math.floor((this.save.enhances.valkyrie_grace || 0) / 2) +
        (this.hasRelic('mirror_shield') ? 2 : 0) +
        (this.hasRelic('omega_mirror') ? 2 : 0) +
        (this.hasRelic('nebula_cloak') ? 3 : 0) +
        (this.hasRelic('everest_heart') ? 3 : 0)
    );
    this.shuttleCharge = this.hasRelic('omega_battery') ? 100 : 25;
    this.shuttleActiveLeft = 0;
    this.shuttleTickAccum = 0;
    this.chaosGauge = mode === 'chaos' ? 35 : 0;
    this.activeChaosEvent = 'none';
    this.chaosEventLeft = 0;
    this.vampKillAccum = 0;
    this.relicVampAccum = 0;
    this.chronoHeartCd = 0;
    this.omegaHitCounter = 0;
    this.rushTimeLeft = 90;
    this.rushBossKills = 20;
    this.pendingCards = [];
    this.activeCards = createEmptyActiveCards();
    this.cardVampKills = 0;
    this.cardNovaHits = 0;
    this.bloodScytheHits = 0;
    this.novaStarHits = 0;
    this.novaCoreHits = 0;
    this.supernovaSawHits = 0;
    this.valkyrieSiphonKills = 0;
    this.valkyrieRelicKills = 0;
    this.lowHpHeartbeatTimer = 0;
    this.vampFangKills = 0;
    this.shieldRegenAccum = 0;
    this.neonStormAccum = 0;
    this.autoSkillTimer = 0.35;
    this.droneTimers = {
      drone_laser: 0.6,
      drone_frost: 0.9,
      drone_repair: 9,
      drone_nova: 1.4,
      drone_vamp: 1.2,
      drone_gold: 1.5,
      drone_plasma: 0.8,
      drone_sniper: 1.3,
      drone_shield: 6.0,
      drone_chaos: 1.1,
      drone_aurora: 1.0,
      drone_everest: 1.5,
      drone_quasar: 0.9,
      drone_valkyrie: 1.2,
      drone_obsidian: 1.3,
      drone_zenith: 0.8,
    };
    this.dashCooldownLeft = 0;
    this.dashInvulnLeft = 0;
    this.resetPowerUps();
    this.pickupSpawnTimer = 9;
    this.hazardSpawnTimer = 8;
    this.phoenixUsed = false;
    this.multiplier = 1;
    this.streakTimer = 0;
    this.runCoins = 0;
    this.stats = this.createEmptyStats();
    this.regenAccum = 0;
    this.lastSkillId = null;
    this.synergyWindowLeft = 0;
    this.tornadoTimer = 0;
    this.stormSpawnAccum = 0;
    this.allyMeteors = [];
    this.laserBeams = [];
    this.blackholeTickAccum = 0;
    this.resetSkills();
    this.setupStage(startStage);
    this.phase = 'playing';
    this.persist();
    this.emitHud();
  }

  nextStage(): void {
    audio.unlock();
    audio.playUiTap();
    if (this.mode === 'story') {
      const nextCh = Math.min(STORY_CHAPTERS.length, this.storyChapterId + 1);
      const ch = getStoryChapter(nextCh);
      this.storyChapterId = ch.id;
      this.save.story.lastChapter = ch.id;
      this.save.selectedWorld = ch.world;
      this.setupStage(ch.id);
    } else {
      this.setupStage(this.stage + 1);
    }
    this.phase = 'playing';
    this.emitHud();
  }

  continueRun(): void {
    const cost = this.getContinueCost();
    if (this.save.coins >= cost) {
      this.save.coins -= cost;
      this.persist();
    }
    audio.unlock();
    audio.playSkill('vault');
    this.hp = Math.max(2, Math.ceil(this.maxHp * 0.65));
    this.shieldHp = 2;
    this.stats.continuesUsed += 1;
    // Clear immediate threat around core
    for (const en of this.enemies) {
      const dx = en.x - this.playerX;
      const dy = en.y - this.playerY;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 210) {
        en.x = this.playerX + (dx / d) * 235;
        en.y = this.playerY + (dy / d) * 235;
      }
      en.freezeTimer = Math.max(en.freezeTimer, 1.5);
    }
    this.pools.projectiles.forEach((p) => (p.active = false));
    this.pools.spawnWave(this.playerX, this.playerY, 270, '#34d399', 0.45, 7, 'visual');
    this.showBanner('¡Reanudado!', 'Escudo de emergencia activado', 'emerald');
    this.phase = 'playing';
    this.emitHud();
  }

  returnToTitle(): void {
    audio.unlock();
    audio.playUiTap();
    this.enemies = [];
    this.pools.clearAll();
    this.banner = null;
    this.playerX = CORE_X;
    this.playerY = CORE_Y;
    this.targetX = CORE_X;
    this.targetY = CORE_Y;
    this.isDragging = false;
    this.dragPointerId = null;
    this.shuttleActiveLeft = 0;
    this.chaosGauge = 0;
    this.activeChaosEvent = 'none';
    this.chaosEventLeft = 0;
    this.resetPowerUps();
    this.dashCooldownLeft = 0;
    this.dashInvulnLeft = 0;
    this.phase = 'title';
    this.emitHud();
  }

  resetAllProgress(): void {
    audio.unlock();
    audio.playUiTap();
    this.save = wipeAllSaveData();
    audio.setMuted(this.save.settings.muted);
    this.mode = 'campaign';
    this.stage = 1;
    this.enemies = [];
    this.pools.clearAll();
    this.banner = null;
    this.playerX = CORE_X;
    this.playerY = CORE_Y;
    this.targetX = CORE_X;
    this.targetY = CORE_Y;
    this.playerVx = 0;
    this.playerVy = 0;
    this.isDragging = false;
    this.dragPointerId = null;
    this.runUpgrades = { damage: 0, speed: 0, blades: 0, crit: 0, regen: 0, greed: 0 };
    this.maxHp = this.getComputedMaxHp();
    this.hp = this.maxHp;
    this.shieldHp = 0;
    this.runCoins = 0;
    this.multiplier = 1;
    this.streakTimer = 0;
    this.regenAccum = 0;
    this.shuttleCharge = 0;
    this.shuttleActiveLeft = 0;
    this.shuttleTickAccum = 0;
    this.chaosGauge = 0;
    this.activeChaosEvent = 'none';
    this.chaosEventLeft = 0;
    this.dashCooldownLeft = 0;
    this.dashInvulnLeft = 0;
    this.resetPowerUps();
    this.pickupSpawnTimer = 8;
    this.hazardSpawnTimer = 11;
    this.phoenixUsed = false;
    this.stats = this.createEmptyStats();
    this.lastSkillId = null;
    this.synergyWindowLeft = 0;
    this.tornadoTimer = 0;
    this.stormSpawnAccum = 0;
    this.allyMeteors = [];
    this.laserBeams = [];
    this.blackholeTickAccum = 0;
    this.resetSkills();
    this.buildBackgroundTexture();
    this.phase = 'title';
    this.emitHud();
  }

  setPaused(paused: boolean): void {
    if (paused && this.phase === 'playing') {
      this.isDragging = false;
      this.dragPointerId = null;
      this.phase = 'paused';
      audio.playUiTap();
      this.emitHud();
    } else if (!paused && this.phase === 'paused') {
      this.phase = 'playing';
      audio.playUiTap();
      this.emitHud();
    }
  }

  toggleMute(): void {
    this.save.settings.muted = !this.save.settings.muted;
    audio.setMuted(this.save.settings.muted);
    if (!this.save.settings.muted) {
      audio.unlock();
      audio.playUiTap();
    }
    this.persist();
    this.emitHud();
  }

  toggleVibration(): void {
    this.save.settings.vibration = !this.save.settings.vibration;
    if (this.save.settings.vibration) this.vibrate(25);
    this.persist();
    this.emitHud();
  }

  toggleTrails(): void {
    this.save.settings.trails = !this.save.settings.trails;
    this.persist();
    this.emitHud();
  }

  cycleSpeed(): void {
    audio.unlock();
    audio.playUiTap();
    const cur = this.save.settings.speed;
    this.save.settings.speed = cur === 1 ? 1.5 : cur === 1.5 ? 2 : 1;
    this.persist();
    this.emitHud();
  }

  // ---------- Upgrades, Rings, Blades, Skins, Presets ----------

  buyRunUpgrade(kind: keyof RunUpgrades): boolean {
    audio.unlock();
    const lvl = this.runUpgrades[kind];
    if (kind === 'regen' && lvl >= 4) {
      audio.playError();
      return false;
    }
    const cost = getRunUpgradeCost(kind, lvl);
    if (this.runCoins < cost && this.save.coins < cost) {
      audio.playError();
      return false;
    }
    if (this.runCoins >= cost) {
      this.runCoins -= cost;
    } else {
      this.save.coins -= cost;
      this.persist();
    }
    const prevBonus = Math.floor(this.getTotalUpgrades() / UPGRADES_PER_HEART);
    this.runUpgrades[kind] += 1;
    if (kind === 'regen') {
      // Escudo Táctico: grants immediate shield + refreshes shields at stage start
      this.shieldHp = Math.min(5, this.shieldHp + 1);
      this.pools.spawnWave(this.playerX, this.playerY, 125, '#34d399', 0.36, 5, 'visual');
      this.pools.spawnText(this.playerX, this.playerY - 46, '+1 ESCUDO', '#6ee7b7', true, 13);
    }
    this.syncUpgradeHearts(prevBonus);
    audio.playUpgrade();
    this.emitHud();
    return true;
  }

  upgradeCoreLevel(): boolean {
    audio.unlock();
    const cost = getCoreUpgradeCost(this.save.coreLevel);
    if (this.save.coins < cost) {
      audio.playError();
      return false;
    }
    this.save.coins -= cost;
    const prevBonus = Math.floor(this.getTotalUpgrades() / UPGRADES_PER_HEART);
    this.save.coreLevel += 1;
    this.save.totalUpgradesPurchased += 1;
    this.syncUpgradeHearts(prevBonus);
    audio.playUpgrade();
    this.pools.spawnWave(this.playerX, this.playerY, 160, '#38bdf8', 0.4, 5, 'visual');
    this.persist();
    this.emitHud();
    return true;
  }

  unlockBlade(type: BladeType): boolean {
    audio.unlock();
    if (this.save.unlockedBlades.includes(type)) return true;
    const def = BLADE_DEFS[type];
    if (this.save.coins < def.unlockCost) {
      audio.playError();
      return false;
    }
    this.save.coins -= def.unlockCost;
    const prevBonus = Math.floor(this.getTotalUpgrades() / UPGRADES_PER_HEART);
    this.save.unlockedBlades.push(type);
    this.save.totalUpgradesPurchased += 1;
    this.syncUpgradeHearts(prevBonus);
    audio.playUpgrade();
    this.showBanner(`Spin desbloqueado: ${def.name}`, def.desc, 'amber');
    this.persist();
    this.emitHud();
    return true;
  }

  upgradeBladeLevel(type: BladeType): boolean {
    audio.unlock();
    if (!this.save.unlockedBlades.includes(type)) {
      audio.playError();
      return false;
    }
    const cost = getBladeUpgradeCost(type, this.save.bladeLevels[type]);
    if (this.save.coins < cost) {
      audio.playError();
      return false;
    }
    this.save.coins -= cost;
    const prevBonus = Math.floor(this.getTotalUpgrades() / UPGRADES_PER_HEART);
    this.save.bladeLevels[type] += 1;
    this.save.totalUpgradesPurchased += 1;
    this.syncUpgradeHearts(prevBonus);
    audio.playUpgrade();
    this.persist();
    this.emitHud();
    return true;
  }

  upgradeBladeLevels(type: BladeType, count: number): number {
    audio.unlock();
    if (!this.save.unlockedBlades.includes(type) || count <= 0) {
      audio.playError();
      return 0;
    }
    let bought = 0;
    const prevBonus = Math.floor(this.getTotalUpgrades() / UPGRADES_PER_HEART);
    for (let i = 0; i < count; i++) {
      const cost = getBladeUpgradeCost(type, this.save.bladeLevels[type]);
      if (this.save.coins < cost) break;
      this.save.coins -= cost;
      this.save.bladeLevels[type] += 1;
      this.save.totalUpgradesPurchased += 1;
      bought += 1;
    }
    if (bought === 0) {
      audio.playError();
      return 0;
    }
    this.syncUpgradeHearts(prevBonus);
    audio.playUpgrade();
    this.showBanner(`${BLADE_DEFS[type].name} +${bought}`, `Nivel ${this.save.bladeLevels[type]}`, 'cyan');
    this.persist();
    this.emitHud();
    return bought;
  }

  unlockRing(ringIdx: number): boolean {
    audio.unlock();
    if (ringIdx < 1 || ringIdx >= this.save.rings.length || this.save.rings[ringIdx].enabled) return false;
    const cost = RING_UNLOCK_COST[ringIdx];
    if (this.save.coins < cost) {
      audio.playError();
      return false;
    }
    this.save.coins -= cost;
    const prevBonus = Math.floor(this.getTotalUpgrades() / UPGRADES_PER_HEART);
    this.save.rings[ringIdx].enabled = true;
    this.save.totalUpgradesPurchased += 1;
    this.applyRotationMode(this.save.rotationMode);
    this.syncUpgradeHearts(prevBonus);
    audio.playUpgrade();
    this.persist();
    this.emitHud();
    return true;
  }

  addBladeToRing(ringIdx: number): boolean {
    audio.unlock();
    if (ringIdx < 0 || ringIdx >= this.save.rings.length) return false;
    const ring = this.save.rings[ringIdx];
    if (!ring.enabled || ring.count >= 6) return false;
    const extraIdx = Math.max(0, Math.min(RING_EXTRA_BLADE_COST.length - 1, ring.count - 2));
    const cost = RING_EXTRA_BLADE_COST[extraIdx];
    if (this.save.coins < cost) {
      audio.playError();
      return false;
    }
    this.save.coins -= cost;
    const prevBonus = Math.floor(this.getTotalUpgrades() / UPGRADES_PER_HEART);
    ring.count += 1;
    this.save.totalUpgradesPurchased += 1;
    this.syncUpgradeHearts(prevBonus);
    audio.playUpgrade();
    this.persist();
    this.emitHud();
    return true;
  }

  setRingBladeType(ringIdx: number, type: BladeType): void {
    audio.unlock();
    if (ringIdx < 0 || ringIdx >= this.save.rings.length) return;
    if (!this.save.unlockedBlades.includes(type)) {
      audio.playError();
      return;
    }
    this.save.rings[ringIdx].bladeType = type;
    audio.playUiTap();
    this.persist();
    this.emitHud();
  }

  toggleRingDirection(ringIdx: number): void {
    audio.unlock();
    if (ringIdx < 0 || ringIdx >= this.save.rings.length) return;
    this.save.rings[ringIdx].direction = this.save.rings[ringIdx].direction === 'cw' ? 'ccw' : 'cw';
    audio.playUiTap();
    this.persist();
    this.emitHud();
  }

  setRotationMode(mode: 'cw' | 'ccw' | 'counter'): void {
    audio.unlock();
    this.applyRotationMode(mode);
    audio.playUiTap();
    this.persist();
    this.emitHud();
  }

  setRingSpread(spread: number): void {
    const clamped = Math.max(0, Math.min(1, spread));
    this.save.settings.ringSpread = clamped;
    this.persist();
    this.emitHud();
  }

  toggleShowHitboxes(): void {
    this.save.settings.showHitboxes = !this.save.settings.showHitboxes;
    audio.playUiTap();
    this.persist();
    this.emitHud();
  }

  private applyRotationMode(mode: 'cw' | 'ccw' | 'counter'): void {
    this.save.rotationMode = mode;
    for (let i = 0; i < this.save.rings.length; i++) {
      this.save.rings[i].direction =
        mode === 'cw' ? 'cw' : mode === 'ccw' ? 'ccw' : i % 2 === 0 ? 'cw' : 'ccw';
    }
  }

  buyPermNode(id: PermNodeId): boolean {
    audio.unlock();
    const def = PERM_NODES.find((n) => n.id === id);
    if (!def) return false;
    const cur = this.save.tree[id];
    if (cur >= def.maxLevel) return false;
    const cost = getPermNodeCost(def, cur);
    if (def.currency === 'coins') {
      if (this.save.coins < cost) {
        audio.playError();
        return false;
      }
      this.save.coins -= cost;
    } else {
      if (this.save.crystals < cost) {
        audio.playError();
        return false;
      }
      this.save.crystals -= cost;
    }
    const prevBonus = Math.floor(this.getTotalUpgrades() / UPGRADES_PER_HEART);
    this.save.tree[id] = cur + 1;
    this.save.totalUpgradesPurchased += 1;
    if (id === 'hull_vitality' && this.phase !== 'title') {
      this.maxHp = this.getComputedMaxHp();
      this.hp = Math.min(this.maxHp, this.hp + 1);
    }
    this.syncUpgradeHearts(prevBonus);
    audio.playUpgrade();
    this.persist();
    this.emitHud();
    return true;
  }

  private getRegenInterval(): number {
    const lvl = this.save.tree.heart_regen || 0;
    return Math.max(12, BASE_HEART_REGEN_SEC - lvl * 3.5);
  }

  private getTotalUpgrades(): number {
    let total = Math.max(0, this.save.totalUpgradesPurchased || 0);
    for (const key of Object.keys(this.runUpgrades) as (keyof RunUpgrades)[]) {
      total += Math.max(0, this.runUpgrades[key] || 0);
    }
    return total;
  }

  private getComputedMaxHp(): number {
    const bonusHearts = Math.floor(this.getTotalUpgrades() / UPGRADES_PER_HEART);
    return (
      5 +
      this.save.tree.hull_vitality +
      bonusHearts +
      (this.hasRelic('titan_heart') ? 2 : 0) +
      (this.hasRelic('everest_crest') ? 2 : 0) +
      (this.hasRelic('everest_heart') ? 3 : 0)
    );
  }

  private syncUpgradeHearts(prevBonus: number): void {
    const total = this.getTotalUpgrades();
    const newBonus = Math.floor(total / UPGRADES_PER_HEART);
    const delta = newBonus - prevBonus;
    if (delta > 0) {
      this.maxHp = this.getComputedMaxHp();
      this.hp = Math.min(this.maxHp, this.hp + delta);
      this.pools.spawnWave(this.playerX, this.playerY, 195, '#fb7185', 0.48, 6, 'visual');
      this.pools.spawnText(this.playerX, this.playerY - 52, `+${delta} ♥`, '#fb7185', true, 18);
      this.showBanner(`+${delta} Corazón máximo`, `Bonus por alcanzar ${total} mejoras`, 'rose');
    }
  }

  selectOrBuySkin(id: CoreSkinId): boolean {
    audio.unlock();
    if (this.save.unlockedSkins.includes(id)) {
      this.save.selectedSkin = id;
      audio.playUiTap();
      this.persist();
      this.emitHud();
      return true;
    }
    const def = SKIN_DEFS[id];
    if (def.currency === 'coins') {
      if (this.save.coins < def.cost) {
        audio.playError();
        return false;
      }
      this.save.coins -= def.cost;
    } else {
      if (this.save.crystals < def.cost) {
        audio.playError();
        return false;
      }
      this.save.crystals -= def.cost;
    }
    this.save.unlockedSkins.push(id);
    this.save.selectedSkin = id;
    audio.playUpgrade();
    this.persist();
    this.emitHud();
    return true;
  }

  savePreset(idx: number): void {
    if (idx < 0 || idx >= this.save.presets.length) return;
    audio.unlock();
    const clonedRings: RingConfig[] = this.save.rings.map((r) => ({ ...r }));
    this.save.presets[idx] = {
      ...this.save.presets[idx],
      coreSkin: this.save.selectedSkin,
      rotationMode: this.save.rotationMode,
      rings: clonedRings,
    };
    audio.playUpgrade();
    this.persist();
    this.emitHud();
  }

  loadPreset(idx: number): void {
    audio.unlock();
    const preset = this.save.presets[idx];
    if (!preset) return;
    const safeBlade = (bt: BladeType, fallback: BladeType): BladeType =>
      this.save.unlockedBlades.includes(bt) ? bt : fallback;
    this.save.rings = this.save.rings.map((cur, rIdx) => {
      const pr = preset.rings[rIdx];
      if (!pr) return { ...cur };
      return {
        ...pr,
        enabled: rIdx === 0 ? true : pr.enabled,
        bladeType: safeBlade(pr.bladeType, cur.bladeType),
      };
    });
    this.save.rotationMode = preset.rotationMode;
    if (this.save.unlockedSkins.includes(preset.coreSkin)) {
      this.save.selectedSkin = preset.coreSkin;
    }
    audio.playUiTap();
    this.persist();
    this.emitHud();
  }

  // ---------- Skill System + Synergies ----------

  private resetSkills(): void {
    for (const id of SKILL_ORDER) {
      const def = SKILL_DEFS[id];
      this.skills[id] = {
        id,
        cooldownLeft: 0,
        cooldownTotal: this.getEffectiveCooldown(id),
        activeLeft: 0,
        activeTotal: def.duration,
        triggerSeq: 0,
      };
    }
  }

  private getEffectiveCooldown(id: SkillId): number {
    const base = SKILL_DEFS[id].cooldown;
    const cardMult = 1 + (this.save.enhances.card_master || 0) * 0.15;
    const cardCdRed =
      this.activeCards.card_cooldown_cut > 0 || (this.activeCards.card_quasar_rush || 0) > 0
        ? Math.min(0.5, (0.22 * (this.activeCards.card_cooldown_cut || 0) + 0.2 * (this.activeCards.card_quasar_rush || 0)) * cardMult)
        : 0;
    const red =
      Math.min(0.32, this.save.tree.cooldown_sync * 0.03) +
      (this.save.enhances.chrono_matrix || 0) * 0.06 +
      (this.save.enhances.quasar_charge || 0) * 0.07 +
      (this.hasRelic('void_shard') ? 0.18 : 0) +
      (this.hasRelic('aurora_core') ? 0.2 : 0) +
      cardCdRed;
    return Math.max(base * 0.35, base * (1 - red));
  }

  triggerSkill(id: SkillId): boolean {
    audio.unlock();
    if (this.phase !== 'playing') return false;
    const st = this.skills[id];
    if (st.cooldownLeft > 0.01) {
      audio.playError();
      return false;
    }

    const def = SKILL_DEFS[id];
    st.cooldownTotal = this.getEffectiveCooldown(id);
    st.cooldownLeft = st.cooldownTotal;
    st.activeLeft = def.duration;
    st.activeTotal = def.duration;
    st.triggerSeq += 1;

    audio.playSkill(id);
    this.vibrate(id === 'pulse' ? 14 : 28);

    const baseDmg = this.getSkillPower() * 26;
    if (id === 'pulse') {
      this.pools.spawnWave(this.playerX, this.playerY, 240, '#38bdf8', 0.38, 9, 'pulse', baseDmg * 2.15);
      this.pools.spawnWave(this.playerX, this.playerY, 175, '#e0f2fe', 0.28, 3, 'visual');
      // Detach any parasite stuck to the core!
      for (const en of this.enemies) en.attachedToCore = false;
      this.shakeIntensity = Math.max(this.shakeIntensity, 4.5);
      this.coreSquash = 0.22;
    } else if (id === 'overdrive') {
      this.pools.spawnWave(this.playerX, this.playerY, 195, '#fbbf24', 0.42, 6, 'visual');
      this.pools.spawnBurst(this.playerX, this.playerY, '#fbbf24', 18, 170, 'spark');
      this.shakeIntensity = Math.max(this.shakeIntensity, 4);
      this.corePulse = 1;
    } else if (id === 'storm') {
      this.fireStormVolley(8, baseDmg * 1.45, '#fb7185');
      this.stormSpawnAccum = 0.36;
      this.shakeIntensity = Math.max(this.shakeIntensity, 5.5);
    } else if (id === 'vault') {
      this.shieldHp = Math.min(8, this.shieldHp + 2);
      this.pools.spawnWave(this.playerX, this.playerY, 170, '#34d399', 0.42, 7, 'visual');
      for (const en of this.enemies) {
        const dx = en.x - this.playerX;
        const dy = en.y - this.playerY;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 165) {
          en.x = this.playerX + (dx / d) * 185;
          en.y = this.playerY + (dy / d) * 185;
          this.damageEnemy(en, baseDmg * 0.9, 'ice', false, false);
        }
      }
      this.pools.projectiles.forEach((p) => {
        if (p.active && Math.hypot(p.x - this.playerX, p.y - this.playerY) < 160) p.active = false;
      });
    } else if (id === 'blackhole') {
      this.blackholeTickAccum = 0;
      this.pools.spawnWave(this.playerX, this.playerY, 260, '#a855f7', 0.45, 7, 'visual');
      this.pools.spawnBurst(this.playerX, this.playerY, '#c084fc', 22, 180, 'spark');
      this.shakeIntensity = Math.max(this.shakeIntensity, 5.5);
      for (const en of this.enemies) {
        if (en.type !== 'boss') {
          en.x += (this.playerX - en.x) * 0.24;
          en.y += (this.playerY - en.y) * 0.24;
        }
        en.slowTimer = Math.max(en.slowTimer, 3.8);
      }
    } else if (id === 'laser') {
      this.fireLaserVolley(6, baseDmg * 2.35, '#22d3ee', 14);
      this.shakeIntensity = Math.max(this.shakeIntensity, 7);
    } else if (id === 'chrono') {
      this.pools.spawnWave(this.playerX, this.playerY, 320, '#818cf8', 0.5, 8, 'visual');
      this.pools.spawnBurst(this.playerX, this.playerY, '#a5b4fc', 22, 190, 'shard');
      for (const en of this.enemies) {
        en.freezeTimer = Math.max(en.freezeTimer, 3.2);
        en.slowTimer = Math.max(en.slowTimer, 4.2);
      }
      this.pools.projectiles.forEach((p) => {
        if (p.active && Math.hypot(p.x - this.playerX, p.y - this.playerY) < 260) p.active = false;
      });
    } else if (id === 'meteor') {
      this.spawnAllyMeteors(6, baseDmg * 2.5);
      this.shakeIntensity = Math.max(this.shakeIntensity, 6);
    } else if (id === 'prismbeam') {
      const rainbowColors = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#22d3ee', '#818cf8', '#e879f9', '#f472b6'];
      for (let k = 0; k < 8; k++) {
        this.fireLaserVolley(1, baseDmg * 2.75, rainbowColors[k % rainbowColors.length], 16);
      }
      for (const en of this.enemies) {
        if (en.shieldHp > 0) en.shieldHp = Math.max(0, en.shieldHp - baseDmg * 3);
        en.slowTimer = Math.max(en.slowTimer, 2.5);
      }
      this.pools.spawnWave(this.playerX, this.playerY, 290, '#e879f9', 0.45, 9, 'visual');
      this.shakeIntensity = Math.max(this.shakeIntensity, 8.5);
    } else if (id === 'overlord') {
      this.pools.spawnWave(this.playerX, this.playerY, 260, '#fde047', 0.48, 12, 'nova', baseDmg * 1.9);
      this.pools.spawnBurst(this.playerX, this.playerY, '#fde047', 26, 220, 'shard');
      this.corePulse = 1;
      this.shakeIntensity = Math.max(this.shakeIntensity, 7);
    }

    if (this.hasRelic('nova_prism')) {
      this.fireStormVolley(4, baseDmg * 0.85, '#e879f9');
      this.pools.spawnWave(this.playerX, this.playerY, 185, '#e879f9', 0.34, 5, 'nova', baseDmg * 0.95);
    }

    if (id === 'prismbeam' || id === 'overlord') {
      this.checkAchievements();
    }

    if (this.lastSkillId && this.lastSkillId !== id && this.synergyWindowLeft > 0) {
      const synergy = resolveSynergy(this.lastSkillId, id);
      if (synergy) {
        this.triggerSynergy(synergy);
        this.lastSkillId = null;
        this.synergyWindowLeft = 0;
        this.emitHud();
        return true;
      }
    }

    this.lastSkillId = id;
    this.synergyWindowLeft = this.hasRelic('synergy_charm') ? 4.2 : 3.0;
    this.emitHud();
    return true;
  }

  private fireLaserVolley(count: number, damage: number, color: string, width: number): void {
    const startA = Math.random() * Math.PI * 2;
    const hitSet = new Set<number>();
    for (let k = 0; k < count; k++) {
      const a = startA + (Math.PI * 2 * k) / count;
      this.laserBeams.push({ angle: a, life: 0.42, maxLife: 0.42, color, width });
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      for (const en of this.enemies) {
        const dx = en.x - this.playerX;
        const dy = en.y - this.playerY;
        const along = dx * cos + dy * sin;
        if (along < -en.radius || along > 700) continue;
        const perp = Math.abs(-dx * sin + dy * cos);
        if (perp <= en.radius + width) {
          const hitDmg = hitSet.has(en.id) ? damage * 0.5 : damage;
          hitSet.add(en.id);
          this.damageEnemy(en, hitDmg, 'electric', Math.random() < this.getCritChance() + 0.25, false);
          en.burnTimer = Math.max(en.burnTimer, 2.2);
          en.burnDps = Math.max(en.burnDps, damage * 0.22);
          this.pools.spawnBurst(en.x, en.y, color, 5, 120, 'spark');
        }
      }
    }
  }

  private spawnAllyMeteors(count: number, damage: number): void {
    const sorted = [...this.enemies].sort((a, b) => (b.type === 'boss' ? 1 : 0) - (a.type === 'boss' ? 1 : 0) || b.hp - a.hp);
    for (let i = 0; i < count; i++) {
      const target = sorted.length > 0 ? sorted[i % sorted.length] : null;
      const mx = target
        ? Math.max(45, Math.min(ARENA_W - 45, target.x + (Math.random() - 0.5) * 32))
        : 60 + Math.random() * (ARENA_W - 120);
      const my = target
        ? Math.max(115, Math.min(ARENA_H - 145, target.y + (Math.random() - 0.5) * 32))
        : 150 + Math.random() * (ARENA_H - 320);
      this.allyMeteors.push({
        x: mx,
        y: my,
        radius: 76,
        timer: -i * 0.055,
        duration: 0.36,
        damage,
      });
    }
  }

  private triggerSynergy(synergy: SynergyId): void {
    const def = SYNERGY_DEFS[synergy];
    const amp =
      1 +
      this.save.tree.synergy_amp * 0.2 +
      (this.save.enhances.synergy_forge || 0) * 0.15 +
      (this.hasRelic('synergy_charm') ? 0.35 : 0);
    const base = this.getSkillPower() * 48 * amp;

    this.stats.synergiesTriggered += 1;
    this.save.totalSynergies = (this.save.totalSynergies || 0) + 1;
    this.bumpDailyMission('synergies', 1);
    this.addShuttleCharge(14);
    this.checkAchievements();
    this.stats.score += 180;
    this.hitstopTimer = 0.055;
    this.shakeIntensity = Math.max(this.shakeIntensity, 10.5);
    audio.playSynergy(synergy);
    this.vibrate(55);
    const tone: BannerEvent['tone'] =
      synergy === 'tornado' || synergy === 'cataclysm'
        ? 'rose'
        : synergy === 'nova'
        ? 'amber'
        : synergy === 'singularity' || synergy === 'timelock'
        ? 'violet'
        : 'cyan';
    this.showBanner(`SINERGIA: ${def.name}`, def.desc, tone);

    if (synergy === 'tornado') {
      this.tornadoTimer = 3.4;
      this.fireStormVolley(12, base * 0.6, '#fb7185');
      this.pools.spawnWave(this.playerX, this.playerY, 260, '#fb7185', 0.55, 8, 'visual');
    } else if (synergy === 'nova') {
      this.pools.spawnWave(this.playerX, this.playerY, 340, '#fbbf24', 0.52, 14, 'nova', base * 2.2);
      this.pools.spawnBurst(this.playerX, this.playerY, '#fef08a', 34, 240, 'shard');
    } else if (synergy === 'singularity') {
      for (const en of this.enemies) {
        if (en.type !== 'boss') {
          en.x += (this.playerX - en.x) * 0.45;
          en.y += (this.playerY - en.y) * 0.45;
        }
      }
      this.fireLaserVolley(8, base * 1.45, '#c084fc', 18);
      this.pools.spawnWave(this.playerX, this.playerY, 330, '#c084fc', 0.55, 12, 'nova', base * 2.0);
    } else if (synergy === 'cataclysm') {
      this.spawnAllyMeteors(10, base * 1.75);
      this.fireStormVolley(10, base * 0.75, '#fb923c');
      this.pools.spawnWave(this.playerX, this.playerY, 310, '#fb923c', 0.5, 10, 'visual');
    } else if (synergy === 'timelock') {
      this.shieldHp = Math.min(10, this.shieldHp + 3);
      for (const en of this.enemies) {
        en.freezeTimer = Math.max(en.freezeTimer, 3.8);
        en.slowTimer = Math.max(en.slowTimer, 5.2);
      }
      this.pools.projectiles.forEach((p) => (p.active = false));
      for (const sid of SKILL_ORDER) {
        this.skills[sid].cooldownLeft *= 0.65;
      }
      this.pools.spawnWave(this.playerX, this.playerY, 350, '#818cf8', 0.55, 12, 'visual');
    } else if (synergy === 'fracture') {
      this.pools.spawnWave(this.playerX, this.playerY, 330, '#67e8f9', 0.56, 12, 'fracture', base * 1.65);
      for (const en of this.enemies) {
        en.freezeTimer = Math.max(en.freezeTimer, 2.8);
        en.slowTimer = Math.max(en.slowTimer, 4.5);
        const pctDmg = en.type === 'boss' ? Math.round(en.maxHp * 0.11) : Math.round(en.maxHp * 0.34);
        this.damageEnemy(en, Math.max(Math.round(base), pctDmg), 'ice', true, false);
      }
      this.pools.spawnBurst(this.playerX, this.playerY, '#a5f3fc', 32, 220, 'shard');
    } else if (synergy === 'apocalypse') {
      this.spawnAllyMeteors(12, base * 1.95);
      this.fireLaserVolley(10, base * 1.55, '#e879f9', 16);
      this.fireStormVolley(12, base * 0.8, '#f472b6');
      this.pools.spawnWave(this.playerX, this.playerY, 360, '#e879f9', 0.55, 14, 'visual');
    } else if (synergy === 'genesis') {
      this.hp = Math.min(this.maxHp, this.hp + 1);
      this.shieldHp = Math.min(10, this.shieldHp + 3);
      for (const sid of SKILL_ORDER) {
        this.skills[sid].cooldownLeft *= 0.55;
      }
      this.pools.spawnWave(this.playerX, this.playerY, 380, '#fde047', 0.6, 16, 'nova', base * 2.5);
      this.pools.spawnBurst(this.playerX, this.playerY, '#fef08a', 36, 250, 'shard');
    }
  }

  private fireStormVolley(count: number, damage: number, color: string): void {
    const startAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const a = startAngle + (Math.PI * 2 * i) / count;
      const spd = 340;
      this.pools.spawnPhantom(
        this.playerX + Math.cos(a) * 42,
        this.playerY + Math.sin(a) * 42,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        damage,
        color,
        5
      );
    }
  }

  // ---------- Stage & Enemy Spawning ----------

  private setupStage(stageNum: number): void {
    this.stage = stageNum;
    this.stats.stageReached = Math.max(this.stats.stageReached, stageNum);
    this.killsInStage = 0;
    this.bossSpawnedInStage = false;
    this.enemies = [];
    this.pools.projectiles.forEach((p) => (p.active = false));
    this.pools.phantoms.forEach((p) => (p.active = false));
    this.pools.meteors.forEach((m) => (m.active = false));
    this.pools.hazards.forEach((h) => (h.active = false));
    this.pickupSpawnTimer = 8.5;
    this.hazardSpawnTimer = 7;

    const isOmega = this.save.difficulty === 'omega';
    const isImpossible = this.save.difficulty === 'impossible';
    const isZenith = this.save.difficulty === 'zenith';
    const isExtreme = isOmega || isImpossible || isZenith;
    const extremeSpawn = isZenith ? 0.015 : isImpossible ? 0.025 : isOmega ? 0.04 : 0.45;
    if (this.mode === 'infinite') {
      this.stage = 1;
      this.killsTarget = 0;
      this.spawnTimer = isExtreme ? extremeSpawn : 0.5;
      this.modifierSpawnAccum = 0;
      this.modifier = 'none';
      this.infiniteModTimer = 42;
      this.nextInfiniteBossKills = 38;
      this.nextInfiniteCrystalKills = 28;
      this.showBanner(
        'MODO INFINITO',
        isZenith
          ? 'Cénit Infinito V7: ¡20× Imposible! (mín. 9M HP)'
          : isImpossible
          ? 'Imposible: pesadilla absoluta (mín. 450k HP)'
          : isOmega
          ? 'Mega Ultra: enjambre extremo (mín. 35k HP)'
          : 'Sobrevive sin límite de fases',
        isZenith ? 'violet' : isExtreme ? 'rose' : 'cyan'
      );
      return;
    }

    if (this.mode === 'daily') {
      const today = getTodayKey();
      let seed = 0;
      for (let i = 0; i < today.length; i++) seed = (seed * 31 + today.charCodeAt(i)) >>> 0;
      const mods = MODIFIER_ROTATION.filter((m) => m !== 'none');
      this.modifier = mods[seed % mods.length];
      this.killsTarget = isZenith ? 160 : isImpossible ? 120 : isOmega ? 85 : 32;
      this.spawnTimer = isExtreme ? extremeSpawn : 0.45;
      this.showBanner('DESAFÍO DIARIO', `${MODIFIER_DEFS[this.modifier].name} · Vence al jefe`, 'violet');
      return;
    }

    if (this.mode === 'rush') {
      this.stage = 1;
      this.killsTarget = 0;
      this.rushTimeLeft = 90;
      this.rushBossKills = 20;
      this.spawnTimer = isExtreme ? extremeSpawn : 0.42;
      this.modifierSpawnAccum = 0;
      this.modifier = 'blitz';
      this.showBanner('CONTRARRELOJ 90s', 'Elimina rápido · Jefes cada 20 bajas', 'amber');
      return;
    }

    if (this.mode === 'horde') {
      this.killsTarget = Math.round((12 + stageNum * 4) * (isZenith ? 4.4 : isImpossible ? 3.4 : isOmega ? 2.6 : 1));
      this.save.lastStage.horde = stageNum;
      this.persist();
      this.spawnTimer = isExtreme ? extremeSpawn : 0.42;
      this.modifierSpawnAccum = 0;
      this.modifier = stageNum % 2 === 0 ? 'frenzy' : 'none';
      const isBossWave = stageNum % 5 === 0;
      this.showBanner(
        isBossWave ? `OLEADA ${stageNum} · JEFE` : `OLEADA ${stageNum}`,
        'Elige 1 Carta Táctica al completar',
        isBossWave ? 'rose' : 'emerald'
      );
      return;
    }

    if (this.mode === 'story') {
      const ch = getStoryChapter(this.storyChapterId);
      this.stage = ch.id;
      this.save.selectedWorld = ch.world;
      this.killsTarget = isZenith
        ? Math.round(ch.killsTarget * 4.0)
        : isImpossible
        ? Math.round(ch.killsTarget * 3.0)
        : isOmega
        ? Math.round(ch.killsTarget * 2.4)
        : ch.killsTarget;
      this.modifier = ch.modifier;
      this.spawnTimer = isExtreme ? extremeSpawn : 0.48;
      this.modifierSpawnAccum = 0;
      this.showBanner(`CAP. ${ch.id} · ${ch.title}`, ch.subtitle, ch.isBoss ? 'rose' : 'cyan');
      return;
    }

    const isBossStage = this.mode === 'bossrush' || stageNum % 3 === 0 || stageNum === MAX_CAMPAIGN_STAGES;
    this.killsTarget =
      this.mode === 'bossrush'
        ? 1
        : Math.round(
            Math.min(72, 12 + stageNum * 1.15) *
              (this.mode === 'chaos' ? 1.25 : 1.1) *
              (isZenith ? 4.5 : isImpossible ? 3.5 : isOmega ? 2.8 : 1)
          );
    this.save.lastStage[this.mode] = stageNum;
    this.persist();
    this.spawnTimer = isExtreme ? extremeSpawn : 0.45;
    this.modifierSpawnAccum = 0;

    if (this.runUpgrades.regen > 0) {
      this.shieldHp = Math.min(5, Math.max(this.shieldHp, this.runUpgrades.regen));
    }

    if (this.mode === 'chaos') {
      const pool = MODIFIER_ROTATION.filter((m) => m !== 'none');
      this.modifier = pool[(stageNum + Math.floor(Math.random() * 3)) % pool.length];
    } else if (stageNum === 1 && this.mode !== 'bossrush') {
      this.modifier = 'none';
    } else if (stageNum % 2 === 0 || this.mode === 'bossrush') {
      const pool = MODIFIER_ROTATION.filter((m) => m !== 'none');
      this.modifier = pool[(stageNum + (this.mode === 'bossrush' ? 1 : 0)) % pool.length];
    } else {
      this.modifier = 'none';
    }

    const worldName = WORLD_DEFS[this.save.selectedWorld].name;
    const diffPct = this.getStageDifficultyPct();
    const diffTag = diffPct > 0 ? ` · Dif. +${diffPct}%` : '';
    if (this.mode === 'chaos') {
      this.showBanner(`CAOS FASE ${stageNum}${diffTag}`, `${MODIFIER_DEFS[this.modifier].name} · +80% botín`, 'violet');
    } else if (isBossStage) {
      const modInfo = this.modifier !== 'none' ? ` · ${MODIFIER_DEFS[this.modifier].name}` : '';
      this.showBanner(`STAGE ${stageNum} · JEFE`, `${worldName}${diffTag}${modInfo}`, 'rose');
    } else if (this.modifier !== 'none') {
      this.showBanner(`STAGE ${stageNum}${diffTag}`, `${MODIFIER_DEFS[this.modifier].name} — ${MODIFIER_DEFS[this.modifier].desc}`, 'amber');
    } else {
      this.showBanner(`STAGE ${stageNum}${diffTag}`, `${worldName} · Objetivo: ${this.killsTarget}`, 'cyan');
    }
  }

  private getStageDifficultyMultiplier(): number {
    if (this.mode === 'infinite' || this.mode === 'daily' || this.mode === 'rush') return 1;
    return Math.pow(1 + STAGE_DIFFICULTY_STEP, Math.max(0, this.stage - 1));
  }

  private getStageDifficultyPct(): number {
    return Math.round((this.getStageDifficultyMultiplier() - 1) * 100);
  }

  private resetPowerUps(): void {
    this.chronoLeft = 0;
    this.furyLeft = 0;
    this.hasteLeft = 0;
    this.midasLeft = 0;
    this.critCoreLeft = 0;
    this.aegisLeft = 0;
    this.cloneLeft = 0;
    this.vampLeft = 0;
  }

  private getStageHpScale(): number {
    const worldMult = WORLD_DEFS[this.save.selectedWorld].hpMult;
    const diffMult = DIFFICULTY_DEFS[this.save.difficulty].hpMult;
    const stageStepMult = this.getStageDifficultyMultiplier();
    const base =
      this.mode === 'infinite' || this.mode === 'rush'
        ? 1 + (this.stats.elapsedTime / 60) * 0.65 + this.stats.kills * 0.012
        : this.mode === 'daily'
        ? 1.55
        : 1 + (this.stage - 1) * 0.08;
    return base * worldMult * diffMult * stageStepMult;
  }

  private spawnEnemy(forcedType?: EnemyType, x?: number, y?: number, isSplitChild = false): void {
    // Keep late-game swarms bounded on mobile/low-memory devices; bosses always spawn.
    if (this.enemies.length >= MAX_ACTIVE_ENEMIES && forcedType !== 'boss') return;
    const scale = this.getStageHpScale();
    const speedCap = this.save.difficulty === 'impossible' ? 2.45 : this.save.difficulty === 'omega' ? 2.15 : 1.85;
    const stageSpeedStep = Math.min(speedCap, this.getStageDifficultyMultiplier());
    const diffSpeed = DIFFICULTY_DEFS[this.save.difficulty].speedMult * stageSpeedStep;
    let sx = x ?? CORE_X;
    let sy = y ?? 90;

    if (x === undefined || y === undefined) {
      const side = Math.floor(Math.random() * 4);
      if (side === 0) {
        sx = 30 + Math.random() * (ARENA_W - 60);
        sy = 78;
      } else if (side === 1) {
        sx = 30 + Math.random() * (ARENA_W - 60);
        sy = ARENA_H - 122;
      } else if (side === 2) {
        sx = 18;
        sy = 120 + Math.random() * (ARENA_H - 270);
      } else {
        sx = ARENA_W - 18;
        sy = 120 + Math.random() * (ARENA_H - 270);
      }
      if (Math.hypot(sx - this.playerX, sy - this.playerY) < 155) {
        const pushA = Math.atan2(sy - this.playerY, sx - this.playerX) || 0;
        sx = Math.max(18, Math.min(ARENA_W - 18, this.playerX + Math.cos(pushA) * 185));
        sy = Math.max(78, Math.min(ARENA_H - 122, this.playerY + Math.sin(pushA) * 185));
      }
    }

    let type: EnemyType = forcedType ?? 'basic';
    if (!forcedType) {
      const tier =
        this.mode === 'infinite' || this.mode === 'rush'
          ? 1 + Math.floor(this.stats.kills / 16)
          : this.mode === 'daily'
          ? 6
          : this.mode === 'chaos'
          ? Math.max(5, this.stage + 2)
          : this.stage;
      const mimicFloor = 0.985 - (this.save.enhances.omega_luck || 0) * 0.004;
      const r = Math.random();
      if (r > mimicFloor && tier >= 2) {
        type = 'mimic';
      } else if (this.modifier === 'blitz') {
        type = r > 0.62 ? 'sprinter' : r > 0.42 ? 'phantom_ace' : r > 0.26 ? 'twin' : r > 0.13 ? 'void_leech' : 'teleporter';
      } else if (tier >= 7 && r > 0.95) type = 'juggernaut';
      else if (tier >= 6 && r > 0.92) type = 'prism_knight';
      else if (tier >= 6 && r > 0.89) type = 'colossus';
      else if (tier >= 6 && r > 0.85) type = 'magnetar';
      else if (tier >= 5 && r > 0.81) type = 'phantom_ace';
      else if (tier >= 5 && r > 0.77) type = 'void_leech';
      else if (tier >= 5 && r > 0.73) type = 'necro';
      else if (tier >= 4 && r > 0.68) type = 'bomber';
      else if (tier >= 4 && r > 0.63) type = 'teleporter';
      else if (tier >= 5 && r > 0.58) type = 'parasite';
      else if (tier >= 4 && r > 0.52) type = 'healer';
      else if (tier >= 3 && r > 0.46) type = 'sniper';
      else if (tier >= 2 && r > 0.40) type = 'twin';
      else if (tier >= 2 && r > 0.34) type = 'shielder';
      else if (tier >= 4 && r > 0.28) type = 'ghost';
      else if (tier >= 3 && r > 0.22) type = 'splitter';
      else if (tier >= 2 && r > 0.16) type = 'explosive';
      else if (r > 0.10) type = 'sprinter';
      else if (r > 0.05) type = 'armored';
      else type = 'basic';
    }

    const base: EnemyEntity = {
      id: this.nextEnemyId++,
      type,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      radius: 17,
      hp: Math.round(32 * scale),
      maxHp: Math.round(32 * scale),
      speed: (52 + Math.min(24, this.stage * 1.8)) * diffSpeed,
      damage: 1,
      reward: 6 + Math.floor(this.stage * 1.3),
      angle: 0,
      spin: (Math.random() - 0.5) * 2.5,
      hitFlash: 0,
      slowTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      burnTickAccum: 0,
      freezeTimer: 0,
      ghostTimer: Math.random() * 2,
      ghostAlpha: 1,
      shieldHp: 0,
      maxShieldHp: 0,
      actionTimer: 2.2 + Math.random() * 1.2,
      telegraphTimer: 0,
      aimAngle: 0,
      attachedToCore: false,
      isSplitChild,
      isElite: false,
      eliteAffix: 'none',
      bossKind: 0,
      bossPhase: 1,
      bossActionTimer: 2.5,
      bossTelegraphTimer: 0,
      bossTelegraphType: 'none',
      bossDashAngle: 0,
      bossDashingTimer: 0,
      lastBladeHitMap: {},
      squash: 0,
      wobbleSeed: Math.random() * Math.PI * 2,
    };

    if (type === 'armored') {
      base.radius = 22;
      base.hp = Math.round(78 * scale);
      base.maxHp = base.hp;
      base.speed = (38 + Math.min(14, this.stage)) * diffSpeed;
      base.reward = 11 + Math.floor(this.stage * 1.8);
    } else if (type === 'sprinter') {
      base.radius = 14;
      base.hp = Math.round(24 * scale);
      base.maxHp = base.hp;
      base.speed = (92 + Math.min(34, this.stage * 2.5)) * diffSpeed;
      base.reward = 8 + Math.floor(this.stage * 1.4);
    } else if (type === 'explosive') {
      base.radius = 19;
      base.hp = Math.round(38 * scale);
      base.maxHp = base.hp;
      base.speed = (56 + Math.min(20, this.stage * 1.4)) * diffSpeed;
      base.reward = 10 + Math.floor(this.stage * 1.5);
    } else if (type === 'splitter') {
      base.radius = isSplitChild ? 13 : 20;
      base.hp = Math.round((isSplitChild ? 20 : 52) * scale);
      base.maxHp = base.hp;
      base.speed = (isSplitChild ? 66 : 46) * diffSpeed;
      base.reward = isSplitChild ? 4 : 11 + Math.floor(this.stage * 1.6);
    } else if (type === 'ghost') {
      base.radius = 16;
      base.hp = Math.round(36 * scale);
      base.maxHp = base.hp;
      base.speed = 62 * diffSpeed;
      base.reward = 12 + Math.floor(this.stage * 1.8);
    } else if (type === 'shielder') {
      base.radius = 20;
      base.hp = Math.round(48 * scale);
      base.maxHp = base.hp;
      base.shieldHp = Math.round(34 * scale);
      base.maxShieldHp = base.shieldHp;
      base.speed = 42 * diffSpeed;
      base.reward = 13 + Math.floor(this.stage * 1.7);
    } else if (type === 'sniper') {
      base.radius = 16;
      base.hp = Math.round(32 * scale);
      base.maxHp = base.hp;
      base.speed = 46 * diffSpeed;
      base.actionTimer = 2.0;
      base.reward = 14 + Math.floor(this.stage * 1.8);
    } else if (type === 'healer') {
      base.radius = 17;
      base.hp = Math.round(42 * scale);
      base.maxHp = base.hp;
      base.speed = 40 * diffSpeed;
      base.actionTimer = 2.4;
      base.reward = 15 + Math.floor(this.stage * 1.8);
    } else if (type === 'parasite') {
      base.radius = 13;
      base.hp = Math.round(28 * scale);
      base.maxHp = base.hp;
      base.speed = 104 * diffSpeed;
      base.reward = 13 + Math.floor(this.stage * 1.6);
    } else if (type === 'teleporter') {
      base.radius = 15;
      base.hp = Math.round(38 * scale);
      base.maxHp = base.hp;
      base.speed = 54 * diffSpeed;
      base.actionTimer = 2.6;
      base.reward = 16 + Math.floor(this.stage * 2);
    } else if (type === 'necro') {
      base.radius = 19;
      base.hp = Math.round(58 * scale);
      base.maxHp = base.hp;
      base.speed = 36 * diffSpeed;
      base.actionTimer = 3.2;
      base.reward = 18 + Math.floor(this.stage * 2.1);
    } else if (type === 'magnetar') {
      base.radius = 22;
      base.hp = Math.round(86 * scale);
      base.maxHp = base.hp;
      base.speed = 34 * diffSpeed;
      base.actionTimer = 2.8;
      base.reward = 20 + Math.floor(this.stage * 2.2);
    } else if (type === 'mimic') {
      base.radius = 18;
      base.hp = Math.round(62 * scale);
      base.maxHp = base.hp;
      base.speed = 86 * diffSpeed;
      base.actionTimer = 9;
      base.reward = 65 + Math.floor(this.stage * 6);
    } else if (type === 'twin') {
      base.radius = 14;
      base.hp = Math.round(30 * scale);
      base.maxHp = base.hp;
      base.speed = (84 + Math.min(28, this.stage * 2)) * diffSpeed;
      base.reward = 10 + Math.floor(this.stage * 1.5);
    } else if (type === 'colossus') {
      base.radius = 25;
      base.hp = Math.round(132 * scale);
      base.maxHp = base.hp;
      base.shieldHp = Math.round(52 * scale);
      base.maxShieldHp = base.shieldHp;
      base.speed = 32 * diffSpeed;
      base.damage = 2;
      base.reward = 28 + Math.floor(this.stage * 2.5);
    } else if (type === 'bomber') {
      base.radius = 18;
      base.hp = Math.round(44 * scale);
      base.maxHp = base.hp;
      base.speed = 40 * diffSpeed;
      base.actionTimer = 2.6;
      base.reward = 16 + Math.floor(this.stage * 1.9);
    } else if (type === 'juggernaut') {
      base.radius = 27;
      base.hp = Math.round(185 * scale);
      base.maxHp = base.hp;
      base.shieldHp = Math.round(85 * scale);
      base.maxShieldHp = base.shieldHp;
      base.speed = 30 * diffSpeed;
      base.damage = 2;
      base.actionTimer = 3.2;
      base.reward = 36 + Math.floor(this.stage * 2.9);
    } else if (type === 'phantom_ace') {
      base.radius = 15;
      base.hp = Math.round(46 * scale);
      base.maxHp = base.hp;
      base.speed = 108 * diffSpeed;
      base.actionTimer = 2.2;
      base.reward = 22 + Math.floor(this.stage * 2.2);
    } else if (type === 'void_leech') {
      base.radius = 14;
      base.hp = Math.round(38 * scale);
      base.maxHp = base.hp;
      base.speed = 96 * diffSpeed;
      base.actionTimer = 2.0;
      base.reward = 20 + Math.floor(this.stage * 2.1);
    } else if (type === 'prism_knight') {
      base.radius = 21;
      base.hp = Math.round(72 * scale);
      base.maxHp = base.hp;
      base.shieldHp = Math.round(60 * scale);
      base.maxShieldHp = base.shieldHp;
      base.speed = 44 * diffSpeed;
      base.actionTimer = 2.6;
      base.reward = 26 + Math.floor(this.stage * 2.4);
    } else if (type === 'boss') {
      const bossMult = this.mode === 'bossrush' ? 1.05 : this.mode === 'chaos' ? 1.18 : 1.0;
      const storyCh = this.mode === 'story' ? getStoryChapter(this.storyChapterId) : null;
      const worldOffset =
        this.save.selectedWorld === 'magma'
          ? 5
          : this.save.selectedWorld === 'eclipse'
          ? 6
          : this.save.selectedWorld === 'abyss'
          ? 7
          : this.save.selectedWorld === 'aether'
          ? 4
          : this.save.selectedWorld === 'celestial_forge'
          ? 8
          : this.save.selectedWorld === 'singularity_core'
          ? 9
          : this.save.selectedWorld === 'omega_rift'
          ? 10
          : 0;
      const bossIdx =
        storyCh && storyCh.bossKind !== undefined
          ? storyCh.bossKind % BOSS_NAMES.length
          : this.mode === 'campaign' && this.stage === MAX_CAMPAIGN_STAGES
          ? 8
          : (Math.floor(this.stage / 3) + (this.mode === 'bossrush' ? this.stage : 0) + worldOffset) % BOSS_NAMES.length;
      base.bossKind = bossIdx;
      base.radius = 40;
      base.x = CORE_X;
      base.y = 122;
      base.hp = Math.round(420 * scale * bossMult);
      base.maxHp = base.hp;
      base.speed = 32 * diffSpeed;
      base.damage = 2;
      base.reward = 90 + this.stage * 18;
      this.bossSpawnedInStage = true;
      audio.playBossWarning();
      audio.playBossEntrance();
      this.shakeIntensity = Math.max(this.shakeIntensity, 8);
    }

    // Guarantee Mega Ultra (omega), Imposible (impossible) & Cénit Infinito (zenith = 20x Imposible) enemies are true titans
    if (this.save.difficulty === 'omega' || this.save.difficulty === 'impossible' || this.save.difficulty === 'zenith') {
      const isZen = this.save.difficulty === 'zenith';
      const isImp = this.save.difficulty === 'impossible';
      const worldMult = WORLD_DEFS[this.save.selectedWorld].hpMult;
      const stageMult = this.getStageDifficultyMultiplier();
      const baseRegularMin = isZen ? 9000000 : isImp ? 450000 : 35000;
      const baseBossMin = isZen ? 150000000 : isImp ? 7500000 : 550000;
      const baseShieldMin = isZen ? 2400000 : isImp ? 120000 : 12000;
      const minHp = type === 'boss' ? Math.round(baseBossMin * stageMult * worldMult) : Math.round(baseRegularMin * stageMult * worldMult);
      if (base.hp < minHp) {
        base.hp = minHp;
        base.maxHp = minHp;
      }
      if (base.shieldHp > 0 && base.shieldHp < baseShieldMin) {
        base.shieldHp = Math.round(baseShieldMin * stageMult * worldMult);
        base.maxShieldHp = base.shieldHp;
      }
      if (isZen) {
        base.damage = Math.max(base.damage, type === 'boss' || type === 'colossus' || type === 'juggernaut' ? 6 : 4);
      } else if (isImp) {
        base.damage = Math.max(base.damage, type === 'boss' || type === 'colossus' || type === 'juggernaut' ? 3 : 2);
      } else if (type === 'armored' || type === 'colossus' || type === 'juggernaut' || type === 'boss') {
        base.damage = Math.max(base.damage, 2);
      }
    }

    // Elite affix roll (V3/V5/V7)
    if (type !== 'boss' && type !== 'mimic' && !isSplitChild) {
      const eliteBase =
        this.save.difficulty === 'zenith'
          ? 0.82
          : this.save.difficulty === 'impossible'
          ? 0.58
          : this.save.difficulty === 'omega'
          ? 0.38
          : this.mode === 'chaos'
          ? 0.16
          : this.save.selectedWorld === 'singularity_core'
          ? 0.18
          : this.save.selectedWorld === 'abyss'
          ? 0.12
          : this.save.difficulty === 'chaos'
          ? 0.14
          : 0.055;
      const eliteModMult =
        (this.modifier === 'elite_rain' || this.modifier === 'pure_chaos' || this.activeChaosEvent === 'shadow_horde' ? 2.6 : 1) *
        (this.modifier === 'double_boss' ? 1.8 : 1);
      const eliteCap = this.save.difficulty === 'zenith' ? 0.98 : this.save.difficulty === 'impossible' ? 0.90 : 0.78;
      if (Math.random() < Math.min(eliteCap, eliteBase * eliteModMult)) {
        const affixes: EliteAffix[] = ['armored', 'swift', 'vampiric', 'explosive'];
        base.isElite = true;
        base.eliteAffix = affixes[Math.floor(Math.random() * affixes.length)];
        base.radius = Math.round(base.radius * 1.18);
        base.hp = Math.round(base.hp * (base.eliteAffix === 'armored' ? 2.2 : 1.75));
        base.maxHp = base.hp;
        if (base.eliteAffix === 'swift') base.speed *= 1.32;
        if (this.save.difficulty === 'omega' || this.save.difficulty === 'impossible' || this.save.difficulty === 'zenith') {
          base.damage = Math.max(base.damage, this.save.difficulty === 'zenith' ? 5 : 2);
        }
        base.reward = Math.round(base.reward * 2.5);
      }
    }

    this.enemies.push(base);
  }

  // ---------- Core Calculations ----------

  private getGlobalPower(): number {
    const coreMult = 1 + (this.save.coreLevel - 1) * 0.14;
    const runMult = 1 + this.runUpgrades.damage * 0.2;
    const shuttleMult = this.shuttleActiveLeft > 0 ? 1.45 : 1;
    const furyMult = this.furyLeft > 0 ? 2 : 1;
    const enhMult =
      1 +
      (this.save.enhances.chaos_edge || 0) * 0.09 +
      (this.save.enhances.omega_core || 0) * 0.18 +
      (this.save.enhances.v5_titan || 0) * 0.2 +
      (this.save.enhances.everest_power || 0) * 0.24;
    const ascMult = getAscensionMultiplier(this.save.ascensions || 0);
    const chaosEventMult = this.activeChaosEvent === 'chaos_overdrive' ? 1.8 : 1;
    const synCount = detectRingSynergies(this.save.rings).length;
    const harmonyPassive = synCount >= 2 ? 1.25 : synCount >= 1 ? 1.1 : 1;
    const harmonyRelic = this.hasRelic('harmony_core') ? 1 + synCount * 0.25 : 1;
    const monolithRelic = this.hasRelic('monolith_seal') ? 1 + synCount * 0.3 : 1;
    const pilotMult = 1 + getPilotInfo(this.save).bonusPct / 100;
    const vampRelicMult = this.hasRelic('vamp_fang_v4') ? 1.15 : 1;
    const titanRelicMult = this.hasRelic('titan_heart') ? 1.18 : 1;
    const everestRelicMult =
      (this.hasRelic('everest_crest') ? 1.28 : 1) *
      (this.hasRelic('everest_heart') ? 1.32 : 1) *
      (this.hasRelic('obsidian_tooth') && (this.save.difficulty === 'impossible' || this.save.difficulty === 'zenith') ? 1.3 : 1);
    const overlordMult = this.skills.overlord.activeLeft > 0 ? 1.25 : 1;
    const cardMasterMult = 1 + (this.save.enhances.card_master || 0) * 0.15;
    const cardDmgMult =
      1 +
      ((this.activeCards.card_omega_dmg || 0) * 0.35 +
        (this.activeCards.card_v5_frenzy || 0) * 0.45 +
        (this.activeCards.card_titan_slam || 0) * 0.32 +
        (this.activeCards.card_valkyrie_siphon || 0) * 0.18) *
        cardMasterMult;
    return (
      coreMult *
      runMult *
      shuttleMult *
      furyMult *
      enhMult *
      ascMult *
      chaosEventMult *
      harmonyPassive *
      harmonyRelic *
      monolithRelic *
      pilotMult *
      vampRelicMult *
      titanRelicMult *
      everestRelicMult *
      overlordMult *
      cardDmgMult
    );
  }

  private getSkillPower(): number {
    const cardMasterMult = 1 + (this.save.enhances.card_master || 0) * 0.15;
    return (
      this.getGlobalPower() *
      (1 + this.save.tree.core_power * 0.15) *
      (1 + (this.save.enhances.prism_amp || 0) * 0.16 + (this.save.enhances.valkyrie_grace || 0) * 0.18) *
      (this.hasRelic('void_prism') ? 1.25 : 1) *
      (this.hasRelic('quasar_cell') ? 1.35 : 1) *
      (1 + (this.activeCards.card_void_burst || 0) * 0.25 * cardMasterMult)
    );
  }

  private getOrbitScale(): number {
    const cardMasterMult = 1 + (this.save.enhances.card_master || 0) * 0.15;
    return (
      (1 +
        (this.save.tree.blade_speed || 0) * 0.04 +
        (this.save.enhances.blade_resonance || 0) * 0.04 +
        (this.save.enhances.overlord_aura || 0) * 0.04 +
        (this.save.enhances.aurora_speed || 0) * 0.05 +
        (this.activeCards.card_monolith_reach || 0) * 0.14 * cardMasterMult) *
      (this.shuttleActiveLeft > 0 ? 1.32 : 1) *
      (this.hasteLeft > 0 ? 1.25 : 1) *
      (this.skills.overlord.activeLeft > 0 ? 1.32 : 1) *
      (this.hasRelic('giant_ring') ? 1.15 : 1) *
      (this.hasRelic('monolith_seal') ? 1.2 : 1)
    );
  }

  private getBaseBladeDamage(type: BladeType): number {
    const def = BLADE_DEFS[type];
    const lvl = this.save.bladeLevels[type] || 1;
    const lvlMult = 1 + (lvl - 1) * 0.16;
    return def.baseDmg * lvlMult * this.getGlobalPower();
  }

  private getCritChance(): number {
    const ringSyns = detectRingSynergies(this.save.rings);
    const cardMasterMult = 1 + (this.save.enhances.card_master || 0) * 0.15;
    const base =
      0.1 +
      this.runUpgrades.crit * 0.045 +
      (this.save.enhances.lucky_spin || 0) * 0.015 +
      (this.save.enhances.obsidian_crit || 0) * 0.03;
    const overBonus = this.skills.overdrive.activeLeft > 0 ? 0.22 : 0;
    const shuttleBonus = this.shuttleActiveLeft > 0 ? 0.35 : 0;
    const critPowerBonus = this.critCoreLeft > 0 ? 0.5 : 0;
    const chaosFrenzyBonus =
      this.activeChaosEvent === 'total_frenzy' ? 0.2 : this.activeChaosEvent === 'rainbow_frenzy' ? 0.3 : 0;
    const relicBonus =
      (this.hasRelic('prism_lens') ? 0.08 : 0) +
      (this.hasRelic('void_prism') ? 0.1 : 0) +
      (this.hasRelic('glacier_lens') ? 0.1 : 0) +
      (this.hasRelic('zenith_halo') ? 0.18 : 0);
    const synBonus = ringSyns.includes('quantum_rift') ? 0.15 : 0;
    const cardCritBonus = (this.activeCards.card_crit_surge || 0) * 0.15 * cardMasterMult;
    return Math.min(0.95, base + overBonus + shuttleBonus + critPowerBonus + chaosFrenzyBonus + relicBonus + synBonus + cardCritBonus);
  }

  private getCritMultiplier(): number {
    const cardMasterMult = 1 + (this.save.enhances.card_master || 0) * 0.15;
    return (
      1.75 +
      this.save.tree.crit_matrix * 0.16 +
      (this.save.enhances.omega_core || 0) * 0.1 +
      (this.save.enhances.lucky_spin || 0) * 0.18 +
      (this.save.enhances.obsidian_crit || 0) * 0.25 +
      (this.hasRelic('prism_lens') ? 0.25 : 0) +
      (this.hasRelic('obsidian_tooth') ? 0.45 : 0) +
      (this.critCoreLeft > 0 ? 0.5 : 0) +
      (this.activeCards.card_crit_surge || 0) * 0.35 * cardMasterMult +
      (this.activeCards.card_prism_chain || 0) * 0.4 * cardMasterMult
    );
  }

  private getCoinMultiplier(): number {
    const cardMasterMult = 1 + (this.save.enhances.card_master || 0) * 0.15;
    const modMult =
      this.modifier === 'ultra_greed'
        ? 2.4
        : this.modifier === 'pure_chaos'
        ? 2.0
        : this.modifier === 'blitz'
        ? 1.8
        : this.modifier === 'hyper_speed'
        ? 1.6
        : this.modifier === 'neon_storm'
        ? 1.5
        : this.modifier === 'double_boss' || this.modifier === 'frenzy'
        ? 1.45
        : this.modifier === 'coin_rain'
        ? 1.25
        : 1;
    const modeMult =
      this.mode === 'bossrush'
        ? BOSS_RUSH_COIN_MULT
        : this.mode === 'chaos'
        ? 1.8
        : this.mode === 'story'
        ? 1.25
        : this.mode === 'horde'
        ? 1.25
        : this.mode === 'rush'
        ? 1.35
        : 1;
    const worldMult = WORLD_DEFS[this.save.selectedWorld].rewardMult;
    const diffMult = DIFFICULTY_DEFS[this.save.difficulty].rewardMult;
    const relicMult =
      (this.hasRelic('gold_magnet') ? 1.25 : 1) *
      (this.hasRelic('gravity_anchor') ? 1.2 : 1) *
      (this.hasRelic('hyper_magnet') ? 1.35 : 1) *
      (this.hasRelic('zenith_halo') ? 1.45 : 1) *
      (this.hasRelic('fnf_mic') && this.stats.currentStreak >= 7 ? 1.25 : 1);
    const midasMult = this.midasLeft > 0 ? 2 : 1;
    const goldenTideMult =
      this.activeChaosEvent === 'rainbow_frenzy' ? 2.0 : this.activeChaosEvent === 'golden_tide' ? 1.85 : 1;
    const enhMult =
      1 +
      (this.save.enhances.dark_fortune || 0) * 0.1 +
      (this.save.enhances.story_wisdom || 0) * 0.18 +
      (this.save.enhances.infinite_greed || 0) * 0.22 +
      (this.save.enhances.valkyrie_grace || 0) * 0.28;
    const rankMult = 1 + getComboRankBonus(getComboRank(this.stats.currentStreak));
    const ascMult = getAscensionMultiplier(this.save.ascensions || 0);
    const droneGoldMult =
      (this.save.equippedDrones.includes('drone_gold') ? 1.25 : 1) *
      (this.save.equippedDrones.includes('drone_zenith') ? 1.35 : 1);
    const cardGoldMult =
      1 +
      ((this.activeCards.card_gold_rush || 0) * 0.25 +
        (this.activeCards.card_luck_overload || 0) * 0.5 +
        (this.activeCards.card_zenith_gold || 0) * 0.35) *
        cardMasterMult;
    return (
      (1 + this.runUpgrades.greed * 0.18) *
      modMult *
      modeMult *
      worldMult *
      diffMult *
      relicMult *
      midasMult *
      goldenTideMult *
      enhMult *
      rankMult *
      ascMult *
      droneGoldMult *
      cardGoldMult *
      CAMPAIGN_ECONOMY_SCALE
    );
  }

  private getPan(x: number): number {
    return Math.max(-0.9, Math.min(0.9, (x / ARENA_W) * 2 - 1));
  }

  private getContinueCost(): number {
    return 60 + this.stats.continuesUsed * 60;
  }

  private vibrate(ms: number): void {
    if (!this.save.settings.vibration) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore on unsupported webviews
      }
    }
  }

  private showBanner(title: string, subtitle: string, tone: BannerEvent['tone']): void {
    this.banner = { id: this.bannerSeq++, title, subtitle, tone };
    this.bannerTimer = 2.25;
  }

  // ---------- Main Update Loop ----------

  private update(rawDt: number): void {
    this.worldTime += rawDt;

    // Ambient floating stars always move
    for (const s of this.ambientStars) {
      s.y += s.v * rawDt;
      if (s.y > ARENA_H) {
        s.y = -4;
        s.x = Math.random() * ARENA_W;
      }
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= rawDt;
      if (this.bannerTimer <= 0) this.banner = null;
    }

    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - rawDt * 28);
    }

    this.corePulse = Math.max(0, this.corePulse - rawDt * 2.2);
    this.coreHitFlash = Math.max(0, this.coreHitFlash - rawDt * 4.5);
    this.coreSquash = Math.max(0, this.coreSquash - rawDt * 3.8);

    if (this.phase === 'title') {
      this.updateTitleAttract(rawDt);
      return;
    }

    if (this.phase !== 'playing') {
      this.updateParticlesAndTexts(rawDt * 0.5);
      return;
    }

    if (this.pendingCards.length > 0) {
      this.updateParticlesAndTexts(rawDt * 0.25);
      return;
    }

    this.updatePlayerMovement(rawDt);

    // Brief hitstop for juicy heavy impacts
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      this.updateParticlesAndTexts(rawDt * 0.25);
      return;
    }

    const dt = rawDt * this.save.settings.speed;
    this.stats.elapsedTime += dt;
    this.stats.dps = this.stats.elapsedTime > 0.25 ? Math.round(this.stats.damageDealt / this.stats.elapsedTime) : 0;

    // Contrarreloj (90s Rush Mode countdown & victory)
    if (this.mode === 'rush') {
      this.rushTimeLeft = Math.max(0, this.rushTimeLeft - dt);
      if (this.rushTimeLeft <= 0) {
        const bonusCoins = Math.round((80 + this.stats.kills * 2) * this.getCoinMultiplier());
        const bonusCrystals = 2 + Math.floor(this.stats.kills / 35);
        this.save.coins += bonusCoins;
        this.runCoins += bonusCoins;
        this.stats.coinsEarned += bonusCoins;
        this.save.crystals += bonusCrystals;
        this.stats.crystalsEarned += bonusCrystals;
        audio.playStageClear();
        this.finalizeRunStats();
        this.phase = 'victory';
        this.emitHud();
        return;
      }
    }

    // Cooldowns & active timers (Time Warp Chaos Event speeds cooldowns)
    const cdTick = this.activeChaosEvent === 'time_warp' ? dt * 1.65 : dt;
    for (const id of SKILL_ORDER) {
      const sk = this.skills[id];
      if (sk.cooldownLeft > 0) sk.cooldownLeft = Math.max(0, sk.cooldownLeft - cdTick);
      if (sk.activeLeft > 0) sk.activeLeft = Math.max(0, sk.activeLeft - dt);
    }

    // Auto-Skills assistant for effortless 1-finger play
    if (this.save.settings.autoSkills) {
      this.autoSkillTimer -= rawDt;
      if (this.autoSkillTimer <= 0) {
        this.autoSkillTimer = 0.35;
        if (this.shuttleCharge >= 100 && this.shuttleActiveLeft <= 0 && this.enemies.length >= 2) {
          this.triggerShuttleBurst();
        } else {
          const nearby = this.enemies.some(
            (e) => e.attachedToCore || Math.hypot(e.x - this.playerX, e.y - this.playerY) < 225
          );
          if (nearby) {
            if (this.skills.overlord.cooldownLeft <= 0.01) this.triggerSkill('overlord');
            else if (this.skills.prismbeam.cooldownLeft <= 0.01) this.triggerSkill('prismbeam');
            else if (this.skills.overdrive.cooldownLeft <= 0.01) this.triggerSkill('overdrive');
            else if (this.skills.laser.cooldownLeft <= 0.01) this.triggerSkill('laser');
            else if (this.skills.blackhole.cooldownLeft <= 0.01) this.triggerSkill('blackhole');
            else if (this.skills.meteor.cooldownLeft <= 0.01) this.triggerSkill('meteor');
            else if (this.skills.storm.cooldownLeft <= 0.01) this.triggerSkill('storm');
            else if (this.skills.pulse.cooldownLeft <= 0.01) this.triggerSkill('pulse');
          }
          if (this.enemies.length >= 4 && this.skills.chrono.cooldownLeft <= 0.01) {
            this.triggerSkill('chrono');
          }
          if ((this.hp < this.maxHp || this.shieldHp === 0) && this.enemies.length > 0 && this.skills.vault.cooldownLeft <= 0.01) {
            this.triggerSkill('vault');
          }
        }
      }
    }

    // Blackhole gravity tick
    if (this.skills.blackhole.activeLeft > 0) {
      this.blackholeTickAccum += dt;
      if (this.blackholeTickAccum >= 0.35) {
        this.blackholeTickAccum = 0;
        const gDmg = Math.max(5, Math.round(this.getSkillPower() * 16));
        for (const en of this.enemies) {
          if (Math.hypot(en.x - this.playerX, en.y - this.playerY) <= 270) {
            this.damageEnemy(en, gDmg, 'void', false, true);
          }
        }
      }
    }

    // Laser beam visual fade
    for (let li = this.laserBeams.length - 1; li >= 0; li--) {
      this.laserBeams[li].life -= dt;
      if (this.laserBeams[li].life <= 0) this.laserBeams.splice(li, 1);
    }

    // Ally meteor orbital strikes
    for (let mi = this.allyMeteors.length - 1; mi >= 0; mi--) {
      const m = this.allyMeteors[mi];
      m.timer += dt;
      if (m.timer >= m.duration) {
        this.pools.spawnWave(m.x, m.y, m.radius, '#fb923c', 0.36, 7, 'visual');
        this.pools.spawnBurst(m.x, m.y, '#fdba74', 18, 175, 'spark');
        this.shakeIntensity = Math.max(this.shakeIntensity, 5.5);
        for (const en of this.enemies) {
          if (Math.hypot(en.x - m.x, en.y - m.y) <= m.radius + en.radius) {
            this.damageEnemy(en, m.damage, 'fire', Math.random() < this.getCritChance() + 0.15, false);
          }
        }
        this.allyMeteors.splice(mi, 1);
      }
    }

    // Enhance shield_regen: periodic automatic shield recovery
    const shRegenLvl = this.save.enhances.shield_regen || 0;
    if (shRegenLvl > 0 && this.shieldHp < 6) {
      this.shieldRegenAccum += dt;
      const shInterval = Math.max(10, 28 - shRegenLvl * 3);
      if (this.shieldRegenAccum >= shInterval) {
        this.shieldRegenAccum = 0;
        this.shieldHp += 1;
        this.pools.spawnWave(this.playerX, this.playerY, 78, '#34d399', 0.34, 4, 'visual');
        this.pools.spawnText(this.playerX, this.playerY - 46, '+1 ESCUDO', '#34d399', true, 12);
      }
    } else {
      this.shieldRegenAccum = 0;
    }

    if (this.synergyWindowLeft > 0) {
      this.synergyWindowLeft = Math.max(0, this.synergyWindowLeft - dt);
      if (this.synergyWindowLeft === 0) this.lastSkillId = null;
    }

    if (this.skills.storm.activeLeft > 0) {
      this.stormSpawnAccum -= dt;
      if (this.stormSpawnAccum <= 0) {
        this.stormSpawnAccum = 0.42;
        this.fireStormVolley(5, this.getSkillPower() * 24, '#fb7185');
      }
    }

    if (this.tornadoTimer > 0) {
      this.tornadoTimer -= dt;
      this.stormSpawnAccum -= dt;
      if (this.stormSpawnAccum <= 0) {
        this.stormSpawnAccum = 0.28;
        this.fireStormVolley(3, this.getSkillPower() * 22, '#f43f5e');
      }
    }

    // Passive heart regeneration: 35s at level 0, faster with Regeneración Vital
    if (this.hp < this.maxHp) {
      this.regenAccum += dt;
      const interval = this.getRegenInterval();
      if (this.regenAccum >= interval) {
        this.regenAccum = 0;
        this.hp = Math.min(this.maxHp, this.hp + 1);
        audio.playHeartRegen();
        this.pools.spawnWave(this.playerX, this.playerY, 92, '#34d399', 0.42, 4, 'visual');
        this.pools.spawnText(this.playerX, this.playerY - 44, '+1 ♥', '#34d399', true, 16);
      }
    } else {
      this.regenAccum = 0;
    }

    // Combo multiplier decay
    if (this.streakTimer > 0) {
      this.streakTimer -= dt;
      if (this.streakTimer <= 0) {
        this.stats.currentStreak = 0;
        this.multiplier = 1;
      }
    }

    // Coin Rain modifier
    if (this.modifier === 'coin_rain') {
      this.modifierSpawnAccum += dt;
      if (this.modifierSpawnAccum >= 0.72) {
        this.modifierSpawnAccum = 0;
        const cx = 42 + Math.random() * (ARENA_W - 84);
        const cy = 110 + Math.random() * (ARENA_H - 270);
        this.pools.spawnCoin(cx, cy, 4 + Math.floor(this.stage * 0.7), Math.random() < 0.04, false);
      }
    }

    if (this.dashCooldownLeft > 0) this.dashCooldownLeft = Math.max(0, this.dashCooldownLeft - dt);
    if (this.dashInvulnLeft > 0) this.dashInvulnLeft = Math.max(0, this.dashInvulnLeft - rawDt);
    if (this.chronoLeft > 0) this.chronoLeft = Math.max(0, this.chronoLeft - dt);
    if (this.furyLeft > 0) this.furyLeft = Math.max(0, this.furyLeft - dt);
    if (this.hasteLeft > 0) this.hasteLeft = Math.max(0, this.hasteLeft - dt);
    if (this.midasLeft > 0) this.midasLeft = Math.max(0, this.midasLeft - dt);
    if (this.critCoreLeft > 0) this.critCoreLeft = Math.max(0, this.critCoreLeft - dt);
    if (this.aegisLeft > 0) this.aegisLeft = Math.max(0, this.aegisLeft - rawDt);
    if (this.cloneLeft > 0) this.cloneLeft = Math.max(0, this.cloneLeft - dt);
    if (this.vampLeft > 0) this.vampLeft = Math.max(0, this.vampLeft - dt);
    if (this.chronoHeartCd > 0) this.chronoHeartCd = Math.max(0, this.chronoHeartCd - rawDt);
    if (this.hp > 0 && this.hp <= Math.max(1, Math.floor(this.maxHp * 0.25))) {
      this.lowHpHeartbeatTimer -= rawDt;
      if (this.lowHpHeartbeatTimer <= 0) {
        this.lowHpHeartbeatTimer = 1.15;
        audio.playHeartbeat();
      }
    } else {
      this.lowHpHeartbeatTimer = 0.25;
    }

    // V4.0 & Plus Orbiting Companion Drones
    const droneCmdMult = 1 + (this.save.enhances.drone_command || 0) * 0.18;
    const cardMasterMult = 1 + (this.save.enhances.card_master || 0) * 0.15;
    const cardDroneMult = 1 + (this.activeCards.card_drone_overclock || 0) * 0.45 * cardMasterMult;
    const totalDroneMult = droneCmdMult * cardDroneMult;
    for (let di = 0; di < this.save.equippedDrones.length; di++) {
      const did = this.save.equippedDrones[di];
      const def = DRONE_DEFS[did];
      const dLvl = this.save.droneLevels[did] || 1;
      const lvlScale = (1 + (dLvl - 1) * 0.22) * totalDroneMult;
      this.droneTimers[did] -= dt * totalDroneMult;
      if (this.droneTimers[did] <= 0) {
        const orbitA = this.worldTime * 1.9 + (di * Math.PI * 2) / Math.max(1, this.save.equippedDrones.length);
        const dx = this.playerX + Math.cos(orbitA) * (CORE_RADIUS + 34);
        const dy = this.playerY + Math.sin(orbitA) * (CORE_RADIUS + 34);
        if (did === 'drone_repair') {
          this.droneTimers[did] = Math.max(8, def.fireCd - (dLvl - 1) * 1.1);
          if (this.shieldHp < 6) {
            this.shieldHp += 1;
            this.pools.spawnWave(this.playerX, this.playerY, 70, '#34d399', 0.32, 3, 'visual');
            this.pools.spawnText(dx, dy - 10, '+1 ESCUDO', '#34d399', false, 11);
          } else if (this.hp < this.maxHp) {
            this.hp = Math.min(this.maxHp, this.hp + 1);
            this.pools.spawnText(dx, dy - 10, '+1 ♥', '#34d399', true, 12);
          }
        } else if (did === 'drone_shield') {
          this.droneTimers[did] = Math.max(5.5, def.fireCd - (dLvl - 1) * 0.8);
          for (const p of this.pools.projectiles) {
            if (p.active && Math.hypot(p.x - this.playerX, p.y - this.playerY) < 165) {
              p.active = false;
              this.pools.spawnBurst(p.x, p.y, '#38bdf8', 4, 80, 'spark');
            }
          }
          if (this.shieldHp < 10) {
            this.shieldHp += 1;
            this.pools.spawnWave(this.playerX, this.playerY, 86, '#38bdf8', 0.34, 4, 'visual');
            this.pools.spawnText(dx, dy - 12, '+1 ESCUDO', '#38bdf8', false, 11);
          }
        } else if (did === 'drone_gold') {
          this.droneTimers[did] = Math.max(0.7, def.fireCd / (1 + (dLvl - 1) * 0.08));
          for (const c of this.pools.coins) {
            if (c.active) c.magnetized = true;
          }
          if (this.enemies.length > 0) {
            const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
            this.pools.spawnArc(dx, dy, target.x, target.y, '#fbbf24', 0.16);
            this.damageEnemy(target, Math.round(this.getSkillPower() * 14 * lvlScale), 'solar', false, true);
          }
        } else if (this.enemies.length > 0) {
          this.droneTimers[did] = Math.max(0.45, def.fireCd / (1 + (dLvl - 1) * 0.08));
          let nearest = this.enemies[0];
          let bestD = Infinity;
          for (const e of this.enemies) {
            const dist = Math.hypot(e.x - dx, e.y - dy);
            if (dist < bestD) {
              bestD = dist;
              nearest = e;
            }
          }
          if (did === 'drone_laser') {
            this.pools.spawnArc(dx, dy, nearest.x, nearest.y, '#38bdf8', 0.16);
            this.damageEnemy(nearest, Math.round(this.getSkillPower() * 24 * lvlScale), 'electric', false, true);
          } else if (did === 'drone_frost') {
            this.pools.spawnArc(dx, dy, nearest.x, nearest.y, '#67e8f9', 0.18);
            nearest.slowTimer = Math.max(nearest.slowTimer, 2.2);
            if (Math.random() < 0.2 + dLvl * 0.04) nearest.freezeTimer = Math.max(nearest.freezeTimer, 0.85);
            this.damageEnemy(nearest, Math.round(this.getSkillPower() * 18 * lvlScale), 'ice', false, true);
          } else if (did === 'drone_nova') {
            this.pools.spawnArc(dx, dy, nearest.x, nearest.y, '#fb923c', 0.18);
            this.triggerExplosion(nearest.x, nearest.y, 72, Math.round(this.getSkillPower() * 22 * lvlScale), true);
          } else if (did === 'drone_vamp') {
            this.pools.spawnArc(dx, dy, nearest.x, nearest.y, '#f43f5e', 0.18);
            this.damageEnemy(nearest, Math.round(this.getSkillPower() * 20 * lvlScale), 'blood_scythe', false, true);
            if (Math.random() < 0.14 && this.hp < this.maxHp) {
              this.hp = Math.min(this.maxHp, this.hp + 1);
              this.pools.spawnText(dx, dy - 12, '+1 ♥', '#fb7185', true, 12);
            }
          } else if (did === 'drone_plasma') {
            this.pools.spawnArc(dx, dy, nearest.x, nearest.y, '#4ade80', 0.18);
            if (nearest.shieldHp > 0) nearest.shieldHp = Math.max(0, nearest.shieldHp - Math.round(this.getSkillPower() * 35 * lvlScale));
            this.damageEnemy(nearest, Math.round(this.getSkillPower() * 28 * lvlScale), 'plasma', false, true);
            this.pools.spawnWave(nearest.x, nearest.y, 48, '#4ade80', 0.2, 2.5, 'visual');
          } else if (did === 'drone_sniper') {
            let prized = this.enemies[0];
            for (const e of this.enemies) {
              if (e.hp > prized.hp) prized = e;
            }
            this.pools.spawnArc(dx, dy, prized.x, prized.y, '#fde047', 0.22);
            audio.playSniperShot();
            this.damageEnemy(prized, Math.round(this.getSkillPower() * 52 * lvlScale), 'astral_lance', true, true);
          } else if (did === 'drone_chaos') {
            this.pools.spawnArc(dx, dy, nearest.x, nearest.y, '#f472b6', 0.18);
            nearest.burnTimer = Math.max(nearest.burnTimer, 2.2);
            nearest.burnDps = Math.max(nearest.burnDps, this.getSkillPower() * 14);
            nearest.slowTimer = Math.max(nearest.slowTimer, 1.8);
            this.damageEnemy(nearest, Math.round(this.getSkillPower() * 26 * lvlScale), 'chaos', Math.random() < 0.4, true);
            this.chainLightning(nearest, Math.round(this.getSkillPower() * 16 * lvlScale), 2, false);
            this.addChaosGauge(4);
          } else if (did === 'drone_aurora') {
            this.pools.spawnArc(dx, dy, nearest.x, nearest.y, '#2dd4bf', 0.2);
            nearest.slowTimer = Math.max(nearest.slowTimer, 2.8);
            nearest.freezeTimer = Math.max(nearest.freezeTimer, 1.0);
            this.damageEnemy(nearest, Math.round(this.getSkillPower() * 34 * lvlScale), 'aurora_arc', false, true);
            this.chainLightning(nearest, Math.round(this.getSkillPower() * 24 * lvlScale), 3, true);
          } else if (did === 'drone_everest') {
            this.pools.spawnWave(this.playerX, this.playerY, 128, '#67e8f9', 0.3, 4, 'visual');
            nearest.freezeTimer = Math.max(nearest.freezeTimer, 1.2);
            nearest.slowTimer = Math.max(nearest.slowTimer, 3.0);
            this.damageEnemy(nearest, Math.round(this.getSkillPower() * 36 * lvlScale), 'everest_frost', false, true);
            if (Math.random() < 0.25 && this.shieldHp < 12) {
              this.shieldHp += 1;
              this.pools.spawnText(dx, dy - 12, '+1 ESCUDO', '#67e8f9', false, 11);
            }
          } else if (did === 'drone_quasar') {
            this.pools.spawnArc(dx, dy, nearest.x, nearest.y, '#a855f7', 0.2);
            if (nearest.shieldHp > 0) nearest.shieldHp = Math.max(0, nearest.shieldHp - Math.round(this.getSkillPower() * 55 * lvlScale));
            this.damageEnemy(nearest, Math.round(this.getSkillPower() * 44 * lvlScale), 'quasar_ring', true, true);
          } else if (did === 'drone_valkyrie') {
            this.pools.spawnArc(dx, dy, nearest.x, nearest.y, '#fbbf24', 0.2);
            this.damageEnemy(nearest, Math.round(this.getSkillPower() * 40 * lvlScale), 'valkyrie_spear', true, true);
            if (Math.random() < 0.18 && this.hp < this.maxHp) {
              this.hp = Math.min(this.maxHp, this.hp + 1);
              this.pools.spawnText(dx, dy - 12, '+1 ♥', '#fbbf24', true, 12);
            }
          } else if (did === 'drone_obsidian') {
            let prized = this.enemies[0];
            for (const e of this.enemies) {
              if (e.hp > prized.hp) prized = e;
            }
            this.pools.spawnArc(dx, dy, prized.x, prized.y, '#f43f5e', 0.22);
            const bonusBoss = prized.type === 'boss' || prized.isElite || prized.shieldHp > 0 ? 3.5 : 1.5;
            this.damageEnemy(prized, Math.round(this.getSkillPower() * 28 * bonusBoss * lvlScale), 'obsidian_fang', true, true);
          } else if (did === 'drone_zenith') {
            this.pools.spawnArc(dx, dy, nearest.x, nearest.y, '#fde047', 0.2);
            this.damageEnemy(nearest, Math.round(this.getSkillPower() * 54 * lvlScale), 'zenith_omega', true, true);
            this.chainLightning(nearest, Math.round(this.getSkillPower() * 32 * lvlScale), 4, true);
            this.addShuttleCharge(5);
            for (const c of this.pools.coins) {
              if (c.active) c.magnetized = true;
            }
          }
        } else {
          this.droneTimers[did] = 0.35;
        }
      }
    }

    // Active Chaos Event ticks (V3/V5)
    if (this.activeChaosEvent !== 'none') {
      this.chaosEventLeft = Math.max(0, this.chaosEventLeft - dt);
      this.chaosEventTickAccum -= dt;
      if (this.chaosEventTickAccum <= 0) {
        if (this.activeChaosEvent === 'meteor_shower' && this.enemies.length > 0) {
          this.chaosEventTickAccum = 0.72;
          const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
          this.triggerExplosion(target.x, target.y, 92, Math.round(this.getSkillPower() * 42), true);
        } else if (this.activeChaosEvent === 'golden_tide') {
          this.chaosEventTickAccum = 0.55;
          const cx = 48 + Math.random() * (ARENA_W - 96);
          const cy = 120 + Math.random() * (ARENA_H - 280);
          this.pools.spawnCoin(cx, cy, 8 + Math.floor(this.stage * 1.2), Math.random() < 0.08, true);
        } else if (this.activeChaosEvent === 'chaos_overdrive' && this.enemies.length > 0) {
          this.chaosEventTickAccum = 0.45;
          const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
          this.pools.spawnArc(this.playerX, this.playerY, target.x, target.y, '#f472b6', 0.2);
          this.damageEnemy(target, this.getSkillPower() * 32, 'chaos', true, false);
        } else if (this.activeChaosEvent === 'omega_apocalypse' && this.enemies.length > 0) {
          this.chaosEventTickAccum = 0.48;
          const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
          this.triggerExplosion(target.x, target.y, 112, Math.round(this.getSkillPower() * 58), true);
          this.pools.spawnArc(this.playerX, this.playerY, target.x, target.y, '#fb7185', 0.22);
        } else if (this.activeChaosEvent === 'rainbow_frenzy' && this.enemies.length > 0) {
          this.chaosEventTickAccum = 0.52;
          const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
          this.chainLightning(target, Math.round(this.getSkillPower() * 36), 3, true);
          this.pools.spawnPhantom(
            this.playerX,
            this.playerY,
            Math.cos(this.worldTime * 5) * 340,
            Math.sin(this.worldTime * 5) * 340,
            this.getSkillPower() * 28,
            '#38bdf8',
            2
          );
        } else {
          this.chaosEventTickAccum = 0.8;
        }
      }
      if (this.chaosEventLeft <= 0) {
        this.activeChaosEvent = 'none';
      }
    } else if (this.mode === 'chaos') {
      this.addChaosGauge(dt * 2.2);
    }

    // Neon Storm modifier periodic orbital neon lightning
    if (this.modifier === 'neon_storm' && this.enemies.length > 0) {
      this.neonStormAccum -= dt;
      if (this.neonStormAccum <= 0) {
        this.neonStormAccum = 0.9;
        const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
        this.pools.spawnArc(this.playerX, this.playerY, target.x, target.y, '#22d3ee', 0.2);
        this.chainLightning(target, Math.round(this.getSkillPower() * 26), 2, false);
      }
    }

    if (this.shuttleActiveLeft > 0) {
      this.shuttleActiveLeft = Math.max(0, this.shuttleActiveLeft - dt);
      this.shuttleTickAccum -= dt;
      if (this.shuttleTickAccum <= 0) {
        this.shuttleTickAccum = 0.45;
        this.fireStormVolley(4, this.getSkillPower() * 26, '#fde047');
        if (this.enemies.length > 0) {
          const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
          this.pools.spawnArc(this.playerX, this.playerY, target.x, target.y, '#fde047', 0.18);
          this.damageEnemy(target, this.getSkillPower() * 34, 'electric', true, false);
        }
      }
    }

    // Periodic interactive Shuttle pickups & Power-Ups (V3 adds clone, vamp, chaos_orb, freeze_all)
    this.pickupSpawnTimer -= dt;
    if (this.pickupSpawnTimer <= 0) {
      this.pickupSpawnTimer = 9.5 + Math.random() * 4.5;
      const pool: PickupType[] = [
        'nutrient',
        'magnet',
        'chrono',
        'fury',
        'haste',
        'midas',
        'crit_core',
        'aegis',
        'nuke',
        'clone',
        'vamp',
        'chaos_orb',
        'freeze_all',
      ];
      const siphonLvl = this.save.enhances.essence_siphon || 0;
      if (this.hp < this.maxHp) pool.push('medkit', 'medkit');
      if (siphonLvl >= 1) pool.push('chaos_orb');
      if (siphonLvl >= 4) pool.push('chaos_orb');
      const pType = pool[Math.floor(Math.random() * pool.length)];
      this.pools.spawnPickup(66 + Math.random() * (ARENA_W - 132), 160 + Math.random() * (ARENA_H - 340), pType);
    }

    // Periodic biome arena hazards
    this.hazardSpawnTimer -= dt;
    if (this.hazardSpawnTimer <= 0) {
      this.hazardSpawnTimer = 12 + Math.random() * 6;
      const hType = WORLD_DEFS[this.save.selectedWorld].defaultHazard;
      this.pools.spawnHazard(80 + Math.random() * (ARENA_W - 160), 175 + Math.random() * (ARENA_H - 370), hType, 46, 11);
    }

    // Rotate core & 3 concentric blade rings
    const parasiteSlow = this.enemies.some((e) => e.attachedToCore) ? 0.62 : 1;
    const cardTurboMult =
      1 +
      ((this.activeCards.card_turbo_spin || 0) * 0.3 +
        (this.activeCards.card_v5_frenzy || 0) * 0.25 +
        (this.activeCards.card_aurora_zap || 0) * 0.15 +
        (this.activeCards.card_quasar_rush || 0) * 0.22) *
        cardMasterMult;
    const spinBoost =
      (1 + this.runUpgrades.speed * 0.14) *
      (1 +
        (this.save.enhances.living_overdrive || 0) * 0.08 +
        (this.save.enhances.overlord_aura || 0) * 0.09 +
        (this.save.enhances.aurora_speed || 0) * 0.12) *
      (this.hasRelic('turbo_gear') ? 1.22 : 1) *
      (this.hasRelic('fnf_mic') ? 1.25 : 1) *
      (this.hasRelic('aurora_core') ? 1.2 : 1) *
      (this.hasRelic('valkyrie_feather') ? 1.3 : 1) *
      (this.skills.overdrive.activeLeft > 0 ? 2.1 : 1) *
      (this.skills.overlord.activeLeft > 0 ? 1.45 : 1) *
      (this.skills.chrono.activeLeft > 0 ? 1.55 : 1) *
      (this.shuttleActiveLeft > 0 ? 1.65 : 1) *
      (this.hasteLeft > 0 ? 1.6 : 1) *
      (this.activeChaosEvent === 'total_frenzy' ? 1.65 : this.activeChaosEvent === 'rainbow_frenzy' ? 1.8 : 1) *
      (this.modifier === 'frenzy' || this.modifier === 'pure_chaos' ? 1.25 : this.modifier === 'hyper_speed' ? 1.35 : 1) *
      (this.tornadoTimer > 0 ? 1.45 : 1) *
      cardTurboMult *
      parasiteSlow;

    this.coreAngle += dt * 1.1 * spinBoost;
    const baseRingSpeeds = [2.25, 1.85, 1.52, 1.28, 1.08, 0.92, 0.82, 0.74, 0.67, 0.61, 0.56, 0.52, 0.48, 0.44, 0.41, 0.38];
    for (let i = 0; i < this.save.rings.length; i++) {
      const ring = this.save.rings[i];
      if (!ring.enabled) continue;
      const dir = ring.direction === 'cw' ? 1 : -1;
      const spd = baseRingSpeeds[i] ?? 0.5;
      this.ringAngles[i] += dir * spd * spinBoost * dt;
      if (this.save.settings.trails) {
        this.ringTrailAngles[i].push(this.ringAngles[i]);
        if (this.ringTrailAngles[i].length > (this.save.settings.graphics === 'low' ? 3 : 6)) this.ringTrailAngles[i].shift();
      } else {
        this.ringTrailAngles[i].length = 0;
      }
    }

    // Enemy spawning
    this.updateSpawning(dt);

    // Compute blade hit points and check collisions
    const bladePoints = this.getActiveBladePoints();
    this.updateHazards(dt);
    this.updateMeteors(dt);
    this.updatePickups(dt);
    this.updateEnemies(dt, bladePoints);
    this.updateProjectiles(dt);
    this.updatePhantoms(dt);
    this.updateWaves(dt);
    this.updateCoins(dt);
    this.updateParticlesAndTexts(dt);

    // Check stage completion (never in Infinite or Rush mode)
    if (this.mode !== 'infinite' && this.mode !== 'rush') {
      const hasBoss = this.enemies.some((e) => e.type === 'boss');
      const isBossStage =
        this.mode === 'bossrush' ||
        this.mode === 'daily' ||
        (this.mode === 'horde'
          ? this.stage % 5 === 0
          : this.stage % 3 === 0 || this.stage === MAX_CAMPAIGN_STAGES);
      if (isBossStage) {
        if (this.bossSpawnedInStage && !hasBoss && this.enemies.length === 0) {
          this.onStageCleared();
        }
      } else if (this.killsInStage >= this.killsTarget && this.enemies.length === 0) {
        this.onStageCleared();
      }
    }
  }

  private updateTitleAttract(dt: number): void {
    this.coreAngle += dt * 0.9;
    const baseRingSpeeds = [1.85, 1.5, 1.24, 1.04, 0.88, 0.75, 0.67, 0.6, 0.54, 0.49, 0.45, 0.41, 0.38, 0.35, 0.33, 0.3];
    for (let i = 0; i < this.save.rings.length; i++) {
      const ring = this.save.rings[i];
      if (!ring.enabled) continue;
      const dir = ring.direction === 'cw' ? 1 : -1;
      const spd = baseRingSpeeds[i] ?? 0.4;
      this.ringAngles[i] += dir * spd * dt;
      this.ringTrailAngles[i].push(this.ringAngles[i]);
      if (this.ringTrailAngles[i].length > 6) this.ringTrailAngles[i].shift();
    }
    for (const orb of this.demoOrbs) {
      orb.angle -= dt * 0.55;
      const ox = this.playerX + Math.cos(orb.angle) * orb.dist;
      const oy = this.playerY + Math.sin(orb.angle) * orb.dist;
      if (Math.random() < dt * 1.6) {
        this.pools.spawnParticle(ox, oy, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, 2, orb.color, 0.35, 'dot');
      }
    }
    this.updateParticlesAndTexts(dt);
  }

  private updateSpawning(dt: number): void {
    if (this.mode === 'infinite' || this.mode === 'rush') {
      if (this.mode === 'infinite') {
        // Rotate arena modifier smoothly every 45s in endless play
        this.infiniteModTimer -= dt;
        if (this.infiniteModTimer <= 0) {
          this.infiniteModTimer = 45;
          const pool = MODIFIER_ROTATION.filter((m) => m !== 'none');
          const next = pool[Math.floor(Math.random() * pool.length)];
          this.modifier = next;
          this.showBanner(`MODIFICADOR: ${MODIFIER_DEFS[next].name}`, MODIFIER_DEFS[next].desc, 'amber');
        }
        // Grant bonus crystal every 30 kills and drop a wandering boss every 40 kills
        if (this.stats.kills >= this.nextInfiniteCrystalKills) {
          this.nextInfiniteCrystalKills += 30;
          this.save.crystals += 1;
          this.stats.crystalsEarned += 1;
          this.pools.spawnText(this.playerX, this.playerY - 48, '+1 ♦', '#a78bfa', true, 15);
        }
      } else {
        // Rush mode boss cadence every 20 kills + crystal every 18 kills
        if (this.stats.kills >= this.rushBossKills && !this.enemies.some((e) => e.type === 'boss')) {
          this.rushBossKills += 20;
          this.spawnEnemy('boss');
          this.showBanner('¡JEFE CONTRARRELOJ!', '+Cristales al derrotarlo', 'amber');
        }
      }

      const hasBoss = this.enemies.some((e) => e.type === 'boss');
      if (this.mode === 'infinite' && !hasBoss && this.stats.kills >= this.nextInfiniteBossKills) {
        this.nextInfiniteBossKills += 40;
        this.spawnEnemy('boss');
        this.showBanner('¡JEFE ERRANTE!', 'Amenaza mayor en la arena infinita', 'rose');
      }

      this.spawnTimer -= dt;
      const isOmega = this.save.difficulty === 'omega';
      const isImpossible = this.save.difficulty === 'impossible';
      const isZenith = this.save.difficulty === 'zenith';
      const isExtreme = isOmega || isImpossible || isZenith;
      const maxInfEnemies = isZenith ? 92 : isImpossible ? 78 : isOmega ? 68 : this.mode === 'rush' ? 20 : 18;
      if (this.spawnTimer <= 0 && this.enemies.length < maxInfEnemies) {
        const mins = this.stats.elapsedTime / 60;
        const frenzyMult = (this.modifier === 'frenzy' || this.mode === 'rush' ? 0.68 : 1) * (isExtreme ? 0.3 : 1);
        this.spawnTimer = isZenith
          ? Math.max(0.025, 0.055 - mins * 0.01)
          : isImpossible
          ? Math.max(0.04, 0.085 - mins * 0.012)
          : isOmega
          ? Math.max(0.06, 0.11 - mins * 0.015)
          : Math.max(0.24, (1.05 - mins * 0.14) * frenzyMult);
        const burst = isZenith
          ? 6 + (Math.random() < 0.7 ? 2 : 0)
          : isImpossible
          ? 4 + (Math.random() < 0.65 ? 1 : 0)
          : isOmega
          ? 3 + (Math.random() < 0.55 ? 1 : 0)
          : 1;
        for (let b = 0; b < burst && this.enemies.length < maxInfEnemies; b++) {
          this.spawnEnemy();
        }
        if (!isExtreme && (this.mode === 'rush' || this.stats.kills >= 20) && Math.random() < Math.min(0.5, 0.22 + mins * 0.06) && this.enemies.length < maxInfEnemies) {
          this.spawnEnemy();
        }
      }
      return;
    }

    const isOmega = this.save.difficulty === 'omega';
    const isImpossible = this.save.difficulty === 'impossible';
    const isZenith = this.save.difficulty === 'zenith';
    const isExtreme = isOmega || isImpossible || isZenith;
    const isBossStage =
      this.mode === 'bossrush' ||
      this.mode === 'daily' ||
      (this.mode === 'horde'
        ? this.stage % 5 === 0
        : this.stage % 3 === 0 || this.stage === MAX_CAMPAIGN_STAGES);

    if (this.mode === 'bossrush') {
      if (!this.bossSpawnedInStage) {
        this.spawnEnemy('boss');
        if (this.modifier === 'double_boss') this.spawnEnemy('juggernaut');
      }
      const rushCap = isZenith ? 44 : isImpossible ? 36 : 28;
      if (isExtreme && this.enemies.length < rushCap) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnTimer = isZenith ? 0.055 : isImpossible ? 0.09 : 0.14;
          this.spawnEnemy();
          if (this.enemies.length < rushCap) this.spawnEnemy();
          if (isZenith && this.enemies.length < rushCap) this.spawnEnemy();
        }
      }
      return;
    }

    if (isBossStage && !this.bossSpawnedInStage) {
      if (this.killsInStage >= Math.floor(this.killsTarget * (this.mode === 'daily' ? 0.5 : 0.32)) || this.enemies.length === 0) {
        this.spawnEnemy('boss');
        if (this.modifier === 'double_boss') this.spawnEnemy('juggernaut');
      }
    }

    const stageCap = isZenith ? 86 : isImpossible ? 72 : isOmega ? 62 : 15;
    const bossAddCap = isZenith ? 50 : isImpossible ? 40 : isOmega ? 32 : 4;
    const totalPending = isBossStage
      ? !this.bossSpawnedInStage || this.enemies.length < bossAddCap
      : this.killsInStage + this.enemies.length < this.killsTarget;
    if (!totalPending) return;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const frenzyMult = this.modifier === 'frenzy' || this.modifier === 'blitz' || this.modifier === 'hyper_speed' ? 0.68 : 1;
      const stageSpawnDiv = Math.min(2.1, this.getStageDifficultyMultiplier());
      if (isExtreme) {
        this.spawnTimer = isZenith
          ? Math.max(0.03, 0.06 / Math.min(2.3, stageSpawnDiv))
          : isImpossible
          ? Math.max(0.045, 0.095 / Math.min(2.1, stageSpawnDiv))
          : Math.max(0.065, 0.13 / Math.min(1.9, stageSpawnDiv));
        const burst = isZenith
          ? 6 + (Math.random() < 0.7 ? 2 : 0)
          : isImpossible
          ? 4 + (Math.random() < 0.65 ? 1 : 0)
          : 3 + (Math.random() < 0.6 ? 1 : 0);
        for (let b = 0; b < burst; b++) {
          if (this.enemies.length >= stageCap) break;
          if (!isBossStage && this.killsInStage + this.enemies.length >= this.killsTarget) break;
          if (isBossStage && this.bossSpawnedInStage && this.enemies.length >= bossAddCap) break;
          this.spawnEnemy();
        }
      } else {
        this.spawnTimer = Math.max(0.3, ((1.12 - this.stage * 0.032) * frenzyMult) / stageSpawnDiv);
        this.spawnEnemy();
        if (this.stage >= 4 && Math.random() < 0.28 && this.enemies.length < stageCap) {
          this.spawnEnemy();
        }
      }
    }
  }

  private getActiveBladePoints(): BladeHitPoint[] {
    const points: BladeHitPoint[] = [];
    const ringSpread = this.save.settings.ringSpread ?? 0.35;
    const bladeScale = getRingBladeScale(this.save.rings, ringSpread);
    const orbitScale = this.getOrbitScale();
    for (let r = 0; r < this.save.rings.length; r++) {
      const ring = this.save.rings[r];
      if (!ring.enabled) continue;
      const totalCount = Math.min(
        10,
        ring.count +
          this.runUpgrades.blades +
          (this.activeCards.card_extra_blade || 0) +
          (this.activeCards.card_hyper_blade || 0) * 2 +
          (this.activeCards.card_monolith_reach || 0)
      );
      const baseRadius = getRingArenaRadius(r, this.save.rings, ringSpread) * ring.radiusScale * orbitScale;
      const def = BLADE_DEFS[ring.bladeType];
      const dmg = this.getBaseBladeDamage(ring.bladeType);
      const dir = ring.direction === 'cw' ? 1 : -1;
      for (let b = 0; b < totalCount; b++) {
        const a = this.ringAngles[r] + (Math.PI * 2 * b) / totalCount;
        const reachBonus = ring.bladeType === 'orbit' ? 14 * bladeScale : 0;
        const rad = baseRadius + reachBonus;
        const bx = this.playerX + Math.cos(a) * rad;
        const by = this.playerY + Math.sin(a) * rad;

        // Tangent vector aligned with blade sprite rotation
        const tangA = a + (dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        const tx = Math.cos(tangA);
        const ty = Math.sin(tangA);

        const tipLen = Math.max(16, def.reach * 0.72 * bladeScale);
        const tailLen = Math.max(10, def.reach * 0.38 * bladeScale);
        const thickness = Math.max(9, def.reach * 0.36 * bladeScale);

        const tipX = bx + tx * tipLen;
        const tipY = by + ty * tipLen;
        const tailX = bx - tx * tailLen;
        const tailY = by - ty * tailLen;
        const broadReach = tipLen + thickness;

        points.push({
          x: bx,
          y: by,
          angle: a,
          type: ring.bladeType,
          ringIdx: r,
          bladeIdx: b,
          radius: rad,
          reach: broadReach,
          thickness,
          tipX,
          tipY,
          tailX,
          tailY,
          dmg,
          key: `${r}_${b}`,
        });
      }
    }
    return points;
  }

  private updateEnemies(dt: number, blades: BladeHitPoint[]): void {
    const frenzySpeed =
      this.modifier === 'hyper_speed'
        ? 1.45
        : this.modifier === 'frenzy' || this.modifier === 'overheat' || this.modifier === 'pure_chaos'
        ? 1.28
        : this.modifier === 'blitz'
        ? 1.22
        : 1;
    const chronoMult =
      (this.chronoLeft > 0 ? 0.4 : 1) *
      (this.skills.chrono.activeLeft > 0 ? 0.22 : 1) *
      (this.activeChaosEvent === 'time_warp' ? 0.55 : 1);
    const elemBoost = 1 + this.save.tree.elemental_mastery * 0.15;
    const ringSyns = detectRingSynergies(this.save.rings);

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const en = this.enemies[i];
      if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt * 6);
      if (en.squash > 0) en.squash = Math.max(0, en.squash - dt * 4.5);
      if (en.slowTimer > 0) en.slowTimer = Math.max(0, en.slowTimer - dt);
      if (en.freezeTimer > 0) en.freezeTimer = Math.max(0, en.freezeTimer - dt);

      if (en.burnTimer > 0) {
        en.burnTimer -= dt;
        en.burnTickAccum += dt;
        if (en.burnTickAccum >= 0.42) {
          en.burnTickAccum = 0;
          const bDmg = Math.max(3, Math.round(en.burnDps * 0.42));
          this.damageEnemy(en, bDmg, 'fire', false, true);
          this.pools.spawnBurst(en.x, en.y, '#fb923c', 3, 55, 'dot');
        }
      }

      if (en.hp <= 0) {
        this.handleEnemyDeath(en, i);
        continue;
      }

      if (en.type === 'ghost') {
        en.ghostTimer += dt;
        const wave = Math.sin(en.ghostTimer * 2.1);
        en.ghostAlpha = wave > 0.55 ? 0.34 : 0.92;
      }

      const dx = this.playerX - en.x;
      const dy = this.playerY - en.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;

      const slowFactor = (en.freezeTimer > 0 ? 0.12 : en.slowTimer > 0 ? 0.58 : 1) * chronoMult;
      const moveSpeed = en.speed * frenzySpeed * slowFactor;

      if (this.skills.blackhole.activeLeft > 0 && en.type !== 'boss' && !en.attachedToCore) {
        const pullSpd = 128 * (en.freezeTimer > 0 ? 0.45 : 1);
        en.x += nx * pullSpd * dt;
        en.y += ny * pullSpd * dt;
      }

      if (en.type === 'parasite' && en.attachedToCore) {
        en.x = this.playerX + Math.cos(this.worldTime * 3.5 + en.wobbleSeed) * (CORE_RADIUS + 8);
        en.y = this.playerY + Math.sin(this.worldTime * 3.5 + en.wobbleSeed) * (CORE_RADIUS + 8);
      } else if (this.tornadoTimer > 0) {
        const tangX = -ny;
        const tangY = nx;
        en.x += (nx * 46 + tangX * 115) * dt;
        en.y += (ny * 46 + tangY * 115) * dt;
        if (Math.random() < dt * 10) {
          this.damageEnemy(en, Math.max(4, Math.round(this.getGlobalPower() * 9)), 'saw', false, true);
        }
      } else if (en.type === 'boss') {
        this.updateBossAI(en, dt, nx, ny, dist, moveSpeed);
      } else if (en.type === 'sniper') {
        this.updateSniperAI(en, dt, nx, ny, dist, moveSpeed);
      } else if (en.type === 'healer') {
        this.updateHealerAI(en, dt, nx, ny, dist, moveSpeed);
      } else if (en.type === 'teleporter') {
        en.actionTimer -= dt;
        if (en.actionTimer <= 0 && dist > 110) {
          en.actionTimer = 2.8;
          this.pools.spawnBurst(en.x, en.y, '#a78bfa', 8, 95, 'spark');
          const hop = Math.min(95, dist - 88);
          en.x += nx * hop;
          en.y += ny * hop;
          this.pools.spawnWave(en.x, en.y, 40, '#a78bfa', 0.25, 3, 'visual');
        } else {
          en.x += nx * moveSpeed * dt;
          en.y += ny * moveSpeed * dt;
        }
      } else if (en.type === 'necro') {
        const desired = 215;
        const radial = dist > desired ? 0.7 : -0.35;
        en.x = Math.max(30, Math.min(ARENA_W - 30, en.x + (nx * radial - ny * 0.5) * moveSpeed * dt));
        en.y = Math.max(98, Math.min(ARENA_H - 145, en.y + (ny * radial + nx * 0.5) * moveSpeed * dt));
        en.actionTimer -= dt;
        if (en.actionTimer <= 0 && this.enemies.length < 22) {
          en.actionTimer = 4.2;
          this.spawnEnemy('basic', en.x + (Math.random() - 0.5) * 40, en.y + (Math.random() - 0.5) * 40, true);
          this.pools.spawnWave(en.x, en.y, 52, '#c084fc', 0.3, 3, 'visual');
        }
      } else if (en.type === 'magnetar') {
        en.x += nx * moveSpeed * dt;
        en.y += ny * moveSpeed * dt;
        en.actionTimer -= dt;
        if (en.actionTimer <= 0) {
          en.actionTimer = 3.1;
          this.pools.spawnWave(en.x, en.y, 92, '#2dd4bf', 0.35, 3, 'visual');
        }
      } else if (en.type === 'mimic') {
        en.actionTimer -= dt;
        // Golden Mimic flees/orbits away from core for bonus chase!
        const fleeX = -nx * 0.55 - ny * 0.85;
        const fleeY = -ny * 0.55 + nx * 0.85;
        en.x = Math.max(34, Math.min(ARENA_W - 34, en.x + fleeX * moveSpeed * dt));
        en.y = Math.max(105, Math.min(ARENA_H - 150, en.y + fleeY * moveSpeed * dt));
        if (en.actionTimer <= 0) {
          this.pools.spawnBurst(en.x, en.y, '#facc15', 10, 120, 'spark');
          this.enemies.splice(i, 1);
          continue;
        }
      } else if (en.type === 'twin') {
        const weave = Math.sin(this.worldTime * 6 + en.wobbleSeed) * 1.1;
        en.x += (nx - ny * weave) * moveSpeed * dt;
        en.y += (ny + nx * weave) * moveSpeed * dt;
      } else if (en.type === 'bomber') {
        const desired = 230;
        const radial = dist > desired + 14 ? 0.9 : dist < desired - 22 ? -0.6 : 0;
        en.x = Math.max(30, Math.min(ARENA_W - 30, en.x + (nx * radial - ny * 0.4) * moveSpeed * dt));
        en.y = Math.max(98, Math.min(ARENA_H - 145, en.y + (ny * radial + nx * 0.4) * moveSpeed * dt));
        en.actionTimer -= dt;
        if (en.actionTimer <= 0) {
          en.actionTimer = 2.9;
          const a = Math.atan2(this.playerY - en.y, this.playerX - en.x);
          this.pools.spawnProjectile(en.x, en.y, Math.cos(a) * 155, Math.sin(a) * 155, 8.5, 1, '#f43f5e');
        }
      } else if (en.type === 'juggernaut') {
        en.actionTimer -= dt;
        const chargeMult = en.actionTimer < 0.7 ? 2.4 : 1;
        if (en.actionTimer <= 0) en.actionTimer = 3.4;
        en.x += nx * moveSpeed * chargeMult * dt;
        en.y += ny * moveSpeed * chargeMult * dt;
      } else if (en.type === 'phantom_ace') {
        en.actionTimer -= dt;
        if (en.actionTimer <= 0 && dist > 105) {
          en.actionTimer = 2.4;
          const blink = Math.min(72, dist - 78);
          en.x += nx * blink + -ny * (Math.random() - 0.5) * 44;
          en.y += ny * blink + nx * (Math.random() - 0.5) * 44;
          this.pools.spawnWave(en.x, en.y, 34, '#38bdf8', 0.22, 2.5, 'visual');
        } else {
          const weave = Math.sin(this.worldTime * 7 + en.wobbleSeed) * 0.9;
          en.x += (nx - ny * weave) * moveSpeed * dt;
          en.y += (ny + nx * weave) * moveSpeed * dt;
        }
      } else if (en.type === 'void_leech') {
        en.x += nx * moveSpeed * dt;
        en.y += ny * moveSpeed * dt;
        en.actionTimer -= dt;
        if (en.actionTimer <= 0 && dist < 170) {
          en.actionTimer = 2.1;
          en.hp = Math.min(en.maxHp, en.hp + Math.round(en.maxHp * 0.08));
          this.pools.spawnArc(en.x, en.y, this.playerX, this.playerY, '#a855f7', 0.16);
        }
      } else if (en.type === 'prism_knight') {
        en.x += nx * moveSpeed * dt;
        en.y += ny * moveSpeed * dt;
        en.actionTimer -= dt;
        if (en.actionTimer <= 0) {
          en.actionTimer = 2.8;
          this.pools.spawnWave(en.x, en.y, 78, '#38bdf8', 0.3, 3, 'visual');
          for (const ally of this.enemies) {
            if (ally.id !== en.id && Math.hypot(ally.x - en.x, ally.y - en.y) < 120 && ally.shieldHp > 0) {
              ally.shieldHp = Math.min(ally.maxShieldHp, ally.shieldHp + Math.round(ally.maxShieldHp * 0.12));
            }
          }
        }
      } else {
        let swirl = 0;
        if (this.modifier === 'reverse_gravity') swirl = -0.58;
        else if (this.modifier === 'magnetic_field') swirl = 0.42;
        const dirX = nx - ny * swirl;
        const dirY = ny + nx * swirl;
        en.x += dirX * moveSpeed * dt;
        en.y += dirY * moveSpeed * dt;
      }

      if (en.isElite && en.eliteAffix === 'vampiric' && en.hp < en.maxHp) {
        en.hp = Math.min(en.maxHp, en.hp + en.maxHp * 0.015 * dt);
      }

      en.angle += en.spin * dt * slowFactor;

      // Blade collisions with calibrated physical capsule hitboxes
      for (let b = 0; b < blades.length; b++) {
        const bl = blades[b];
        const broadDist = en.radius + bl.reach;
        const ddx = en.x - bl.x;
        const ddy = en.y - bl.y;
        if (ddx * ddx + ddy * ddy <= broadDist * broadDist) {
          const hitDist = en.radius + bl.thickness;
          const hitRadius = hitDist;
          const dSq = distSqToSegment(en.x, en.y, bl.tailX, bl.tailY, bl.tipX, bl.tipY);
          if (dSq <= hitRadius * hitRadius) {
            const lastT = en.lastBladeHitMap[bl.key] ?? -99;
            const hitCd = BLADE_DEFS[bl.type].hitCd * (this.cloneLeft > 0 ? 0.62 : 1);
            if (this.worldTime - lastT >= hitCd) {
              en.lastBladeHitMap[bl.key] = this.worldTime;
            const isCrit = Math.random() < this.getCritChance();
            let dmg = bl.dmg * (isCrit ? this.getCritMultiplier() : 1);

            const synForgeMult = 1 + (this.save.enhances.synergy_forge || 0) * 0.15;
            const cardMasterMult = 1 + (this.save.enhances.card_master || 0) * 0.15;
            if (bl.type === 'saw' && en.type === 'boss') dmg *= 1.38 * elemBoost;
            if (bl.type === 'saw' && (en.slowTimer > 0 || en.freezeTimer > 0) && ringSyns.includes('frost_saw')) {
              dmg *= 1.35 * synForgeMult;
            }
            if ((en.slowTimer > 0 || en.freezeTimer > 0) && this.hasRelic('cryo_fang')) dmg *= 1.3;
            if ((en.slowTimer > 0 || en.freezeTimer > 0) && this.hasRelic('gravity_anchor')) dmg *= 1.3;
            if ((en.slowTimer > 0 || en.freezeTimer > 0) && this.hasRelic('glacier_lens')) dmg *= 1.45;
            if ((en.slowTimer > 0 || en.freezeTimer > 0) && ringSyns.includes('time_eclipse')) dmg *= 1.4 * synForgeMult;
            if ((en.slowTimer > 0 || en.freezeTimer > 0) && ringSyns.includes('glacial_monolith')) dmg *= 1.5 * synForgeMult;
            if (ringSyns.includes('infinity_paradox')) dmg *= 1.4 * synForgeMult;
            if (ringSyns.includes('valkyrie_blood')) dmg *= 1.35 * synForgeMult;
            if ((en.type === 'boss' || en.isElite) && this.hasRelic('omega_sigil')) dmg *= 1.45;
            if ((en.type === 'boss' || en.isElite) && this.hasRelic('zenith_crown')) dmg *= 1.45;
            if ((en.type === 'boss' || en.isElite || en.shieldHp > 0) && this.hasRelic('titan_gauntlet')) dmg *= 1.55;
            if ((en.type === 'boss' || en.isElite) && ringSyns.includes('titan_valkyrie')) dmg *= 1.45 * synForgeMult;
            if ((en.type === 'boss' || en.isElite) && (this.activeCards.card_obsidian_exec || 0) > 0) {
              dmg *= 1 + (this.activeCards.card_obsidian_exec || 0) * 0.28 * cardMasterMult;
            }
            if ((en.type === 'boss' || en.isElite || en.shieldHp > 0 || this.save.difficulty === 'impossible' || this.save.difficulty === 'zenith') && (this.save.enhances.impossible_will || 0) > 0) {
              dmg *= 1 + (this.save.enhances.impossible_will || 0) * 0.2;
            }
            if ((en.type === 'boss' || en.isElite || this.save.difficulty === 'zenith') && (this.save.enhances.zenith_bane || 0) > 0) {
              dmg *= 1 + (this.save.enhances.zenith_bane || 0) * 0.3;
            }
            if (en.burnTimer > 0 && ringSyns.includes('cosmic_dragon')) dmg *= 1.55 * synForgeMult;
            if (ringSyns.includes('zenith_singularity')) dmg *= 1.5 * synForgeMult;
            if (ringSyns.includes('nebula_zenith')) dmg *= 1.75 * synForgeMult;
            if (ringSyns.includes('everest_zenith')) dmg *= 1.9 * synForgeMult;
            if (en.freezeTimer > 0) dmg *= 1.25;
            if (
              (en.type === 'armored' || en.type === 'colossus' || en.type === 'juggernaut') &&
              bl.type !== 'fire' &&
              bl.type !== 'saw' &&
              bl.type !== 'crystal' &&
              bl.type !== 'plasma' &&
              bl.type !== 'solar' &&
              bl.type !== 'void' &&
              bl.type !== 'eclipse' &&
              bl.type !== 'omega' &&
              bl.type !== 'nova_star' &&
              bl.type !== 'blood_scythe' &&
              bl.type !== 'infinity_blade' &&
              bl.type !== 'nova_core' &&
              bl.type !== 'rift_edge' &&
              bl.type !== 'pulse_glaive' &&
              bl.type !== 'dragon_fang' &&
              bl.type !== 'astral_lance' &&
              bl.type !== 'hyper_zenith' &&
              bl.type !== 'everest_frost' &&
              bl.type !== 'titan_hammer' &&
              bl.type !== 'aurora_arc' &&
              bl.type !== 'monolith_edge' &&
              bl.type !== 'supernova_saw' &&
              bl.type !== 'quasar_ring' &&
              bl.type !== 'valkyrie_spear' &&
              bl.type !== 'obsidian_fang' &&
              bl.type !== 'nebula_whip' &&
              bl.type !== 'zenith_omega'
            ) {
              dmg *= 0.8;
            }

            // Front shield absorbs hits until broken (Plasma, Omega, Infinity, Rift, Zenith & V7 blades pierce)
            if (
              en.shieldHp > 0 &&
              bl.type !== 'plasma' &&
              bl.type !== 'omega' &&
              bl.type !== 'infinity_blade' &&
              bl.type !== 'rift_edge' &&
              bl.type !== 'hyper_zenith' &&
              bl.type !== 'titan_hammer' &&
              bl.type !== 'monolith_edge' &&
              bl.type !== 'quasar_ring' &&
              bl.type !== 'zenith_omega' &&
              !ringSyns.includes('titan_crush')
            ) {
              const shieldMult =
                bl.type === 'saw' ||
                bl.type === 'crystal' ||
                bl.type === 'solar' ||
                bl.type === 'eclipse' ||
                bl.type === 'quantum_disc' ||
                bl.type === 'dragon_fang' ||
                bl.type === 'astral_lance' ||
                bl.type === 'pulse_glaive'
                  ? 1.85
                  : 1;
              en.shieldHp = Math.max(0, en.shieldHp - dmg * shieldMult);
              if (bl.type === 'solar' || bl.type === 'eclipse' || bl.type === 'dragon_fang' || ringSyns.includes('hyper_eclipse')) {
                dmg *= 0.65;
              } else {
                en.hitFlash = 0.65;
                this.pools.spawnBurst(en.x, en.y, '#67e8f9', 4, 110, 'spark');
                audio.playBladeHit(bl.type, false, this.getPan(en.x));
                continue;
              }
            }

            this.damageEnemy(en, Math.round(dmg), bl.type, isCrit, false);
            audio.playBladeHit(bl.type, isCrit, this.getPan(en.x));

            // Astral Echo Enhance: phantom double strike
            if (Math.random() < (this.save.enhances.astral_echo || 0) * 0.06) {
              this.damageEnemy(en, Math.round(dmg * 0.65), 'void', false, true);
              this.pools.spawnBurst(en.x, en.y, '#38bdf8', 3, 85, 'spark');
            }
            if (this.cloneLeft > 0) {
              this.damageEnemy(en, Math.round(dmg * 0.45), bl.type, false, true);
            }

            // Tactical Card combat effects
            if (this.activeCards.card_chain_bolt > 0 && Math.random() < 0.42) {
              this.chainLightning(en, Math.round(dmg * 0.45 * this.activeCards.card_chain_bolt), 2, false);
            }
            if ((this.activeCards.card_prism_chain || 0) > 0 && isCrit) {
              this.chainLightning(en, Math.round(dmg * 0.55 * cardMasterMult), 3, true);
            }
            if ((this.activeCards.card_aurora_zap || 0) > 0 && Math.random() < 0.35) {
              en.slowTimer = Math.max(en.slowTimer, 1.8);
              this.chainLightning(en, Math.round(dmg * 0.45 * cardMasterMult), 2, false);
            }
            if (this.activeCards.card_nova_blast > 0) {
              this.cardNovaHits += 1;
              if (this.cardNovaHits >= 5) {
                this.cardNovaHits = 0;
                this.triggerExplosion(en.x, en.y, 76, Math.round(dmg * 0.7 * this.activeCards.card_nova_blast), true);
              }
            }

            // Elemental, V2, V3, V4 & V5 blade effects
            if (bl.type === 'ice') {
              en.slowTimer = Math.max(en.slowTimer, 2.2 * elemBoost);
              if (isCrit) en.freezeTimer = Math.max(en.freezeTimer, 0.9);
              if (en.burnTimer > 0 && ringSyns.includes('thermal_shock')) {
                this.triggerThermalShock(en, dmg * 0.9 * synForgeMult);
              }
            } else if (bl.type === 'fire') {
              en.burnTimer = Math.max(en.burnTimer, 2.8);
              en.burnDps = Math.max(en.burnDps, bl.dmg * 0.52 * elemBoost);
              if ((en.slowTimer > 0 || en.freezeTimer > 0) && ringSyns.includes('thermal_shock')) {
                this.triggerThermalShock(en, dmg * 0.9 * synForgeMult);
              }
            } else if (bl.type === 'saw') {
              if ((en.slowTimer > 0 || en.freezeTimer > 0) && ringSyns.includes('frost_saw')) {
                if (isCrit || Math.random() < 0.35) {
                  this.fireCrystalShards(en.x, en.y, Math.round(dmg * 0.45 * synForgeMult));
                }
              }
            } else if (bl.type === 'electric') {
              const superC = ringSyns.includes('superconductor');
              this.chainLightning(en, Math.round(dmg * (superC ? 0.72 * synForgeMult : 0.58) * elemBoost), 2 + Math.floor(this.save.tree.elemental_mastery / 4), superC);
              if (ringSyns.includes('chrono_storm')) {
                en.slowTimer = Math.max(en.slowTimer, 1.8);
                this.addShuttleCharge(5);
              }
            } else if (bl.type === 'vortex') {
              let zapped = false;
              for (const other of this.enemies) {
                if (other.id === en.id || other.type === 'boss') continue;
                const od = Math.hypot(other.x - bl.x, other.y - bl.y);
                if (od < 96) {
                  other.x += ((bl.x - other.x) / (od || 1)) * 18;
                  other.y += ((bl.y - other.y) / (od || 1)) * 18;
                  if (ringSyns.includes('solar_storm')) {
                    other.burnTimer = Math.max(other.burnTimer, 2.4);
                    other.burnDps = Math.max(other.burnDps, bl.dmg * 0.42 * elemBoost * synForgeMult);
                  }
                  if (!zapped && ringSyns.includes('thunder_vortex')) {
                    zapped = true;
                    this.chainLightning(other, Math.round(dmg * 0.52 * elemBoost * synForgeMult), 2, false);
                  }
                }
              }
            } else if (bl.type === 'crystal' && isCrit) {
              this.fireCrystalShards(en.x, en.y, Math.round(dmg * 0.55));
            } else if (bl.type === 'plasma') {
              this.pools.spawnWave(en.x, en.y, 44, '#4ade80', 0.2, 2.5, 'visual');
            } else if (bl.type === 'void') {
              const execThresh = ringSyns.includes('event_horizon') ? 0.18 : 0.14;
              if (en.type !== 'boss' && en.hp > 0 && en.hp / en.maxHp < execThresh) {
                en.hp = 0;
                this.pools.spawnText(en.x, en.y - en.radius - 14, 'EJECUTADO', '#a78bfa', true, 11);
                this.pools.spawnBurst(en.x, en.y, '#a78bfa', 10, 140, 'shard');
              } else if (en.type !== 'boss' && en.type !== 'magnetar') {
                en.x += ((bl.x - en.x) / (hitDist || 1)) * 12;
                en.y += ((bl.y - en.y) / (hitDist || 1)) * 12;
              }
              if (ringSyns.includes('solar_eclipse')) {
                this.triggerExplosion(en.x, en.y, 58, Math.round(dmg * 0.48 * synForgeMult), true);
              }
              if (ringSyns.includes('event_horizon')) {
                this.triggerExplosion(en.x, en.y, 76, Math.round(dmg * 0.52 * synForgeMult), true);
              }
            } else if (bl.type === 'solar') {
              en.burnTimer = Math.max(en.burnTimer, 3.0);
              en.burnDps = Math.max(en.burnDps, bl.dmg * 0.6 * elemBoost);
              this.pools.spawnWave(en.x, en.y, 54, '#fbbf24', 0.22, 3, 'visual');
              if (ringSyns.includes('solar_eclipse')) {
                this.triggerExplosion(en.x, en.y, 62, Math.round(dmg * 0.52 * synForgeMult), true);
              }
              if (ringSyns.includes('omega_nova')) {
                this.triggerExplosion(en.x, en.y, 82, Math.round(dmg * 0.6 * synForgeMult), true);
              }
              if (ringSyns.includes('cosmic_dragon')) {
                this.triggerExplosion(en.x, en.y, 88, Math.round(dmg * 0.65 * synForgeMult), true);
              }
            } else if (bl.type === 'chaos') {
              const roll = Math.floor(Math.random() * 4);
              if (roll === 0) en.slowTimer = Math.max(en.slowTimer, 2.2);
              else if (roll === 1) {
                en.burnTimer = Math.max(en.burnTimer, 2.4);
                en.burnDps = Math.max(en.burnDps, bl.dmg * 0.55);
              } else if (roll === 2) {
                this.chainLightning(en, Math.round(dmg * 0.55), 2, false);
              } else {
                this.damageEnemy(en, Math.round(dmg * 0.6), 'chaos', true, true);
              }
              this.addChaosGauge(1.4);
            } else if (bl.type === 'eclipse') {
              this.pools.spawnWave(en.x, en.y, 58, '#c084fc', 0.22, 3, 'visual');
              en.burnTimer = Math.max(en.burnTimer, 2.4);
              en.burnDps = Math.max(en.burnDps, bl.dmg * 0.48 * elemBoost);
              if (ringSyns.includes('time_eclipse')) {
                en.slowTimer = Math.max(en.slowTimer, 2.0);
              }
              if (ringSyns.includes('crimson_eclipse') || ringSyns.includes('hyper_eclipse')) {
                this.triggerExplosion(en.x, en.y, 68, Math.round(dmg * 0.54 * synForgeMult), true);
              }
            } else if (bl.type === 'gravity') {
              for (const other of this.enemies) {
                if (other.id === en.id || other.type === 'boss') continue;
                const od = Math.hypot(other.x - bl.x, other.y - bl.y);
                if (od < 118) {
                  other.x += ((bl.x - other.x) / (od || 1)) * 22;
                  other.y += ((bl.y - other.y) / (od || 1)) * 22;
                  other.slowTimer = Math.max(other.slowTimer, ringSyns.includes('temporal_void') ? 2.6 : 1.4);
                }
              }
              if (ringSyns.includes('temporal_void')) {
                for (const c of this.pools.coins) {
                  if (c.active) c.magnetized = true;
                }
              }
              if (ringSyns.includes('event_horizon')) {
                this.triggerExplosion(en.x, en.y, 80, Math.round(dmg * 0.58 * synForgeMult), true);
              }
            } else if (bl.type === 'chrono') {
              en.slowTimer = Math.max(en.slowTimer, 2.6 * elemBoost);
              if (isCrit || Math.random() < 0.22) {
                en.freezeTimer = Math.max(en.freezeTimer, 1.0);
              }
              for (const sid of SKILL_ORDER) {
                if (this.skills[sid].cooldownLeft > 0) {
                  this.skills[sid].cooldownLeft = Math.max(0, this.skills[sid].cooldownLeft - 0.15);
                }
              }
              if (ringSyns.includes('chrono_storm')) {
                this.chainLightning(en, Math.round(dmg * 0.56 * synForgeMult), 2, false);
              }
            } else if (bl.type === 'omega') {
              this.omegaHitCounter += 1;
              this.pools.spawnWave(en.x, en.y, 64, '#f43f5e', 0.22, 3.2, 'visual');
              if (this.omegaHitCounter >= 4) {
                this.omegaHitCounter = 0;
                this.triggerExplosion(en.x, en.y, 92, Math.round(dmg * 0.85 * (ringSyns.includes('omega_nova') ? 1.35 * synForgeMult : 1)), true);
              }
            } else if (bl.type === 'nova_star') {
              this.novaStarHits += 1;
              if (this.novaStarHits >= 3) {
                this.novaStarHits = 0;
                this.triggerExplosion(en.x, en.y, 84, Math.round(dmg * 0.72), true);
              }
              if (isCrit && ringSyns.includes('quantum_nova')) {
                this.triggerExplosion(en.x, en.y, 76, Math.round(dmg * 0.65 * synForgeMult), true);
              }
            } else if (bl.type === 'blood_scythe') {
              this.bloodScytheHits += 1;
              if (this.bloodScytheHits >= 28) {
                this.bloodScytheHits = 0;
                if (this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + 1);
                else this.shieldHp = Math.min(8, this.shieldHp + 1);
                this.pools.spawnText(this.playerX, this.playerY - 46, '+1 ♥ CARMESÍ', '#fb7185', true, 12);
              }
              if (ringSyns.includes('crimson_eclipse')) {
                this.triggerExplosion(en.x, en.y, 66, Math.round(dmg * 0.5 * synForgeMult), true);
              }
            } else if (bl.type === 'quantum_disc') {
              if (isCrit || ringSyns.includes('quantum_nova') || ringSyns.includes('astral_matrix')) {
                this.damageEnemy(en, Math.round(dmg * 0.55), 'quantum_disc', false, true);
              }
              if (isCrit && ringSyns.includes('astral_matrix')) {
                this.chainLightning(en, Math.round(dmg * 0.65 * synForgeMult), 3, true);
              }
            } else if (bl.type === 'infinity_blade') {
              en.burnTimer = Math.max(en.burnTimer, 2.5);
              en.burnDps = Math.max(en.burnDps, bl.dmg * 0.6 * elemBoost);
              en.slowTimer = Math.max(en.slowTimer, 2.0);
              this.chainLightning(en, Math.round(dmg * 0.55), 3, true);
              if (ringSyns.includes('zenith_singularity')) {
                this.triggerExplosion(en.x, en.y, 90, Math.round(dmg * 0.62 * synForgeMult), true);
              }
            } else if (bl.type === 'nova_core') {
              this.novaCoreHits += 1;
              if (this.novaCoreHits >= 2) {
                this.novaCoreHits = 0;
                this.triggerExplosion(en.x, en.y, 92, Math.round(dmg * 0.85), true);
              }
            } else if (bl.type === 'rift_edge') {
              if (en.type !== 'boss' && en.hp > 0 && en.hp / en.maxHp < 0.16) {
                en.hp = 0;
                this.pools.spawnText(en.x, en.y - en.radius - 14, 'FISURA', '#c084fc', true, 11);
                this.pools.spawnBurst(en.x, en.y, '#c084fc', 10, 145, 'shard');
              } else if (en.type !== 'boss' && en.type !== 'magnetar') {
                en.x += ((bl.x - en.x) / (hitDist || 1)) * 16;
                en.y += ((bl.y - en.y) / (hitDist || 1)) * 16;
              }
              if (ringSyns.includes('hyper_eclipse')) {
                this.pools.spawnWave(en.x, en.y, 72, '#c084fc', 0.24, 3.2, 'visual');
              }
            } else if (bl.type === 'pulse_glaive') {
              this.pools.spawnWave(en.x, en.y, 58, '#22d3ee', 0.22, 3, 'visual');
              for (const sid of SKILL_ORDER) {
                if (this.skills[sid].cooldownLeft > 0) {
                  this.skills[sid].cooldownLeft = Math.max(0, this.skills[sid].cooldownLeft - 0.2);
                }
              }
            } else if (bl.type === 'dragon_fang') {
              en.burnTimer = Math.max(en.burnTimer, 3.4);
              en.burnDps = Math.max(en.burnDps, bl.dmg * 0.72 * elemBoost);
              if (isCrit || ringSyns.includes('cosmic_dragon')) {
                this.triggerExplosion(en.x, en.y, 76, Math.round(dmg * 0.62 * synForgeMult), true);
              }
            } else if (bl.type === 'astral_lance') {
              this.chainLightning(en, Math.round(dmg * 0.65 * elemBoost), isCrit && ringSyns.includes('astral_matrix') ? 5 : 3, true);
            } else if (bl.type === 'hyper_zenith') {
              en.burnTimer = Math.max(en.burnTimer, 3.0);
              en.burnDps = Math.max(en.burnDps, bl.dmg * 0.75 * elemBoost);
              en.slowTimer = Math.max(en.slowTimer, 2.4);
              this.chainLightning(en, Math.round(dmg * 0.68), 4, true);
              this.pools.spawnWave(en.x, en.y, 78, '#fde047', 0.22, 3.4, 'visual');
              if (ringSyns.includes('zenith_singularity')) {
                this.triggerExplosion(en.x, en.y, 96, Math.round(dmg * 0.7 * synForgeMult), true);
              }
            } else if (bl.type === 'everest_frost') {
              en.slowTimer = Math.max(en.slowTimer, 3.2 * elemBoost);
              if (isCrit || Math.random() < 0.35 || ringSyns.includes('everest_zenith')) {
                en.freezeTimer = Math.max(en.freezeTimer, 1.4);
              }
              this.pools.spawnWave(en.x, en.y, 66, '#7dd3fc', 0.24, 3.2, 'visual');
              if (ringSyns.includes('everest_storm')) {
                this.chainLightning(en, Math.round(dmg * 0.55 * synForgeMult), 3, true);
              }
            } else if (bl.type === 'titan_hammer') {
              this.pools.spawnWave(en.x, en.y, 84, '#60a5fa', 0.24, 4, 'visual');
              if (en.shieldHp > 0) en.shieldHp = Math.max(0, en.shieldHp - dmg * 1.5);
              if (ringSyns.includes('titan_crush') || isCrit) {
                this.triggerExplosion(en.x, en.y, 88, Math.round(dmg * 0.65 * synForgeMult), true);
              }
            } else if (bl.type === 'aurora_arc') {
              en.slowTimer = Math.max(en.slowTimer, 2.2);
              this.chainLightning(en, Math.round(dmg * 0.7 * elemBoost), 4, true);
              if (ringSyns.includes('aurora_quasar')) {
                this.addShuttleCharge(6);
              }
            } else if (bl.type === 'monolith_edge') {
              this.pools.spawnWave(en.x, en.y, 70, '#818cf8', 0.22, 3.4, 'visual');
              if (en.type !== 'boss' && en.type !== 'magnetar') {
                en.x -= nx * 16;
                en.y -= ny * 16;
              }
            } else if (bl.type === 'supernova_saw') {
              this.supernovaSawHits += 1;
              if (this.supernovaSawHits >= 3) {
                this.supernovaSawHits = 0;
                const mult = ringSyns.includes('supernova_fury') ? 1.8 * synForgeMult : 1.0;
                this.triggerExplosion(en.x, en.y, 98, Math.round(dmg * 0.85 * mult), true);
              }
            } else if (bl.type === 'quasar_ring') {
              this.pools.spawnWave(en.x, en.y, 68, '#c084fc', 0.22, 3.2, 'visual');
              this.addShuttleCharge(ringSyns.includes('aurora_quasar') ? 6 : 2.5);
              this.chainLightning(en, Math.round(dmg * 0.6), 3, true);
            } else if (bl.type === 'valkyrie_spear') {
              this.bloodScytheHits += ringSyns.includes('valkyrie_blood') ? 2 : 1;
              if (this.bloodScytheHits >= 24) {
                this.bloodScytheHits = 0;
                if (this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + 1);
                else this.shieldHp = Math.min(12, this.shieldHp + 1);
                this.pools.spawnText(this.playerX, this.playerY - 46, '+1 ♥ VALQUIRIA', '#fbbf24', true, 12);
              }
              if (isCrit && ringSyns.includes('titan_valkyrie')) {
                this.pools.spawnWave(en.x, en.y, 82, '#fde047', 0.25, 3.5, 'visual');
              }
            } else if (bl.type === 'obsidian_fang') {
              const execTh = ringSyns.includes('obsidian_nova') ? 0.22 : 0.16;
              if (en.type !== 'boss' && en.hp > 0 && en.hp / en.maxHp < execTh) {
                en.hp = 0;
                this.pools.spawnText(en.x, en.y - en.radius - 14, 'OBSIDIANA', '#f43f5e', true, 11);
                if (ringSyns.includes('obsidian_nova')) {
                  this.triggerExplosion(en.x, en.y, 88, Math.round(dmg * 0.85 * synForgeMult), true);
                }
              }
            } else if (bl.type === 'nebula_whip') {
              this.chainLightning(en, Math.round(dmg * 0.72), ringSyns.includes('nebula_zenith') ? 5 : 3, true);
              this.pools.spawnWave(en.x, en.y, 76, '#e879f9', 0.22, 3.4, 'visual');
            } else if (bl.type === 'zenith_omega') {
              en.burnTimer = Math.max(en.burnTimer, 3.6);
              en.burnDps = Math.max(en.burnDps, bl.dmg * 0.9 * elemBoost);
              en.slowTimer = Math.max(en.slowTimer, 2.8);
              if (isCrit || ringSyns.includes('everest_zenith')) en.freezeTimer = Math.max(en.freezeTimer, 1.3);
              this.chainLightning(en, Math.round(dmg * 0.82), 5, true);
              this.triggerExplosion(en.x, en.y, 102, Math.round(dmg * 0.72 * synForgeMult), true);
            }

            if (ringSyns.includes('chaos_convergence')) {
              this.chaosHitCounter += 1;
              if (this.chaosHitCounter >= 5) {
                this.chaosHitCounter = 0;
                this.addChaosGauge(8);
                this.chainLightning(en, Math.round(dmg * 0.7 * synForgeMult), 3, false);
              }
            }

            if (en.type !== 'boss' && en.type !== 'magnetar' && en.type !== 'colossus' && en.type !== 'juggernaut' && !en.attachedToCore) {
              en.x -= nx * (bl.type === 'orbit' ? 14 : bl.type === 'vortex' ? -6 : 7);
              en.y -= ny * (bl.type === 'orbit' ? 14 : bl.type === 'vortex' ? -6 : 7);
            }
          }
        }
      }
    }

      if (en.hp <= 0) {
        this.handleEnemyDeath(en, i);
        continue;
      }

      if (Math.hypot(en.x - this.playerX, en.y - this.playerY) <= CORE_RADIUS + en.radius * 0.72) {
        if (en.type === 'parasite') {
          if (!en.attachedToCore) {
            en.attachedToCore = true;
            this.pools.spawnText(this.playerX, this.playerY - 46, '¡PARÁSITO!', '#e879f9', true, 12);
          }
          continue;
        }
        this.damageCore(en.damage);
        if (en.type === 'explosive') {
          this.triggerExplosion(en.x, en.y, 92, en.maxHp * 0.7, false);
        }
        if (en.type !== 'boss') {
          this.enemies.splice(i, 1);
        } else {
          en.x = this.playerX - nx * 165;
          en.y = this.playerY - ny * 165;
        }
      }
    }
  }

  private triggerThermalShock(en: EnemyEntity, dmg: number): void {
    en.burnTimer = 0;
    en.slowTimer = 0;
    this.triggerExplosion(en.x, en.y, 82, Math.max(12, Math.round(dmg)), true);
    this.pools.spawnText(en.x, en.y - en.radius - 16, '¡CHOQUE!', '#67e8f9', true, 13);
    audio.playThermalShock();
  }

  private fireCrystalShards(x: number, y: number, damage: number): void {
    for (let k = 0; k < 3; k++) {
      const a = Math.random() * Math.PI * 2;
      this.pools.spawnPhantom(x, y, Math.cos(a) * 320, Math.sin(a) * 320, damage, '#e879f9', 2);
    }
  }

  private updateSniperAI(en: EnemyEntity, dt: number, nx: number, ny: number, dist: number, moveSpeed: number): void {
    if (en.telegraphTimer > 0) {
      en.telegraphTimer -= dt;
      en.aimAngle = Math.atan2(this.playerY - en.y, this.playerX - en.x);
      if (en.telegraphTimer <= 0) {
        this.pools.spawnProjectile(en.x, en.y, Math.cos(en.aimAngle) * 310, Math.sin(en.aimAngle) * 310, 6.5, 1, '#facc15');
        audio.playSniperShot();
        en.actionTimer = 3.2;
      }
      return;
    }
    const desired = 240;
    const radial = dist > desired + 16 ? 1 : dist < desired - 24 ? -0.7 : 0;
    en.x = Math.max(30, Math.min(ARENA_W - 30, en.x + (nx * radial - ny * 0.45) * moveSpeed * dt));
    en.y = Math.max(98, Math.min(ARENA_H - 145, en.y + (ny * radial + nx * 0.45) * moveSpeed * dt));
    en.actionTimer -= dt;
    if (en.actionTimer <= 0) {
      en.telegraphTimer = 0.85;
      en.aimAngle = Math.atan2(this.playerY - en.y, this.playerX - en.x);
    }
  }

  private updateHealerAI(en: EnemyEntity, dt: number, nx: number, ny: number, dist: number, moveSpeed: number): void {
    const desired = 195;
    const radial = dist > desired ? 0.75 : -0.35;
    en.x = Math.max(30, Math.min(ARENA_W - 30, en.x + (nx * radial + ny * 0.55) * moveSpeed * dt));
    en.y = Math.max(98, Math.min(ARENA_H - 145, en.y + (ny * radial - nx * 0.55) * moveSpeed * dt));
    en.actionTimer -= dt;
    if (en.actionTimer <= 0) {
      en.actionTimer = 2.8;
      this.pools.spawnWave(en.x, en.y, 115, '#4ade80', 0.42, 4, 'heal');
      for (const ally of this.enemies) {
        if (ally.id === en.id || ally.hp >= ally.maxHp) continue;
        if (Math.hypot(ally.x - en.x, ally.y - en.y) <= 120) {
          ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.14));
        }
      }
    }
  }

  private updateBossAI(en: EnemyEntity, dt: number, nx: number, ny: number, dist: number, moveSpeed: number): void {
    const prevPhase = en.bossPhase;
    en.bossPhase = en.hp / en.maxHp < 0.45 ? 2 : 1;
    if (prevPhase === 1 && en.bossPhase === 2) {
      audio.playBossEnrage();
      this.hitstopTimer = 0.06;
      this.shakeIntensity = Math.max(this.shakeIntensity, 10);
      this.vibrate(55);
      this.pools.spawnWave(en.x, en.y, 175, '#fbbf24', 0.55, 9, 'visual');
      this.pools.spawnBurst(en.x, en.y, '#fb7185', 22, 210, 'shard');
      this.showBanner('¡FASE 2: FURIA!', 'El jefe acelera sus ataques', 'amber');
    }

    if (en.bossDashingTimer > 0) {
      en.bossDashingTimer -= dt;
      en.x += Math.cos(en.bossDashAngle) * 280 * dt;
      en.y += Math.sin(en.bossDashAngle) * 280 * dt;
      if (Math.random() < dt * 20) {
        this.pools.spawnParticle(en.x, en.y, 0, 0, 6, '#fb7185', 0.25, 'dot');
      }
      return;
    }

    if (en.bossTelegraphTimer > 0) {
      en.bossTelegraphTimer -= dt;
      if (en.bossTelegraphTimer <= 0) {
        if (en.bossTelegraphType === 'slam') {
          this.pools.spawnWave(en.x, en.y, 130, '#fb7185', 0.42, 7, 'visual');
          this.shakeIntensity = Math.max(this.shakeIntensity, 7);
          const count = en.bossPhase === 2 ? 10 : 7;
          for (let k = 0; k < count; k++) {
            const a = (Math.PI * 2 * k) / count;
            this.pools.spawnProjectile(en.x, en.y, Math.cos(a) * 145, Math.sin(a) * 145, 7, 1, '#fb7185');
          }
        } else if (en.bossTelegraphType === 'dash') {
          en.bossDashingTimer = 0.52;
        } else if (en.bossTelegraphType === 'summon') {
          this.spawnEnemy('sprinter', en.x - 42, en.y + 20);
          this.spawnEnemy(en.bossPhase === 2 ? 'shielder' : 'basic', en.x + 42, en.y + 20);
        } else if (en.bossTelegraphType === 'barrage') {
          const baseA = Math.atan2(ny, nx);
          for (let k = -2; k <= 2; k++) {
            const a = baseA + k * 0.26;
            this.pools.spawnProjectile(en.x, en.y, Math.cos(a) * 165, Math.sin(a) * 165, 6.5, 1, '#fbbf24');
          }
        } else if (en.bossTelegraphType === 'meteor') {
          const mCount = en.bossPhase === 2 ? 4 : 3;
          for (let k = 0; k < mCount; k++) {
            const mx = k === 0 ? this.playerX : 70 + Math.random() * (ARENA_W - 140);
            const my = k === 0 ? this.playerY : 165 + Math.random() * (ARENA_H - 340);
            this.pools.spawnMeteor(mx, my, 52, 1.15, 1);
          }
        } else if (en.bossTelegraphType === 'spiral') {
          const count = en.bossPhase === 2 ? 12 : 9;
          const off = this.worldTime * 2;
          for (let k = 0; k < count; k++) {
            const a = off + (Math.PI * 2 * k) / count;
            this.pools.spawnProjectile(en.x, en.y, Math.cos(a) * 135, Math.sin(a) * 135, 6, 1, '#c084fc');
          }
        }
        en.bossTelegraphType = 'none';
      }
      return;
    }

    const desired = en.bossPhase === 2 ? 148 : 172;
    const radialPush = dist > desired + 12 ? 1 : dist < desired - 12 ? -0.6 : 0;
    const strafe = en.bossPhase === 2 ? 1.15 : 0.72;
    en.x += (nx * radialPush - ny * strafe) * moveSpeed * dt;
    en.y += (ny * radialPush + nx * strafe) * moveSpeed * dt;

    en.x = Math.max(58, Math.min(ARENA_W - 58, en.x));
    en.y = Math.max(115, Math.min(ARENA_H - 175, en.y));

    en.bossActionTimer -= dt;
    if (en.bossActionTimer <= 0) {
      en.bossActionTimer = en.bossPhase === 2 ? 2.1 : 2.85;
      const roll = Math.random();
      if (en.bossKind === 5 && roll < 0.42) {
        en.bossTelegraphType = 'meteor';
        en.bossTelegraphTimer = 0.6;
      } else if (en.bossKind === 6 && roll < 0.45) {
        en.bossTelegraphType = 'spiral';
        en.bossTelegraphTimer = 0.65;
      } else if (roll < 0.25) {
        en.bossTelegraphType = 'slam';
        en.bossTelegraphTimer = 0.85;
      } else if (roll < 0.48) {
        en.bossTelegraphType = 'dash';
        en.bossDashAngle = Math.atan2(ny, nx);
        en.bossTelegraphTimer = 0.72;
      } else if (roll < 0.66) {
        en.bossTelegraphType = 'barrage';
        en.bossTelegraphTimer = 0.68;
      } else if (roll < 0.82) {
        en.bossTelegraphType = 'meteor';
        en.bossTelegraphTimer = 0.6;
      } else {
        en.bossTelegraphType = 'summon';
        en.bossTelegraphTimer = 0.65;
      }
    }
  }

  private chainLightning(source: EnemyEntity, dmg: number, bounces: number, freezeBounce = false): void {
    const visited = new Set<number>([source.id]);
    let current = source;
    const maxBounces = Math.min(this.enemies.length - 1, Math.max(0, Math.floor(bounces)));
    const maxDistSq = 132 * 132;
    for (let b = 0; b < maxBounces; b++) {
      let next: EnemyEntity | null = null;
      let bestDistSq = maxDistSq;
      for (const candidate of this.enemies) {
        if (visited.has(candidate.id) || candidate.hp <= 0) continue;
        const dx = candidate.x - current.x;
        const dy = candidate.y - current.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < bestDistSq) {
          bestDistSq = distSq;
          next = candidate;
        }
      }
      if (!next) break;
      visited.add(next.id);
      if (freezeBounce) next.slowTimer = Math.max(next.slowTimer, 1.8);
      this.pools.spawnArc(current.x, current.y, next.x, next.y, freezeBounce ? '#67e8f9' : '#facc15', 0.16);
      this.damageEnemy(next, dmg, 'electric', false, true);
      current = next;
    }
  }

  private damageEnemy(en: EnemyEntity, dmg: number, blade: BladeType, isCrit: boolean, quiet: boolean): void {
    const amount = Math.max(1, Math.round(dmg));
    en.hp -= amount;
    en.hitFlash = 1;
    en.squash = 0.25;
    this.stats.damageDealt += amount;
    this.save.totalDamage = (this.save.totalDamage || 0) + amount;
    if (isCrit) {
      this.stats.crits += 1;
      this.bumpDailyMission('crits', 1);
      this.addShuttleCharge(1.2);
      this.addChaosGauge(0.8);
      if (en.type === 'boss') this.hitstopTimer = Math.max(this.hitstopTimer, 0.022);
    }

    if (!quiet) {
      const color = isCrit
        ? '#fde047'
        : blade === 'ice'
        ? '#a5f3fc'
        : blade === 'fire'
        ? '#fdba74'
        : blade === 'electric'
        ? '#fef08a'
        : blade === 'plasma'
        ? '#86efac'
        : blade === 'crystal'
        ? '#f5d0fe'
        : blade === 'void'
        ? '#c4b5fd'
        : blade === 'solar'
        ? '#fde68a'
        : blade === 'chaos'
        ? '#f9a8d4'
        : BLADE_DEFS[blade]?.glow || '#f1f5f9';
      this.pools.spawnText(en.x, en.y - en.radius - 4, isCrit ? `${amount}!` : `${amount}`, color, isCrit);
      const count = this.save.settings.graphics === 'low' ? 2 : isCrit ? 6 : 3;
      this.pools.spawnBurst(en.x, en.y, BLADE_DEFS[blade].glow, count, isCrit ? 150 : 95, 'spark');
    } else if (blade === 'fire') {
      this.pools.spawnText(en.x, en.y - en.radius - 2, `${amount}`, '#fb923c', false, 11);
    }
  }

  private handleEnemyDeath(en: EnemyEntity, idx: number): void {
    this.enemies.splice(idx, 1);

    const isBoss = en.type === 'boss';
    if (en.isElite) {
      audio.playEliteKill(this.getPan(en.x));
    } else {
      audio.playEnemyKill(isBoss, this.getPan(en.x));
    }

    this.stats.currentStreak += 1;
    this.streakTimer = 3.2;
    if (this.stats.currentStreak > this.stats.bestStreak) {
      this.stats.bestStreak = this.stats.currentStreak;
    }
    if (this.stats.bestStreak > this.save.bestStreak) {
      this.save.bestStreak = this.stats.bestStreak;
    }
    this.multiplier = Math.min(8, 1 + Math.floor(this.stats.currentStreak / 4) * 0.25);

    this.addShuttleCharge(isBoss ? 35 : en.isElite ? 12 : 4.5);
    this.addChaosGauge(isBoss ? 32 : en.isElite ? 14 : 3.2);
    this.bumpDailyMission('kills', 1);
    if (isBoss) this.bumpDailyMission('bosses', 1);

    // Vamp power-up & Vamp Heart relic healing
    if (this.vampLeft > 0) {
      this.vampKillAccum += 1;
      if (this.vampKillAccum >= 12) {
        this.vampKillAccum = 0;
        if (this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + 1);
        else this.shieldHp = Math.min(6, this.shieldHp + 1);
        this.pools.spawnText(this.playerX, this.playerY - 48, '+1 VAMP', '#f43f5e', true, 12);
      }
    }
    if (this.hasRelic('vamp_heart')) {
      this.relicVampAccum += 1;
      if (this.relicVampAccum >= 45) {
        this.relicVampAccum = 0;
        if (this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + 1);
        else this.shieldHp = Math.min(6, this.shieldHp + 1);
        this.pools.spawnText(this.playerX, this.playerY - 52, '+1 ♥ RELIQUIA', '#fb7185', true, 12);
      }
    }
    if (this.hasRelic('vamp_fang_v4')) {
      this.vampFangKills += 1;
      if (this.vampFangKills >= 35) {
        this.vampFangKills = 0;
        if (this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + 1);
        else this.shieldHp = Math.min(8, this.shieldHp + 1);
        this.pools.spawnText(this.playerX, this.playerY - 54, '+1 ♥ COLMILLO', '#fb7185', true, 12);
      }
    }
    if (this.activeCards.card_vamp_touch > 0) {
      this.cardVampKills += 1;
      if (this.cardVampKills >= 22) {
        this.cardVampKills = 0;
        if (this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + 1);
        else this.shieldHp = Math.min(10, this.shieldHp + 1);
        this.pools.spawnText(this.playerX, this.playerY - 56, '+1 ♥ SIFÓN', '#f43f5e', true, 12);
      }
    }
    if ((this.activeCards.card_valkyrie_siphon || 0) > 0) {
      this.valkyrieSiphonKills += 1;
      if (this.valkyrieSiphonKills >= 20) {
        this.valkyrieSiphonKills = 0;
        if (this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + 1);
        else this.shieldHp = Math.min(12, this.shieldHp + 1);
        this.pools.spawnText(this.playerX, this.playerY - 58, '+1 ♥ VALQUIRIA', '#fbbf24', true, 12);
      }
    }
    if (this.hasRelic('valkyrie_feather')) {
      this.valkyrieRelicKills += 1;
      if (this.valkyrieRelicKills >= 28) {
        this.valkyrieRelicKills = 0;
        if (this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + 1);
        else this.shieldHp = Math.min(12, this.shieldHp + 1);
        this.pools.spawnText(this.playerX, this.playerY - 60, '+1 ♥ PLUMA', '#fbbf24', true, 12);
      }
    }

    if (this.stats.currentStreak >= 10 && this.stats.currentStreak % 10 === 0) {
      audio.playComboMilestone(this.stats.currentStreak);
      audio.playComboStinger(this.stats.currentStreak);
      this.pools.spawnWave(this.playerX, this.playerY, 150, '#fbbf24', 0.4, 4.5, 'visual');
      this.pools.spawnText(this.playerX, this.playerY - 56, `RACHA ×${this.stats.currentStreak}!`, '#fde047', true, 16);
    }

    if (!en.isSplitChild && en.type !== 'mimic') {
      this.killsInStage += 1;
    }
    this.stats.kills += 1;
    this.save.totalKills += 1;
    this.save.enemyKillsByType[en.type] = (this.save.enemyKillsByType[en.type] || 0) + 1;
    if (en.type === 'mimic') this.save.totalMimics = (this.save.totalMimics || 0) + 1;
    this.stats.score += Math.round(en.reward * 10 * this.multiplier);

    const color = en.isElite ? '#fbbf24' : this.getEnemyColor(en.type);
    const pMult = this.save.settings.graphics === 'low' ? 0.5 : this.save.settings.graphics === 'ultra' ? 1.35 : 1;
    this.pools.spawnBurst(en.x, en.y, color, Math.round((isBoss ? 36 : en.isElite ? 20 : 12) * pMult), isBoss ? 250 : 145, 'shard');
    this.pools.spawnWave(en.x, en.y, isBoss ? 155 : en.radius * 2.1, color, isBoss ? 0.55 : 0.26, isBoss ? 8 : 3, 'visual');

    const essenceMult =
      (this.hasRelic('chaos_crown') ? 1.25 : 1) *
      (this.hasRelic('zenith_crown') ? 1.2 : 1) *
      (this.hasRelic('zenith_halo') ? 1.3 : 1) *
      (1 +
        (this.save.enhances.dark_fortune || 0) * 0.1 +
        (this.save.enhances.essence_siphon || 0) * 0.12 +
        (this.save.enhances.story_wisdom || 0) * 0.16);
    const luckBoost =
      (this.hasRelic('lucky_dice') ? 2 : 1) *
      (1 + (this.save.enhances.omega_luck || 0) * 0.15 + (this.save.enhances.lucky_spin || 0) * 0.15);

    if (isBoss) {
      this.stats.bossesKilled += 1;
      this.save.totalBosses += 1;
      this.hitstopTimer = 0.065;
      this.shakeIntensity = 12;
      this.vibrate(80);
      const coinCount = 12;
      for (let c = 0; c < coinCount; c++) {
        this.pools.spawnCoin(en.x, en.y, Math.round((en.reward / coinCount) * this.getCoinMultiplier()), false, true);
      }
      const crystalDrop =
        (this.mode === 'bossrush' ? 4 : 3) +
        (this.save.difficulty === 'zenith'
          ? 18
          : this.save.difficulty === 'impossible'
          ? 8
          : this.save.difficulty === 'omega'
          ? 5
          : this.save.difficulty === 'chaos'
          ? 3
          : this.save.difficulty === 'shuttle'
          ? 2
          : 0) +
        (this.save.selectedWorld === 'eclipse' ||
        this.save.selectedWorld === 'abyss' ||
        this.save.selectedWorld === 'omega_rift' ||
        this.save.selectedWorld === 'celestial_forge' ||
        this.save.selectedWorld === 'singularity_core'
          ? 1
          : 0) +
        (this.hasRelic('star_compass') ? 1 : 0) +
        (this.hasRelic('summit_compass') ? 2 : 0);
      this.pools.spawnCoin(en.x, en.y, crystalDrop, true, true);
      const essenceGain =
        Math.max(
          2,
          Math.round(
            (3 +
              (this.mode === 'chaos' ? 3 : 0) +
              (this.save.difficulty === 'zenith' ? 14 : this.save.difficulty === 'impossible' ? 6 : this.save.difficulty === 'omega' ? 3 : 0)) *
              essenceMult
          )
        ) +
        (this.hasRelic('alchemist_orb') ? 2 : 0) +
        (this.hasRelic('star_compass') ? 1 : 0) +
        (this.hasRelic('summit_compass') ? 2 : 0);
      this.save.chaosEssence = (this.save.chaosEssence || 0) + essenceGain;
      this.stats.essenceEarned += essenceGain;
      this.pools.spawnPickup(en.x - 16, en.y + 10, 'nutrient');
      const bossPups: PickupType[] = ['fury', 'haste', 'midas', 'crit_core', 'aegis', 'nuke', 'clone', 'vamp', 'chaos_orb', 'freeze_all'];
      this.pools.spawnPickup(en.x + 18, en.y + 10, bossPups[Math.floor(Math.random() * bossPups.length)]);
      this.showBanner('¡JEFE DERROTADO!', `+${crystalDrop} ♦ · +${essenceGain} Esencia`, 'emerald');
      if (
        (this.mode === 'campaign' && this.stage < MAX_CAMPAIGN_STAGES) ||
        (this.mode === 'story' && this.storyChapterId < STORY_CHAPTERS.length) ||
        this.mode === 'chaos' ||
        this.mode === 'rush'
      ) {
        if (this.pendingCards.length === 0) {
          this.dealTacticalCards();
        }
      }
    } else if (en.type === 'mimic') {
      for (let c = 0; c < 8; c++) {
        this.pools.spawnCoin(en.x, en.y, Math.round((en.reward / 8) * this.getCoinMultiplier()), false, true);
      }
      this.pools.spawnCoin(en.x, en.y, 2, true, true);
      const ess = Math.max(2, Math.round(2 * essenceMult));
      this.save.chaosEssence = (this.save.chaosEssence || 0) + ess;
      this.stats.essenceEarned += ess;
      const mimicPups: PickupType[] = ['midas', 'clone', 'chaos_orb', 'freeze_all', 'fury'];
      this.pools.spawnPickup(en.x, en.y, mimicPups[Math.floor(Math.random() * mimicPups.length)]);
      this.showBanner('¡MÍMICO CAZADO!', `+${ess} Esencia · Botín dorado`, 'amber');
    } else {
      const reward = Math.max(1, Math.round(en.reward * this.getCoinMultiplier() * (1 + (this.multiplier - 1) * 0.2)));
      const autoMag =
        this.modifier === 'magnetic_field' ||
        this.modifier === 'pure_chaos' ||
        this.save.tree.coin_magnet >= 4 ||
        this.hasRelic('gold_magnet') ||
        this.hasRelic('hyper_magnet') ||
        this.save.equippedDrones.includes('drone_gold') ||
        this.midasLeft > 0;
      this.pools.spawnCoin(en.x, en.y, reward, false, autoMag);
      const baseCrystalChance =
        this.modifier === 'total_eclipse' || this.modifier === 'pure_chaos'
          ? 0.09
          : this.save.selectedWorld === 'eclipse' ||
            this.save.selectedWorld === 'abyss' ||
            this.save.selectedWorld === 'omega_rift' ||
            this.save.selectedWorld === 'celestial_forge' ||
            this.save.selectedWorld === 'singularity_core'
          ? 0.065
          : en.type === 'colossus' || en.type === 'juggernaut'
          ? 0.35
          : 0.04;
      if (Math.random() < baseCrystalChance * luckBoost) {
        this.pools.spawnCoin(en.x, en.y, 1, true, autoMag);
      }
      if (en.isElite) {
        this.stats.elitesKilled += 1;
        this.save.totalElites = (this.save.totalElites || 0) + 1;
        const ess = Math.max(1, Math.round(1 * essenceMult));
        this.save.chaosEssence = (this.save.chaosEssence || 0) + ess;
        this.stats.essenceEarned += ess;
        this.pools.spawnText(en.x, en.y - 16, `+${ess} ESENCIA`, '#e879f9', true, 12);
        if (Math.random() < 0.35 * luckBoost) {
          const elitePups: PickupType[] = ['fury', 'clone', 'vamp', 'chaos_orb', 'freeze_all', 'aegis'];
          this.pools.spawnPickup(en.x, en.y, elitePups[Math.floor(Math.random() * elitePups.length)]);
        }
      } else if (Math.random() < 0.06 * luckBoost) {
        const dropPool: PickupType[] = ['fury', 'haste', 'midas', 'crit_core', 'aegis', 'nuke', 'chrono', 'nutrient', 'clone', 'vamp', 'chaos_orb', 'freeze_all'];
        this.pools.spawnPickup(en.x, en.y, dropPool[Math.floor(Math.random() * dropPool.length)]);
      }
    }

    if ((this.activeCards.card_void_burst || 0) > 0) {
      const cardMasterMult = 1 + (this.save.enhances.card_master || 0) * 0.15;
      this.triggerExplosion(en.x, en.y, 74, Math.round(this.getSkillPower() * 28 * cardMasterMult), true);
    }

    if (en.type === 'explosive' || (en.isElite && en.eliteAffix === 'explosive') || this.modifier === 'overheat') {
      this.triggerExplosion(en.x, en.y, en.type === 'explosive' ? 88 : 66, Math.round(this.getGlobalPower() * (en.type === 'explosive' ? 34 : 22)), true);
    } else if (en.type === 'splitter' && !en.isSplitChild) {
      this.spawnEnemy('splitter', en.x - 16, en.y + 8, true);
      this.spawnEnemy('splitter', en.x + 16, en.y - 8, true);
    }

    this.checkAchievements();
  }

  private triggerExplosion(x: number, y: number, radius: number, damage: number, hurtsEnemies: boolean): void {
    this.pools.spawnWave(x, y, radius, '#fb923c', 0.34, 6, 'visual');
    const burstCount = this.save.settings.graphics === 'low' ? 8 : 18;
    this.pools.spawnBurst(x, y, '#fdba74', burstCount, 175, 'spark');
    this.shakeIntensity = Math.max(this.shakeIntensity, 6.5);
    if (hurtsEnemies) {
      for (const other of this.enemies) {
        const dx = other.x - x;
        const dy = other.y - y;
        const hitRadius = radius + other.radius;
        if (dx * dx + dy * dy <= hitRadius * hitRadius) {
          this.damageEnemy(other, damage, 'fire', false, false);
        }
      }
    }
  }

  private damageCore(amount: number): void {
    if (this.dashInvulnLeft > 0 || this.aegisLeft > 0) return;
    if (this.shieldHp > 0) {
      this.shieldHp -= 1;
      this.pools.spawnWave(this.playerX, this.playerY, 96, '#34d399', 0.3, 5, 'visual');
      this.pools.spawnText(this.playerX, this.playerY - 44, 'BLOQUEADO', '#34d399', false, 13);
      audio.playCoreHit(true);
      this.vibrate(22);
      return;
    }

    this.hp = Math.max(0, this.hp - amount);
    this.coreHitFlash = 1;
    this.coreSquash = 0.3;
    this.shakeIntensity = Math.max(this.shakeIntensity, 9);
    this.hitstopTimer = 0.04;
    this.stats.currentStreak = 0;
    this.multiplier = 1;
    audio.playCoreHit(false);
    this.vibrate(45);
    this.pools.spawnBurst(this.playerX, this.playerY, '#fb7185', 16, 175, 'shard');
    this.pools.spawnText(this.playerX, this.playerY - 42, `-${amount} ♥`, '#fb7185', true, 16);

    // Chrono Heart relic: freeze pulse on hit
    if (this.hasRelic('chrono_heart') && this.chronoHeartCd <= 0) {
      this.chronoHeartCd = 14;
      this.pools.spawnWave(this.playerX, this.playerY, 220, '#67e8f9', 0.42, 6, 'visual');
      for (const e of this.enemies) {
        if (Math.hypot(e.x - this.playerX, e.y - this.playerY) <= 220) {
          e.freezeTimer = Math.max(e.freezeTimer, 2.2);
          e.slowTimer = Math.max(e.slowTimer, 3.0);
        }
      }
      this.pools.spawnText(this.playerX, this.playerY - 62, 'PULSO CRONO', '#67e8f9', true, 13);
    }

    if (this.hp <= 0) {
      // Phoenix Seal relic revive!
      if (this.hasRelic('phoenix_seal') && !this.phoenixUsed) {
        this.phoenixUsed = true;
        this.hp = Math.max(2, Math.ceil(this.maxHp * 0.5));
        this.shieldHp = 2;
        this.dashInvulnLeft = 2.0;
        this.pools.projectiles.forEach((p) => (p.active = false));
        this.pools.spawnWave(this.playerX, this.playerY, 340, '#fb7185', 0.55, 14, 'nova', this.getSkillPower() * 90);
        audio.playShuttleBurst();
        this.showBanner('¡SELLO DEL FÉNIX!', 'Revivido con escudo protector', 'rose');
        return;
      }
      this.finalizeRunStats();
      this.phase = 'gameover';
      this.emitHud();
    }
  }

  private onStageCleared(): void {
    audio.playStageClear();
    const bonusCoins = Math.round((28 + this.stage * 10) * this.getCoinMultiplier());
    this.save.coins += bonusCoins;
    this.runCoins += bonusCoins;
    this.stats.coinsEarned += bonusCoins;

    if (
      (this.save.difficulty === 'shuttle' ||
        this.save.difficulty === 'chaos' ||
        this.save.difficulty === 'omega' ||
        this.save.difficulty === 'impossible' ||
        this.save.difficulty === 'zenith') &&
      !this.save.unlockedAchievements.includes('shuttle_clear')
    ) {
      this.save.unlockedAchievements.push('shuttle_clear');
    }
    if (
      (this.save.difficulty === 'impossible' || this.save.difficulty === 'zenith') &&
      !this.save.unlockedAchievements.includes('impossible_clear')
    ) {
      this.save.unlockedAchievements.push('impossible_clear');
    }
    if (this.save.difficulty === 'zenith' && !this.save.unlockedAchievements.includes('zenith_clear')) {
      this.save.unlockedAchievements.push('zenith_clear');
    }

    if (this.mode === 'daily') {
      this.save.daily.completedChallenge = true;
      this.save.crystals += 4;
      this.stats.crystalsEarned += 4;
      this.save.chaosEssence = (this.save.chaosEssence || 0) + 2;
      this.stats.essenceEarned += 2;
      this.finalizeRunStats();
      this.phase = 'victory';
      this.emitHud();
      return;
    }

    if (this.mode === 'horde') {
      this.save.crystals += this.stage % 5 === 0 ? 2 : 1;
      this.stats.crystalsEarned += this.stage % 5 === 0 ? 2 : 1;
      if (this.stage % 5 === 0) {
        this.save.chaosEssence = (this.save.chaosEssence || 0) + 2;
        this.stats.essenceEarned += 2;
      }
      this.finalizeRunStats();
      this.dealTacticalCards();
      return;
    }

    if (this.mode === 'story') {
      const ch = getStoryChapter(this.storyChapterId);
      const hpRatio = this.maxHp > 0 ? this.hp / this.maxHp : 0;
      const earnedStars = hpRatio >= 0.75 ? 3 : hpRatio >= 0.4 ? 2 : 1;
      const prevStars = this.save.story.stars[ch.id] || 0;
      this.save.story.stars[ch.id] = Math.max(prevStars, earnedStars);
      if (ch.id < STORY_CHAPTERS.length && this.save.story.unlockedChapter < ch.id + 1) {
        this.save.story.unlockedChapter = ch.id + 1;
      }
      this.save.story.lastChapter = Math.min(STORY_CHAPTERS.length, ch.id + 1);
      const starMult = prevStars === 0 ? 1 : 0.35;
      const chCoins = Math.round(ch.rewardCoins * starMult);
      const chCrystals =
        prevStars === 0
          ? ch.rewardCrystals + (this.hasRelic('star_compass') ? 1 : 0) + (this.hasRelic('summit_compass') ? 2 : 0)
          : 0;
      const chEss = prevStars === 0 ? ch.rewardEssence + (this.hasRelic('summit_compass') ? 2 : 0) : 0;
      this.save.coins += chCoins;
      this.runCoins += chCoins;
      this.stats.coinsEarned += chCoins;
      this.save.crystals += chCrystals;
      this.stats.crystalsEarned += chCrystals;
      this.save.chaosEssence = (this.save.chaosEssence || 0) + chEss;
      this.stats.essenceEarned += chEss;
      this.finalizeRunStats();
      this.phase = ch.id >= STORY_CHAPTERS.length ? 'victory' : 'stage_clear';
      this.emitHud();
      return;
    }

    if (
      this.stage % 3 === 0 ||
      this.mode === 'bossrush' ||
      this.mode === 'chaos' ||
      this.save.difficulty === 'omega' ||
      this.save.difficulty === 'impossible' ||
      this.save.difficulty === 'zenith'
    ) {
      const cBonus = this.save.difficulty === 'zenith' ? 5 : this.save.difficulty === 'impossible' ? 2 : 1;
      this.save.crystals += cBonus;
      this.stats.crystalsEarned += cBonus;
    }
    if (
      this.mode === 'chaos' ||
      this.save.difficulty === 'omega' ||
      this.save.difficulty === 'impossible' ||
      this.save.difficulty === 'zenith'
    ) {
      const eBonus = this.save.difficulty === 'zenith' ? 10 : this.save.difficulty === 'impossible' ? 4 : 2;
      this.save.chaosEssence = (this.save.chaosEssence || 0) + eBonus;
      this.stats.essenceEarned += eBonus;
    }

    this.finalizeRunStats();

    if (this.mode === 'campaign' && this.stage >= MAX_CAMPAIGN_STAGES) {
      this.save.lastStage[this.mode] = 1;
      this.persist();
      this.phase = 'victory';
    } else {
      this.save.lastStage[this.mode] = this.stage + 1;
      this.persist();
      this.phase = 'stage_clear';
    }
    this.emitHud();
  }

  private finalizeRunStats(): void {
    this.save.totalTimeSec = (this.save.totalTimeSec || 0) + this.stats.elapsedTime;
    if (this.mode === 'infinite') {
      if (this.stats.kills > this.save.bestStage.infinite) {
        this.save.bestStage.infinite = this.stats.kills;
      }
    } else if (this.stage > this.save.bestStage[this.mode]) {
      this.save.bestStage[this.mode] = this.stage;
    }
    if (this.stats.score > this.save.bestScore[this.mode]) {
      this.save.bestScore[this.mode] = this.stats.score;
    }
    this.checkAchievements();
    this.persist();
  }

  private persist(): void {
    persistSaveData(this.save);
  }

  // ---------- Secondary Pools Update ----------

  private updateHazards(dt: number): void {
    for (const h of this.pools.hazards) {
      if (!h.active) continue;
      h.life -= dt;
      if (h.life <= 0) {
        h.active = false;
        continue;
      }
      h.tickAccum += dt;
      if (h.tickAccum >= 0.45) {
        h.tickAccum = 0;
        for (const en of this.enemies) {
          const d = Math.hypot(en.x - h.x, en.y - h.y);
          if (d <= h.radius + en.radius) {
            if (h.type === 'ice_portal') {
              en.slowTimer = Math.max(en.slowTimer, 2.2);
              if (en.type !== 'boss') {
                en.x += ((h.x - en.x) / (d || 1)) * 4;
                en.y += ((h.y - en.y) / (d || 1)) * 4;
              }
            } else if (h.type === 'fire_rift') {
              en.burnTimer = Math.max(en.burnTimer, 2.5);
              en.burnDps = Math.max(en.burnDps, 8 + this.stage * 2.5);
              this.damageEnemy(en, 6 + this.stage * 2, 'fire', false, false);
            } else if (h.type === 'tesla_coil') {
              this.damageEnemy(en, 10 + this.stage * 3, 'electric', false, false);
              this.pools.spawnArc(h.x, h.y, en.x, en.y, '#fde047', 0.14);
            }
          }
        }
        // Subtle hazard pressure if player lingers inside fire_rift
        const dp = Math.hypot(this.playerX - h.x, this.playerY - h.y);
        if (h.type === 'fire_rift' && dp < h.radius * 0.72 && Math.random() < 0.25) {
          this.pools.spawnBurst(this.playerX, this.playerY, '#fb923c', 3, 70, 'spark');
        }
      }
    }
  }

  private updateMeteors(dt: number): void {
    for (const m of this.pools.meteors) {
      if (!m.active) continue;
      m.timer += dt;
      if (m.timer >= m.duration) {
        m.active = false;
        this.pools.spawnWave(m.x, m.y, m.radius * 1.15, '#fb7185', 0.34, 5, 'visual');
        this.pools.spawnBurst(m.x, m.y, '#fb923c', 12, 165, 'shard');
        if (Math.hypot(this.playerX - m.x, this.playerY - m.y) <= m.radius + CORE_RADIUS * 0.55) {
          this.damageCore(m.damage);
        }
        this.shakeIntensity = Math.max(this.shakeIntensity, 5.5);
      }
    }
  }

  private updatePickups(dt: number): void {
    const magnetRange = this.hasRelic('gold_magnet') ? 165 : 95;
    for (const pk of this.pools.pickups) {
      if (!pk.active) continue;
      pk.life -= dt;
      if (pk.life <= 0) {
        pk.active = false;
        continue;
      }
      pk.bobPhase += dt * 4.5;
      const dx = this.playerX - pk.x;
      const dy = this.playerY - pk.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < magnetRange) {
        pk.vx += (dx / dist) * 320 * dt * 4;
        pk.vy += (dy / dist) * 320 * dt * 4;
        pk.vx *= 0.9;
        pk.vy *= 0.9;
      } else {
        pk.vx *= 0.96;
        pk.vy *= 0.96;
      }
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;

      if (dist < CORE_RADIUS + 18) {
        const durMult = this.getPowerUpDurationMult();
        audio.playPickup();
        if (pk.type === 'nutrient') {
          this.shuttleCharge = Math.min(100, this.shuttleCharge + 30);
          this.pools.spawnText(pk.x, pk.y - 16, '+30% SHUTTLE', '#facc15', true, 13);
          this.pools.spawnBurst(pk.x, pk.y, '#facc15', 10, 120, 'spark');
        } else if (pk.type === 'medkit') {
          if (this.hp < this.maxHp) {
            this.hp = Math.min(this.maxHp, this.hp + 1);
            this.pools.spawnText(pk.x, pk.y - 16, '+1 VIDA', '#34d399', true, 13);
          } else {
            this.shieldHp = Math.min(6, this.shieldHp + 1);
            this.pools.spawnText(pk.x, pk.y - 16, '+1 ESCUDO', '#34d399', true, 13);
          }
          this.pools.spawnWave(this.playerX, this.playerY, 96, '#34d399', 0.35, 4, 'heal');
        } else if (pk.type === 'magnet') {
          for (const c of this.pools.coins) {
            if (c.active) c.magnetized = true;
          }
          this.pools.spawnText(pk.x, pk.y - 16, '¡IMÁN TOTAL!', '#38bdf8', true, 13);
          this.pools.spawnWave(this.playerX, this.playerY, 220, '#38bdf8', 0.38, 4, 'visual');
        } else if (pk.type === 'chrono') {
          this.chronoLeft = Math.max(this.chronoLeft, 4.5 * durMult);
          this.pools.spawnText(pk.x, pk.y - 16, 'CRONO', '#c084fc', true, 13);
          this.pools.spawnWave(this.playerX, this.playerY, 240, '#c084fc', 0.42, 4, 'visual');
        } else if (pk.type === 'fury') {
          this.furyLeft = Math.max(this.furyLeft, 7 * durMult);
          this.pools.spawnText(pk.x, pk.y - 16, 'FURIA ×2', '#fb7185', true, 13);
          this.pools.spawnBurst(pk.x, pk.y, '#fb7185', 14, 150, 'spark');
          this.pools.spawnWave(this.playerX, this.playerY, 150, '#fb7185', 0.35, 5, 'visual');
        } else if (pk.type === 'haste') {
          this.hasteLeft = Math.max(this.hasteLeft, 7 * durMult);
          this.pools.spawnText(pk.x, pk.y - 16, 'TURBINA', '#22d3ee', true, 13);
          this.pools.spawnBurst(pk.x, pk.y, '#22d3ee', 14, 150, 'spark');
          this.pools.spawnWave(this.playerX, this.playerY, 165, '#22d3ee', 0.35, 5, 'visual');
        } else if (pk.type === 'midas') {
          this.midasLeft = Math.max(this.midasLeft, 8 * durMult);
          for (const c of this.pools.coins) {
            if (c.active) c.magnetized = true;
          }
          this.pools.spawnText(pk.x, pk.y - 16, 'MIDAS ×2', '#fbbf24', true, 13);
          this.pools.spawnBurst(pk.x, pk.y, '#fbbf24', 14, 150, 'spark');
          this.pools.spawnWave(this.playerX, this.playerY, 210, '#fbbf24', 0.38, 5, 'visual');
        } else if (pk.type === 'crit_core') {
          this.critCoreLeft = Math.max(this.critCoreLeft, 6 * durMult);
          this.pools.spawnText(pk.x, pk.y - 16, 'CRÍTICO+', '#e879f9', true, 13);
          this.pools.spawnBurst(pk.x, pk.y, '#e879f9', 14, 150, 'spark');
          this.pools.spawnWave(this.playerX, this.playerY, 160, '#e879f9', 0.35, 5, 'visual');
        } else if (pk.type === 'aegis') {
          this.shieldHp = Math.min(6, this.shieldHp + 2);
          this.aegisLeft = Math.max(this.aegisLeft, 3.5 * durMult);
          this.pools.spawnText(pk.x, pk.y - 16, 'ÉGIDA +2 ESC', '#34d399', true, 13);
          this.pools.spawnWave(this.playerX, this.playerY, 210, '#34d399', 0.42, 6, 'pulse');
        } else if (pk.type === 'clone') {
          this.cloneLeft = Math.max(this.cloneLeft, 7 * durMult);
          this.pools.spawnText(pk.x, pk.y - 16, 'CLON FANTASMA', '#38bdf8', true, 13);
          this.pools.spawnBurst(pk.x, pk.y, '#38bdf8', 14, 160, 'spark');
          this.pools.spawnWave(this.playerX, this.playerY, 180, '#38bdf8', 0.35, 5, 'visual');
        } else if (pk.type === 'vamp') {
          this.vampLeft = Math.max(this.vampLeft, 8 * durMult);
          this.vampKillAccum = 0;
          this.pools.spawnText(pk.x, pk.y - 16, 'DRENAJE VITAL', '#f43f5e', true, 13);
          this.pools.spawnBurst(pk.x, pk.y, '#f43f5e', 14, 160, 'spark');
          this.pools.spawnWave(this.playerX, this.playerY, 180, '#f43f5e', 0.35, 5, 'visual');
        } else if (pk.type === 'chaos_orb') {
          this.addShuttleCharge(40);
          this.addChaosGauge(45);
          this.fireStormVolley(8, this.getSkillPower() * 28, '#f472b6');
          this.pools.spawnText(pk.x, pk.y - 16, 'ORBE DEL CAOS', '#f472b6', true, 14);
          this.pools.spawnWave(this.playerX, this.playerY, 230, '#f472b6', 0.42, 6, 'visual');
        } else if (pk.type === 'freeze_all') {
          audio.playFreezeAll();
          for (const en of this.enemies) {
            en.freezeTimer = Math.max(en.freezeTimer, 4.0);
            en.slowTimer = Math.max(en.slowTimer, 5.5);
          }
          this.pools.spawnText(pk.x, pk.y - 16, '¡CERO ABSOLUTO!', '#67e8f9', true, 14);
          this.pools.spawnWave(this.playerX, this.playerY, 360, '#67e8f9', 0.55, 8, 'visual');
        } else if (pk.type === 'nuke') {
          this.pools.projectiles.forEach((p) => (p.active = false));
          for (const en of this.enemies) {
            en.attachedToCore = false;
            const nukeDmg = en.type === 'boss' ? Math.max(this.getSkillPower() * 48, en.maxHp * 0.16) : en.maxHp * 1.25;
            this.damageEnemy(en, nukeDmg, 'plasma', true, false);
          }
          this.pools.spawnWave(this.playerX, this.playerY, 390, '#fef08a', 0.55, 8, 'visual');
          this.pools.spawnBurst(this.playerX, this.playerY, '#fef08a', 26, 220, 'shard');
          this.pools.spawnText(pk.x, pk.y - 16, '¡PULSO NOVA!', '#fef08a', true, 15);
          this.shakeIntensity = Math.max(this.shakeIntensity, 11);
          this.vibrate(60);
        }
        pk.active = false;
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const stasisMult = this.skills.chrono.activeLeft > 0 ? 0.16 : 1;
    for (const p of this.pools.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt * stasisMult;
      p.y += p.vy * dt * stasisMult;
      if (Math.hypot(p.x - this.playerX, p.y - this.playerY) <= CORE_RADIUS + p.radius * 0.65) {
        const reflectProb =
          (this.hasRelic('aether_mirror') ? 0.18 : 0) +
          (this.hasRelic('mirror_shield') ? 0.3 : 0) +
          (this.hasRelic('omega_mirror') ? 0.25 : 0) +
          (this.hasRelic('nebula_cloak') ? 0.3 : 0);
        if (reflectProb > 0 && Math.random() < reflectProb) {
          const ang = Math.atan2(-p.vy, -p.vx);
          this.pools.spawnPhantom(this.playerX, this.playerY, Math.cos(ang) * 380, Math.sin(ang) * 380, this.getSkillPower() * 32, '#2dd4bf', 2);
          this.pools.spawnText(this.playerX, this.playerY - 40, 'REFLEJADO', '#2dd4bf', true, 11);
        } else {
          this.damageCore(p.damage);
        }
        p.active = false;
        continue;
      }
      if (p.x < -20 || p.x > ARENA_W + 20 || p.y < -20 || p.y > ARENA_H + 20) {
        p.active = false;
      }
    }
  }

  private updatePhantoms(dt: number): void {
    for (const ph of this.pools.phantoms) {
      if (!ph.active) continue;
      ph.life -= dt;
      if (ph.life <= 0) {
        ph.active = false;
        continue;
      }
      ph.x += ph.vx * dt;
      ph.y += ph.vy * dt;
      ph.angle += ph.spin * dt;
      for (const en of this.enemies) {
        if (ph.hitIds.includes(en.id)) continue;
        if (Math.hypot(en.x - ph.x, en.y - ph.y) <= en.radius + 16) {
          ph.hitIds.push(en.id);
          this.damageEnemy(en, ph.damage, 'saw', Math.random() < this.getCritChance(), false);
          ph.pierce -= 1;
          if (ph.pierce <= 0) {
            ph.active = false;
            break;
          }
        }
      }
      if (ph.x < -30 || ph.x > ARENA_W + 30 || ph.y < -30 || ph.y > ARENA_H + 30) {
        ph.active = false;
      }
    }
  }

  private updateWaves(dt: number): void {
    for (const w of this.pools.waves) {
      if (!w.active) continue;
      w.life -= dt;
      if (w.life <= 0) {
        w.active = false;
        continue;
      }
      const prog = 1 - w.life / w.maxLife;
      w.radius = 16 + (w.maxRadius - 16) * (1 - Math.pow(1 - prog, 2.2));
      if (w.kind === 'pulse' || w.kind === 'nova' || w.kind === 'fracture' || w.kind === 'shuttle') {
        for (const en of this.enemies) {
          if (w.hitIds.includes(en.id)) continue;
          const d = Math.hypot(en.x - w.x, en.y - w.y);
          if (d <= w.radius + en.radius) {
            w.hitIds.push(en.id);
            const crit = w.kind === 'nova' || w.kind === 'shuttle' ? true : Math.random() < this.getCritChance();
            const bType = w.kind === 'fracture' ? 'ice' : w.kind === 'shuttle' ? 'plasma' : 'steel';
            this.damageEnemy(en, w.damage * (crit ? 1.5 : 1), bType, crit, false);
            if (en.type !== 'boss') {
              const nx = (en.x - this.playerX) / (d || 1);
              const ny = (en.y - this.playerY) / (d || 1);
              const push = w.kind === 'nova' ? 42 : w.kind === 'shuttle' ? 50 : 24;
              en.x += nx * push;
              en.y += ny * push;
            }
          }
        }
      }
    }
  }

  private updateCoins(dt: number): void {
    const magDist =
      110 +
      this.save.tree.coin_magnet * 26 +
      (this.modifier === 'magnetic_field' ? 240 : 0) +
      (this.hasRelic('gold_magnet') ? 140 : 0) +
      (this.hasRelic('hyper_magnet') ? 220 : 0);
    for (const c of this.pools.coins) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) {
        c.active = false;
        continue;
      }
      c.bobPhase += dt * 5;
      const dx = this.playerX - c.x;
      const dy = this.playerY - c.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < magDist || c.life < 4.5 || this.midasLeft > 0 || this.hasRelic('hyper_magnet')) c.magnetized = true;

      if (c.magnetized) {
        const spd = 430;
        c.vx += (dx / dist) * spd * dt * 5;
        c.vy += (dy / dist) * spd * dt * 5;
        c.vx *= 0.88;
        c.vy *= 0.88;
      } else {
        c.vx *= 0.92;
        c.vy *= 0.92;
      }
      c.x += c.vx * dt;
      c.y += c.vy * dt;

      if (dist < CORE_RADIUS + 14) {
        if (c.isCrystal) {
          this.save.crystals += c.value;
          this.stats.crystalsEarned += c.value;
          this.pools.spawnText(this.playerX, this.playerY - 34, `+${c.value} ♦`, '#a78bfa', true, 14);
        } else {
          this.save.coins += c.value;
          this.runCoins += c.value;
          this.stats.coinsEarned += c.value;
        }
        audio.playCoin(c.isCrystal, this.getPan(c.x));
        c.active = false;
      }
    }
  }

  private updateParticlesAndTexts(dt: number): void {
    for (const p of this.pools.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.angle += p.spin * dt;
    }

    for (const t of this.pools.texts) {
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.active = false;
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.94;
    }

    for (const a of this.pools.arcs) {
      if (!a.active) continue;
      a.life -= dt;
      if (a.life <= 0) a.active = false;
    }
  }

  // ---------- Rendering ----------

  private getEnemyColor(type: EnemyType): string {
    switch (type) {
      case 'armored':
        return '#60a5fa';
      case 'sprinter':
        return '#fb7185';
      case 'explosive':
        return '#fb923c';
      case 'splitter':
        return '#34d399';
      case 'ghost':
        return '#c084fc';
      case 'shielder':
        return '#22d3ee';
      case 'sniper':
        return '#f472b6';
      case 'healer':
        return '#4ade80';
      case 'parasite':
        return '#a3e635';
      case 'teleporter':
        return '#a78bfa';
      case 'necro':
        return '#c084fc';
      case 'magnetar':
        return '#2dd4bf';
      case 'mimic':
        return '#facc15';
      case 'twin':
        return '#22d3ee';
      case 'colossus':
        return '#f97316';
      case 'bomber':
        return '#e11d48';
      case 'juggernaut':
        return '#dc2626';
      case 'phantom_ace':
        return '#38bdf8';
      case 'void_leech':
        return '#a855f7';
      case 'prism_knight':
        return '#22d3ee';
      case 'boss':
        return '#f43f5e';
      default:
        return '#38bdf8';
    }
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const world = WORLD_DEFS[this.save.selectedWorld];
    ctx.fillStyle = world.bgOuter;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Apply decaying camera shake inside logical arena transform
    const shakeX = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 1.6 : 0;
    const shakeY = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 1.6 : 0;

    ctx.save();
    ctx.translate(this.offsetX + shakeX, this.offsetY + shakeY);
    ctx.scale(this.arenaScale, this.arenaScale);

    this.drawArenaBackground(ctx);
    this.drawHazards(ctx);
    this.drawMeteors(ctx);
    this.drawAllyMeteors(ctx);
    this.drawRingsAndTracks(ctx);

    if (this.phase === 'title') {
      this.drawDemoOrbs(ctx);
    }

    this.drawBlackholeEffect(ctx);
    this.drawTornadoEffect(ctx);
    this.drawShockwaves(ctx);
    this.drawLaserBeams(ctx);
    this.drawCoins(ctx);
    this.drawPickups(ctx);
    this.drawEnemies(ctx);
    this.drawProjectiles(ctx);
    this.drawPhantoms(ctx);
    this.drawBlades(ctx);
    this.drawCore(ctx);
    this.drawLightningArcs(ctx);
    this.drawParticles(ctx);
    this.drawTacticalFog(ctx);
    this.drawDamageVignette(ctx);
    this.drawFloatingTexts(ctx);
    if (this.save.settings.showHitboxes) {
      this.drawDebugHitboxes(ctx);
    }

    ctx.restore();
  }

  private drawDebugHitboxes(ctx: CanvasRenderingContext2D): void {
    const blades = this.getActiveBladePoints();
    ctx.save();

    // 1. Core player hitbox
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.95)';
    ctx.fillStyle = 'rgba(250, 204, 21, 0.15)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.playerX, this.playerY, CORE_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 2. Blade physical capsule hitboxes
    ctx.lineCap = 'round';
    for (let b = 0; b < blades.length; b++) {
      const bl = blades[b];
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = bl.thickness * 2;
      ctx.beginPath();
      ctx.moveTo(bl.tailX, bl.tailY);
      ctx.lineTo(bl.tipX, bl.tipY);
      ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bl.tailX, bl.tailY);
      ctx.lineTo(bl.tipX, bl.tipY);
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(bl.tipX, bl.tipY, 2.5, 0, Math.PI * 2);
      ctx.arc(bl.tailX, bl.tailY, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Enemy hitboxes
    for (let i = 0; i < this.enemies.length; i++) {
      const en = this.enemies[i];
      ctx.strokeStyle = en.type === 'boss' ? 'rgba(244, 63, 94, 0.95)' : 'rgba(251, 113, 133, 0.75)';
      ctx.fillStyle = 'rgba(244, 63, 94, 0.1)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(en.x, en.y, en.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private bgTexture: HTMLCanvasElement | null = null;

  private buildBackgroundTexture(): void {
    if (typeof document === 'undefined') return;
    const world = WORLD_DEFS[this.save.selectedWorld];
    this.renderedWorld = this.save.selectedWorld;
    const off = document.createElement('canvas');
    off.width = ARENA_W;
    off.height = ARENA_H;
    const c = off.getContext('2d');
    if (!c) return;

    // World-themed radial backdrop
    const bgGrad = c.createRadialGradient(CORE_X, CORE_Y, 24, CORE_X, CORE_Y, 640);
    bgGrad.addColorStop(0, world.bgInner);
    bgGrad.addColorStop(0.48, world.bgMid);
    bgGrad.addColorStop(1, world.bgOuter);
    c.fillStyle = bgGrad;
    c.fillRect(0, 0, ARENA_W, ARENA_H);

    // Subtle micro-brushed diagonal carbon texture
    c.strokeStyle = 'rgba(255, 255, 255, 0.02)';
    c.lineWidth = 1;
    c.beginPath();
    for (let i = -ARENA_H; i < ARENA_W + ARENA_H; i += 14) {
      c.moveTo(i, 0);
      c.lineTo(i + ARENA_H * 0.45, ARENA_H);
    }
    c.stroke();

    // Fine tactical blueprint grid
    const step = 30;
    c.strokeStyle = world.gridColor;
    c.lineWidth = 1;
    c.beginPath();
    for (let x = 0; x <= ARENA_W; x += step) {
      c.moveTo(x, 0);
      c.lineTo(x, ARENA_H);
    }
    for (let y = 0; y <= ARENA_H; y += step) {
      c.moveTo(0, y);
      c.lineTo(ARENA_W, y);
    }
    c.stroke();

    // Major blueprint subdivisions + glowing node rivets
    c.strokeStyle = `${world.accent}2b`;
    c.beginPath();
    for (let x = 0; x <= ARENA_W; x += step * 3) {
      c.moveTo(x, 0);
      c.lineTo(x, ARENA_H);
    }
    for (let y = 0; y <= ARENA_H; y += step * 3) {
      c.moveTo(0, y);
      c.lineTo(ARENA_W, y);
    }
    c.stroke();

    c.fillStyle = `${world.accent}42`;
    for (let x = step * 3; x < ARENA_W; x += step * 3) {
      for (let y = step * 3; y < ARENA_H; y += step * 3) {
        c.fillRect(x - 1.5, y - 1.5, 3, 3);
      }
    }

    // Crisp subtle radar rings in arena center
    c.strokeStyle = `${world.accent}18`;
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(CORE_X, CORE_Y, 175, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(CORE_X, CORE_Y, 255, 0, Math.PI * 2);
    c.stroke();

    // Subtle radar crosshair centered on arena
    c.strokeStyle = `${world.accent}22`;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(CORE_X, 96);
    c.lineTo(CORE_X, ARENA_H - 134);
    c.moveTo(22, CORE_Y);
    c.lineTo(ARENA_W - 22, CORE_Y);
    c.stroke();

    // Tactile neon bevel corner brackets
    const pad = 12;
    const bl = 30;
    const topY = 92;
    const botY = ARENA_H - 118;
    c.strokeStyle = `${world.accent}9e`;
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(pad, topY + bl);
    c.lineTo(pad, topY);
    c.lineTo(pad + bl, topY);
    c.moveTo(ARENA_W - pad - bl, topY);
    c.lineTo(ARENA_W - pad, topY);
    c.lineTo(ARENA_W - pad, topY + bl);
    c.moveTo(pad, botY - bl);
    c.lineTo(pad, botY);
    c.lineTo(pad + bl, botY);
    c.moveTo(ARENA_W - pad - bl, botY);
    c.lineTo(ARENA_W - pad, botY);
    c.lineTo(ARENA_W - pad, botY - bl);
    c.stroke();

    // Subtle secondary technical ticks along bracket rails
    c.strokeStyle = 'rgba(125, 211, 252, 0.25)';
    c.lineWidth = 1.2;
    c.beginPath();
    for (let t = 1; t <= 3; t++) {
      const tx = t * 135;
      c.moveTo(tx, topY);
      c.lineTo(tx, topY + 6);
      c.moveTo(tx, botY - 6);
      c.lineTo(tx, botY);
    }
    c.stroke();

    // Soft perimeter bezel vignette to frame the arena cleanly
    const vig = c.createRadialGradient(CORE_X, CORE_Y, 185, CORE_X, CORE_Y, 560);
    vig.addColorStop(0, 'rgba(2, 6, 23, 0)');
    vig.addColorStop(0.75, 'rgba(2, 6, 23, 0.12)');
    vig.addColorStop(1, 'rgba(2, 6, 23, 0.42)');
    c.fillStyle = vig;
    c.fillRect(0, 0, ARENA_W, ARENA_H);

    this.bgTexture = off;
  }

  private drawArenaBackground(ctx: CanvasRenderingContext2D): void {
    if (this.renderedWorld !== this.save.selectedWorld) {
      this.buildBackgroundTexture();
    }
    const world = WORLD_DEFS[this.save.selectedWorld];
    if (this.bgTexture) {
      ctx.drawImage(this.bgTexture, 0, 0);
    } else {
      ctx.fillStyle = world.bgMid;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    }

    // Floating ambient energy specks
    const maxStars = this.save.settings.graphics === 'low' ? Math.floor(this.ambientStars.length * 0.45) : this.ambientStars.length;
    for (let i = 0; i < maxStars; i++) {
      const s = this.ambientStars[i];
      ctx.fillStyle = `${world.starColor} ${s.a})`;
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }

    // Subtle cool wash during Chrono slowdown or Estasis skill
    if (this.chronoLeft > 0 || this.skills.chrono.activeLeft > 0) {
      ctx.fillStyle = this.skills.chrono.activeLeft > 0 ? 'rgba(99, 102, 241, 0.14)' : 'rgba(139, 92, 246, 0.1)';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    }

    // Dynamic radiant aura tracking moving crystal core
    const skin = SKIN_DEFS[this.save.selectedSkin];
    const auraR =
      112 +
      (this.skills.overdrive.activeLeft > 0 ? 34 : 0) +
      (this.shuttleActiveLeft > 0 ? 44 : 0) +
      this.corePulse * 24;
    const auraColor = this.shuttleActiveLeft > 0 ? '#facc15' : skin.primary;
    const aura = ctx.createRadialGradient(this.playerX, this.playerY, 8, this.playerX, this.playerY, auraR);
    aura.addColorStop(0, `${auraColor}44`);
    aura.addColorStop(0.5, `${auraColor}16`);
    aura.addColorStop(1, 'transparent');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(this.playerX, this.playerY, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawHazards(ctx: CanvasRenderingContext2D): void {
    for (const h of this.pools.hazards) {
      if (!h.active) continue;
      const alpha = Math.min(1, h.life * 0.65) * 0.85;
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.globalAlpha = alpha;
      const color = h.type === 'ice_portal' ? '#38bdf8' : h.type === 'fire_rift' ? '#fb923c' : '#facc15';
      ctx.fillStyle = `${color}1e`;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.rotate(this.worldTime * (h.type === 'ice_portal' ? 1.8 : -2.6));
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = `${color}aa`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, h.radius * 0.66, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      if (h.type === 'tesla_coil') {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawMeteors(ctx: CanvasRenderingContext2D): void {
    for (const m of this.pools.meteors) {
      if (!m.active) continue;
      const prog = Math.min(1, m.timer / Math.max(0.05, m.duration));
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.strokeStyle = `rgba(251, 113, 133, ${0.45 + prog * 0.5})`;
      ctx.fillStyle = `rgba(244, 63, 94, ${0.08 + prog * 0.2})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius * prog, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawAllyMeteors(ctx: CanvasRenderingContext2D): void {
    for (const m of this.allyMeteors) {
      if (m.timer < 0) continue;
      const prog = Math.min(1, m.timer / Math.max(0.05, m.duration));
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.strokeStyle = `rgba(251, 146, 60, ${0.5 + prog * 0.5})`;
      ctx.fillStyle = `rgba(251, 146, 60, ${0.09 + prog * 0.22})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#fed7aa';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius * prog, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawBlackholeEffect(ctx: CanvasRenderingContext2D): void {
    if (this.skills.blackhole.activeLeft <= 0) return;
    ctx.save();
    ctx.translate(this.playerX, this.playerY);
    ctx.rotate(-this.worldTime * 5.2);
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI / 2);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, 210 - k * 28, 0.15, 1.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawLaserBeams(ctx: CanvasRenderingContext2D): void {
    if (this.laserBeams.length === 0) return;
    for (const beam of this.laserBeams) {
      const alpha = Math.max(0, Math.min(1, beam.life / Math.max(0.01, beam.maxLife)));
      ctx.save();
      ctx.translate(this.playerX, this.playerY);
      ctx.rotate(beam.angle);
      ctx.globalAlpha = alpha * 0.4;
      ctx.strokeStyle = beam.color;
      ctx.lineWidth = beam.width * 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(680, 0);
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(3, beam.width * 0.55);
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(680, 0);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawPickups(ctx: CanvasRenderingContext2D): void {
    for (const pk of this.pools.pickups) {
      if (!pk.active) continue;
      const bob = Math.sin(pk.bobPhase) * 3;
      const blink = pk.life < 2 && Math.floor(this.worldTime * 10) % 2 === 0;
      if (blink) continue;
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      const colorMap: Record<PickupType, string> = {
        nutrient: '#facc15',
        medkit: '#34d399',
        magnet: '#38bdf8',
        chrono: '#c084fc',
        fury: '#fb7185',
        haste: '#22d3ee',
        midas: '#fbbf24',
        crit_core: '#e879f9',
        aegis: '#34d399',
        nuke: '#fef08a',
        clone: '#38bdf8',
        vamp: '#f43f5e',
        chaos_orb: '#f472b6',
        freeze_all: '#67e8f9',
      };
      const color = colorMap[pk.type];
      const isPowerUp = pk.type !== 'nutrient' && pk.type !== 'medkit' && pk.type !== 'magnet' && pk.type !== 'chrono';

      if (isPowerUp) {
        const pulse = 1 + Math.sin(this.worldTime * 7 + pk.bobPhase) * 0.14;
        ctx.strokeStyle = `${color}66`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 16 * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
      ctx.strokeStyle = color;
      ctx.lineWidth = isPowerUp ? 2.5 : 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, isPowerUp ? 13 : 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      if (pk.type === 'nutrient') {
        ctx.beginPath();
        ctx.moveTo(0, -6.5);
        ctx.lineTo(5.5, 1.5);
        ctx.lineTo(-1, 1.5);
        ctx.lineTo(1, 6.5);
        ctx.lineTo(-5.5, -1.5);
        ctx.lineTo(1, -1.5);
        ctx.closePath();
        ctx.fill();
      } else if (pk.type === 'medkit') {
        ctx.fillRect(-2, -6, 4, 12);
        ctx.fillRect(-6, -2, 12, 4);
      } else if (pk.type === 'magnet') {
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 1, 5, Math.PI, 0, false);
        ctx.stroke();
        ctx.fillRect(-6.2, 1, 2.4, 4);
        ctx.fillRect(3.8, 1, 2.4, 4);
      } else if (pk.type === 'chrono') {
        ctx.beginPath();
        ctx.moveTo(-4.5, -5.5);
        ctx.lineTo(4.5, -5.5);
        ctx.lineTo(0, 0);
        ctx.lineTo(4.5, 5.5);
        ctx.lineTo(-4.5, 5.5);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
      } else if (pk.type === 'fury') {
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(5.5, 1);
        ctx.lineTo(2, 1);
        ctx.lineTo(3.5, 6.5);
        ctx.lineTo(0, 3.2);
        ctx.lineTo(-3.5, 6.5);
        ctx.lineTo(-2, 1);
        ctx.lineTo(-5.5, 1);
        ctx.closePath();
        ctx.fill();
      } else if (pk.type === 'haste') {
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-5.5, -4);
        ctx.lineTo(-0.5, 0);
        ctx.lineTo(-5.5, 4);
        ctx.moveTo(0.5, -4);
        ctx.lineTo(5.5, 0);
        ctx.lineTo(0.5, 4);
        ctx.stroke();
      } else if (pk.type === 'midas') {
        ctx.font = 'bold 12px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('2×', 0, 0.5);
      } else if (pk.type === 'crit_core') {
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(2.2, -2.2);
        ctx.lineTo(7, 0);
        ctx.lineTo(2.2, 2.2);
        ctx.lineTo(0, 7);
        ctx.lineTo(-2.2, 2.2);
        ctx.lineTo(-7, 0);
        ctx.lineTo(-2.2, -2.2);
        ctx.closePath();
        ctx.fill();
      } else if (pk.type === 'aegis') {
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(6, -3.5);
        ctx.lineTo(4.5, 3.5);
        ctx.lineTo(0, 7);
        ctx.lineTo(-4.5, 3.5);
        ctx.lineTo(-6, -3.5);
        ctx.closePath();
        ctx.fill();
      } else if (pk.type === 'nuke') {
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI * 2 * k) / 8 + this.worldTime * 3;
          const r = k % 2 === 0 ? 7.5 : 3.2;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      } else if (pk.type === 'clone') {
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-2.5, 0, 4.5, 0, Math.PI * 2);
        ctx.arc(2.5, 0, 4.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pk.type === 'vamp') {
        ctx.beginPath();
        ctx.moveTo(0, -6.5);
        ctx.quadraticCurveTo(6.5, 1, 0, 7);
        ctx.quadraticCurveTo(-6.5, 1, 0, -6.5);
        ctx.fill();
      } else if (pk.type === 'chaos_orb') {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI * 2 * k) / 6 + this.worldTime * 4;
          const r = k % 2 === 0 ? 7.2 : 3.4;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      } else if (pk.type === 'freeze_all') {
        ctx.lineWidth = 2;
        for (let k = 0; k < 3; k++) {
          const a = (Math.PI * k) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * -6.5, Math.sin(a) * -6.5);
          ctx.lineTo(Math.cos(a) * 6.5, Math.sin(a) * 6.5);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  private drawRingsAndTracks(ctx: CanvasRenderingContext2D): void {
    const firstDisabledIdx = this.save.rings.findIndex((rg) => !rg.enabled);
    const ringSpread = this.save.settings.ringSpread ?? 0.35;
    const orbitScale = this.getOrbitScale();
    for (let r = 0; r < this.save.rings.length; r++) {
      const ring = this.save.rings[r];
      if (!ring.enabled && r !== firstDisabledIdx) continue;
      const radius = getRingArenaRadius(r, this.save.rings, ringSpread) * ring.radiusScale * orbitScale;
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, radius, 0, Math.PI * 2);
      if (ring.enabled) {
        const bDef = BLADE_DEFS[ring.bladeType];
        ctx.strokeStyle = `${bDef.glow}42`;
        ctx.lineWidth = this.skills.overdrive.activeLeft > 0 ? 2.4 : 1.5;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = (ring.direction === 'cw' ? -1 : 1) * this.worldTime * 22;
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.14)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 8]);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawDemoOrbs(ctx: CanvasRenderingContext2D): void {
    for (const orb of this.demoOrbs) {
      const x = this.playerX + Math.cos(orb.angle) * orb.dist;
      const y = this.playerY + Math.sin(orb.angle) * orb.dist;
      ctx.save();
      ctx.fillStyle = `${orb.color}28`;
      ctx.strokeStyle = orb.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, orb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 11px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(orb.hp), x, y + 0.5);
      ctx.restore();
    }
  }

  private drawTornadoEffect(ctx: CanvasRenderingContext2D): void {
    if (this.tornadoTimer <= 0) return;
    ctx.save();
    ctx.translate(this.playerX, this.playerY);
    ctx.rotate(this.worldTime * 8);
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI / 2);
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.48)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 190 - k * 22, 0.2, 1.45);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawBlades(ctx: CanvasRenderingContext2D): void {
    const ringSpread = this.save.settings.ringSpread ?? 0.35;
    const bladeScale = getRingBladeScale(this.save.rings, ringSpread);
    const orbitScale = this.getOrbitScale();
    for (let r = 0; r < this.save.rings.length; r++) {
      const ring = this.save.rings[r];
      if (!ring.enabled) continue;
      const def = BLADE_DEFS[ring.bladeType];
      const totalCount = Math.min(
        10,
        ring.count +
          this.runUpgrades.blades +
          (this.activeCards.card_extra_blade || 0) +
          (this.activeCards.card_hyper_blade || 0) * 2 +
          (this.activeCards.card_monolith_reach || 0)
      );
      const radius = getRingArenaRadius(r, this.save.rings, ringSpread) * ring.radiusScale * orbitScale + (ring.bladeType === 'orbit' ? 14 * bladeScale : 0);
      const dir = ring.direction === 'cw' ? 1 : -1;

      // Layered high-polish tapered ribbon trails
      if (this.save.settings.trails) {
        const trailLen = this.skills.overdrive.activeLeft > 0 ? 0.62 : 0.42;
        const baseW = (ring.bladeType === 'orbit' ? 7 : 5) * bladeScale;
        ctx.save();
        ctx.lineCap = 'round';
        for (let b = 0; b < totalCount; b++) {
          const a = this.ringAngles[r] + (Math.PI * 2 * b) / totalCount;
          // Outer soft glow ribbon
          ctx.strokeStyle = `${def.glow}38`;
          ctx.lineWidth = baseW + 2.5 * bladeScale;
          ctx.beginPath();
          if (dir > 0) ctx.arc(this.playerX, this.playerY, radius, a - trailLen, a);
          else ctx.arc(this.playerX, this.playerY, radius, a, a + trailLen);
          ctx.stroke();
          // Tight luminous hot trailing edge
          ctx.strokeStyle = `${def.edge}7a`;
          ctx.lineWidth = Math.max(1.2, baseW * 0.42);
          ctx.beginPath();
          if (dir > 0) ctx.arc(this.playerX, this.playerY, radius, a - trailLen * 0.52, a);
          else ctx.arc(this.playerX, this.playerY, radius, a, a + trailLen * 0.52);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw each crisp blade sprite
      for (let b = 0; b < totalCount; b++) {
        const a = this.ringAngles[r] + (Math.PI * 2 * b) / totalCount;
        const bx = this.playerX + Math.cos(a) * radius;
        const by = this.playerY + Math.sin(a) * radius;

        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(bladeScale, bladeScale);
        if (ring.bladeType === 'saw') {
          ctx.rotate(this.worldTime * 16 * dir);
          this.drawSawBlade(ctx, def.color, def.edge, def.glow);
        } else if (ring.bladeType === 'vortex') {
          ctx.rotate(this.worldTime * 12 * dir);
          this.drawVortexBlade(ctx, def.color, def.edge, def.glow);
        } else {
          ctx.rotate(a + (dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5));
          if (ring.bladeType === 'steel') this.drawSteelBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'ice') this.drawIceBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'fire') this.drawFireBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'electric') this.drawElectricBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'orbit') this.drawOrbitLance(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'crystal') this.drawCrystalBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'plasma') this.drawPlasmaBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'void') this.drawVoidBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'solar') this.drawSolarBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'chaos') this.drawChaosBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'eclipse') this.drawEclipseBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'gravity') this.drawGravityBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'chrono') this.drawChronoBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'omega') this.drawOmegaBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'nova_star') this.drawNovaStarBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'blood_scythe') this.drawBloodScytheBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'quantum_disc') this.drawQuantumDiscBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'infinity_blade') this.drawInfinityBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'nova_core') this.drawNovaCoreBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'rift_edge') this.drawRiftEdgeBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'pulse_glaive') this.drawPulseGlaiveBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'dragon_fang') this.drawDragonFangBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'astral_lance') this.drawAstralLanceBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'hyper_zenith') this.drawHyperZenithBlade(ctx, def.color, def.edge, def.glow);
          else if (ring.bladeType === 'supernova_saw' || ring.bladeType === 'quasar_ring') {
            ctx.rotate(this.worldTime * 14 * dir);
            this.drawV7SawOrRingBlade(ctx, def.color, def.edge, def.glow, ring.bladeType === 'quasar_ring');
          } else {
            this.drawV7EverestBlade(ctx, ring.bladeType, def.color, def.edge, def.glow);
          }
        }
        ctx.restore();
      }
    }
  }

  private drawSteelBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    const grad = ctx.createLinearGradient(-15, -9, 22, 9);
    grad.addColorStop(0, '#475569');
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, edge);
    ctx.fillStyle = grad;
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(23, 0);
    ctx.lineTo(-4, -9.5);
    ctx.lineTo(-16, 0);
    ctx.lineTo(-4, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-3, -4.5);
    ctx.lineTo(-3, 0);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  private drawIceBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    const grad = ctx.createLinearGradient(-14, -9, 23, 9);
    grad.addColorStop(0, '#0c4a6e');
    grad.addColorStop(0.5, color);
    grad.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = grad;
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(25, 0);
    ctx.lineTo(4, -10.5);
    ctx.lineTo(-8, -5);
    ctx.lineTo(-17, 0);
    ctx.lineTo(-8, 5);
    ctx.lineTo(4, 10.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Internal frost crystal facet
    ctx.fillStyle = edge;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(21, 0);
    ctx.lineTo(3, -5.2);
    ctx.lineTo(-10, 0);
    ctx.lineTo(3, 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.lineTo(22, 0);
    ctx.stroke();
  }

  private drawFireBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    const outerGrad = ctx.createLinearGradient(-18, 0, 25, 0);
    outerGrad.addColorStop(0, 'rgba(234, 88, 12, 0.45)');
    outerGrad.addColorStop(0.5, glow);
    outerGrad.addColorStop(1, '#fef08a');
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.moveTo(25, 0);
    ctx.quadraticCurveTo(7, -15.5, -19, -3.5);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-19, 6.5);
    ctx.quadraticCurveTo(7, 14.5, 25, 0);
    ctx.fill();

    const coreGrad = ctx.createLinearGradient(-10, 0, 20, 0);
    coreGrad.addColorStop(0, '#c2410c');
    coreGrad.addColorStop(0.6, color);
    coreGrad.addColorStop(1, '#fef9c3');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(1, -6.5);
    ctx.lineTo(-11, 0);
    ctx.lineTo(1, 6.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = edge;
    ctx.beginPath();
    ctx.arc(4, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawElectricBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    const grad = ctx.createLinearGradient(-16, -7, 24, 7);
    grad.addColorStop(0, '#854d0e');
    grad.addColorStop(0.45, color);
    grad.addColorStop(1, '#fef9c3');
    ctx.fillStyle = grad;
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(25, -4);
    ctx.lineTo(6, -2);
    ctx.lineTo(14.5, 6.5);
    ctx.lineTo(-17, 3.2);
    ctx.lineTo(-4, -1);
    ctx.lineTo(-12.5, -8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Live crackling highlight filament
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-12, 2);
    ctx.lineTo(0, -1.5);
    ctx.lineTo(20, -3.2);
    ctx.stroke();

    ctx.fillStyle = edge;
    ctx.beginPath();
    ctx.arc(0, 0, 3.1, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawSawBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    const teeth = 8;
    const outer = 16.5;
    const inner = 10.5;
    const sawGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, outer);
    sawGrad.addColorStop(0, edge);
    sawGrad.addColorStop(0.55, color);
    sawGrad.addColorStop(1, '#334155');
    ctx.fillStyle = sawGrad;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a1 = (Math.PI * 2 * i) / teeth;
      const a2 = a1 + Math.PI / teeth;
      if (i === 0) ctx.moveTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
      else ctx.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
      ctx.lineTo(Math.cos(a2) * inner, Math.sin(a2) * inner);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brushed metallic concentric groove
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = edge;
    ctx.beginPath();
    ctx.arc(0, 0, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawOrbitLance(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    const outerGrad = ctx.createLinearGradient(-22, 0, 31, 0);
    outerGrad.addColorStop(0, 'rgba(79, 70, 229, 0.4)');
    outerGrad.addColorStop(0.5, glow);
    outerGrad.addColorStop(1, '#e0e7ff');
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.lineTo(-4, -10.5);
    ctx.lineTo(-23, 0);
    ctx.lineTo(-4, 10.5);
    ctx.closePath();
    ctx.fill();

    const bodyGrad = ctx.createLinearGradient(-16, -6, 25, 6);
    bodyGrad.addColorStop(0, '#1e1b4b');
    bodyGrad.addColorStop(0.55, color);
    bodyGrad.addColorStop(1, edge);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(-4, -5.8);
    ctx.lineTo(-17, 0);
    ctx.lineTo(-4, 5.8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-2, -2.2);
    ctx.lineTo(-9, 0);
    ctx.lineTo(-2, 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  private drawVortexBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / 3);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(10, -13, 18, -2);
      ctx.quadraticCurveTo(8, -2, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = edge;
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawCrystalBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    const grad = ctx.createLinearGradient(-15, -10, 24, 10);
    grad.addColorStop(0, '#581c87');
    grad.addColorStop(0.5, color);
    grad.addColorStop(1, '#f5d0fe');
    ctx.fillStyle = grad;
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(2, -11);
    ctx.lineTo(-14, -4);
    ctx.lineTo(-18, 0);
    ctx.lineTo(-14, 4);
    ctx.lineTo(2, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = edge;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(0, -4.5);
    ctx.lineTo(-8, 0);
    ctx.lineTo(0, 4.5);
    ctx.closePath();
    ctx.fill();
  }

  private drawPlasmaBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.fillStyle = `${glow}48`;
    ctx.beginPath();
    ctx.ellipse(3, 0, 24, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createLinearGradient(-16, 0, 26, 0);
    grad.addColorStop(0, '#134e4a');
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, '#ffffff');
    ctx.fillStyle = grad;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(27, 0);
    ctx.lineTo(6, -6.5);
    ctx.lineTo(-18, -3);
    ctx.lineTo(-13, 0);
    ctx.lineTo(-18, 3);
    ctx.lineTo(6, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private drawVoidBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.fillStyle = `${glow}44`;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f0524';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.quadraticCurveTo(4, -14, -17, -4);
    ctx.lineTo(-9, 0);
    ctx.lineTo(-17, 4);
    ctx.quadraticCurveTo(4, 14, 24, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = edge;
    ctx.beginPath();
    ctx.arc(2, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawSolarBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.fillStyle = `${glow}4d`;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(27, 0);
    ctx.lineTo(8, -10);
    ctx.lineTo(0, -14);
    ctx.lineTo(-6, -5);
    ctx.lineTo(-18, 0);
    ctx.lineTo(-6, 5);
    ctx.lineTo(0, 14);
    ctx.lineTo(8, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private drawChaosBlade(ctx: CanvasRenderingContext2D, _color: string, edge: string, _glow: string): void {
    const hue = (this.worldTime * 190) % 360;
    const dyn = `hsl(${hue}, 92%, 66%)`;
    ctx.fillStyle = `hsla(${hue}, 95%, 58%, 0.36)`;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dyn;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(3, -11);
    ctx.lineTo(-17, -6);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-17, 6);
    ctx.lineTo(3, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private drawEclipseBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.fillStyle = `${glow}44`;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(2, 0, 13, Math.PI * 0.28, Math.PI * 1.72, false);
    ctx.arc(-4, 0, 10, Math.PI * 1.65, Math.PI * 0.35, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(25, 0);
    ctx.lineTo(10, -5);
    ctx.lineTo(10, 5);
    ctx.closePath();
    ctx.fill();
  }

  private drawGravityBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 15, this.worldTime * 4, this.worldTime * 4 + Math.PI * 1.4);
    ctx.stroke();
    ctx.fillStyle = '#020617';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(7, -8);
    ctx.lineTo(11, 0);
    ctx.lineTo(7, 8);
    ctx.closePath();
    ctx.fill();
  }

  private drawChronoBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.fillStyle = `${glow}33`;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(25, 0);
    ctx.lineTo(2, -10);
    ctx.lineTo(-14, 0);
    ctx.lineTo(2, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
  }

  private drawOmegaBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    const pulse = 1 + Math.sin(this.worldTime * 9) * 0.08;
    ctx.save();
    ctx.scale(pulse, pulse);
    ctx.fillStyle = `${glow}4a`;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(4, -12);
    ctx.lineTo(-18, -7);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-18, 7);
    ctx.lineTo(4, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(2, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawNovaStarBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.fillStyle = `${glow}42`;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (Math.PI * 2 * k) / 8 + this.worldTime * 3;
      const r = k % 2 === 0 ? 19 : 7.5;
      if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private drawBloodScytheBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.fillStyle = `${glow}3e`;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(26, -3);
    ctx.quadraticCurveTo(6, -16, -17, -6);
    ctx.quadraticCurveTo(-2, 0, 11, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private drawQuantumDiscBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(0, -8.5);
    ctx.lineTo(-14, 0);
    ctx.lineTo(0, 8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private drawInfinityBlade(ctx: CanvasRenderingContext2D, _color: string, edge: string, _glow: string): void {
    const hue = (this.worldTime * 240) % 360;
    const dyn = `hsl(${hue}, 95%, 68%)`;
    ctx.fillStyle = `hsla(${hue}, 95%, 60%, 0.42)`;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dyn;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(31, 0);
    ctx.lineTo(5, -13);
    ctx.lineTo(-20, -6);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-20, 6);
    ctx.lineTo(5, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(3, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawNovaCoreBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.fillStyle = `${glow}46`;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(6, -11);
    ctx.lineTo(-14, -7);
    ctx.lineTo(-9, 0);
    ctx.lineTo(-14, 7);
    ctx.lineTo(6, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(4, 0, 4.4, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawRiftEdgeBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.fillStyle = `${glow}44`;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e0b36';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(27, -2);
    ctx.quadraticCurveTo(3, -15, -18, -5);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-18, 7);
    ctx.quadraticCurveTo(6, 13, 27, -2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(-6, -1.5, 20, 3);
  }

  private drawPulseGlaiveBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 15, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(2, -9.5);
    ctx.lineTo(-18, 0);
    ctx.lineTo(2, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  private drawDragonFangBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.fillStyle = `${glow}46`;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(29, -4);
    ctx.quadraticCurveTo(10, -14, -18, -5);
    ctx.lineTo(-9, 1);
    ctx.lineTo(-14, 10);
    ctx.quadraticCurveTo(9, 10, 29, -4);
    ctx.fill();
    ctx.stroke();
  }

  private drawAstralLanceBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string): void {
    ctx.fillStyle = `${glow}48`;
    ctx.beginPath();
    ctx.ellipse(4, 0, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.lineTo(4, -8);
    ctx.lineTo(-20, 0);
    ctx.lineTo(4, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(7, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawHyperZenithBlade(ctx: CanvasRenderingContext2D, _color: string, edge: string, _glow: string): void {
    const hue = (this.worldTime * 310) % 360;
    const dyn = `hsl(${hue}, 96%, 68%)`;
    ctx.fillStyle = `hsla(${hue}, 96%, 60%, 0.45)`;
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dyn;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(33, 0);
    ctx.lineTo(6, -14);
    ctx.lineTo(-21, -7);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-21, 7);
    ctx.lineTo(6, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawV7SawOrRingBlade(ctx: CanvasRenderingContext2D, color: string, edge: string, glow: string, isRing: boolean): void {
    ctx.fillStyle = `${glow}44`;
    ctx.beginPath();
    ctx.arc(0, 0, isRing ? 22 : 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = isRing ? 3.2 : 2.1;
    if (isRing) {
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 7, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = color;
      ctx.beginPath();
      const teeth = 10;
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i * Math.PI) / teeth;
        const r = i % 2 === 0 ? 19 : 11;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawV7EverestBlade(ctx: CanvasRenderingContext2D, type: BladeType, color: string, edge: string, glow: string): void {
    const isZenith = type === 'zenith_omega';
    const isHammer = type === 'titan_hammer';
    const dynColor = isZenith ? `hsl(${(this.worldTime * 340) % 360}, 98%, 68%)` : color;
    ctx.fillStyle = isZenith ? `hsla(${(this.worldTime * 340) % 360}, 96%, 60%, 0.45)` : `${glow}42`;
    ctx.beginPath();
    ctx.arc(0, 0, isZenith ? 25 : 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dynColor;
    ctx.strokeStyle = edge;
    ctx.lineWidth = isZenith ? 2.4 : 2.0;
    ctx.beginPath();
    if (isHammer) {
      ctx.moveTo(22, -11);
      ctx.lineTo(22, 11);
      ctx.lineTo(4, 14);
      ctx.lineTo(4, 4);
      ctx.lineTo(-18, 4);
      ctx.lineTo(-18, -4);
      ctx.lineTo(4, -4);
      ctx.lineTo(4, -14);
    } else if (type === 'nebula_whip') {
      ctx.moveTo(28, 0);
      ctx.quadraticCurveTo(8, -15, -18, -6);
      ctx.lineTo(-10, 0);
      ctx.quadraticCurveTo(8, 12, 28, 0);
    } else {
      ctx.moveTo(isZenith ? 36 : 29, 0);
      ctx.lineTo(4, isZenith ? -15 : -11);
      ctx.lineTo(-19, -5);
      ctx.lineTo(-10, 0);
      ctx.lineTo(-19, 5);
      ctx.lineTo(4, isZenith ? 15 : 11);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(isZenith ? 6 : 4, 0, isZenith ? 5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawCore(ctx: CanvasRenderingContext2D): void {
    const skin = SKIN_DEFS[this.save.selectedSkin];
    const sq = 1 + this.coreSquash * 0.16;

    ctx.save();
    ctx.translate(this.playerX, this.playerY);
    ctx.scale(sq, 2 - sq);

    // Subtle pulsing Ring Synergy Aura when 1+ ring synergies are active
    const activeSyns = detectRingSynergies(this.save.rings);
    if (activeSyns.length > 0) {
      const auraColor = RING_SYNERGY_DEFS[activeSyns[0]].color;
      const auraR = CORE_RADIUS + 8 + Math.sin(this.worldTime * 4.5) * 2.5;
      ctx.save();
      ctx.strokeStyle = auraColor;
      ctx.globalAlpha = 0.28 + Math.sin(this.worldTime * 4.5) * 0.08;
      ctx.lineWidth = activeSyns.length >= 2 ? 2.8 : 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, auraR, this.worldTime * 0.6, this.worldTime * 0.6 + Math.PI * 2);
      ctx.stroke();
      if (activeSyns.length >= 2) {
        const secondColor = RING_SYNERGY_DEFS[activeSyns[1]].color;
        ctx.strokeStyle = secondColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, auraR + 5, -this.worldTime * 0.9, -this.worldTime * 0.9 + Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // V4.0 Orbiting Companion Drones around core
    if (this.save.equippedDrones.length > 0) {
      for (let di = 0; di < this.save.equippedDrones.length; di++) {
        const did = this.save.equippedDrones[di];
        const def = DRONE_DEFS[did];
        const oa = this.worldTime * 1.9 + di * Math.PI;
        const ox = Math.cos(oa) * (CORE_RADIUS + 34);
        const oy = Math.sin(oa) * (CORE_RADIUS + 34);
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(oa + Math.PI * 0.5);
        ctx.fillStyle = `${def.color}38`;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = def.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(6.5, 5);
        ctx.lineTo(0, 2.5);
        ctx.lineTo(-6.5, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Shield Vault dome when active
    if (this.shieldHp > 0 || this.skills.vault.activeLeft > 0) {
      const domeR = CORE_RADIUS + 18 + Math.sin(this.worldTime * 8) * 2.5;
      ctx.save();
      ctx.strokeStyle = '#34d399';
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, domeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Small hexagonal shield pips indicating shieldHp
      for (let s = 0; s < this.shieldHp; s++) {
        const a = -Math.PI * 0.5 + (s - (this.shieldHp - 1) * 0.5) * 0.36;
        ctx.fillStyle = '#6ee7b7';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * domeR, Math.sin(a) * domeR, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Subtle energized combo aura ring when streak >= 8
    if (this.phase === 'playing' && this.stats.currentStreak >= 8) {
      const comboColor = this.stats.currentStreak >= 24 ? '#c084fc' : this.stats.currentStreak >= 16 ? '#fbbf24' : '#38bdf8';
      const comboR = CORE_RADIUS + 13 + Math.sin(this.worldTime * 10) * 2;
      ctx.save();
      ctx.strokeStyle = comboColor;
      ctx.globalAlpha = 0.52 + Math.min(0.35, this.stats.currentStreak * 0.01);
      ctx.lineWidth = 2.2;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -this.worldTime * 48;
      ctx.beginPath();
      ctx.arc(0, 0, comboR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Shuttle Burst active golden energy ring
    if (this.shuttleActiveLeft > 0) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([14, 6]);
      ctx.lineDashOffset = this.worldTime * 80;
      ctx.beginPath();
      ctx.arc(0, 0, CORE_RADIUS + 23, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Dash invulnerability shimmer
    if (this.dashInvulnLeft > 0) {
      ctx.save();
      ctx.strokeStyle = '#e0f2fe';
      ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, CORE_RADIUS + 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Parasite warning ring
    if (this.enemies.some((e) => e.attachedToCore)) {
      ctx.save();
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, CORE_RADIUS + 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Delicate passive heart regen progress arc around outer core bezel
    if (this.phase === 'playing' && this.hp < this.maxHp) {
      const interval = this.getRegenInterval();
      const prog = Math.max(0, Math.min(1, this.regenAccum / interval));
      ctx.save();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, CORE_RADIUS + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, CORE_RADIUS + 8, -Math.PI * 0.5, -Math.PI * 0.5 + prog * Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Semicircular Shuttle Burst charge gauge below bezel
    if (this.phase === 'playing' && this.shuttleCharge > 0) {
      const pct = Math.min(1, this.shuttleCharge / 100);
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.2)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, CORE_RADIUS + 11, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.strokeStyle = pct >= 1 ? '#fef08a' : '#facc15';
      ctx.lineWidth = pct >= 1 ? 4 : 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, CORE_RADIUS + 11, Math.PI * 0.15, Math.PI * 0.15 + Math.PI * 0.7 * pct);
      ctx.stroke();
      ctx.restore();
    }

    // Outer calibrated metallic octagon bezel with bevel shading
    ctx.save();
    ctx.rotate(-this.coreAngle * 0.6);
    const bezelGrad = ctx.createLinearGradient(-CORE_RADIUS, -CORE_RADIUS, CORE_RADIUS, CORE_RADIUS);
    if (this.coreHitFlash > 0.2) {
      bezelGrad.addColorStop(0, '#9f1239');
      bezelGrad.addColorStop(1, '#4c0519');
    } else {
      bezelGrad.addColorStop(0, '#1e3a6e');
      bezelGrad.addColorStop(0.5, '#0b1e3e');
      bezelGrad.addColorStop(1, '#061124');
    }
    ctx.strokeStyle = this.coreHitFlash > 0.2 ? '#fb7185' : skin.primary;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    const sides = 8;
    for (let i = 0; i < sides; i++) {
      const a = (Math.PI * 2 * i) / sides;
      const r = CORE_RADIUS;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = bezelGrad;
    ctx.fill();
    ctx.stroke();

    // Inner precision metallic seam + rotating polar calibration ticks
    ctx.strokeStyle = `${skin.secondary}33`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, CORE_RADIUS - 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `${skin.secondary}55`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      ctx.moveTo(Math.cos(a) * (CORE_RADIUS - 7), Math.sin(a) * (CORE_RADIUS - 7));
      ctx.lineTo(Math.cos(a) * (CORE_RADIUS - 2), Math.sin(a) * (CORE_RADIUS - 2));
    }
    ctx.stroke();
    ctx.restore();

    // Inner spinning multi-faceted crystal star
    ctx.save();
    ctx.rotate(this.coreAngle);
    const coreGrad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 27);
    coreGrad.addColorStop(0, this.coreHitFlash > 0.2 ? '#fff1f2' : '#ffffff');
    coreGrad.addColorStop(0.32, this.coreHitFlash > 0.2 ? '#fda4af' : skin.secondary);
    coreGrad.addColorStop(0.7, this.coreHitFlash > 0.2 ? '#f43f5e' : skin.primary);
    coreGrad.addColorStop(1, '#07223e');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      const rOuter = 25;
      const rInner = 11.8;
      if (i === 0) ctx.moveTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter);
      else ctx.lineTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter);
      ctx.lineTo(Math.cos(a + Math.PI / 6) * rInner, Math.sin(a + Math.PI / 6) * rInner);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = skin.secondary;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Specular facet lines for crystalline depth
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 23, Math.sin(a) * 23);
    }
    ctx.stroke();
    ctx.restore();

    // Crisp core center gleam
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-1, -1, 5.2, 0, Math.PI * 2);
    ctx.fill();

    // Core level readout tucked gently below core
    ctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.font = 'bold 10.5px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`NV ${this.save.coreLevel}`, 0, CORE_RADIUS + 11);

    ctx.restore();
  }

  private drawEnemies(ctx: CanvasRenderingContext2D): void {
    for (const en of this.enemies) {
      // Draw boss attack telegraph first
      if (en.type === 'boss' && en.bossTelegraphTimer > 0) {
        ctx.save();
        if (en.bossTelegraphType === 'slam') {
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
          ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.arc(en.x, en.y, 128, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (en.bossTelegraphType === 'dash') {
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.9)';
          ctx.lineWidth = 4;
          ctx.setLineDash([10, 6]);
          ctx.beginPath();
          ctx.moveTo(en.x, en.y);
          ctx.lineTo(en.x + Math.cos(en.bossDashAngle) * 190, en.y + Math.sin(en.bossDashAngle) * 190);
          ctx.stroke();
        } else if (en.bossTelegraphType === 'barrage' || en.bossTelegraphType === 'spiral') {
          ctx.strokeStyle = en.bossTelegraphType === 'spiral' ? 'rgba(192, 132, 252, 0.9)' : 'rgba(251, 191, 36, 0.85)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(en.x, en.y, en.radius + 14, 0, Math.PI * 2);
          ctx.stroke();
        } else if (en.bossTelegraphType === 'meteor') {
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.9)';
          ctx.lineWidth = 2.6;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.arc(en.x, en.y, en.radius + 18, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Sniper laser sight telegraph
      if (en.type === 'sniper' && en.telegraphTimer > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.78)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(en.x, en.y);
        ctx.lineTo(en.x + Math.cos(en.aimAngle) * 520, en.y + Math.sin(en.aimAngle) * 520);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = en.type === 'ghost' ? en.ghostAlpha : 1;
      ctx.translate(en.x, en.y);

      // Subtle grounded contact shadow disc for tactile figure-ground depth
      ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 6, en.radius * 0.96, en.radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      const sq = 1 + en.squash * 0.18;
      ctx.scale(sq, 2 - sq);

      const baseColor = this.getEnemyColor(en.type);
      const hullGrad = ctx.createRadialGradient(-en.radius * 0.3, -en.radius * 0.3, 2, 0, 0, en.radius * 1.15);
      if (en.hitFlash > 0.25) {
        hullGrad.addColorStop(0, '#ffffff');
        hullGrad.addColorStop(1, '#e2e8f0');
      } else if (en.freezeTimer > 0) {
        hullGrad.addColorStop(0, '#cffafe');
        hullGrad.addColorStop(1, '#0891b2');
      } else {
        hullGrad.addColorStop(0, '#22427a');
        hullGrad.addColorStop(0.65, '#0e2245');
        hullGrad.addColorStop(1, '#061024');
      }
      const stroke = en.hitFlash > 0.25 ? '#f8fafc' : en.slowTimer > 0 ? '#67e8f9' : baseColor;

      ctx.save();
      ctx.rotate(en.angle);
      ctx.fillStyle = hullGrad;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = en.type === 'armored' || en.type === 'boss' ? 3.4 : 2.4;

      if (en.type === 'basic') {
        ctx.beginPath();
        ctx.roundRect(-en.radius, -en.radius, en.radius * 2, en.radius * 2, 6);
        ctx.fill();
        ctx.stroke();
        // Top-left bevel highlight
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-en.radius + 5, -en.radius + 3);
        ctx.lineTo(en.radius - 5, -en.radius + 3);
        ctx.stroke();
      } else if (en.type === 'armored') {
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI * 2 * k) / 8;
          if (k === 0) ctx.moveTo(Math.cos(a) * en.radius, Math.sin(a) * en.radius);
          else ctx.lineTo(Math.cos(a) * en.radius, Math.sin(a) * en.radius);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Inner armor ring + corner steel rivets
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, en.radius - 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(226, 232, 240, 0.68)';
        for (let k = 0; k < 4; k++) {
          const a = (Math.PI * 0.5) * k + Math.PI * 0.25;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * (en.radius - 3.5), Math.sin(a) * (en.radius - 3.5), 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (en.type === 'sprinter') {
        const aToCore = Math.atan2(this.playerY - en.y, this.playerX - en.x) - en.angle;
        ctx.rotate(aToCore);
        ctx.beginPath();
        ctx.moveTo(en.radius + 5, 0);
        ctx.lineTo(-en.radius, -en.radius * 0.8);
        ctx.lineTo(-en.radius * 0.45, 0);
        ctx.lineTo(-en.radius, en.radius * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (en.type === 'explosive') {
        const pulse = 1 + Math.sin(this.worldTime * 11 + en.wobbleSeed) * 0.08;
        ctx.scale(pulse, pulse);
        // Warning outer hazard glow
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.34)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, en.radius + 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, en.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Fuse indicator dots
        ctx.fillStyle = '#fdba74';
        ctx.beginPath();
        ctx.arc(0, -en.radius + 4, 2.8, 0, Math.PI * 2);
        ctx.arc(0, en.radius - 4, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (en.type === 'splitter') {
        ctx.beginPath();
        ctx.arc(-en.radius * 0.25, 0, en.radius * 0.78, 0, Math.PI * 2);
        ctx.arc(en.radius * 0.25, 0, en.radius * 0.78, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (en.type === 'ghost') {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI * 2 * k) / 6;
          if (k === 0) ctx.moveTo(Math.cos(a) * en.radius, Math.sin(a) * en.radius);
          else ctx.lineTo(Math.cos(a) * en.radius, Math.sin(a) * en.radius);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (en.type === 'shielder') {
        ctx.beginPath();
        ctx.arc(0, 0, en.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (en.shieldHp > 0) {
          const aToCore = Math.atan2(this.playerY - en.y, this.playerX - en.x) - en.angle;
          ctx.strokeStyle = '#67e8f9';
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.arc(0, 0, en.radius + 5, aToCore - 1.15, aToCore + 1.15);
          ctx.stroke();
        }
      } else if (en.type === 'sniper') {
        const aToCore = Math.atan2(this.playerY - en.y, this.playerX - en.x) - en.angle;
        ctx.rotate(aToCore);
        ctx.beginPath();
        ctx.moveTo(en.radius + 7, 0);
        ctx.lineTo(-en.radius + 2, -en.radius * 0.72);
        ctx.lineTo(-en.radius + 2, en.radius * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (en.type === 'healer') {
        ctx.beginPath();
        ctx.arc(0, 0, en.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(-3, -en.radius * 0.55, 6, en.radius * 1.1);
        ctx.fillRect(-en.radius * 0.55, -3, en.radius * 1.1, 6);
      } else if (en.type === 'parasite') {
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = (Math.PI * 2 * k) / 10;
          const r = k % 2 === 0 ? en.radius + 3 : en.radius * 0.58;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (en.type === 'teleporter') {
        ctx.beginPath();
        ctx.moveTo(0, -en.radius);
        ctx.lineTo(en.radius * 0.88, 0);
        ctx.lineTo(0, en.radius);
        ctx.lineTo(-en.radius * 0.88, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ddd6fe';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (en.type === 'necro') {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI * 2 * k) / 6 + Math.PI / 6;
          if (k === 0) ctx.moveTo(Math.cos(a) * en.radius, Math.sin(a) * en.radius);
          else ctx.lineTo(Math.cos(a) * en.radius, Math.sin(a) * en.radius);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, en.radius * 0.48, 0, Math.PI * 2);
        ctx.stroke();
      } else if (en.type === 'magnetar') {
        ctx.beginPath();
        ctx.arc(0, 0, en.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#99f6e4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, en.radius + 5 + Math.sin(this.worldTime * 6) * 2, 0, Math.PI * 2);
        ctx.stroke();
      } else if (en.type === 'mimic') {
        ctx.fillStyle = en.hitFlash > 0.25 ? '#ffffff' : '#92400e';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.roundRect(-en.radius, -en.radius * 0.78, en.radius * 2, en.radius * 1.56, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-en.radius, -2, en.radius * 2, 4);
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (en.type === 'twin') {
        ctx.fillStyle = '#083344';
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -en.radius);
        ctx.lineTo(en.radius, 0);
        ctx.lineTo(0, en.radius);
        ctx.lineTo(-en.radius, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (en.type === 'colossus') {
        ctx.fillStyle = '#431407';
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI * 2 * k) / 6;
          if (k === 0) ctx.moveTo(Math.cos(a) * en.radius, Math.sin(a) * en.radius);
          else ctx.lineTo(Math.cos(a) * en.radius, Math.sin(a) * en.radius);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (en.shieldHp > 0) {
          ctx.strokeStyle = '#fdba74';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, en.radius + 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (en.type === 'bomber') {
        ctx.fillStyle = '#4c0519';
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, en.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (en.type === 'juggernaut') {
        ctx.fillStyle = '#450a0a';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI * 2 * k) / 8;
          if (k === 0) ctx.moveTo(Math.cos(a) * en.radius, Math.sin(a) * en.radius);
          else ctx.lineTo(Math.cos(a) * en.radius, Math.sin(a) * en.radius);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (en.shieldHp > 0) {
          ctx.strokeStyle = '#fca5a5';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(0, 0, en.radius + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (en.type === 'phantom_ace') {
        ctx.fillStyle = '#082f49';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(en.radius + 4, 0);
        ctx.lineTo(-en.radius, -en.radius * 0.78);
        ctx.lineTo(-en.radius * 0.4, 0);
        ctx.lineTo(-en.radius, en.radius * 0.78);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (en.type === 'void_leech') {
        ctx.fillStyle = '#2e1065';
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, en.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f0abfc';
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (en.type === 'prism_knight') {
        ctx.fillStyle = '#083344';
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(0, -en.radius);
        ctx.lineTo(en.radius, 0);
        ctx.lineTo(0, en.radius);
        ctx.lineTo(-en.radius, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (en.shieldHp > 0) {
          ctx.strokeStyle = '#a5f3fc';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, en.radius + 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (en.type === 'boss') {
        // Multi-segmented boss silhouette with glowing eyes & inner ring
        ctx.beginPath();
        const segs = 10;
        for (let k = 0; k < segs; k++) {
          const a = (Math.PI * 2 * k) / segs;
          const r = k % 2 === 0 ? en.radius + 4 : en.radius - 6;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fillStyle = en.hitFlash > 0.25 ? '#ffffff' : en.bossPhase === 2 ? '#4c0519' : '#1e1b4b';
        ctx.fill();
        ctx.strokeStyle = en.bossPhase === 2 ? '#fbbf24' : '#fb7185';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, en.radius * 0.62, 0, Math.PI * 2);
        ctx.stroke();

        // Twin boss core optics
        const eyeColor = en.bossPhase === 2 ? '#fef08a' : '#fda4af';
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.arc(-11, -12, 3.2, 0, Math.PI * 2);
        ctx.arc(11, -12, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // V3 Elite golden crown halo
      if (en.isElite) {
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, en.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Burn indicator rim
      if (en.burnTimer > 0) {
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, en.radius + 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crisp visible HP number directly on every enemy
      const hpText =
        en.hp >= 1_000_000_000
          ? `${(en.hp / 1_000_000_000).toFixed(1)}B`
          : en.hp >= 1_000_000
          ? `${(en.hp / 1_000_000).toFixed(1)}M`
          : en.hp >= 10_000
          ? `${Math.round(en.hp / 1000)}k`
          : en.hp >= 1000
          ? `${(en.hp / 1000).toFixed(1)}k`
          : String(Math.ceil(en.hp));
      ctx.font = en.type === 'boss' ? 'bold 16px ui-sans-serif, system-ui, sans-serif' : 'bold 11.5px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.9)';
      ctx.strokeText(hpText, 0, 0.5);
      ctx.fillStyle = en.hitFlash > 0.25 ? '#0f172a' : '#f8fafc';
      ctx.fillText(hpText, 0, 0.5);

      // Tiny HP bar for non-boss damaged enemies
      if (en.type !== 'boss' && en.hp < en.maxHp) {
        const bw = en.radius * 1.5;
        const pct = Math.max(0, en.hp / en.maxHp);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(-bw / 2, -en.radius - 8, bw, 3.5);
        ctx.fillStyle = baseColor;
        ctx.fillRect(-bw / 2, -en.radius - 8, bw * pct, 3.5);
      }

      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.pools.projectiles) {
      if (!p.active) continue;
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawPhantoms(ctx: CanvasRenderingContext2D): void {
    for (const ph of this.pools.phantoms) {
      if (!ph.active) continue;
      ctx.save();
      ctx.translate(ph.x, ph.y);
      ctx.rotate(ph.angle);
      ctx.fillStyle = ph.color;
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(-4, -7);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-4, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff1f2';
      ctx.beginPath();
      ctx.arc(2, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCoins(ctx: CanvasRenderingContext2D): void {
    for (const c of this.pools.coins) {
      if (!c.active) continue;
      const bob = Math.sin(c.bobPhase) * 1.8;

      // Crisp speed-line streak when magnetized toward core
      if (c.magnetized) {
        const spd = Math.hypot(c.vx, c.vy);
        if (spd > 65) {
          const tailX = c.x - (c.vx / spd) * Math.min(20, spd * 0.045);
          const tailY = c.y + bob - (c.vy / spd) * Math.min(20, spd * 0.045);
          ctx.save();
          ctx.strokeStyle = c.isCrystal ? 'rgba(196, 181, 253, 0.55)' : 'rgba(253, 224, 71, 0.52)';
          ctx.lineWidth = c.isCrystal ? 3.2 : 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(c.x, c.y + bob);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.save();
      ctx.translate(c.x, c.y + bob);
      if (c.isCrystal) {
        const pulse = 1 + Math.sin(this.worldTime * 8 + c.bobPhase) * 0.08;
        ctx.scale(pulse, pulse);
        ctx.fillStyle = '#a78bfa';
        ctx.strokeStyle = '#f3e8ff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(6.5, 0);
        ctx.lineTo(0, 8);
        ctx.lineTo(-6.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(-1.6, -1.6, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D): void {
    for (const w of this.pools.waves) {
      if (!w.active) continue;
      const alpha = Math.max(0, w.life / w.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = w.color;
      ctx.lineWidth = w.lineWidth * (0.45 + alpha * 0.55);
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawLightningArcs(ctx: CanvasRenderingContext2D): void {
    for (const a of this.pools.arcs) {
      if (!a.active) continue;
      const alpha = Math.max(0, a.life / a.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      const midX = (a.x1 + a.x2) * 0.5 + (Math.random() - 0.5) * 18;
      const midY = (a.y1 + a.y2) * 0.5 + (Math.random() - 0.5) * 18;
      ctx.lineTo(midX, midY);
      ctx.lineTo(a.x2, a.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.pools.particles) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      if (p.shape === 'spark') {
        ctx.fillRect(-p.size * 1.4, -p.size * 0.45, p.size * 2.8, p.size * 0.9);
      } else if (p.shape === 'shard') {
        ctx.beginPath();
        ctx.moveTo(p.size * 1.3, 0);
        ctx.lineTo(-p.size, -p.size * 0.8);
        ctx.lineTo(-p.size, p.size * 0.8);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawTacticalFog(ctx: CanvasRenderingContext2D): void {
    if (this.phase !== 'playing') return;
    if (this.modifier !== 'tactical_fog' && this.modifier !== 'total_eclipse') return;
    ctx.save();
    const isEclipse = this.modifier === 'total_eclipse';
    const fog = ctx.createRadialGradient(
      this.playerX,
      this.playerY,
      isEclipse ? 96 : 125,
      this.playerX,
      this.playerY,
      isEclipse ? 225 : 275
    );
    fog.addColorStop(0, 'rgba(3, 6, 16, 0)');
    fog.addColorStop(0.58, isEclipse ? 'rgba(3, 6, 16, 0.58)' : 'rgba(5, 11, 24, 0.42)');
    fog.addColorStop(1, isEclipse ? 'rgba(2, 4, 12, 0.92)' : 'rgba(5, 11, 24, 0.84)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    ctx.restore();
  }

  private drawDamageVignette(ctx: CanvasRenderingContext2D): void {
    if (this.coreHitFlash <= 0.02) return;
    ctx.save();
    const alpha = Math.min(0.45, this.coreHitFlash * 0.42);
    const vig = ctx.createRadialGradient(CORE_X, CORE_Y, 130, CORE_X, CORE_Y, 520);
    vig.addColorStop(0, 'rgba(244, 63, 94, 0)');
    vig.addColorStop(1, `rgba(225, 29, 72, ${alpha})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    ctx.restore();
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D): void {
    for (const t of this.pools.texts) {
      if (!t.active) continue;
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${t.size}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  // ---------- HUD Snapshot ----------

  private emitHud(): void {
    const boss = this.enemies.find((e) => e.type === 'boss');
    const isInfinite = this.mode === 'infinite' || this.mode === 'rush';
    const isBossStage =
      this.mode === 'bossrush' ||
      this.mode === 'daily' ||
      (!isInfinite &&
        (this.mode === 'horde'
          ? this.stage % 5 === 0
          : this.stage % 3 === 0 || this.stage === MAX_CAMPAIGN_STAGES));
    const progress =
      this.mode === 'rush'
        ? Math.max(0, Math.min(1, 1 - this.rushTimeLeft / 90))
        : isInfinite
        ? boss
          ? 1 - Math.max(0, boss.hp / boss.maxHp)
          : 0
        : isBossStage
        ? boss
          ? 1 - Math.max(0, boss.hp / boss.maxHp)
          : this.killsInStage / Math.max(1, this.killsTarget)
        : Math.min(1, this.killsInStage / Math.max(1, this.killsTarget));

    const unclaimedAchievements = this.save.unlockedAchievements.filter(
      (id) => !this.save.claimedAchievements.includes(id)
    ).length;
    const unclaimedMissions = this.save.daily.missions.filter(
      (m) => !m.claimed && m.progress >= m.target
    ).length;
    const unclaimedStreak = this.save.daily.lastClaimDate !== getTodayKey() ? 1 : 0;
    const pilot = getPilotInfo(this.save);
    const wheelFreeReady = this.save.daily.freeWheelDate !== getTodayKey();

    this.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      world: this.save.selectedWorld,
      difficulty: this.save.difficulty,
      stage: this.stage,
      maxCampaignStages: MAX_CAMPAIGN_STAGES,
      progress,
      killsInStage: this.killsInStage,
      killsTarget: this.killsTarget,
      hp: this.hp,
      maxHp: this.maxHp,
      shieldHp: this.shieldHp,
      shuttleCharge: this.shuttleCharge,
      shuttleActiveLeft: this.shuttleActiveLeft,
      chaosGauge: this.chaosGauge,
      activeChaosEvent: this.activeChaosEvent,
      chaosEventLeft: this.chaosEventLeft,
      dashCooldownLeft: this.dashCooldownLeft,
      dashCooldownTotal: DASH_COOLDOWN_SEC,
      chronoLeft: this.chronoLeft,
      powerUps: {
        fury: this.furyLeft,
        haste: this.hasteLeft,
        midas: this.midasLeft,
        crit_core: this.critCoreLeft,
        aegis: this.aegisLeft,
        chrono: this.chronoLeft,
        clone: this.cloneLeft,
        vamp: this.vampLeft,
      },
      stageDifficultyPct: this.getStageDifficultyPct(),
      parasiteAttached: this.enemies.some((e) => e.attachedToCore),
      multiplier: this.multiplier,
      streak: this.stats.currentStreak,
      coins: this.save.coins,
      runCoins: this.runCoins,
      crystals: this.save.crystals,
      chaosEssence: this.save.chaosEssence || 0,
      ascensions: this.save.ascensions || 0,
      enhances: { ...this.save.enhances },
      canAscend: canAscend(this.save),
      ascendEssenceReward: getAscensionEssenceReward(this.save),
      maxEquippedRelics: MAX_EQUIPPED_RELICS,
      speed: this.save.settings.speed,
      muted: this.save.settings.muted,
      vibration: this.save.settings.vibration,
      trails: this.save.settings.trails,
      graphics: this.save.settings.graphics,
      lang: this.save.settings.lang,
      autoSkills: !!this.save.settings.autoSkills,
      tutorialSeen: !!this.save.settings.tutorialSeen,
      ringSpread: this.save.settings.ringSpread ?? 0.35,
      showHitboxes: !!this.save.settings.showHitboxes,
      rank: getComboRank(this.stats.currentStreak),
      storyChapterId: this.storyChapterId,
      rushTimeLeft: this.rushTimeLeft,
      pendingCards: [...this.pendingCards],
      activeCards: { ...this.activeCards },
      wheelFreeReady,
      pilotLevel: pilot.level,
      pilotTitle: pilot.title,
      pilotBonusPct: pilot.bonusPct,
      modifier: this.modifier,
      activeRingSynergies: detectRingSynergies(this.save.rings),
      boss: boss
        ? {
            name: BOSS_NAMES[boss.bossKind % BOSS_NAMES.length],
            hp: Math.max(0, Math.ceil(boss.hp)),
            maxHp: Math.ceil(boss.maxHp),
            stage: this.stage,
            phase: boss.bossPhase,
            kind: boss.bossKind,
          }
        : null,
      skills: {
        pulse: { ...this.skills.pulse },
        overdrive: { ...this.skills.overdrive },
        storm: { ...this.skills.storm },
        vault: { ...this.skills.vault },
        blackhole: { ...this.skills.blackhole },
        laser: { ...this.skills.laser },
        chrono: { ...this.skills.chrono },
        meteor: { ...this.skills.meteor },
        prismbeam: { ...this.skills.prismbeam },
        overlord: { ...this.skills.overlord },
      },
      fnfUnlocked: !!this.save.fnfUnlocked,
      fnfBestScore: this.save.fnfBestScore || 0,
      synergyWindowLeft: this.synergyWindowLeft,
      lastSkillId: this.lastSkillId,
      banner: this.banner,
      stats: { ...this.stats },
      runUpgrades: { ...this.runUpgrades },
      coreLevel: this.save.coreLevel,
      unlockedBlades: [...this.save.unlockedBlades],
      bladeLevels: { ...this.save.bladeLevels },
      rings: this.save.rings.map((r) => ({ ...r })),
      rotationMode: this.save.rotationMode,
      selectedSkin: this.save.selectedSkin,
      unlockedSkins: [...this.save.unlockedSkins],
      unlockedRelics: [...this.save.unlockedRelics],
      equippedRelics: [...this.save.equippedRelics],
      unlockedDrones: [...this.save.unlockedDrones],
      equippedDrones: [...this.save.equippedDrones],
      droneLevels: { ...this.save.droneLevels },
      unlockedAchievements: [...this.save.unlockedAchievements],
      claimedAchievements: [...this.save.claimedAchievements],
      enemyKillsByType: { ...this.save.enemyKillsByType },
      tree: { ...this.save.tree },
      presets: this.save.presets.map((p) => ({
        ...p,
        rings: p.rings.map((r) => ({ ...r })),
      })) as SaveData['presets'],
      bestStage: { ...this.save.bestStage },
      lastStage: { ...this.save.lastStage },
      bestScore: { ...this.save.bestScore },
      lifetime: {
        bestStreak: this.save.bestStreak,
        totalRuns: this.save.totalRuns,
        totalKills: this.save.totalKills,
        totalBosses: this.save.totalBosses,
        totalElites: this.save.totalElites || 0,
        totalChaosEvents: this.save.totalChaosEvents || 0,
        totalMimics: this.save.totalMimics || 0,
        totalDamage: this.save.totalDamage,
        totalTimeSec: this.save.totalTimeSec,
        totalSynergies: this.save.totalSynergies,
        totalShuttleBursts: this.save.totalShuttleBursts,
        totalAlchemyUses: this.save.totalAlchemyUses || 0,
        totalWheelSpins: this.save.totalWheelSpins || 0,
        totalCardsPicked: this.save.totalCardsPicked || 0,
      },
      story: {
        unlockedChapter: this.save.story.unlockedChapter,
        stars: { ...this.save.story.stars },
        claimedMilestones: [...this.save.story.claimedMilestones],
        lastChapter: this.save.story.lastChapter,
      },
      daily: {
        ...this.save.daily,
        missions: this.save.daily.missions.map((m) => ({ ...m })),
      },
      continueCost: this.getContinueCost(),
      totalUpgrades: this.getTotalUpgrades(),
      bonusHeartsFromUpgrades: Math.floor(this.getTotalUpgrades() / UPGRADES_PER_HEART),
      upgradesPerHeart: UPGRADES_PER_HEART,
      regenInterval: this.getRegenInterval(),
      regenTimer: this.regenAccum,
      phoenixAvailable: this.hasRelic('phoenix_seal') && !this.phoenixUsed,
      unclaimedCount: unclaimedAchievements + unclaimedMissions + unclaimedStreak + (wheelFreeReady ? 1 : 0),
    });
  }
}
