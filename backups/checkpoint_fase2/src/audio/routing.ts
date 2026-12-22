import type { AudioBusName, AudioBusVolumes } from './buses';
import { clampBusVolume } from './buses';
import type { VisualEventPayload } from '../visual/visualEvents';

export type AudioMood = 'off' | 'menu' | 'office' | 'show' | 'ppv';

export interface MoodProfile {
  mood: AudioMood;
  bpm: number;
  /** Fundamental frequencies in Hz for a 4-bar chord cycle. */
  chords: ReadonlyArray<ReadonlyArray<number>>;
  /** Bass root frequencies in Hz for each bar. */
  bass: ReadonlyArray<number>;
  /** Melodic arpeggio ratios applied to chord notes. */
  musicGain: number;
  /** Target crowd ambience level (0..1) inside the crowd bus. */
  crowdLevel: number;
  /** Filter cutoff (Hz) for the music bus pad warmth. */
  padCutoffHz: number;
}

const MOOD_PROFILES: Record<AudioMood, MoodProfile> = {
  off: {
    mood: 'off',
    bpm: 0,
    chords: [],
    bass: [],
    musicGain: 0,
    crowdLevel: 0,
    padCutoffHz: 400,
  },
  menu: {
    mood: 'menu',
    bpm: 84,
    // Heroic stadium minor -> VI -> III -> VII (A minor broadcast theme)
    chords: [
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66],
    ],
    bass: [110.0, 87.31, 130.81, 98.0],
    musicGain: 0.042,
    crowdLevel: 0.014,
    padCutoffHz: 950,
  },
  office: {
    mood: 'office',
    bpm: 72,
    // Warm restrained underscore for booking/management
    chords: [
      [196.0, 246.94, 293.66],
      [164.81, 196.0, 246.94],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
    bass: [98.0, 82.41, 87.31, 98.0],
    musicGain: 0.026,
    crowdLevel: 0.004,
    padCutoffHz: 720,
  },
  show: {
    mood: 'show',
    bpm: 112,
    // Energetic arena broadcast pulse
    chords: [
      [220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66],
      [174.61, 220.0, 261.63],
      [164.81, 207.65, 246.94],
    ],
    bass: [110.0, 98.0, 87.31, 82.41],
    musicGain: 0.048,
    crowdLevel: 0.028,
    padCutoffHz: 1300,
  },
  ppv: {
    mood: 'ppv',
    bpm: 124,
    // Dramatic big-fight PPV tension
    chords: [
      [146.83, 174.61, 220.0],
      [130.81, 164.81, 196.0],
      [116.54, 146.83, 174.61],
      [138.59, 164.81, 207.65],
    ],
    bass: [73.42, 65.41, 58.27, 69.3],
    musicGain: 0.056,
    crowdLevel: 0.042,
    padCutoffHz: 1550,
  },
};

export function getMoodProfile(mood: AudioMood): MoodProfile {
  return MOOD_PROFILES[mood] ?? MOOD_PROFILES.off;
}

/**
 * Pure linear gain calculation (0..1) for a child bus or master bus.
 * Master bus receives its own scaled level; child buses receive their local level
 * because they already feed into masterBus in the WebAudio graph.
 */
export function computeBusNodeGain(
  bus: AudioBusName,
  volumes: AudioBusVolumes,
  enabled: boolean
): number {
  if (!enabled) return 0;
  const master = clampBusVolume(volumes.master, 80) / 100;
  if (master <= 0) return 0;
  if (bus === 'master') {
    return master;
  }
  return clampBusVolume(volumes[bus], 80) / 100;
}

/**
 * Combined effective output ratio (master * child) useful for tests, UI readouts,
 * and deciding whether to skip allocating WebAudio nodes for silent cues.
 */
export function computeEffectiveBusGain(
  bus: AudioBusName,
  volumes: AudioBusVolumes,
  enabled: boolean
): number {
  if (!enabled) return 0;
  const master = clampBusVolume(volumes.master, 80) / 100;
  if (bus === 'master') return master;
  const child = clampBusVolume(volumes[bus], 80) / 100;
  return Number((master * child).toFixed(4));
}

export interface MoodContext {
  screen?: string | null;
  isPpv?: boolean;
  muted?: boolean;
}

export function resolveMusicMood(ctx: MoodContext): AudioMood {
  if (ctx.muted) return 'off';
  if (!ctx.screen || ctx.screen === 'TITLE_MENU') return 'menu';
  if (ctx.screen === 'SHOW_RESULTS') return ctx.isPpv ? 'ppv' : 'show';
  if (ctx.screen === 'GAME_OVER') return 'off';
  return 'office';
}

export type AudioCueAction =
  | { kind: 'entrance'; intensity: number; cooldownKey: string; cooldownMs: number }
  | { kind: 'impact'; intensity: number; cooldownKey: string; cooldownMs: number }
  | { kind: 'finisher'; heavy: boolean; cooldownKey: string; cooldownMs: number }
  | { kind: 'count'; count: 1 | 2 | 3; cooldownKey: string; cooldownMs: number }
  | { kind: 'title'; cooldownKey: string; cooldownMs: number }
  | { kind: 'contract'; cooldownKey: string; cooldownMs: number }
  | { kind: 'reveal'; isMainEvent: boolean; cooldownKey: string; cooldownMs: number };

/**
 * Maps Phase 3 visual event bus payloads into WebAudio SFX cues with built-in cooldown metadata.
 * Pure function so it can be unit-tested without AudioContext or DOM.
 */
export function mapVisualEventToCue(event: VisualEventPayload): AudioCueAction | null {
  const intensity = Math.max(0.1, Math.min(1, event.intensity ?? 0.7));
  switch (event.type) {
    case 'show:entrance':
      return { kind: 'entrance', intensity, cooldownKey: 'show:entrance', cooldownMs: 420 };
    case 'show:impact':
      return { kind: 'impact', intensity, cooldownKey: 'show:impact', cooldownMs: 140 };
    case 'show:finisher':
      return {
        kind: 'finisher',
        heavy: intensity >= 0.65,
        cooldownKey: 'show:finisher',
        cooldownMs: 360,
      };
    case 'show:count': {
      const parsed = Number(event.label);
      const count: 1 | 2 | 3 = parsed === 3 ? 3 : parsed === 2 ? 2 : 1;
      return { kind: 'count', count, cooldownKey: `show:count:${count}`, cooldownMs: 180 };
    }
    case 'title:celebration':
      return { kind: 'title', cooldownKey: 'title:celebration', cooldownMs: 900 };
    case 'contract:stamp':
      return { kind: 'contract', cooldownKey: 'contract:stamp', cooldownMs: 250 };
    case 'show:reveal':
      return {
        kind: 'reveal',
        isMainEvent: Boolean(event.meta?.isMainEvent),
        cooldownKey: 'show:reveal',
        cooldownMs: 140,
      };
    default:
      return null;
  }
}

/**
 * Throttle guard to prevent rapid visual event bursts from stacking duplicate voices.
 */
export function shouldTriggerCue(
  lastPlayed: Map<string, number>,
  key: string,
  nowMs: number,
  cooldownMs: number
): boolean {
  const prev = lastPlayed.get(key);
  if (prev !== undefined && nowMs - prev < cooldownMs) {
    return false;
  }
  lastPlayed.set(key, nowMs);
  return true;
}
