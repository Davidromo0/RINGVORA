import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialCareer } from '../app/createInitialCareer';
import { BookingSlot, ShowOutcome } from '../types/game';
import { hydrateCareerState } from './simulator';
import {
  STORY_ARC_PAYOFF_CAP,
  STORY_ARC_TEMPLATES,
  advanceStoryArcsAfterShow,
  cancelStoryArc,
  generatePpvPressConference,
  getArcProgressChip,
  getCurrentArcChapter,
  resolvePpvPressConference,
  resolveStoryArcDecision,
  slotMatchesStoryArc,
  startStoryArc,
} from './storyArcs';

function makeTestCareer(week = 1) {
  const base = createInitialCareer({
    name: 'Test Wrestling',
    shortCode: 'TST',
    country: 'MX',
    city: 'CDMX',
    primaryColor: '#E5A93C',
    focus: 'espectaculo',
    campaignLength: 0,
    rosterQuality: 'equilibrado',
    difficulty: 'normal',
    startingBudgetTier: 'medio',
  });
  return { ...base, week };
}

function makeOutcome(week: number): ShowOutcome {
  return {
    week,
    showTitle: `Show ${week}`,
    isPPV: week % 4 === 0,
    segments: [],
    overallRating: 3.5,
    tvRatingPoints: 1.8,
    weeklyRank: 2,
    countryLabel: 'México',
    financials: {
      ticketRevenue: 15000,
      merchRevenue: 4000,
      tvRevenue: 10000,
      sponsorRevenue: 2000,
      payrollExpense: 8000,
      arenaRent: 3000,
      productionExpense: 2000,
      netProfit: 18000,
      attendance: 1500,
      capacity: 2000,
    },
    fansDelta: 500,
    prestigeDelta: 1,
    rivalResults: [],
    summaryHeadline: `Resumen de la semana ${week}`,
  };
}

test('storyArcs: defines 6 templates with 4 to 6 chapters each and valid options', () => {
  assert.equal(STORY_ARC_TEMPLATES.length, 6);
  const expectedIds = new Set([
    'traicion',
    'regreso',
    'redencion',
    'invasion',
    'alianza_rota',
    'duelo_titulo',
  ]);
  for (const tpl of STORY_ARC_TEMPLATES) {
    assert.ok(expectedIds.has(tpl.id), `Unexpected template id: ${tpl.id}`);
    assert.ok(
      tpl.chapters.length >= 4 && tpl.chapters.length <= 6,
      `${tpl.id} has ${tpl.chapters.length} chapters`
    );
    tpl.chapters.forEach((ch, idx) => {
      assert.equal(ch.index, idx + 1);
      assert.equal(ch.options.length, 2);
    });
  }
});

test('storyArcs: links rivalry/faction, enforces max 2 active, matches slot and cancels cleanly', () => {
  let state = makeTestCareer(1);
  const [wA, wB, wC, wD, wE, wF] = state.roster;
  const factionId = state.factions?.[0]?.id ?? null;

  const first = startStoryArc(state, 'traicion', wA.id, wB.id, factionId);
  assert.equal(first.ok, true);
  assert.ok(first.arc);
  assert.equal(first.arc.factionId, factionId);
  assert.equal(getArcProgressChip(first.arc), 'Capítulo 1/5');
  assert.ok(first.nextState.rivalries.some((r) => r.id === first.arc!.rivalryId));
  state = first.nextState;

  const second = startStoryArc(state, 'regreso', wC.id, wD.id);
  assert.equal(second.ok, true);
  state = second.nextState;

  const third = startStoryArc(state, 'invasion', wE.id, wF.id);
  assert.equal(third.ok, false);

  const slot: BookingSlot = {
    slotIndex: 0,
    slotLabel: 'Segmento 1',
    category: 'segmento',
    matchType: 'Normal 1v1',
    promoType: 'Cara a Cara (Rivalidad)',
    storyline: 'venganza',
    wrestlerAId: wA.id,
    wrestlerBId: wB.id,
    wrestlerCId: null,
    wrestlerDId: null,
    championshipId: null,
    finishPreference: 'auto',
    sponsorId: '',
  };
  assert.equal(slotMatchesStoryArc(first.arc, slot), true);
  assert.equal(slotMatchesStoryArc(first.arc, { ...slot, promoType: 'Segmento Cómico' }), false);

  const cancelled = cancelStoryArc(state, second.arc!.id);
  const cancelledArc = cancelled.storyArcs?.find((a) => a.id === second.arc!.id);
  assert.equal(cancelledArc?.status, 'cancelada');
});

