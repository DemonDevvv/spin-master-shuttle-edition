import { BladeType, SkillId, SynergyId } from './types';

const COIN_PENTATONIC = [880, 987.77, 1174.66, 1318.51, 1567.98, 1760];

class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private lastHitTime = 0;
  private lastCoinTime = 0;
  private lastZapTime = 0;
  private coinStep = 0;
  private lastCoinReset = 0;

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.015);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      // Master compressor prevents harsh clipping during intense blade chains
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(5, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Reusable 0.6s filtered noise buffer for metallic slashes, crackle & blasts
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 0.6);
      const buffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private getDest(): AudioNode | null {
    if (this.muted || !this.ctx || !this.compressor || this.ctx.state !== 'running') return null;
    return this.compressor;
  }

  private jitter(base: number, pct = 0.04): number {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  private createPanNode(dest: AudioNode, pan?: number): AudioNode {
    if (!this.ctx || pan === undefined || Math.abs(pan) < 0.02) return dest;
    if (typeof this.ctx.createStereoPanner !== 'function') return dest;
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-0.9, Math.min(0.9, pan)), this.ctx.currentTime);
    panner.connect(dest);
    return panner;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    pan?: number
  ): void {
    const baseDest = this.getDest();
    if (!baseDest || !this.ctx) return;
    const dest = this.createPanNode(baseDest, pan);
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(24, freq), now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(
    filterFreq: number,
    filterType: BiquadFilterType,
    q: number,
    duration: number,
    volume: number,
    delay = 0,
    pan?: number
  ): void {
    const baseDest = this.getDest();
    if (!baseDest || !this.ctx || !this.noiseBuffer) return;
    const dest = this.createPanNode(baseDest, pan);
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + duration + 0.015);
  }

  playBladeHit(blade: BladeType, isCrit: boolean, pan?: number): void {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastHitTime < 0.038) return;
    this.lastHitTime = now;

    if (blade === 'ice') {
      // Shimmering crystalline chime + frosty air tick
      this.tone(this.jitter(isCrit ? 1560 : 1120), this.jitter(isCrit ? 980 : 680), 0.09, 'triangle', isCrit ? 0.095 : 0.06, 0, pan);
      this.tone(this.jitter(isCrit ? 2280 : 1680), 1440, 0.065, 'sine', 0.036, 0.007, pan);
      this.noiseBurst(this.jitter(3900, 0.06), 'highpass', 1.4, 0.042, 0.032, 0, pan);
    } else if (blade === 'fire') {
      // Warm ember transient + sub punch + filtered sizzle
      this.tone(this.jitter(isCrit ? 460 : 300), 110, 0.1, 'sawtooth', isCrit ? 0.065 : 0.042, 0, pan);
      this.tone(this.jitter(140), 58, 0.075, 'sine', isCrit ? 0.075 : 0.045, 0, pan);
      this.noiseBurst(this.jitter(1650, 0.08), 'bandpass', 1.2, 0.088, isCrit ? 0.085 : 0.056, 0, pan);
    } else if (blade === 'electric') {
      this.playZap(pan);
    } else if (blade === 'saw') {
      // Mechanical metallic buzzsaw rasp
      this.tone(this.jitter(isCrit ? 840 : 520), 175, 0.062, 'square', isCrit ? 0.042 : 0.028, 0, pan);
      this.noiseBurst(this.jitter(2700, 0.06), 'bandpass', 2.4, 0.048, 0.046, 0, pan);
    } else if (blade === 'orbit') {
      // Deep resonant lance sweep with metallic shimmer
      this.tone(this.jitter(isCrit ? 740 : 430), 165, 0.095, 'triangle', isCrit ? 0.09 : 0.06, 0, pan);
      this.tone(this.jitter(195), 72, 0.07, 'sine', 0.06, 0, pan);
      this.noiseBurst(this.jitter(2250, 0.05), 'bandpass', 1.8, 0.068, 0.044, 0, pan);
    } else if (blade === 'vortex') {
      this.tone(this.jitter(260), this.jitter(540), 0.1, 'sine', isCrit ? 0.08 : 0.05, 0, pan);
      this.noiseBurst(this.jitter(1300, 0.07), 'bandpass', 2.2, 0.07, 0.045, 0, pan);
    } else if (blade === 'crystal') {
      this.tone(this.jitter(isCrit ? 1980 : 1480), 2240, 0.09, 'sine', isCrit ? 0.085 : 0.055, 0, pan);
      this.tone(this.jitter(980), 1520, 0.07, 'triangle', 0.042, 0.008, pan);
    } else if (blade === 'plasma') {
      this.tone(this.jitter(520), 140, 0.11, 'sawtooth', isCrit ? 0.062 : 0.042, 0, pan);
      this.noiseBurst(this.jitter(3100, 0.06), 'bandpass', 1.5, 0.06, 0.048, 0, pan);
    } else if (blade === 'void') {
      this.tone(this.jitter(190), 82, 0.12, 'sine', isCrit ? 0.095 : 0.065, 0, pan);
      this.tone(this.jitter(380), 145, 0.09, 'triangle', 0.045, 0.008, pan);
      this.noiseBurst(this.jitter(950, 0.08), 'lowpass', 2.0, 0.075, 0.05, 0, pan);
    } else if (blade === 'solar') {
      this.tone(this.jitter(isCrit ? 980 : 680), 310, 0.1, 'triangle', isCrit ? 0.09 : 0.06, 0, pan);
      this.tone(this.jitter(1320), 880, 0.08, 'sine', 0.045, 0.008, pan);
      this.noiseBurst(this.jitter(2900, 0.07), 'bandpass', 1.3, 0.07, 0.05, 0, pan);
    } else if (blade === 'chaos') {
      const f = this.jitter(360 + Math.random() * 1100, 0.05);
      this.tone(f, f * 0.45, 0.1, 'sawtooth', isCrit ? 0.068 : 0.044, 0, pan);
      this.tone(f * 1.4, f * 2.1, 0.07, 'triangle', 0.036, 0.008, pan);
      this.noiseBurst(this.jitter(3400, 0.15), 'bandpass', 2.0, 0.06, 0.048, 0, pan);
    } else {
      // Crisp katana steel clang + sub impact
      this.tone(this.jitter(isCrit ? 1180 : 690), this.jitter(isCrit ? 340 : 210), 0.078, 'triangle', isCrit ? 0.085 : 0.055, 0, pan);
      this.tone(this.jitter(160), 68, 0.055, 'sine', isCrit ? 0.068 : 0.038, 0, pan);
      this.noiseBurst(this.jitter(4300, 0.06), 'highpass', 1.1, 0.04, isCrit ? 0.062 : 0.038, 0, pan);
    }

    if (isCrit) {
      this.tone(this.jitter(1760, 0.02), 2349, 0.08, 'sine', 0.055, 0.008, pan);
      this.tone(this.jitter(2637, 0.02), 2960, 0.058, 'triangle', 0.034, 0.016, pan);
    }
  }

  playZap(pan?: number): void {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastZapTime < 0.048) return;
    this.lastZapTime = now;
    this.tone(this.jitter(1680, 0.07), 360, 0.065, 'sawtooth', 0.036, 0, pan);
    this.tone(this.jitter(2420, 0.07), 610, 0.048, 'square', 0.022, 0.007, pan);
    this.noiseBurst(this.jitter(5200, 0.05), 'highpass', 2.0, 0.034, 0.036, 0, pan);
  }

  playEnemyKill(isBoss = false, pan?: number): void {
    if (isBoss) {
      // Deep cinematic boss collapse + triumphant chord
      this.tone(140, 34, 0.56, 'sine', 0.24);
      this.tone(260, 52, 0.44, 'sawtooth', 0.12);
      this.noiseBurst(960, 'lowpass', 0.9, 0.48, 0.19);
      this.tone(523.25, 1046.5, 0.3, 'triangle', 0.1, 0.12);
      this.tone(659.25, 1318.5, 0.3, 'triangle', 0.09, 0.2);
      this.tone(783.99, 1567.98, 0.36, 'sine', 0.12, 0.28);
      return;
    }
    this.tone(this.jitter(295), 88, 0.105, 'triangle', 0.072, 0, pan);
    this.tone(this.jitter(128), 48, 0.085, 'sine', 0.062, 0, pan);
    this.noiseBurst(this.jitter(1920, 0.08), 'bandpass', 1.1, 0.078, 0.048, 0, pan);
    this.tone(this.jitter(660, 0.03), 990, 0.068, 'sine', 0.034, 0.016, pan);
  }

  playCoin(isCrystal = false, pan?: number): void {
    const dest = this.getDest();
    if (!dest || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (!isCrystal && now - this.lastCoinTime < 0.046) return;
    this.lastCoinTime = now;

    if (now - this.lastCoinReset > 0.7) this.coinStep = 0;
    this.lastCoinReset = now;

    if (isCrystal) {
      this.tone(1046.5, 1567.98, 0.13, 'triangle', 0.075, 0, pan);
      this.tone(1567.98, 2093, 0.17, 'sine', 0.068, 0.048, pan);
      this.tone(2637, 2637, 0.15, 'sine', 0.042, 0.09, pan);
    } else {
      const f = this.jitter(COIN_PENTATONIC[this.coinStep % COIN_PENTATONIC.length], 0.015);
      this.coinStep += 1;
      this.tone(f, f * 1.24, 0.072, 'sine', 0.042, 0, pan);
      this.tone(f * 2, f * 2, 0.042, 'triangle', 0.017, 0.01, pan);
    }
  }

  playHeartRegen(): void {
    // Warm crystalline double-chime for regenerated heart every 35s
    this.tone(523.25, 659.25, 0.16, 'sine', 0.085, 0);
    this.tone(659.25, 783.99, 0.18, 'triangle', 0.07, 0.08);
    this.tone(1046.5, 1046.5, 0.24, 'sine', 0.06, 0.16);
  }

  playSkill(skill: SkillId): void {
    if (skill === 'pulse') {
      this.tone(420, 1180, 0.14, 'triangle', 0.095);
      this.tone(220, 62, 0.2, 'sine', 0.13);
      this.noiseBurst(3200, 'bandpass', 1.4, 0.14, 0.085);
    } else if (skill === 'overdrive') {
      this.tone(190, 960, 0.28, 'sawtooth', 0.07);
      this.tone(380, 1420, 0.24, 'triangle', 0.07, 0.04);
      this.noiseBurst(2100, 'bandpass', 2.0, 0.22, 0.06);
    } else if (skill === 'storm') {
      this.tone(760, 1520, 0.13, 'sawtooth', 0.055);
      this.tone(1040, 520, 0.18, 'triangle', 0.065, 0.07);
      this.tone(1320, 880, 0.2, 'sine', 0.058, 0.14);
      this.noiseBurst(4200, 'highpass', 1.2, 0.24, 0.07);
    } else if (skill === 'blackhole') {
      this.tone(180, 52, 0.34, 'sine', 0.14);
      this.tone(360, 95, 0.3, 'triangle', 0.08, 0.03);
      this.noiseBurst(900, 'lowpass', 1.5, 0.3, 0.09);
    } else if (skill === 'laser') {
      this.tone(1980, 420, 0.2, 'sawtooth', 0.065);
      this.tone(1240, 260, 0.22, 'square', 0.038, 0.02);
      this.noiseBurst(4800, 'highpass', 1.6, 0.14, 0.07);
    } else if (skill === 'chrono') {
      this.tone(1320, 660, 0.28, 'sine', 0.09);
      this.tone(1980, 990, 0.32, 'triangle', 0.065, 0.04);
      this.noiseBurst(5200, 'highpass', 2.2, 0.2, 0.05);
    } else if (skill === 'meteor') {
      this.tone(240, 58, 0.28, 'sawtooth', 0.085);
      this.tone(120, 44, 0.34, 'sine', 0.14, 0.04);
      this.noiseBurst(1400, 'bandpass', 1.0, 0.26, 0.11);
    } else if (skill === 'prismbeam') {
      this.tone(660, 1760, 0.24, 'triangle', 0.09);
      this.tone(990, 2240, 0.28, 'sine', 0.075, 0.03);
      this.tone(1320, 520, 0.26, 'sawtooth', 0.055, 0.07);
      this.noiseBurst(5400, 'highpass', 1.8, 0.24, 0.08);
    } else if (skill === 'overlord') {
      this.tone(146.83, 293.66, 0.36, 'sawtooth', 0.09);
      this.tone(220, 440, 0.34, 'triangle', 0.085, 0.04);
      this.tone(329.63, 659.25, 0.32, 'sine', 0.07, 0.09);
      this.noiseBurst(1600, 'bandpass', 1.3, 0.3, 0.095);
    } else {
      // Crystalline shield dome
      this.tone(329.63, 659.25, 0.28, 'sine', 0.095);
      this.tone(493.88, 987.77, 0.3, 'triangle', 0.075, 0.04);
      this.tone(783.99, 1174.66, 0.26, 'sine', 0.05, 0.08);
    }
  }

  playSynergy(synergy: SynergyId): void {
    if (synergy === 'tornado') {
      this.tone(240, 1180, 0.38, 'sawtooth', 0.08);
      this.tone(480, 1680, 0.34, 'triangle', 0.075, 0.05);
      this.noiseBurst(1800, 'bandpass', 1.6, 0.42, 0.12);
    } else if (synergy === 'nova') {
      this.tone(150, 42, 0.44, 'sine', 0.22);
      this.tone(220, 58, 0.36, 'sawtooth', 0.1);
      this.noiseBurst(1200, 'lowpass', 0.8, 0.42, 0.15);
      this.tone(660, 1560, 0.3, 'triangle', 0.09, 0.03);
    } else if (synergy === 'singularity') {
      this.tone(140, 40, 0.48, 'sine', 0.2);
      this.tone(1680, 320, 0.34, 'sawtooth', 0.075, 0.04);
      this.noiseBurst(1400, 'bandpass', 1.3, 0.4, 0.13);
    } else if (synergy === 'cataclysm') {
      this.tone(210, 56, 0.46, 'sawtooth', 0.12);
      this.tone(523.25, 1046.5, 0.34, 'triangle', 0.095, 0.05);
      this.noiseBurst(1700, 'lowpass', 1.0, 0.44, 0.15);
    } else if (synergy === 'timelock') {
      this.tone(1760, 880, 0.36, 'sine', 0.1);
      this.tone(1174.66, 587.33, 0.34, 'triangle', 0.085, 0.05);
      this.noiseBurst(5000, 'highpass', 1.8, 0.3, 0.08);
    } else if (synergy === 'apocalypse') {
      this.tone(130, 38, 0.52, 'sawtooth', 0.14);
      this.tone(260, 980, 0.44, 'triangle', 0.1, 0.04);
      this.tone(1760, 520, 0.36, 'sine', 0.085, 0.1);
      this.noiseBurst(2200, 'bandpass', 1.2, 0.5, 0.16);
    } else if (synergy === 'genesis') {
      const chord = [392, 493.88, 587.33, 783.99, 1174.66];
      chord.forEach((f, i) => this.tone(f, f * 1.15, 0.34, 'sine', 0.08, i * 0.045));
      this.noiseBurst(4200, 'highpass', 1.5, 0.36, 0.1);
    } else {
      this.tone(1568, 440, 0.3, 'triangle', 0.11);
      this.tone(2093, 1046, 0.26, 'sine', 0.085, 0.04);
      this.noiseBurst(4600, 'highpass', 1.6, 0.28, 0.11);
    }
  }

  playCoreHit(shielded: boolean): void {
    if (shielded) {
      this.tone(780, 1240, 0.12, 'triangle', 0.08);
      this.noiseBurst(3600, 'highpass', 1.8, 0.06, 0.04);
    } else {
      this.tone(155, 48, 0.26, 'sine', 0.22);
      this.tone(210, 62, 0.22, 'sawtooth', 0.11);
      this.noiseBurst(800, 'lowpass', 1.0, 0.18, 0.11);
    }
  }

  playBossWarning(): void {
    this.tone(110, 92, 0.24, 'sawtooth', 0.095);
    this.tone(110, 88, 0.26, 'sawtooth', 0.095, 0.28);
    this.tone(165, 130, 0.34, 'triangle', 0.08, 0.56);
    this.noiseBurst(600, 'lowpass', 0.7, 0.32, 0.06, 0.28);
  }

  playStageClear(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this.tone(f, f * 1.01, idx === 3 ? 0.32 : 0.14, idx === 3 ? 'sine' : 'triangle', 0.085, idx * 0.085);
    });
  }

  playUiTap(): void {
    this.tone(720, 980, 0.045, 'sine', 0.042);
  }

  playUpgrade(): void {
    this.tone(523.25, 783.99, 0.085, 'triangle', 0.07);
    this.tone(783.99, 1174.66, 0.12, 'sine', 0.075, 0.055);
  }

  playComboMilestone(streak: number): void {
    const pitchBoost = Math.min(1.38, 1 + Math.floor(streak / 10) * 0.08);
    this.tone(587.33 * pitchBoost, 880 * pitchBoost, 0.14, 'triangle', 0.075, 0);
    this.tone(880 * pitchBoost, 1174.66 * pitchBoost, 0.18, 'sine', 0.068, 0.06);
  }

  playBossEnrage(): void {
    this.tone(92, 52, 0.42, 'sawtooth', 0.14, 0);
    this.tone(184, 74, 0.36, 'triangle', 0.1, 0.05);
    this.noiseBurst(1100, 'bandpass', 1.1, 0.38, 0.14, 0);
  }

  playShuttleBurst(): void {
    this.tone(180, 920, 0.35, 'sawtooth', 0.11, 0);
    this.tone(360, 1480, 0.4, 'triangle', 0.1, 0.04);
    this.tone(523.25, 1046.5, 0.32, 'sine', 0.11, 0.12);
    this.tone(659.25, 1318.5, 0.32, 'sine', 0.1, 0.2);
    this.tone(783.99, 1567.98, 0.42, 'triangle', 0.11, 0.28);
    this.noiseBurst(2400, 'bandpass', 1.2, 0.45, 0.13, 0);
  }

  playDash(): void {
    this.tone(520, 190, 0.14, 'triangle', 0.08);
    this.noiseBurst(3400, 'highpass', 1.5, 0.12, 0.065);
  }

  playPickup(): void {
    this.tone(659.25, 987.77, 0.12, 'sine', 0.085, 0);
    this.tone(987.77, 1318.51, 0.16, 'triangle', 0.08, 0.06);
    this.tone(1318.51, 1760, 0.2, 'sine', 0.065, 0.12);
  }

  playAchievement(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      this.tone(f, f * 1.01, idx === 4 ? 0.36 : 0.16, 'triangle', 0.08, idx * 0.065);
    });
  }

  playThermalShock(): void {
    this.tone(140, 48, 0.24, 'sine', 0.14, 0);
    this.noiseBurst(2600, 'bandpass', 1.1, 0.22, 0.11, 0);
  }

  playSniperShot(): void {
    this.tone(1480, 260, 0.18, 'sawtooth', 0.075, 0);
    this.noiseBurst(4200, 'highpass', 1.8, 0.1, 0.06, 0);
  }

  playChaosEvent(): void {
    this.tone(110, 440, 0.32, 'sawtooth', 0.09, 0);
    this.tone(220, 880, 0.36, 'triangle', 0.08, 0.06);
    this.tone(660, 1320, 0.28, 'sine', 0.075, 0.16);
    this.noiseBurst(1900, 'bandpass', 1.8, 0.38, 0.12, 0);
  }

  playEliteKill(pan?: number): void {
    this.tone(330, 660, 0.16, 'triangle', 0.095, 0, pan);
    this.tone(660, 990, 0.22, 'sine', 0.09, 0.05, pan);
    this.tone(1320, 1760, 0.24, 'sine', 0.065, 0.1, pan);
    this.noiseBurst(2800, 'bandpass', 1.4, 0.18, 0.09, 0, pan);
  }

  playAscend(): void {
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 1046.5];
    chord.forEach((f, idx) => {
      this.tone(f, f * 1.25, 0.45, idx % 2 === 0 ? 'triangle' : 'sine', 0.095, idx * 0.07);
    });
    this.noiseBurst(3200, 'highpass', 1.0, 0.52, 0.11, 0.1);
  }

  playEnhance(): void {
    this.tone(440, 880, 0.12, 'triangle', 0.085, 0);
    this.tone(880, 1320, 0.18, 'sine', 0.08, 0.06);
    this.tone(1320, 1760, 0.2, 'sine', 0.055, 0.12);
  }

  playFreezeAll(): void {
    this.tone(1760, 640, 0.28, 'triangle', 0.1, 0);
    this.tone(2637, 1320, 0.34, 'sine', 0.075, 0.04);
    this.noiseBurst(4800, 'highpass', 2.0, 0.26, 0.1, 0);
  }

  playError(): void {
    this.tone(210, 128, 0.095, 'square', 0.038);
  }

  playFnfNote(freq: number, duration = 0.14, isOpponent = false): void {
    const wave: OscillatorType = isOpponent ? 'sawtooth' : 'square';
    const pan = isOpponent ? -0.35 : 0.35;
    this.tone(freq * 0.985, freq, duration, wave, isOpponent ? 0.065 : 0.072, 0, pan);
    this.tone(freq * 2, freq * 1.99, duration * 0.75, 'triangle', 0.03, 0.008, pan);
  }

  playFnfDrum(kind: 'kick' | 'snare' | 'hat'): void {
    if (kind === 'kick') {
      this.tone(138, 42, 0.16, 'sine', 0.16);
    } else if (kind === 'snare') {
      this.tone(210, 95, 0.09, 'triangle', 0.07);
      this.noiseBurst(1900, 'bandpass', 0.9, 0.12, 0.095);
    } else {
      this.noiseBurst(6800, 'highpass', 2.2, 0.045, 0.05);
    }
  }

  playFnfMiss(): void {
    this.tone(155, 88, 0.16, 'sawtooth', 0.075, 0, 0.25);
    this.noiseBurst(900, 'lowpass', 1.1, 0.12, 0.055);
  }

  playComboStinger(combo: number): void {
    if (combo >= 500) {
      this.tone(196, 98, 0.45, 'sawtooth', 0.12);
      this.tone(523.25, 1046.5, 0.38, 'triangle', 0.11, 0.08);
      this.tone(1318.5, 2637, 0.42, 'sine', 0.12, 0.16);
      this.noiseBurst(3200, 'bandpass', 1.8, 0.35, 0.08, 0.05);
    } else if (combo >= 200) {
      this.tone(392, 784, 0.28, 'triangle', 0.1);
      this.tone(587.33, 1174.66, 0.32, 'sine', 0.09, 0.07);
      this.tone(880, 1760, 0.35, 'sine', 0.08, 0.14);
    } else if (combo >= 100) {
      this.tone(440, 880, 0.22, 'triangle', 0.085);
      this.tone(659.25, 1318.5, 0.26, 'sine', 0.075, 0.06);
    } else if (combo >= 50) {
      this.tone(523.25, 783.99, 0.18, 'sine', 0.075);
    }
  }

  playHeartbeat(): void {
    this.tone(74, 38, 0.11, 'sine', 0.16);
    this.tone(68, 34, 0.09, 'sine', 0.12, 0.14);
  }

  playAsteroidShatter(pan?: number): void {
    this.tone(180, 48, 0.15, 'sawtooth', 0.08, 0, pan);
    this.noiseBurst(1400, 'bandpass', 1.5, 0.14, 0.08, 0, pan);
    this.tone(880, 1760, 0.12, 'triangle', 0.05, 0.04, pan);
  }

  playBossEntrance(): void {
    this.tone(98, 49, 0.75, 'sawtooth', 0.18);
    this.tone(146.83, 73.4, 0.65, 'sine', 0.15, 0.08);
    this.noiseBurst(650, 'lowpass', 1.4, 0.55, 0.12, 0.04);
  }

  playScreenShockwave(): void {
    this.tone(220, 35, 0.38, 'sine', 0.22);
    this.noiseBurst(800, 'lowpass', 0.8, 0.32, 0.15);
  }
}

export const audio = new SynthAudioEngine();
