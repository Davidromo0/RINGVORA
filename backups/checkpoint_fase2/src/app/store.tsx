import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { ToastItem, ToastTone } from '../components/ui';
import { hydrateCareerState, rollDynamicEvent } from '../engine/simulator';
import {
  CareerState,
  MarketRedirectIntent,
  SaveSlotMeta,
  WorkspaceTab,
  Wrestler,
} from '../types/game';
import { soundEngine } from '../utils/audio';
import { setLocale } from '../i18n';
import {
  UiPreferences,
  applyDocumentPreferences,
  loadUiPreferences,
  saveUiPreferences,
} from '../utils/preferences';
import {
  deleteSaveSlotAsync,
  duplicateSaveSlotAsync,
  listSaveSlots,
  loadCareerFromSlotAsync,
  loadLatestSavedCareerAsync,
  migrateLocalSlotsToIndexedDbAsync,
  renameSaveSlot,
  saveCareerToSlotAsync,
  setActiveSaveSlotId,
} from '../utils/saveManager';
import {
  DrawerHistoryEntry,
  computeWorkspaceMetrics,
  getAutostartCareer,
  loadInitialSaveContext,
} from './createInitialCareer';

interface CareerUiState {
  saveSlots: SaveSlotMeta[];
  activeSlotId: string | null;
  savedSnapshot: CareerState | null;
  showSavedGamesModal: boolean;
  saveWarning: string | null;
  career: CareerState | null;
  activeTab: WorkspaceTab;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  toasts: ToastItem[];
  lastReadNewsWeek: number;
  editingBrand: boolean;
  uiPrefs: UiPreferences;
  tutorialOpen: boolean;
  settingsOpen: boolean;
  drawerStack: DrawerHistoryEntry[];
  marketIntent: MarketRedirectIntent | null;
  rosterSubTabIntent: {
    tab: 'plantilla' | 'equipos' | 'facciones' | 'campeonatos';
    nonce: number;
  } | null;
  editingProfileWrestler: Wrestler | null;
}

type Action =
  | { type: 'SET_CAREER'; career: CareerState | null | ((prev: CareerState | null) => CareerState | null) }
  | { type: 'SET_TAB'; tab: WorkspaceTab }
  | { type: 'SET_SIDEBAR_COLLAPSED'; val: boolean | ((p: boolean) => boolean) }
  | { type: 'SET_MOBILE_SIDEBAR'; val: boolean | ((p: boolean) => boolean) }
  | { type: 'SET_SAVE_META'; slots?: SaveSlotMeta[]; activeSlotId?: string | null; snapshot?: CareerState | null; warning?: string | null }
  | { type: 'SET_SAVED_GAMES_MODAL'; open: boolean }
  | { type: 'SET_EDITING_BRAND'; open: boolean }
  | { type: 'SET_TUTORIAL_OPEN'; open: boolean }
  | { type: 'SET_SETTINGS_OPEN'; open: boolean }
  | { type: 'SET_UI_PREFS'; updater: UiPreferences | ((p: UiPreferences) => UiPreferences) }
  | { type: 'SET_LAST_READ_NEWS'; week: number }
  | { type: 'PUSH_TOAST'; toast: ToastItem }
  | { type: 'DISMISS_TOAST'; id: string }
  | { type: 'SET_DRAWER_STACK'; updater: DrawerHistoryEntry[] | ((p: DrawerHistoryEntry[]) => DrawerHistoryEntry[]) }
  | { type: 'SET_MARKET_INTENT'; intent: MarketRedirectIntent | null }
  | { type: 'SET_ROSTER_INTENT'; intent: CareerUiState['rosterSubTabIntent'] }
  | { type: 'SET_EDITING_WRESTLER'; wrestler: Wrestler | null };

