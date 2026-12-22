import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialCareer } from '../app/createInitialCareer';
import { createCompleteWrestler, withSeededEngineRandom } from '../data/wrestlerFactory';
import type { CareerState, RivalPromotion, ScoutingMissionFocus } from '../types/game';
import {
  applyDeepWeeklyRecovery,
  computeDeepMatchFatigueImpact,
  getDeepFatiguePenalty,
  getWrestlerRecoveryRate,
  setWrestlerLoadManagement,
} from './managementDepth';
import {
  MARKET_EVOLUTION_START_WEEK,
  MAX_ACTIVE_LEAGUES,
  MIN_ACTIVE_LEAGUES,
  acquireRivalPromotion,
  processMarketEvolutionWeek,
  setSubBrandRole,
  transferWrestlerWithSubBrand,
} from './marketEvolution';
import { simulateRivalEcosystemWeek } from './rivalAI';
import {
  SCOUT_SPECIALISTS_CATALOG,
  computeScoutingPotentialRange,
  hireScoutSpecialist,
  launchScoutingMission,
  progressAcademyWeek,
  progressScoutingMissionsWeek,
} from './scoutingSystem';
import { SAVE_SCHEMA_VERSION, compactCareerForStorage, migrateCareerSchema } from '../utils/saveManager';

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCareer(seed: string): CareerState {
  return createInitialCareer({
    name: 'TestVora',
    shortCode: 'TVR',
    country: 'MX',
    city: 'CDMX',
    primaryColor: '#E5A93C',
    philosophy: 'Tradición y Máscaras',
    rosterQuality: 'equilibrada',
    focus: 'Balanceado',
    campaignLength: 'ilimitada',
    difficulty: 'Normal',
    seed,
  } as unknown as Parameters<typeof createInitialCareer>[0]);
}

test('scouting: new focuses (expirando, indies, academias), fallible estimates & scout growth', () => {
  const base = makeCareer('scout-deep-1');
  const funded: CareerState = {
    ...base,
    budget: 250000,
    leagues: base.leagues.map((l, idx) =>
      idx === 0
        ? {
            ...l,
            roster: l.roster.map((w, wi) => (wi === 0 ? { ...w, contractWeeks: 6 } : w)),
          }
        : l
    ),
  };

  const hired = hireScoutSpecialist(funded, SCOUT_SPECIALISTS_CATALOG[0].id);
  assert.equal(hired.ok, true);
  const scout = hired.nextState.scouts![0];
  const initialExp = scout.experience ?? 40;
  const initialRegional = scout.regionalKnowledge?.[base.brand.country] ?? 0;

  const focuses: ScoutingMissionFocus[] = ['expirando', 'indies', 'academias'];
  let state = hired.nextState;
  for (const focus of focuses) {
    const launch = launchScoutingMission(state, {
      scoutId: scout.id,
      targetRegion: 'MX',
      targetStyle: 'Todos',
      focus,
    });
    assert.equal(launch.ok, true, `Should launch focus=${focus}`);
    state = launch.nextState;

    // Advance enough weeks to complete the mission
    for (let w = 0; w < 4; w++) {
      const step = progressScoutingMissionsWeek({
        ...state,
        week: state.week + w + 1,
      });
      state = {
        ...state,
        scouts: step.updatedScouts,
        activeScoutingMissions: step.activeMissions,
        scoutingReports: [...step.newReports, ...(state.scoutingReports ?? [])],
        academyProspects: [...step.discoveredProspects, ...(state.academyProspects ?? [])].slice(0, 8),
      };
      if (step.activeMissions.length === 0) break;
    }
  }

  const grownScout = state.scouts![0];
  assert.ok((grownScout.experience ?? 0) > initialExp, 'Scout should gain experience after missions');
  assert.ok(
    (grownScout.regionalKnowledge?.MX ?? 0) >= initialRegional,
    'Scout regional knowledge should be maintained or improve'
  );
  assert.ok((state.scoutingReports?.length ?? 0) >= 2, 'Missions should produce progressive reports');

  // Verify fallible estimate flag can trigger on low-precision partial scouting
  let sawMiss = false;
  for (let i = 0; i < 60; i++) {
    const res = computeScoutingPotentialRange({
      truePotential: 86,
      accuracy: 42,
      scoutExperience: 15,
      scoutEvaluation: 40,
      regionalKnowledge: 20,
      scoutedCount: 1,
      idSeed: `miss_probe_${i}`,
      allowEstimateError: true,
    });
    if (res.hadEstimateMiss) {
      sawMiss = true;
      break;
    }
  }
  assert.equal(sawMiss, true, 'Low-precision scouting with allowEstimateError must occasionally misestimate');
});

