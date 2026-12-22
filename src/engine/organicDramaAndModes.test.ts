import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MATCH_MODE_GROUPS,
  MATCH_TYPES,
  MATCH_TYPES_BY_MODE,
} from '../components/cartelera/carteleraHelpers';
import { buildTagTeamsForRoster } from '../data/ecosystemGenerator';
import { createInitialCareer } from '../app/createInitialCareer';
import {
  evaluateFactionMatchImpact,
  processFactionsWeeklyEvolution,
  seedInitialFactionsForPromotion,
} from './factionsSystem';
import {
  applyOrganicDramaEventChoice,
  buildOrganicDramaEventTemplates,
  processOrganicRosterDramaWeekly,
} from './organicDrama';
import {
  applyDynamicEventChoice,
  getMatchModeGroup,
  getStipulationCost,
  isFourWayMatchType,
  isTagMatchType,
  isTripleMatchType,
} from './simulator';
import { CareerState } from '../types/game';

function makeStarterCareer(): CareerState {
  return createInitialCareer({
    name: 'RingSide Test',
    shortCode: 'RST',
    country: 'MX',
    city: 'Ciudad de México',
    primaryColor: '#E5A93C',
    secondaryColor: '#0B0E14',
    focus: 'espectaculo',
    difficulty: 'equilibrado',
    rosterQuality: 'equilibrado',
    mode: 'custom',
    womensDivision: true,
    arenaName: 'Arena Central',
  } as any);
}

test('match mode groups cover every MatchType cleanly with expanded 2v2, 3way, and 4way pools', () => {
  assert.ok(MATCH_TYPES_BY_MODE['1v1'].length >= 13);
  assert.ok(MATCH_TYPES_BY_MODE['2v2'].length >= 4);
  assert.ok(MATCH_TYPES_BY_MODE['3way'].length >= 5);
  assert.ok(MATCH_TYPES_BY_MODE['4way'].length >= 5);

  const groupedTotal = MATCH_MODE_GROUPS.reduce(
    (sum, g) => sum + MATCH_TYPES_BY_MODE[g.id].length,
    0
  );
  assert.equal(groupedTotal, MATCH_TYPES.length);
  assert.equal(new Set(MATCH_TYPES).size, MATCH_TYPES.length);

  for (const mt of MATCH_TYPES_BY_MODE['1v1']) {
    assert.equal(getMatchModeGroup(mt), '1v1');
    assert.equal(isTagMatchType(mt), false);
    assert.equal(isTripleMatchType(mt), false);
    assert.equal(isFourWayMatchType(mt), false);
    assert.ok(getStipulationCost(mt) >= 0);
  }
  for (const mt of MATCH_TYPES_BY_MODE['2v2']) {
    assert.equal(getMatchModeGroup(mt), '2v2');
    assert.equal(isTagMatchType(mt), true);
    assert.ok(getStipulationCost(mt) > 0);
  }
  for (const mt of MATCH_TYPES_BY_MODE['3way']) {
    assert.equal(getMatchModeGroup(mt), '3way');
    assert.equal(isTripleMatchType(mt), true);
    assert.ok(getStipulationCost(mt) > 0);
  }
  for (const mt of MATCH_TYPES_BY_MODE['4way']) {
    assert.equal(getMatchModeGroup(mt), '4way');
    assert.equal(isFourWayMatchType(mt), true);
    assert.ok(getStipulationCost(mt) > 0);
  }
});

test('buildTagTeamsForRoster creates larger tag divisions with unique members', () => {
  const career = makeStarterCareer();
  const cleanRoster = career.roster.map((w) => ({ ...w, tagTeamId: null }));
  const teams = buildTagTeamsForRoster('test_promo', cleanRoster, 6);
  assert.ok(teams.length >= 4, `Expected >= 4 teams, got ${teams.length}`);

  const seen = new Set<string>();
  for (const t of teams) {
    assert.equal(t.memberIds.length, 2);
    assert.notEqual(t.memberIds[0], t.memberIds[1]);
    assert.equal(seen.has(t.memberIds[0]), false);
    assert.equal(seen.has(t.memberIds[1]), false);
    seen.add(t.memberIds[0]);
    seen.add(t.memberIds[1]);
  }
});

