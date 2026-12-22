/**
 * Visual-only deterministic PRNG (Mulberry32).
 * NEVER used by simulation logic; keeps animations/choreography reproducible
 * from a show/wrestler seed without touching the simulation RNG stream.
 */
export function hashVisualSeed(input: string | number): number {
  const str = String(input);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface VisualRng {
  next(): number; // [0, 1)
  range(min: number, max: number): number;
  int(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  chance(probability: number): boolean;
}

export function createVisualRng(seed: string | number): VisualRng {
  let a = hashVisualSeed(seed);
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (min, max) => min + (max - min) * next(),
    int: (min, max) => Math.floor(min + (max - min + 1) * next()),
    pick: (items) => items[Math.floor(next() * items.length) % items.length],
    chance: (probability) => next() < probability,
  };
}
