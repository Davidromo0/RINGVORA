import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialCareer } from '../app/createInitialCareer';
import {
  applyBatchRenewals,
  buildShowRatingBreakdown,
  classifyInboxPriority,
  extractSegmentRatingBreakdown,
  getBatchRenewalCandidates,
  simulateMultipleWeeks,
  simulateQuickWeek,
  sortMessagesByPriority,
} from './weeklyOps';

function makeSeedCareer() {
  return createInitialCareer({
    name: 'Test Wrestling',
    shortCode: 'TWP',
    country: 'MX',
    city: 'Ciudad de México',
    focus: 'tecnica',
    primaryColor: '#E5A93C',
    campaignLength: 0,
    rosterQuality: 'equilibrado',
    difficulty: 'normal',
    managedCompanyId: 'mx_consejo',
  });
}

test('weeklyOps: extractSegmentRatingBreakdown parses star modifiers and derives base', () => {
  const breakdown = extractSegmentRatingBreakdown(
    [
      'Campeonato Mundial en juego (+0.25★)',
      'Sobreexposición: doble participación en la misma noche (-0.35★)',
      'Sin valor numérico',
    ],
    3.9
  );
  assert.equal(breakdown.length, 3);
  assert.equal(breakdown[0].kind, 'base');
  assert.equal(breakdown[0].delta, 4.0);
  assert.equal(breakdown[1].kind, 'bonus');
  assert.equal(breakdown[1].delta, 0.25);
  assert.equal(breakdown[2].kind, 'penalty');
  assert.equal(breakdown[2].delta, -0.35);
  const sum = breakdown.reduce((acc, item) => acc + item.delta, 0);
  assert.ok(Math.abs(sum - 3.9) < 0.001);
});

test('weeklyOps: buildShowRatingBreakdown lists non-zero modifiers cleanly', () => {
  const items = buildShowRatingBreakdown({
    baseOverall: 3.5,
    diversityBonus: 0.16,
    repetitionPenalty: -0.22,
    fundraisingAbusePenalty: 0,
    nextShowRatingMod: 0.1,
    collabBonus: 0.25,
  });
  assert.equal(items.length, 5);
  assert.equal(items[0].kind, 'base');
  assert.ok(items.some((i) => i.label.includes('Variedad') && i.delta === 0.16));
  assert.ok(items.some((i) => i.label.includes('Colaboración') && i.delta === 0.25));
  assert.ok(items.some((i) => i.label.includes('repetidos') && i.delta === -0.22));
});

test('weeklyOps: simulateQuickWeek auto-books empty card and attaches ratingBreakdown', () => {
  const initial = makeSeedCareer();
  const res = simulateQuickWeek(initial);
  assert.equal(res.ok, true);
  assert.equal(res.autoBooked, true);
  assert.ok(res.outcome);
  assert.ok(res.outcome.overallRating >= 0.75 && res.outcome.overallRating <= 5);
  assert.ok(Array.isArray(res.outcome.ratingBreakdown));
  assert.ok((res.outcome.ratingBreakdown?.length ?? 0) >= 1);
  assert.equal(res.nextState.screen, 'SHOW_RESULTS');
  assert.equal(res.outcome.week, initial.week);
  assert.equal(res.nextState.week, initial.week);
});

test('weeklyOps: simulateMultipleWeeks completes requested weeks and tracks deltas', () => {
  const initial = makeSeedCareer();
  const summary = simulateMultipleWeeks(initial, 4, {
    stopOnPendingEvent: false,
    stopOnUrgentContract: false,
    stopOnStarInjury: false,
    stopOnPPV: false,
  });
  assert.equal(summary.weeksSimulated, 4);
  assert.equal(summary.stopReason, 'completed');
  assert.equal(summary.endWeek, initial.week + 4);
  assert.equal(summary.weeklyLog.length, 4);
  assert.ok(summary.bestShow !== null);
  assert.equal(summary.cashDelta, summary.nextState.budget - initial.budget);
  assert.equal(summary.fansDelta, summary.nextState.fans - initial.fans);
  assert.equal(summary.prestigeDelta, summary.nextState.prestige - initial.prestige);
});

test('weeklyOps: simulateMultipleWeeks stops before PPV when stopOnPPV is true', () => {
  const initial = makeSeedCareer();
  const summary = simulateMultipleWeeks(initial, 6, {
    stopOnPendingEvent: false,
    stopOnUrgentContract: false,
    stopOnStarInjury: false,
    stopOnPPV: true,
  });
  assert.equal(summary.stopReason, 'ppv');
  assert.equal(summary.endWeek % 4, 0);
  assert.ok(summary.weeksSimulated >= 1 && summary.weeksSimulated < 6);
});

test('weeklyOps: applyBatchRenewals renews affordable wrestlers immutably and skips unaffordable', () => {
  const initial = makeSeedCareer();
  const candidates = getBatchRenewalCandidates(initial, 52, 24);
  assert.ok(candidates.length >= 2);
  const first = candidates[0];
  const second = candidates[1];

  // Afford exactly the first wrestler, not the second
  const tightState = { ...initial, budget: first.renewalCost };
  const result = applyBatchRenewals(tightState, [first.wrestler.id, second.wrestler.id], 24);

  assert.deepEqual(result.renewedIds, [first.wrestler.id]);
  assert.deepEqual(result.skippedIds, [second.wrestler.id]);
  assert.equal(result.totalCost, first.renewalCost);
  assert.equal(result.nextState.budget, 0);

  const renewed = result.nextState.roster.find((w) => w.id === first.wrestler.id)!;
  assert.equal(renewed.contractWeeks, first.wrestler.contractWeeks + 24);
  assert.equal(renewed.salary, first.newSalary);
  // Input state unchanged
  assert.equal(
    tightState.roster.find((w) => w.id === first.wrestler.id)!.contractWeeks,
    first.wrestler.contractWeeks
  );
});

test('weeklyOps: classifyInboxPriority and sortMessagesByPriority triage alta > media > baja', () => {
  const msgs = [
    { id: 'news_1', category: 'prensa' as const, tone: 'sky' as const, week: 5 },
    { id: 'exp_1', category: 'agentes' as const, tone: 'amber' as const, week: 5 },
    { id: 'board_debt', category: 'directiva' as const, tone: 'red' as const, week: 4 },
    { id: 'evt_1', category: 'gm' as const, tone: 'amber' as const, urgent: true, week: 5 },
  ];
  assert.equal(classifyInboxPriority(msgs[0]), 'baja');
  assert.equal(classifyInboxPriority(msgs[1]), 'media');
  assert.equal(classifyInboxPriority(msgs[2]), 'alta');
  assert.equal(classifyInboxPriority(msgs[3]), 'alta');

  const sorted = sortMessagesByPriority(msgs);
  assert.equal(sorted[0].id, 'evt_1');
  assert.equal(sorted[1].id, 'board_debt');
  assert.equal(sorted[2].id, 'exp_1');
  assert.equal(sorted[3].id, 'news_1');
});