test('academy: rival poaching transfers prospect into rival roster and logs academyHistory', () => {
  const base = makeCareer('academy-poach-1');
  const rival = base.leagues[0];
  const initialRivalCount = rival.roster.length;

  const prospect = {
    id: 'pr_poach_test',
    name: 'Tadeo Testador',
    alias: 'Cometa',
    bio: 'Joven promesa ficticia para prueba de poaching.',
    age: 19,
    gender: 'M' as const,
    nationality: 'MX' as const,
    personality: 'Temerario Carismático' as const,
    style: 'Aéreo' as const,
    skill: 68,
    mic: 62,
    charisma: 64,
    currentOvr: 66,
    potentialMin: 80,
    potentialMax: 90,
    truePotential: 87,
    archetype: 'prodigio' as const,
    precisionLevel: 'media' as const,
    discoveryPct: 55,
    potentialDiscovered: false,
    scoutedCount: 2,
    progressPct: 80,
    readyForPromotion: true,
    mentorWrestlerId: null,
    loanedToLeagueId: null,
    loanWeeksRemaining: 0,
    finisher: 'Salto Astral',
    portraitUrl: '',
    createdWeek: 1,
    avatar: { ...base.roster[0].avatar },
    competingOffers: [
      {
        promotionId: rival.id,
        promotionName: rival.shortCode,
        offeredSalary: 3200,
        week: 1, // matured (>= 5 weeks old once week >= 6)
      },
    ],
  };

  let poachedTotal = 0;
  let lastHistoryOutcome: string | undefined;
  let survivorsAfter: NonNullable<CareerState['academyProspects']> = [prospect];
  withSeededEngineRandom(12345, () => {
    for (let w = 6; w <= 16; w++) {
      const step = progressAcademyWeek({
        ...base,
        week: w,
        academyProspects: survivorsAfter.map((p) => ({
          ...p,
          competingOffers: p.competingOffers?.map((o) => ({ ...o, week: w - 6 })),
        })),
      });
      if (step.poachedToLeagues.length > 0) {
        poachedTotal += step.poachedToLeagues.length;
        lastHistoryOutcome = step.historyRecords[0]?.outcome;
        survivorsAfter = step.prospects;
        break;
      }
      survivorsAfter = step.prospects;
    }
  });

  assert.equal(poachedTotal, 1, 'Matured rival offer should poach the prospect');
  assert.equal(lastHistoryOutcome, 'fichado_rival');
  assert.equal(survivorsAfter.some((p) => p.id === prospect.id), false);
  assert.ok(initialRivalCount > 0);
});

