import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_LEAGUES } from '../data/brands';
import { createInitialCareer } from '../app/createInitialCareer';
import { createSeededRandom, setEngineRandom } from '../data/wrestlerFactory';
import { BookingSlot, CareerState, MatchType, SegmentOutcome, Wrestler } from '../types/game';
import {
  QUALITY_BALANCE_CAPS,
  applyQualityCeilingCurve,
  calculateCappedSegmentRivalryBoost,
  classifyShowQualityTier,
  computeBalancedOverallRating,
  evaluateRematchPenalty,
  evaluateShowCraftBonuses,
} from './showQualityBalance';
import {
  buildAutoBookedSlots,
  createEmptyBookingSlots,
  getStyleSynergyBonus,
  simulateWeekShow,
} from './simulator';
import { isSeasonFinaleWeek } from './specialEvents';

function buildOptimalPpvBooking(state: CareerState): BookingSlot[] {
  const mainBelt = state.championships[0];
  const champ = state.roster.find((w) => w.id === mainBelt?.holderId) ?? state.roster[0];
  const challenger = [...state.roster]
    .filter((w) => w.id !== champ.id && w.gender === champ.gender && w.alignment !== champ.alignment)
    .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))[0];

  const slots = createEmptyBookingSlots(true);
  const used = new Set<string>([champ.id, challenger.id]);
  const healthy = [...state.roster]
    .filter((w) => !used.has(w.id))
    .sort((a, b) => b.skill + b.popularity + b.charisma - (a.skill + a.popularity + a.charisma));

  const pickPair = (preferStyles: string[]) => {
    const pool = healthy.filter((w) => !used.has(w.id));
    let best: { a: Wrestler; b: Wrestler; score: number } | null = null;
    for (let i = 0; i < Math.min(pool.length, 14); i++) {
      for (let j = i + 1; j < Math.min(pool.length, 18); j++) {
        const a = pool[i];
        const b = pool[j];
        if (a.gender !== b.gender) continue;
        let sc = (a.skill + b.skill) * 0.5 + (a.popularity + b.popularity) * 0.35;
        if (a.alignment !== b.alignment) sc += 25;
        sc += getStyleSynergyBonus(a.style, b.style).bonus * 40;
        if (preferStyles.includes(a.style)) sc += 8;
        if (preferStyles.includes(b.style)) sc += 8;
        if (!best || sc > best.score) best = { a, b, score: sc };
      }
    }
    if (best) {
      used.add(best.a.id);
      used.add(best.b.id);
    }
    return best;
  };

  const matchTypes: MatchType[] = [
    'Lucha Relámpago (10 Min)',
    '2 de 3 Caídas',
    'Lucha de Rendición',
    'Iron Man (30 Min)',
  ];
  let mtIdx = 0;

  for (let i = 0; i < slots.length - 1; i++) {
    const s = slots[i];
    if (s.category === 'combate') {
      const pair = pickPair(
        mtIdx === 0 ? ['Aéreo', 'Técnico'] : ['Powerhouse', 'Brawler', 'Showman', 'Técnico']
      );
      if (pair) {
        s.wrestlerAId = pair.a.id;
        s.wrestlerBId = pair.b.id;
        s.matchType = matchTypes[mtIdx % matchTypes.length];
        mtIdx += 1;
      }
    } else if (
      s.promoType === 'Cara a Cara (Rivalidad)' ||
      s.promoType === 'Ataque Sorpresa (Rivalidad)'
    ) {
      s.wrestlerAId = champ.id;
      s.wrestlerBId = challenger.id;
    } else {
      const bestMic = [...state.roster].sort(
        (a, b) => b.mic + b.charisma + b.popularity - (a.mic + a.charisma + a.popularity)
      )[0];
      s.promoType = 'Cambio de Rol (Turn)';
      s.wrestlerAId = bestMic.id;
      s.wrestlerBId = null;
    }
    s.saved = true;
  }

  const me = slots[slots.length - 1];
  me.category = 'combate';
  me.wrestlerAId = champ.id;
  me.wrestlerBId = challenger.id;
  me.matchType = 'Mesas y Escaleras';
  me.championshipId = mainBelt?.id ?? null;
  me.storyline = 'venganza';
  me.saved = true;
  return slots;
}

