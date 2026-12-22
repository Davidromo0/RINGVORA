import test from 'node:test';
import assert from 'node:assert/strict';
import { initNativeShell, resolveBackButtonAction } from './nativeShell';

test('nativeShell: back button closes open overlay first (including nested overlays)', () => {
  assert.equal(
    resolveBackButtonAction({
      hasOpenOverlay: true,
      isOnTitleOrShowResults: false,
      activeTab: 'hub',
    }),
    'close_overlay'
  );
  assert.equal(
    resolveBackButtonAction({
      hasOpenOverlay: true,
      isOnTitleOrShowResults: true,
      activeTab: 'roster',
    }),
    'close_overlay'
  );
});

test('nativeShell: back button navigates non-hub workspace tabs back to hub', () => {
  assert.equal(
    resolveBackButtonAction({
      hasOpenOverlay: false,
      isOnTitleOrShowResults: false,
      activeTab: 'roster',
    }),
    'navigate_hub'
  );
  assert.equal(
    resolveBackButtonAction({
      hasOpenOverlay: false,
      isOnTitleOrShowResults: false,
      activeTab: 'booking',
    }),
    'navigate_hub'
  );
});

test('nativeShell: back button exits only at root (hub, title, or results without overlays)', () => {
  assert.equal(
    resolveBackButtonAction({
      hasOpenOverlay: false,
      isOnTitleOrShowResults: false,
      activeTab: 'hub',
    }),
    'exit_app'
  );
  assert.equal(
    resolveBackButtonAction({
      hasOpenOverlay: false,
      isOnTitleOrShowResults: true,
      activeTab: 'hub',
    }),
    'exit_app'
  );
  assert.equal(
    resolveBackButtonAction({
      hasOpenOverlay: false,
      isOnTitleOrShowResults: true,
      activeTab: 'roster',
    }),
    'exit_app'
  );
});

test('nativeShell: initNativeShell is a safe no-op with idempotent cleanup outside native platforms', () => {
  let closed = 0;
  let navigated = 0;
  const dispose = initNativeShell({
    getSnapshot: () => ({
      hasOpenOverlay: false,
      isOnTitleOrShowResults: false,
      activeTab: 'hub',
    }),
    onCloseTopOverlay: () => {
      closed += 1;
    },
    onNavigateHub: () => {
      navigated += 1;
    },
  });
  assert.equal(typeof dispose, 'function');
  assert.doesNotThrow(() => {
    dispose();
    dispose();
  });
  assert.equal(closed, 0);
  assert.equal(navigated, 0);
});