test('academy: prodigio develops faster than fracaso', () => {
  const base = makeCareer('academy-archetypes');
  const makeProspect = (id: string, archetype: 'prodigio' | 'fracaso') => ({
    id,
    name: `Prospecto ${id}`,
    alias: id,
    bio: 'Prueba de arquetipos',
    age: 19,
    gender: 'M' as const,
    nationality: 'MX' as const,
    personality: 'Temerario Carismático' as const,
    style: 'Técnico' as const,
    skill: 62,
    mic: 58,
    charisma: 60,
    currentOvr: 60,
    potentialMin: 75,
    potentialMax: 88,
    truePotential: archetype === 'prodigio' ? 91 : 72,
    archetype,
    precisionLevel: 'media' as const,
    discoveryPct: 50,
    potentialDiscovered: false,
    scoutedCount: 1,
    progressPct: 10,
    readyForPromotion: false,
    mentorWrestlerId: null,
    loanedToLeagueId: null,
    loanWeeksRemaining: 0,
    finisher: 'Llave Maestra',
    portraitUrl: '',
    createdWeek: 1,
    avatar: { ...base.roster[0].avatar },
    competingOffers: [],
  });

  let state: CareerState = {
    ...base,
    leagues: [], // isolate pure archetype growth from rival poaching
    academyProspects: [makeProspect('prod', 'prodigio'), makeProspect('bust', 'fracaso')],
  };
  withSeededEngineRandom(777, () => {
    for (let w = 0; w < 24; w++) {
      const step = progressAcademyWeek({ ...state, week: base.week + w + 1 });
      state = { ...state, academyProspects: step.prospects };
    }
  });

  const prod = state.academyProspects!.find((p) => p.id === 'prod')!;
  const bust = state.academyProspects!.find((p) => p.id === 'bust')!;
  assert.ok(
    prod.progressPct > bust.progressPct || prod.skill > bust.skill,
    `Expected prodigio (prog=${prod.progressPct}, skill=${prod.skill}) > fracaso (prog=${bust.progressPct}, skill=${bust.skill})`
  );
});

test('fatigue & recovery: young healthy vs veteran injury-prone, tour wear, overload risk & load management', () => {
  const youngHealthy = createCompleteWrestler({
    id: 'ft_young',
    name: 'Joven Fénix',
    alias: 'Fénix',
    bio: 'Atleta joven en prueba de recuperación.',
    age: 22,
    gender: 'M',
    nationality: 'MX',
    personality: 'Temerario Carismático',
    tier: 'Promesa',
    style: 'Aéreo',
    alignment: 'Face',
    skill: 76,
    mic: 70,
    charisma: 75,
    popularity: 68,
    salary: 3500,
    finisher: 'Vuelo Solar',
    currentWeek: 1,
  });
  youngHealthy.stamina = 40;
  youngHealthy.injuryHistoryCount = 0;

  const veteran = createCompleteWrestler({
    id: 'ft_vet',
    name: 'Veterano Hierro',
    alias: 'Hierro',
    bio: 'Veterano experimentado en prueba de recuperación.',
    age: 40,
    gender: 'M',
    nationality: 'MX',
    personality: 'Guerrero Estoico',
    tier: 'Estelar',
    style: 'Powerhouse',
    alignment: 'Heel',
    skill: 78,
    mic: 76,
    charisma: 74,
    popularity: 76,
    salary: 5000,
    finisher: 'Martillo Total',
    currentWeek: 1,
  });
  veteran.stamina = 40;
  veteran.injuryHistoryCount = 3;

  const youngRate = getWrestlerRecoveryRate(youngHealthy, 2, 2);
  const vetRate = getWrestlerRecoveryRate(veteran, 2, 2);
  assert.ok(youngRate > vetRate, `Young recovery (${youngRate}) must beat veteran recovery (${vetRate})`);

  const normalImpact = computeDeepMatchFatigueImpact(veteran, {
    baseStaminaDrain: 18,
    isExtreme: true,
    onTour: true,
  });
  assert.ok(normalImpact.travelFatigueDelta > 0, 'Tour must add travel fatigue');
  assert.ok(normalImpact.accumulatedFatigueDelta >= 12, 'Extreme match must build accumulated fatigue');

  const overloaded = {
    ...veteran,
    accumulatedFatigue: 84,
    travelFatigue: 68,
    consecutiveBookedWeeks: 7,
    stamina: 28,
  };
  const pen = getDeepFatiguePenalty(overloaded);
  assert.equal(pen.isExhausted, true);
  assert.ok(pen.ratingPenalty > 0.25);
  assert.ok(pen.injuryRiskMult > 1.8);

  const restRecovered = applyDeepWeeklyRecovery({ ...overloaded, loadManagement: 'descanso' }, false, {
    medLevel: 2,
    trainingLevel: 2,
  });
  assert.ok(restRecovered.stamina > overloaded.stamina);
  assert.ok((restRecovered.accumulatedFatigue ?? 0) < overloaded.accumulatedFatigue);
  assert.equal(restRecovered.consecutiveBookedWeeks, 0);

  const base = makeCareer('load-mgmt-test');
  const firstId = base.roster[0].id;
  const toggled = setWrestlerLoadManagement(base, firstId, 'ligero');
  assert.equal(toggled.ok, true);
  assert.equal(toggled.nextState.roster[0].loadManagement, 'ligero');

  // Verify rivalAI updates deep fatigue/recovery fields on rival rosters
  const aiTick = withSeededEngineRandom(2026, () =>
    simulateRivalEcosystemWeek({
      leagues: base.leagues,
      freeAgents: base.freeAgents,
      retiredLegends: base.retiredLegends,
      playerCountry: base.brand.country,
      counterProgramActive: false,
      isPPV: false,
      diffRivalBoost: 0,
      week: 2,
      yearTick: false,
    })
  );
  const allRivalWrestlers = aiTick.updatedLeagues.flatMap((l) => l.roster);
  assert.ok(
    allRivalWrestlers.some((w) => (w.consecutiveBookedWeeks ?? 0) >= 1 && (w.accumulatedFatigue ?? 0) > 0),
    'Rival AI must track consecutiveBookedWeeks and accumulatedFatigue on booked talent'
  );
});

