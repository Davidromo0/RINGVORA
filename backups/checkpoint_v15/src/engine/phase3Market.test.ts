import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialCareer } from '../app/createInitialCareer';
import { es } from '../i18n/es';
import { en } from '../i18n/en';
import {
  CONTRACT_INTEREST_THRESHOLDS,
  VOICE_VARIANTS_PER_CATEGORY,
  buildNegotiationProfile,
  computeContractInterest,
  createDefaultMarketMemory,
  evaluateWrestlerNegotiation,
  isMarketOfferOnCooldown,
  processWeeklyContractsAndSatisfaction,
  pruneMarketMemory,
  pushRecentVariantKey,
  recordMarketMemoryEntry,
  selectNegotiationVoice,
  type NegotiationVoiceCategory,
} from './negotiations';
import {
  generateWeeklyIncomingOffers,
  resolveIncomingTransferOffer,
} from './incomingOffers';
import { simulateRivalEcosystemWeek } from './rivalAI';
import { hydrateCareerState } from './simulator';
import type { Wrestler, WrestlerNegotiationOffer } from '../types/game';

function makeCareer() {
  return createInitialCareer({
    name: 'Consejo Azteca Legacy',
    shortCode: 'CAL',
    country: 'MX',
    city: 'Ciudad de México',
    focus: 'espectaculo',
    primaryColor: '#10B981',
    campaignLength: 24,
    rosterQuality: 'equilibrado',
    difficulty: 'normal',
    managedCompanyId: 'mx_consejo',
  });
}

function buildBaseOffer(w: Wrestler, weeklySalary: number): WrestlerNegotiationOffer {
  return {
    weeklySalary,
    signingBonus: Math.round(weeklySalary * 2),
    durationMonths: 12,
    promisedPosition: w.cardPosition,
    promisedTitleShot: false,
    winBonus: Math.round(weeklySalary * 0.16),
    clauses: [],
    datesPerMonth: 3,
  };
}

test('P3.1: computeContractInterest() is bounded, structured, and monotonic with salary', () => {
  const career = makeCareer();
  const w = career.roster[0];

  const low = computeContractInterest(w, buildBaseOffer(w, Math.round(w.salary * 0.6)), {
    targetCountry: career.brand.country,
    targetPrestige: career.prestige,
    isRenewal: true,
    isFreeAgent: false,
  });
  const mid = computeContractInterest(w, buildBaseOffer(w, w.salary), {
    targetCountry: career.brand.country,
    targetPrestige: career.prestige,
    isRenewal: true,
    isFreeAgent: false,
  });
  const high = computeContractInterest(w, buildBaseOffer(w, Math.round(w.salary * 1.45)), {
    targetCountry: career.brand.country,
    targetPrestige: career.prestige,
    isRenewal: true,
    isFreeAgent: false,
  });

  assert.ok(low.interest >= 0 && low.interest <= 100);
  assert.ok(mid.interest >= 0 && mid.interest <= 100);
  assert.ok(high.interest >= 0 && high.interest <= 100);
  assert.ok(low.interest <= mid.interest, `expected low (${low.interest}) <= mid (${mid.interest})`);
  assert.ok(mid.interest <= high.interest, `expected mid (${mid.interest}) <= high (${high.interest})`);
  assert.deepEqual(mid.thresholds, CONTRACT_INTEREST_THRESHOLDS);
  assert.ok(Array.isArray(mid.motives) && mid.motives.length > 0);
  assert.equal(typeof mid.components.salary, 'number');
});

