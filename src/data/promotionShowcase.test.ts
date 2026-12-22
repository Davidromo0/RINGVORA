import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_LEAGUES } from './brands';
import {
  computeGlobalHistoryStats,
  formatSeasonWeek,
  getCustomCompanyBriefing,
  getPromotionBriefing,
  getPromotionDifficulty,
  getPromotionRegion,
} from './promotionShowcase';
import { SaveSlotMeta } from '../types/game';

test('all 11 official promotions have complete showcase briefings, regions, and milestones', () => {
  assert.equal(INITIAL_LEAGUES.length, 11);
  for (const promo of INITIAL_LEAGUES) {
    const briefing = getPromotionBriefing(promo);
    assert.ok(briefing.region.length > 0);
    assert.ok(briefing.ownerMessage.includes(promo.name) || briefing.ownerMessage.length > 30);
    assert.ok(briefing.boardObjective.length > 20);
    assert.ok(briefing.initialChallenges.length >= 3);
    assert.ok(briefing.milestones.length >= 3);
    assert.ok(briefing.venueName.length > 0);
    assert.ok(briefing.tvDealName.length > 0);
  }
});

test('region mapping and difficulty labels behave consistently across ranks and countries', () => {
  assert.equal(getPromotionRegion('MX'), 'Latinoamérica');
  assert.equal(getPromotionRegion('US'), 'Norteamérica');
  assert.equal(getPromotionRegion('CA'), 'Norteamérica');
  assert.equal(getPromotionRegion('UK'), 'Europa');
  assert.equal(getPromotionRegion('JP'), 'Asia');

  const top = INITIAL_LEAGUES.find((p) => p.globalRank === 1)!;
  const bottom = INITIAL_LEAGUES.find((p) => p.globalRank === 11)!;
  assert.equal(getPromotionDifficulty(top).label, 'Accesible');
  assert.equal(getPromotionDifficulty(bottom).label, 'Desafío Elite');
});

test('computeGlobalHistoryStats handles empty slots and legacy save slots without gmName/season', () => {
  const empty = computeGlobalHistoryStats([]);
  assert.equal(empty.totalSaves, 0);
  assert.equal(empty.highestFansBrand, '—');

  const legacySlots: SaveSlotMeta[] = [
    {
      id: 'slot_1',
      name: 'Legacy ISW',
      brandName: 'Ironclad Syndicate',
      shortCode: 'ISW',
      country: 'US',
      primaryColor: '#DC2626',
      week: 12,
      budget: 910000,
      fans: 105000,
      prestige: 74,
      rosterCount: 21,
      updatedAt: 1000,
    },
    {
      id: 'slot_2',
      name: 'CAL Carrera',
      brandName: 'Consejo Azteca de Lucha',
      shortCode: 'CAL',
      country: 'MX',
      primaryColor: '#10B981',
      week: 52,
      season: 2,
      budget: 1450000,
      fans: 160000,
      prestige: 86,
      rosterCount: 27,
      gmName: 'Renato Montes',
      updatedAt: 2000,
      gameOverReason: 'completed',
    },
  ];

  const stats = computeGlobalHistoryStats(legacySlots);
  assert.equal(stats.totalSaves, 2);
  assert.equal(stats.totalWeeksPlayed, 64);
  assert.equal(stats.highestFans, 160000);
  assert.equal(stats.highestPrestigeBrand, 'Consejo Azteca de Lucha');
  assert.equal(stats.highestBudget, 1450000);
  assert.equal(stats.uniqueCompaniesCount, 2);
  assert.equal(stats.completedCareers, 1);
  assert.equal(formatSeasonWeek(12), 'Temp. 1 · Sem. 12');
  assert.equal(formatSeasonWeek(52, 2), 'Temp. 2 · Sem. 52');
});

test('custom company briefing returns valid narrative and financial guidance', () => {
  const briefing = getCustomCompanyBriefing({
    name: 'Titans del Ring',
    city: 'Monterrey',
    country: 'MX',
    philosophy: 'Strong Style y Dojo',
    startingBudget: 650000,
    difficulty: 'normal',
  });
  assert.equal(briefing.region, 'Latinoamérica');
  assert.ok(briefing.ownerMessage.includes('Titans del Ring'));
  assert.ok(briefing.financialSituation.includes('650'));
});
