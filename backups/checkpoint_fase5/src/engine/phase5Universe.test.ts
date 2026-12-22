import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { createInitialCareer } from '../app/createInitialCareer';
import {
  SCOUT_SPECIALISTS_CATALOG,
  computeScoutingPotentialRange,
  evaluateProspectOffer,
  generateAcademyProspect,
  getDeterministicPotentialArchetype,
  getPublicAcademyProspect,
  getPublicScoutingReport,
  searchPublicScoutingReports,
} from './scoutingSystem';
import {
  PROMOTION_BUSINESS_PERSONALITY_MAP,
  getBusinessPersonalityProfile,
  simulateRivalEcosystemWeek,
} from './rivalAI';
import {
  HALL_OF_FAME_THRESHOLDS,
  buildSeasonEndSnapshot,
  inductToHallOfFameIfEligible,
} from './careerHistory';
import { compactCareerForStorage, parseImportedCareerJson } from '../utils/saveManager';
import type {
  AcademyProspect,
  BrandConfig,
  PromotionBusinessPersonality,
  ScoutingReport,
  UniverseSeasonRecord,
  Wrestler,
} from '../types/game';

const TEST_BRAND: BrandConfig = {
  name: 'Test Phase 5 Wrestling',
  shortCode: 'TP5',
  country: 'MX',
  city: 'Ciudad de México',
  primaryColor: '#E5A93C',
  focus: 'espectaculo',
  rosterQuality: 'equilibrado',
  difficulty: 'normal',
  startingBudgetTier: 'medio',
  campaignLength: 0,
};

test('5.1 deterministic potential archetypes cover all 4 types across IDs', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 200; i += 1) {
    const id = `prospect_arch_test_${i}`;
    const a1 = getDeterministicPotentialArchetype(id);
    const a2 = getDeterministicPotentialArchetype(id);
    assert.equal(a1, a2, 'archetype must be deterministic by id');
    seen.add(a1);
  }
  assert.ok(seen.has('prodigio'));
  assert.ok(seen.has('estandar'));
  assert.ok(seen.has('late_bloomer'));
  assert.ok(seen.has('fracaso'));
});

test('5.1 scouting range tightens monotonically from baja to exacta with repeat scouting', () => {
  const r1 = computeScoutingPotentialRange({
    truePotential: 87,
    accuracy: 60,
    scoutExperience: 20,
    scoutedCount: 1,
    idSeed: 'tight_seed_1',
  });
  const r2 = computeScoutingPotentialRange({
    truePotential: 87,
    accuracy: 60,
    scoutExperience: 20,
    scoutedCount: 2,
    idSeed: 'tight_seed_1',
  });
  const r3 = computeScoutingPotentialRange({
    truePotential: 87,
    accuracy: 60,
    scoutExperience: 20,
    scoutedCount: 3,
    idSeed: 'tight_seed_1',
  });
  const r4 = computeScoutingPotentialRange({
    truePotential: 87,
    accuracy: 60,
    scoutExperience: 20,
    scoutedCount: 5,
    idSeed: 'tight_seed_1',
  });

  const spread = (r: { potentialMin: number; potentialMax: number }) =>
    r.potentialMax - r.potentialMin;

  assert.equal(r1.precisionLevel, 'baja');
  assert.equal(r1.potentialDiscovered, false);
  assert.ok(r2.discoveryPct > r1.discoveryPct);
  assert.ok(spread(r2) <= spread(r1));
  assert.ok(r3.discoveryPct > r2.discoveryPct);
  assert.ok(spread(r3) <= spread(r2));
  assert.equal(r4.precisionLevel, 'exacta');
  assert.equal(r4.potentialDiscovered, true);
  assert.equal(r4.potentialMin, 87);
  assert.equal(r4.potentialMax, 87);

  for (const scout of SCOUT_SPECIALISTS_CATALOG) {
    assert.equal(typeof scout.experience, 'number');
    assert.ok((scout.experience ?? 0) > 0);
    assert.ok(scout.accuracy > 0);
  }
});