test('P3.2: realistic renewal cap keeps fairly paid wrestler ask <= +30% without motive', () => {
  const career = makeCareer();
  const base = career.roster[0];
  const fairMarket = Math.round(base.skill * 52 + base.popularity * 32 + base.charisma * 8);
  const fairlyPaid: Wrestler = {
    ...base,
    salary: Math.round(fairMarket * 1.0),
    contractWeeks: 8,
    titleHeld: null,
    titlesHeld: [],
    age: 29,
    morale: 80,
    psychology: {
      ...base.psychology,
      careerSatisfaction: 80,
      financialGreed: 99,
      ambition: 50,
    },
    satisfactionLog: {
      weeksWithoutBooking: 0,
      consecutiveLosses: 0,
      unfulfilledPromises: 0,
    },
  };

  const profile = buildNegotiationProfile(fairlyPaid, {
    targetPrestige: 90,
    isRenewal: true,
    competingOffers: [],
  });

  assert.equal((profile.renewalMotives ?? []).length, 0);
  assert.ok(
    profile.expectedSalary <= Math.round(fairlyPaid.salary * 1.3),
    `expected ${profile.expectedSalary} <= ${Math.round(fairlyPaid.salary * 1.3)}`
  );
});

test('P3.3: duration preferences and ADVANCED_CLAUSES align with wrestler profile', () => {
  const career = makeCareer();
  const base = career.roster[0];

  const youngAmbitious: Wrestler = {
    ...base,
    age: 22,
    motivation: 'Ambición',
    tier: 'Media Cartelera',
    psychology: { ...base.psychology, ambition: 88, loyalty: 40 },
  };
  const veteranLoyal: Wrestler = {
    ...base,
    age: 37,
    motivation: 'Lealtad',
    popularity: 80,
    psychology: { ...base.psychology, loyalty: 85 },
  };

  const youngProf = buildNegotiationProfile(youngAmbitious, { targetPrestige: 60 });
  const vetProf = buildNegotiationProfile(veteranLoyal, { targetPrestige: 60 });

  assert.equal(youngProf.preferredMonths, 12);
  assert.equal(vetProf.preferredMonths, 24);
  assert.ok(
    vetProf.valuedClauses.includes('Bono de Merchandising') ||
      vetProf.valuedClauses.includes('Cláusula de Liberación'),
    'expected ADVANCED_CLAUSES to surface for popular/loyal veteran'
  );
});

test('P3.4: 3-level personality voices never repeat in last 5 negotiations & have 8 ES/EN variants per category', () => {
  const categories: NegotiationVoiceCategory[] = [
    'accepted',
    'counter_money',
    'counter_role',
    'counter_schedule',
    'need_time',
    'rejected_money',
    'rejected_project',
    'rejected_trust',
  ];

  for (const cat of categories) {
    for (let v = 1; v <= VOICE_VARIANTS_PER_CATEGORY; v++) {
      for (const lvl of ['thought', 'quote', 'decision'] as const) {
        const key = `neg.voice.${cat}.v${v}.${lvl}` as keyof typeof es;
        assert.ok(es[key], `missing es key ${key}`);
        assert.ok(en[key as keyof typeof en], `missing en key ${key}`);
      }
    }
  }

  let recent: string[] = [];
  const picked: string[] = [];
  for (let i = 0; i < 5; i++) {
    const voice = selectNegotiationVoice('accepted', 'same_seed_always', recent);
    assert.ok(!picked.includes(voice.variantKey), `variant repeated within 5 negotiations: ${voice.variantKey}`);
    picked.push(voice.variantKey);
    recent = pushRecentVariantKey(
      { ...createDefaultMarketMemory(), recentVariantKeys: recent },
      voice.variantKey,
      i + 1
    ).recentVariantKeys;
  }

  const career = makeCareer();
  const w = career.roster[0];
  const decision = evaluateWrestlerNegotiation(w, buildBaseOffer(w, Math.round(w.salary * 1.4)), {
    targetCompanyName: career.brand.name,
    targetCountry: career.brand.country,
    targetPrestige: career.prestige,
    targetRosterAvgSkill: 72,
    isRenewal: true,
    isFreeAgent: false,
    recentVariantKeys: recent,
  });
  assert.ok(decision.responseVariantKey);
  assert.ok(decision.privateThought);
  assert.ok(decision.spokenQuote);
  assert.ok(decision.decisionNote);
  assert.ok(decision.interest);
});

