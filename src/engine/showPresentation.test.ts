import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findMainEventIndex,
  findMainEventSegment,
  formatCombinedTitleChanges,
  formatGroupedInt,
  formatTitleChangeHeadline,
  getSegmentSoundCue,
  getShowCelebrationMood,
} from './showPresentation';
import {
  SPONSOR_ACTIVATION_RULES,
  evaluateSponsorActivationBooking,
} from './economyDepth';
import { getWrestlerChampionshipHistory } from './careerHistory';
import { buildMatchChoreography } from '../visual/choreography';
import type { Championship, SegmentOutcome } from '../types/game';

test('showPresentation: formatTitleChangeHeadline eliminates Bug #7 duplicate prefix and winner name', () => {
  const result = formatTitleChangeHeadline(
    '¡NUEVO CAMPEÓN: Relámpago Solís conquista el Campeonato Nacional Semicompleto!',
    'Relámpago Solís'
  );
  assert.equal(
    result,
    'Relámpago Solís conquista el Campeonato Nacional Semicompleto'
  );
  assert.equal(result.includes('¡NUEVO CAMPEÓN'), false);
});

test('showPresentation: formatTitleChangeHeadline handles vacant title format without duplication', () => {
  const result = formatTitleChangeHeadline(
    '¡Ciber-Estrella gana el Campeonato Femenil Azteca vacante!',
    'Ciber-Estrella'
  );
  assert.equal(result, 'Ciber-Estrella gana el Campeonato Femenil Azteca vacante');
});

test('showPresentation: formatTitleChangeHeadline prepends winner name only when absent', () => {
  assert.equal(
    formatTitleChangeHeadline('el Campeonato Mundial Pesado', 'El Jaguar Solís'),
    'El Jaguar Solís conquista el Campeonato Mundial Pesado'
  );
  assert.equal(
    formatTitleChangeHeadline('¡NUEVA CAMPEONA: Alma Dorada conquista el Título Femenil!', 'Alma Dorada'),
    'Alma Dorada conquista el Título Femenil'
  );
});

test('showPresentation: formatCombinedTitleChanges skips non-title segments and joins cleanly', () => {
  const combined = formatCombinedTitleChanges([
    { winnerName: 'A', titleChanged: undefined },
    { winnerName: 'Relámpago Solís', titleChanged: '¡NUEVO CAMPEÓN: Relámpago Solís conquista el Campeonato Nacional!' },
    { winnerName: 'Jimena Guerrero', titleChanged: '¡Jimena Guerrero gana el Campeonato Femenil vacante!' },
  ]);
  assert.equal(
    combined,
    'Relámpago Solís conquista el Campeonato Nacional · Jimena Guerrero gana el Campeonato Femenil vacante'
  );
});

test('showPresentation: getSegmentSoundCue prioritizes title change, injury, crowd pops, and main event', () => {
  assert.equal(
    getSegmentSoundCue({ starRating: 3.1, titleChanged: '¡NUEVO CAMPEÓN: X!', slotLabel: 'Inicial' }, false),
    'title_change'
  );
  assert.equal(
    getSegmentSoundCue({ starRating: 4.8, injuryReport: 'Lesión muscular', slotLabel: 'Estelar' }, true),
    'injury'
  );
  assert.equal(getSegmentSoundCue({ starRating: 4.5, slotLabel: 'Media' }, false), 'crowd_huge');
  assert.equal(getSegmentSoundCue({ starRating: 4.1, slotLabel: 'Media' }, false), 'crowd_big');
  assert.equal(getSegmentSoundCue({ starRating: 3.6, slotLabel: 'Evento Estelar' }, true), 'main_event');
  assert.equal(getSegmentSoundCue({ starRating: 3.2, slotLabel: 'Combate 2' }, false), 'reveal');
});

test('showPresentation: getShowCelebrationMood maps star rating bands accurately', () => {
  assert.equal(getShowCelebrationMood(4.4).mood, 'legendary');
  assert.equal(getShowCelebrationMood(3.9).mood, 'great');
  assert.equal(getShowCelebrationMood(3.2).mood, 'solid');
  assert.equal(getShowCelebrationMood(2.4).mood, 'rough');
});

test('showPresentation: formatGroupedInt explicitly groups 4-digit Spanish integers', () => {
  assert.equal(formatGroupedInt(3002), '3.002');
  assert.equal(formatGroupedInt(-1624), '-1.624');
  assert.equal(formatGroupedInt(0), '0');
  assert.equal(formatGroupedInt(125000), '125.000');
});

test('showPresentation: findMainEventIndex ignores trailing promo/activation segments', () => {
  const segs: SegmentOutcome[] = [
    {
      slotIndex: 0,
      slotLabel: 'Apertura',
      category: 'combate',
      matchOrPromoName: '1v1: A vs B',
      participants: ['A', 'B'],
      starRating: 3.2,
      crowdReaction: 'Bien',
      storyNarrative: '',
      highlights: [],
      rivalryHeatDelta: 0,
    },
    {
      slotIndex: 1,
      slotLabel: 'Evento Estelar',
      category: 'combate',
      matchOrPromoName: '1v1: C vs D',
      participants: ['C', 'D'],
      starRating: 4.4,
      crowdReaction: 'Enorme',
      storyNarrative: '',
      highlights: [],
      rivalryHeatDelta: 5,
    },
    {
      slotIndex: 2,
      slotLabel: 'Extra',
      category: 'segmento',
      matchOrPromoName: 'Activación Voltaje con C',
      participants: ['C'],
      starRating: 2.8,
      crowdReaction: 'Comercial',
      storyNarrative: '',
      highlights: [],
      rivalryHeatDelta: 0,
    },
  ];
  assert.equal(findMainEventIndex(segs), 1);
  assert.equal(findMainEventSegment(segs)?.matchOrPromoName, '1v1: C vs D');
  assert.equal(findMainEventIndex([]), -1);
  assert.equal(findMainEventSegment([]), null);
});

