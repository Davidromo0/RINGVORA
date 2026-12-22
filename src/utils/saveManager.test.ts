import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createInitialCareer } from '../app/createInitialCareer';
import { simulateMultipleWeeks } from '../engine/weeklyOps';
import {
  LEGACY_SAVE_KEY,
  MAX_BACKUPS_PER_SLOT,
  backupStorageKey,
  compactCareerForStorage,
  isQuotaExceededError,
  listSlotBackupsAsync,
  loadCareerFromSlot,
  migrateLegacySaveIfNeeded,
  parseImportedCareerJson,
  restoreSlotBackupAsync,
  saveCareerToSlotDetailed,
  type StorageAdapter,
} from './saveManager';

function createMemoryStorage(): StorageAdapter & { dump: () => Map<string, string> } {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
    dump: () => new Map(map),
  };
}

function makeCareer(seedOffset = 0) {
  return createInitialCareer({
    name: `Promoción Test ${seedOffset}`,
    shortCode: `PT${seedOffset}`,
    country: 'MX',
    city: 'CDMX',
    primaryColor: '#E5A93C',
    focus: 'espectaculo',
    difficulty: 'normal',
    campaignLength: 0,
    rosterQuality: 'equilibrado',
    startingBudgetTier: 'medio',
  });
}

test('saveManager: loads legacy v0.7 and v1 fixtures cleanly via chained migration', () => {
  const v07Raw = fs.readFileSync(path.resolve(process.cwd(), 'tests/fixtures/legacy_v07_save.json'), 'utf8');
  const v07 = parseImportedCareerJson(v07Raw);
  assert.equal(v07.ok, true, v07.error);
  assert.equal(v07.schemaVersion, 0);
  assert.equal(v07.career?.week, 12);
  assert.equal(v07.career?.brand.name, 'Lucha Clásica v0.7');
  assert.ok(Array.isArray(v07.career?.storyArcs));

  const v1Raw = fs.readFileSync(path.resolve(process.cwd(), 'tests/fixtures/legacy_v1_minimal.json'), 'utf8');
  const v1 = parseImportedCareerJson(v1Raw);
  assert.equal(v1.ok, true, v1.error);
  assert.equal(v1.schemaVersion, 1);
  assert.equal(v1.career?.week, 24);
  assert.equal(v1.career?.brand.country, 'JP');
});

test('saveManager: strict import validation rejects corrupt or malformed saves', () => {
  assert.equal(parseImportedCareerJson('{not-json').ok, false);
  assert.equal(parseImportedCareerJson(JSON.stringify({})).ok, false);
  assert.equal(
    parseImportedCareerJson(JSON.stringify({ brand: { name: '', country: 'MX' }, roster: [], leagues: [] })).ok,
    false
  );
  assert.equal(
    parseImportedCareerJson(JSON.stringify({ brand: { name: 'Bad', country: 'ZZ' }, roster: [], leagues: [] })).ok,
    false
  );
  assert.equal(
    parseImportedCareerJson(
      JSON.stringify({ brand: { name: 'BadWeek', country: 'MX' }, week: -3, budget: 1000, roster: [], leagues: [] })
    ).ok,
    false
  );
  assert.equal(
    parseImportedCareerJson(
      JSON.stringify({ brand: { name: 'BadBudget', country: 'MX' }, week: 1, budget: 'oops', roster: [], leagues: [] })
    ).ok,
    false
  );
});

test('saveManager: migrates legacy localStorage save key automatically', () => {
  const storage = createMemoryStorage();
  const base = makeCareer(1);
  storage.setItem(LEGACY_SAVE_KEY, JSON.stringify({ ...base, week: 7 }));

  const migrated = migrateLegacySaveIfNeeded(storage);
  assert.equal(migrated.length, 1);
  assert.equal(storage.getItem(LEGACY_SAVE_KEY), null);
  const loaded = loadCareerFromSlot(migrated[0].id, storage);
  assert.equal(loaded?.week, 7);
});