test('storyArcs: full 5-chapter arc advances via decisions and caps payoff bonus at +0.30', () => {
  let state = makeTestCareer(1);
  const [wA, wB] = state.roster;
  const started = startStoryArc(state, 'traicion', wA.id, wB.id);
  assert.equal(started.ok, true);
  state = started.nextState;
  const arcId = started.arc!.id;

  for (let chNum = 1; chNum <= 5; chNum++) {
    const arc = state.storyArcs!.find((a) => a.id === arcId)!;
    const ch = getCurrentArcChapter(arc)!;
    const matchingSlot: BookingSlot = {
      slotIndex: 0,
      slotLabel: `Slot ${chNum}`,
      category: ch.requiredCategory,
      matchType: ch.requiredMatchType ?? 'Normal 1v1',
      promoType: ch.requiredPromoType ?? 'Cara a Cara (Rivalidad)',
      storyline: 'venganza',
      wrestlerAId: wA.id,
      wrestlerBId: wB.id,
      wrestlerCId: null,
      wrestlerDId: null,
      championshipId: null,
      finishPreference: 'auto',
      sponsorId: '',
    };

    state = advanceStoryArcsAfterShow(state, [matchingSlot], makeOutcome(chNum));
    assert.equal(state.storyArcs!.find((a) => a.id === arcId)!.awaitingDecision, true);

    const resolved = resolveStoryArcDecision(state, arcId, ch.options[0].id);
    assert.equal(resolved.ok, true);
    state = resolved.nextState;
  }

  const finalArc = state.storyArcs!.find((a) => a.id === arcId)!;
  assert.equal(finalArc.status, 'completada');
  assert.equal(finalArc.payoffBonusApplied <= STORY_ARC_PAYOFF_CAP, true);
  assert.equal(finalArc.payoffBonusApplied, STORY_ARC_PAYOFF_CAP);
});

test('pressConference: generates varied scripts on PPV weeks and updates fans, GM relations, and feud heat', () => {
  const nonPpv = makeTestCareer(3);
  assert.equal(generatePpvPressConference(nonPpv), null);

  const ppv4 = makeTestCareer(4);
  const ppv8 = makeTestCareer(8);
  const conf4 = generatePpvPressConference(ppv4);
  const conf8 = generatePpvPressConference(ppv8);
  assert.ok(conf4 && conf8);
  assert.notEqual(conf4.title, conf8.title);
  assert.equal(conf4.options.length, 3);

  const initialFans = ppv4.fans;
  const relKey = Object.keys(ppv4.gmLeagueRelations ?? {})[0];
  assert.ok(relKey, 'expected rival GM relations to exist');
  const initialRel = ppv4.gmLeagueRelations![relKey].score;
  const initialHeat = ppv4.rivalries.find((r) => !r.resolved)!.heat;

  const stateWithConf = { ...ppv4, activePressConference: conf4 };
  const resolved = resolvePpvPressConference(stateWithConf, 'opt_provocador');
  assert.equal(resolved.ok, true);
  assert.ok(resolved.nextState.fans > initialFans);
  assert.ok(resolved.nextState.gmLeagueRelations![relKey].score < initialRel);
  assert.ok(resolved.nextState.rivalries.find((r) => !r.resolved)!.heat > initialHeat);
  assert.ok((resolved.nextState.nextShowRatingMod ?? 0) > (ppv4.nextShowRatingMod ?? 0));
  assert.ok((resolved.nextState.nextShowCrowdMod ?? 0) > (ppv4.nextShowCrowdMod ?? 0));
  assert.ok(conf4.subtitle.includes(ppv4.brand.city));
  assert.deepEqual(resolved.nextState.pressConferenceResolvedWeeks, [4]);
  assert.equal(generatePpvPressConference(resolved.nextState), null);

  // Verify corporativo grants sponsor cash bonus and later PPV weeks rotate across new scripts
  const ppv16 = makeTestCareer(16);
  const conf16 = generatePpvPressConference(ppv16);
  assert.ok(conf16 && conf16.title !== conf4.title);
  const corp = resolvePpvPressConference({ ...ppv16, activePressConference: conf16 }, 'opt_corporativo');
  assert.equal(corp.ok, true);
  assert.equal(corp.nextState.budget, ppv16.budget + 18000);
});

test('storyArcs: hydrateCareerState preserves defaults for legacy v0.7 saves', () => {
  const legacy = makeTestCareer(2);
  delete (legacy as Partial<typeof legacy>).storyArcs;
  delete (legacy as Partial<typeof legacy>).activePressConference;
  delete (legacy as Partial<typeof legacy>).pressConferenceResolvedWeeks;

  const hydrated = hydrateCareerState(legacy);
  assert.deepEqual(hydrated.storyArcs, []);
  assert.equal(hydrated.activePressConference, null);
  assert.deepEqual(hydrated.pressConferenceResolvedWeeks, []);
});
