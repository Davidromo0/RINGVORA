import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialCareer } from '../app/createInitialCareer';
import {
  computeDevelopmentMultiplier,
  getAnnualGrowthDelta,
  getBalancedStatTrainingStep,
  getPostMatchGrowthChance,
  getStarRetentionPressure,
} from './progressionBalance';
import { calculateMarketValue, computeContractInterest } from './negotiations';
import { ECONOMY_DEPTH_CAPS, computeBuyoutFee } from './economyDepth';
import { getTrainingStatGains } from './simulator';
import type { BrandConfig, Wrestler } from '../types/game';

function makeTestCareer() {
  const brand: BrandConfig = {
    name: 'Indy Pro Test',
    shortCode: 'IPT',
    country: 'MX',
    city: 'Guadalajara',
    primaryColor: '#10B981',
    focus: 'espectaculo',
    rosterQuality: 'novato',
    difficulty: 'normal',
    startingBudgetTier: 'ajustado',
    campaignLength: 0,
  };
  return createInitialCareer(brand);
}

test('progressionBalance: small promotions develop stars slower than elites, and facilities close the gap', () => {
  const smallL1 = computeDevelopmentMultiplier({
    prestige: 35,
    trainingLevel: 1,
    academyLevel: 1,
    age: 22,
    currentOvr: 68,
    potential: 84,
  });
  const smallUpgraded = computeDevelopmentMultiplier({
    prestige: 45,
    trainingLevel: 3,
    academyLevel: 3,
    age: 22,
    currentOvr: 68,
    potential: 84,
  });
  const giant = computeDevelopmentMultiplier({
    prestige: 92,
    trainingLevel: 3,
    academyLevel: 3,
    age: 22,
    currentOvr: 68,
    potential: 84,
  });

  assert.equal(smallL1.tierLabel, 'Pequeña');
  assert.equal(giant.tierLabel, 'Élite');
  assert.ok(smallL1.multiplier < smallUpgraded.multiplier, 'Facilities must accelerate development');
  assert.ok(smallUpgraded.multiplier < giant.multiplier, 'Elite promotions stay ahead of small ones');
  assert.ok(smallL1.multiplier * 2 < giant.multiplier, 'Small L1 promo should take ~2x longer than an elite giant');

  // Diminishing returns near potential ceiling
  const nearCap = computeDevelopmentMultiplier({
    prestige: 92,
    trainingLevel: 3,
    academyLevel: 3,
    age: 22,
    currentOvr: 83,
    potential: 84,
  });
  assert.ok(nearCap.multiplier < giant.multiplier * 0.5);

  const stepSmall = getBalancedStatTrainingStep(72, 'primary', {
    prestige: 35,
    trainingLevel: 1,
    academyLevel: 1,
    age: 22,
    currentOvr: 68,
    potential: 84,
  });
  const stepGiant = getBalancedStatTrainingStep(72, 'primary', {
    prestige: 92,
    trainingLevel: 3,
    academyLevel: 3,
    age: 22,
    currentOvr: 68,
    potential: 84,
  });
  assert.ok(stepSmall < stepGiant);
});

test('progressionBalance: getTrainingStatGains respects environment multiplier and keeps progress fractional', () => {
  const career = makeTestCareer();
  const rookie: Wrestler = {
    ...career.roster[0],
    age: 21,
    skill: 68,
    mic: 62,
    charisma: 64,
    ovr: 66,
    potential: 86,
    trainingProgress: { skill: 0, mic: 0, charisma: 0 },
  };

  const smallGains = getTrainingStatGains(rookie, { prestige: 32, trainingLevel: 1, academyLevel: 1 });
  const bigGains = getTrainingStatGains(rookie, { prestige: 92, trainingLevel: 3, academyLevel: 3 });

  assert.ok(smallGains.devMultiplier < bigGains.devMultiplier);
  assert.ok(
    smallGains.skillGain + smallGains.nextProgress.skill <
      bigGains.skillGain + bigGains.nextProgress.skill
  );
});

test('progressionBalance: post-match and annual growth scale with company size and match quality', () => {
  const smallWin = getPostMatchGrowthChance({
    prestige: 38,
    trainingLevel: 1,
    academyLevel: 1,
    age: 22,
    currentOvr: 68,
    potential: 84,
    starRating: 3.5,
    isWinner: true,
  });
  const giantWin = getPostMatchGrowthChance({
    prestige: 90,
    trainingLevel: 3,
    academyLevel: 2,
    age: 22,
    currentOvr: 68,
    potential: 84,
    starRating: 3.5,
    isWinner: true,
  });
  assert.ok(smallWin > 0 && smallWin < giantWin);
  assert.ok(giantWin < 1, 'Growth must be probabilistic rather than guaranteed +1 every match');

  const smallAnnual = getAnnualGrowthDelta({
    age: 22,
    prestige: 40,
    academyLevel: 1,
    currentOvr: 68,
    potential: 85,
  });
  const giantAnnual = getAnnualGrowthDelta({
    age: 22,
    prestige: 88,
    academyLevel: 3,
    currentOvr: 68,
    potential: 85,
  });
  assert.ok(smallAnnual.skill < giantAnnual.skill);
  assert.ok(smallAnnual.pop < giantAnnual.pop);
});

