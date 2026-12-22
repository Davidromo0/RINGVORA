/**
 * Centralized motion tokens & presets (transform + opacity only).
 * Micro-interactions: 120–220ms; transitions: 250–400ms.
 * Stagger capped at the first 12 elements to keep lists crisp and fast.
 */
export const MAX_STAGGER_ITEMS = 12;

export const MOTION_DURATION = {
  micro: 0.16,
  fast: 0.2,
  panel: 0.28,
  page: 0.34,
  emphasis: 0.4,
  counter: 0.55,
} as const;

export const MOTION_EASE = {
  settle: [0.16, 1, 0.3, 1] as const,
  snap: [0.2, 0.85, 0.25, 1] as const,
  exit: [0.4, 0, 1, 1] as const,
};

export const MOTION_SPRING = {
  pop: { type: 'spring' as const, stiffness: 460, damping: 30, mass: 0.7 },
  panel: { type: 'spring' as const, stiffness: 320, damping: 30, mass: 0.9 },
  stamp: { type: 'spring' as const, stiffness: 520, damping: 24, mass: 0.6 },
};

export function staggerDelayFor(index: number, stepSeconds = 0.032): number {
  if (index < 0) return 0;
  return Math.min(index, MAX_STAGGER_ITEMS) * stepSeconds;
}

export const MOTION_PRESETS = {
  pop: {
    initial: { opacity: 0, scale: 0.94 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.96 },
    transition: MOTION_SPRING.pop,
  },
  slideUp: {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 8 },
    transition: { duration: MOTION_DURATION.panel, ease: MOTION_EASE.settle },
  },
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.settle },
  },
  stagger: (index: number) => ({
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: MOTION_DURATION.panel,
      delay: staggerDelayFor(index),
      ease: MOTION_EASE.settle,
    },
  }),
  tick: {
    durationMs: 520,
    ease: (t: number) => 1 - Math.pow(1 - t, 3),
  },
  shake: {
    keyframesClass: 'rs-anim-shake',
    durationMs: 360,
  },
  pulse: {
    keyframesClass: 'rs-anim-pulse-gold',
    durationMs: 1800,
  },
  flash: {
    keyframesClass: 'rs-anim-flash',
    durationMs: 280,
  },
  shimmer: {
    keyframesClass: 'rs-belt-shimmer',
    durationMs: 2600,
  },
} as const;
