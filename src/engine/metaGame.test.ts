import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialCareer } from '../app/createInitialCareer';
import {
  ACHIEVEMENTS_CATALOG,
  START_SCENARIOS,
  buildSeasonGalaReport,
  calculateLegacyScore,
  evaluateAchievements,
  getHallOfFameInductees,
} from './metaGame';
import { hydrateCareerState } from './simulator';
import { simulateQuickWeek } from './weeklyOps';

function makeCareer() {
  return createInitialCareer({
    name: 'Liga Legado',
    shortCode: 'LGL',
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

test('metaGame: START_SCENARIOS defines strictly 3 distinct oficial presets and 0 propia presets', () => {
  assert.equal(START_SCENARIOS.length, 3);
  const ids = new Set(START_SCENARIOS.map((s) => s.id));
  assert.equal(ids.size, 3);
  assert.equal(START_SCENARIOS.filter((s) => s.companyMode === 'oficial').length, 3);
  assert.equal(
    START_SCENARIOS.filter((s) => (s.companyMode as string) === 'propia').length,
    0
  );
  assert.ok(START_SCENARIOS.some((s) => s.id === 'rescate_gigante'));
});

test('metaGame: ACHIEVEMENTS_CATALOG contains at least 25 unique achievements across all categories', () => {
  assert.ok(ACHIEVEMENTS_CATALOG.length >= 25);
  const ids = new Set(ACHIEVEMENTS_CATALOG.map((a) => a.id));
  assert.equal(ids.size, ACHIEVEMENTS_CATALOG.length);
  const cats = new Set(ACHIEVEMENTS_CATALOG.map((a) => a.category));
  assert.deepEqual(
    [...cats].sort(),
    ['economia', 'gestion', 'shows', 'titulos', 'universo']
  );
});

test('metaGame: evaluateAchievements reflects show progress cleanly', () => {
  const initial = makeCareer();
  const before = evaluateAchievements(initial);
  const firstShowBefore = before.find((a) => a.id === 'first_show');
  assert.equal(firstShowBefore?.unlocked, false);

  const quick = simulateQuickWeek(initial);
  assert.equal(quick.ok, true);
  const after = evaluateAchievements(quick.nextState);
  const firstShowAfter = after.find((a) => a.id === 'first_show');
  assert.equal(firstShowAfter?.unlocked, true);
});

test('metaGame: calculateLegacyScore sums breakdown exactly and maps rank label', () => {
  const state = makeCareer();
  const score = calculateLegacyScore(state);
  const sum = score.breakdown.reduce((acc, item) => acc + item.points, 0);
  assert.equal(score.totalPoints, sum);
  assert.equal(score.breakdown.length, 7);
  assert.ok(score.rankLabel.length > 0);
});

test('metaGame: getHallOfFameInductees returns sorted entries with valid scores', () => {
  const state = makeCareer();
  const entries = getHallOfFameInductees(state);
  assert.ok(entries.length >= 3);
  for (const e of entries) {
    assert.ok(e.score >= 25 && e.score <= 100);
    assert.ok(e.status === 'exaltado' || e.status === 'candidato');
  }
});

test('metaGame: buildSeasonGalaReport builds awards, standings, and progress metrics', () => {
  const state = simulateQuickWeek(makeCareer()).nextState;
  const report = buildSeasonGalaReport(state);
  assert.equal(report.season, 1);
  assert.equal(report.isComplete, false);
  assert.equal(report.showsInSeason, 1);
  assert.ok(report.snapshot.wrestlerOfTheYear.name.length > 0);
  assert.ok(report.snapshot.topStandings.length >= 1);
  assert.equal(report.achievementsTotal, ACHIEVEMENTS_CATALOG.length);
});

test('metaGame: v0.7 legacy save without lastCelebratedSeason hydrates cleanly to 0', () => {
  const legacyRaw = makeCareer();
  delete legacyRaw.lastCelebratedSeason;
  const hydrated = hydrateCareerState(legacyRaw);
  assert.equal(hydrated.lastCelebratedSeason, 0);
  const report = buildSeasonGalaReport(hydrated);
  assert.ok(report.legacy.totalPoints > 0);
});
