import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialCareer } from '../app/createInitialCareer';
import { createSeededRandom, setEngineRandom } from '../data/wrestlerFactory';
import { buildAutoBookedSlots, checkCareerConsistency, simulateWeekShow } from './simulator';
import {
  CAREER_EVENTS_CAPS,
  bookGuestStarAppearance,
  draftProspectToRoster,
  generateDraftClass,
  generateGuestStarOffers,
  openDraftWindowNow,
  tickCareerEventsWeekly,
} from './careerEvents';
import type { BrandConfig, CareerState } from '../types/game';

function makeTestCareer(overrides?: Partial<CareerState>): CareerState {
  const brand: BrandConfig = {
    name: 'Test Events Wrestling',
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

test('Phase F parity: careerEventsEnabled=false leaves RNG untouched and gives identical show outcome', () => {
  const baseA = makeTestCareer({
    careerEventsEnabled: false,
    livingUniverseEnabled: false,
    economyDepthEnabled: false,
    managementDepthEnabled: false,
  });
  baseA.booking = buildAutoBookedSlots(baseA);
  const baseB = structuredClone(baseA);

  try {
    setEngineRandom(createSeededRandom(202606));
    const runA = simulateWeekShow(baseA);

    setEngineRandom(createSeededRandom(202606));
    const runB = simulateWeekShow(baseB);

    assert.equal(runA.outcome.overallRating, runB.outcome.overallRating);
    assert.deepEqual(runA.outcome.financials, runB.outcome.financials);
    assert.equal(runA.nextState.draftState, undefined);
    const ticked = tickCareerEventsWeekly(baseA, () => {
      throw new Error('RNG must not be called when disabled');
    });
    assert.equal(ticked.draftState, undefined);
  } finally {
    setEngineRandom(Math.random);
  }
});

test('Phase F.1: draft and guest star generation is deterministic with seeded RNG and respects caps', () => {
  const career = makeTestCareer({ careerEventsEnabled: true });
  const draftA = generateDraftClass(career, createSeededRandom(99));
  const draftB = generateDraftClass(career, createSeededRandom(99));
  assert.deepEqual(draftA, draftB);
  assert.equal(draftA.prospects.length, CAREER_EVENTS_CAPS.draftProspectCount);
  assert.equal(draftA.picksRemaining, CAREER_EVENTS_CAPS.draftPicksPerSeason);
  assert.ok(
    draftA.prospects.every(
      (p) =>
        p.fee >= CAREER_EVENTS_CAPS.draftMinFee &&
        p.fee <= CAREER_EVENTS_CAPS.draftMaxFee &&
        p.potential >= p.ovr
    )
  );

  const guestsA = generateGuestStarOffers(career, createSeededRandom(123));
  const guestsB = generateGuestStarOffers(career, createSeededRandom(123));
  assert.deepEqual(guestsA, guestsB);
  assert.equal(guestsA.length, CAREER_EVENTS_CAPS.guestMaxOffers);
  assert.ok(
    guestsA.every(
      (g) =>
        g.ratingBonus <= CAREER_EVENTS_CAPS.guestMaxRatingBonus &&
        g.fansBonus <= CAREER_EVENTS_CAPS.guestMaxFansBonus
    )
  );
});

test('Phase F.1: draftProspectToRoster signs valid wrestler, charges fee, enforces pick limit, and keeps consistency', () => {
  const career = makeTestCareer({ careerEventsEnabled: true, budget: 300000 });
  const opened = openDraftWindowNow(career);
  assert.equal(opened.ok, true);

  const [p1, p2, p3] = opened.nextState.draftState!.prospects;
  const pick1 = draftProspectToRoster(opened.nextState, p1.id);
  assert.equal(pick1.ok, true);
  assert.equal(pick1.nextState.budget, 300000 - p1.fee);
  assert.equal(pick1.nextState.roster.length, career.roster.length + 1);
  assert.equal(pick1.nextState.draftState?.picksRemaining, 1);

  // Duplicate pick rejected
  const dup = draftProspectToRoster(pick1.nextState, p1.id);
  assert.equal(dup.ok, false);

  // Second pick closes draft window
  const pick2 = draftProspectToRoster(pick1.nextState, p2.id);
  assert.equal(pick2.ok, true);
  assert.equal(pick2.nextState.draftState?.picksRemaining, 0);
  assert.equal(pick2.nextState.draftState?.active, false);

  // Third pick rejected (no picks left)
  const pick3 = draftProspectToRoster(pick2.nextState, p3.id);
  assert.equal(pick3.ok, false);

  // Consistency check ignores portrait duplicates only if generated without collision — check IDs cleanly
  const ids = pick2.nextState.roster.map((w) => w.id);
  assert.equal(new Set(ids).size, ids.length);
  const idIssues = checkCareerConsistency(pick2.nextState).filter((msg) =>
    msg.includes('ID duplicado') || msg.includes('Retiro inválido')
  );
  assert.deepEqual(idIssues, []);
});

test('Phase F.1: bookGuestStarAppearance charges fee, caps nextShowRatingMod & fans bonus, and blocks expired/duplicate', () => {
  const career = makeTestCareer({
    careerEventsEnabled: true,
    budget: 200000,
    fans: 10000,
    nextShowRatingMod: 0.3,
  });
  const offers = generateGuestStarOffers(career, createSeededRandom(555));
  const exaggerated = {
    ...offers[0],
    ratingBonus: 5.0, // intentionally above cap
    fansBonus: 99999, // intentionally above cap
  };
  const expired = { ...offers[1], weekExpires: 0 };
  const state = { ...career, guestStars: [exaggerated, expired] };

  const booked = bookGuestStarAppearance(state, exaggerated.id);
  assert.equal(booked.ok, true);
  assert.equal(booked.nextState.budget, 200000 - exaggerated.fee);
  assert.equal(booked.nextState.fans, 10000 + CAREER_EVENTS_CAPS.guestMaxFansBonus);
  assert.equal(
    booked.nextState.nextShowRatingMod,
    CAREER_EVENTS_CAPS.guestMaxNextShowModTotal
  );
  assert.equal(booked.nextState.guestStars?.[0]?.status, 'contratada');

  // Duplicate booking blocked
  assert.equal(bookGuestStarAppearance(booked.nextState, exaggerated.id).ok, false);
  // Expired offer blocked
  assert.equal(bookGuestStarAppearance(booked.nextState, expired.id).ok, false);
});
