import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createInitialCareer } from '../app/createInitialCareer';
import { CANONICAL_CHARACTER_BY_ID } from './characterCatalog';
import { GM_PORTRAIT_LIBRARY } from './gms';
import { isKnownManifestAsset } from './renderLibrary';
import { CANONICAL_RENDER_PORTRAITS } from './canonicalRenderPortraits';
import { getPortraitEntry } from './portraits';
import { buildUniqueBiography } from './wrestlerIdentities';
import { syncBioCurrentAge } from '../utils/ageConsistency';
import { BrandConfig, CareerState, Wrestler } from '../types/game';
import { simulateRivalEcosystemWeek } from '../engine/rivalAI';

function collectUniqueRuntimeWrestlers(career: CareerState): Wrestler[] {
  const seen = new Set<string>();
  const out: Wrestler[] = [];
  const pools = [
    career.roster,
    career.freeAgents,
    career.retiredLegends,
    ...career.leagues.map((l) => l.roster),
  ];
  for (const pool of pools) {
    for (const w of pool) {
      if (!seen.has(w.id)) {
        seen.add(w.id);
        out.push(w);
      }
    }
  }
  return out;
}

function makeBrand(overrides: Partial<BrandConfig>): BrandConfig {
  return {
    name: 'Test Promotion',
    shortCode: 'TST',
    country: 'US',
    city: 'Chicago',
    focus: 'espectaculo',
    primaryColor: '#DC2626',
    campaignLength: 0,
    rosterQuality: 'equilibrado',
    difficulty: 'normal',
    startingBudgetTier: 'medio',
    ...overrides,
  };
}

for (const mode of [
  { label: 'takeover us_apex', minExpected: 196, brand: makeBrand({ managedCompanyId: 'us_apex', country: 'US' }) },
  { label: 'custom MX', minExpected: 184, brand: makeBrand({ managedCompanyId: undefined, country: 'MX' }) },
]) {
  test(`runtime career (${mode.label}) maintains unique canonical portraits, 100% full-body renders, zero GM collisions, gender/mask parity, and valid ages`, () => {
    const career = createInitialCareer(mode.brand);
    const wrestlers = collectUniqueRuntimeWrestlers(career);
    const gmPortraitUrls = new Set(GM_PORTRAIT_LIBRARY.map((g) => g.url));
    assert.equal(
      wrestlers.length,
      mode.minExpected,
      `Expected exact ${mode.minExpected} canonical wrestlers in ${mode.label}, got ${wrestlers.length}`
    );

    const seenPortraits = new Map<string, string>();
    for (const w of wrestlers) {
      assert.ok(
        CANONICAL_CHARACTER_BY_ID.has(w.id),
        `Non-canonical ghost wrestler detected in ${mode.label}: ${w.id} (${w.name})`
      );
      const renderAbs = path.join(process.cwd(), 'src', 'assets', 'renders', 'full', `${w.id}.webp`);
      assert.ok(fs.existsSync(renderAbs), `Missing full-body render on disk for ${w.id}`);
      assert.ok(w.portraitUrl, `Missing portraitUrl on ${w.id} (${w.name})`);
      assert.equal(
        gmPortraitUrls.has(w.portraitUrl),
        false,
        `GM portrait leaked onto wrestler ${w.id}: ${w.portraitUrl}`
      );
      assert.ok(
        isKnownManifestAsset(w.portraitUrl),
        `Unknown manifest portrait path on ${w.id}: ${w.portraitUrl}`
      );

      const priorOwner = seenPortraits.get(w.portraitUrl);
      assert.equal(
        priorOwner,
        undefined,
        `Duplicate portrait ${w.portraitUrl} shared by ${priorOwner} and ${w.id}`
      );
      seenPortraits.set(w.portraitUrl, w.id);

      const canonical = CANONICAL_RENDER_PORTRAITS[w.id];
      if (canonical) {
        assert.equal(
          w.portraitUrl,
          canonical,
          `Canonical lock broken for ${w.id}: got ${w.portraitUrl}, expected ${canonical}`
        );
      }

      const meta = getPortraitEntry(w.portraitUrl);
      if (meta) {
        assert.equal(
          meta.gender,
          w.gender,
          `Gender mismatch on ${w.id} (${w.name}): wrestler=${w.gender}, portrait=${meta.gender}`
        );
        const avatarMasked = w.avatar.maskType !== 'none';
        assert.equal(
          avatarMasked,
          Boolean(meta.masked),
          `Mask mismatch on ${w.id} (${w.name}): avatarMasked=${avatarMasked}, portraitMasked=${Boolean(meta.masked)}`
        );
        if (!w.retired && w.age < 35 && !canonical) {
          assert.equal(
            /\/legend_[^/]+\.webp$/i.test(w.portraitUrl),
            false,
            `Retired legend portrait ${w.portraitUrl} assigned to young active wrestler ${w.id} (${w.name}, ${w.age}y)`
          );
        }
      }

      assert.ok(Number.isFinite(w.age) && w.age >= 18 && w.age <= 80, `Invalid age on ${w.id}: ${w.age}`);
      assert.ok(
        Number.isFinite(w.retirementAge) && w.retirementAge >= 35 && w.retirementAge <= 75,
        `Invalid retirementAge on ${w.id}: ${w.retirementAge}`
      );
      if (!w.retired) {
        assert.ok(
          w.age < w.retirementAge,
          `Active wrestler ${w.id} has age (${w.age}) >= retirementAge (${w.retirementAge})`
        );
      } else {
        assert.ok(
          w.age >= w.retirementAge,
          `Retired legend ${w.id} has age (${w.age}) < retirementAge (${w.retirementAge})`
        );
      }
    }
  });
}

