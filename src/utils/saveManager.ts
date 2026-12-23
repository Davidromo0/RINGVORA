import { CareerState, SaveSlotMeta, Wrestler } from '../types/game';
import { hydrateCareerState } from '../engine/simulator';

export const LEGACY_SAVE_KEY = 'ringside_gm_save_v2';
export const SAVES_INDEX_KEY = 'ringside_gm_slots_v1';
export const ACTIVE_SLOT_KEY = 'ringside_gm_active_slot_v1';
export const SAVE_SCHEMA_VERSION = 3;
export const MAX_BACKUPS_PER_SLOT = 3;
const SLOT_DATA_PREFIX = 'ringside_gm_slot_';
const BACKUP_INDEX_PREFIX = 'ringside_gm_backups_';

const IDB_NAME = 'ringside_gm_db';
const IDB_VERSION = 2;
const IDB_STORE = 'career_slots';
const IDB_BACKUP_STORE = 'career_backups';

const VALID_COUNTRIES = new Set(['MX', 'JP', 'US', 'UK', 'CA']);

export interface SlotBackupMeta {
  backupId: string;
  slotId: string;
  schemaVersion: number;
  week: number;
  brandName: string;
  budget: number;
  fans: number;
  savedAt: number;
}

export interface SavedSlotEnvelope {
  schemaVersion: number;
  savedAt: number;
  career: CareerState;
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SaveSlotDetailedResult {
  ok: boolean;
  slotId?: string;
  meta?: SaveSlotMeta;
  slots?: SaveSlotMeta[];
  quotaExceeded?: boolean;
  errorMessage?: string;
  backend?: 'indexeddb' | 'localstorage';
}

function getDefaultStorage(): StorageAdapter | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return window.localStorage;
}

export function slotStorageKey(slotId: string): string {
  return `${SLOT_DATA_PREFIX}${slotId}`;
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  if (typeof err === 'object') {
    const anyErr = err as { name?: string; code?: number; message?: string };
    if (
      anyErr.name === 'QuotaExceededError' ||
      anyErr.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      anyErr.code === 22 ||
      anyErr.code === 1014
    ) {
      return true;
    }
    if (
      typeof anyErr.message === 'string' &&
      /quota|exceeded|almacenamiento|storage full|space/i.test(anyErr.message)
    ) {
      return true;
    }
  }
  return false;
}

function isValidCareerPayload(parsed: unknown): parsed is CareerState {
  if (!parsed || typeof parsed !== 'object') return false;
  const c = parsed as Partial<CareerState>;
  if (!c.brand || typeof c.brand !== 'object') return false;
  if (typeof c.brand.name !== 'string' || c.brand.name.trim().length === 0) return false;
  if (typeof c.brand.country !== 'string' || !VALID_COUNTRIES.has(c.brand.country)) return false;
  if (!Array.isArray(c.roster) || !Array.isArray(c.leagues)) return false;
  if (c.week !== undefined && (typeof c.week !== 'number' || !Number.isFinite(c.week) || c.week < 1)) {
    return false;
  }
  if (c.budget !== undefined && (typeof c.budget !== 'number' || !Number.isFinite(c.budget))) {
    return false;
  }
  return true;
}

function unwrapSaveEnvelope(parsed: unknown): { schemaVersion: number; rawCareer: unknown } {
  if (parsed && typeof parsed === 'object' && 'career' in parsed) {
    const env = parsed as { schemaVersion?: unknown; version?: unknown; career: unknown };
    const schemaVersion =
      typeof env.schemaVersion === 'number' && Number.isFinite(env.schemaVersion)
        ? Math.floor(env.schemaVersion)
        : typeof env.version === 'string' && env.version.startsWith('0.')
        ? 0
        : 1;
    return { schemaVersion, rawCareer: env.career };
  }
  return { schemaVersion: 0, rawCareer: parsed };
}

/**
 * Runs chained forward migrations so legacy v0/v1 saves load safely into v2.
 */
