import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialCareer } from '../app/createInitialCareer';
import { createSeededRandom, setEngineRandom } from '../data/wrestlerFactory';
import { buildAutoBookedSlots, simulateWeekShow } from './simulator';
import {
  LIVING_UNIVERSE_CAPS,
  computeUniversePulseSummary,
  resolveEmergentStoryEvent,
  rollEmergentStoryEvent,
} from './livingUniverse';
import type { BrandConfig, CareerState, EmergentStoryEvent } from '../types/game';

function makeTestCareer(overrides?: Partial<CareerState>): CareerState {
  const brand: BrandConfig = {
    name: 'Test Living Wrestling',
    shortCode: 'TLW',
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

test('Phase D parity: livingUniverseEnabled=false leaves RNG untouched and gives identical show outcome', () => {
  const baseA = makeTestCareer({
    livingUniverseEnabled: false,
    economyDepthEnabled: false,
    managementDepthEnabled: false,
  });
  baseA.booking = buildAutoBookedSlots(baseA);
  const baseB = structuredClone(baseA);

  try {
    setEngineRandom(createSeededRandom(202604));
    const runA = simulateWeekShow(baseA);

    setEngineRandom(createSeededRandom(202604));
    const runB = simulateWeekShow(baseB);

    assert.equal(runA.outcome.overallRating, runB.outcome.overallRating);
    assert.deepEqual(runA.outcome.financials, runB.outcome.financials);
    assert.equal(runA.nextState.emergentStories, undefined);
    assert.equal(
      rollEmergentStoryEvent(baseA, () => {
        throw new Error('RNG must not be called when disabled');
      }),
      null
    );
  } finally {
    setEngineRandom(Math.random);
  }
});

test('Phase D.1: rollEmergentStoryEvent is deterministic with seeded RNG and respects caps', () => {
  const career = makeTestCareer({ livingUniverseEnabled: true, emergentStories: [] });
  const evA = rollEmergentStoryEvent(career, createSeededRandom(42));
  const evB = rollEmergentStoryEvent(career, createSeededRandom(42));
  assert.deepEqual(evA, evB);

  // Force a guaranteed roll (< rollChancePerWeek)
  const guaranteed = rollEmergentStoryEvent(career, () => 0.1);
  assert.ok(guaranteed !== null);
  assert.equal(guaranteed.status, 'pendiente');
  assert.ok(guaranteed.fansDelta <= LIVING_UNIVERSE_CAPS.maxFansDelta);
  assert.ok(guaranteed.prestigeDelta <= LIVING_UNIVERSE_CAPS.maxPrestigeDelta);
  assert.ok(guaranteed.rivalryHeatDelta <= LIVING_UNIVERSE_CAPS.maxRivalryHeatDelta);

  // Pending cap prevents unbounded event accumulation
  const cappedEvents: EmergentStoryEvent[] = Array.from(
    { length: LIVING_UNIVERSE_CAPS.maxPendingEvents },
    (_, i) => ({
      ...guaranteed,
      id: `cap_${i}`,
    })
  );
  const blocked = rollEmergentStoryEvent(
    { ...career, emergentStories: cappedEvents },
    () => 0.01
  );
  assert.equal(blocked, null);
});

test('Phase D.1: resolveEmergentStoryEvent capitalizes (clamped rivalry/fans/prestige/news) and ignores cleanly', () => {
  const career = makeTestCareer({ livingUniverseEnabled: true, prestige: 60, fans: 10000 });
  const [wA, wB] = career.roster;
  const existingRivalry = career.rivalries.find(
    (r) =>
      !r.resolved &&
      ((r.wrestlerAId === wA.id && r.wrestlerBId === wB.id) ||
        (r.wrestlerAId === wB.id && r.wrestlerBId === wA.id))
  );
  const expectedHeat = existingRivalry
    ? Math.min(100, existingRivalry.heat + LIVING_UNIVERSE_CAPS.maxRivalryHeatDelta)
    : 32 + LIVING_UNIVERSE_CAPS.maxRivalryHeatDelta;
  const targetLeague = career.leagues[0];
  const event: EmergentStoryEvent = {
    id: 'em_test_1',
    week: 2,
    kind: 'locker_feud',
    title: 'Choque de egos',
    summary: 'Dos estrellas discuten tras bastidores.',
    status: 'pendiente',
    wrestlerAId: wA.id,
    wrestlerBId: wB.id,
    wrestlerAName: wA.name,
    wrestlerBName: wB.name,
    rivalryHeatDelta: 999, // intentionally above cap
    fansDelta: 999999, // intentionally above cap
    prestigeDelta: 10, // intentionally above cap
    relationDelta: 0,
  };
  const invasion: EmergentStoryEvent = {
    id: 'em_test_2',
    week: 2,
    kind: 'invasion_threat',
    title: 'Provocación rival',
    summary: 'Una liga rival lanza un reto.',
    status: 'pendiente',
    leagueId: targetLeague.id,
    leagueName: targetLeague.name,
    rivalryHeatDelta: 0,
    fansDelta: 1000,
    prestigeDelta: 1,
    relationDelta: -2,
  };

  const withEvents = { ...career, emergentStories: [event, invasion] };
  const capRes = resolveEmergentStoryEvent(withEvents, event.id, 'capitalizar');
  assert.equal(capRes.ok, true);
  assert.equal(capRes.nextState.fans, 10000 + LIVING_UNIVERSE_CAPS.maxFansDelta);
  assert.equal(capRes.nextState.prestige, 60 + LIVING_UNIVERSE_CAPS.maxPrestigeDelta);
  assert.ok(capRes.nextState.rivalries.length >= career.rivalries.length);
  const updatedRivalry = capRes.nextState.rivalries.find(
    (r) =>
      !r.resolved &&
      ((r.wrestlerAId === wA.id && r.wrestlerBId === wB.id) ||
        (r.wrestlerAId === wB.id && r.wrestlerBId === wA.id))
  );
  assert.ok(updatedRivalry);
  assert.equal(updatedRivalry.heat, expectedHeat);
  assert.equal(capRes.nextState.worldNews?.[0]?.id, `wn_em_${event.id}`);
  assert.equal(
    capRes.nextState.emergentStories?.find((e) => e.id === event.id)?.status,
    'capitalizada'
  );

  // Double resolution blocked
  const dup = resolveEmergentStoryEvent(capRes.nextState, event.id, 'ignorar');
  assert.equal(dup.ok, false);

  // Ignoring invasion applies tiny GM relation drift
  const prevRelScore = capRes.nextState.gmLeagueRelations?.[targetLeague.id]?.score ?? 0;
  const ignRes = resolveEmergentStoryEvent(capRes.nextState, invasion.id, 'ignorar');
  assert.equal(ignRes.ok, true);
  assert.equal(
    ignRes.nextState.emergentStories?.find((e) => e.id === invasion.id)?.status,
    'ignorada'
  );
  assert.equal(
    ignRes.nextState.gmLeagueRelations?.[targetLeague.id]?.score,
    prevRelScore + LIVING_UNIVERSE_CAPS.ignoreInvasionRelationDelta
  );
});

test('Phase D.1: computeUniversePulseSummary reports hottest league and tension level', () => {
  const career = makeTestCareer({
    livingUniverseEnabled: true,
    rivalries: [
      {
        id: 'r1',
        wrestlerAId: 'a',
        wrestlerBId: 'b',
        heat: 85,
        weeksActive: 3,
        resolved: false,
        titleInvolved: true,
      },
      {
        id: 'r2',
        wrestlerAId: 'c',
        wrestlerBId: 'd',
        heat: 75,
        weeksActive: 2,
        resolved: false,
        titleInvolved: false,
      },
    ],
    emergentStories: [
      {
        id: 'e1',
        week: 1,
        kind: 'media_scoop',
        title: 'Nota',
        summary: 'Resumen',
        status: 'pendiente',
        rivalryHeatDelta: 0,
        fansDelta: 500,
        prestigeDelta: 0,
        relationDelta: 0,
      },
      {
        id: 'e2',
        week: 1,
        kind: 'media_scoop',
        title: 'Nota 2',
        summary: 'Resumen 2',
        status: 'capitalizada',
        rivalryHeatDelta: 0,
        fansDelta: 500,
        prestigeDelta: 0,
        relationDelta: 0,
      },
    ],
  });

  const pulse = computeUniversePulseSummary(career);
  assert.equal(pulse.activeRivalries, 2);
  assert.equal(pulse.hotRivalries, 2);
  assert.equal(pulse.pendingEmergent, 1);
  assert.equal(pulse.capitalizedEmergent, 1);
  assert.ok(pulse.hottestLeague !== null);
  assert.equal(pulse.tension, 'caliente');
});
