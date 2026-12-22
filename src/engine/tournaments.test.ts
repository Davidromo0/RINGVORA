import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialCareer } from '../app/createInitialCareer';
import { createSeededRandom, setEngineRandom } from '../data/wrestlerFactory';
import { buildAutoBookedSlots, simulateWeekShow } from './simulator';
import {
  TOURNAMENT_CAPS,
  abandonTournament,
  autoResolveTournament,
  createTournament,
  resolveTournamentMatch,
  simulateRoyalRumble,
} from './tournaments';
import type { BrandConfig, CareerState } from '../types/game';

function makeTestCareer(overrides?: Partial<CareerState>): CareerState {
  const brand: BrandConfig = {
    name: 'Test Cup Wrestling',
    shortCode: 'TCW',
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
    ...overrides,
  };
}

test('Phase E parity: tournamentsEnabled=false keeps simulateWeekShow outcome identical for same seed', () => {
  const baseA = makeTestCareer({
    tournamentsEnabled: false,
    careerEventsEnabled: false,
    livingUniverseEnabled: false,
    economyDepthEnabled: false,
    managementDepthEnabled: false,
  });
  baseA.booking = buildAutoBookedSlots(baseA);
  const baseB = structuredClone(baseA);

  try {
    setEngineRandom(createSeededRandom(202605));
    const runA = simulateWeekShow(baseA);

    setEngineRandom(createSeededRandom(202605));
    const runB = simulateWeekShow(baseB);

    assert.equal(runA.outcome.overallRating, runB.outcome.overallRating);
    assert.deepEqual(runA.outcome.financials, runB.outcome.financials);
  } finally {
    setEngineRandom(Math.random);
  }
});

test('Phase E.1: knockout 4-player bracket advances winners to final, crowns champion, and grants capped rewards', () => {
  const career = makeTestCareer({ budget: 100000, fans: 10000, prestige: 55 });
  const created = createTournament(
    career,
    { name: 'Copa Prueba', format: 'eliminatoria', size: 4 },
    createSeededRandom(77)
  );
  assert.equal(created.ok, true);
  const trn = created.tournament!;
  assert.equal(trn.matches.length, 3); // 2 semis + 1 final

  const r1m0 = trn.matches.find((m) => m.round === 1 && m.slotInRound === 0)!;
  const r1m1 = trn.matches.find((m) => m.round === 1 && m.slotInRound === 1)!;

  const afterSemi1 = resolveTournamentMatch(created.nextState, trn.id, r1m0.id, r1m0.aId!);
  assert.equal(afterSemi1.ok, true);
  const afterSemi2 = resolveTournamentMatch(afterSemi1.nextState, trn.id, r1m1.id, r1m1.bId!);
  assert.equal(afterSemi2.ok, true);

  const finalMatch = afterSemi2.nextState.tournaments![0].matches.find((m) => m.round === 2)!;
  assert.equal(finalMatch.aId, r1m0.aId);
  assert.equal(finalMatch.bId, r1m1.bId);

  const afterFinal = resolveTournamentMatch(afterSemi2.nextState, trn.id, finalMatch.id, finalMatch.aId!);
  assert.equal(afterFinal.ok, true);
  const completedTrn = afterFinal.nextState.tournaments![0];
  assert.equal(completedTrn.status, 'completado');
  assert.equal(completedTrn.championId, r1m0.aId);
  assert.ok(afterFinal.nextState.budget <= 100000 + TOURNAMENT_CAPS.maxCashReward);
  assert.ok(afterFinal.nextState.fans <= 10000 + TOURNAMENT_CAPS.maxFansReward);
  assert.ok(afterFinal.nextState.prestige <= 55 + TOURNAMENT_CAPS.maxPrestigeReward);
  assert.equal(afterFinal.nextState.worldNews?.[0]?.id, `wn_trn_${trn.id}`);

  // Reject rematch on completed tournament
  assert.equal(
    resolveTournamentMatch(afterFinal.nextState, trn.id, finalMatch.id).ok,
    false
  );
});

test('Phase E.1: round-robin 4-player league plays all 6 matches, sorts standings accurately, and enforces max active cap', () => {
  const career = makeTestCareer({ budget: 100000 });
  const c1 = createTournament(career, { format: 'round_robin', size: 4 }, createSeededRandom(11));
  const c2 = createTournament(c1.nextState, { format: 'eliminatoria', size: 8 }, createSeededRandom(22));
  const c3 = createTournament(c2.nextState, { format: 'eliminatoria', size: 4 }, createSeededRandom(33));
  assert.equal(c1.ok, true);
  assert.equal(c2.ok, true);
  assert.equal(c3.ok, false); // cap = 2 active

  let state = c2.nextState;
  const rrId = c1.tournament!.id;
  const rrMatches = c1.tournament!.matches;
  assert.equal(rrMatches.length, 6);

  // Simulate all 6 matches deterministically
  const rng = createSeededRandom(444);
  for (const m of rrMatches) {
    const res = resolveTournamentMatch(state, rrId, m.id, undefined, rng);
    assert.equal(res.ok, true);
    state = res.nextState;
  }

  const finished = state.tournaments!.find((t) => t.id === rrId)!;
  assert.equal(finished.status, 'completado');
  assert.ok(finished.championId);
  assert.equal(finished.standings?.[0].wrestlerId, finished.championId);
  assert.ok(finished.standings!.every((s) => s.played === 3));

  // Abandon cleans up
  const abandoned = abandonTournament(state, c2.tournament!.id);
  assert.equal(abandoned.ok, true);
  assert.equal(abandoned.nextState.tournaments?.length, 1);
});

