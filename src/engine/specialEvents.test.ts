import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialCareer } from '../app/createInitialCareer';
import { createSeededRandom, setEngineRandom } from '../data/wrestlerFactory';
import { buildAutoBookedSlots, simulateWeekShow } from './simulator';
import {
  MAGNO_EVENTO_CONFIG,
  MAGNO_EVENTO_NAME,
  SPECIAL_EVENT_CAPS,
  applyMagnoEventoStreaks,
  applyTitleShotToBooking,
  buildSpecialEventsCalendarPreview,
  cancelInternationalTour,
  cancelSpecialEvent,
  dismissTitleShot,
  evaluateMagnoEventoCard,
  evaluateSpecialEventOutcome,
  evaluateThemedCardMatch,
  getActiveShowEventContext,
  getRoadToMagnoEvento,
  scheduleSpecialEvent,
  startInternationalTour,
  toRomanNumeral,
} from './specialEvents';
import type { BrandConfig, CareerState, TitleShotOpportunity } from '../types/game';

function makeTestCareer(overrides?: Partial<CareerState>): CareerState {
  const brand: BrandConfig = {
    name: 'Test Events Wrestling',
    shortCode: 'TEW',
    country: 'MX',
    city: 'Ciudad de México',
    primaryColor: '#E5A93C',
    focus: 'tecnica',
    rosterQuality: 'equilibrado',
    difficulty: 'normal',
    startingBudgetTier: 'medio',
    campaignLength: 0,
  };
  const base = createInitialCareer(brand);
  return {
    ...base,
    budget: 250000,
    ...overrides,
  };
}

test('scheduleSpecialEvent schedules themed shows, rejects duplicates, enforces anniversary min week, and cancels cleanly', () => {
  const career = makeTestCareer({ week: 10 });

  // Schedule a themed show on week 10
  const s1 = scheduleSpecialEvent(career, {
    type: 'tematico',
    week: 10,
    themeId: 'jaula_de_acero',
    customName: 'Noche de Acero Total',
  });
  assert.equal(s1.ok, true);
  assert.equal(s1.nextState.specialEventsCalendar?.length, 1);

  // Duplicate week rejected
  const dup = scheduleSpecialEvent(s1.nextState, {
    type: 'tematico',
    week: 10,
    themeId: 'choque_aereo',
  });
  assert.equal(dup.ok, false);

  // Anniversary rejected before min week
  const earlyAnniv = scheduleSpecialEvent(s1.nextState, {
    type: 'aniversario',
    week: 11,
  });
  assert.equal(earlyAnniv.ok, false);

  // Anniversary allowed at or after min week
  const mature = { ...s1.nextState, week: SPECIAL_EVENT_CAPS.anniversaryScheduleMinWeek };
  const okAnniv = scheduleSpecialEvent(mature, {
    type: 'aniversario',
    week: SPECIAL_EVENT_CAPS.anniversaryScheduleMinWeek,
  });
  assert.equal(okAnniv.ok, true);

  // Active context resolves scheduled themed show on its week
  const ctx = getActiveShowEventContext(s1.nextState);
  assert.equal(ctx.showType, 'tematico');
  assert.equal(ctx.isPPV, true);
  assert.equal(ctx.eventTitle, 'Noche de Acero Total');

  // Cancel cleans it up
  const evtId = s1.nextState.specialEventsCalendar![0].id;
  const cancelled = cancelSpecialEvent(s1.nextState, evtId);
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.nextState.specialEventsCalendar?.length, 0);
});

test('startInternationalTour validates home country & budget, progresses stops across simulateWeekShow, and completes on finale', () => {
  const career = makeTestCareer({ week: 1, budget: 200000 });

  // Home country (MX) rejected
  const homeRes = startInternationalTour(career, { country: 'MX', totalWeeks: 2 });
  assert.equal(homeRes.ok, false);

  // Insufficient budget rejected
  const broke = { ...career, budget: 1000 };
  const brokeRes = startInternationalTour(broke, { country: 'JP', totalWeeks: 2 });
  assert.equal(brokeRes.ok, false);

  // Valid 2-week Japan tour
  const started = startInternationalTour(career, {
    country: 'JP',
    city: 'Tokio',
    totalWeeks: 2,
    customName: 'Gira Sol Naciente',
  });
  assert.equal(started.ok, true);
  assert.ok(started.nextState.activeTour?.active);
  assert.ok(started.nextState.budget < career.budget);

  const ctx1 = getActiveShowEventContext(started.nextState);
  assert.equal(ctx1.showType, 'gira_internacional');
  assert.equal(ctx1.country, 'JP');
  assert.equal(ctx1.tourStop, 1);
  assert.equal(ctx1.tourTotalStops, 2);

  // Simulate stop 1 and stop 2
  try {
    setEngineRandom(createSeededRandom(9911));
    let state = { ...started.nextState, booking: buildAutoBookedSlots(started.nextState) };
    const sim1 = simulateWeekShow(state);
    assert.ok(sim1.outcome.specialEventMeta);
    assert.equal(sim1.outcome.specialEventMeta?.tourStop, 1);
    assert.equal(sim1.nextState.activeTour?.currentStop, 2);
    assert.equal(sim1.nextState.activeTour?.active, true);

    const nextWeekState: CareerState = {
      ...sim1.nextState,
      screen: 'PLAYING',
      week: sim1.nextState.week + 1,
    };
    nextWeekState.booking = buildAutoBookedSlots(nextWeekState);
    const sim2 = simulateWeekShow(nextWeekState);
    assert.equal(sim2.outcome.specialEventMeta?.tourStop, 2);
    assert.equal(sim2.nextState.activeTour, null);
    assert.ok((sim2.nextState.completedSpecialEvents?.length ?? 0) >= 2);
  } finally {
    setEngineRandom(Math.random);
  }

  // Cancel tour refunds partial and clears activeTour
  const cancelled = cancelInternationalTour(started.nextState);
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.nextState.activeTour, null);
});