test('market valuation: stars command blockbuster prices while prospects stay reachable', () => {
  const career = makeTestCareer();
  const base = career.roster[0];
  const prospect: Wrestler = {
    ...base,
    age: 21,
    skill: 62,
    popularity: 56,
    charisma: 60,
    ovr: 60,
    cardPosition: 'Apertura',
    titleHeld: null,
    titlesHeld: [],
    contractWeeks: 36,
    contract: { ...base.contract, expiryWeek: career.week + 36 },
  };
  const breakoutStar: Wrestler = {
    ...base,
    age: 24,
    skill: 82,
    popularity: 79,
    charisma: 78,
    ovr: 81,
    cardPosition: 'Co-Estelar',
    titleHeld: null,
    titlesHeld: [],
    contractWeeks: 48,
    contract: { ...base.contract, expiryWeek: career.week + 48 },
  };
  const worldChamp: Wrestler = {
    ...base,
    age: 28,
    skill: 92,
    popularity: 92,
    charisma: 90,
    ovr: 92,
    cardPosition: 'Estelar',
    titleHeld: 'world_title',
    titlesHeld: ['world_title'],
    contractWeeks: 52,
    contract: { ...base.contract, expiryWeek: career.week + 52 },
  };

  const prospectVal = calculateMarketValue(prospect, 48, career.week);
  const breakoutVal = calculateMarketValue(breakoutStar, 50, career.week);
  const champVal = calculateMarketValue(worldChamp, 92, career.week);

  assert.ok(prospectVal >= 45000 && prospectVal <= 170000, `Unexpected prospect value: ${prospectVal}`);
  assert.ok(breakoutVal >= 320000, `Breakout star should bring transformative cash: ${breakoutVal}`);
  assert.ok(champVal >= 900000, `Prime world champion should command blockbuster fee: ${champVal}`);
  assert.ok(champVal > breakoutVal && breakoutVal > prospectVal);

  // Buyout ceiling accommodates elite stars cleanly
  const highBuyout = computeBuyoutFee({ ...worldChamp, salary: 18000, tier: 'Estelar', contractWeeks: 48 });
  assert.ok(highBuyout > 380000 && highBuyout <= ECONOMY_DEPTH_CAPS.buyoutMaxFee);
});

test('retention pressure: small companies struggle more to renew breakout stars than major promotions', () => {
  const career = makeTestCareer();
  const star: Wrestler = {
    ...career.roster[0],
    ovr: 84,
    skill: 85,
    popularity: 83,
    tier: 'Estelar',
    cardPosition: 'Estelar',
    motivation: 'Ambición',
    titleHeld: null,
    titlesHeld: [],
    psychology: {
      ...career.roster[0].psychology,
      ambition: 84,
      loyalty: 48,
      fameDrive: 80,
    },
  };

  const smallPressure = getStarRetentionPressure({ wrestler: star, targetPrestige: 42 });
  const bigPressure = getStarRetentionPressure({ wrestler: star, targetPrestige: 88 });
  assert.equal(smallPressure.outgrown, true);
  assert.ok(smallPressure.penalty > 0);
  assert.equal(bigPressure.penalty, 0);

  const offer = {
    weeklySalary: Math.round(star.salary * 1.15),
    signingBonus: Math.round(star.salary * 1.5),
    durationMonths: 18,
    promisedPosition: 'Estelar' as const,
    promisedTitleShot: false,
    winBonus: 1200,
    clauses: [] as [],
    datesPerMonth: 4,
  };
  const smallRenewal = computeContractInterest(star, offer, {
    targetCountry: star.nationality,
    targetPrestige: 42,
    isRenewal: true,
    isFreeAgent: false,
  });
  const bigRenewal = computeContractInterest(star, offer, {
    targetCountry: star.nationality,
    targetPrestige: 88,
    isRenewal: true,
    isFreeAgent: false,
  });
  assert.ok(
    smallRenewal.interest < bigRenewal.interest,
    `Small promo retention (${smallRenewal.interest}) must be harder than big promo (${bigRenewal.interest})`
  );
});
