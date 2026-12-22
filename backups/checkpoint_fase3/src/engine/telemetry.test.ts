import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialCareer } from '../app/createInitialCareer';
import {
  APP_VERSION,
  buildFeedbackReport,
  clearLocalEvents,
  loadLocalEvents,
  recordLocalFunnelEvent,
} from '../utils/telemetry';

function createMemoryWindow() {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  };
  return { localStorage: mockLocalStorage };
}

test('telemetry: blocks recording when optedIn is false (default opt-in privacy)', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = createMemoryWindow();
  try {
    const res = recordLocalFunnelEvent('nueva_partida', { optedIn: false, week: 1, meta: 'AWW' });
    assert.equal(res, null);
    assert.deepEqual(loadLocalEvents(), []);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('telemetry: records all 5 funnel events, deduplicates oncePerKey, and clears cleanly', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = createMemoryWindow();
  try {
    assert.ok(recordLocalFunnelEvent('nueva_partida', { optedIn: true, week: 1, meta: 'AWW' }));
    assert.ok(
      recordLocalFunnelEvent('primer_show', {
        optedIn: true,
        week: 1,
        meta: 'Show inaugural',
        oncePerKey: 'AWW_s1',
      })
    );
    assert.equal(
      recordLocalFunnelEvent('primer_show', {
        optedIn: true,
        week: 2,
        meta: 'Segundo show',
        oncePerKey: 'AWW_s1',
      }),
      null
    );
    assert.ok(recordLocalFunnelEvent('semana_5', { optedIn: true, week: 5, meta: 'AWW' }));
    assert.ok(recordLocalFunnelEvent('semana_10', { optedIn: true, week: 10, meta: 'AWW' }));
    assert.ok(recordLocalFunnelEvent('abandono', { optedIn: true, week: 10, meta: 'AWW' }));

    const events = loadLocalEvents();
    assert.equal(events.length, 5);
    assert.deepEqual(
      events.map((e) => e.event),
      ['nueva_partida', 'primer_show', 'semana_5', 'semana_10', 'abandono']
    );

    clearLocalEvents();
    assert.deepEqual(loadLocalEvents(), []);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('telemetry: buildFeedbackReport includes version 1.0.0-beta.1, state summary, and caps at last 20 events', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = createMemoryWindow();
  try {
    for (let i = 1; i <= 25; i++) {
      recordLocalFunnelEvent('abandono', { optedIn: true, week: i, meta: `evt_${i}` });
    }
    const career = createInitialCareer({
      name: 'Beta Promo',
      shortCode: 'BTP',
      country: 'MX',
      city: 'CDMX',
      primaryColor: '#E5A93C',
      focus: 'tecnica',
      campaignLength: 0,
      rosterQuality: 'equilibrado',
      difficulty: 'normal',
      startingBudgetTier: 'medio',
    });

    const report = buildFeedbackReport(career);
    assert.ok(report.includes(`Versión: ${APP_VERSION}`));
    assert.ok(report.includes('Beta Promo (BTP) · MX'));
    assert.ok(report.includes('Últimos 20 eventos locales'));
    assert.ok(!report.includes('evt_5\n'));
    assert.ok(report.includes('evt_25'));
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});