export function migrateCareerSchema(raw: unknown, fromVersion = 0): CareerState | null {
  if (!raw || typeof raw !== 'object') return null;
  let working = { ...(raw as Record<string, unknown>) };

  // v0 -> v1: ensure core defaults for pre-1.0 legacy saves
  if (fromVersion < 1) {
    const brand = (working.brand && typeof working.brand === 'object'
      ? { ...(working.brand as Record<string, unknown>) }
      : {}) as Record<string, unknown>;
    if (typeof brand.name !== 'string' || !brand.name.trim()) {
      brand.name = 'Promoción Clásica';
    }
    if (typeof brand.shortCode !== 'string' || !brand.shortCode.trim()) {
      brand.shortCode = 'PRO';
    }
    if (typeof brand.country !== 'string' || !VALID_COUNTRIES.has(brand.country)) {
      brand.country = 'MX';
    }
    if (brand.campaignLength === undefined) {
      brand.campaignLength = 0;
    }
    working = {
      ...working,
      brand,
      week: typeof working.week === 'number' && Number.isFinite(working.week) && working.week >= 1 ? Math.floor(working.week) : 1,
      budget: typeof working.budget === 'number' && Number.isFinite(working.budget) ? working.budget : 250000,
      fans: typeof working.fans === 'number' && Number.isFinite(working.fans) ? working.fans : 10000,
      prestige: typeof working.prestige === 'number' && Number.isFinite(working.prestige) ? working.prestige : 30,
      roster: Array.isArray(working.roster) ? working.roster : [],
      leagues: Array.isArray(working.leagues) ? working.leagues : [],
      freeAgents: Array.isArray(working.freeAgents) ? working.freeAgents : [],
      retiredLegends: Array.isArray(working.retiredLegends) ? working.retiredLegends : [],
      championships: Array.isArray(working.championships) ? working.championships : [],
      booking: Array.isArray(working.booking) ? working.booking : [],
      history: Array.isArray(working.history) ? working.history : [],
      rivalries: Array.isArray(working.rivalries) ? working.rivalries : [],
    };
  }

  // v1 -> v2: ensure Round 2 optional fields default cleanly
  if (fromVersion < 2) {
    working = {
      ...working,
      storyArcs: Array.isArray(working.storyArcs) ? working.storyArcs : [],
      worldNews: Array.isArray(working.worldNews) ? working.worldNews : [],
      scoutingReports: Array.isArray(working.scoutingReports) ? working.scoutingReports : [],
      incomingOffers: Array.isArray(working.incomingOffers) ? working.incomingOffers : [],
      universeHistory: Array.isArray(working.universeHistory) ? working.universeHistory : [],
      satisfactionAlerts: Array.isArray(working.satisfactionAlerts) ? working.satisfactionAlerts : [],
    };
  }

  // v2 -> v3: ensure deep evolution (corporate history, defunct leagues, academy history, market evolution flag)
  if (fromVersion < 3) {
    working = {
      ...working,
      marketEvolutionEnabled:
        typeof working.marketEvolutionEnabled === 'boolean'
          ? working.marketEvolutionEnabled
          : true,
      corporateHistory: Array.isArray(working.corporateHistory) ? working.corporateHistory : [],
      defunctLeagues: Array.isArray(working.defunctLeagues) ? working.defunctLeagues : [],
      academyHistory: Array.isArray(working.academyHistory) ? working.academyHistory : [],
    };
  }

  if (!isValidCareerPayload(working)) return null;
  return hydrateCareerState(working);
}

function serializeEnvelope(career: CareerState, savedAt = Date.now()): string {
  const envelope: SavedSlotEnvelope = {
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedAt,
    career: compactCareerForStorage(career),
  };
  return JSON.stringify(envelope);
}

export function backupStorageKey(slotId: string): string {
  return `${BACKUP_INDEX_PREFIX}${slotId}`;
}

function compactWrestlerForStorage(
  w: Wrestler,
  recentLimit: number,
  milestoneLimit = 6,
  stintLimit = 4,
  keepAspirations = true
): Wrestler {
  const recent = recentLimit > 0 ? (w.recentMatches ?? []).slice(0, recentLimit) : undefined;
  return {
    ...w,
    recentMatches: recent,
    careerMilestones: milestoneLimit > 0 ? (w.careerMilestones ?? []).slice(0, milestoneLimit) : undefined,
    companyStints: stintLimit > 0 ? (w.companyStints ?? []).slice(0, stintLimit) : undefined,
    aspirations: keepAspirations ? w.aspirations : [],
  };
}

/**
 * Strips derived fields that `hydrateCareerState` recalculates on load
 * (`league.topStars`, `league.gm`) and caps unbounded historical logs
 * without losing any active roster, championship, rivalry or financial state.
 */
