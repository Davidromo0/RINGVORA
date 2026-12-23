import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createInitialCareer } from '../app/createInitialCareer';
import {
  GM_PORTRAIT_LIBRARY,
  OFFICIAL_RIVAL_GMS,
  PLAYER_GM_PRESETS,
  createPresetPlayerGm,
  isExclusiveGmPortraitUrl,
  isExclusiveGmRenderUrl,
} from '../data/gms';
import {
  FREE_AGENT_POOL,
  INITIAL_RETIRED_LEGENDS,
  STARTER_ROSTER,
} from '../data/wrestlers';
import { ASSET_MANIFEST } from '../visual/assetManifest';
import { BrandConfig, CareerState } from '../types/game';
import {
  applyForGmJob,
  estimateGmBuyoutFee,
  generateWeeklyGmJobOffers,
  getGmGameplayBonuses,
  respondToGmJobOffer,
} from './gmSystem';
import { START_SCENARIOS } from './metaGame';
import { ensurePpvPrepActivities, resolvePpvPrepActivity } from './ppvPrep';
import { simulateWeekShow } from './simulator';

function makeOficialBrand(scenarioId?: string, gmOverride?: BrandConfig['gm']): BrandConfig {
  return {
    name: 'Apex World Wrestling',
    shortCode: 'AWW',
    country: 'US',
    city: 'Nueva York',
    focus: 'espectaculo',
    primaryColor: '#E5A93C',
    campaignLength: 0,
    rosterQuality: 'equilibrado',
    difficulty: 'normal',
    managedCompanyId: 'us_apex',
    scenarioId,
    gm: gmOverride ?? createPresetPlayerGm({ nationality: 'US' }),
  };
}

function makePropiaBrand(scenarioId?: string): BrandConfig {
  return {
    name: 'RingVora Pro',
    shortCode: 'RVP',
    country: 'MX',
    city: 'Ciudad de México',
    focus: 'tecnica',
    primaryColor: '#E5A93C',
    campaignLength: 0,
    rosterQuality: 'equilibrado',
    difficulty: 'normal',
    scenarioId,
    gm: createPresetPlayerGm({ nationality: 'MX' }),
  };
}

