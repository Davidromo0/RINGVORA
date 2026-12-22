import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createInitialCareer } from '../app/createInitialCareer';
import { buildExtendedFreeAgentPool, buildOfficialCompaniesEcosystem } from '../data/ecosystemGenerator';
import { buildSeasonEndSnapshot } from './careerHistory';
import { resolveBackButtonAction } from '../utils/nativeShell';
import type { BrandConfig } from '../types/game';

const TEST_BRAND: BrandConfig = {
  name: 'Vanguardia Pro',
  shortCode: 'VGP',
  country: 'US',
  city: 'Chicago',
  focus: 'espectaculo',
  primaryColor: '#E5A93C',
  campaignLength: 0,
  rosterQuality: 'equilibrado',
  difficulty: 'normal',
};

test('v2: buildSeasonEndSnapshot populates all 8 annual awards from live universe state', () => {
  const career = createInitialCareer(TEST_BRAND);
  const snap = buildSeasonEndSnapshot(career, 1, 48);

  // Core 4 awards
  assert.ok(snap.wrestlerOfTheYear.name.length > 0, 'wrestlerOfTheYear missing');
  assert.ok(snap.matchOfTheYear.title.length > 0, 'matchOfTheYear missing');
  assert.ok(snap.promotionOfTheYear.name.length > 0, 'promotionOfTheYear missing');
  assert.ok('rivalryOfTheYear' in snap, 'rivalryOfTheYear key missing');

  // New 4 awards completing 8/8
  assert.ok(snap.femaleWrestlerOfTheYear, 'femaleWrestlerOfTheYear missing');
  assert.ok(snap.femaleWrestlerOfTheYear.name.length > 0, 'femaleWrestlerOfTheYear name empty');
  assert.ok(snap.tagTeamOfTheYear, 'tagTeamOfTheYear missing');
  assert.ok(snap.tagTeamOfTheYear.name.length > 0, 'tagTeamOfTheYear name empty');
  assert.ok(snap.breakoutOfTheYear, 'breakoutOfTheYear missing');
  assert.ok(snap.breakoutOfTheYear.age <= 26, 'breakoutOfTheYear must be <= 26 years old');
  assert.ok(snap.gmOfTheYear, 'gmOfTheYear missing');
  assert.ok(snap.gmOfTheYear.name.length > 0, 'gmOfTheYear name empty');
  assert.equal(snap.gmOfTheYear.promotionName, snap.promotionOfTheYear.name);
});

test('v2: extended free agents fa_x1..fa_x8 have real local WebP portraits on disk', () => {
  const leagues = buildOfficialCompaniesEcosystem(1);
  const usedNames = new Set(leagues.flatMap((l) => l.roster.map((w) => w.name.toLowerCase())));
  const extFree = buildExtendedFreeAgentPool(usedNames, 1);

  assert.equal(extFree.length, 8, 'Expected 8 extended free agents');
  for (const w of extFree) {
    assert.ok(w.portraitUrl.startsWith('/src/assets/images/roster_portraits/fa_x'), `${w.id} missing fa_x portraitUrl`);
    const abs = path.resolve(process.cwd(), w.portraitUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(abs), `Portrait file missing on disk: ${abs}`);
    const stat = fs.statSync(abs);
    assert.ok(stat.size > 1000 && stat.size < 100_000, `Unexpected portrait size for ${w.id}: ${stat.size}`);
  }
});

test('v2: PWA manifest does not force landscape orientation lock', () => {
  const viteConfig = fs.readFileSync(path.resolve(process.cwd(), 'vite.config.ts'), 'utf8');
  assert.ok(!/orientation\s*:\s*['"]landscape['"]/.test(viteConfig), 'vite.config.ts still forces landscape orientation');
});

test('v2: Android hardware back button resolution prioritizes overlays -> hub -> exit', () => {
  assert.equal(
    resolveBackButtonAction({ hasOpenOverlay: true, isOnTitleOrShowResults: false, activeTab: 'mercado' }),
    'close_overlay'
  );
  assert.equal(
    resolveBackButtonAction({ hasOpenOverlay: true, isOnTitleOrShowResults: true, activeTab: 'hub' }),
    'close_overlay'
  );
  assert.equal(
    resolveBackButtonAction({ hasOpenOverlay: false, isOnTitleOrShowResults: false, activeTab: 'cartelera' }),
    'navigate_hub'
  );
  assert.equal(
    resolveBackButtonAction({ hasOpenOverlay: false, isOnTitleOrShowResults: false, activeTab: 'hub' }),
    'exit_app'
  );
  assert.equal(
    resolveBackButtonAction({ hasOpenOverlay: false, isOnTitleOrShowResults: true, activeTab: 'hub' }),
    'exit_app'
  );
});