export function compactCareerForStorage(career: CareerState): CareerState {
  const unresolvedAlerts = (career.satisfactionAlerts ?? []).filter((a) => !a.resolved);
  const resolvedAlerts = (career.satisfactionAlerts ?? [])
    .filter((a) => a.resolved)
    .slice(0, 4);
  const compactAlerts = [...unresolvedAlerts, ...resolvedAlerts].slice(0, 12);

  const openRivalries = (career.rivalries ?? []).filter((r) => !r.resolved);
  const resolvedRivalries = (career.rivalries ?? [])
    .filter((r) => r.resolved)
    .slice(-6);

  // Preserve permanent season archives across 20+ seasons (cap old secondary event arrays inside each season record)
  const permanentSeasonHistory = (career.universeHistory ?? []).map((s) => ({
    ...s,
    topStandings: (s.topStandings ?? []).slice(0, 6),
    championsSnapshot: s.championsSnapshot?.slice(0, 12),
    topTagTeams: s.topTagTeams?.slice(0, 6),
    topRivalries: s.topRivalries?.slice(0, 5),
    majorEvents: s.majorEvents?.slice(0, 4),
    promotionEvolution: s.promotionEvolution?.slice(0, 11),
  }));

  // Preserve ALL Hall of Fame legends permanently; trim non-HoF retired archive to keep size bounded
  const allRetired = career.retiredLegends ?? [];
  const hofRetired = allRetired
    .filter((w) => Boolean(w.hallOfFame))
    .map((w) => compactWrestlerForStorage(w, 0, 4, 2, false));
  const otherRetired = allRetired
    .filter((w) => !w.hallOfFame)
    .slice(0, 36)
    .map((w) => compactWrestlerForStorage(w, 0, 2, 1, false));

  return {
    ...career,
    history: (career.history ?? []).slice(0, 5).map((h) => ({
      ...h,
      rivalResults: h.rivalResults.slice(0, 4),
    })),
    worldNews: (career.worldNews ?? []).slice(0, 14),
    scoutingReports: (career.scoutingReports ?? []).slice(0, 8),
    incomingOffers: (career.incomingOffers ?? []).filter((o) => o.status === 'pendiente'),
    universeHistory: permanentSeasonHistory,
    universeRecords: career.universeRecords ? { ...career.universeRecords } : undefined,
    corporateHistory: (career.corporateHistory ?? []).slice(0, 80),
    defunctLeagues: (career.defunctLeagues ?? []).slice(0, 24).map((l) => ({
      ...l,
      gm: undefined,
      topStars: [],
      roster: [],
      internalStories: [],
      decisionMemory: [],
      dynastyNotes: (l.dynastyNotes ?? []).slice(0, 2),
      factions: [],
      championships: (l.championships ?? []).slice(0, 4).map((c) => ({
        ...c,
        history: (c.history ?? []).slice(0, 2),
        reignHistory: (c.reignHistory ?? []).slice(0, 2),
      })),
    })),
    academyHistory: (career.academyHistory ?? []).slice(0, 40),
    satisfactionAlerts: compactAlerts,
    rivalries: [...openRivalries, ...resolvedRivalries],
    championships: (career.championships ?? []).map((c) => ({
      ...c,
      history: (c.history ?? []).slice(0, 8),
      reignHistory: (c.reignHistory ?? []).slice(0, 8),
    })),
    roster: (career.roster ?? []).map((w) => compactWrestlerForStorage(w, 4, 8, 4, true)),
    freeAgents: (career.freeAgents ?? []).map((w) => compactWrestlerForStorage(w, 0, 0, 2, false)),
    retiredLegends: [...hofRetired, ...otherRetired],
    leagues: (career.leagues ?? []).map((l) => ({
      ...l,
      gm: undefined,
      topStars: [],
      internalStories: (l.internalStories ?? []).slice(0, 3),
      decisionMemory: (l.decisionMemory ?? []).slice(0, 6),
      dynastyNotes: (l.dynastyNotes ?? []).slice(0, 4),
      factions: (l.factions ?? []).map((f) => ({
        ...f,
        history: (f.history ?? []).slice(0, 2),
      })),
      roster: (l.roster ?? []).map((w) => compactWrestlerForStorage(w, 0, 0, 2, false)),
      championships: (l.championships ?? []).map((c) => ({
        ...c,
        history: (c.history ?? []).slice(0, 6),
        reignHistory: (c.reignHistory ?? []).slice(0, 6),
      })),
    })),
  };
}

function buildMetaFromCareer(
  slotId: string,
  name: string,
  career: CareerState,
  updatedAt = Date.now()
): SaveSlotMeta {
  const season = Math.max(1, Math.floor((Math.max(1, career.week) - 1) / 48) + 1);
  return {
    id: slotId,
    name: name.trim() || career.brand.name,
    brandName: career.brand.name,
    shortCode: career.brand.shortCode,
    country: career.brand.country,
    managedCompanyId: career.brand.managedCompanyId,
    primaryColor: career.brand.primaryColor,
    week: career.week,
    season,
    budget: career.budget,
    fans: career.fans,
    prestige: career.prestige,
    rosterCount: career.roster.length,
    gmName: career.gm?.name ?? career.brand.gm?.name,
    gmAlias: career.gm?.alias ?? career.brand.gm?.alias,
    difficulty: career.brand.difficulty,
    updatedAt,
    gameOverReason: career.gameOverReason,
  };
}

function writeIndex(slots: SaveSlotMeta[], storage: StorageAdapter): void {
  const sorted = [...slots].sort((a, b) => b.updatedAt - a.updatedAt);
  storage.setItem(SAVES_INDEX_KEY, JSON.stringify(sorted));
}

function readRawIndex(storage: StorageAdapter): SaveSlotMeta[] {
  try {
    const raw = storage.getItem(SAVES_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SaveSlotMeta[]) : [];
  } catch {
    return [];
  }
}

