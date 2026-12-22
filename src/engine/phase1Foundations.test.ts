import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  getWrestlerVisuals,
  isKnownManifestAsset,
  resolveVisualFallbackStep,
} from '../data/renderLibrary';
import {
  deriveSubSystemSeed,
  hashStringToSeed,
  withSeededEngineRandom,
  engineRandom,
} from '../data/wrestlerFactory';
import { createInitialCareer } from '../app/createInitialCareer';
import { hydrateCareerState, simulateWeekShow } from './simulator';
import { migrateCareerSchema } from '../utils/saveManager';

test('Phase 1.4: renderLibrary never surfaces unapproved renders and falls back safely to own portrait then silhouette', () => {
  const approvedVis = getWrestlerVisuals({
    id: 'cal_1',
    name: 'El Jaguar Solís',
    accentColor: '#10B981',
    portraitUrl: '/src/assets/images/portraits/lucha_emerald.webp',
    gender: 'M',
  });
  assert.equal(approvedVis.identityStatus, 'approved');
  assert.equal(approvedVis.hasApprovedFullBody, true);
  assert.ok(approvedVis.fullBody && approvedVis.fullBody.endsWith('.webp'));

  const vis = getWrestlerVisuals({
    id: 'unrendered_test_wrestler',
    name: 'Luchador Pendiente',
    accentColor: '#10B981',
    portraitUrl: '/src/assets/images/portraits/lucha_emerald.webp',
    gender: 'M',
  });
  assert.notEqual(vis.identityStatus, 'approved');
  assert.equal(vis.fullBody, null);
  assert.equal(vis.hasApprovedFullBody, false);
  assert.equal(vis.portrait, '/src/assets/images/portraits/lucha_emerald.webp');
  assert.ok(vis.silhouette.includes('silhouette_m'));

  const retryStep = resolveVisualFallbackStep({
    visuals: vis,
    failedSource: 'portrait',
    retryCount: 0,
  });
  assert.equal(retryStep.action, 'retry');
  assert.equal(isKnownManifestAsset(vis.portrait), true);

  const silStep = resolveVisualFallbackStep({
    visuals: vis,
    failedSource: 'portrait',
    retryCount: 1,
  });
  assert.equal(silStep.action, 'fallback-silhouette');

  const errStep = resolveVisualFallbackStep({
    visuals: vis,
    failedSource: 'silhouette',
    retryCount: 1,
  });
  assert.equal(errStep.action, 'error');
});

test('Phase 1.6: campaignSeed derives reproducible subsystem seeds and simulateWeekShow is deterministic', () => {
  assert.equal(
    deriveSubSystemSeed(12345, 7, 'show'),
    deriveSubSystemSeed(12345, 7, 'show')
  );
  assert.notEqual(
    deriveSubSystemSeed(12345, 7, 'show'),
    deriveSubSystemSeed(12345, 8, 'show')
  );

  const seqA = withSeededEngineRandom(999, () => [engineRandom(), engineRandom(), engineRandom()]);
  const seqB = withSeededEngineRandom(999, () => [engineRandom(), engineRandom(), engineRandom()]);
  assert.deepEqual(seqA, seqB);

  const brandCfg = {
    name: 'Consejo Azteca Legacy',
    shortCode: 'CAL',
    country: 'MX' as const,
    city: 'Ciudad de México',
    focus: 'espectaculo' as const,
    primaryColor: '#10B981',
    campaignLength: 24 as const,
    rosterQuality: 'equilibrado' as const,
    difficulty: 'normal' as const,
    managedCompanyId: 'mx_consejo',
  };
  const base = createInitialCareer(brandCfg);
  const seeded = { ...base, campaignSeed: hashStringToSeed('test-determinism-seed-42') };
  const s1 = structuredClone(seeded);
  const s2 = structuredClone(seeded);

  // Fill slot 0 with a real singles match
  s1.booking[0].category = 'combate';
  s1.booking[0].wrestlerAId = s1.roster[0].id;
  s1.booking[0].wrestlerBId = s1.roster[1].id;
  s2.booking[0].category = 'combate';
  s2.booking[0].wrestlerAId = s2.roster[0].id;
  s2.booking[0].wrestlerBId = s2.roster[1].id;

  const r1 = simulateWeekShow(s1);
  const r2 = simulateWeekShow(s2);

  assert.equal(r1.outcome.overallRating, r2.outcome.overallRating);
  assert.equal(r1.outcome.showTitle, r2.outcome.showTitle);
  assert.equal(r1.outcome.segments[0]?.winnerName, r2.outcome.segments[0]?.winnerName);
  assert.equal(r1.nextState.budget, r2.nextState.budget);
  assert.equal(r1.nextState.fans, r2.nextState.fans);
});