test('saveManager: rotates up to 3 automatic backups per slot and restores older copy', async () => {
  const storage = createMemoryStorage();
  const slotId = 'slot_backup_test';
  const base = makeCareer(2);

  // Save weeks 1, 2, 3, 4, 5 -> backups should hold previous snapshots (capped at 3)
  for (let w = 1; w <= 5; w++) {
    const res = saveCareerToSlotDetailed(
      { ...base, week: w, budget: 100000 + w * 10000 },
      { slotId, slotName: 'Test Slot', storage }
    );
    assert.equal(res.ok, true);
  }

  const backups = await listSlotBackupsAsync(slotId, storage);
  assert.equal(backups.length, MAX_BACKUPS_PER_SLOT);
  assert.ok(storage.getItem(backupStorageKey(slotId)) !== null);

  const oldestBackup = backups[backups.length - 1];
  const restored = await restoreSlotBackupAsync(slotId, oldestBackup.backupId, storage);
  assert.equal(restored.ok, true);
  assert.equal(restored.career?.week, oldestBackup.week);
  assert.equal(restored.career?.budget, oldestBackup.budget);
});

test('saveManager: week-104 compacted save stays <= 3 MB and 5 saves fit comfortably', () => {
  let state = makeCareer(9);
  for (let chunk = 0; chunk < 2; chunk++) {
    const sim = simulateMultipleWeeks(state, 52, {
      stopOnPendingEvent: false,
      stopOnUrgentContract: false,
      stopOnStarInjury: false,
      stopOnPPV: false,
    });
    state = sim.nextState;
    if (state.pendingEvent) {
      state = { ...state, pendingEvent: null };
    }
    if (state.screen === 'GAME_OVER') break;
  }

  const compacted = compactCareerForStorage(state);
  const json = JSON.stringify(compacted);
  const bytes = Buffer.byteLength(json, 'utf8');
  const maxBytes = 3 * 1024 * 1024;
  assert.ok(bytes <= maxBytes, `Expected compacted week-104 state <= 3 MB, got ${(bytes / 1024 / 1024).toFixed(2)} MB`);

  // Verify 5 full saves store cleanly in memory storage adapter
  const storage = createMemoryStorage();
  for (let i = 0; i < 5; i++) {
    const saved = saveCareerToSlotDetailed(
      { ...state, brand: { ...state.brand, name: `Slot ${i + 1}` } },
      { slotId: `slot_5x_${i}`, storage }
    );
    assert.equal(saved.ok, true);
  }
  let totalBytes = 0;
  for (const val of storage.dump().values()) {
    totalBytes += Buffer.byteLength(val, 'utf8');
  }
  assert.ok(totalBytes <= maxBytes * 5, `Expected 5 saves <= 15 MB, got ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
});

test('saveManager: detects storage quota errors and reports quotaExceeded cleanly', () => {
  assert.equal(isQuotaExceededError({ name: 'QuotaExceededError' }), true);
  assert.equal(isQuotaExceededError({ name: 'NS_ERROR_DOM_QUOTA_REACHED' }), true);
  assert.equal(isQuotaExceededError({ code: 22 }), true);
  assert.equal(isQuotaExceededError({ code: 1014 }), true);
  assert.equal(isQuotaExceededError(new Error('Storage full or quota exceeded')), true);
  assert.equal(isQuotaExceededError(new Error('Network offline')), false);
  assert.equal(isQuotaExceededError(null), false);

  const failingStorage: StorageAdapter = {
    getItem: () => null,
    setItem: () => {
      const err = new Error('Quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    },
    removeItem: () => {},
  };

  const res = saveCareerToSlotDetailed(makeCareer(3), {
    slotId: 'slot_quota_test',
    slotName: 'Quota Test',
    storage: failingStorage,
  });
  assert.equal(res.ok, false);
  assert.equal(res.quotaExceeded, true);
});