export function migrateLegacySaveIfNeeded(
  storage: StorageAdapter | null = getDefaultStorage()
): SaveSlotMeta[] {
  if (!storage) return [];
  const existing = readRawIndex(storage);
  if (existing.length > 0) {
    // Reclaim space from deprecated legacy duplicate key if still present
    try {
      if (storage.getItem(LEGACY_SAVE_KEY)) {
        storage.removeItem(LEGACY_SAVE_KEY);
      }
    } catch {
      // Ignore cleanup errors
    }
    return [...existing].sort((a, b) => b.updatedAt - a.updatedAt);
  }

  try {
    const legacyRaw = storage.getItem(LEGACY_SAVE_KEY);
    if (!legacyRaw) return [];
    const parsed = JSON.parse(legacyRaw);
    if (!isValidCareerPayload(parsed)) return [];
    const hydrated = hydrateCareerState(parsed);
    const compacted = compactCareerForStorage(hydrated);
    const slotId = 'slot_legacy_1';
    const meta = buildMetaFromCareer(slotId, hydrated.brand.name, hydrated);
    storage.setItem(slotStorageKey(slotId), JSON.stringify(compacted));
    storage.setItem(ACTIVE_SLOT_KEY, slotId);
    writeIndex([meta], storage);
    storage.removeItem(LEGACY_SAVE_KEY);
    return [meta];
  } catch {
    return [];
  }
}

export function listSaveSlots(
  storage: StorageAdapter | null = getDefaultStorage()
): SaveSlotMeta[] {
  if (!storage) return [];
  return migrateLegacySaveIfNeeded(storage);
}

export function getActiveSaveSlotId(
  storage: StorageAdapter | null = getDefaultStorage()
): string | null {
  if (!storage) return null;
  const slots = migrateLegacySaveIfNeeded(storage);
  const storedId = storage.getItem(ACTIVE_SLOT_KEY);
  if (storedId && slots.some((s) => s.id === storedId)) {
    return storedId;
  }
  return slots[0]?.id ?? null;
}

export function setActiveSaveSlotId(
  slotId: string | null,
  storage: StorageAdapter | null = getDefaultStorage()
): void {
  if (!storage) return;
  if (!slotId) {
    storage.removeItem(ACTIVE_SLOT_KEY);
    return;
  }
  storage.setItem(ACTIVE_SLOT_KEY, slotId);
}