test('5.1 public scouting and academy projections never leak undiscovered truePotential or archetype', () => {
  const hiddenReport: ScoutingReport = {
    id: 'rep_secret_1',
    week: 4,
    scoutId: 'scout_mx_aereo',
    scoutName: 'Héctor Valdés',
    source: 'agente_libre',
    wrestlerId: 'w_secret_1',
    wrestlerName: 'Sombra Oculta',
    promotionName: 'Circuito Libre',
    nationality: 'MX',
    ovr: 74,
    potentialMin: 78,
    potentialMax: 90,
    truePotential: 91,
    precisionLevel: 'baja',
    discoveryPct: 36,
    potentialDiscovered: false,
    scoutedCount: 1,
    personality: 'Calculador Frío',
    motivation: 'Ambición',
    estimatedSalary: 6500,
    verdict: 'Prospecto con margen de crecimiento.',
    highlights: ['Buen ritmo en el ring'],
  };

  const pubReport = getPublicScoutingReport(hiddenReport);
  assert.equal('truePotential' in pubReport, false);
  assert.equal(pubReport.confirmedPotential, undefined);
  assert.equal(pubReport.potentialMin, 78);
  assert.equal(pubReport.potentialMax, 90);

  // Searching the exact hidden truePotential MUST NOT match an undiscovered report
  const byHiddenVal = searchPublicScoutingReports([hiddenReport], '91');
  assert.equal(byHiddenVal.length, 0);
  // Searching visible fields MUST match
  assert.equal(searchPublicScoutingReports([hiddenReport], 'Sombra').length, 1);

  const revealedReport: ScoutingReport = {
    ...hiddenReport,
    id: 'rep_revealed_1',
    precisionLevel: 'exacta',
    discoveryPct: 100,
    potentialDiscovered: true,
    potentialMin: 91,
    potentialMax: 91,
  };
  assert.equal(getPublicScoutingReport(revealedReport).confirmedPotential, 91);
  assert.equal(searchPublicScoutingReports([revealedReport], '91').length, 1);

  const state = createInitialCareer(TEST_BRAND);
  const prospect: AcademyProspect = generateAcademyProspect(state, 'MX');
  const pubProspect = getPublicAcademyProspect({
    ...prospect,
    potentialDiscovered: false,
    precisionLevel: 'media',
    discoveryPct: 50,
  });
  assert.equal('truePotential' in pubProspect, false);
  assert.equal('potentialArchetype' in pubProspect, false);
  assert.equal(pubProspect.confirmedPotential, undefined);
});

test('5.1 evaluateProspectOffer rejects for economica, personal, and deportiva reasons', () => {
  const baseState = createInitialCareer(TEST_BRAND);
  const baseProspect: AcademyProspect = {
    id: 'pros_eval_1',
    name: 'Novato Prueba',
    alias: 'Prueba',
    gender: 'M',
    nationality: 'MX',
    age: 20,
    style: 'Aéreo',
    truePotential: 86,
    potentialMin: 80,
    potentialMax: 90,
    currentOvr: 68,
    skill: 68,
    mic: 62,
    charisma: 64,
    progressPct: 100,
    readyForPromotion: true,
    portraitUrl: '',
    avatar: baseState.roster[0].avatar,
    finisher: 'Plancha Estelar',
    bio: 'Talento formado en dojo.',
    personality: 'Líder Noble',
    motivations: ['Lealtad', 'Desarrollo'],
    preferredCountries: ['MX'],
    preferredBusinessPersonalities: ['Espectacular'],
    competingOffers: [
      {
        promotionId: 'mx_vertigo',
        promotionName: 'Vértigo',
        offeredSalary: 8000,
        week: 5,
      },
    ],
    rejectionHistory: [],
    createdWeek: 1,
  };

  const eco = evaluateProspectOffer(baseProspect, {
    weeklySalary: 5000,
    promotionCountry: 'MX',
    promotionPrestige: 75,
    businessPersonality: 'Espectacular',
    promisedMinutes: true,
  });
  assert.equal(eco.accepted, false);
  assert.equal(eco.reasonCategory, 'economica');

  const pers = evaluateProspectOffer(baseProspect, {
    weeklySalary: 9500,
    promotionCountry: 'JP',
    promotionPrestige: 50,
    businessPersonality: 'Espectacular',
    promisedMinutes: true,
  });
  assert.equal(pers.accepted, false);
  assert.equal(pers.reasonCategory, 'personal');

  const dep = evaluateProspectOffer(baseProspect, {
    weeklySalary: 9500,
    promotionCountry: 'MX',
    promotionPrestige: 55,
    businessPersonality: 'Tradicional',
    promisedMinutes: false,
  });
  assert.equal(dep.accepted, false);
  assert.equal(dep.reasonCategory, 'deportiva');

  const ok = evaluateProspectOffer(baseProspect, {
    weeklySalary: 9500,
    promotionCountry: 'MX',
    promotionPrestige: 75,
    businessPersonality: 'Espectacular',
    promisedMinutes: true,
  });
  assert.equal(ok.accepted, true);
});

