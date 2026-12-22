import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialCareer } from '../app/createInitialCareer';
import { createSeededRandom, setEngineRandom } from '../data/wrestlerFactory';
import { buildAutoBookedSlots, simulateWeekShow } from './simulator';
import {
  MANAGEMENT_DEPTH_CAPS,
  applyMatchLocalizedFatigue,
  applyWeeklyLocalizedRecovery,
  computeZoneWearForMatch,
  createDefaultStaffRoster,
  evaluateLockerRoom,
  evaluateManagementDepthShowModifier,
  getPeakFatigueZone,
  getStaffLevel,
  getStaffWeeklyPayroll,
  holdLockerRoomMeeting,
  rollLocalizedInjuryDetail,
  setCreativeDirective,
  setWrestlerRecoveryPlan,
  upgradeStaffMember,
} from './managementDepth';
import type { BrandConfig, CareerState, SegmentOutcome, Wrestler } from '../types/game';

function makeTestCareer(overrides?: Partial<CareerState>): CareerState {
  const brand: BrandConfig = {
    name: 'Test Depth Wrestling',
    shortCode: 'TDW',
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

function makeSegment(partial: Pick<SegmentOutcome, 'slotIndex' | 'category' | 'matchOrPromoName' | 'participants' | 'starRating'>): SegmentOutcome {
  return {
    ...partial,
    slotLabel: `Slot ${partial.slotIndex + 1}`,
    crowdReaction: 'Buena reacción',
    storyNarrative: 'Narrativa de prueba',
    highlights: [],
    rivalryHeatDelta: 0,
  };
}

test('Phase B parity: managementDepthEnabled=false produces identical show outcome for same seed', () => {
  const baseA = makeTestCareer({ managementDepthEnabled: false });
  baseA.booking = buildAutoBookedSlots(baseA);
  const baseB = structuredClone(baseA);

  try {
    setEngineRandom(createSeededRandom(202602));
    const runA = simulateWeekShow(baseA);

    setEngineRandom(createSeededRandom(202602));
    const runB = simulateWeekShow(baseB);

    assert.equal(runA.outcome.overallRating, runB.outcome.overallRating);
    assert.deepEqual(runA.outcome.ratingBreakdown, runB.outcome.ratingBreakdown);

    const depthLabels = (runA.outcome.ratingBreakdown ?? []).filter(
      (item) =>
        item.label.startsWith('Vestuario') ||
        item.label.startsWith('Dirección creativa') ||
        item.label.startsWith('Desgaste físico')
    );
    assert.equal(depthLabels.length, 0);
  } finally {
    setEngineRandom(Math.random);
  }
});

test('Phase B.1: evaluateLockerRoom detects ego clashes, fractured mood, and cliques', () => {
  const career = makeTestCareer();
  const tenseRoster: Wrestler[] = career.roster.map((w, idx) => ({
    ...w,
    personality: idx < 4 ? 'Showman Narcisista' : w.personality,
    morale: 42,
    psychology: {
      ...w.psychology,
      ego: 88,
      careerSatisfaction: 38,
      professionalism: 40,
      loyalty: 35,
    },
  }));

  const lr = evaluateLockerRoom(tenseRoster, career.staffRoster, undefined);
  assert.ok(lr.egosClashCount >= 4, `expected >= 4 clashes, got ${lr.egosClashCount}`);
  assert.equal(lr.mood, 'fracturado');
  assert.ok(lr.cliques.some((c) => c.includes('Showman Narcisista')));
});

test('Phase B.1: holdLockerRoomMeeting lifts morale, deducts cost, and enforces cooldown', () => {
  const career = makeTestCareer({
    budget: 200000,
    roster: makeTestCareer().roster.map((w) => ({
      ...w,
      morale: 55,
      psychology: { ...w.psychology, careerSatisfaction: 55 },
    })),
  });

  const beforeAvg =
    career.roster.reduce((sum, w) => sum + w.morale, 0) / career.roster.length;

  const first = holdLockerRoomMeeting(career);
  assert.equal(first.ok, true);
  assert.equal(first.cost, MANAGEMENT_DEPTH_CAPS.meetingCost);
  assert.equal(first.nextState.budget, 200000 - MANAGEMENT_DEPTH_CAPS.meetingCost);

  const afterAvg =
    first.nextState.roster.reduce((sum, w) => sum + w.morale, 0) / first.nextState.roster.length;
  assert.ok(afterAvg > beforeAvg);

  const secondSameWeek = holdLockerRoomMeeting(first.nextState);
  assert.equal(secondSameWeek.ok, false);
  assert.equal(secondSameWeek.cost, 0);
});

test('Phase B.2: localized fatigue varies by style and protects bodies under directive', () => {
  const staff = createDefaultStaffRoster(1);
  const aerialWear = computeZoneWearForMatch('Aéreo', 'Normal 1v1', 'equilibrada', staff);
  const powerhouseWear = computeZoneWearForMatch('Powerhouse', 'Normal 1v1', 'equilibrada', staff);
  const protectedWear = computeZoneWearForMatch('Aéreo', 'Jaula de Acero', 'proteger_cuerpo', staff);
  const normalCageWear = computeZoneWearForMatch('Aéreo', 'Jaula de Acero', 'equilibrada', staff);

  assert.ok(aerialWear.knees > aerialWear.neck);
  assert.ok(powerhouseWear.back > powerhouseWear.knees);
  assert.ok(protectedWear.back < normalCageWear.back);

  const career = makeTestCareer();
  const target: Wrestler = {
    ...career.roster[0],
    style: 'Aéreo',
    localizedFatigue: { neck: 20, back: 20, knees: 40, shoulder: 15 },
  };
  const worn = applyMatchLocalizedFatigue(target, 'Mesas y Escaleras', 'equilibrada', staff);
  assert.ok((worn.localizedFatigue?.knees ?? 0) > 40);
  const recovered = applyWeeklyLocalizedRecovery(worn, false, 2, staff);
  assert.ok((recovered.localizedFatigue?.knees ?? 100) < (worn.localizedFatigue?.knees ?? 0));
});

test('Phase B.2: rollLocalizedInjuryDetail is deterministic with injected RNG and recovery plans work', () => {
  const career = makeTestCareer({ budget: 100000 });
  const w: Wrestler = {
    ...career.roster[0],
    injuredWeeks: 3,
    localizedFatigue: { neck: 15, back: 30, knees: 90, shoulder: 10 },
  };
  const peak = getPeakFatigueZone(w.localizedFatigue);
  assert.equal(peak.zone, 'knees');

  const d1 = rollLocalizedInjuryDetail(w, 3, createSeededRandom(77));
  const d2 = rollLocalizedInjuryDetail(w, 3, createSeededRandom(77));
  assert.deepEqual(d1, d2);
  assert.equal(d1.severity, 'moderada');

  const seededState: CareerState = {
    ...career,
    roster: [w, ...career.roster.slice(1)],
  };

  const therapy = setWrestlerRecoveryPlan(seededState, w.id, 'terapia');
  assert.equal(therapy.ok, true);
  assert.equal(therapy.nextState.budget, 100000 - MANAGEMENT_DEPTH_CAPS.therapyWeeklyFee);
  assert.ok((therapy.nextState.roster[0].localizedFatigue?.knees ?? 90) < 90);

  const rushed = setWrestlerRecoveryPlan(therapy.nextState, w.id, 'acelerado');
  assert.equal(rushed.ok, true);
  assert.equal(rushed.nextState.roster[0].injuredWeeks, 2);
});

test('Phase B.3: staff upgrades respect budget, raise payroll, and modifiers respect hard caps', () => {
  const career = makeTestCareer({ budget: 500000 });
  assert.equal(getStaffWeeklyPayroll(career.staffRoster), 0);

  const upgraded = upgradeStaffMember(career, 'creative_director');
  assert.equal(upgraded.ok, true);
  assert.equal(getStaffLevel(upgraded.nextState.staffRoster, 'creative_director'), 2);
  assert.ok(getStaffWeeklyPayroll(upgraded.nextState.staffRoster) > 0);
  assert.ok(upgraded.nextState.budget < 500000);

  const withDirective = setCreativeDirective(upgraded.nextState, 'drama_tv');
  assert.equal(withDirective.creativeDirective, 'drama_tv');

  const dummySegments: SegmentOutcome[] = [
    makeSegment({ slotIndex: 0, category: 'segmento', matchOrPromoName: 'Promo A', participants: [career.roster[0].name], starRating: 3.5 }),
    makeSegment({ slotIndex: 1, category: 'segmento', matchOrPromoName: 'Promo B', participants: [career.roster[1].name], starRating: 3.6 }),
    makeSegment({ slotIndex: 2, category: 'combate', matchOrPromoName: 'Main Event', participants: [career.roster[0].name, career.roster[1].name], starRating: 4.0 }),
  ];

  // Disabled returns exact zero delta
  const off = evaluateManagementDepthShowModifier({
    enabled: false,
    lockerRoom: { mood: 'euforico', chemistry: 95, cohesion: 90, egosClashCount: 0, cliques: [], summary: '' },
    staffRoster: withDirective.staffRoster,
    directive: 'drama_tv',
    segments: dummySegments,
    rosterBeforeShow: career.roster,
  });
  assert.equal(off.total, 0);
  assert.equal(off.items.length, 0);

  // Max positive cap check
  const maxStaff = [
    {
      id: 's1',
      role: 'creative_director' as const,
      name: 'Max Creative',
      level: 4 as const,
      specialty: 'All',
      weeklySalary: 8500,
      hiredWeek: 1,
      bonusHint: '',
    },
  ];
  const high = evaluateManagementDepthShowModifier({
    enabled: true,
    lockerRoom: { mood: 'euforico', chemistry: 98, cohesion: 95, egosClashCount: 0, cliques: [], summary: '' },
    staffRoster: maxStaff,
    directive: 'drama_tv',
    segments: dummySegments,
    rosterBeforeShow: career.roster,
  });
  assert.ok(high.total <= MANAGEMENT_DEPTH_CAPS.totalMax);
  assert.ok(high.lockerRoomBonus <= MANAGEMENT_DEPTH_CAPS.lockerRoomMax);
  assert.ok(high.creativeStaffBonus <= MANAGEMENT_DEPTH_CAPS.creativeStaffMax);
  assert.ok(high.items.length >= 2);

  // Max negative cap check
  const exhaustedRoster = career.roster.map((w) => ({
    ...w,
    localizedFatigue: { neck: 95, back: 95, knees: 95, shoulder: 95 },
  }));
  const heavySegments: SegmentOutcome[] = Array.from({ length: 4 }, (_, idx) =>
    makeSegment({
      slotIndex: idx,
      category: 'combate',
      matchOrPromoName: `Match ${idx}`,
      participants: [exhaustedRoster[0].name, exhaustedRoster[1].name],
      starRating: 3.0,
    })
  );
  const low = evaluateManagementDepthShowModifier({
    enabled: true,
    lockerRoom: { mood: 'fracturado', chemistry: 20, cohesion: 20, egosClashCount: 6, cliques: [], summary: '' },
    staffRoster: createDefaultStaffRoster(1),
    directive: 'lucha_pura',
    segments: heavySegments,
    rosterBeforeShow: exhaustedRoster,
  });
  assert.ok(low.total >= MANAGEMENT_DEPTH_CAPS.totalMin);
  assert.ok(low.fatigueDrag >= MANAGEMENT_DEPTH_CAPS.fatigueDragMin);
  assert.ok(low.lockerRoomBonus >= MANAGEMENT_DEPTH_CAPS.lockerRoomMin);
});