test('showQualityBalance: segment rivalry boost is strictly capped at segmentRivalryCap', () => {
  const low = calculateCappedSegmentRivalryBoost(20, 'chispa');
  const mid = calculateCappedSegmentRivalryBoost(65, 'critica');
  const max = calculateCappedSegmentRivalryBoost(100, 'historica');

  assert.ok(low < mid);
  assert.ok(mid <= max);
  assert.equal(max, QUALITY_BALANCE_CAPS.segmentRivalryCap);
  assert.ok(calculateCappedSegmentRivalryBoost(999, 'historica') <= QUALITY_BALANCE_CAPS.segmentRivalryCap);
});

test('showQualityBalance: soft ceiling curve is linear up to softCeilingStart and compresses above it', () => {
  assert.equal(applyQualityCeilingCurve(3.2, false), 3.2);
  assert.equal(applyQualityCeilingCurve(3.6, true), 3.6);

  const compressedWeekly = applyQualityCeilingCurve(4.6, false);
  const compressedPpv = applyQualityCeilingCurve(4.6, true);
  assert.ok(compressedWeekly > 3.6 && compressedWeekly < 4.6);
  assert.ok(compressedWeekly <= QUALITY_BALANCE_CAPS.weeklyBaseCap);
  assert.ok(compressedPpv <= QUALITY_BALANCE_CAPS.ppvBaseCap);
  assert.equal(applyQualityCeilingCurve(7.0, false), QUALITY_BALANCE_CAPS.weeklyBaseCap);
});

