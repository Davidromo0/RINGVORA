import assert from 'node:assert/strict';
import test from 'node:test';
import { computeLayoutClass } from '../utils/useLayoutClass';
import { getWrestlerChampionshipHistory } from './careerHistory';
import {
  SEGMENT_BADGE_THRESHOLDS,
  buildShowNarratives,
  getSegmentBadges,
  isUpsetSegment,
} from './showPresentation';
import type { Championship, SegmentOutcome } from '../types/game';

function makeSeg(overrides: Partial<SegmentOutcome> & { slotIndex: number }): SegmentOutcome {
  return {
    slotLabel: `Bloque ${overrides.slotIndex + 1}`,
    category: 'combate',
    matchOrPromoName: `Combate #${overrides.slotIndex + 1}`,
    participants: ['Alfa', 'Beta'],
    winnerName: 'Alfa',
    starRating: 3.4,
    crowdReaction: 'Buena reacción',
    storyNarrative: '',
    highlights: [],
    rivalryHeatDelta: 0,
    ...overrides,
  };
}

test('Phase 2: computeLayoutClass distinguishes phone-landscape by height <= 500', () => {
  assert.equal(computeLayoutClass(360, 800), 'phone-portrait');
  assert.equal(computeLayoutClass(390, 844), 'phone-portrait');
  assert.equal(computeLayoutClass(844, 390), 'phone-landscape');
  assert.equal(computeLayoutClass(932, 430), 'phone-landscape');
  assert.equal(computeLayoutClass(768, 1024), 'tablet-portrait');
  assert.equal(computeLayoutClass(820, 1180), 'tablet-portrait');
  assert.equal(computeLayoutClass(1024, 768), 'desktop');
  assert.equal(computeLayoutClass(1440, 900), 'desktop');
});

test('Phase 2: buildShowNarratives never repeats a sentence inside the same show', () => {
  const segments: SegmentOutcome[] = [
    makeSeg({ slotIndex: 0, participants: ['Alfa', 'Beta'], winnerName: 'Alfa', starRating: 3.2 }),
    makeSeg({ slotIndex: 1, participants: ['Alfa', 'Beta'], winnerName: 'Alfa', starRating: 3.2 }),
    makeSeg({ slotIndex: 2, participants: ['Alfa', 'Beta'], winnerName: 'Alfa', starRating: 3.2 }),
    makeSeg({ slotIndex: 3, category: 'segmento', participants: ['Gamma'], winnerName: undefined, starRating: 3.5 }),
    makeSeg({ slotIndex: 4, participants: ['Delta', 'Épsilon'], winnerName: 'Delta', starRating: 4.5, titleChanged: 'Campeonato Mundial', slotLabel: 'Evento Estelar' }),
  ];

  const narratives = buildShowNarratives(segments, 'w4_Noche_de_Campeones');
  const values = segments.map((s) => narratives[s.slotIndex]);
  assert.equal(values.length, 5);
  assert.equal(new Set(values).size, 5, `Expected 5 distinct narratives, got: ${JSON.stringify(values)}`);
  // Deterministic with identical seed & segments
  const secondRun = buildShowNarratives(segments, 'w4_Noche_de_Campeones');
  assert.deepEqual(narratives, secondRun);
});

test('Phase 2: getSegmentBadges honors documented thresholds and upset detection', () => {
  const classicUpset = makeSeg({
    slotIndex: 2,
    slotLabel: 'Evento Estelar',
    matchOrPromoName: 'Duelo por el Campeonato Mundial',
    participants: ['Retador', 'Campeón'],
    winnerName: 'Retador',
    starRating: SEGMENT_BADGE_THRESHOLDS.classicStars,
    rivalryHeatDelta: SEGMENT_BADGE_THRESHOLDS.historicRivalryHeatDelta,
    titleChanged: 'Campeonato Mundial',
    participantProgress: [
      {
        wrestlerId: 'w1',
        name: 'Retador',
        won: true,
        ovrBefore: 72,
        ovrAfter: 74,
        ovrDelta: 2,
        skillDelta: 1,
        micDelta: 0,
        popDelta: 2,
        momentumDelta: 8,
        pctToRiseOvr: 40,
        pctToDropOvr: 60,
      },
      {
        wrestlerId: 'w2',
        name: 'Campeón',
        won: false,
        ovrBefore: 82,
        ovrAfter: 81,
        ovrDelta: -1,
        skillDelta: 0,
        micDelta: 0,
        popDelta: -1,
        momentumDelta: -6,
        pctToRiseOvr: 80,
        pctToDropOvr: 20,
      },
    ],
  });

  assert.equal(isUpsetSegment(classicUpset), true);
  const badgeIds = getSegmentBadges(classicUpset, true).map((b) => b.id);
  assert.ok(badgeIds.includes('main_event'));
  assert.ok(badgeIds.includes('title_match'));
  assert.ok(badgeIds.includes('classic'));
  assert.ok(badgeIds.includes('rivalry'));
  assert.ok(badgeIds.includes('upset'));
});

