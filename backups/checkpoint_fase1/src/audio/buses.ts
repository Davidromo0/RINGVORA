export type AudioBusName = 'master' | 'music' | 'sfx' | 'crowd' | 'ui';

export interface AudioBusVolumes {
  master: number; // 0..100
  music: number;  // 0..100
  sfx: number;    // 0..100
  crowd: number;  // 0..100
  ui: number;     // 0..100
}

export const DEFAULT_AUDIO_BUS_VOLUMES: AudioBusVolumes = {
  master: 80,
  music: 55,
  sfx: 85,
  crowd: 75,
  ui: 70,
};

export function clampBusVolume(value: number, fallback = 80): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function normalizeAudioBusVolumes(
  input?: Partial<AudioBusVolumes>,
  masterFallback?: number
): AudioBusVolumes {
  const master = clampBusVolume(
    typeof input?.master === 'number'
      ? input.master
      : typeof masterFallback === 'number'
      ? masterFallback
      : DEFAULT_AUDIO_BUS_VOLUMES.master,
    DEFAULT_AUDIO_BUS_VOLUMES.master
  );
  return {
    master,
    music: clampBusVolume(input?.music ?? DEFAULT_AUDIO_BUS_VOLUMES.music, DEFAULT_AUDIO_BUS_VOLUMES.music),
    sfx: clampBusVolume(input?.sfx ?? DEFAULT_AUDIO_BUS_VOLUMES.sfx, DEFAULT_AUDIO_BUS_VOLUMES.sfx),
    crowd: clampBusVolume(input?.crowd ?? DEFAULT_AUDIO_BUS_VOLUMES.crowd, DEFAULT_AUDIO_BUS_VOLUMES.crowd),
    ui: clampBusVolume(input?.ui ?? DEFAULT_AUDIO_BUS_VOLUMES.ui, DEFAULT_AUDIO_BUS_VOLUMES.ui),
  };
}