test('seedInitialFactionsForPromotion creates up to 3 factions on large rosters and ally bonus works', () => {
  const career = makeStarterCareer();
  const baseRoster = career.roster.map((w) => ({ ...w, factionId: null }));
  const seeded = seedInitialFactionsForPromotion('player', 'Test', baseRoster, 1, 3);
  assert.ok(seeded.factions.length >= 2);
  if (baseRoster.length >= 20) {
    assert.equal(seeded.factions.length, 3);
  }

  // Allied faction synergy in evaluateFactionMatchImpact
  const fA = { ...seeded.factions[0], alliedFactionId: seeded.factions[1].id, rivalFactionId: null };
  const fB = { ...seeded.factions[1], alliedFactionId: seeded.factions[0].id, rivalFactionId: null };
  const pA = seeded.roster.find((w) => w.id === fA.memberIds[0])!;
  const pB = seeded.roster.find((w) => w.id === fB.memberIds[0])!;
  const impact = evaluateFactionMatchImpact([pA, pB], [fA, fB], career.booking[0]);
  assert.ok(impact.starMod > 0);
  assert.ok(impact.factionNote?.includes('Alianza estratégica'));
});

test('organic drama templates build and mutate rivalries, teams, wantsToLeave, and news cleanly', () => {
  const career = makeStarterCareer();
  const healthy = career.roster.filter((w) => !w.retired && w.injuredWeeks === 0);
  const templates = buildOrganicDramaEventTemplates(career, healthy);
  assert.ok(templates.length >= 4, `Expected >= 4 organic templates, got ${templates.length}`);

  const betrayEvt = templates.find((t) => t.templateId === 'org_traicion_pareja');
  if (betrayEvt) {
    const res = applyDynamicEventChoice({ ...career, pendingEvent: betrayEvt }, 'org_betray_team');
    assert.ok(res.nextState.rivalries.length >= career.rivalries.length);
    assert.ok((res.nextState.worldNews?.length ?? 0) > (career.worldNews?.length ?? 0));
    assert.ok(res.feedback.includes('Traición'));
  }

  const leaveEvt = templates.find((t) => t.templateId === 'org_estrella_quiere_irse');
  assert.ok(leaveEvt);
  const leaveRes = applyOrganicDramaEventChoice('org_leave_hardball', leaveEvt, {
    state: career,
    roster: career.roster,
    tagTeams: career.tagTeams,
    factions: career.factions ?? [],
    rivalries: career.rivalries,
  });
  assert.equal(leaveRes.handled, true);
  const flagged = leaveRes.roster.find((w) => w.id === leaveEvt.involvedWrestlerId);
  assert.equal(flagged?.satisfactionLog.wantsToLeave, true);
  assert.equal(leaveRes.newsItems.length, 1);

  const demandEvt = templates.find((t) => t.templateId === 'org_exige_oportunidad');
  assert.ok(demandEvt);
  const demandRes = applyOrganicDramaEventChoice('org_demand_promise', demandEvt, {
    state: career,
    roster: career.roster,
    tagTeams: career.tagTeams,
    factions: career.factions ?? [],
    rivalries: career.rivalries,
  });
  assert.equal(demandRes.handled, true);
  const promised = demandRes.roster.find((w) => w.id === demandEvt.involvedWrestlerId);
  assert.equal(promised?.contract.promisedTitleShot, true);
});

test('weekly organic drama & faction evolution run without crashing across multiple weeks', () => {
  const career = makeStarterCareer();
  let roster = career.roster;
  let tagTeams = career.tagTeams;
  let rivalries = career.rivalries;
  let factions = career.factions ?? [];
  let totalNews = 0;

  for (let w = 2; w <= 26; w++) {
    const facRes = processFactionsWeeklyEvolution({
      roster,
      factions,
      promotionId: 'player',
      promotionName: career.brand.name,
      week: w,
      country: career.brand.country,
      playerCountry: career.brand.country,
    });
    roster = facRes.roster;
    factions = facRes.factions;
    totalNews += facRes.newsItems.length;

    const orgRes = processOrganicRosterDramaWeekly({
      roster,
      tagTeams,
      rivalries,
      week: w,
      promotionName: career.brand.name,
      country: career.brand.country,
    });
    roster = orgRes.roster;
    tagTeams = orgRes.tagTeams;
    rivalries = orgRes.rivalries;
    totalNews += orgRes.newsItems.length;
  }

  assert.ok(totalNews >= 1, 'Expected at least 1 organic faction or locker-room headline over 25 weeks');
});
