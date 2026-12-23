import { BookingSlot, RatingBreakdownItem, SegmentOutcome, Wrestler } from '../types/game';
import { findMainEventIndex } from './showPresentation';

/**
 * Documented, capped quality-balance parameters for Phase 5.
 *
 * Design targets:
 * - Passive auto-booking stays mostly within 2.5★–4.0★ and never exceeds 4.30★ over 104 weeks.
 * - An intentionally crafted PPV by an expert GM (rested stars, contrast, style variety,
 *   escalating pacing, and a high-heat feud payoff) can reach 4.60★–5.00★.
 * - No global flat scaling: high raw averages compress softly above `softCeilingStart`,
 *   while documented, individually capped show-craft bonuses reward deliberate booking.
 */
export const QUALITY_BALANCE_CAPS = {
  /** Max bonus a single rivalry contributes to an individual match rating. */
  segmentRivalryCap: 0.5,
  /** Bonus for historic PPV blowoff inside the segment itself (rest lives in feudPayoffBonus). */
  segmentHistoricBlowoffBonus: 0.36,
  /** Bonus for regular PPV rivalry climax inside the segment itself. */
  segmentRegularBlowoffBonus: 0.22,
  /** Raw weighted segment average where diminishing returns begin. */
  softCeilingStart: 3.6,
  /** Compression ratio applied to raw rating above `softCeilingStart`. */
  softCeilingSlope: 0.42,
  /** Maximum pre-craft rating on weekly TV shows after compression. */
  weeklyBaseCap: 4.02,
  /** Maximum pre-craft rating on PPV shows after compression. */
  ppvBaseCap: 4.22,
  /** Show craft bonuses (individual caps). */
  pacingMaxPpv: 0.18,
  pacingMaxWeekly: 0.08,
  feudPayoffMaxPpv: 0.24,
  feudPayoffMaxWeekly: 0.05,
  crowdSynergyMaxPpv: 0.18,
  crowdSynergyMaxWeekly: 0.08,
  styleVarietyMaxPpv: 0.16,
  styleVarietyMaxWeekly: 0.08,
  /** Combined cap for all show-craft bonuses applied together. */
  totalCraftMaxPpv: 0.68,
  totalCraftMaxWeekly: 0.22,
} as const;

export interface ShowCraftBonusInput {
  isPPV: boolean;
  segments: SegmentOutcome[];
  bookingSlots: BookingSlot[];
  rosterBeforeShow: Wrestler[];
  hasHistoricRivalryPayoff: boolean;
  hasPpvRivalryPayoff: boolean;
  maxActiveRivalryHeat: number;
  repeatedMatchCount: number;
  duplicateSegmentCount: number;
  hasDoubleDuty: boolean;
}

export interface ShowCraftBonusResult {
  pacingBonus: number;
  feudPayoffBonus: number;
  crowdSynergyBonus: number;
  styleVarietyBonus: number;
  totalUncapped: number;
  totalCapped: number;
  craftCap: number;
  items: RatingBreakdownItem[];
}

export interface OverallRatingComputationResult {
  rawBaseOverall: number;
  compressedBase: number;
  ceilingCompressionDelta: number;
  craft: ShowCraftBonusResult;
  overallRating: number;
}

/**
 * Caps segment-level rivalry inflation so midcard bouts don't automatically stack
 * near 5.0★ without deliberate card craft.
 */
export function calculateCappedSegmentRivalryBoost(
  heat: number,
  stage: 'chispa' | 'escalada' | 'critica' | 'climax' | 'historica'
): number {
  const safeHeat = Math.max(0, Math.min(100, heat));
  const stageBoost =
    stage === 'historica' || stage === 'climax'
      ? 0.52
      : stage === 'critica'
      ? 0.36
      : stage === 'escalada'
      ? 0.22
      : 0.12;
  const raw = (safeHeat / 100) * 0.34 + stageBoost * 0.32;
  return Number(Math.min(QUALITY_BALANCE_CAPS.segmentRivalryCap, raw).toFixed(2));
}

/**
 * Applies soft diminishing returns above `softCeilingStart` so passive high-OVR rosters
 * cannot brute-force 4.4★+ shows purely through inflated segment averages.
 */
export type ShowQualityTier =
  | 'clasico'
  | 'bueno'
  | 'solido'
  | 'mediocre'
  | 'malo'
  | 'desastroso';