test('evaluateThemedCardMatch rewards matching stipulations and penalizes mismatched noche_de_campeones cards', () => {
  const career = makeTestCareer();
  const wA = career.roster[0];
  const wB = career.roster[1];
  const baseBooking = buildAutoBookedSlots(career);

  // Matching cage stipulations for jaula_de_acero
  const cageBooking = baseBooking.map((slot, idx) =>
    idx < 2
      ? {
          ...slot,
          category: 'combate' as const,
          matchType: 'Jaula de Acero' as const,
          wrestlerAId: wA.id,
          wrestlerBId: wB.id,
        }
      : slot
  );
  const cageEval = evaluateThemedCardMatch('jaula_de_acero', cageBooking, career.roster);
  assert.ok(cageEval.matchedCount >= 2);
  assert.ok(cageEval.delta >= 0);

  // Noche de campeones with zero title matches gets penalized
  const noTitlesBooking = baseBooking.map((slot) => ({ ...slot, championshipId: null }));
  const nocEval = evaluateThemedCardMatch('noche_de_campeones', noTitlesBooking, career.roster);
  assert.ok(nocEval.mismatchCount > 0);
  assert.ok(nocEval.delta < 0);
});

test('evaluateSpecialEventOutcome produces distinct superado, cumplido, and decepcion verdicts with real consequences', () => {
  const career = makeTestCareer({ week: SPECIAL_EVENT_CAPS.anniversaryScheduleMinWeek });
  const sched = scheduleSpecialEvent(career, {
    type: 'aniversario',
    week: SPECIAL_EVENT_CAPS.anniversaryScheduleMinWeek,
  });
  const ctx = getActiveShowEventContext(sched.nextState);

  const superado = evaluateSpecialEventOutcome({
    ctx,
    week: career.week,
    brandName: career.brand.name,
    brandCountry: career.brand.country,
    overallRating: ctx.expectedMinRating + 0.7,
    netProfit: 50000,
  });
  assert.equal(superado.meta.verdict, 'superado');
  assert.ok(superado.bonusFans > 0);
  assert.ok(superado.bonusPrestige > 0);
  assert.ok(superado.bonusCash > 0);
  assert.ok(superado.newsItem !== null);

  const cumplido = evaluateSpecialEventOutcome({
    ctx,
    week: career.week,
    brandName: career.brand.name,
    brandCountry: career.brand.country,
    overallRating: ctx.expectedMinRating + 0.05,
    netProfit: 20000,
  });
  assert.equal(cumplido.meta.verdict, 'cumplido');
  assert.ok(cumplido.bonusFans > 0);

  const decepcion = evaluateSpecialEventOutcome({
    ctx,
    week: career.week,
    brandName: career.brand.name,
    brandCountry: career.brand.country,
    overallRating: ctx.expectedMinRating - 0.8,
    netProfit: -10000,
  });
  assert.equal(decepcion.meta.verdict, 'decepcion');
  assert.ok(decepcion.bonusFans < 0);
  assert.ok(decepcion.bonusPrestige < 0);
  assert.ok(decepcion.bonusMorale < 0);
});