function reducer(state: CareerUiState, action: Action): CareerUiState {
  switch (action.type) {
    case 'SET_CAREER': {
      const next =
        typeof action.career === 'function' ? action.career(state.career) : action.career;
      return next === state.career ? state : { ...state, career: next };
    }
    case 'SET_TAB':
      return state.activeTab === action.tab ? state : { ...state, activeTab: action.tab };
    case 'SET_SIDEBAR_COLLAPSED':
      return {
        ...state,
        sidebarCollapsed:
          typeof action.val === 'function' ? action.val(state.sidebarCollapsed) : action.val,
      };
    case 'SET_MOBILE_SIDEBAR':
      return {
        ...state,
        mobileSidebarOpen:
          typeof action.val === 'function' ? action.val(state.mobileSidebarOpen) : action.val,
      };
    case 'SET_SAVE_META':
      return {
        ...state,
        saveSlots: action.slots ?? state.saveSlots,
        activeSlotId: 'activeSlotId' in action ? action.activeSlotId ?? null : state.activeSlotId,
        savedSnapshot: 'snapshot' in action ? action.snapshot ?? null : state.savedSnapshot,
        saveWarning: 'warning' in action ? action.warning ?? null : state.saveWarning,
      };
    case 'SET_SAVED_GAMES_MODAL':
      return { ...state, showSavedGamesModal: action.open };
    case 'SET_EDITING_BRAND':
      return { ...state, editingBrand: action.open };
    case 'SET_TUTORIAL_OPEN':
      return { ...state, tutorialOpen: action.open };
    case 'SET_SETTINGS_OPEN':
      return { ...state, settingsOpen: action.open };
    case 'SET_UI_PREFS':
      return {
        ...state,
        uiPrefs: typeof action.updater === 'function' ? action.updater(state.uiPrefs) : action.updater,
      };
    case 'SET_LAST_READ_NEWS':
      return action.week > state.lastReadNewsWeek
        ? { ...state, lastReadNewsWeek: action.week }
        : state;
    case 'PUSH_TOAST':
      return { ...state, toasts: [...state.toasts.slice(-2), action.toast] };
    case 'DISMISS_TOAST':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };
    case 'SET_DRAWER_STACK':
      return {
        ...state,
        drawerStack:
          typeof action.updater === 'function' ? action.updater(state.drawerStack) : action.updater,
      };
    case 'SET_MARKET_INTENT':
      return { ...state, marketIntent: action.intent };
    case 'SET_ROSTER_INTENT':
      return { ...state, rosterSubTabIntent: action.intent };
    case 'SET_EDITING_WRESTLER':
      return { ...state, editingProfileWrestler: action.wrestler };
  }
}

function initStoreState(): CareerUiState {
  const initialContext = loadInitialSaveContext();
  return {
    saveSlots: initialContext.slots,
    activeSlotId: initialContext.activeSlotId,
    savedSnapshot: initialContext.latestSnapshot,
    showSavedGamesModal: false,
    saveWarning: null,
    career: getAutostartCareer(initialContext.latestSnapshot),
    activeTab: 'hub',
    sidebarCollapsed: false,
    mobileSidebarOpen: false,
    toasts: [],
    lastReadNewsWeek: 0,
    editingBrand: false,
    uiPrefs: loadUiPreferences(),
    tutorialOpen: false,
    settingsOpen: false,
    drawerStack: [],
    marketIntent: null,
    rosterSubTabIntent: null,
    editingProfileWrestler: null,
  };
}

export interface CareerAppContextValue {
  state: CareerUiState;
  dispatch: React.Dispatch<Action>;
  metrics: ReturnType<typeof computeWorkspaceMetrics> | null;
  setCareer: (updater: CareerState | null | ((prev: CareerState | null) => CareerState | null)) => void;
  showNotice: (msg: string, explicitTone?: ToastTone) => void;
  dismissToast: (id: string) => void;
  persistCareerNow: (
    careerToSave: CareerState,
    opts?: { slotId?: string | null; slotName?: string; silentErrorNotice?: boolean }
  ) => Promise<{ ok: boolean; slotId?: string; slots?: SaveSlotMeta[]; meta?: SaveSlotMeta; errorMessage?: string }>;
  refreshSaveSlots: () => void;
  loadSaveSlot: (slotId: string) => void;
  saveAsNewSlot: (slotName: string) => void;
  overwriteSlot: (slotId: string) => void;
  renameSlot: (slotId: string, newName: string) => void;
  duplicateSlot: (slotId: string) => void;
  deleteSlot: (slotId: string) => void;
  pushDrawerEntry: (entry: DrawerHistoryEntry) => void;
  advanceFromShowResultsIfNeeded: () => void;
}