test('P3.5: market memory enforces cooldown after rejected incoming offer and expires cleanly', () => {
  const career = hydrateCareerState({
    ...makeCareer(),
    week: 4,
  });
  const generated = generateWeeklyIncomingOffers(career);
  if (generated.offers.length > 0) {
    const offer = generated.offers[0];
    assert.ok(typeof offer.marketValuation === 'number' && offer.marketValuation > 0);
    assert.ok(typeof offer.acceptanceProbabilityPct === 'number');
    assert.ok(offer.interestBreakdown && typeof offer.interestBreakdown.interest === 'number');

    const rejected = resolveIncomingTransferOffer(
      { ...career, incomingOffers: generated.offers },
      offer.id,
      'reject'
    );
    assert.equal(rejected.ok, true);
    assert.equal(
      isMarketOfferOnCooldown(
        rejected.nextState.marketMemory,
        offer.fromLeagueId,
        offer.targetWrestlerId,
        career.week + 1
      ),
      true
    );
    assert.equal(
      isMarketOfferOnCooldown(
        rejected.nextState.marketMemory,
        offer.fromLeagueId,
        offer.targetWrestlerId,
        career.week + 10
      ),
      false
    );
  } else {
    const mem = recordMarketMemoryEntry(
      createDefaultMarketMemory(),
      {
        id: 'mm_test',
        week: 4,
        expiresWeek: 10,
        kind: 'rejected_incoming',
        leagueId: 'bcw',
        wrestlerId: 'w_1',
        summary: 'test',
      },
      4,
      6
    );
    assert.equal(isMarketOfferOnCooldown(mem, 'bcw', 'w_1', 6), true);
    assert.equal(isMarketOfferOnCooldown(pruneMarketMemory(mem, 10), 'bcw', 'w_1', 10), false);
  }
});

test('P3.6: wantsToLeave and refusesRenewal clear when wrestler morale, trust, booking, and salary recover', () => {
  const career = makeCareer();
  const target = career.roster[0];
  const fairSalary = Math.round(target.skill * 52 + target.popularity * 32 + target.charisma * 8);
  const recovered: Wrestler = {
    ...target,
    salary: fairSalary,
    lastBookedWeek: 10,
    morale: 76,
    contract: { ...target.contract, salary: fairSalary, expiryWeek: 40 },
    psychology: {
      ...target.psychology,
      careerSatisfaction: 76,
      boardTrust: 70,
    },
    satisfactionLog: {
      weeksWithoutBooking: 0,
      consecutiveLosses: 0,
      unfulfilledPromises: 0,
      wantsToLeave: true,
      refusesRenewal: true,
    },
  };

  const res = processWeeklyContractsAndSatisfaction([recovered], career.championships, [], 10, 'normal');
  assert.equal(res.activeRoster[0].satisfactionLog?.wantsToLeave, false);
  assert.equal(res.activeRoster[0].satisfactionLog?.refusesRenewal, false);
});

test('P3.7: rival AI free-agent signings never break budget safety floor', () => {
  const career = makeCareer();
  let leagues = career.leagues;
  let freeAgents = career.freeAgents;
  let legends = career.retiredLegends;

  for (let week = 1; week <= 6; week++) {
    const out = simulateRivalEcosystemWeek({
      leagues,
      freeAgents,
      retiredLegends: legends,
      playerCountry: career.brand.country,
      counterProgramActive: false,
      isPPV: week % 4 === 0,
      diffRivalBoost: 0,
      week,
      yearTick: false,
    });
    leagues = out.updatedLeagues;
    freeAgents = out.updatedFreeAgents;
    legends = out.updatedLegends;
    for (const l of leagues) {
      assert.ok(Number.isFinite(l.budget) && l.budget >= 0, `league ${l.id} budget invalid: ${l.budget}`);
    }
  }
});
