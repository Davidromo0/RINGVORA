import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatCombinedTitleChanges,
  formatGroupedInt,
  formatTitleChangeHeadline,
  getSegmentSoundCue,
  getShowCelebrationMood,
} from './showPresentation';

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