test('Phase 1.8: tag-team title win, defense, and loss stay 100% atomic across belt, both partners, careerStats and TagTeam', () => {
  const base = createInitialCareer({
    name: 'Consejo Azteca Legacy',
    shortCode: 'CAL',
    country: 'MX',
    city: 'Ciudad de México',
    focus: 'espectaculo',
    primaryColor: '#10B981',
    campaignLength: 0,
    rosterQuality: 'equilibrado',
    difficulty: 'normal',
    managedCompanyId: 'mx_consejo',
  });
  const tagBelt = base.championships.find((c) => c.division === 'Parejas');
  assert.ok(tagBelt, 'Expected a Parejas championship in initial career');

  const maleRoster = base.roster.filter((w) => w.gender === 'M' && !w.tagTeamId);
  assert.ok(maleRoster.length >= 4);
  const [pA, pB, pC, pD] = maleRoster;

  // Ensure a clean vacant tag belt + registered TagTeam for pA & pB
  const teamAB = {
    id: 'team_test_ab',
    name: 'Dinastía Prueba',
    promotionId: 'player',
    memberIds: [pA.id, pB.id] as [string, string],
    chemistry: 88,
    wins: 0,
    losses: 0,
    finisher: 'Doble Sentón',
    active: true,
    titlesWon: 0,
    titleHistory: [],
  };

  let state = hydrateCareerState({
    ...base,
    campaignSeed: 777123,
    championships: base.championships.map((c) =>
      c.id === tagBelt.id ? { ...c, holderId: null, holderPartnerId: null, defenses: 0, reignHistory: [] } : c
    ),
    tagTeams: [teamAB, ...base.tagTeams],
  });

  // Week 1: Team AB wins vacant tag title
  state.booking[0].category = 'combate';
  state.booking[0].matchType = 'Combate en Parejas';
  state.booking[0].wrestlerAId = pA.id;
  state.booking[0].wrestlerCId = pB.id;
  state.booking[0].wrestlerBId = pC.id;
  state.booking[0].wrestlerDId = pD.id;
  state.booking[0].championshipId = tagBelt.id;
  state.booking[0].finishPreference = 'wrestlerA';

  const w1 = simulateWeekShow(state);
  const belt1 = w1.nextState.championships.find((c) => c.id === tagBelt.id)!;
  const rA1 = w1.nextState.roster.find((w) => w.id === pA.id)!;
  const rB1 = w1.nextState.roster.find((w) => w.id === pB.id)!;
  const t1 = w1.nextState.tagTeams.find((t) => t.id === 'team_test_ab');

  assert.equal(belt1.holderId, pA.id);
  assert.equal(belt1.holderPartnerId, pB.id);
  assert.ok(rA1.titlesHeld?.includes(tagBelt.id));
  assert.ok(rB1.titlesHeld?.includes(tagBelt.id));
  assert.ok((rA1.careerStats?.titleReigns ?? 0) >= 1);
  assert.ok((rB1.careerStats?.titleReigns ?? 0) >= 1);
  assert.equal(belt1.reignHistory[0]?.partnerId, pB.id);
  assert.ok(t1, 'Expected Dinastía Prueba tag team to persist');
  assert.equal(t1.titlesWon, 1);

  // Week 2: Team AB loses tag title to C & D
  let state2 = { ...w1.nextState, screen: 'PLAYING' as const };
  state2.booking[0].category = 'combate';
  state2.booking[0].matchType = 'Combate en Parejas';
  state2.booking[0].wrestlerAId = pA.id;
  state2.booking[0].wrestlerCId = pB.id;
  state2.booking[0].wrestlerBId = pC.id;
  state2.booking[0].wrestlerDId = pD.id;
  state2.booking[0].championshipId = tagBelt.id;
  state2.booking[0].finishPreference = 'wrestlerB';

  const w2 = simulateWeekShow(state2);
  const belt2 = w2.nextState.championships.find((c) => c.id === tagBelt.id)!;
  const rA2 = w2.nextState.roster.find((w) => w.id === pA.id)!;
  const rB2 = w2.nextState.roster.find((w) => w.id === pB.id)!;
  const rC2 = w2.nextState.roster.find((w) => w.id === pC.id)!;
  const rD2 = w2.nextState.roster.find((w) => w.id === pD.id)!;

  assert.equal(belt2.holderId, pC.id);
  assert.equal(belt2.holderPartnerId, pD.id);
  assert.ok(!rA2.titlesHeld?.includes(tagBelt.id));
  assert.ok(!rB2.titlesHeld?.includes(tagBelt.id));
  assert.ok(rC2.titlesHeld?.includes(tagBelt.id));
  assert.ok(rD2.titlesHeld?.includes(tagBelt.id));
  assert.equal(belt2.reignHistory[1]?.lostWeek, state2.week);
  assert.equal(belt2.reignHistory[1]?.lostToId, pC.id);
  assert.equal(belt2.reignHistory[0]?.defeatedId, pA.id);
});

test('Phase 1.7: legacy v1.1 fixture migrates cleanly and receives persistent campaignSeed', () => {
  const fixturePath = path.join(process.cwd(), 'tests', 'fixtures', 'legacy_v11_save.json');
  const raw = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
  const migrated = migrateCareerSchema(raw, 2);
  assert.ok(migrated, 'v1.1 save fixture should migrate cleanly');
  assert.ok(typeof migrated.campaignSeed === 'number' && migrated.campaignSeed > 0);
  assert.ok(migrated.brand.name.length > 0);
});