test('applyTitleShotToBooking programs title shot into main event and marks it usada; dismiss marks expirada', () => {
  const career = makeTestCareer();
  const mainBelt = career.championships[0];
  const challenger = career.roster.find((w) => w.id !== mainBelt.holderId && w.injuredWeeks === 0)!;
  const shot: TitleShotOpportunity = {
    id: 'shot_test_1',
    sourceType: 'royal_rumble',
    sourceName: 'Royal Rumble Test',
    wonWeek: career.week,
    division: 'Individual',
    wrestlerId: challenger.id,
    wrestlerName: challenger.name,
    targetChampionshipId: mainBelt.id,
    targetChampionshipName: mainBelt.name,
    expiresWeek: career.week + 8,
    status: 'disponible',
  };
  const withShot: CareerState = {
    ...career,
    pendingTitleShots: [shot],
  };

  const applied = applyTitleShotToBooking(withShot, shot.id);
  assert.equal(applied.ok, true);
  assert.equal(applied.nextState.pendingTitleShots?.[0].status, 'usada');
  const mainSlot = applied.nextState.booking[applied.nextState.booking.length - 1];
  assert.equal(mainSlot.championshipId, mainBelt.id);
  assert.ok(mainSlot.wrestlerAId === challenger.id || mainSlot.wrestlerBId === challenger.id);

  const dismissed = dismissTitleShot(withShot, shot.id);
  assert.equal(dismissed.ok, true);
  assert.equal(dismissed.nextState.pendingTitleShots?.length, 0);
});

test('buildAutoBookedSlots adapts slot count and stipulations to active themed shows', () => {
  const career = makeTestCareer({ week: 1 });
  const cageSched = scheduleSpecialEvent(career, {
    type: 'tematico',
    week: 1,
    themeId: 'jaula_de_acero',
  });
  const cageSlots = buildAutoBookedSlots(cageSched.nextState);
  assert.equal(cageSlots.length, 8);
  const cageEval = evaluateThemedCardMatch('jaula_de_acero', cageSlots, cageSched.nextState.roster);
  assert.ok(cageEval.matchedCount >= 3);
  assert.ok(cageEval.delta > 0);

  const champSched = scheduleSpecialEvent(career, {
    type: 'tematico',
    week: 1,
    themeId: 'noche_de_campeones',
  });
  const champSlots = buildAutoBookedSlots(champSched.nextState);
  assert.equal(champSlots.length, 8);
  const champEval = evaluateThemedCardMatch('noche_de_campeones', champSlots, champSched.nextState.roster);
  assert.ok(champEval.matchedCount >= 2);
  assert.ok(champEval.delta > 0);
});

test('Cumbre Eterna owns Week 48/96, activates Road to Cumbre on Weeks 44-47, and blocks anniversary collision', () => {
  assert.equal(toRomanNumeral(1), 'I');
  assert.equal(toRomanNumeral(4), 'IV');
  assert.equal(toRomanNumeral(9), 'IX');
  assert.equal(toRomanNumeral(12), 'XII');

  const w1 = makeTestCareer({ week: 1 });
  const roadW1 = getRoadToMagnoEvento(w1);
  assert.equal(roadW1.isRoadActive, false);
  assert.equal(roadW1.weeksRemaining, 47);

  const w45 = makeTestCareer({ week: 45 });
  const roadW45 = getRoadToMagnoEvento(w45);
  assert.equal(roadW45.isRoadActive, true);
  assert.equal(roadW45.isThisWeek, false);
  assert.equal(roadW45.weeksRemaining, 3);
  assert.equal(roadW45.editionLabel, `${MAGNO_EVENTO_NAME} I`);

  // Calendar preview shows magno_evento on Week 48
  const preview = buildSpecialEventsCalendarPreview(w45, 6);
  const w48Row = preview.find((r) => r.week === 48);
  assert.ok(w48Row);
  assert.equal(w48Row.type, 'magno_evento');
  assert.equal(w48Row.label, `${MAGNO_EVENTO_NAME} I`);

  // Week 48 & 96 contexts resolve to magno_evento with stadium multipliers
  const w48 = makeTestCareer({ week: 48 });
  const ctx48 = getActiveShowEventContext(w48);
  assert.equal(ctx48.showType, 'magno_evento');
  assert.equal(ctx48.isPPV, true);
  assert.equal(ctx48.isSeasonFinale, true);
  assert.equal(ctx48.magnoEdition, 1);
  assert.equal(ctx48.crowdMult, MAGNO_EVENTO_CONFIG.crowdMult);

  const w96 = makeTestCareer({ week: 96 });
  const ctx96 = getActiveShowEventContext(w96);
  assert.equal(ctx96.showType, 'magno_evento');
  assert.equal(ctx96.magnoEdition, 2);
  assert.ok(ctx96.shortTag.includes('II'));

  // Anniversary cannot be scheduled on Week 48
  const blocked = scheduleSpecialEvent(w45, { type: 'aniversario', week: 48 });
  assert.equal(blocked.ok, false);
});

