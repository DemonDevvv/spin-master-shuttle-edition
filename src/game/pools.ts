import {
  ArenaHazard,
  CoinDrop,
  EnemyProjectile,
  FloatingNumber,
  HazardType,
  LightningArc,
  MeteorStrike,
  Particle,
  PhantomBlade,
  PickupEntity,
  PickupType,
  ShockwaveRing,
} from './types';

export class ObjectPools {
  particles: Particle[] = [];
  coins: CoinDrop[] = [];
  texts: FloatingNumber[] = [];
  arcs: LightningArc[] = [];
  waves: ShockwaveRing[] = [];
  projectiles: EnemyProjectile[] = [];
  phantoms: PhantomBlade[] = [];
  pickups: PickupEntity[] = [];
  hazards: ArenaHazard[] = [];
  meteors: MeteorStrike[] = [];

  constructor() {
    for (let i = 0; i < 280; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        color: '#38bdf8',
        life: 0,
        maxLife: 0.4,
        drag: 0.94,
        shape: 'dot',
        angle: 0,
        spin: 0,
      });
    }
    for (let i = 0; i < 120; i++) {
      this.coins.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        value: 1,
        isCrystal: false,
        life: 0,
        magnetized: false,
        bobPhase: 0,
      });
    }
    for (let i = 0; i < 100; i++) {
      this.texts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -40,
        text: '',
        color: '#ffffff',
        size: 13,
        life: 0,
        maxLife: 0.65,
        isCrit: false,
      });
    }
    for (let i = 0; i < 40; i++) {
      this.arcs.push({
        active: false,
        x1: 0,
        y1: 0,
        x2: 0,
        y2: 0,
        color: '#facc15',
        life: 0,
        maxLife: 0.14,
      });
    }
    for (let i = 0; i < 28; i++) {
      this.waves.push({
        active: false,
        x: 0,
        y: 0,
        radius: 0,
        maxRadius: 100,
        color: '#38bdf8',
        lineWidth: 4,
        life: 0,
        maxLife: 0.4,
        damage: 0,
        kind: 'visual',
        hitIds: [],
      });
    }
    for (let i = 0; i < 80; i++) {
      this.projectiles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 6,
        damage: 1,
        color: '#fb7185',
        life: 0,
        maxLife: 4,
      });
    }
    for (let i = 0; i < 72; i++) {
      this.phantoms.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        angle: 0,
        spin: 12,
        damage: 20,
        color: '#fb7185',
        life: 0,
        pierce: 3,
        hitIds: [],
      });
    }
    for (let i = 0; i < 16; i++) {
      this.pickups.push({
        active: false,
        type: 'nutrient',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        bobPhase: 0,
      });
    }
    for (let i = 0; i < 6; i++) {
      this.hazards.push({
        active: false,
        type: 'ice_portal',
        x: 0,
        y: 0,
        radius: 42,
        life: 0,
        maxLife: 10,
        tickAccum: 0,
      });
    }
    for (let i = 0; i < 16; i++) {
      this.meteors.push({
        active: false,
        x: 0,
        y: 0,
        radius: 48,
        timer: 0,
        duration: 1.1,
        damage: 1,
      });
    }
  }

  clearAll(): void {
    for (const p of this.particles) p.active = false;
    for (const c of this.coins) c.active = false;
    for (const t of this.texts) t.active = false;
    for (const a of this.arcs) a.active = false;
    for (const w of this.waves) {
      w.active = false;
      w.hitIds.length = 0;
    }
    for (const pr of this.projectiles) pr.active = false;
    for (const ph of this.phantoms) {
      ph.active = false;
      ph.hitIds.length = 0;
    }
    for (const pk of this.pickups) pk.active = false;
    for (const h of this.hazards) h.active = false;
    for (const m of this.meteors) m.active = false;
  }

  spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    maxLife: number,
    shape: Particle['shape'] = 'dot',
    drag = 0.92
  ): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.size = size;
        p.color = color;
        p.life = maxLife;
        p.maxLife = maxLife;
        p.drag = drag;
        p.shape = shape;
        p.angle = Math.random() * Math.PI * 2;
        p.spin = (Math.random() - 0.5) * 14;
        return;
      }
    }
  }

  spawnBurst(x: number, y: number, color: string, count: number, speed = 130, shape: Particle['shape'] = 'spark'): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.85);
      this.spawnParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, 2.2 + Math.random() * 2.8, color, 0.24 + Math.random() * 0.26, shape);
    }
  }

  spawnCoin(x: number, y: number, value: number, isCrystal = false, magnetized = false): void {
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (!c.active) {
        const a = Math.random() * Math.PI * 2;
        const s = 45 + Math.random() * 75;
        c.active = true;
        c.x = x;
        c.y = y;
        c.vx = Math.cos(a) * s;
        c.vy = Math.sin(a) * s;
        c.value = value;
        c.isCrystal = isCrystal;
        c.life = 9.5;
        c.magnetized = magnetized;
        c.bobPhase = Math.random() * Math.PI * 2;
        return;
      }
    }
  }

  spawnPickup(x: number, y: number, type: PickupType): void {
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      if (!p.active) {
        const a = Math.random() * Math.PI * 2;
        p.active = true;
        p.type = type;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(a) * 32;
        p.vy = Math.sin(a) * 32;
        p.life = 13;
        p.bobPhase = Math.random() * Math.PI * 2;
        return;
      }
    }
  }

  spawnHazard(x: number, y: number, type: HazardType, radius = 44, duration = 11): void {
    for (let i = 0; i < this.hazards.length; i++) {
      const h = this.hazards[i];
      if (!h.active) {
        h.active = true;
        h.type = type;
        h.x = x;
        h.y = y;
        h.radius = radius;
        h.life = duration;
        h.maxLife = duration;
        h.tickAccum = 0;
        return;
      }
    }
  }

  spawnMeteor(x: number, y: number, radius = 50, duration = 1.05, damage = 1): void {
    for (let i = 0; i < this.meteors.length; i++) {
      const m = this.meteors[i];
      if (!m.active) {
        m.active = true;
        m.x = x;
        m.y = y;
        m.radius = radius;
        m.timer = duration;
        m.duration = duration;
        m.damage = damage;
        return;
      }
    }
  }

  spawnText(x: number, y: number, text: string, color: string, isCrit = false, size?: number): void {
    for (let i = 0; i < this.texts.length; i++) {
      const t = this.texts[i];
      if (!t.active) {
        t.active = true;
        t.x = x + (Math.random() - 0.5) * 14;
        t.y = y + (Math.random() - 0.5) * 8;
        t.vy = isCrit ? -68 : -48;
        t.text = text;
        t.color = color;
        t.isCrit = isCrit;
        t.size = size ?? (isCrit ? 16 : 12.5);
        t.life = isCrit ? 0.72 : 0.56;
        t.maxLife = t.life;
        return;
      }
    }
  }

  spawnArc(x1: number, y1: number, x2: number, y2: number, color = '#facc15', maxLife = 0.16): void {
    for (let i = 0; i < this.arcs.length; i++) {
      const a = this.arcs[i];
      if (!a.active) {
        a.active = true;
        a.x1 = x1;
        a.y1 = y1;
        a.x2 = x2;
        a.y2 = y2;
        a.color = color;
        a.life = maxLife;
        a.maxLife = maxLife;
        return;
      }
    }
  }

  spawnWave(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    maxLife: number,
    lineWidth = 4,
    kind: ShockwaveRing['kind'] = 'visual',
    damage = 0
  ): void {
    for (let i = 0; i < this.waves.length; i++) {
      const w = this.waves[i];
      if (!w.active) {
        w.active = true;
        w.x = x;
        w.y = y;
        w.radius = 16;
        w.maxRadius = maxRadius;
        w.color = color;
        w.lineWidth = lineWidth;
        w.life = maxLife;
        w.maxLife = maxLife;
        w.kind = kind;
        w.damage = damage;
        w.hitIds.length = 0;
        return;
      }
    }
  }

  spawnProjectile(x: number, y: number, vx: number, vy: number, radius: number, damage: number, color: string): void {
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.radius = radius;
        p.damage = damage;
        p.color = color;
        p.life = 4.5;
        p.maxLife = 4.5;
        return;
      }
    }
  }

  spawnPhantom(x: number, y: number, vx: number, vy: number, damage: number, color: string, pierce = 4): void {
    for (let i = 0; i < this.phantoms.length; i++) {
      const ph = this.phantoms[i];
      if (!ph.active) {
        ph.active = true;
        ph.x = x;
        ph.y = y;
        ph.vx = vx;
        ph.vy = vy;
        ph.angle = Math.atan2(vy, vx);
        ph.spin = 16;
        ph.damage = damage;
        ph.color = color;
        ph.life = 2.0;
        ph.pierce = pierce;
        ph.hitIds.length = 0;
        return;
      }
    }
  }
}