test('showQualityBalance: craft bonuses reward clean curated PPVs, cap combined total, and penalize repetitive cards', () => {
  const baseWrestler = (id: string, name: string, style: Wrestler['style'], alignment: Wrestler['alignment']): Wrestler => ({
    id,
    name,
    style,
    alignment,
    stamina: 95,
    momentum: 85,
  } as Wrestler);

  const roster = [
    baseWrestler('w1', 'A', 'Técnico', 'Face'),
    baseWrestler('w2', 'B', 'Aéreo', 'Heel'),
    baseWrestler('w3', 'C', 'Powerhouse', 'Face'),
    baseWrestler('w4', 'D', 'Brawler', 'Heel'),
    baseWrestler('w5', 'E', 'Showman', 'Face'),
    baseWrestler('w6', 'F', 'Técnico', 'Heel'),
  ];

  const bookingSlots: BookingSlot[] = [
    { slotIndex: 0, slotLabel: 'Opener', category: 'combate', matchType: 'Lucha Relámpago (10 Min)', promoType: 'Cara a Cara (Rivalidad)', sponsorId: '', storyline: 'auto', wrestlerAId: 'w1', wrestlerBId: 'w2', wrestlerCId: null, championshipId: null, finishPreference: 'auto', saved: true },
    { slotIndex: 1, slotLabel: 'Promo', category: 'segmento', matchType: 'Normal 1v1', promoType: 'Cara a Cara (Rivalidad)', sponsorId: '', storyline: 'auto', wrestlerAId: 'w1', wrestlerBId: 'w2', wrestlerCId: null, championshipId: null, finishPreference: 'auto', saved: true },
    { slotIndex: 2, slotLabel: 'Mid', category: 'combate', matchType: '2 de 3 Caídas', promoType: 'Cara a Cara (Rivalidad)', sponsorId: '', storyline: 'auto', wrestlerAId: 'w3', wrestlerBId: 'w4', wrestlerCId: null, championshipId: null, finishPreference: 'auto', saved: true },
    { slotIndex: 3, slotLabel: 'Main', category: 'combate', matchType: 'Mesas y Escaleras', promoType: 'Cara a Cara (Rivalidad)', sponsorId: '', storyline: 'venganza', wrestlerAId: 'w5', wrestlerBId: 'w6', wrestlerCId: null, championshipId: null, finishPreference: 'auto', saved: true },
  ];

  const segments: SegmentOutcome[] = [
    { slotIndex: 0, slotLabel: 'Opener', category: 'combate', matchOrPromoName: 'M1', participants: ['A', 'B'], starRating: 3.9, crowdReaction: '', storyNarrative: '', highlights: [], rivalryHeatDelta: 0 },
    { slotIndex: 1, slotLabel: 'Promo', category: 'segmento', matchOrPromoName: 'P1', participants: ['A', 'B'], starRating: 3.6, crowdReaction: '', storyNarrative: '', highlights: [], rivalryHeatDelta: 0 },
    { slotIndex: 2, slotLabel: 'Mid', category: 'combate', matchOrPromoName: 'M2', participants: ['C', 'D'], starRating: 3.8, crowdReaction: '', storyNarrative: '', highlights: [], rivalryHeatDelta: 0 },
    { slotIndex: 3, slotLabel: 'Main', category: 'combate', matchOrPromoName: 'M3', participants: ['E', 'F'], starRating: 4.7, crowdReaction: '', storyNarrative: '', highlights: [], rivalryHeatDelta: 0 },
  ];

  const crafted = evaluateShowCraftBonuses({
    isPPV: true,
    segments,
    bookingSlots,
    rosterBeforeShow: roster,
    hasHistoricRivalryPayoff: true,
    hasPpvRivalryPayoff: true,
    maxActiveRivalryHeat: 95,
    repeatedMatchCount: 0,
    duplicateSegmentCount: 0,
    hasDoubleDuty: false,
  });

  assert.equal(crafted.totalCapped, QUALITY_BALANCE_CAPS.totalCraftMaxPpv);
  assert.ok(crafted.totalUncapped > crafted.totalCapped);
  assert.ok(crafted.items.some((i) => i.label === 'Tope combinado de oficio'));

  const itemsSum = crafted.items.reduce((acc, item) => acc + item.delta, 0);
  assert.equal(Number(itemsSum.toFixed(2)), crafted.totalCapped);

  const repetitive = evaluateShowCraftBonuses({
    isPPV: true,
    segments,
    bookingSlots,
    rosterBeforeShow: roster,
    hasHistoricRivalryPayoff: true,
    hasPpvRivalryPayoff: true,
    maxActiveRivalryHeat: 95,
    repeatedMatchCount: 0,
    duplicateSegmentCount: 2,
    hasDoubleDuty: false,
  });
  assert.ok(repetitive.totalCapped < crafted.totalCapped);
  assert.equal(repetitive.crowdSynergyBonus, 0);

  const balanced = computeBalancedOverallRating({
    rawBaseOverall: 4.4,
    isPPV: true,
    craft: crafted,
    diversityBonus: 0.22,
    repetitionPenalty: 0,
    fundraisingAbusePenalty: 0,
    nextShowRatingMod: 0,
    collabBonus: 0,
  });
  assert.ok(balanced.overallRating >= 4.6 && balanced.overallRating <= 5.0);
});