test('end game: 20-season multi-seed market evolution produces organic diverse corporate transformations without NaN/collapse', () => {
  const seeds = [101, 2029, 88421];
  const signatures: string[] = [];

  for (const seed of seeds) {
    const rng = makeRng(seed);
    let state = makeCareer(`endgame-20s-${seed}`);
    // Pre-Season 3 guard: must stay untouched at week 96
    const preCheck = processMarketEvolutionWeek({ ...state, week: MARKET_EVOLUTION_START_WEEK - 1 }, rng);
    assert.equal(preCheck.corporateHistory.length, 0, 'No corporate events before Season 3');

    const kindCounts: Record<string, number> = {};
    for (let week = MARKET_EVOLUTION_START_WEEK; week <= 960; week++) {
      // Simulate realistic cyclical financial pressure & growth across 20 seasons
      const driftedLeagues: RivalPromotion[] = state.leagues.map((l, idx) => {
        const wave = Math.sin(week / 18 + idx * 1.7 + seed) * 26000;
        const slump = rng() < 0.045 ? -85000 : 0;
        const boom = rng() < 0.055 ? 70000 : 0;
        const nextBudget = Math.max(-40000, Math.round(l.budget + wave + slump + boom - (l.debt ?? 0) * 0.02));
        return {
          ...l,
          budget: nextBudget,
          prestige: Math.min(98, Math.max(22, l.prestige + (slump < 0 ? -1 : boom > 0 ? 1 : 0))),
        };
      });

      const res = processMarketEvolutionWeek(
        {
          ...state,
          week,
          leagues: driftedLeagues,
        },
        rng
      );

      state = {
        ...state,
        week,
        leagues: res.leagues,
        defunctLeagues: res.defunctLeagues,
        freeAgents: res.freeAgents,
        corporateHistory: res.corporateHistory,
      };

      assert.ok(
        state.leagues.length >= MIN_ACTIVE_LEAGUES && state.leagues.length <= MAX_ACTIVE_LEAGUES + 1,
        `Seed ${seed} week ${week}: active leagues out of bounds (${state.leagues.length})`
      );
      for (const l of state.leagues) {
        assert.equal(Number.isFinite(l.budget), true, 'League budget must stay finite');
        assert.equal(Number.isFinite(l.debt ?? 0), true, 'League debt must stay finite');
        assert.equal(Number.isFinite(l.prestige), true, 'League prestige must stay finite');
      }
    }

    for (const ev of state.corporateHistory ?? []) {
      kindCounts[ev.kind] = (kindCounts[ev.kind] ?? 0) + 1;
    }

    assert.ok((state.corporateHistory?.length ?? 0) >= 4, `Seed ${seed}: expected multiple corporate events over 20 seasons`);
    signatures.push(
      `${(state.corporateHistory ?? []).slice(0, 6).map((e) => `${e.kind}:${e.week}`).join('|')}#${state.leagues.map((l) => l.shortCode).sort().join(',')}`
    );
  }

  assert.equal(
    new Set(signatures).size,
    seeds.length,
    '20-season corporate trajectories must differ across independent seeds (non-scripted)'
  );
});