test('5.2 all 11 promotions map across all 7 business personalities and simulate autonomously', () => {
  const mappedIds = Object.keys(PROMOTION_BUSINESS_PERSONALITY_MAP);
  assert.equal(mappedIds.length, 11);

  const uniquePersonalities = new Set<PromotionBusinessPersonality>(
    Object.values(PROMOTION_BUSINESS_PERSONALITY_MAP)
  );
  assert.equal(uniquePersonalities.size, 7);

  const juvenil = getBusinessPersonalityProfile({
    id: 'test_juv',
    philosophy: 'Espectáculo y Ratings',
    businessPersonality: 'Juvenil',
  });
  const intl = getBusinessPersonalityProfile({
    id: 'test_int',
    philosophy: 'Espectáculo y Ratings',
    businessPersonality: 'Internacional',
  });
  assert.ok(juvenil.targetAgeMax < intl.targetAgeMax);
  assert.ok(juvenil.youthPushBias > intl.youthPushBias);

  const baseState = createInitialCareer(TEST_BRAND);
  const hofLegend: Wrestler = {
    ...baseState.roster[0],
    id: 'leg_hof_keep_1',
    name: 'Leyenda Inmortal',
    retired: true,
    hallOfFame: {
      inductedWeek: 100,
      season: 3,
      score: 99,
      classLabel: 'Clase Temporada 3',
      headline: 'Exaltado al Salón',
    },
  };

  let leagues = baseState.leagues;
  let freeAgents = baseState.freeAgents;
  let retiredLegends = [...baseState.retiredLegends, hofLegend];
  for (let w = 1; w <= 16; w += 1) {
    const res = simulateRivalEcosystemWeek({
      week: w,
      leagues,
      freeAgents,
      retiredLegends,
      playerCountry: baseState.brand.country,
      counterProgramActive: false,
      isPPV: w % 4 === 0,
      diffRivalBoost: 0,
      yearTick: false,
    });
    leagues = res.updatedLeagues;
    freeAgents = res.updatedFreeAgents;
    retiredLegends = res.updatedLegends;
  }

  for (const lig of leagues) {
    assert.ok(lig.businessPersonality, `missing businessPersonality on ${lig.id}`);
    assert.ok(lig.roster.length >= 14 && lig.roster.length <= 40, `roster ${lig.roster.length} out of bounds on ${lig.id}`);
  }
  assert.ok(
    retiredLegends.some((l) => l.id === 'leg_hof_keep_1'),
    'HoF legend must never be evicted by rival ecosystem capping'
  );
});

