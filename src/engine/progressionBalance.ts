import type { Wrestler } from '../types/game';

export interface DevelopmentContext {
  prestige: number;
  trainingLevel?: number;
  academyLevel?: number;
  age: number;
  currentOvr: number;
  potential: number;
}

export interface DevelopmentMultiplierBreakdown {
  prestigeFactor: number;
  facilityBonus: number;
  infraMultiplier: number;
  ageMultiplier: number;
  headroomMultiplier: number;
  multiplier: number;
  tierLabel: 'Pequeña' | 'Regional' | 'Consolidada' | 'Élite';
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Pure progression multiplier shared across player training, post-match growth,
 * rival AI development, and annual age ticks.
 *
 * - Small companies (low prestige, L1 facilities) take noticeably longer to forge stars.
 * - Upgrading Training & Academy facilities lets small promotions close the gap.
 * - Diminishing returns near potential ceiling prevent instant 99-OVR inflation.
 */
export function computeDevelopmentMultiplier(
  ctx: DevelopmentContext
): DevelopmentMultiplierBreakdown {
  const prestige = clamp(ctx.prestige, 15, 100);
  const trainingLevel = clamp(ctx.trainingLevel ?? 1, 1, 5);
  const academyLevel = clamp(ctx.academyLevel ?? 1, 1, 5);

  const prestigeFactor = 0.24 + (prestige / 100) * 0.62;
  const facilityBonus = (trainingLevel - 1) * 0.14 + (academyLevel - 1) * 0.08;
  const infraMultiplier = clamp(prestigeFactor + facilityBonus, 0.36, 1.28);

  const ageMultiplier =
    ctx.age <= 22
      ? 1.12
      : ctx.age <= 25
      ? 1.0
      : ctx.age <= 29
      ? 0.78
      : ctx.age <= 33
      ? 0.48
      : 0.24;

  const headroom = ctx.potential - ctx.currentOvr;
  const headroomMultiplier =
    headroom >= 10 ? 1.0 : headroom >= 5 ? 0.72 : headroom >= 1 ? 0.42 : 0.16;

  const multiplier = Number(
    clamp(infraMultiplier * ageMultiplier * headroomMultiplier, 0.12, 1.32).toFixed(2)
  );

  const tierLabel: DevelopmentMultiplierBreakdown['tierLabel'] =
    prestige >= 77
      ? 'Élite'
      : prestige >= 62
      ? 'Consolidada'
      : prestige >= 46
      ? 'Regional'
      : 'Pequeña';

  return {
    prestigeFactor: Number(prestigeFactor.toFixed(2)),
    facilityBonus: Number(facilityBonus.toFixed(2)),
    infraMultiplier: Number(infraMultiplier.toFixed(2)),
    ageMultiplier,
    headroomMultiplier,
    multiplier,
    tierLabel,
  };
}

/**
 * Balanced per-session training step before clamping to 99.
 * Scales smoothly by attribute band AND company development multiplier.
 */
export function getBalancedStatTrainingStep(
  value: number,
  kind: 'primary' | 'mic',
  ctx?: DevelopmentContext
): number {
  if (value >= 99) return 0;

  let baseStep: number;
  if (value >= 96) baseStep = kind === 'mic' ? 0.2 : 0.22;
  else if (value >= 92) baseStep = kind === 'mic' ? 0.3 : 0.35;
  else if (value >= 86) baseStep = kind === 'mic' ? 0.45 : 0.52;
  else if (value >= 80) baseStep = kind === 'mic' ? 0.65 : 0.78;
  else if (value >= 72) baseStep = kind === 'mic' ? 0.85 : 1.05;
  else baseStep = kind === 'mic' ? 1.05 : 1.35;

  if (!ctx) return Number(baseStep.toFixed(2));
  const { multiplier } = computeDevelopmentMultiplier(ctx);
  return Number(clamp(baseStep * multiplier, 0.08, 1.85).toFixed(2));
}

/**
 * Probability (0..1) of gaining +1 in-ring skill from a single match.
 * Replaces guaranteed +1 per win so young prospects grow naturally over seasons
 * rather than peaking in a few weeks, while bigger stages accelerate development.
 */
export function getPostMatchGrowthChance(input: {
  prestige: number;
  trainingLevel?: number;
  academyLevel?: number;
  age: number;
  currentOvr: number;
  potential: number;
  starRating: number;
  isWinner: boolean;
  isMainEvent?: boolean;
  opponentHigherOvr?: boolean;
}): number {
  if (input.currentOvr >= input.potential) return 0;

  const isClassic = input.starRating >= 4.05;
  const isGreat = input.starRating >= 3.7;
  if (!input.isWinner && !isClassic && !isGreat) return 0;
  if (input.isWinner && input.starRating < 3.15) return 0;
  if (input.age > 34 && !isClassic) return 0;

  const dev = computeDevelopmentMultiplier({
    prestige: input.prestige,
    trainingLevel: input.trainingLevel,
    academyLevel: input.academyLevel,
    age: input.age,
    currentOvr: input.currentOvr,
    potential: input.potential,
  });

  let baseChance = 0;
  if (input.isWinner) {
    baseChance = input.starRating >= 4.0 ? 0.42 : input.starRating >= 3.6 ? 0.3 : 0.2;
  } else if (isClassic) {
    baseChance = 0.34;
  } else if (isGreat && (input.age <= 28 || input.opponentHigherOvr)) {
    baseChance = 0.2;
  }

  if (input.isMainEvent) baseChance += 0.08;
  if (input.opponentHigherOvr) baseChance += 0.06;

  return Number(clamp(baseChance * dev.multiplier, 0, 0.72).toFixed(3));
}

/**
 * Annual progression deltas scaled by company prestige, academy level, and age.
 */
export function getAnnualGrowthDelta(input: {
  age: number;
  prestige: number;
  academyLevel?: number;
  currentOvr: number;
  potential: number;
  isJuvenilFocus?: boolean;
}): { skill: number; mic: number; pop: number } {
  if (input.age >= 35 || input.currentOvr >= input.potential) {
    return { skill: 0, mic: 0, pop: 0 };
  }
  const academy = input.academyLevel ?? 1;
  const strongInfra = input.prestige >= 74 || academy >= 3 || Boolean(input.isJuvenilFocus);
  const modestInfra = input.prestige >= 54 || academy >= 2;

  if (input.age <= 25) {
    return {
      skill: strongInfra ? 2 : modestInfra ? 1 : 1,
      mic: strongInfra ? 1 : 0,
      pop: strongInfra ? 2 : modestInfra ? 1 : 0,
    };
  }
  if (input.age <= 33) {
    return {
      skill: strongInfra ? 1 : 0,
      mic: modestInfra ? 1 : 0,
      pop: strongInfra ? 1 : 0,
    };
  }
  return { skill: 0, mic: 0, pop: 0 };
}

export interface StarRetentionPressureResult {
  penalty: number;
  outgrown: boolean;
  ambitionGap: number;
  reason?: string;
}

/**
 * Calculates how hard it is for a smaller company to retain a breakout star
 * against the pull of bigger, richer promotions.
 */
export function getStarRetentionPressure(input: {
  wrestler: Pick<Wrestler, 'ovr' | 'popularity' | 'tier' | 'motivation' | 'psychology' | 'titlesHeld' | 'titleHeld'>;
  targetPrestige: number;
}): StarRetentionPressureResult {
  const ovr = input.wrestler.ovr ?? 70;
  const isBreakout =
    ovr >= 76 || input.wrestler.popularity >= 76 || input.wrestler.tier === 'Estelar';
  if (!isBreakout || input.targetPrestige >= 64) {
    return { penalty: 0, outgrown: false, ambitionGap: 0 };
  }

  const ceilingForPrestige = input.targetPrestige + 16;
  const ambitionGap = Math.max(0, Math.max(ovr, input.wrestler.popularity) - ceilingForPrestige);
  if (ambitionGap <= 0 && input.targetPrestige >= 52) {
    return { penalty: 0, outgrown: false, ambitionGap: 0 };
  }

  const holdsTitle = Boolean(
    (input.wrestler.titlesHeld?.length ?? 0) > 0 || input.wrestler.titleHeld
  );
  const loyaltyRelief =
    input.wrestler.motivation === 'Lealtad'
      ? 6
      : (input.wrestler.psychology?.loyalty ?? 55) >= 78
      ? 4
      : 0;
  const titleRelief = holdsTitle ? 3 : 0;

  const rawPenalty =
    5 +
    Math.min(18, Math.round(ambitionGap * 0.72)) +
    Math.round(((input.wrestler.psychology?.ambition ?? 60) - 55) * 0.14);
  const penalty = Math.max(0, rawPenalty - loyaltyRelief - titleRelief);
  const outgrown = ambitionGap >= 6 || input.targetPrestige < 50;

  return {
    penalty,
    outgrown,
    ambitionGap,
    reason: outgrown
      ? `Ha superado la vitrina de tu empresa (Prestigio ${input.targetPrestige}/100): retenerlo frente a gigantes exige gran prima salarial, rol estelar o cláusula de salida.`
      : undefined,
  };
}