export interface RematchEvaluationInput {
  recentMatchesInWindow: number;
  hasActiveRivalry: boolean;
  rivalryHeat: number;
  isPPV: boolean;
  isTitleMatch: boolean;
  isMainEvent: boolean;
  changedStipulation: boolean;
  hasStoryArc: boolean;
}

export interface RematchEvaluationResult {
  ratingDelta: number;
  countsAsExcessive: boolean;
  highlight: string | null;
}

/**
 * Narrative-aware rematch evaluation (§2):
 * - Rewards justified rivalry rematches, title defenses, story arcs, and stipulation changes
 *   instead of blindly punishing recurring feud matches.
 * - Softens unmotivated repetition penalties so bad repetition still matters without wrecking ratings.
 */
export function evaluateRematchPenalty(input: RematchEvaluationInput): RematchEvaluationResult {
  const count = Math.max(0, Math.floor(input.recentMatchesInWindow));
  if (count === 0) {
    return { ratingDelta: 0, countsAsExcessive: false, highlight: null };
  }

  const hotRivalry = input.hasActiveRivalry && input.rivalryHeat >= 60;
  const warmRivalry = input.hasActiveRivalry && input.rivalryHeat >= 35;
  const highStakes = input.isPPV || input.isTitleMatch || input.isMainEvent || input.hasStoryArc;

  if (count === 1) {
    if (hotRivalry || (warmRivalry && (highStakes || input.changedStipulation))) {
      return { ratingDelta: 0, countsAsExcessive: false, highlight: null };
    }
    if (input.changedStipulation || input.isTitleMatch || input.hasStoryArc) {
      return { ratingDelta: 0, countsAsExcessive: false, highlight: null };
    }
    if (warmRivalry) {
      return {
        ratingDelta: -0.04,
        countsAsExcessive: false,
        highlight: 'Revancha en desarrollo de rivalidad (-0.04★)',
      };
    }
    return {
      ratingDelta: -0.08,
      countsAsExcessive: true,
      highlight: 'Revancha inmediata sin suficiente construcción (-0.08★)',
    };
  }

  // count >= 2 (3rd+ meeting in short window)
  if (hotRivalry && (input.changedStipulation || input.isPPV || input.hasStoryArc)) {
    return {
      ratingDelta: -0.06,
      countsAsExcessive: false,
      highlight: 'Tercer capítulo de rivalidad candente (-0.06★ fatiga mínima)',
    };
  }
  if (input.hasActiveRivalry) {
    return {
      ratingDelta: -0.12,
      countsAsExcessive: true,
      highlight: 'Cruce repetido dentro de rivalidad sin giro nuevo (-0.12★)',
    };
  }
  return {
    ratingDelta: -0.22,
    countsAsExcessive: true,
    highlight: 'Cruce repetido en exceso sin justificación narrativa (-0.22★)',
  };
}

/**
 * Classifies overall show rating into clear proportional consequence tiers (§2).
 */
export function classifyShowQualityTier(overallRating: number): ShowQualityTier {
  if (overallRating >= 4.25) return 'clasico';
  if (overallRating >= 3.4) return 'bueno';
  if (overallRating >= 2.6) return 'solido';
  if (overallRating >= 2.15) return 'mediocre';
  if (overallRating >= 1.65) return 'malo';
  return 'desastroso';
}

export function applyQualityCeilingCurve(rawBaseOverall: number, isPPV: boolean): number {
  const start = QUALITY_BALANCE_CAPS.softCeilingStart;
  const slope = QUALITY_BALANCE_CAPS.softCeilingSlope;
  const cap = isPPV ? QUALITY_BALANCE_CAPS.ppvBaseCap : QUALITY_BALANCE_CAPS.weeklyBaseCap;
  if (rawBaseOverall <= start) return rawBaseOverall;
  return Math.min(cap, start + (rawBaseOverall - start) * slope);
}

/**
 * Computes the 4 documented, individually capped show-craft bonuses:
 * 1. Ritmo del show (pacingBonus): hot opener + balanced rhythm + elevated main event.
 * 2. Feudo con pago final (feudPayoffBonus): PPV climax / historic blowoff resolution.
 * 3. Sinergia de público (crowdSynergyBonus): Face/Heel contrast, rested roster, fresh card.
 * 4. Variedad de estilos (styleVarietyBonus): distinct wrestling styles across combat slots.
 */
