import {
  type AudioBusName,
  type AudioBusVolumes,
  DEFAULT_AUDIO_BUS_VOLUMES,
  clampBusVolume,
  normalizeAudioBusVolumes,
} from '../audio/buses';
import { ProceduralAudioBed } from '../audio/musicEngine';
import {
  type AudioMood,
  computeBusNodeGain,
  computeEffectiveBusGain,
  mapVisualEventToCue,
  shouldTriggerCue,
} from '../audio/routing';
import { onVisualEvent } from '../visual/visualEvents';

interface AudioBusNodes {
  master: GainNode;
  music: GainNode;
  sfx: GainNode;
  crowd: GainNode;
  ui: GainNode;
  limiter: DynamicsCompressorNode;
}

/**
 * WebAudio v2 SoundEngine — pure synthesized broadcast/arena audio with zero external files.
 * Graph: { music, sfx, crowd, ui } -> master -> DynamicsCompressorNode (soft limiter) -> destination.
 * Safe in SSR/headless environments and respects browser autoplay unlock policies.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private buses: AudioBusNodes | null = null;
  private enabled = true;
  private busVolumes: AudioBusVolumes = { ...DEFAULT_AUDIO_BUS_VOLUMES };
  private musicEnabled = true;
  private crowdAmbienceEnabled = true;
  private bed = new ProceduralAudioBed();
  private mood: AudioMood = 'off';
  private cueCooldowns = new Map<string, number>();
  private visualUnsub: (() => void) | null = null;

  public setEnabled(val: boolean): void {
    this.enabled = val;
    this.applyBusGains();
    this.bed.setFlags(
      this.enabled && this.musicEnabled && this.busVolumes.music > 0 && this.busVolumes.master > 0,
      this.enabled &&
        this.crowdAmbienceEnabled &&
        this.busVolumes.crowd > 0 &&
        this.busVolumes.master > 0
    );
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setVolume(percentOrRatio: number): void {
    const normalized = percentOrRatio > 1 ? percentOrRatio : percentOrRatio * 100;
    this.setBusVolume('master', normalized);
  }

  public setBusVolume(bus: AudioBusName, percent: number): void {
    this.busVolumes = {
      ...this.busVolumes,
      [bus]: clampBusVolume(percent, this.busVolumes[bus]),
    };
    this.applyBusGains();
    this.bed.setFlags(
      this.enabled && this.musicEnabled && this.busVolumes.music > 0 && this.busVolumes.master > 0,
      this.enabled &&
        this.crowdAmbienceEnabled &&
        this.busVolumes.crowd > 0 &&
        this.busVolumes.master > 0
    );
  }

  public setBusVolumes(vols: Partial<AudioBusVolumes>): void {
    this.busVolumes = normalizeAudioBusVolumes({ ...this.busVolumes, ...vols }, this.busVolumes.master);
    this.applyBusGains();
    this.bed.setFlags(
      this.enabled && this.musicEnabled && this.busVolumes.music > 0 && this.busVolumes.master > 0,
      this.enabled &&
        this.crowdAmbienceEnabled &&
        this.busVolumes.crowd > 0 &&
        this.busVolumes.master > 0
    );
  }

  public getBusVolumes(): AudioBusVolumes {
    return { ...this.busVolumes };
  }

  public setMusicMood(mood: AudioMood): void {
    this.mood = mood;
    this.bed.setMood(mood);
    if (this.ctx && this.buses && mood !== 'off') {
      this.bed.attach(this.ctx, this.buses.music, this.buses.crowd);
    }
  }

  public getMusicMood(): AudioMood {
    return this.mood;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.bed.setFlags(
      this.enabled && this.musicEnabled && this.busVolumes.music > 0 && this.busVolumes.master > 0,
      this.enabled &&
        this.crowdAmbienceEnabled &&
        this.busVolumes.crowd > 0 &&
        this.busVolumes.master > 0
    );
  }

  public setCrowdAmbienceEnabled(enabled: boolean): void {
    this.crowdAmbienceEnabled = enabled;
    this.bed.setFlags(
      this.enabled && this.musicEnabled && this.busVolumes.music > 0 && this.busVolumes.master > 0,
      this.enabled &&
        this.crowdAmbienceEnabled &&
        this.busVolumes.crowd > 0 &&
        this.busVolumes.master > 0
    );
  }

  /**
   * Unlocks WebAudio context lazily on a user gesture so procedural music/crowd beds can start.
   */
  public unlock(): void {
    if (!this.enabled || typeof window === 'undefined') return;
    const ready = this.ensureGraph('master');
    if (ready && this.mood !== 'off') {
      this.bed.attach(ready.ctx, ready.buses.music, ready.buses.crowd);
      this.bed.setMood(this.mood);
    }
  }

  /**
   * Bridges the Phase 3 visual event bus into real WebAudio SFX with cooldown protection.
   * Safe to call multiple times; returns an unsubscribe cleanup function.
   */
  public bindVisualEvents(): () => void {
    if (this.visualUnsub) {
      return this.visualUnsub;
    }
    const unsub = onVisualEvent('*', (event) => {
      const cue = mapVisualEventToCue(event);
      if (!cue) return;
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (!shouldTriggerCue(this.cueCooldowns, cue.cooldownKey, nowMs, cue.cooldownMs)) return;

      switch (cue.kind) {
        case 'entrance':
          this.playEntranceWhoosh(cue.intensity);
          break;
        case 'impact':
          this.playMatSlam(cue.intensity);
          break;
        case 'finisher':
          this.playFinisherImpact(cue.heavy);
          break;
        case 'count':
          this.playRefCount(cue.count);
          break;
        case 'title':
          this.playTitleChange();
          break;
        case 'contract':
          this.playSignContract();
          break;
        case 'reveal':
          this.playSegmentReveal(cue.isMainEvent);
          break;
      }
    });
    this.visualUnsub = () => {
      unsub();
      this.visualUnsub = null;
    };
    return this.visualUnsub;
  }

  private applyBusGains(): void {
    if (!this.ctx || !this.buses) return;
    const now = this.ctx.currentTime;
    const names: AudioBusName[] = ['master', 'music', 'sfx', 'crowd', 'ui'];
    for (const name of names) {
      const target = computeBusNodeGain(name, this.busVolumes, this.enabled);
      try {
        this.buses[name].gain.setTargetAtTime(target, now, 0.03);
      } catch {
        // Ignore closed context
      }
    }
  }

  private ensureGraph(bus: AudioBusName): { ctx: AudioContext; buses: AudioBusNodes; target: GainNode } | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (computeEffectiveBusGain(bus, this.busVolumes, this.enabled) <= 0 && bus !== 'master') {
      return null;
    }
    if (bus === 'master' && this.busVolumes.master <= 0) return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        const music = ctx.createGain();
        const sfx = ctx.createGain();
        const crowd = ctx.createGain();
        const ui = ctx.createGain();
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -10;
        limiter.knee.value = 18;
        limiter.ratio.value = 8;
        limiter.attack.value = 0.004;
        limiter.release.value = 0.14;

        music.connect(master);
        sfx.connect(master);
        crowd.connect(master);
        ui.connect(master);
        master.connect(limiter);
        limiter.connect(ctx.destination);

        this.ctx = ctx;
        this.buses = { master, music, sfx, crowd, ui, limiter };
        this.applyBusGains();
        if (this.mood !== 'off') {
          this.bed.attach(ctx, music, crowd);
          this.bed.setMood(this.mood);
        }
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.buses) return null;
    return { ctx: this.ctx, buses: this.buses, target: this.buses[bus] };
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // ── UI Bus ──────────────────────────────────────────────────────────────────

  public playClick(): void {
    const graph = this.ensureGraph('ui');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.05);
    osc.connect(gain);
    gain.connect(target);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playTabSwitch(): void {
    this.triggerHaptic('light');
    const graph = this.ensureGraph('ui');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.032);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.036);
    osc.connect(gain);
    gain.connect(target);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playErrorTone(): void {
    this.triggerHaptic('warning');
    const graph = this.ensureGraph('ui');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(160, now + 0.12);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.13);
    osc.connect(gain);
    gain.connect(target);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  // ── Music Bus Preview ───────────────────────────────────────────────────────

  public playMusicPreview(): void {
    const graph = this.ensureGraph('music');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    const notes = [220.0, 261.63, 329.63, 440.0];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.connect(target);
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0008, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.55);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(start);
      osc.stop(start + 0.58);
    });
  }

  // ── Crowd Bus ───────────────────────────────────────────────────────────────

  public playCrowdPop(intensity: 'mild' | 'big' | 'huge' = 'big'): void {
    const graph = this.ensureGraph('crowd');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    const duration = intensity === 'huge' ? 1.05 : intensity === 'big' ? 0.7 : 0.42;
    const peakGain = intensity === 'huge' ? 0.24 : intensity === 'big' ? 0.15 : 0.09;

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(intensity === 'huge' ? 760 : 620, now);
    filter.frequency.exponentialRampToValueAtTime(1480, now + duration * 0.35);
    filter.frequency.exponentialRampToValueAtTime(520, now + duration);
    filter.Q.setValueAtTime(1.05, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(target);
    noise.start(now);
    noise.stop(now + duration + 0.02);

    this.bed.swellCrowd(intensity === 'huge' ? 1 : intensity === 'big' ? 0.7 : 0.4, duration);
  }

  // ── SFX Bus (Legacy + Phase 4 Choreography Cues) ────────────────────────────

  public playSignContract(): void {
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    [440, 554.37, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.06;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.095, start);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.19);
      osc.connect(gain);
      gain.connect(target);
      osc.start(start);
      osc.stop(start + 0.21);
    });
  }

  public playRingBell(triple = false): void {
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    const strikes = triple ? [0, 0.22, 0.44] : [0];
    strikes.forEach((offset) => {
      [880, 1320, 1765, 2410].forEach((freq, pIdx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.11 / (pIdx + 1), now + offset);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.65);
        osc.connect(gain);
        gain.connect(target);
        osc.start(now + offset);
        osc.stop(now + offset + 0.7);
      });
    });
  }

  public playVictoryFanfare(): void {
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.36);
      osc.connect(gain);
      gain.connect(target);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  }

  public playTitleChange(): void {
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    this.playCrowdPop('huge');
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'sawtooth' : 'triangle';
      const start = now + idx * 0.085;
      const dur = idx === notes.length - 1 ? 0.65 : 0.32;
      osc.frequency.setValueAtTime(freq, start);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, start);
      gain.gain.setValueAtTime(0.1, start);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(target);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    });
  }

  public playInjuryAlert(): void {
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    [0, 0.19].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now + offset);
      osc.frequency.linearRampToValueAtTime(165, now + offset + 0.14);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(750, now + offset);
      gain.gain.setValueAtTime(0.085, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.16);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(target);
      osc.start(now + offset);
      osc.stop(now + offset + 0.18);
    });
  }

  public playOfferReceived(): void {
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    [587.33, 880.0].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.08, start);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.24);
      osc.connect(gain);
      gain.connect(target);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  }

  public playSegmentReveal(isMainEvent = false): void {
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isMainEvent ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isMainEvent ? 190 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(isMainEvent ? 82 : 160, now + (isMainEvent ? 0.22 : 0.09));
    gain.gain.setValueAtTime(isMainEvent ? 0.12 : 0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + (isMainEvent ? 0.24 : 0.1));
    osc.connect(gain);
    gain.connect(target);
    osc.start(now);
    osc.stop(now + (isMainEvent ? 0.26 : 0.12));
  }

  public playCashRegister(positive = true): void {
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    const freqs = positive ? [698.46, 1046.5] : [311.13, 233.08];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = positive ? 'sine' : 'triangle';
      const start = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.08, start);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.18);
      osc.connect(gain);
      gain.connect(target);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  }

  public playDraftPick(): void {
    this.triggerHaptic('success');
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.09, start);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.22);
      osc.connect(gain);
      gain.connect(target);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  public playTournamentWin(): void {
    this.triggerHaptic('success');
    this.playCrowdPop('big');
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 3 ? 'sawtooth' : 'triangle';
      const start = now + idx * 0.08;
      osc.frequency.setValueAtTime(freq, start);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2000, start);
      gain.gain.setValueAtTime(0.095, start);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + (idx === 3 ? 0.55 : 0.28));
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(target);
      osc.start(start);
      osc.stop(start + (idx === 3 ? 0.58 : 0.3));
    });
  }

  /** Pyro / arena entrance riser wired to Phase 3 `show:entrance` beat. */
  public playEntranceWhoosh(intensity = 0.7): void {
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    const dur = 0.42;
    const level = 0.08 + 0.1 * Math.max(0.1, Math.min(1, intensity));

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + dur * 0.6);
    filter.frequency.exponentialRampToValueAtTime(320, now + dur);
    filter.Q.setValueAtTime(1.6, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(level, now + dur * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(target);
    noise.start(now);
    noise.stop(now + dur + 0.02);
  }

  /** Canvas mat slam thud wired to Phase 3 `show:impact` beat. */
  public playMatSlam(intensity = 0.8): void {
    this.triggerHaptic('medium');
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    const clamped = Math.max(0.2, Math.min(1, intensity));

    // Sub punch
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.15);
    oscGain.gain.setValueAtTime(0.2 * clamped, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
    osc.connect(oscGain);
    oscGain.connect(target);
    osc.start(now);
    osc.stop(now + 0.2);

    // Canvas slap transient
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.09);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.08);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.14 * clamped, now);
    nGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(target);
    noise.start(now);
    noise.stop(now + 0.1);
  }

  /** Heavy finisher boom + brass sting wired to Phase 3 `show:finisher` beat. */
  public playFinisherImpact(heavy = true): void {
    this.triggerHaptic('success');
    this.playMatSlam(heavy ? 1 : 0.78);
    this.playCrowdPop(heavy ? 'big' : 'mild');
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    const freqs = heavy ? [110, 164.81, 220] : [130.81, 196];
    freqs.forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.42);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.42);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.44);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(target);
      osc.start(now);
      osc.stop(now + 0.46);
    });
  }

  /** Referee mat slap + ascending pitch count `1 / 2 / 3!` (ring bell on 3). */
  public playRefCount(count: 1 | 2 | 3): void {
    const graph = this.ensureGraph('sfx');
    if (!graph) return;
    const { ctx, target } = graph;
    const now = ctx.currentTime;
    const pitch = count === 3 ? 660 : count === 2 ? 520 : 410;

    // Mat slap
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.065);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.11, now);
    nGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(target);
    noise.start(now);
    noise.stop(now + 0.07);

    // Count tension ping
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
    osc.connect(gain);
    gain.connect(target);
    osc.start(now);
    osc.stop(now + 0.13);

    if (count === 3) {
      this.playRingBell(true);
    }
  }

  public triggerHaptic(kind: HapticKind): void {
    if (!this.enabled || this.busVolumes.master <= 0) return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    try {
      navigator.vibrate(getHapticPattern(kind));
    } catch {
      // Ignore vibration errors on restricted devices/browsers
    }
  }
}

export type HapticKind = 'light' | 'medium' | 'success' | 'warning';

export function getHapticPattern(kind: HapticKind): number | number[] {
  switch (kind) {
    case 'light':
      return 8;
    case 'medium':
      return 18;
    case 'success':
      return [12, 30, 18];
    case 'warning':
      return [20, 40, 20];
  }
}

export const soundEngine = new SoundEngine();
