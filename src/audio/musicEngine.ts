import { type AudioMood, getMoodProfile } from './routing';

/**
 * Pure WebAudio procedural arena music & crowd ambience generator.
 * Zero external audio files — works 100% offline/PWA and fails silently
 * when AudioContext is missing or blocked by browser autoplay policy.
 */
export class ProceduralAudioBed {
  private mood: AudioMood = 'off';
  private stepTimer: ReturnType<typeof setInterval> | null = null;
  private stepIndex = 0;
  private crowdSource: AudioBufferSourceNode | null = null;
  private crowdGain: GainNode | null = null;
  private crowdLfo: OscillatorNode | null = null;
  private crowdLfoGain: GainNode | null = null;
  private musicCtx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private crowdBus: GainNode | null = null;
  private musicEnabled = true;
  private crowdEnabled = true;

  public attach(ctx: AudioContext, musicBus: GainNode, crowdBus: GainNode): void {
    if (this.musicCtx === ctx && this.musicBus === musicBus && this.crowdBus === crowdBus) {
      return;
    }
    this.stop();
    this.musicCtx = ctx;
    this.musicBus = musicBus;
    this.crowdBus = crowdBus;
    this.syncPlayback();
  }

  public setMood(mood: AudioMood): void {
    if (this.mood === mood) return;
    this.mood = mood;
    this.stepIndex = 0;
    this.syncPlayback();
  }

  public getMood(): AudioMood {
    return this.mood;
  }

  public setFlags(musicEnabled: boolean, crowdEnabled: boolean): void {
    if (this.musicEnabled === musicEnabled && this.crowdEnabled === crowdEnabled) return;
    this.musicEnabled = musicEnabled;
    this.crowdEnabled = crowdEnabled;
    this.syncPlayback();
  }

  public isRunning(): boolean {
    return this.stepTimer !== null || this.crowdSource !== null;
  }

  public stop(): void {
    if (this.stepTimer !== null) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    this.stopCrowdBed();
  }