test('evaluateMagnoEventoCard scores all 4 pillars and buildAutoBookedSlots prepares a grand Week 48 card', () => {
  const base = makeTestCareer({ week: 48 });
  const booking = buildAutoBookedSlots(base);
  assert.equal(booking.length, 8);
  const withBooking: CareerState = {
    ...base,
    booking,
    pendingTitleShots: [
      {
        id: 'shot_magno',
        sourceType: 'royal_rumble',
        sourceName: 'Batalla Suprema Test',
        wonWeek: 44,
        division: 'Individual',
        wrestlerId: base.roster[0].id,
        wrestlerName: base.roster[0].name,
        targetChampionshipId: base.championships[0].id,
        targetChampionshipName: base.championships[0].name,
        status: 'usada',
        usedWeek: 48,
        expiresWeek: 60,
      },
    ],
    rivalries: [
      {
        id: 'riv_magno_1',
        wrestlerAId: booking[booking.length - 1].wrestlerAId!,
        wrestlerBId: booking[booking.length - 1].wrestlerBId!,
        heat: 75,
        weeksActive: 4,
        resolved: false,
        titleInvolved: true,
      },
    ],
  };

  const evalRes = evaluateMagnoEventoCard(withBooking);
  assert.equal(evalRes.pillars.length, 4);
  assert.ok(evalRes.titlesDefended >= 2);
  assert.equal(evalRes.rivalriesResolved, 1);
  assert.equal(evalRes.hasRedeemedTitleShot, true);
  assert.ok(evalRes.extraBonusCash === MAGNO_EVENTO_CONFIG.redeemedShotCashBonus);
  assert.ok(evalRes.ratingDelta > 0);
});

test('applyMagnoEventoStreaks extends streaks to 3+, breaks 2+ streaks with rewards/news, and simulates Week 48 end-to-end', () => {
  const base = makeTestCareer({ week: 48 });
  const wA = base.roster[0];
  const wB = base.roster[1];
  const wC = base.roster[2];
  const wD = base.roster[3];

  const existing = [
    {
      wrestlerId: wA.id,
      wrestlerName: wA.name,
      wins: 2,
      losses: 0,
      currentStreak: 2,
      bestStreak: 2,
      lastEdition: 1,
      lastWeek: 48,
    },
    {
      wrestlerId: wC.id,
      wrestlerName: wC.name,
      wins: 2,
      losses: 0,
      currentStreak: 2,
      bestStreak: 2,
      lastEdition: 1,
      lastWeek: 48,
    },
  ];

  const streakRes = applyMagnoEventoStreaks({
    existingStreaks: existing,
    segments: [
      {
        slotIndex: 0,
        slotLabel: 'Estelar',
        category: 'combate',
        matchOrPromoName: 'Lucha 1',
        participants: [wA.name, wB.name],
        winnerName: wA.name,
        starRating: 4.5,
        crowdReaction: 'Épica',
        storyNarrative: 'Victoria',
        highlights: [],
        rivalryHeatDelta: 0,
      },
      {
        slotIndex: 1,
        slotLabel: 'Co-Estelar',
        category: 'combate',
        matchOrPromoName: 'Lucha 2',
        participants: [wC.name, wD.name],
        winnerName: wD.name,
        starRating: 4.2,
        crowdReaction: 'Shock',
        storyNarrative: 'Racha rota',
        highlights: [],
        rivalryHeatDelta: 0,
      },
    ],
    roster: base.roster,
    edition: 3,
    week: 144,
    brandName: base.brand.name,
    brandCountry: base.brand.country,
  });

  const recA = streakRes.nextStreaks.find((s) => s.wrestlerId === wA.id)!;
  assert.equal(recA.currentStreak, 3);
  assert.equal(streakRes.extraPrestige, 2);
  assert.equal(streakRes.brokenStreaks.length, 1);
  assert.equal(streakRes.brokenStreaks[0].wrestlerName, wC.name);
  assert.equal(streakRes.extraBonusCash, MAGNO_EVENTO_CONFIG.streakBreakCashBonus);
  assert.equal(streakRes.momentumBoostIds.get(wD.id), MAGNO_EVENTO_CONFIG.streakBreakMomentumBoost);
  assert.equal(streakRes.moraleHitIds.get(wC.id), MAGNO_EVENTO_CONFIG.streakBreakMoraleHit);

  // Full Week 48 simulation persists magnoEventoEditions & streaks
  try {
    setEngineRandom(createSeededRandom(4848));
    const booked = { ...base, booking: buildAutoBookedSlots(base) };
    const sim = simulateWeekShow(booked);
    assert.equal(sim.outcome.specialEventMeta?.showType, 'magno_evento');
    assert.equal(sim.outcome.specialEventMeta?.isSeasonFinale, true);
    assert.equal(sim.outcome.specialEventMeta?.magnoPillars?.length, 4);
    assert.equal(sim.nextState.magnoEventoEditions, 1);
    assert.ok((sim.nextState.magnoEventoStreaks?.length ?? 0) >= 2);
  } finally {
    setEngineRandom(Math.random);
  }
});

