import { useEffect, useMemo, useState } from 'react';

export type VisualQualityMode = 'auto' | 'high' | 'medium' | 'low' | 'minimal';
export type ResolvedVisualQuality = 'high' | 'medium' | 'low' | 'minimal';

export interface VisualQualityCapabilities {
  level: ResolvedVisualQuality;
  labelKey: string;
  particles: boolean;
  maxParticles: number;
  arenaParallax: boolean;
  cardTilt3d: boolean;
  beltShimmer: boolean;
  ropeTransition: boolean;
  animatedCounters: boolean;
  ambientLights: boolean;
  flashEffects: boolean;
  fpsTarget: number;
}

export const QUALITY_MATRIX: Record<ResolvedVisualQuality, VisualQualityCapabilities> = {
  high: {
    level: 'high',
    labelKey: 'settings.visualQuality.high',
    particles: true,
    maxParticles: 110,
    arenaParallax: true,
    cardTilt3d: true,
    beltShimmer: true,
    ropeTransition: true,
    animatedCounters: true,
    ambientLights: true,
    flashEffects: true,
    fpsTarget: 60,
  },
  medium: {
    level: 'medium',
    labelKey: 'settings.visualQuality.medium',
    particles: true,
    maxParticles: 55,
    arenaParallax: true,
    cardTilt3d: false,
    beltShimmer: true,
    ropeTransition: true,
    animatedCounters: true,
    ambientLights: true,
    flashEffects: true,
    fpsTarget: 45,
  },
  low: {
    level: 'low',
    labelKey: 'settings.visualQuality.low',
    particles: false,
    maxParticles: 0,
    arenaParallax: false,
    cardTilt3d: false,
    beltShimmer: false,
    ropeTransition: false,
    animatedCounters: true,
    ambientLights: false,
    flashEffects: false,
    fpsTarget: 30,
  },
  minimal: {
    level: 'minimal',
    labelKey: 'settings.visualQuality.minimal',
    particles: false,
    maxParticles: 0,
    arenaParallax: false,
    cardTilt3d: false,
    beltShimmer: false,
    ropeTransition: false,
    animatedCounters: false,
    ambientLights: false,
    flashEffects: false,
    fpsTarget: 30,
  },
};

const ORDER_DESC: ResolvedVisualQuality[] = ['high', 'medium', 'low', 'minimal'];

export interface FpsMonitorState {
  currentLevel: ResolvedVisualQuality;
  lowFpsDurationMs: number;
  highFpsDurationMs: number;
  lastFps: number;
}

/**
 * Pure adaptive quality step function (unit-testable).
 * - Drops one tier if FPS stays < 40 for >= 2000ms.
 * - Upgrades cautiously if FPS stays >= 57 for >= 6000ms.
 */
export function stepAdaptiveQuality(
  state: FpsMonitorState,
  sampleFps: number,
  deltaMs: number
): FpsMonitorState {
  const clampedDelta = Math.max(0, Math.min(2000, deltaMs));
  const idx = ORDER_DESC.indexOf(state.currentLevel);
  if (idx === -1) return state;

  let lowMs = sampleFps < 40 ? state.lowFpsDurationMs + clampedDelta : 0;
  let highMs = sampleFps >= 57 ? state.highFpsDurationMs + clampedDelta : 0;
  let nextLevel: ResolvedVisualQuality = state.currentLevel;

  if (lowMs >= 2000 && idx < ORDER_DESC.length - 1) {
    nextLevel = ORDER_DESC[idx + 1];
    lowMs = 0;
    highMs = 0;
  } else if (highMs >= 6000 && idx > 0) {
    nextLevel = ORDER_DESC[idx - 1];
    lowMs = 0;
    highMs = 0;
  }

  return {
    currentLevel: nextLevel,
    lowFpsDurationMs: lowMs,
    highFpsDurationMs: highMs,
    lastFps: Math.round(sampleFps),
  };
}

export function resolveQualityCapabilities(
  mode: VisualQualityMode,
  autoLevel: ResolvedVisualQuality,
  reduceMotion: boolean,
  reduceFlashes: boolean
): VisualQualityCapabilities {
  const baseLevel: ResolvedVisualQuality = reduceMotion
    ? 'minimal'
    : mode === 'auto'
    ? autoLevel
    : mode;
  const base = QUALITY_MATRIX[baseLevel];
  if (!reduceFlashes) return base;
  return { ...base, flashEffects: false };
}

export function useVisualQuality(
  mode: VisualQualityMode,
  reduceMotion: boolean,
  reduceFlashes: boolean
): VisualQualityCapabilities & { currentFps: number } {
  const [monitor, setMonitor] = useState<FpsMonitorState>({
    currentLevel: 'high',
    lowFpsDurationMs: 0,
    highFpsDurationMs: 0,
    lastFps: 60,
  });

  useEffect(() => {
    if (mode !== 'auto' || reduceMotion || typeof window === 'undefined') return;
    let rafId = 0;
    let lastTs = performance.now();
    let windowFrames = 0;
    let windowStart = lastTs;

    const tick = (now: number) => {
      if (document.visibilityState === 'hidden') {
        lastTs = now;
        windowStart = now;
        windowFrames = 0;
        rafId = requestAnimationFrame(tick);
        return;
      }
      windowFrames++;
      const elapsed = now - windowStart;
      if (elapsed >= 500) {
        const fps = (windowFrames * 1000) / Math.max(1, elapsed);
        setMonitor((prev) => stepAdaptiveQuality(prev, fps, elapsed));
        windowFrames = 0;
        windowStart = now;
      }
      lastTs = now;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, reduceMotion]);

  const caps = useMemo(
    () => resolveQualityCapabilities(mode, monitor.currentLevel, reduceMotion, reduceFlashes),
    [mode, monitor.currentLevel, reduceMotion, reduceFlashes]
  );

  return { ...caps, currentFps: monitor.lastFps };
}