const CareerAppContext = createContext<CareerAppContextValue | null>(null);

export const CareerAppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, undefined, initStoreState);

  const careerRef = useRef<CareerState | null>(state.career);
  const activeSlotIdRef = useRef<string | null>(state.activeSlotId);
  const pendingSaveRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    careerRef.current = state.career;
  }, [state.career]);

  useEffect(() => {
    activeSlotIdRef.current = state.activeSlotId;
  }, [state.activeSlotId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await migrateLocalSlotsToIndexedDbAsync();
        const latest = await loadLatestSavedCareerAsync();
        if (cancelled) return;
        dispatch({
          type: 'SET_SAVE_META',
          slots: listSaveSlots(),
          ...(latest ? { activeSlotId: latest.slotId, snapshot: latest.career } : {}),
        });
      } catch {
        // Keep initial sync snapshot
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const nextDomState =
      !state.career || state.career.screen === 'TITLE_MENU'
        ? 'title'
        : state.career.screen === 'GAME_OVER'
        ? 'gameover'
        : state.career.screen === 'SHOW_RESULTS'
        ? 'results'
        : 'playing';
    document.body.dataset.state = nextDomState;
  }, [state.career]);

  useEffect(() => {
    applyDocumentPreferences(state.uiPrefs);
    saveUiPreferences(state.uiPrefs);
    setLocale(state.uiPrefs.locale);
    soundEngine.setBusVolumes(state.uiPrefs.audioVolumes);
  }, [state.uiPrefs]);

  useEffect(() => {
    if (state.activeTab === 'noticias' && state.career) {
      dispatch({ type: 'SET_LAST_READ_NEWS', week: state.career.week });
    }
  }, [state.activeTab, state.career]);

  const dismissToast = useCallback((id: string) => {
    dispatch({ type: 'DISMISS_TOAST', id });
  }, []);

  const showNotice = useCallback((msg: string, explicitTone?: ToastTone) => {
    const inferredTone: ToastTone =
      explicitTone ??
      (/no se pudo|no hay|insuficiente|error|falta|baja|lesion|cerrado|bancarrota/i.test(msg)
        ? 'warning'
        : /confirmad|actualizad|cargada|guardada|bienvenido|completado|creada|firmado|listo|¡/i.test(msg)
        ? 'success'
        : 'info');
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    dispatch({ type: 'PUSH_TOAST', toast: { id, message: msg, tone: inferredTone } });
    setTimeout(() => dispatch({ type: 'DISMISS_TOAST', id }), 3800);
  }, []);

  const persistCareerNow = useCallback(
    async (
      careerToSave: CareerState,
      opts?: { slotId?: string | null; slotName?: string; silentErrorNotice?: boolean }
    ) => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      pendingSaveRef.current = false;
      const resolvedSlotId =
        opts && 'slotId' in opts ? opts.slotId : (activeSlotIdRef.current ?? undefined);
      const res = await saveCareerToSlotAsync(careerToSave, {
        slotId: resolvedSlotId,
        slotName: opts?.slotName,
      });
      if (res.ok && res.slotId && res.slots) {
        if (activeSlotIdRef.current === res.slotId) {
          setActiveSaveSlotId(res.slotId);
        }
        dispatch({
          type: 'SET_SAVE_META',
          slots: res.slots,
          activeSlotId: res.slotId,
          snapshot: careerToSave,
          warning: null,
        });
      } else {
        const msg =
          res.errorMessage ??
          'No se pudo guardar la partida por falta de espacio en el navegador.';
        dispatch({ type: 'SET_SAVE_META', warning: msg });
        if (!opts?.silentErrorNotice) showNotice(msg);
      }
      return res;
    },
    [showNotice]
  );

  useEffect(() => {
    if (!state.career) return;
    soundEngine.setEnabled(state.career.soundEnabled);
    pendingSaveRef.current = true;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      if (careerRef.current) void persistCareerNow(careerRef.current);
    }, 1500);
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [state.career, persistCareerNow]);

  useEffect(() => {
    const flushPending = () => {
      if (pendingSaveRef.current && careerRef.current) {
        if (saveTimerRef.current) {
          clearTimeout(saveTimerRef.current);
          saveTimerRef.current = null;
        }
        pendingSaveRef.current = false;
        void saveCareerToSlotAsync(careerRef.current, {
          slotId: activeSlotIdRef.current ?? undefined,
        });
      }
    };
    const onVis = () => {
      if (document.visibilityState === 'hidden') flushPending();
    };
    window.addEventListener('beforeunload', flushPending);
    window.addEventListener('pagehide', flushPending);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('beforeunload', flushPending);
      window.removeEventListener('pagehide', flushPending);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const refreshSaveSlots = useCallback(() => {
    dispatch({ type: 'SET_SAVE_META', slots: listSaveSlots() });
    void loadLatestSavedCareerAsync().then((latest) => {
      dispatch({
        type: 'SET_SAVE_META',
        snapshot: latest ? hydrateCareerState(latest.career) : null,
      });
    });
  }, []);

  const setCareer = useCallback(
    (updater: CareerState | null | ((prev: CareerState | null) => CareerState | null)) => {
      dispatch({ type: 'SET_CAREER', career: updater });
    },
    []
  );

  const loadSaveSlot = useCallback(
    (slotId: string) => {
      void loadCareerFromSlotAsync(slotId).then((loaded) => {
        if (!loaded) {
          showNotice('No se pudo cargar esa partida guardada.');
          return;
        }
        const hydrated = hydrateCareerState(loaded);
        setActiveSaveSlotId(slotId);
        pendingSaveRef.current = false;
        dispatch({ type: 'SET_SAVE_META', activeSlotId: slotId, snapshot: hydrated, warning: null });
        dispatch({
          type: 'SET_CAREER',
          career: {
            ...hydrated,
            screen: hydrated.gameOverReason
              ? 'GAME_OVER'
              : hydrated.screen === 'TITLE_MENU'
              ? 'PLAYING'
              : hydrated.screen,
          },
        });
        dispatch({ type: 'SET_SAVED_GAMES_MODAL', open: false });
        dispatch({ type: 'SET_TAB', tab: 'hub' });
        showNotice(`Partida cargada: ${hydrated.brand.name} (Semana ${hydrated.week}).`);
      });
    },
    [showNotice]
  );

  const saveAsNewSlot = useCallback(
    (slotName: string) => {
      if (!careerRef.current) return;
      void persistCareerNow(careerRef.current, { slotId: null, slotName }).then((res) => {
        if (res.ok && res.meta) showNotice(`Partida guardada en nuevo espacio: "${res.meta.name}".`);
      });
    },
    [persistCareerNow]
  );

  const overwriteSlot = useCallback(
    (slotId: string) => {
      if (!careerRef.current) return;
      const existing = state.saveSlots.find((s) => s.id === slotId);
      void persistCareerNow(careerRef.current, { slotId, slotName: existing?.name }).then((res) => {
        if (res.ok && res.meta) showNotice(`Espacio "${res.meta.name}" actualizado con tu progreso actual.`);
      });
    },
    [persistCareerNow, state.saveSlots]
  );

  const renameSlot = useCallback(
    (slotId: string, newName: string) => {
      renameSaveSlot(slotId, newName);
      refreshSaveSlots();
      showNotice('Partida renombrada.');
    },
    [refreshSaveSlots, showNotice]
  );

  const duplicateSlot = useCallback(
    (slotId: string) => {
      void duplicateSaveSlotAsync(slotId).then((dup) => {
        if (dup.ok && dup.slots && dup.slotId) {
          const created = dup.slots.find((s) => s.id === dup.slotId);
          dispatch({ type: 'SET_SAVE_META', warning: null });
          refreshSaveSlots();
          showNotice(`Copia creada: "${created?.name ?? 'Partida duplicada'}".`);
        } else {
          const msg = dup.errorMessage ?? 'No se pudo duplicar la partida por falta de espacio.';
          dispatch({ type: 'SET_SAVE_META', warning: msg });
          showNotice(msg);
        }
      });
    },
    [refreshSaveSlots, showNotice]
  );

  const deleteSlot = useCallback(
    (slotId: string) => {
      void deleteSaveSlotAsync(slotId).then((res) => {
        if (activeSlotIdRef.current === slotId) {
          dispatch({ type: 'SET_SAVE_META', activeSlotId: res.nextActiveSlotId, warning: null });
        } else {
          dispatch({ type: 'SET_SAVE_META', warning: null });
        }
        refreshSaveSlots();
        showNotice('Partida eliminada.');
      });
    },
    [refreshSaveSlots, showNotice]
  );

  const pushDrawerEntry = useCallback((entry: DrawerHistoryEntry) => {
    dispatch({
      type: 'SET_DRAWER_STACK',
      updater: (prev) => {
        const top = prev[prev.length - 1];
        if (top && top.kind === entry.kind) {
          if (entry.kind === 'wrestler' && top.kind === 'wrestler' && top.wrestler.id === entry.wrestler.id) {
            return prev;
          }
          if (entry.kind === 'league' && top.kind === 'league' && top.leagueId === entry.leagueId) {
            return prev;
          }
          if (
            entry.kind === 'championship' &&
            top.kind === 'championship' &&
            top.championshipId === entry.championshipId
          ) {
            return prev;
          }
        }
        return [...prev, entry];
      },
    });
  }, []);

  const advanceFromShowResultsIfNeeded = useCallback(() => {
    dispatch({
      type: 'SET_CAREER',
      career: (prev) => {
        if (!prev || prev.screen !== 'SHOW_RESULTS') return prev;
        const nextWeekState: CareerState = { ...prev, screen: 'PLAYING', week: prev.week + 1 };
        const evt = rollDynamicEvent(nextWeekState);
        return {
          ...nextWeekState,
          eventCooldowns: evt
            ? {
                ...(nextWeekState.eventCooldowns ?? {}),
                [evt.category]: nextWeekState.week,
                ...(evt.templateId ? { [`tpl_${evt.templateId}`]: nextWeekState.week } : {}),
              }
            : nextWeekState.eventCooldowns,
          pendingEvent: evt,
        };
      },
    });
  }, []);

  const metrics = useMemo(
    () => (state.career ? computeWorkspaceMetrics(state.career) : null),
    [state.career]
  );

  const value = useMemo<CareerAppContextValue>(
    () => ({
      state,
      dispatch,
      metrics,
      setCareer,
      showNotice,
      dismissToast,
      persistCareerNow,
      refreshSaveSlots,
      loadSaveSlot,
      saveAsNewSlot,
      overwriteSlot,
      renameSlot,
      duplicateSlot,
      deleteSlot,
      pushDrawerEntry,
      advanceFromShowResultsIfNeeded,
    }),
    [
      state,
      metrics,
      setCareer,
      showNotice,
      dismissToast,
      persistCareerNow,
      refreshSaveSlots,
      loadSaveSlot,
      saveAsNewSlot,
      overwriteSlot,
      renameSlot,
      duplicateSlot,
      deleteSlot,
      pushDrawerEntry,
      advanceFromShowResultsIfNeeded,
    ]
  );

  return <CareerAppContext.Provider value={value}>{children}</CareerAppContext.Provider>;
};

export function useCareerApp(): CareerAppContextValue {
  const ctx = useContext(CareerAppContext);
  if (!ctx) throw new Error('useCareerApp must be used inside CareerAppProvider');
  return ctx;
}
