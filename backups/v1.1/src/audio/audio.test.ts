import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_AUDIO_BUS_VOLUMES,
  clampBusVolume,
  normalizeAudioBusVolumes,
} from './buses';
import {
  computeBusNodeGain,
  computeEffectiveBusGain,
  getMoodProfile,
  mapVisualEventToCue,
  resolveMusicMood,
  shouldTriggerCue,
} from './routing';

describe('audio bus routing & normalization', () => {
  it('clamps invalid and out-of-range bus values', () => {
    assert.equal(clampBusVolume(-15), 0);
    assert.equal(clampBusVolume(140), 100);
    assert.equal(clampBusVolume(42.6), 43);
    assert.equal(clampBusVolume(Number.NaN, 65), 65);
  });

  it('normalizes partial volumes with master fallback', () => {
    const out = normalizeAudioBusVolumes({ music: 20 }, 60);
    assert.equal(out.master, 60);
    assert.equal(out.music, 20);
    assert.equal(out.sfx, DEFAULT_AUDIO_BUS_VOLUMES.sfx);
    assert.equal(out.crowd, DEFAULT_AUDIO_BUS_VOLUMES.crowd);
    assert.equal(out.ui, DEFAULT_AUDIO_BUS_VOLUMES.ui);
  });

  it('computes master and child node gains cleanly when enabled or muted', () => {
    const vols = { master: 50, music: 60, sfx: 80, crowd: 40, ui: 100 };
    assert.equal(computeBusNodeGain('master', vols, true), 0.5);
    assert.equal(computeBusNodeGain('sfx', vols, true), 0.8);
    assert.equal(computeEffectiveBusGain('music', vols, true), 0.3);
    assert.equal(computeEffectiveBusGain('crowd', vols, true), 0.2);
    assert.equal(computeBusNodeGain('sfx', vols, false), 0);
    assert.equal(computeEffectiveBusGain('ui', vols, false), 0);
    assert.equal(computeBusNodeGain('sfx', { ...vols, master: 0 }, true), 0);
  });
});

describe('audio mood resolution & profiles', () => {
  it('maps screens to expected music moods', () => {
    assert.equal(resolveMusicMood({ screen: 'TITLE_MENU' }), 'menu');
    assert.equal(resolveMusicMood({ screen: null }), 'menu');
    assert.equal(resolveMusicMood({ screen: 'PLAYING' }), 'office');
    assert.equal(resolveMusicMood({ screen: 'SHOW_RESULTS', isPpv: false }), 'show');
    assert.equal(resolveMusicMood({ screen: 'SHOW_RESULTS', isPpv: true }), 'ppv');
    assert.equal(resolveMusicMood({ screen: 'GAME_OVER' }), 'off');
    assert.equal(resolveMusicMood({ screen: 'SHOW_RESULTS', isPpv: true, muted: true }), 'off');
  });

  it('provides distinct energy profiles for office, show and ppv', () => {
    const office = getMoodProfile('office');
    const show = getMoodProfile('show');
    const ppv = getMoodProfile('ppv');
    assert.ok(office.bpm < show.bpm && show.bpm < ppv.bpm);
    assert.ok(office.crowdLevel < show.crowdLevel && show.crowdLevel < ppv.crowdLevel);
    assert.equal(getMoodProfile('off').bpm, 0);
  });
});

describe('visual event to SFX cue mapping & throttling', () => {
  it('maps choreography events to typed audio cues', () => {
    const entrance = mapVisualEventToCue({ type: 'show:entrance', intensity: 0.8 });
    assert.equal(entrance?.kind, 'entrance');

    const impact = mapVisualEventToCue({ type: 'show:impact', intensity: 0.9 });
    assert.equal(impact?.kind, 'impact');

    const finisher = mapVisualEventToCue({ type: 'show:finisher', intensity: 0.95 });
    assert.equal(finisher?.kind, 'finisher');
    if (finisher?.kind === 'finisher') assert.equal(finisher.heavy, true);

    const count3 = mapVisualEventToCue({ type: 'show:count', label: '3' });
    assert.equal(count3?.kind, 'count');
    if (count3?.kind === 'count') assert.equal(count3.count, 3);

    const title = mapVisualEventToCue({ type: 'title:celebration' });
    assert.equal(title?.kind, 'title');

    assert.equal(mapVisualEventToCue({ type: 'fx:smoke' }), null);
  });

  it('throttles duplicate cues within cooldown window', () => {
    const seen = new Map<string, number>();
    assert.equal(shouldTriggerCue(seen, 'show:impact', 1000, 150), true);
    assert.equal(shouldTriggerCue(seen, 'show:impact', 1080, 150), false);
    assert.equal(shouldTriggerCue(seen, 'show:impact', 1160, 150), true);
    assert.equal(shouldTriggerCue(seen, 'show:entrance', 1170, 150), true);
  });
});