test('choreography: preserves all 3/4 participants in triple, fatal4, and tag team formats', () => {
  const baseSeg = {
    slotIndex: 0,
    slotLabel: 'Estelar',
    category: 'combate' as const,
    starRating: 4.1,
    crowdReaction: 'Gran lucha',
    storyNarrative: '',
    highlights: [],
    rivalryHeatDelta: 0,
  };

  const triple = buildMatchChoreography(
    {
      ...baseSeg,
      matchOrPromoName: 'Triple Amenaza: Alfa vs Beta vs Gamma',
      participants: ['Alfa', 'Beta', 'Gamma'],
      winnerName: 'Gamma',
    },
    'seed_t'
  );
  assert.equal(triple.matchFormat, 'triple');
  assert.deepEqual(triple.participants, ['Alfa', 'Beta', 'Gamma']);
  assert.equal(
    triple.beats.find((b) => b.phase === 'faceoff')?.sublabel,
    'Alfa vs Beta vs Gamma'
  );

  const fatal4 = buildMatchChoreography(
    {
      ...baseSeg,
      matchOrPromoName: 'Fatal 4-Way: A vs B vs C vs D',
      participants: ['A', 'B', 'C', 'D'],
      winnerName: 'D',
    },
    'seed_f4'
  );
  assert.equal(fatal4.matchFormat, 'fatal4');
  assert.deepEqual(fatal4.participants, ['A', 'B', 'C', 'D']);

  const tag = buildMatchChoreography(
    {
      ...baseSeg,
      matchOrPromoName: 'Lucha en Parejas: T1A vs T2A vs T1B vs T2B',
      participants: ['T1A', 'T2A', 'T1B', 'T2B'],
      winnerName: 'T1B',
    },
    'seed_tag'
  );
  assert.equal(tag.matchFormat, 'tag');
  assert.equal(tag.winnerSide, -1); // Team 1 is indices 0 & 2
  assert.equal(
    tag.beats.find((b) => b.phase === 'faceoff')?.sublabel,
    'T1A & T1B vs T2A & T2B'
  );
});

test('economyDepth: evaluateSponsorActivationBooking blocks infinite money exploit', () => {
  const firstActive = evaluateSponsorActivationBooking({
    activationPayout: 30000,
    isActiveSponsor: true,
    activationIndexInShow: 1,
    starFactor: 0.5,
  });
  assert.equal(firstActive.status, 'active');
  assert.equal(firstActive.isAbused, false);
  assert.ok(firstActive.earned > 25000);
  assert.equal(firstActive.popDelta, 1);

  const firstGuest = evaluateSponsorActivationBooking({
    activationPayout: 40000,
    isActiveSponsor: false,
    activationIndexInShow: 1,
    starFactor: 1.0,
  });
  assert.equal(firstGuest.status, 'guest');
  assert.equal(firstGuest.isAbused, false);
  assert.ok(firstGuest.earned <= SPONSOR_ACTIVATION_RULES.unsignedWeeklyCap);

  const secondCapped = evaluateSponsorActivationBooking({
    activationPayout: 40000,
    isActiveSponsor: true,
    activationIndexInShow: 2,
    starFactor: 1.0,
  });
  assert.equal(secondCapped.status, 'capped');
  assert.equal(secondCapped.isAbused, true);
  assert.equal(secondCapped.earned, 0);
  assert.ok(secondCapped.ratingDelta < 0);
  assert.ok(secondCapped.moraleDelta < 0);
});

test('careerHistory: getWrestlerChampionshipHistory includes promotionName and seasons', () => {
  const belts: Championship[] = [
    {
      id: 'belt_x',
      leagueId: 'l_test',
      name: 'Campeonato Mundial X',
      tier: 'principal',
      division: 'Masculina',
      prestige: 90,
      prestigeBonus: 5,
      imageUrl: 'x.webp',
      holderId: null,
      wonWeek: 1,
      defenses: 0,
      contenderIds: [],
      history: [],
      stats: { totalReigns: 1, longestReignWeeks: 47, bestDefenseRating: 4.1 },
      reignHistory: [
        {
          championId: 'w_1',
          championName: 'Héroe',
          wonWeek: 5,
          lostWeek: 52,
          defenses: 4,
          defeatedName: 'Rival',
          lostToName: 'Villano',
        },
      ],
    },
  ];
  const hist = getWrestlerChampionshipHistory('w_1', belts, 60, {
    belt_x: 'Arena Azteca',
  });
  assert.equal(hist.totalReigns, 1);
  assert.equal(hist.reigns[0].promotionName, 'Arena Azteca');
  assert.equal(hist.reigns[0].wonSeason, 1);
  assert.equal(hist.reigns[0].lostSeason, 2);
});