test('Phase 5.2: seeded 104-week auto-booking never exceeds 4.30★ and optimal PPV booking reaches >= 4.60★', () => {
  try {
    // 1) Passive auto-booking across 104 weeks on flagship high-OVR company (AWW)
    setEngineRandom(createSeededRandom(42));
    const aww = INITIAL_LEAGUES[0];
    let state = createInitialCareer({
      name: aww.name,
      shortCode: aww.shortCode,
      country: aww.country,
      city: aww.city,
      focus: 'tecnica',
      primaryColor: aww.accentColor,
      campaignLength: 0,
      rosterQuality: 'equilibrado',
      difficulty: 'normal',
      managedCompanyId: aww.id,
      vacantTitlesStart: false,
    });

    let maxAutoRating = 0;
    let avgSum = 0;
    let weeksRun = 0;
    for (let w = 1; w <= 104; w++) {
      if (state.gameOverReason) break;
      const booking = buildAutoBookedSlots(state);
      const res = simulateWeekShow({ ...state, booking });
      state = res.nextState;
      const isFinale = isSeasonFinaleWeek(res.outcome.week);
      if (!isFinale) {
        maxAutoRating = Math.max(maxAutoRating, res.outcome.overallRating);
        assert.ok(
          res.outcome.overallRating <= 4.3,
          `Auto-booking exceeded 4.30★ on week ${res.outcome.week}: ${res.outcome.overallRating}`
        );
      } else {
        assert.ok(
          res.outcome.overallRating <= 5.0,
          `Cumbre Eterna exceeded 5.00★ on week ${res.outcome.week}: ${res.outcome.overallRating}`
        );
      }
      avgSum += res.outcome.overallRating;
      weeksRun += 1;
      if (!state.gameOverReason) {
        state = { ...state, screen: 'PLAYING', week: state.week + 1 };
      }
    }
    const autoAvg = avgSum / Math.max(1, weeksRun);
    assert.ok(autoAvg >= 2.5 && autoAvg <= 4.0, `Expected auto-booking avg in [2.5, 4.0], got ${autoAvg.toFixed(2)}`);
    assert.ok(maxAutoRating <= 4.3, `Expected maxAutoRating <= 4.30, got ${maxAutoRating}`);

    // 2) Expert optimal PPV booking reaches >= 4.60★ with exact breakdown sum
    setEngineRandom(createSeededRandom(2026));
    let expert = createInitialCareer({
      name: aww.name,
      shortCode: aww.shortCode,
      country: aww.country,
      city: aww.city,
      focus: 'tecnica',
      primaryColor: aww.accentColor,
      campaignLength: 0,
      rosterQuality: 'estelar',
      difficulty: 'normal',
      managedCompanyId: aww.id,
      vacantTitlesStart: false,
    });
    const mainBelt = expert.championships[0];
    const champ = expert.roster.find((w) => w.id === mainBelt?.holderId) ?? expert.roster[0];
    const challenger = [...expert.roster]
      .filter((w) => w.id !== champ.id && w.gender === champ.gender && w.alignment !== champ.alignment)
      .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))[0];

    expert = {
      ...expert,
      week: 8,
      roster: expert.roster.map((w) => ({
        ...w,
        stamina: 98,
        momentum: Math.max(w.momentum, 82),
        morale: 95,
        injuredWeeks: 0,
      })),
      rivalries: [
        {
          id: 'riv_opt_main',
          wrestlerAId: champ.id,
          wrestlerBId: challenger.id,
          heat: 94,
          weeksActive: 8,
          resolved: false,
          titleInvolved: true,
          stage: 'climax',
          category: 'titular',
        },
      ],
    };
    const optSlots = buildOptimalPpvBooking(expert);
    const optRes = simulateWeekShow({ ...expert, booking: optSlots });
    assert.ok(
      optRes.outcome.overallRating >= 4.6 && optRes.outcome.overallRating <= 5.0,
      `Expected optimal PPV rating in [4.6, 5.0], got ${optRes.outcome.overallRating}`
    );
    const breakdownSum = (optRes.outcome.ratingBreakdown ?? []).reduce((s, item) => s + item.delta, 0);
    assert.equal(Number(breakdownSum.toFixed(2)), optRes.outcome.overallRating);
  } finally {
    setEngineRandom(Math.random);
  }
});