test('player acquisitions & sub-brands: buy as sub-brand, change role, send down, call up, and absorb', () => {
  const base = makeCareer('player-ma-test');
  const rich: CareerState = { ...base, budget: 9_000_000 };
  const targetA = rich.leagues[0];
  const targetB = rich.leagues[1];

  const subRes = acquireRivalPromotion(rich, targetA.id, 'submarca', 'regional');
  assert.equal(subRes.ok, true);
  const sub = subRes.nextState.leagues.find((l) => l.id === targetA.id)!;
  assert.equal(sub.isPlayerSubBrand, true);
  assert.equal(sub.subBrandRole, 'regional');

  const roleRes = setSubBrandRole(subRes.nextState, targetA.id, 'desarrollo');
  assert.equal(roleRes.ok, true);
  assert.equal(roleRes.nextState.leagues.find((l) => l.id === targetA.id)!.subBrandRole, 'desarrollo');

  const sendCandidate = roleRes.nextState.roster.find((w) => !w.titleHeld)!;
  const downRes = transferWrestlerWithSubBrand(roleRes.nextState, targetA.id, sendCandidate.id, 'send_down');
  assert.equal(downRes.ok, true);
  assert.equal(downRes.nextState.leagues.find((l) => l.id === targetA.id)!.roster.some((w) => w.id === sendCandidate.id), true);

  const upRes = transferWrestlerWithSubBrand(downRes.nextState, targetA.id, sendCandidate.id, 'call_up');
  assert.equal(upRes.ok, true);
  assert.equal(upRes.nextState.roster.some((w) => w.id === sendCandidate.id), true);

  const absRes = acquireRivalPromotion(upRes.nextState, targetB.id, 'absorber');
  assert.equal(absRes.ok, true);
  assert.equal(absRes.nextState.leagues.some((l) => l.id === targetB.id), false);
  assert.equal((absRes.nextState.defunctLeagues ?? []).some((l) => l.id === targetB.id), true);
});

test('save migration v2 -> v3 and storage compaction bounds', () => {
  const base = makeCareer('migrate-v3');
  assert.equal(SAVE_SCHEMA_VERSION, 3);
  const legacy = { ...base } as Record<string, unknown>;
  delete legacy.corporateHistory;
  delete legacy.defunctLeagues;
  delete legacy.academyHistory;
  delete legacy.marketEvolutionEnabled;

  const migrated = migrateCareerSchema(legacy as unknown as CareerState, 2);
  assert.ok(migrated, 'Migrated career must not be null');
  assert.equal(migrated.marketEvolutionEnabled, true);
  assert.ok(Array.isArray(migrated.corporateHistory));
  assert.ok(Array.isArray(migrated.defunctLeagues));
  assert.ok(Array.isArray(migrated.academyHistory));

  const bloated: CareerState = {
    ...migrated,
    corporateHistory: Array.from({ length: 120 }, (_, i) => ({
      id: `ch_${i}`,
      week: 100 + i,
      season: 3,
      kind: 'nueva_empresa' as const,
      headline: `Evento ${i}`,
      detail: `Detalle ${i}`,
      actorLeagueIds: [`p_${i}`],
      actorNames: [`Promo ${i}`],
    })),
    academyHistory: Array.from({ length: 75 }, (_, i) => ({
      week: i + 1,
      season: 1,
      prospectName: `Joven ${i}`,
      style: 'Técnico' as const,
      outcome: 'graduado' as const,
      detail: `Graduado ${i}`,
    })),
  };
  const compacted = compactCareerForStorage(bloated);
  assert.ok((compacted.corporateHistory?.length ?? 0) <= 80);
  assert.ok((compacted.academyHistory?.length ?? 0) <= 40);
});