test('5.3 HoF strict selectivity, enriched season snapshot, and 20-season compaction preservation', () => {
  const baseState = createInitialCareer(TEST_BRAND);

  const goodVeteran: Wrestler = {
    ...baseState.roster[0],
    id: 'vet_good_not_hof',
    name: 'Buen Veterano',
    ovr: 86,
    popularity: 88,
    careerStats: {
      matches: 220,
      wins: 130,
      losses: 90,
      mainEvents: 30,
      ppvAppearances: 50,
      titleReigns: 4,
      titleDefenses: 18,
      totalStarRating: 880,
      avgStarRating: 4.0,
      bestStarRating: 4.6,
      peakOvr: 88,
      peakPopularity: 90,
      daysAsChampionWeeks: 40,
    },
  };
  assert.equal(inductToHallOfFameIfEligible(goodVeteran, 240, baseState.brand.name).inducted, false);

  const trueLegend: Wrestler = {
    ...baseState.roster[0],
    id: 'vet_all_time_legend',
    name: 'Ícono Supremo',
    ovr: 94,
    popularity: 97,
    careerStats: {
      matches: HALL_OF_FAME_THRESHOLDS.minMatches + 20,
      wins: HALL_OF_FAME_THRESHOLDS.minWins + 25,
      losses: 120,
      mainEvents: 95,
      ppvAppearances: 110,
      titleReigns: HALL_OF_FAME_THRESHOLDS.minTitleReignsOrDefenses.reigns + 1,
      titleDefenses: 55,
      totalStarRating: 1300,
      avgStarRating: 4.19,
      bestStarRating: 4.95,
      peakOvr: 95,
      peakPopularity: 98,
      daysAsChampionWeeks: 180,
      memorableRivalriesCount: 5,
    },
  };
  const hofRes = inductToHallOfFameIfEligible(trueLegend, 480, baseState.brand.name);
  assert.equal(hofRes.inducted, true);
  assert.ok((hofRes.wrestler.careerStats?.legacyScore ?? 0) >= HALL_OF_FAME_THRESHOLDS.minCompositeScore);

  const snap = buildSeasonEndSnapshot(baseState, 1, 48);
  assert.ok(Array.isArray(snap.championsSnapshot) && snap.championsSnapshot.length > 0);
  assert.ok(Array.isArray(snap.promotionEvolution) && snap.promotionEvolution.length === 1 + baseState.leagues.length);
  assert.equal(typeof snap.transfersCount, 'number');
  assert.equal(typeof snap.retirementsCount, 'number');

  // 20-season compaction test
  const seasons: UniverseSeasonRecord[] = Array.from({ length: 20 }, (_, i) => ({
    ...snap,
    season: i + 1,
    startWeek: i * 48 + 1,
    endWeek: (i + 1) * 48,
  }));
  const hofList: Wrestler[] = Array.from({ length: 6 }, (_, i) => ({
    ...hofRes.wrestler,
    id: `hof_perm_${i}`,
    name: `Leyenda HoF ${i}`,
  }));
  const nonHofList: Wrestler[] = Array.from({ length: 60 }, (_, i) => ({
    ...goodVeteran,
    id: `ret_non_hof_${i}`,
    name: `Retirado ${i}`,
  }));
  const bloatedNews = Array.from({ length: 120 }, (_, i) => ({
    id: `wn_bloat_${i}`,
    week: i + 1,
    leagueName: baseState.brand.name,
    country: 'MX' as const,
    scope: 'nacional' as const,
    category: 'fichaje' as const,
    headline: `Noticia antigua ${i}`,
    detail: 'Detalle largo secundario para compactar',
  }));

  const compacted = compactCareerForStorage({
    ...baseState,
    universeHistory: seasons,
    universeRecords: {
      bestMatchEver: { title: 'Clásico', rating: 5.0, week: 400, promotionName: baseState.brand.name },
    },
    retiredLegends: [...hofList, ...nonHofList],
    worldNews: bloatedNews,
  });

  assert.equal(compacted.universeHistory?.length, 20, 'all 20 season summaries must survive compaction');
  assert.equal(compacted.universeRecords?.bestMatchEver?.rating, 5.0);
  const survivingHof = compacted.retiredLegends.filter((w) => Boolean(w.hallOfFame));
  assert.equal(survivingHof.length, 6, 'all HoF legends must survive compaction');
  assert.ok((compacted.worldNews?.length ?? 0) <= 14, 'old news should be trimmed');
  const byteSize = Buffer.byteLength(JSON.stringify(compacted), 'utf8');
  assert.ok(byteSize < 5 * 1024 * 1024, `compacted save ${byteSize} must fit under 5 MB`);
});

test('5.x legacy save fixtures load cleanly into Phase 5 schema', () => {
  const fixtureDir = path.resolve(process.cwd(), 'tests/fixtures');
  for (const file of ['legacy_v07_save.json', 'legacy_v11_save.json', 'legacy_v1_minimal.json']) {
    const raw = fs.readFileSync(path.join(fixtureDir, file), 'utf8');
    const parsed = parseImportedCareerJson(raw);
    assert.equal(parsed.ok, true, `fixture ${file} failed to load: ${parsed.error ?? ''}`);
    assert.ok(parsed.career, `fixture ${file} returned empty career`);
    for (const lig of parsed.career!.leagues) {
      assert.ok(lig.businessPersonality, `hydrated ${file} missing businessPersonality on ${lig.id}`);
    }
  }
});