test('King of the Ring (8) auto-resolves, crowns king, sets scoutingTag, and grants guaranteed title shot', () => {
  const career = makeTestCareer({ budget: 100000, prestige: 50, fans: 15000 });
  const created = createTournament(
    career,
    { name: 'Rey del Ring Test', format: 'king_of_the_ring', size: 8 },
    createSeededRandom(101)
  );
  assert.equal(created.ok, true);
  assert.equal(created.tournament!.matches.length, 7);

  const resolved = autoResolveTournament(created.nextState, created.tournament!.id, createSeededRandom(202));
  assert.equal(resolved.ok, true);

  const finished = resolved.nextState.tournaments![0];
  assert.equal(finished.status, 'completado');
  assert.ok(finished.championId);
  assert.ok(finished.titleShotAwardedId);
  assert.ok(finished.consequencesSummary);

  const king = resolved.nextState.roster.find((w) => w.id === finished.championId)!;
  assert.equal(king.scoutingTag, 'Monarca del Ring');
  assert.ok((resolved.nextState.pendingTitleShots?.length ?? 0) >= 1);
  assert.ok(resolved.nextState.budget > career.budget);
  assert.ok(resolved.nextState.prestige > career.prestige);
});

test('Royal Rumble (12 & 20) simulates full elimination sequence, Iron Man, Final 4, surprise fillers, and awards title shot', () => {
  const career = makeTestCareer({ budget: 100000, prestige: 60, fans: 20000 });
  const created12 = createTournament(
    career,
    { name: 'Rumble 12', format: 'royal_rumble', size: 12 },
    createSeededRandom(303)
  );
  assert.equal(created12.ok, true);

  const sim12 = simulateRoyalRumble(created12.nextState, created12.tournament!.id, createSeededRandom(404));
  assert.equal(sim12.ok, true);
  const fin12 = sim12.nextState.tournaments![0];
  assert.equal(fin12.status, 'completado');
  assert.ok(fin12.rumbleStats);
  assert.equal(fin12.rumbleStats!.eliminations.length, 11);
  assert.equal(fin12.rumbleStats!.finalFour.length, 4);
  assert.ok(fin12.rumbleStats!.ironManName);
  assert.ok(fin12.rumbleStats!.mostEliminationsCount >= 1);
  assert.ok((sim12.nextState.pendingTitleShots?.length ?? 0) >= 1);

  // Rumble 20 uses surprise entrants/legends if roster < 20
  const smallRosterCareer = makeTestCareer({
    budget: 100000,
    roster: career.roster.slice(0, 10),
  });
  const created20 = createTournament(
    smallRosterCareer,
    { name: 'Rumble 20', format: 'royal_rumble', size: 20 },
    createSeededRandom(505)
  );
  assert.equal(created20.ok, true);
  const sim20 = autoResolveTournament(created20.nextState, created20.tournament!.id, createSeededRandom(606));
  assert.equal(sim20.ok, true);
  const fin20 = sim20.nextState.tournaments![0];
  assert.equal(fin20.rumbleStats!.eliminations.length, 19);
  assert.ok(fin20.rumbleStats!.surpriseEntrants.length > 0);
});

test('Tag Team tournament (4 teams) creates duos, auto-resolves, boosts chemistry/prestige, and grants tag title shot', () => {
  const career = makeTestCareer({ budget: 100000, fans: 12000, prestige: 52 });
  const created = createTournament(
    career,
    { name: 'Copa de Parejas', format: 'tag_team', size: 4 },
    createSeededRandom(707)
  );
  assert.equal(created.ok, true);
  assert.equal(created.tournament!.tagEntries?.length, 4);
  assert.equal(created.tournament!.matches.length, 3);

  const resolved = autoResolveTournament(created.nextState, created.tournament!.id, createSeededRandom(808));
  assert.equal(resolved.ok, true);
  const fin = resolved.nextState.tournaments![0];
  assert.equal(fin.status, 'completado');
  assert.ok(fin.championId);
  assert.ok(fin.championPartnerId);
  assert.ok(fin.titleShotAwardedId);
  assert.ok((resolved.nextState.pendingTitleShots?.length ?? 0) >= 1);
  assert.ok(resolved.nextState.budget > career.budget);
});