test('Phase 5.3: across all 11 companies, passive auto-booking never goes bankrupt before week 40, never exceeds 10x cash, and never exceeds 4.30★', () => {
  try {
    for (let idx = 0; idx < INITIAL_LEAGUES.length; idx++) {
      const lig = INITIAL_LEAGUES[idx];
      setEngineRandom(createSeededRandom(42 + idx * 1000));
      let state = createInitialCareer({
        name: lig.name,
        shortCode: lig.shortCode,
        country: lig.country,
        city: lig.city,
        focus: 'espectaculo',
        primaryColor: lig.accentColor,
        campaignLength: 0,
        rosterQuality: 'equilibrado',
        difficulty: 'normal',
        managedCompanyId: lig.id,
        vacantTitlesStart: false,
      });
      const startBudget = state.budget;
      let maxBudgetRatio = 1;

      for (let w = 1; w <= 104; w++) {
        if (state.gameOverReason) {
          assert.ok(
            state.week >= 40,
            `${lig.shortCode} went bankrupt before week 40 (week ${state.week})`
          );
          break;
        }
        const booking = buildAutoBookedSlots(state);
        const res = simulateWeekShow({ ...state, booking });
        state = res.nextState;

        if (!isSeasonFinaleWeek(res.outcome.week)) {
          assert.ok(
            res.outcome.overallRating <= 4.3,
            `${lig.shortCode} auto-booking exceeded 4.30★ on week ${res.outcome.week}: ${res.outcome.overallRating}`
          );
        } else {
          assert.ok(
            res.outcome.overallRating <= 5.0,
            `${lig.shortCode} Cumbre Eterna exceeded 5.00★ on week ${res.outcome.week}: ${res.outcome.overallRating}`
          );
        }

        maxBudgetRatio = Math.max(maxBudgetRatio, state.budget / Math.max(1, startBudget));
        if (!state.gameOverReason) {
          state = { ...state, screen: 'PLAYING', week: state.week + 1 };
        }
      }

      assert.ok(
        maxBudgetRatio <= 10,
        `${lig.shortCode} exceeded 10x starting budget (${maxBudgetRatio.toFixed(2)}x)`
      );
    }
  } finally {
    setEngineRandom(Math.random);
  }
});

test('evaluateRematchPenalty rewards rivalries, title bouts, story arcs, and stipulation changes', () => {
  assert.equal(
    evaluateRematchPenalty({
      recentMatchesInWindow: 0,
      hasActiveRivalry: false,
      rivalryHeat: 0,
      isPPV: false,
      isTitleMatch: false,
      isMainEvent: false,
      changedStipulation: false,
      hasStoryArc: false,
    }).ratingDelta,
    0
  );

  // Hot rivalry rematch is not punished on 2nd meeting
  assert.equal(
    evaluateRematchPenalty({
      recentMatchesInWindow: 1,
      hasActiveRivalry: true,
      rivalryHeat: 72,
      isPPV: false,
      isTitleMatch: false,
      isMainEvent: false,
      changedStipulation: false,
      hasStoryArc: false,
    }).ratingDelta,
    0
  );

  // Unmotivated 2nd meeting gets softened -0.08 penalty
  const cold = evaluateRematchPenalty({
    recentMatchesInWindow: 1,
    hasActiveRivalry: false,
    rivalryHeat: 0,
    isPPV: false,
    isTitleMatch: false,
    isMainEvent: false,
    changedStipulation: false,
    hasStoryArc: false,
  });
  assert.equal(cold.ratingDelta, -0.08);
  assert.equal(cold.countsAsExcessive, true);

  // 3rd meeting in hot rivalry with new stipulation/PPV has minimal fatigue
  const trilogy = evaluateRematchPenalty({
    recentMatchesInWindow: 2,
    hasActiveRivalry: true,
    rivalryHeat: 80,
    isPPV: true,
    isTitleMatch: true,
    isMainEvent: true,
    changedStipulation: true,
    hasStoryArc: true,
  });
  assert.equal(trilogy.ratingDelta, -0.06);
  assert.equal(trilogy.countsAsExcessive, false);

  // 3rd cold meeting is clearly excessive
  const spam = evaluateRematchPenalty({
    recentMatchesInWindow: 2,
    hasActiveRivalry: false,
    rivalryHeat: 0,
    isPPV: false,
    isTitleMatch: false,
    isMainEvent: false,
    changedStipulation: false,
    hasStoryArc: false,
  });
  assert.equal(spam.ratingDelta, -0.22);
  assert.equal(spam.countsAsExcessive, true);
});

test('classifyShowQualityTier maps rating bands accurately', () => {
  assert.equal(classifyShowQualityTier(4.5), 'clasico');
  assert.equal(classifyShowQualityTier(3.6), 'bueno');
  assert.equal(classifyShowQualityTier(2.8), 'solido');
  assert.equal(classifyShowQualityTier(2.3), 'mediocre');
  assert.equal(classifyShowQualityTier(1.8), 'malo');
  assert.equal(classifyShowQualityTier(1.2), 'desastroso');
});
