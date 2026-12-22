import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialCareer } from '../app/createInitialCareer';
import { createSeededRandom, setEngineRandom } from '../data/wrestlerFactory';
import { buildAutoBookedSlots, simulateWeekShow } from './simulator';
import {
  ECONOMY_DEPTH_CAPS,
  TV_TERMS_PROFILES,
  attachAdvancedClause,
  computeBuyoutFee,
  evaluateSponsorObjectivesAfterShow,
  exerciseClubOption,
  getTvTermsModifiers,
  renewTvDealEarly,
  setTvContractTerms,
  syncSponsorObjectives,
} from './economyDepth';
import type { BrandConfig, CareerState } from '../types/game';

function makeTestCareer(overrides?: Partial<CareerState>): CareerState {
  const brand: BrandConfig = {
    name: 'Test Economy Wrestling',
    shortCode: 'TEW',
    country: 'MX',
    city: 'Ciudad de México',
    primaryColor: '#E5A93C',
    focus: 'espectaculo',
    rosterQuality: 'equilibrado',
    difficulty: 'normal',
    startingBudgetTier: 'medio',
    campaignLength: 0,
  };
  const base = createInitialCareer(brand);
  return {
    ...base,
    ...overrides,
  };
}

test('Phase C parity: economyDepthEnabled=false produces identical show outcome and financials for same seed', () => {
  const baseA = makeTestCareer({
    economyDepthEnabled: false,
    managementDepthEnabled: false,
    tvContractTerms: 'ambicioso',
    activeSponsorIds: ['sp_voltaje'],
  });
  baseA.booking = buildAutoBookedSlots(baseA);
  const baseB = structuredClone(baseA);

  try {
    setEngineRandom(createSeededRandom(202603));
    const runA = simulateWeekShow(baseA);

    setEngineRandom(createSeededRandom(202603));
    const runB = simulateWeekShow(baseB);

    assert.equal(runA.outcome.overallRating, runB.outcome.overallRating);
    assert.deepEqual(runA.outcome.financials, runB.outcome.financials);
    assert.equal(getTvTermsModifiers('ambicioso', false).payoutMult, 1.0);
  } finally {
    setEngineRandom(Math.random);
  }
});

test('Phase C.1: advanced clauses adjust wage/morale, raise buyout fee, and club option extends contract', () => {
  const career = makeTestCareer({ budget: 300000 });
  const target = career.roster[0];
  const baseBuyout = computeBuyoutFee(target);

  const withRelease = attachAdvancedClause(career, target.id, 'Cláusula de Liberación');
  assert.equal(withRelease.ok, true);
  assert.equal(withRelease.nextState.budget, 300000 - ECONOMY_DEPTH_CAPS.clauseAttachFee);
  const releaseBuyout = computeBuyoutFee(withRelease.nextState.roster[0]);
  assert.ok(releaseBuyout > baseBuyout);

  // Duplicate attach rejected
  const dup = attachAdvancedClause(withRelease.nextState, target.id, 'Cláusula de Liberación');
  assert.equal(dup.ok, false);

  // Merch bonus trades fixed salary for morale/loyalty
  const prevSalary = withRelease.nextState.roster[0].salary;
  const withMerch = attachAdvancedClause(withRelease.nextState, target.id, 'Bono de Merchandising');
  assert.equal(withMerch.ok, true);
  assert.ok(withMerch.nextState.roster[0].salary < prevSalary);

  // Club option extends +48 weeks and consumes option
  const withOption = attachAdvancedClause(withMerch.nextState, target.id, 'Opción del Club (+1 año)');
  assert.equal(withOption.ok, true);
  const weeksBefore = withOption.nextState.roster[0].contractWeeks;
  const exercised = exerciseClubOption(withOption.nextState, target.id);
  assert.equal(exercised.ok, true);
  assert.equal(exercised.nextState.roster[0].contractWeeks, weeksBefore + 48);
  assert.equal(
    exercised.nextState.roster[0].contract.clauses.includes('Opción del Club (+1 año)'),
    false
  );
});

test('Phase C.2: sponsor objectives pay capped bonus when cycle completes and goal is met', () => {
  const existing = syncSponsorObjectives(['sp_voltaje', 'sp_arena_games']).map((o) => ({
    ...o,
    weeksLeft: 1,
    currentValue: o.targetType === 'title_defense' ? 1 : 3.5,
  }));

  const off = evaluateSponsorObjectivesAfterShow({
    enabled: false,
    week: 4,
    activeSponsorIds: ['sp_voltaje', 'sp_arena_games'],
    existing,
    overallRating: 3.9,
    isPPV: true,
    prestige: 70,
    recentHistory: [],
    titleDefensesThisShow: 1,
  });
  assert.equal(off.bonusCash, 0);

  const on = evaluateSponsorObjectivesAfterShow({
    enabled: true,
    week: 4,
    activeSponsorIds: ['sp_voltaje', 'sp_arena_games'],
    existing,
    overallRating: 3.9,
    isPPV: true,
    prestige: 70,
    recentHistory: [],
    titleDefensesThisShow: 1,
  });
  assert.ok(on.bonusCash > 0);
  assert.ok(on.bonusCash <= ECONOMY_DEPTH_CAPS.sponsorBonusCycleMax * 2);
  assert.ok(on.objectives.every((o) => o.streak === 1 && o.weeksLeft === o.cycleWeeks));
  assert.equal(on.headlines.length, 2);
});

test('Phase C.2: TV contract terms scale payout/threshold and early renewal enforces 8-week window', () => {
  const career = makeTestCareer({ budget: 100000, tvContractWeeksRemaining: 14 });
  const ambitious = setTvContractTerms(career, 'ambicioso');
  assert.equal(ambitious.tvContractTerms, 'ambicioso');
  assert.ok(TV_TERMS_PROFILES.ambicioso.payoutMult > TV_TERMS_PROFILES.estandar.payoutMult);
  assert.ok(TV_TERMS_PROFILES.conservador.ratingThresholdDelta < 0);

  const tooEarly = renewTvDealEarly(ambitious);
  assert.equal(tooEarly.ok, false);

  const eligible = { ...ambitious, tvContractWeeksRemaining: 6 };
  const renewed = renewTvDealEarly(eligible);
  assert.equal(renewed.ok, true);
  assert.ok(renewed.bonus >= ECONOMY_DEPTH_CAPS.tvEarlyRenewBaseBonus);
  assert.ok(renewed.bonus <= ECONOMY_DEPTH_CAPS.tvEarlyRenewMaxBonus);
  assert.equal(renewed.nextState.tvContractWeeksRemaining, 24);
  assert.equal(renewed.nextState.budget, 100000 + renewed.bonus);
});