  public swellCrowd(intensity = 0.7, durationSec = 1.4): void {
    const ctx = this.musicCtx;
    const gain = this.crowdGain;
    if (!ctx || !gain || !this.crowdEnabled) return;
    const profile = getMoodProfile(this.mood);
    const now = ctx.currentTime;
    const base = Math.max(0.0001, profile.crowdLevel);
    const peak = Math.min(0.16, base + 0.06 * Math.max(0.2, Math.min(1, intensity)));
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(peak, now, 0.12);
      gain.gain.setTargetAtTime(base, now + durationSec * 0.45, 0.35);
    } catch {
      // Ignore scheduling errors on closed context
    }
  }

  private syncPlayback(): void {
    const ctx = this.musicCtx;
    if (!ctx || ctx.state === 'closed') {
      this.stop();
      return;
    }
    const profile = getMoodProfile(this.mood);
    if (this.mood === 'off' || profile.bpm <= 0) {
      this.stop();
      return;
    }

    // Music step loop
    if (this.stepTimer !== null) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.musicEnabled && this.musicBus) {
      const stepMs = Math.max(180, Math.round((60_000 / profile.bpm) * 0.5)); // eighth-note pulse
      this.scheduleStep();
      this.stepTimer = setInterval(() => this.scheduleStep(), stepMs);
    }

    // Crowd ambience noise loop
    if (this.crowdEnabled && this.crowdBus && profile.crowdLevel > 0) {
      this.ensureCrowdBed(profile.crowdLevel);
    } else {
      this.stopCrowdBed();
    }
  }

  private ensureCrowdBed(targetLevel: number): void {
    const ctx = this.musicCtx;
    const crowdBus = this.crowdBus;
    if (!ctx || !crowdBus) return;

    if (this.crowdSource && this.crowdGain) {
      try {
        this.crowdGain.gain.setTargetAtTime(targetLevel, ctx.currentTime, 0.4);
      } catch {
        // Ignore closed context
      }
      return;
    }

    try {
      const durationSec = 4;
      const sampleCount = Math.floor(ctx.sampleRate * durationSec);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      // Warm pink-ish arena murmur (Paul Kellet style approximation)
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < sampleCount; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.025) * 1.15));
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 540;
      filter.Q.value = 0.65;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.setTargetAtTime(targetLevel, ctx.currentTime, 0.6);

      // Slow organic swell LFO
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = Math.max(0.001, targetLevel * 0.25);

      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(crowdBus);

      source.start();
      lfo.start();

      this.crowdSource = source;
      this.crowdGain = gain;
      this.crowdLfo = lfo;
      this.crowdLfoGain = lfoGain;
    } catch {
      this.stopCrowdBed();
    }
  }

  private stopCrowdBed(): void {
    const nodes = [this.crowdSource, this.crowdLfo];
    for (const n of nodes) {
      if (n) {
        try {
          n.stop();
          n.disconnect();
        } catch {
          // Already stopped
        }
      }
    }
    if (this.crowdGain) {
      try {
        this.crowdGain.disconnect();
      } catch {
        // Ignore
      }
    }
    if (this.crowdLfoGain) {
      try {
        this.crowdLfoGain.disconnect();
      } catch {
        // Ignore
      }
    }
    this.crowdSource = null;
    this.crowdGain = null;
    this.crowdLfo = null;
    this.crowdLfoGain = null;
  }

  private scheduleStep(): void {
    const ctx = this.musicCtx;
    const musicBus = this.musicBus;
    if (!ctx || !musicBus || !this.musicEnabled || ctx.state !== 'running') return;

    const profile = getMoodProfile(this.mood);
    if (profile.chords.length === 0 || profile.bpm <= 0) return;

    const now = ctx.currentTime;
    const barIdx = Math.floor(this.stepIndex / 8) % profile.chords.length;
    const beatInBar = this.stepIndex % 8;
    const chord = profile.chords[barIdx];
    const bassFreq = profile.bass[barIdx] ?? 110;
    const beatSec = 60 / profile.bpm;

    try {
      // Bar pad chord on step 0
      if (beatInBar === 0) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(profile.padCutoffHz, now);
        filter.connect(musicBus);

        const padDur = beatSec * 3.85;
        chord.forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = this.mood === 'ppv' ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(freq * 0.5, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(profile.musicGain * 0.42, now + 0.14);
          gain.gain.exponentialRampToValueAtTime(0.0005, now + padDur);
          osc.connect(gain);
          gain.connect(filter);
          osc.start(now);
          osc.stop(now + padDur + 0.05);
        });
      }

      // Subtle arena bass pulse on quarter notes (show/ppv/menu)
      if (beatInBar % 2 === 0 && (this.mood === 'show' || this.mood === 'ppv' || beatInBar === 0 || beatInBar === 4)) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = this.mood === 'ppv' ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(bassFreq, now);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(this.mood === 'ppv' ? 280 : 210, now);
        const bassDur = beatSec * 0.42;
        gain.gain.setValueAtTime(profile.musicGain * 0.72, now);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + bassDur);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(musicBus);
        osc.start(now);
        osc.stop(now + bassDur + 0.03);
      }

      // Sparse arpeggio pluck on off-beats for menu/show/ppv
      if (this.mood !== 'office' && (beatInBar === 1 || beatInBar === 3 || beatInBar === 5 || beatInBar === 7)) {
        const note = chord[(beatInBar + barIdx) % chord.length];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note * 2, now);
        const arpDur = beatSec * 0.3;
        gain.gain.setValueAtTime(profile.musicGain * 0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + arpDur);
        osc.connect(gain);
        gain.connect(musicBus);
        osc.start(now);
        osc.stop(now + arpDur + 0.02);
      }
    } catch {
      // Ignore transient WebAudio scheduling errors
    }

    this.stepIndex = (this.stepIndex + 1) % (profile.chords.length * 8);
  }
}