export function createSlotId(): string {
  return `slot_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

export function saveCareerToSlotDetailed(
  career: CareerState,
  options: {
    slotId?: string | null;
    slotName?: string;
    storage?: StorageAdapter | null;
  } = {}
): SaveSlotDetailedResult {
  const storage = options.storage !== undefined ? options.storage : getDefaultStorage();
  if (!storage) {
    return {
      ok: false,
      quotaExceeded: false,
      errorMessage: 'Almacenamiento local no disponible.',
    };
  }

  const existingSlots = migrateLegacySaveIfNeeded(storage);
  const targetId = options.slotId || createSlotId();
  const prevMeta = existingSlots.find((s) => s.id === targetId);
  const effectiveName = options.slotName?.trim() || prevMeta?.name || career.brand.name;
  const meta = buildMetaFromCareer(targetId, effectiveName, career, Date.now());
  const nextSlots = [meta, ...existingSlots.filter((s) => s.id !== targetId)];

  try {
    const prevRaw = storage.getItem(slotStorageKey(targetId));
    if (prevRaw) {
      pushLocalBackup(targetId, prevRaw, storage);
    }
    const serialized = serializeEnvelope(career, meta.updatedAt);
    storage.setItem(slotStorageKey(targetId), serialized);
    storage.setItem(ACTIVE_SLOT_KEY, targetId);
    writeIndex(nextSlots, storage);
    return {
      ok: true,
      backend: 'localstorage',
      slotId: targetId,
      meta,
      slots: [...nextSlots].sort((a, b) => b.updatedAt - a.updatedAt),
    };
  } catch (err) {
    const quota = isQuotaExceededError(err);
    return {
      ok: false,
      backend: 'localstorage',
      quotaExceeded: quota,
      errorMessage: quota
        ? 'No se pudo guardar: espacio de almacenamiento lleno. Elimina una partida antigua para liberar espacio.'
        : 'No se pudo guardar la partida en el navegador.',
    };
  }
}

export function saveCareerToSlot(
  career: CareerState,
  options: {
    slotId?: string | null;
    slotName?: string;
    storage?: StorageAdapter | null;
  } = {}
): { slotId: string; meta: SaveSlotMeta; slots: SaveSlotMeta[] } | null {
  const res = saveCareerToSlotDetailed(career, options);
  if (!res.ok || !res.slotId || !res.meta || !res.slots) return null;
  return {
    slotId: res.slotId,
    meta: res.meta,
    slots: res.slots,
  };
}

export function loadCareerFromSlot(
  slotId: string,
  storage: StorageAdapter | null = getDefaultStorage()
): CareerState | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(slotStorageKey(slotId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const { schemaVersion, rawCareer } = unwrapSaveEnvelope(parsed);
    const hydrated = migrateCareerSchema(rawCareer, schemaVersion);
    if (!hydrated) return null;
    storage.setItem(ACTIVE_SLOT_KEY, slotId);
    return hydrated;
  } catch {
    return null;
  }
}

export function loadLatestSavedCareer(
  storage: StorageAdapter | null = getDefaultStorage()
): { slotId: string; meta: SaveSlotMeta; career: CareerState } | null {
  if (!storage) return null;
  const slots = migrateLegacySaveIfNeeded(storage);
  if (slots.length === 0) return null;
  const activeId = getActiveSaveSlotId(storage);
  const orderedIds = activeId
    ? [activeId, ...slots.filter((s) => s.id !== activeId).map((s) => s.id)]
    : slots.map((s) => s.id);

  for (const id of orderedIds) {
    const loaded = loadCareerFromSlot(id, storage);
    const meta = slots.find((s) => s.id === id);
    if (loaded && meta) {
      return { slotId: id, meta, career: loaded };
    }
  }
  return null;
}

export function renameSaveSlot(
  slotId: string,
  newName: string,
  storage: StorageAdapter | null = getDefaultStorage()
): SaveSlotMeta[] {
  if (!storage) return [];
  const trimmed = newName.trim();
  if (!trimmed) return listSaveSlots(storage);

  const slots = migrateLegacySaveIfNeeded(storage);
  const updated = slots.map((s) =>
    s.id === slotId ? { ...s, name: trimmed } : s
  );
  writeIndex(updated, storage);
  return [...updated].sort((a, b) => b.updatedAt - a.updatedAt);
}

export function duplicateSaveSlot(
  slotId: string,
  customName?: string,
  storage: StorageAdapter | null = getDefaultStorage()
): { newSlotId: string; slots: SaveSlotMeta[] } | null {
  if (!storage) return null;
  const sourceCareer = loadCareerFromSlot(slotId, storage);
  if (!sourceCareer) return null;

  const slots = migrateLegacySaveIfNeeded(storage);
  const sourceMeta = slots.find((s) => s.id === slotId);
  const copyName =
    customName?.trim() || `${sourceMeta?.name ?? sourceCareer.brand.name} (Copia)`;

  const res = saveCareerToSlot(sourceCareer, {
    slotId: createSlotId(),
    slotName: copyName,
    storage,
  });
  if (!res) return null;
  return { newSlotId: res.slotId, slots: res.slots };
}

export function deleteSaveSlot(
  slotId: string,
  storage: StorageAdapter | null = getDefaultStorage()
): { slots: SaveSlotMeta[]; nextActiveSlotId: string | null } {
  if (!storage) return { slots: [], nextActiveSlotId: null };
  const slots = migrateLegacySaveIfNeeded(storage);
  const remaining = slots
    .filter((s) => s.id !== slotId)
    .sort((a, b) => b.updatedAt - a.updatedAt);

  storage.removeItem(slotStorageKey(slotId));
  writeIndex(remaining, storage);

  const currentActive = storage.getItem(ACTIVE_SLOT_KEY);
  let nextActiveSlotId = currentActive;

  if (currentActive === slotId || remaining.length === 0) {
    nextActiveSlotId = remaining[0]?.id ?? null;
    if (nextActiveSlotId) {
      storage.setItem(ACTIVE_SLOT_KEY, nextActiveSlotId);
    } else {
      storage.removeItem(ACTIVE_SLOT_KEY);
    }
  }

  return { slots: remaining, nextActiveSlotId };
}

// ============================================================================
// IndexedDB primary storage with transparent localStorage fallback
// ============================================================================

function openSavesDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window) || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(IDB_BACKUP_STORE)) {
          db.createObjectStore(IDB_BACKUP_STORE, { keyPath: 'backupId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPutSlot(id: string, data: string, updatedAt: number): Promise<void> {
  const db = await openSavesDb();
  if (!db) {
    throw new Error('IndexedDB no disponible');
  }
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put({ id, data, updatedAt });
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        const err = tx.error ?? new Error('Error al escribir en IndexedDB');
        db.close();
        reject(err);
      };
      tx.onabort = () => {
        const err = tx.error ?? new Error('Transacción abortada en IndexedDB');
        db.close();
        reject(err);
      };
    } catch (err) {
      db.close();
      reject(err);
    }
  });
}

async function idbGetSlot(id: string): Promise<string | null> {
  const db = await openSavesDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(id);
      req.onsuccess = () => {
        const val = req.result as { id: string; data?: string } | undefined;
        db.close();
        resolve(typeof val?.data === 'string' ? val.data : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function idbDeleteSlot(id: string): Promise<void> {
  const db = await openSavesDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

interface StoredBackupRecord extends SlotBackupMeta {
  data: string;
}

function buildBackupMeta(slotId: string, rawPayload: string): StoredBackupRecord | null {
  try {
    const parsed = JSON.parse(rawPayload);
    const { schemaVersion, rawCareer } = unwrapSaveEnvelope(parsed);
    if (!rawCareer || typeof rawCareer !== 'object') return null;
    const c = rawCareer as Partial<CareerState>;
    const savedAt = Date.now();
    return {
      backupId: `${slotId}__bk_${savedAt}_${Math.floor(Math.random() * 10000)}`,
      slotId,
      schemaVersion,
      week: typeof c.week === 'number' && Number.isFinite(c.week) ? c.week : 1,
      brandName: typeof c.brand?.name === 'string' ? c.brand.name : 'RINGVORA GM',
      budget: typeof c.budget === 'number' && Number.isFinite(c.budget) ? c.budget : 0,
      fans: typeof c.fans === 'number' && Number.isFinite(c.fans) ? c.fans : 0,
      savedAt,
      data: rawPayload,
    };
  } catch {
    return null;
  }
}

function readLocalBackups(slotId: string, storage: StorageAdapter): StoredBackupRecord[] {
  try {
    const raw = storage.getItem(backupStorageKey(slotId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredBackupRecord[]) : [];
  } catch {
    return [];
  }
}

function pushLocalBackup(slotId: string, rawPayload: string, storage: StorageAdapter): void {
  const record = buildBackupMeta(slotId, rawPayload);
  if (!record) return;
  const existing = readLocalBackups(slotId, storage);
  const next = [record, ...existing]
    .sort((a, b) => b.savedAt - a.savedAt)
    .slice(0, MAX_BACKUPS_PER_SLOT);
  try {
    storage.setItem(backupStorageKey(slotId), JSON.stringify(next));
  } catch {
    // If localStorage is tight, keep only latest 1 backup
    try {
      storage.setItem(backupStorageKey(slotId), JSON.stringify(next.slice(0, 1)));
    } catch {
      // Never block primary save over backup rotation
    }
  }
}

async function idbListBackupRecords(slotId: string): Promise<StoredBackupRecord[]> {
  const db = await openSavesDb();
  if (!db || !db.objectStoreNames.contains(IDB_BACKUP_STORE)) {
    db?.close();
    return [];
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_BACKUP_STORE, 'readonly');
      const req = tx.objectStore(IDB_BACKUP_STORE).getAll();
      req.onsuccess = () => {
        const all = Array.isArray(req.result) ? (req.result as StoredBackupRecord[]) : [];
        db.close();
        resolve(
          all
            .filter((r) => r.slotId === slotId)
            .sort((a, b) => b.savedAt - a.savedAt)
        );
      };
      req.onerror = () => {
        db.close();
        resolve([]);
      };
    } catch {
      db.close();
      resolve([]);
    }
  });
}

async function idbRotateBackup(slotId: string, rawPayload: string): Promise<void> {
  const record = buildBackupMeta(slotId, rawPayload);
  if (!record) return;
  const existing = await idbListBackupRecords(slotId);
  const toDelete = [record, ...existing]
    .sort((a, b) => b.savedAt - a.savedAt)
    .slice(MAX_BACKUPS_PER_SLOT);

  const db = await openSavesDb();
  if (!db || !db.objectStoreNames.contains(IDB_BACKUP_STORE)) {
    db?.close();
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_BACKUP_STORE, 'readwrite');
      const store = tx.objectStore(IDB_BACKUP_STORE);
      store.put(record);
      for (const stale of toDelete) {
        store.delete(stale.backupId);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

async function idbDeleteBackupsForSlot(slotId: string): Promise<void> {
  const records = await idbListBackupRecords(slotId);
  if (records.length === 0) return;
  const db = await openSavesDb();
  if (!db || !db.objectStoreNames.contains(IDB_BACKUP_STORE)) {
    db?.close();
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_BACKUP_STORE, 'readwrite');
      const store = tx.objectStore(IDB_BACKUP_STORE);
      for (const rec of records) {
        store.delete(rec.backupId);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function listSlotBackupsAsync(
  slotId: string,
  storage: StorageAdapter | null = getDefaultStorage()
): Promise<SlotBackupMeta[]> {
  const idbList = await idbListBackupRecords(slotId);
  if (idbList.length > 0) {
    return idbList.map(({ data: _data, ...meta }) => meta);
  }
  if (!storage) return [];
  return readLocalBackups(slotId, storage).map(({ data: _data, ...meta }) => meta);
}

export async function restoreSlotBackupAsync(
  slotId: string,
  backupId: string,
  storage: StorageAdapter | null = getDefaultStorage()
): Promise<{ ok: boolean; career?: CareerState; meta?: SaveSlotMeta; slots?: SaveSlotMeta[] }> {
  const idbList = await idbListBackupRecords(slotId);
  let target = idbList.find((r) => r.backupId === backupId) ?? null;
  if (!target && storage) {
    target = readLocalBackups(slotId, storage).find((r) => r.backupId === backupId) ?? null;
  }
  if (!target) return { ok: false };

  try {
    const parsed = JSON.parse(target.data);
    const { schemaVersion, rawCareer } = unwrapSaveEnvelope(parsed);
    const restored = migrateCareerSchema(rawCareer, schemaVersion);
    if (!restored) return { ok: false };

    const saved = await saveCareerToSlotAsync(restored, { slotId, storage });
    if (!saved.ok) return { ok: false };
    return { ok: true, career: restored, meta: saved.meta, slots: saved.slots };
  } catch {
    return { ok: false };
  }
}

/**
 * Migrates any existing localStorage slot payloads into IndexedDB and frees
 * heavy localStorage entries while keeping the lightweight slot index in place.
 */
export async function migrateLocalSlotsToIndexedDbAsync(
  storage: StorageAdapter | null = getDefaultStorage()
): Promise<SaveSlotMeta[]> {
  if (!storage) return [];
  const slots = migrateLegacySaveIfNeeded(storage);
  if (slots.length === 0) return [];

  const db = await openSavesDb();
  if (!db) return slots;
  db.close();

  for (const slot of slots) {
    const raw = storage.getItem(slotStorageKey(slot.id));
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      const payload = isValidCareerPayload(parsed)
        ? JSON.stringify(compactCareerForStorage(hydrateCareerState(parsed)))
        : raw;
      await idbPutSlot(slot.id, payload, slot.updatedAt);
      // Only remove localStorage payload once confirmed stored in IndexedDB
      storage.removeItem(slotStorageKey(slot.id));
    } catch {
      // Keep localStorage fallback copy if IndexedDB write fails
    }
  }

  return slots;
}

export async function saveCareerToSlotAsync(
  career: CareerState,
  options: {
    slotId?: string | null;
    slotName?: string;
    storage?: StorageAdapter | null;
  } = {}
): Promise<SaveSlotDetailedResult> {
  const storage = options.storage !== undefined ? options.storage : getDefaultStorage();
  if (!storage) {
    return {
      ok: false,
      quotaExceeded: false,
      errorMessage: 'Almacenamiento del navegador no disponible.',
    };
  }

  const existingSlots = migrateLegacySaveIfNeeded(storage);
  const targetId = options.slotId || createSlotId();
  const prevMeta = existingSlots.find((s) => s.id === targetId);
  const effectiveName = options.slotName?.trim() || prevMeta?.name || career.brand.name;
  const now = Date.now();
  const meta = buildMetaFromCareer(targetId, effectiveName, career, now);
  const nextSlots = [meta, ...existingSlots.filter((s) => s.id !== targetId)];

  let serialized: string;
  try {
    serialized = serializeEnvelope(career, now);
  } catch {
    return {
      ok: false,
      quotaExceeded: false,
      errorMessage: 'Error al serializar el estado de la partida.',
    };
  }

  // Primary: IndexedDB
  try {
    const db = await openSavesDb();
    if (db) {
      db.close();
      const previousPayload = await idbGetSlot(targetId);
      if (previousPayload) {
        await idbRotateBackup(targetId, previousPayload);
      }
      await idbPutSlot(targetId, serialized, now);
      // Remove any old localStorage duplicate for this slot to reclaim quota
      try {
        storage.removeItem(slotStorageKey(targetId));
        storage.removeItem(LEGACY_SAVE_KEY);
      } catch {
        // Ignore cleanup failures
      }
      storage.setItem(ACTIVE_SLOT_KEY, targetId);
      writeIndex(nextSlots, storage);
      return {
        ok: true,
        backend: 'indexeddb',
        slotId: targetId,
        meta,
        slots: [...nextSlots].sort((a, b) => b.updatedAt - a.updatedAt),
      };
    }
  } catch (err) {
    if (isQuotaExceededError(err)) {
      return {
        ok: false,
        backend: 'indexeddb',
        quotaExceeded: true,
        errorMessage:
          'No se pudo guardar: espacio del navegador lleno. Elimina partidas antiguas para liberar espacio.',
      };
    }
    // Otherwise fall through to localStorage fallback
  }

  // Fallback: localStorage
  return saveCareerToSlotDetailed(career, {
    slotId: targetId,
    slotName: effectiveName,
    storage,
  });
}

export async function loadCareerFromSlotAsync(
  slotId: string,
  storage: StorageAdapter | null = getDefaultStorage()
): Promise<CareerState | null> {
  if (!storage) return null;
  try {
    const idbRaw = await idbGetSlot(slotId);
    if (idbRaw) {
      const parsed = JSON.parse(idbRaw);
      const { schemaVersion, rawCareer } = unwrapSaveEnvelope(parsed);
      const hydrated = migrateCareerSchema(rawCareer, schemaVersion);
      if (hydrated) {
        storage.setItem(ACTIVE_SLOT_KEY, slotId);
        return hydrated;
      }
    }
  } catch {
    // Fall back to localStorage below
  }

  return loadCareerFromSlot(slotId, storage);
}

export async function loadLatestSavedCareerAsync(
  storage: StorageAdapter | null = getDefaultStorage()
): Promise<{ slotId: string; meta: SaveSlotMeta; career: CareerState } | null> {
  if (!storage) return null;
  const slots = migrateLegacySaveIfNeeded(storage);
  if (slots.length === 0) return null;

  const activeId = getActiveSaveSlotId(storage);
  const orderedIds = activeId
    ? [activeId, ...slots.filter((s) => s.id !== activeId).map((s) => s.id)]
    : slots.map((s) => s.id);

  for (const id of orderedIds) {
    const loaded = await loadCareerFromSlotAsync(id, storage);
    const meta = slots.find((s) => s.id === id);
    if (loaded && meta) {
      return { slotId: id, meta, career: loaded };
    }
  }
  return null;
}

export async function duplicateSaveSlotAsync(
  slotId: string,
  customName?: string,
  storage: StorageAdapter | null = getDefaultStorage()
): Promise<SaveSlotDetailedResult> {
  if (!storage) {
    return { ok: false, errorMessage: 'Almacenamiento no disponible.' };
  }
  const sourceCareer = await loadCareerFromSlotAsync(slotId, storage);
  if (!sourceCareer) {
    return { ok: false, errorMessage: 'No se encontró la partida de origen.' };
  }

  const slots = migrateLegacySaveIfNeeded(storage);
  const sourceMeta = slots.find((s) => s.id === slotId);
  const copyName =
    customName?.trim() || `${sourceMeta?.name ?? sourceCareer.brand.name} (Copia)`;

  return saveCareerToSlotAsync(sourceCareer, {
    slotId: createSlotId(),
    slotName: copyName,
    storage,
  });
}

export async function deleteSaveSlotAsync(
  slotId: string,
  storage: StorageAdapter | null = getDefaultStorage()
): Promise<{ slots: SaveSlotMeta[]; nextActiveSlotId: string | null }> {
  await idbDeleteBackupsForSlot(slotId);
  await idbDeleteSlot(slotId);
  if (storage) {
    try {
      storage.removeItem(backupStorageKey(slotId));
    } catch {
      // Ignore cleanup errors
    }
  }
  return deleteSaveSlot(slotId, storage);
}

export function parseImportedCareerJson(rawJson: string): {
  ok: boolean;
  career?: CareerState;
  schemaVersion?: number;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    const { schemaVersion, rawCareer } = unwrapSaveEnvelope(parsed);

    if (!rawCareer || typeof rawCareer !== 'object') {
      return {
        ok: false,
        error: 'El archivo JSON no contiene datos de partida válidos.',
      };
    }

    const c = rawCareer as Partial<CareerState>;
    if (!c.brand || typeof c.brand.name !== 'string' || !c.brand.name.trim()) {
      return {
        ok: false,
        error: 'Archivo inválido: falta el nombre de la promoción.',
      };
    }
    if (typeof c.brand.country !== 'string' || !VALID_COUNTRIES.has(c.brand.country)) {
      return {
        ok: false,
        error: 'Archivo inválido: país de promoción no reconocido.',
      };
    }
    if (c.week !== undefined && (typeof c.week !== 'number' || !Number.isFinite(c.week) || c.week < 1)) {
      return {
        ok: false,
        error: 'Archivo inválido: el número de semana está dañado.',
      };
    }
    if (c.budget !== undefined && (typeof c.budget !== 'number' || !Number.isFinite(c.budget))) {
      return {
        ok: false,
        error: 'Archivo inválido: el presupuesto no es numérico.',
      };
    }
    if (!Array.isArray(c.roster) || !Array.isArray(c.leagues)) {
      return {
        ok: false,
        error: 'Archivo inválido: faltan las listas de plantilla o ligas.',
      };
    }

    const hydrated = migrateCareerSchema(rawCareer, schemaVersion);
    if (!hydrated) {
      return {
        ok: false,
        error: 'El archivo JSON no corresponde a una partida válida de RINGVORA GM.',
      };
    }

    return { ok: true, career: hydrated, schemaVersion };
  } catch {
    return {
      ok: false,
      error: 'No se pudo leer el archivo JSON. Comprueba que no esté dañado.',
    };
  }
}

export async function clearAllLocalDataAsync(
  storage: StorageAdapter | null = getDefaultStorage()
): Promise<void> {
  const slots = storage ? readRawIndex(storage) : [];
  for (const slot of slots) {
    try {
      await idbDeleteSlot(slot.id);
    } catch {
      // Ignore individual IDB cleanup errors
    }
    if (storage) {
      try {
        storage.removeItem(slotStorageKey(slot.id));
        storage.removeItem(backupStorageKey(slot.id));
      } catch {
        // Ignore
      }
    }
  }

  if (typeof window !== 'undefined' && window.indexedDB) {
    try {
      await new Promise<void>((resolve) => {
        const req = window.indexedDB.deleteDatabase(IDB_NAME);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
      });
    } catch {
      // Ignore IDB delete errors
    }
  }

  if (storage) {
    try {
      storage.removeItem(SAVES_INDEX_KEY);
      storage.removeItem(ACTIVE_SLOT_KEY);
      storage.removeItem(LEGACY_SAVE_KEY);
      storage.removeItem('ringside_gm_ui_prefs_v1');
    } catch {
      // Ignore storage cleanup errors
    }
  }
}