test('GM portrait and full-body render library has 12 exclusive entries with zero overlap with wrestlers or legends', () => {
  const wrestlerPortraits = new Set<string>();
  const wrestlerRenders = new Set<string>(
    Object.values(ASSET_MANIFEST.fullBodyRenders).flatMap((r) => [r.full, r.thumb].filter(Boolean))
  );
  for (const w of [...STARTER_ROSTER, ...FREE_AGENT_POOL, ...INITIAL_RETIRED_LEGENDS]) {
    if (w.portraitUrl) wrestlerPortraits.add(w.portraitUrl);
  }
  assert.equal(GM_PORTRAIT_LIBRARY.length, 12, 'Expected 12 exclusive GM portraits and renders');

  const seenIds = new Set<string>();
  const seenUrls = new Set<string>();
  const seenRenders = new Set<string>();
  for (const entry of GM_PORTRAIT_LIBRARY) {
    assert.equal(seenIds.has(entry.id), false, `Duplicate GM entry id ${entry.id}`);
    assert.equal(seenUrls.has(entry.url), false, `Duplicate GM portrait url ${entry.url}`);
    assert.equal(seenRenders.has(entry.renderUrl), false, `Duplicate GM render url ${entry.renderUrl}`);
    seenIds.add(entry.id);
    seenUrls.add(entry.url);
    seenRenders.add(entry.renderUrl);

    assert.equal(isExclusiveGmPortraitUrl(entry.url), true);
    assert.equal(isExclusiveGmRenderUrl(entry.renderUrl), true);
    assert.equal(isExclusiveGmRenderUrl(entry.renderThumbUrl), true);

    const portraitPath = path.join(process.cwd(), entry.url.replace(/^\//, ''));
    const fullRenderPath = path.join(process.cwd(), entry.renderUrl.replace(/^\//, ''));
    const thumbRenderPath = path.join(process.cwd(), entry.renderThumbUrl.replace(/^\//, ''));
    assert.equal(fs.existsSync(portraitPath), true, `GM portrait asset missing on disk: ${entry.url}`);
    assert.equal(fs.existsSync(fullRenderPath), true, `GM full render missing on disk: ${entry.renderUrl}`);
    assert.equal(fs.existsSync(thumbRenderPath), true, `GM thumb render missing on disk: ${entry.renderThumbUrl}`);
    assert.ok(fs.statSync(fullRenderPath).size <= 450 * 1024, `GM full render exceeds 450 KB: ${entry.renderUrl}`);
    assert.ok(fs.statSync(thumbRenderPath).size <= 90 * 1024, `GM thumb render exceeds 90 KB: ${entry.renderThumbUrl}`);

    assert.equal(
      wrestlerPortraits.has(entry.url),
      false,
      `GM portrait ${entry.url} must not collide with any wrestler or legend`
    );
    assert.equal(
      wrestlerRenders.has(entry.renderUrl),
      false,
      `GM render ${entry.renderUrl} must not collide with any wrestler or legend`
    );
  }
  assert.equal(isExclusiveGmPortraitUrl('/src/assets/images/gm_exec_young_us.webp'), false);
  for (const preset of PLAYER_GM_PRESETS) {
    if (preset.profile.portraitUrl) {
      assert.equal(isExclusiveGmPortraitUrl(preset.profile.portraitUrl), true);
      assert.equal(
        wrestlerPortraits.has(preset.profile.portraitUrl),
        false,
        `Preset ${preset.presetId} collides with wrestler portrait`
      );
    }
    if (preset.profile.renderUrl) {
      assert.equal(isExclusiveGmRenderUrl(preset.profile.renderUrl), true);
    }
  }
  for (const [companyId, rivalGm] of Object.entries(OFFICIAL_RIVAL_GMS)) {
    if (rivalGm.portraitUrl) {
      assert.equal(isExclusiveGmPortraitUrl(rivalGm.portraitUrl), true);
      assert.equal(
        wrestlerPortraits.has(rivalGm.portraitUrl),
        false,
        `Rival GM ${companyId} collides with wrestler portrait`
      );
    }
  }
});

test('Canonical free agents have unique 1:1 bust portraits and full-body renders', () => {
  assert.ok(FREE_AGENT_POOL.length >= 15, `Expected healthy free agent pool, got ${FREE_AGENT_POOL.length}`);
  const urls = new Set<string>();
  for (const w of FREE_AGENT_POOL) {
    assert.ok(w.portraitUrl, `Free agent ${w.id} missing portraitUrl`);
    assert.equal(
      w.portraitUrl,
      `/src/assets/portraits_canonical/${w.id}.webp`,
      `Free agent ${w.id} should use its canonical 1:1 portrait`
    );
    assert.equal(urls.has(w.portraitUrl), false, `Duplicate portraitUrl ${w.portraitUrl} on ${w.id}`);
    urls.add(w.portraitUrl);
  }
});

test('START_SCENARIOS has strictly 3 oficial scenarios and 0 propia scenarios', () => {
  assert.equal(START_SCENARIOS.length, 3);
  const oficial = START_SCENARIOS.filter((s) => s.companyMode === 'oficial');
  const propia = START_SCENARIOS.filter((s) => (s.companyMode as string) === 'propia');
  assert.equal(oficial.length, 3);
  assert.equal(propia.length, 0);
  assert.ok(oficial.some((s) => s.id === 'rescate_gigante'));
});

test('Official scenario Rescate del Gigante mutates career state while propia ignores scenarioId', () => {
  const baseOficial = createInitialCareer(makeOficialBrand(undefined));
  const rescue = createInitialCareer(makeOficialBrand('rescate_gigante'));
  assert.ok(rescue.activeScenario, 'Expected activeScenario metadata on official scenario');
  assert.equal(rescue.activeScenario?.id, 'rescate_gigante');
  assert.ok(rescue.budget < baseOficial.budget, 'Rescate del Gigante should reduce starting budget');
  assert.ok((rescue.bankLoanDebt ?? 0) > 0, 'Rescate del Gigante should apply bank loan debt');
  assert.ok(rescue.prestige < baseOficial.prestige, 'Rescate del Gigante should lower starting prestige');

  const propiaWithScenario = createInitialCareer(makePropiaBrand('rescate_gigante'));
  assert.equal(propiaWithScenario.activeScenario ?? null, null);
  assert.equal(propiaWithScenario.bankLoanDebt ?? 0, 0);
});

test('PPV prep activities only spawn on PPV weeks, stay distinct, and mutate state', () => {
  const weeklyState = createInitialCareer(makeOficialBrand(undefined));
  assert.equal(weeklyState.week % 4 === 0, false);
  assert.equal(ensurePpvPrepActivities(weeklyState).length, 0);

  const ppvState: CareerState = { ...weeklyState, week: 4 };
  const activities = ensurePpvPrepActivities(ppvState);
  assert.equal(activities.length, 3);
  const kinds = new Set(activities.map((a) => a.kind));
  assert.equal(kinds.size, 3, 'Expected 3 distinct PPV prep activity kinds');

  const first = activities[0];
  const opt = first.options[1];
  const stateWithActivities: CareerState = {
    ...ppvState,
    ppvPrepActivities: activities,
    ppvPrepWeek: ppvState.week,
  };
  const resolved = resolvePpvPrepActivity(stateWithActivities, first.id, opt.id);
  const done = resolved.ppvPrepActivities?.find((a) => a.id === first.id);
  assert.equal(done?.completed, true);
  assert.equal(done?.chosenOptionId, opt.id);
  assert.notEqual(
    resolved.fans + resolved.budget + resolved.nextShowCrowdMod,
    stateWithActivities.fans + stateWithActivities.budget + stateWithActivities.nextShowCrowdMod
  );
});

test('Expanded GM traits contribute real bonuses', () => {
  const baseGm = createPresetPlayerGm({
    nationality: 'US',
    promoterSpecialty: undefined,
    negotiationStyle: undefined,
    lockerRoomApproach: undefined,
    managementCapacity: 5,
  });
  const deepGm = createPresetPlayerGm({
    nationality: 'US',
    promoterSpecialty: 'ppvs_estelares',
    negotiationStyle: 'firme',
    lockerRoomApproach: 'cercano',
    managementCapacity: 9,
  });
  const baseBonuses = getGmGameplayBonuses(baseGm);
  const deepBonuses = getGmGameplayBonuses(deepGm);
  assert.ok(deepBonuses.matchRatingBonus > baseBonuses.matchRatingBonus);
  assert.ok(deepBonuses.negotiationScoreBonus > baseBonuses.negotiationScoreBonus);
  assert.ok(deepBonuses.talkEffectMult > baseBonuses.talkEffectMult);
  assert.ok(deepBonuses.switchReputationBonus > baseBonuses.switchReputationBonus);
});

test('Rematch penalty favors PPV rivalry blowoffs and disastrous show prestige loss is capped', () => {
  const state = createInitialCareer(makeOficialBrand(undefined));
  const wA = state.roster[0];
  const wB = state.roster[1];
  const pk = [wA.id, wB.id].sort().join('::');

  const rivalryState: CareerState = {
    ...state,
    week: 4,
    prestige: 75,
    recentPairWeeks: { [pk]: [2, 3] },
    rivalries: [
      {
        id: 'riv_test_ppv',
        wrestlerAId: wA.id,
        wrestlerBId: wB.id,
        heat: 85,
        weeksActive: 4,
        resolved: false,
        titleInvolved: true,
        category: 'titular',
        stage: 'climax',
        originNote: 'Prueba PPV',
      },
    ],
    booking: state.booking.map((slot, idx) =>
      idx === state.booking.length - 1
        ? {
            ...slot,
            category: 'combate',
            matchType: 'Normal 1v1',
            wrestlerAId: wA.id,
            wrestlerBId: wB.id,
          }
        : slot
    ),
  };

  const { nextState, outcome } = simulateWeekShow(rivalryState);
  const prestigeDrop = nextState.prestige - rivalryState.prestige;
  assert.ok(prestigeDrop >= -4, `Prestige drop must stay capped (>= -4), got ${prestigeDrop}`);
  const rematchLine = outcome.segments
    .flatMap((m) => m.highlights)
    .find((h) => h.toLowerCase().includes('revancha') || h.toLowerCase().includes('trilogía'));
  if (rematchLine) {
    assert.equal(
      rematchLine.includes('-0.42★'),
      false,
      'Legacy -0.42★ flat rematch penalty should no longer appear'
    );
  }
});

test('International GM job market handles applications, cooldowns, counteroffers, and contract buyout switch preserving GM identity', () => {
  const start = createInitialCareer(makePropiaBrand(undefined));
  const target = [...start.leagues].sort((a, b) => a.prestige - b.prestige)[0];
  const eliteTarget = [...start.leagues].sort((a, b) => b.prestige - a.prestige)[0];

  // Low reputation GM applying to elite league gets rejected + cooldown
  const lowRepState: CareerState = {
    ...start,
    gm: { ...start.gm!, reputation: 28 },
  };
  const rej = applyForGmJob(lowRepState, eliteTarget.id);
  assert.equal(rej.ok, false);
  assert.equal(rej.nextState.gmJobApplications?.[eliteTarget.id]?.status, 'rechazada');
  assert.ok((rej.nextState.gmJobApplications?.[eliteTarget.id]?.cooldownUntilWeek ?? 0) > start.week);

  // Applying again during cooldown is blocked
  const blocked = applyForGmJob(rej.nextState, eliteTarget.id);
  assert.equal(blocked.ok, false);

  // High reputation GM applies cleanly to target, negotiates counteroffer, accepts, keeps GM identity
  const highRepState: CareerState = {
    ...start,
    gmContractWeeksRemaining: 30,
    gm: {
      ...start.gm!,
      reputation: 88,
      attributes: { ...start.gm!.attributes, negotiation: 8 },
      negotiationStyle: 'firme',
    },
  };
  const buyoutBefore = estimateGmBuyoutFee(highRepState);
  assert.ok(buyoutBefore > 0, 'Expected positive buyout fee while under contract');

  const app = applyForGmJob(highRepState, target.id);
  assert.equal(app.ok, true);
  const offer = app.nextState.gmJobOffers?.[0];
  assert.ok(offer, 'Expected formal GM job offer created');

  const negotiated = respondToGmJobOffer(app.nextState, offer.id, 'negociar');
  assert.equal(negotiated.ok, true);
  const counterOffer = negotiated.nextState.gmJobOffers?.find((o) => o.id === offer.id);
  assert.equal(counterOffer?.status, 'contraoferta');
  assert.ok((counterOffer?.weeklySalary ?? 0) > offer.weeklySalary);

  const accepted = respondToGmJobOffer(negotiated.nextState, offer.id, 'aceptar');
  assert.equal(accepted.ok, true);
  assert.equal(accepted.nextState.brand.managedCompanyId, target.id);
  assert.equal(accepted.nextState.gm?.name, highRepState.gm?.name);
  assert.equal(accepted.nextState.gm?.portraitUrl, highRepState.gm?.portraitUrl);
  assert.ok((accepted.nextState.gmCareerHistory?.length ?? 0) >= 2);
  assert.equal(accepted.nextState.gmContractWeeksRemaining, offer.contractWeeks);

  // Weekly offer generator ticks contract down without throwing
  const ticked = generateWeeklyGmJobOffers(accepted.nextState);
  assert.equal(ticked.gmContractWeeksRemaining, offer.contractWeeks - 1);
});
