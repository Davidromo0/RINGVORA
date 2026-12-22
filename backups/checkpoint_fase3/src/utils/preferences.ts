import {
  DEFAULT_AUDIO_BUS_VOLUMES,
  normalizeAudioBusVolumes,
  type AudioBusVolumes,
} from '../audio/buses';
import type { VisualQualityMode } from '../visual/quality';

export type RulesComplexity = 'simple' | 'standard' | 'expert';

export interface UiPreferences {
  tutorialCompleted: boolean;
  hintsEnabled: boolean;
  textSize: 'normal' | 'large';
  reduceMotion: boolean;
  reduceFlashes: boolean;
  visualQuality: VisualQualityMode;
  soundVolume: number; // 0..100 (legacy master mirror)
  audioVolumes: AudioBusVolumes;
  localAnalyticsOptIn: boolean;
  locale: 'es' | 'en';
  rulesComplexity: RulesComplexity;
}

const PREFS_KEY = 'ringside_gm_ui_prefs_v1';

export const DEFAULT_PREFS: UiPreferences = {
  tutorialCompleted: false,
  hintsEnabled: true,
  textSize: 'normal',
  reduceMotion: false,
  reduceFlashes: false,
  visualQuality: 'auto',
  soundVolume: 80,
  audioVolumes: { ...DEFAULT_AUDIO_BUS_VOLUMES },
  localAnalyticsOptIn: false,
  locale: 'es',
  rulesComplexity: 'standard',
};

function parseVisualQuality(raw: unknown): VisualQualityMode {
  if (raw === 'high' || raw === 'medium' || raw === 'low' || raw === 'minimal' || raw === 'auto') {
    return raw;
  }
  return 'auto';
}

export function loadUiPreferences(): UiPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS, audioVolumes: { ...DEFAULT_AUDIO_BUS_VOLUMES } };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS, audioVolumes: { ...DEFAULT_AUDIO_BUS_VOLUMES } };
    const parsed = JSON.parse(raw) as Partial<UiPreferences>;
    const rulesComplexity: RulesComplexity =
      parsed.rulesComplexity === 'simple' || parsed.rulesComplexity === 'expert'
        ? parsed.rulesComplexity
        : 'standard';
    const soundVolume =
      typeof parsed.soundVolume === 'number'
        ? Math.max(0, Math.min(100, Math.round(parsed.soundVolume)))
        : DEFAULT_PREFS.soundVolume;
    const audioVolumes = normalizeAudioBusVolumes(parsed.audioVolumes, soundVolume);
    return {
      tutorialCompleted: Boolean(parsed.tutorialCompleted),
      hintsEnabled: parsed.hintsEnabled !== undefined ? Boolean(parsed.hintsEnabled) : true,
      textSize: parsed.textSize === 'large' ? 'large' : 'normal',
      reduceMotion: Boolean(parsed.reduceMotion),
      reduceFlashes: Boolean(parsed.reduceFlashes),
      visualQuality: parseVisualQuality(parsed.visualQuality),
      soundVolume: audioVolumes.master,
      audioVolumes,
      localAnalyticsOptIn: Boolean(parsed.localAnalyticsOptIn),
      locale: parsed.locale === 'en' ? 'en' : 'es',
      rulesComplexity,
    };
  } catch {
    return { ...DEFAULT_PREFS, audioVolumes: { ...DEFAULT_AUDIO_BUS_VOLUMES } };
  }
}

export function saveUiPreferences(prefs: UiPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors for tiny UI prefs
  }
}

export function applyDocumentPreferences(prefs: UiPreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('reduce-motion', prefs.reduceMotion);
  root.classList.toggle('reduce-flashes', prefs.reduceFlashes);
  root.classList.toggle('text-scale-large', prefs.textSize === 'large');
  root.classList.remove('quality-high', 'quality-medium', 'quality-low', 'quality-minimal');
  const resolved = prefs.reduceMotion
    ? 'minimal'
    : prefs.visualQuality === 'auto'
    ? 'high'
    : prefs.visualQuality;
  root.classList.add(`quality-${resolved}`);
  root.lang = prefs.locale;
}