test('Phase 2: buildShowNarratives and getSegmentBadges do not mutate input outcome segments', () => {
  const seg = makeSeg({
    slotIndex: 0,
    participants: ['Uno', 'Dos'],
    winnerName: 'Uno',
    starRating: 4.0,
    highlights: ['Gran intercambio'],
  });
  const snapshot = structuredClone(seg);
  buildShowNarratives([seg], 'replay_seed');
  getSegmentBadges(seg, true);
  assert.deepEqual(seg, snapshot);
});

test('Phase 2: getWrestlerChampionshipHistory never lists unearned titles', () => {
  const belts: Championship[] = [
    {
      id: 'b_world',
      leagueId: 'player',
      name: 'Campeonato Mundial',
      tier: 'principal',
      division: 'Masculina',
      prestige: 80,
      prestigeBonus: 5,
      holderId: 'champ_a',
      wonWeek: 1,
      defenses: 3,
      contenderIds: ['unearned_w'],
      history: ['champ_a ganó el título'],
      reignHistory: [
        {
          championId: 'champ_a',
          championName: 'Campeón A',
          wonWeek: 1,
          defenses: 3,
          defeatedName: 'Anterior',
        },
      ],
      stats: { totalReigns: 1, longestReignWeeks: 5, bestDefenseRating: 4.2 },
      imageUrl: '/src/assets/images/belt_world_championship_1797350210118.webp',
    },
  ];

  const hist = getWrestlerChampionshipHistory('unearned_w', belts, 6);
  assert.equal(hist.totalReigns, 0);
  assert.equal(hist.reigns.length, 0);
});

test('Phase 2: getWrestlerChampionshipHistory attributes tag-team reigns to both partners', () => {
  const belts: Championship[] = [
    {
      id: 'b_tag',
      leagueId: 'player',
      name: 'Campeonatos en Parejas',
      tier: 'secundario',
      division: 'Parejas',
      prestige: 70,
      prestigeBonus: 3,
      holderId: 'p1',
      holderPartnerId: 'p2',
      wonWeek: 4,
      defenses: 2,
      contenderIds: [],
      history: [],
      reignHistory: [
        {
          championId: 'old1',
          championName: 'Viejo 1',
          partnerId: 'old2',
          partnerName: 'Viejo 2',
          wonWeek: 1,
          lostWeek: 4,
          defenses: 1,
          lostToId: 'p1',
          lostToName: 'Socio 1 & Socio 2',
        },
        {
          championId: 'p1',
          championName: 'Socio 1',
          partnerId: 'p2',
          partnerName: 'Socio 2',
          wonWeek: 4,
          defenses: 2,
          defeatedName: 'Viejo 1 & Viejo 2',
        },
      ],
      stats: { totalReigns: 2, longestReignWeeks: 4, bestDefenseRating: 4.1 },
      imageUrl: '/src/assets/images/belt_world_championship_1797350210118.webp',
    },
  ];

  const h1 = getWrestlerChampionshipHistory('p1', belts, 8);
  const h2 = getWrestlerChampionshipHistory('p2', belts, 8);
  const hold2 = getWrestlerChampionshipHistory('old2', belts, 8);

  assert.equal(h1.totalReigns, 1);
  assert.equal(h1.reigns[0].isCurrent, true);
  assert.equal(h1.reigns[0].partnerName, 'Socio 2');
  assert.equal(h1.reigns[0].defeatedName, 'Viejo 1 & Viejo 2');
  assert.equal(h1.reigns[0].durationWeeks, 5);

  assert.equal(h2.totalReigns, 1);
  assert.equal(h2.reigns[0].isCurrent, true);
  assert.equal(h2.reigns[0].partnerName, 'Socio 1');

  assert.equal(hold2.totalReigns, 1);
  assert.equal(hold2.reigns[0].isCurrent, false);
  assert.equal(hold2.reigns[0].lostWeek, 4);
  assert.equal(hold2.reigns[0].lostToName, 'Socio 1 & Socio 2');
});
