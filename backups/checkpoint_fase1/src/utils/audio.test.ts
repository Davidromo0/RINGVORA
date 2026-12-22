import test from 'node:test';
import assert from 'node:assert/strict';
import { getHapticPattern, soundEngine } from './audio';

test('Phase H.1: getHapticPattern returns bounded gentle vibration patterns for all cue kinds', () => {
  assert.equal(getHapticPattern('light'), 8);
  assert.equal(getHapticPattern('medium'), 18);
  assert.deepEqual(getHapticPattern('success'), [12, 30, 18]);
  assert.deepEqual(getHapticPattern('warning'), [20, 40, 20]);
});

test('Phase H.1: soundEngine cues and haptics safely no-op in headless/muted environments', () => {
  soundEngine.setEnabled(false);
  assert.doesNotThrow(() => {
    soundEngine.playTabSwitch();
    soundEngine.playDraftPick();
    soundEngine.playTournamentWin();
    soundEngine.playErrorTone();
    soundEngine.triggerHaptic('light');
  });

  soundEngine.setEnabled(true);
  soundEngine.setVolume(0);
  assert.doesNotThrow(() => {
    soundEngine.playTabSwitch();
    soundEngine.playErrorTone();
    soundEngine.triggerHaptic('success');
  });

  // Restore defaults
  soundEngine.setVolume(0.8);
});