export function evaluateShowCraftBonuses(input: ShowCraftBonusInput): ShowCraftBonusResult {
  const { isPPV, segments, bookingSlots, rosterBeforeShow } = input;
  const combats = segments.filter((s) => s.category === 'combate');
  const rosterById = new Map(rosterBeforeShow.map((w) => [w.id, w]));
  const rosterByName = new Map(rosterBeforeShow.map((w) => [w.name, w]));
  const isCardRepetitive = input.duplicateSegmentCount >= 2;

  // 1. Ritmo del show (pacing)
  let pacing = 0;
  if (segments.length >= 4 && combats.length >= 2) {
    const opener = segments[0];
    const mainEventIdx = findMainEventIndex(segments);
    const mainEvent = segments[mainEventIdx >= 0 ? mainEventIdx : segments.length - 1];
    const otherSegments = segments.filter((_, idx) => idx !== mainEventIdx);
    const meanOther =
      otherSegments.reduce((sum, s) => sum + s.starRating, 0) /
      Math.max(1, otherSegments.length);
    const hasPromoBreather = segments.some((s) => s.category === 'segmento');
    const isMainEventStrongest = mainEvent.starRating >= meanOther + 0.25 && mainEvent.starRating >= 4.0;
    const isOpenerHot = opener.starRating >= 3.45;
    if (isOpenerHot) pacing += isPPV ? 0.05 : 0.03;
    if (isMainEventStrongest) pacing += isPPV ? 0.08 : 0.03;
    if (hasPromoBreather && combats.length >= 3 && !isCardRepetitive) pacing += isPPV ? 0.05 : 0.02;
  }
  const maxPacing = isCardRepetitive
    ? 0.06
    : isPPV
    ? QUALITY_BALANCE_CAPS.pacingMaxPpv
    : QUALITY_BALANCE_CAPS.pacingMaxWeekly;
  const pacingBonus = Number(Math.min(maxPacing, pacing).toFixed(2));

  // 2. Feudo con pago final (feud payoff)
  let feudPayoff = 0;
  if (isPPV) {
    if (input.hasHistoricRivalryPayoff && !isCardRepetitive) {
      feudPayoff = QUALITY_BALANCE_CAPS.feudPayoffMaxPpv;
    } else if (input.hasHistoricRivalryPayoff) {
      feudPayoff = 0.14;
    } else if (input.hasPpvRivalryPayoff) {
      feudPayoff = isCardRepetitive ? 0.08 : 0.14;
    } else if (input.maxActiveRivalryHeat >= 75) {
      feudPayoff = 0.06;
    }
  } else if (input.maxActiveRivalryHeat >= 80) {
    feudPayoff = QUALITY_BALANCE_CAPS.feudPayoffMaxWeekly;
  }
  const feudPayoffBonus = Number(
    Math.min(
      isPPV ? QUALITY_BALANCE_CAPS.feudPayoffMaxPpv : QUALITY_BALANCE_CAPS.feudPayoffMaxWeekly,
      feudPayoff
    ).toFixed(2)
  );

  // 3. Sinergia de público (contrast + rested crowd-ready stars + no spam/double duty)
  let contrastMatches = 0;
  let totalCheckedMatches = 0;
  let fatiguedParticipants = 0;
  let totalParticipants = 0;
  let highMomentumParticipants = 0;

  for (const seg of combats) {
    const wrestlers = seg.participants
      .map((name) => rosterByName.get(name))
      .filter((w): w is Wrestler => Boolean(w));
    if (wrestlers.length >= 2) {
      totalCheckedMatches += 1;
      const aligns = new Set(wrestlers.map((w) => w.alignment));
      if (aligns.size > 1) contrastMatches += 1;
    }
    for (const w of wrestlers) {
      totalParticipants += 1;
      if (w.stamina < 55) fatiguedParticipants += 1;
      if (w.momentum >= 72) highMomentumParticipants += 1;
    }
  }

  let crowdSynergy = 0;
  const contrastRatio = totalCheckedMatches > 0 ? contrastMatches / totalCheckedMatches : 0;
  const momentumRatio = totalParticipants > 0 ? highMomentumParticipants / totalParticipants : 0;
  if (
    totalCheckedMatches >= 2 &&
    fatiguedParticipants === 0 &&
    !input.hasDoubleDuty &&
    input.repeatedMatchCount === 0 &&
    !isCardRepetitive
  ) {
    if (contrastRatio >= 0.75) crowdSynergy += isPPV ? 0.09 : 0.04;
    else if (contrastRatio >= 0.5) crowdSynergy += isPPV ? 0.04 : 0.02;

    if (momentumRatio >= 0.5) crowdSynergy += isPPV ? 0.09 : 0.04;
    else if (momentumRatio >= 0.3) crowdSynergy += isPPV ? 0.04 : 0.02;
  } else if (
    totalCheckedMatches >= 2 &&
    contrastRatio >= 0.75 &&
    fatiguedParticipants <= 1 &&
    !isCardRepetitive
  ) {
    crowdSynergy += isPPV ? 0.04 : 0.02;
  }
  const crowdSynergyBonus = Number(
    Math.min(
      isPPV ? QUALITY_BALANCE_CAPS.crowdSynergyMaxPpv : QUALITY_BALANCE_CAPS.crowdSynergyMaxWeekly,
      crowdSynergy
    ).toFixed(2)
  );

  // 4. Variedad de estilos (distinct styles across booked combat slots)
  const stylesUsed = new Set<string>();
  for (const slot of bookingSlots) {
    if (slot.category !== 'combate') continue;
    for (const id of [slot.wrestlerAId, slot.wrestlerBId, slot.wrestlerCId, slot.wrestlerDId]) {
      if (!id) continue;
      const w = rosterById.get(id);
      if (w) stylesUsed.add(w.style);
    }
  }
  let styleVariety = 0;
  if (stylesUsed.size >= 5) styleVariety = isPPV ? 0.16 : 0.08;
  else if (stylesUsed.size === 4) styleVariety = isPPV ? 0.11 : 0.05;
  else if (stylesUsed.size === 3) styleVariety = isPPV ? 0.05 : 0.02;
  const styleVarietyBonus = Number(
    Math.min(
      isPPV ? QUALITY_BALANCE_CAPS.styleVarietyMaxPpv : QUALITY_BALANCE_CAPS.styleVarietyMaxWeekly,
      styleVariety
    ).toFixed(2)
  );

  const totalUncapped = Number(
    (pacingBonus + feudPayoffBonus + crowdSynergyBonus + styleVarietyBonus).toFixed(2)
  );
  const craftCap = isPPV
    ? QUALITY_BALANCE_CAPS.totalCraftMaxPpv
    : QUALITY_BALANCE_CAPS.totalCraftMaxWeekly;
  const totalCapped = Number(Math.min(craftCap, totalUncapped).toFixed(2));

  const items: RatingBreakdownItem[] = [];
  if (pacingBonus > 0) {
    items.push({ label: 'Ritmo del show', delta: pacingBonus, kind: 'bonus' });
  }
  if (feudPayoffBonus > 0) {
    items.push({ label: 'Feudo con pago final', delta: feudPayoffBonus, kind: 'bonus' });
  }
  if (crowdSynergyBonus > 0) {
    items.push({ label: 'Sinergia de público', delta: crowdSynergyBonus, kind: 'bonus' });
  }
  if (styleVarietyBonus > 0) {
    items.push({ label: 'Variedad de estilos', delta: styleVarietyBonus, kind: 'bonus' });
  }
  const capTrim = Number((totalCapped - totalUncapped).toFixed(2));
  if (capTrim < -0.005) {
    items.push({ label: 'Tope combinado de oficio', delta: capTrim, kind: 'penalty' });
  }

  return {
    pacingBonus,
    feudPayoffBonus,
    crowdSynergyBonus,
    styleVarietyBonus,
    totalUncapped,
    totalCapped,
    craftCap,
    items,
  };
}

/**
 * Single source of truth for computing final overall show rating with:
 * soft ceiling compression + capped craft bonuses + existing card modifiers.
 */
export function computeBalancedOverallRating(params: {
  rawBaseOverall: number;
  isPPV: boolean;
  craft: ShowCraftBonusResult;
  diversityBonus: number;
  repetitionPenalty: number;
  fundraisingAbusePenalty: number;
  nextShowRatingMod: number;
  collabBonus: number;
}): OverallRatingComputationResult {
  const compressedBase = Number(
    applyQualityCeilingCurve(params.rawBaseOverall, params.isPPV).toFixed(2)
  );
  const ceilingCompressionDelta = Number((compressedBase - params.rawBaseOverall).toFixed(2));
  const rawFinal =
    compressedBase +
    params.craft.totalCapped +
    params.diversityBonus +
    params.repetitionPenalty +
    params.fundraisingAbusePenalty +
    params.nextShowRatingMod +
    params.collabBonus;

  const overallRating = Number(Math.max(0.75, Math.min(5.0, rawFinal)).toFixed(2));
  return {
    rawBaseOverall: Number(params.rawBaseOverall.toFixed(2)),
    compressedBase,
    ceilingCompressionDelta,
    craft: params.craft,
    overallRating,
  };
}