test('syncBioCurrentAge updates current-age phrases while preserving historical milestones', () => {
  const generatedYoung =
    'Desde Toronto, Owen Test ("El Rayo") se abrió paso como acróbata. Con apenas 22 años y hambre de consagrarse pronto, usa décadas de colmillo y experiencia para controlar el ritmo de cualquier lucha y busca oro.';
  const updated25 = syncBioCurrentAge(generatedYoung, 25);
  assert.ok(updated25.includes('A sus 25 años en plena madurez atlética'));
  assert.ok(!updated25.includes('22 años'));
  assert.ok(!updated25.includes('décadas de colmillo'));
  assert.equal(syncBioCurrentAge(updated25, 25), updated25, 'Must be idempotent');

  const updated39 = syncBioCurrentAge(updated25, 39);
  assert.ok(updated39.includes('Con 39 años y amplia trayectoria en el circuito profesional'));

  const handAuthoredLegend =
    'Cuatro veces campeón mundial en Japón durante los años 90. A sus 51 años conserva un golpeo letal ideal para atracciones especiales en PPV.';
  assert.ok(syncBioCurrentAge(handAuthoredLegend, 54).includes('A sus 54 años conserva'));

  const handAuthoredYoungMasked =
    'Joven luchadora enmascarada de 22 años cuyo repertorio enciende al público desde el primer minuto.';
  const at29 = syncBioCurrentAge(handAuthoredYoungMasked, 29);
  assert.ok(at29.startsWith('Luchadora enmascarada de 29 años'));

  const historicalText =
    'Debutó con apenas 19 años y lleva más de 20 años defendiendo el catch europeo. Retirado a los 48 años.';
  assert.equal(syncBioCurrentAge(historicalText, 55), historicalText);
});

test('buildUniqueBiography does not claim "décadas de colmillo" for young/prime wrestlers', () => {
  const usedBios = new Set<string>();
  const youngBio = buildUniqueBiography({
    id: 'test_young_vet',
    name: 'Devon Test',
    alias: 'El Estratega',
    gender: 'M',
    age: 22,
    nationality: 'US',
    style: 'Showman',
    alignment: 'Heel',
    personality: 'Veterano Estratega',
    finisher: 'Remate Test',
    promotionName: 'Test League',
    usedBios,
  });
  assert.ok(!/décadas de colmillo/i.test(youngBio), `Young bio should not claim decades: ${youngBio}`);

  const vetBio = buildUniqueBiography({
    id: 'test_old_vet',
    name: 'Victor Test',
    alias: 'El Maestro',
    gender: 'M',
    age: 40,
    nationality: 'US',
    style: 'Técnico',
    alignment: 'Face',
    personality: 'Veterano Estratega',
    finisher: 'Llave Maestra',
    promotionName: 'Test League',
    usedBios,
  });
  assert.ok(/décadas de colmillo/i.test(vetBio), `Veteran bio (40y) should preserve classic line: ${vetBio}`);
});

test('rival AI yearTick increments age and keeps biography age synchronized', () => {
  const career = createInitialCareer(makeBrand({ managedCompanyId: 'us_apex', country: 'US' }));
  const sampleLeague = career.leagues[0];
  const sampleWrestler = sampleLeague.roster.find((w) => !w.retired && w.age + 1 < w.retirementAge && /A sus \d{2} años|Con apenas \d{2} años|Con \d{2} años/.test(w.bio));
  assert.ok(sampleWrestler, 'Expected at least one rival wrestler with numeric age in bio');
  const prevAge = sampleWrestler.age;

  const result = simulateRivalEcosystemWeek({
    leagues: [sampleLeague],
    freeAgents: career.freeAgents,
    retiredLegends: career.retiredLegends,
    week: 48,
    yearTick: true,
    playerCountry: 'US',
    counterProgramActive: false,
    isPPV: false,
    diffRivalBoost: 0,
  });

  const afterWrestler = result.updatedLeagues[0].roster.find((w) => w.id === sampleWrestler.id);
  assert.ok(afterWrestler, 'Expected rival wrestler to remain active after yearTick');
  assert.equal(afterWrestler.age, prevAge + 1);
  assert.ok(
    afterWrestler.bio.includes(`${prevAge + 1} años`),
    `Expected bio to reflect ${prevAge + 1} años, got: ${afterWrestler.bio}`
  );
  assert.ok(
    !afterWrestler.bio.includes(`A sus ${prevAge} años`) &&
      !afterWrestler.bio.includes(`Con apenas ${prevAge} años`) &&
      !afterWrestler.bio.includes(`Con ${prevAge} años`),
    `Bio still contains old age ${prevAge}: ${afterWrestler.bio}`
  );
});
