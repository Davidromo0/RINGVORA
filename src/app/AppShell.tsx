import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Briefcase,
  BriefcaseMedical,
  Building2,
  Compass,
  FolderOpen,
  Globe,
  LayoutDashboard,
  LogOut,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Search,
  Settings,
  ShoppingBag,
  Sliders,
  Sparkles,
  Tv,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  WifiOff,
} from '../components/ui/icons';
import { ARENA_TIERS, COUNTRIES, TV_DEALS } from '../data/brands';
import { createPresetPlayerGm } from '../data/gms';
import { hydrateCareerState, rollDynamicEvent } from '../engine/simulator';
import { generatePpvPressConference } from '../engine/storyArcs';
import { BrandConfig, CareerState, WorkspaceTab, Wrestler } from '../types/game';
import { soundEngine } from '../utils/audio';
import { resolveMusicMood } from '../audio/routing';
import { assetUrl } from '../utils/assets';
import { deleteSaveSlotAsync, setActiveSaveSlotId } from '../utils/saveManager';
import { recordLocalFunnelEvent } from '../utils/telemetry';
import { useOnlineStatus } from '../utils/usePWAInstall';
import { useLayoutClass } from '../utils/useLayoutClass';
import { initNativeShell, type BackButtonSnapshot } from '../utils/nativeShell';
import {
  closeTopOverlay as closeTopOverlayFromStack,
  getOverlayCount,
} from '../utils/overlayStack';
import { CompanyLogo } from '../components/CompanyLogo';
import { GmPortrait } from '../components/GmPortrait';
import type { GmOfficeTab } from '../components/GmOfficeModal';
import {
  EffectsCanvas,
  MagneticButton,
  OriginAwareMenu,
  RopeTransition,
  ToastViewport,
  ViewSkeleton,
} from '../components/ui';
import { useVisualQuality } from '../visual/quality';
import { useI18n } from '../i18n';
import { createInitialCareer } from './createInitialCareer';
import { useCareerApp } from './store';
import { useCareerActions } from './useCareerActions';
import { ProfileModalsHost, SavedGamesModalHost, WorkspaceOverlaysHost } from './AppModals';
import { SecondaryDrawersHost } from './SecondaryDrawersHost';

const TitleScreen = lazy(() =>
  import('../components/TitleScreen').then((m) => ({ default: m.TitleScreen }))
);
const HubView = lazy(() => import('../components/HubView').then((m) => ({ default: m.HubView })));
const CarteleraView = lazy(() =>
  import('../components/CarteleraView').then((m) => ({ default: m.CarteleraView }))
);
const RosterView = lazy(() =>
  import('../components/RosterView').then((m) => ({ default: m.RosterView }))
);
const MercadoView = lazy(() =>
  import('../components/MercadoView').then((m) => ({ default: m.MercadoView }))
);
const RivalesView = lazy(() =>
  import('../components/RivalesView').then((m) => ({ default: m.RivalesView }))
);
const NoticiasView = lazy(() =>
  import('../components/NoticiasView').then((m) => ({ default: m.NoticiasView }))
);
const FinanzasView = lazy(() =>
  import('../components/FinanzasView').then((m) => ({ default: m.FinanzasView }))
);
const ShowResultsModal = lazy(() =>
  import('../components/ShowResultsModal').then((m) => ({ default: m.ShowResultsModal }))
);
const SettingsDrawer = lazy(() =>
  import('../components/SettingsDrawer').then((m) => ({ default: m.SettingsDrawer }))
);

const LazyViewFallback = <ViewSkeleton />;

const LazyScreenFallback = (
  <div className="min-h-screen bg-[#0B0E14] text-slate-200 flex items-center justify-center p-6 text-sm">
    Cargando RINGVORA GM...
  </div>
);

const formatCompactFans = (count: number) => {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 10_000) return `${Math.round(count / 1_000)}k`;
  return count.toLocaleString('es-ES');
};

const formatCompactMoney = (amount: number) => {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 100_000) return `${sign}$${Math.round(abs / 1_000)}k`;
  return `${sign}$${abs.toLocaleString('es-ES')}`;
};

const navIconFor = (id: WorkspaceTab) => {
  if (id === 'hub') return LayoutDashboard;
  if (id === 'cartelera') return Tv;
  if (id === 'roster') return Users;
  if (id === 'mercado') return ShoppingBag;
  if (id === 'rivales' || id === 'noticias') return Globe;
  return Wallet;
};

export const AppShell: React.FC = () => {
  const {
    state,
    dispatch,
    metrics,
    setCareer,
    showNotice,
    dismissToast,
    persistCareerNow,
    refreshSaveSlots,
    loadSaveSlot,
    duplicateSlot,
    deleteSlot,
    pushDrawerEntry,
  } = useCareerApp();
  const actions = useCareerActions();
  const { t } = useI18n();
  const layoutClass = useLayoutClass();
  const isPhoneLandscape = layoutClass === 'phone-landscape';
  const isPhonePortrait = layoutClass === 'phone-portrait';
  const isTabletPortrait = layoutClass === 'tablet-portrait';
  const isDesktop = layoutClass === 'desktop';
  const [simWeeksOpen, setSimWeeksOpen] = useState(false);
  const [inspectingSimShow, setInspectingSimShow] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [depthOpen, setDepthOpen] = useState(false);
  const [economyOpen, setEconomyOpen] = useState(false);
  const [universeOpen, setUniverseOpen] = useState(false);
  const [careerEventsOpen, setCareerEventsOpen] = useState(false);
  const [tournamentsOpen, setTournamentsOpen] = useState(false);
  const [specialEventsOpen, setSpecialEventsOpen] = useState(false);
  const isOnline = useOnlineStatus();
  const quality = useVisualQuality(
    state.uiPrefs.visualQuality,
    state.uiPrefs.reduceMotion,
    state.uiPrefs.reduceFlashes
  );
  const career = state.career;
  const prevTabRef = useRef(state.activeTab);

  useEffect(() => {
    if (prevTabRef.current !== state.activeTab) {
      prevTabRef.current = state.activeTab;
      soundEngine.playTabSwitch();
    }
  }, [state.activeTab]);

  useEffect(() => {
    const unsub = soundEngine.bindVisualEvents();
    const onFirstGesture = () => {
      soundEngine.unlock();
    };
    window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { once: true, passive: true });
    return () => {
      unsub();
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, []);

  useEffect(() => {
    const mood = resolveMusicMood({
      screen: career?.screen ?? 'TITLE_MENU',
      isPpv: Boolean(career?.lastShowOutcome?.isPPV),
      muted: career ? !career.soundEnabled : false,
    });
    soundEngine.setMusicMood(mood);
  }, [career?.screen, career?.lastShowOutcome?.isPPV, career?.soundEnabled]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [career?.screen, career?.week, inspectingSimShow, state.activeTab]);

  const keyboardBridgeRef = useRef({
    canHandleShortcuts: false,
    isShowResults: false,
    onPrimaryAction: () => {},
    onSwitchTab: (_index: number) => {},
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        const bridge = keyboardBridgeRef.current;
        if (!bridge.canHandleShortcuts) return;
        e.preventDefault();
        soundEngine.playClick();
        setPaletteOpen((prev) => !prev);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName ?? '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      const bridge = keyboardBridgeRef.current;
      if (!bridge.canHandleShortcuts) return;
      if (e.key >= '1' && e.key <= '6') {
        if (bridge.isShowResults) return;
        e.preventDefault();
        soundEngine.playClick();
        bridge.onSwitchTab(Number(e.key) - 1);
        return;
      }
      if (e.code === 'Space' && tag !== 'BUTTON' && tag !== 'A') {
        e.preventDefault();
        bridge.onPrimaryAction();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const nativeBackRef = useRef<{
    getSnapshot: () => BackButtonSnapshot;
    onCloseTopOverlay: () => void;
    onNavigateHub: () => void;
  }>({
    getSnapshot: () => ({ hasOpenOverlay: false, isOnTitleOrShowResults: true, activeTab: 'hub' }),
    onCloseTopOverlay: () => {},
    onNavigateHub: () => {},
  });

  useEffect(() => {
    const closeTopOverlay = () => {
      // 1) Always close the exact topmost mounted overlay in LIFO order
      //    (includes EventStingerOverlay, EditWrestlerModal, EditBrandModal, TutorialOverlay,
      //     GmOfficeModal, SavedGamesModal, and all local view drawers like NegotiationDrawer
      //     and WrestlerPickerModal).
      if (closeTopOverlayFromStack()) return;
      if (state.mobileSidebarOpen) { dispatch({ type: 'SET_MOBILE_SIDEBAR', val: false }); return; }
      if (paletteOpen) { setPaletteOpen(false); return; }
      if (specialEventsOpen) { setSpecialEventsOpen(false); return; }
      if (tournamentsOpen) { setTournamentsOpen(false); return; }
      if (careerEventsOpen) { setCareerEventsOpen(false); return; }
      if (universeOpen) { setUniverseOpen(false); return; }
      if (economyOpen) { setEconomyOpen(false); return; }
      if (depthOpen) { setDepthOpen(false); return; }
      if (simWeeksOpen) { setSimWeeksOpen(false); return; }
      if (inspectingSimShow) { setInspectingSimShow(false); return; }
      if (state.settingsOpen) { dispatch({ type: 'SET_SETTINGS_OPEN', open: false }); return; }
      if (state.showSavedGamesModal) { dispatch({ type: 'SET_SAVED_GAMES_MODAL', open: false }); return; }
      if (state.editingProfileWrestler) { dispatch({ type: 'SET_EDITING_WRESTLER', wrestler: null }); return; }
      if (state.editingBrand) { dispatch({ type: 'SET_EDITING_BRAND', open: false }); return; }
      if (state.tutorialOpen) { dispatch({ type: 'SET_TUTORIAL_OPEN', open: false }); return; }
      if (state.drawerStack.length > 0) {
        dispatch({ type: 'SET_DRAWER_STACK', updater: (prev) => prev.slice(0, -1) });
      }
    };

    const hasOpenOverlay = Boolean(
      getOverlayCount() > 0 ||
        paletteOpen ||
        specialEventsOpen ||
        tournamentsOpen ||
        careerEventsOpen ||
        universeOpen ||
        economyOpen ||
        depthOpen ||
        simWeeksOpen ||
        inspectingSimShow ||
        state.settingsOpen ||
        state.showSavedGamesModal ||
        state.editingProfileWrestler ||
        state.editingBrand ||
        state.tutorialOpen ||
        state.mobileSidebarOpen ||
        state.drawerStack.length > 0
    );

    nativeBackRef.current = {
      getSnapshot: () => ({
        hasOpenOverlay,
        isOnTitleOrShowResults:
          !career ||
          career.screen === 'TITLE_MENU' ||
          career.screen === 'SHOW_RESULTS' ||
          career.screen === 'GAME_OVER',
        activeTab: state.activeTab,
      }),
      onCloseTopOverlay: closeTopOverlay,
      onNavigateHub: () => {
        soundEngine.playClick();
        dispatch({ type: 'SET_TAB', tab: 'hub' });
      },
    };
  });

  useEffect(() => {
    return initNativeShell({
      getSnapshot: () => nativeBackRef.current.getSnapshot(),
      onCloseTopOverlay: () => nativeBackRef.current.onCloseTopOverlay(),
      onNavigateHub: () => nativeBackRef.current.onNavigateHub(),
    });
  }, []);

  useEffect(() => {
    const onBeforeUnload = () => {
      if (!career || career.screen === 'TITLE_MENU') return;
      recordLocalFunnelEvent('abandono', {
        optedIn: state.uiPrefs.localAnalyticsOptIn,
        week: career.week,
        meta: career.brand.shortCode,
      });
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [career, state.uiPrefs.localAnalyticsOptIn]);

  const handleStartNew = (brand: BrandConfig) => {
    const fresh = createInitialCareer(brand);
    recordLocalFunnelEvent('nueva_partida', {
      optedIn: state.uiPrefs.localAnalyticsOptIn,
      week: fresh.week,
      meta: brand.shortCode,
    });
    setCareer(fresh);
    dispatch({ type: 'SET_TAB', tab: 'hub' });
    void persistCareerNow(fresh, { slotId: null, slotName: `${brand.name} · Carrera` });
    if (!state.uiPrefs.tutorialCompleted) dispatch({ type: 'SET_TUTORIAL_OPEN', open: true });
    showNotice(
      `Bienvenido a ${brand.name} (${COUNTRIES[brand.country].name}). Revisa tu Centro de Operaciones.`
    );
  };

  const handleContinueSaved = () => {
    if (!state.savedSnapshot) return;
    setCareer({
      ...hydrateCareerState(state.savedSnapshot),
      screen: state.savedSnapshot.gameOverReason
        ? 'GAME_OVER'
        : state.savedSnapshot.screen === 'TITLE_MENU'
        ? 'PLAYING'
        : state.savedSnapshot.screen,
    });
    dispatch({ type: 'SET_TAB', tab: 'hub' });
  };

  if (!career || career.screen === 'TITLE_MENU') {
    return (
      <>
        {state.saveWarning && (
          <div
            role="alert"
            className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-2xl px-4 py-3 rounded-xl bg-red-950/95 border border-red-500/60 text-xs text-red-100 shadow-2xl flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{state.saveWarning}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  refreshSaveSlots();
                  dispatch({ type: 'SET_SAVED_GAMES_MODAL', open: true });
                }}
                className="min-h-[44px] px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white font-semibold text-xs cursor-pointer"
              >
                Gestionar partidas
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_SAVE_META', warning: null })}
                className="min-h-[44px] px-2 text-red-200/80 hover:text-white text-xs cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
        <Suspense fallback={LazyScreenFallback}>
          <TitleScreen
            hasSavedCareer={Boolean(state.savedSnapshot && !state.savedSnapshot.gameOverReason)}
            savedSlotsCount={state.saveSlots.length}
            saveSlots={state.saveSlots}
            savedSnapshot={state.savedSnapshot}
            savedBrandName={state.savedSnapshot?.brand.name}
            savedWeek={state.savedSnapshot?.week}
            onStartNew={handleStartNew}
            onContinue={handleContinueSaved}
            onLoadSlot={loadSaveSlot}
            onDuplicateSlot={duplicateSlot}
            onDeleteSlot={deleteSlot}
            onOpenSavedGames={() => {
              refreshSaveSlots();
              dispatch({ type: 'SET_SAVED_GAMES_MODAL', open: true });
            }}
            onOpenSettings={() => dispatch({ type: 'SET_SETTINGS_OPEN', open: true })}
          />
        </Suspense>
        <Suspense fallback={null}>
          {state.settingsOpen && (
            <SettingsDrawer
              open={state.settingsOpen}
              prefs={state.uiPrefs}
              soundEnabled={true}
              career={null}
              onClose={() => dispatch({ type: 'SET_SETTINGS_OPEN', open: false })}
              onChangePrefs={(updater) => dispatch({ type: 'SET_UI_PREFS', updater })}
              onToggleSoundEnabled={(next) => soundEngine.setEnabled(next)}
              onImportedCareer={(imported, slotId) => {
                setActiveSaveSlotId(slotId);
                dispatch({ type: 'SET_SAVE_META', activeSlotId: slotId, snapshot: imported });
                refreshSaveSlots();
                setCareer({ ...imported, screen: 'PLAYING' });
                dispatch({ type: 'SET_TAB', tab: 'hub' });
              }}
              onClearedAllData={() => {
                dispatch({ type: 'SET_SAVE_META', activeSlotId: null, snapshot: null, slots: [], warning: null });
                setCareer(null);
              }}
              onNotify={(msg, tone) => showNotice(msg, tone)}
            />
          )}
        </Suspense>
        <SavedGamesModalHost />
        <ToastViewport toasts={state.toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const m = metrics!;
  const arena = ARENA_TIERS[career.arenaTierIndex];
  const tvDeal = TV_DEALS[career.tvDealIndex];

  const openWrestlerProfile = (wrestler: Wrestler, isOwned: boolean) =>
    pushDrawerEntry({ kind: 'wrestler', wrestler, isOwned, label: wrestler.name });

  const openLeagueProfile = (leagueId: string) => {
    const label =
      leagueId === 'player'
        ? career.brand.shortCode
        : career.leagues.find((l) => l.id === leagueId)?.shortCode ?? 'Liga';
    pushDrawerEntry({ kind: 'league', leagueId, label });
  };

  const openChampionshipProfile = (championshipId: string) => {
    const belt =
      career.championships.find((c) => c.id === championshipId) ??
      career.leagues.flatMap((l) => l.championships ?? []).find((c) => c.id === championshipId);
    pushDrawerEntry({ kind: 'championship', championshipId, label: belt?.name ?? 'Campeonato' });
  };

  const openGmOffice = (tab: GmOfficeTab = 'perfil') =>
    pushDrawerEntry({ kind: 'gmOffice', tab, label: 'Oficina GM' });

  const openWrestlerByRef = (wrestlerId?: string, wrestlerName?: string) => {
    const norm = wrestlerName?.trim().toLowerCase();
    const match = (w: Wrestler) =>
      (wrestlerId && w.id === wrestlerId) || (norm && w.name.toLowerCase() === norm);
    const owned = career.roster.find(match);
    if (owned) return openWrestlerProfile(owned, true);
    const fa = career.freeAgents.find(match);
    if (fa) return openWrestlerProfile(fa, false);
    const legend = career.retiredLegends.find(match);
    if (legend) return openWrestlerProfile(legend, false);
    const rival = career.leagues
      .flatMap((l) => (l.roster?.length ? l.roster : l.topStars))
      .find(match);
    if (rival) return openWrestlerProfile(rival, false);
    showNotice('No se encontró la ficha actual de ese luchador.');
  };

  const continueFromShowResults = () => {
    dispatch({ type: 'SET_DRAWER_STACK', updater: [] });
    setCareer((prev) => {
      if (!prev) return prev;
      const nextWeekState: CareerState = { ...prev, screen: 'PLAYING', week: prev.week + 1 };
      const withPressState: CareerState = {
        ...nextWeekState,
        activePressConference: generatePpvPressConference(nextWeekState),
      };
      const evt = rollDynamicEvent(withPressState);
      return {
        ...withPressState,
        eventCooldowns: evt
          ? {
              ...(withPressState.eventCooldowns ?? {}),
              [evt.category]: withPressState.week,
              ...(evt.templateId ? { [`tpl_${evt.templateId}`]: withPressState.week } : {}),
            }
          : withPressState.eventCooldowns,
        pendingEvent: evt,
      };
    });
    dispatch({ type: 'SET_TAB', tab: 'hub' });
  };

  if (career.screen === 'SHOW_RESULTS' || career.screen === 'GAME_OVER' || inspectingSimShow) {
    const closeOrContinue = inspectingSimShow
      ? () => setInspectingSimShow(false)
      : continueFromShowResults;
    keyboardBridgeRef.current = {
      canHandleShortcuts:
        state.drawerStack.length === 0 &&
        !state.showSavedGamesModal &&
        !state.editingBrand &&
        !state.editingProfileWrestler &&
        (career.screen === 'SHOW_RESULTS' || inspectingSimShow),
      isShowResults: true,
      onPrimaryAction: closeOrContinue,
      onSwitchTab: () => {},
    };
    return (
      <>
        <Suspense fallback={LazyScreenFallback}>
          <ShowResultsModal
            state={inspectingSimShow ? { ...career, screen: 'SHOW_RESULTS' } : career}
            onOpenWrestlerByRef={openWrestlerByRef}
            onOpenLeague={openLeagueProfile}
            onOpenChampionship={openChampionshipProfile}
            onContinue={closeOrContinue}
            onRestart={() => {
              dispatch({ type: 'SET_DRAWER_STACK', updater: [] });
              if (state.activeSlotId) {
                void deleteSaveSlotAsync(state.activeSlotId).then(() => refreshSaveSlots());
                dispatch({ type: 'SET_SAVE_META', activeSlotId: null });
              } else {
                refreshSaveSlots();
              }
              setCareer(null);
            }}
          />
        </Suspense>
        <ProfileModalsHost
          career={career}
          actions={actions}
          openWrestlerProfile={openWrestlerProfile}
          openWrestlerByRef={openWrestlerByRef}
          openLeagueProfile={openLeagueProfile}
          openChampionshipProfile={openChampionshipProfile}
          openGmOffice={openGmOffice}
        />
        <WorkspaceOverlaysHost career={career} actions={actions} />
        <SavedGamesModalHost />
        <ToastViewport toasts={state.toasts} onDismiss={dismissToast} position="bottom-right" />
      </>
    );
  }

  const expiringContractsCount = career.roster.filter(
    (w) => !w.originLeagueName && w.contractWeeks <= 6
  ).length;
  const injuredRosterCount = career.roster.filter((w) => (w.injuredWeeks ?? 0) > 0).length;
  const rosterBadgeCount = expiringContractsCount + injuredRosterCount;
  const unbookedCount = Math.max(0, career.booking.length - m.bookedSegmentsCount);
  const unreadNewsCount = (career.worldNews ?? []).filter(
    (n) => n.week > state.lastReadNewsWeek
  ).length;
  const pendingIncomingOffersCount = (career.incomingOffers ?? []).filter(
    (o) => o.status === 'pendiente'
  ).length;
  const marketBadgeCount = pendingIncomingOffersCount + (career.preContracts?.length ?? 0);
  const inboxPendingBadge =
    (career.pendingEvent ? 1 : 0) +
    (m.urgentAlertCount > 0 ? m.urgentAlertCount : 0) +
    pendingIncomingOffersCount;

  const navItems: {
    id: WorkspaceTab;
    mobileLabel: string;
    label: string;
    shortcut: string;
    badge?: number | string;
    badgeTone?: 'gold' | 'red' | 'amber';
  }[] = [
    { id: 'hub', mobileLabel: t('nav.hubMobile'), label: t('nav.hub'), shortcut: '1', badge: inboxPendingBadge > 0 ? inboxPendingBadge : undefined, badgeTone: career.pendingEvent ? 'amber' : 'red' },
    { id: 'cartelera', mobileLabel: t('nav.carteleraMobile'), label: t('nav.cartelera'), shortcut: '2', badge: unbookedCount > 0 ? unbookedCount : undefined, badgeTone: 'gold' },
    { id: 'roster', mobileLabel: t('nav.rosterMobile'), label: t('nav.roster'), shortcut: '3', badge: rosterBadgeCount > 0 ? rosterBadgeCount : undefined, badgeTone: injuredRosterCount > 0 ? 'amber' : 'gold' },
    { id: 'mercado', mobileLabel: t('nav.mercadoMobile'), label: t('nav.mercado'), shortcut: '4', badge: marketBadgeCount > 0 ? marketBadgeCount : undefined, badgeTone: pendingIncomingOffersCount > 0 ? 'red' : 'gold' },
    { id: 'rivales', mobileLabel: t('nav.rivalesMobile'), label: t('nav.rivales'), shortcut: '5', badge: unreadNewsCount > 0 ? unreadNewsCount : undefined, badgeTone: 'gold' },
    { id: 'finanzas', mobileLabel: t('nav.finanzasMobile'), label: t('nav.finanzas'), shortcut: '6', badge: career.budget < 0 ? '!' : undefined, badgeTone: 'red' },
  ];

  const primaryActionMeta: { label: string; shortLabel: string; tone: 'red' | 'gold' | 'amber'; onClick: () => void } =
    career.pendingEvent
      ? { label: t('shell.cta.resolveEvent'), shortLabel: t('shell.cta.resolveEventShort'), tone: 'amber', onClick: () => { soundEngine.playClick(); dispatch({ type: 'SET_TAB', tab: 'hub' }); } }
      : m.bookedSegmentsCount === 0 || (m.bookedSegmentsCount < career.booking.length && state.activeTab !== 'cartelera')
      ? { label: t('shell.cta.bookShow'), shortLabel: t('shell.cta.bookShowShort'), tone: 'gold', onClick: () => { soundEngine.playClick(); dispatch({ type: 'SET_TAB', tab: 'cartelera' }); } }
      : { label: m.isPPV ? t('shell.cta.broadcastPpv') : t('shell.cta.broadcastShow'), shortLabel: m.isPPV ? 'PPV' : t('shell.cta.broadcastShowShort'), tone: 'red', onClick: actions.handleBroadcastShow };

  keyboardBridgeRef.current = {
    canHandleShortcuts:
      state.drawerStack.length === 0 &&
      !state.showSavedGamesModal &&
      !state.editingBrand &&
      !state.editingProfileWrestler &&
      !state.tutorialOpen &&
      !state.settingsOpen,
    isShowResults: false,
    onPrimaryAction: primaryActionMeta.onClick,
    onSwitchTab: (index: number) => {
      const targetTab = navItems[index]?.id;
      if (targetTab) dispatch({ type: 'SET_TAB', tab: targetTab });
    },
  };

  const gm =
    career.gm ??
    createPresetPlayerGm({ nationality: career.brand.country, accentColor: career.brand.primaryColor });

  return (
    <div
      data-layout-class={layoutClass}
      className={`relative min-h-screen bg-[#0B0E14] text-[#F1F5F9] flex flex-col overflow-x-clip ${
        isPhonePortrait ? 'pb-[max(72px,calc(60px+env(safe-area-inset-bottom)))]' : 'pb-6'
      }`}
    >
      {quality.ambientLights && (
        <div aria-hidden="true" className="rs-arena-lights fixed inset-0 z-0 opacity-85" />
      )}
      <div aria-hidden="true" className="rs-grain-overlay fixed inset-0 z-0 opacity-25" />
      <RopeTransition activeKey={state.activeTab} enabled={quality.ropeTransition} />
      <a
        href="#main-content"
        data-testid="skip-to-main-link"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-[#E5A93C] focus:text-[#0B0E14] focus:text-xs focus:font-bold focus:shadow-xl"
      >
        {t('a11y.skipToMain')}
      </a>
      <header
        className={`sticky top-0 z-30 bg-[#0B0E14]/90 backdrop-blur-xl border-b border-white/[0.09] shadow-[0_12px_32px_-22px_rgba(0,0,0,0.95)] pt-[env(safe-area-inset-top)] ${
          isPhoneLandscape ? 'pl-[max(60px,calc(60px+env(safe-area-inset-left)))] pr-[env(safe-area-inset-right)]' : ''
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none h-px w-full bg-gradient-to-r from-transparent via-[#E5A93C]/45 to-transparent"
        />
        <div
          className={`max-w-[1440px] mx-auto px-2 sm:px-5 ${
            isPhoneLandscape ? 'h-10' : 'h-[56px] md:h-16'
          } flex items-center justify-between gap-1.5 sm:gap-3`}
        >
          <div className="flex items-center gap-2 shrink-0 sm:min-w-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                openLeagueProfile('player');
              }}
              title="Ver ficha de tu empresa"
              className="flex items-center gap-2 shrink-0 sm:min-w-0 group cursor-pointer rounded-lg p-0.5 sm:p-1 hover:bg-white/5 transition-colors"
            >
              <CompanyLogo
                companyId={career.brand.managedCompanyId}
                shortCode={career.brand.shortCode}
                accentColor={career.brand.primaryColor}
                name={career.brand.name}
                focus={career.brand.focus}
                size="sm"
              />
              <div className={`min-w-0 text-left ${isPhoneLandscape ? 'hidden' : 'hidden sm:block'}`}>
                <div className="font-display font-extrabold text-sm md:text-[15px] lg:text-lg tracking-tight text-white group-hover:text-[#E5A93C] transition-colors leading-none truncate max-w-[125px] md:max-w-[135px] lg:max-w-[165px]">
                  {career.brand.name}
                </div>
                <div className="text-xs font-mono-tabular text-slate-400 leading-tight whitespace-nowrap">
                  {career.brand.shortCode} · #{m.globalRank} Mundial
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                dispatch({ type: 'SET_SIDEBAR_COLLAPSED', val: (v) => !v });
              }}
              aria-label={state.sidebarCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
              className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#141923] border border-white/10 text-slate-300 hover:text-white shrink-0 cursor-pointer"
            >
              {state.sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4 text-[#E5A93C]" />
              ) : (
                <PanelLeftClose className="w-4 h-4 text-slate-400" />
              )}
            </button>
          </div>

          <div
            data-tour="scoreboard"
            className={`flex items-center ${isPhoneLandscape ? 'gap-2 px-2 py-0.5' : 'gap-1 sm:gap-2.5 lg:gap-4 px-2 sm:px-3 py-1'} rounded-xl bg-[#141923] border border-white/10 shrink-0`}
          >
            <div className="flex items-center gap-1 whitespace-nowrap">
              <span className="font-mono-tabular text-xs font-extrabold text-white">
                S{career.week}
              </span>
              {m.isPPV && (
                <span className="px-1 py-0.5 rounded bg-[#E5A93C]/20 border border-[#E5A93C]/40 text-xs font-bold text-[#E5A93C] uppercase">
                  PPV
                </span>
              )}
            </div>
            <span className="h-3 w-px bg-white/10 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                dispatch({ type: 'SET_TAB', tab: 'finanzas' });
              }}
              title={`Presupuesto: $${career.budget.toLocaleString('es-ES')}`}
              className={`flex items-center gap-1 whitespace-nowrap ${isPhoneLandscape ? 'min-h-[36px]' : 'min-h-[36px] sm:min-h-[40px]'} px-0.5 sm:px-1 rounded cursor-pointer hover:opacity-90`}
            >
              <span className={`${isPhoneLandscape ? 'hidden' : 'hidden lg:inline'} text-xs uppercase tracking-wider text-slate-400`}>{t('shell.metric.cash')}</span>
              <span className={`font-mono-tabular text-xs font-bold ${career.budget < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                {formatCompactMoney(career.budget)}
              </span>
            </button>
            <span className="hidden min-[400px]:inline-block h-3 w-px bg-white/10 shrink-0" aria-hidden="true" />
            <div title={`Fans totales: ${career.fans.toLocaleString('es-ES')}`} className="hidden min-[400px]:flex items-center gap-1 whitespace-nowrap">
              <span className={`${isPhoneLandscape ? 'hidden' : 'hidden lg:inline'} text-xs uppercase tracking-wider text-slate-400`}>{t('shell.metric.fans')}</span>
              <span className="font-mono-tabular text-xs font-bold text-white">
                {formatCompactFans(career.fans)}
              </span>
            </div>
            <span className="hidden sm:inline-block h-3.5 w-px bg-white/10 shrink-0" aria-hidden="true" />
            <div title={`Prestigio: ${career.prestige}/100`} className="hidden sm:flex items-center gap-1 whitespace-nowrap">
              <span className={`${isPhoneLandscape ? 'hidden' : 'hidden lg:inline'} text-xs uppercase tracking-wider text-slate-400`}>{t('shell.metric.prestige')}</span>
              <span className="font-mono-tabular text-xs font-bold text-[#E5A93C]">{career.prestige}</span>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="header-command-palette-btn"
              onClick={() => {
                soundEngine.playClick();
                setPaletteOpen(true);
              }}
              aria-label={t('cmd.openHeaderAria')}
              className="min-w-[36px] min-h-[36px] sm:min-w-[38px] sm:min-h-[38px] px-1.5 sm:px-2.5 rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-white/15 text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span className={isPhoneLandscape ? 'hidden' : 'hidden xl:inline'}>Ctrl+K</span>
            </button>
            {state.uiPrefs.rulesComplexity !== 'simple' && (
              <button
                type="button"
                data-testid="header-depth-panel-btn"
                onClick={() => {
                  soundEngine.playClick();
                  setDepthOpen(true);
                }}
                aria-label={t('depth.openHeaderAria')}
                className="hidden sm:flex min-w-[36px] min-h-[36px] px-2 rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-white/15 text-xs font-medium text-slate-200 items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <BriefcaseMedical className="w-3.5 h-3.5 text-emerald-400" />
                <span className={isPhoneLandscape ? 'hidden' : 'hidden xl:inline'}>{t('depth.openBtnShort')}</span>
              </button>
            )}
            <OriginAwareMenu
              origin="top-right"
              menuWidthClass="w-60"
              className={isPhoneLandscape ? 'hidden' : 'hidden lg:inline-flex'}
              header={
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white truncate">
                    {career.brand.name}
                  </span>
                  <span className="font-mono-tabular text-xs text-[#E5A93C] shrink-0">
                    S{career.week}
                  </span>
                </div>
              }
              items={[
                {
                  id: 'gm-office',
                  label: 'Oficina GM',
                  description: 'Perfil, reputación y legado',
                  icon: <Briefcase className="w-4 h-4 text-[#E5A93C]" />,
                  onSelect: () => {
                    soundEngine.playClick();
                    openGmOffice('perfil');
                  },
                },
                {
                  id: 'saves',
                  label: t('shell.header.saves'),
                  description: 'Guardar, cargar o exportar',
                  icon: <FolderOpen className="w-4 h-4 text-[#E5A93C]" />,
                  onSelect: () => {
                    soundEngine.playClick();
                    refreshSaveSlots();
                    dispatch({ type: 'SET_SAVED_GAMES_MODAL', open: true });
                  },
                },
                {
                  id: 'brand',
                  label: 'Personalizar empresa',
                  description: 'Nombre, siglas y color',
                  icon: <Pencil className="w-4 h-4 text-sky-400" />,
                  onSelect: () => {
                    soundEngine.playClick();
                    dispatch({ type: 'SET_EDITING_BRAND', open: true });
                  },
                },
                {
                  id: 'guide',
                  label: t('shell.header.guide'),
                  description: 'Tutorial y atajos',
                  icon: <Compass className="w-4 h-4 text-emerald-400" />,
                  onSelect: () => {
                    soundEngine.playClick();
                    dispatch({ type: 'SET_TUTORIAL_OPEN', open: true });
                  },
                },
                {
                  id: 'settings',
                  label: 'Ajustes',
                  description: 'Audio, idioma y animación',
                  icon: <Settings className="w-4 h-4 text-slate-300" />,
                  onSelect: () => {
                    soundEngine.playClick();
                    dispatch({ type: 'SET_SETTINGS_OPEN', open: true });
                  },
                },
              ]}
              trigger={({ open, toggle, ariaProps }) => (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    toggle();
                  }}
                  aria-label="Abrir menú rápido"
                  {...ariaProps}
                  className={`min-w-[38px] min-h-[38px] px-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                    open
                      ? 'bg-[#1E2636] border-[#E5A93C]/60 text-white'
                      : 'bg-[#141923] hover:bg-[#1B2230] border-white/15 text-slate-200'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5 text-[#E5A93C]" />
                  <span className="hidden xl:inline">Menú</span>
                </button>
              )}
            />
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                dispatch({ type: 'SET_MOBILE_SIDEBAR', val: (v) => !v });
              }}
              aria-label={t('shell.header.menuAria')}
              className="lg:hidden min-w-[36px] min-h-[36px] px-2 rounded-lg bg-[#141923] border border-white/15 text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5 text-sky-400" />
              <span className="sr-only">{t('shell.header.office')}</span>
            </button>
            <MagneticButton
              type="button"
              strength={4}
              data-tour="primary-cta"
              onClick={primaryActionMeta.onClick}
              title={t('shell.cta.shortcutHint')}
              innerClassName="gap-1 sm:gap-1.5"
              className={`${isPhoneLandscape ? 'min-h-[36px] px-2.5' : 'min-h-[38px] md:min-h-[40px] px-2.5 sm:px-3.5 lg:px-4'} rounded-lg text-xs font-bold inline-flex items-center transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_18px_-8px_rgba(0,0,0,0.85)] ${
                primaryActionMeta.tone === 'red'
                  ? 'bg-gradient-to-b from-[#EF4444] to-[#C81E1E] hover:from-[#F87171] hover:to-[#DC2626] text-white'
                  : primaryActionMeta.tone === 'amber'
                  ? 'bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-[#0B0E14]'
                  : 'bg-gradient-to-b from-[#F0BA54] to-[#DCA034] hover:from-[#F6C86C] hover:to-[#E5A93C] text-[#0B0E14]'
              }`}
            >
              {primaryActionMeta.tone === 'red' ? (
                <Tv className="w-3.5 h-3.5 shrink-0" />
              ) : primaryActionMeta.tone === 'amber' ? (
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className={isPhoneLandscape ? 'inline' : 'lg:hidden'}>{primaryActionMeta.shortLabel}</span>
              <span className={isPhoneLandscape ? 'hidden' : 'hidden lg:inline'}>{primaryActionMeta.label}</span>
            </MagneticButton>
          </div>
        </div>
      </header>

      {state.saveWarning && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-3">
          <div role="alert" className="px-4 py-3 rounded-xl bg-red-500/15 border border-red-500/45 text-xs text-red-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{state.saveWarning}</span>
            </div>
            <button
              type="button"
              onClick={() => dispatch({ type: 'SET_SAVE_META', warning: null })}
              className="text-red-200 hover:text-white text-xs cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {isPhoneLandscape && (
        <nav
          aria-label={t('nav.landscapeRailAria')}
          data-testid="landscape-icon-rail"
          className="fixed left-0 top-0 bottom-0 w-[max(60px,calc(60px+env(safe-area-inset-left)))] pl-[env(safe-area-inset-left)] z-40 bg-[#080B10]/96 backdrop-blur-xl border-r border-white/10 flex flex-col items-center justify-between py-1.5"
        >
          <div className="flex flex-col items-center gap-0.5 w-full px-1 overflow-y-auto rs-no-scrollbar">
            {navItems.map((item) => {
              const Icon = navIconFor(item.id);
              const active = state.activeTab === item.id || (item.id === 'rivales' && state.activeTab === 'noticias');
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  title={item.label}
                  onClick={() => {
                    soundEngine.playClick();
                    dispatch({ type: 'SET_TAB', tab: item.id });
                    dispatch({ type: 'SET_MOBILE_SIDEBAR', val: false });
                  }}
                  className={`relative w-[44px] h-[38px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#E5A93C]/22 text-[#E5A93C] border border-[#E5A93C]/55 shadow-[0_0_16px_-6px_rgba(229,169,60,0.85)]'
                      : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute -left-[5px] top-2 bottom-2 w-[3px] rounded-r-full bg-[#E5A93C]"
                    />
                  )}
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.badge !== undefined && (
                    <span
                      className={`absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full text-xs font-mono-tabular font-bold flex items-center justify-center ${
                        item.badgeTone === 'red'
                          ? 'bg-red-500 text-white'
                          : item.badgeTone === 'amber'
                          ? 'bg-amber-400 text-[#0B0E14]'
                          : 'bg-[#E5A93C] text-[#0B0E14]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col items-center gap-0.5 pt-1.5 mt-1 border-t border-white/10 w-full px-1 shrink-0 pb-[env(safe-area-inset-bottom)]">
            <button
              type="button"
              aria-label={career.soundEnabled ? 'Silenciar audio' : 'Activar audio'}
              title={career.soundEnabled ? 'Silenciar audio' : 'Activar audio'}
              onClick={() => {
                soundEngine.playClick();
                setCareer((prev) => (prev ? { ...prev, soundEnabled: !prev.soundEnabled } : prev));
              }}
              className="w-[44px] h-[34px] rounded-xl flex items-center justify-center text-slate-400 hover:text-[#E5A93C] hover:bg-white/5 cursor-pointer"
            >
              {career.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#E5A93C]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-500" />
              )}
            </button>
            <button
              type="button"
              aria-label={t('shell.header.settings')}
              title={t('shell.header.settings')}
              onClick={() => {
                soundEngine.playClick();
                dispatch({ type: 'SET_SETTINGS_OPEN', open: true });
              }}
              className="w-[44px] h-[34px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label={t('shell.sidebar.menu')}
              title={t('shell.sidebar.menu')}
              onClick={() => {
                soundEngine.playClick();
                const menuState: CareerState = { ...career, screen: 'TITLE_MENU' };
                void persistCareerNow(menuState);
                setCareer(menuState);
              }}
              className="w-[44px] h-[34px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </nav>
      )}

      {isTabletPortrait && (
        <nav aria-label="Navegación tablet" className="sticky top-16 z-20 bg-[#0E131D]/95 backdrop-blur border-b border-white/10 overflow-x-auto">
          <div className="max-w-[1440px] w-full mx-auto px-3 py-1.5 flex items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = navIconFor(item.id);
              const active = state.activeTab === item.id || (item.id === 'rivales' && state.activeTab === 'noticias');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    dispatch({ type: 'SET_TAB', tab: item.id });
                    dispatch({ type: 'SET_MOBILE_SIDEBAR', val: false });
                  }}
                  className={`relative shrink-0 flex-1 min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                    active ? 'bg-[#E5A93C]/15 text-[#E5A93C] border border-[#E5A93C]/45' : 'text-slate-300 hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.mobileLabel}</span>
                  {item.badge !== undefined && (
                    <span className="px-1.5 py-0.5 rounded-full text-xs font-mono-tabular font-bold bg-[#E5A93C]/20 text-[#F5C663]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <div
        className={`max-w-[1440px] w-full mx-auto ${
          isPhoneLandscape
            ? 'pl-[max(72px,calc(72px+env(safe-area-inset-left)))] pr-[max(12px,env(safe-area-inset-right))] py-2 pb-[max(12px,env(safe-area-inset-bottom))]'
            : 'px-3 sm:px-5 py-4 sm:py-5'
        } flex-1 flex flex-col lg:flex-row gap-4 lg:gap-5 items-start min-w-0`}
      >
        <aside
          className={`${state.mobileSidebarOpen ? 'block w-full' : 'hidden'} ${
            isDesktop ? 'lg:block' : 'lg:hidden'
          } ${
            state.sidebarCollapsed ? 'lg:w-[74px] p-2.5' : 'lg:w-[260px] p-4'
          } shrink-0 min-w-0 rounded-2xl bg-[#141923] border border-white/10 space-y-4 lg:sticky lg:top-20 transition-all`}
        >
          <nav aria-label="Navegación principal" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = navIconFor(item.id);
              const active = state.activeTab === item.id || (item.id === 'rivales' && state.activeTab === 'noticias');
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tour={item.id === 'cartelera' ? 'nav-cartelera' : undefined}
                  onClick={() => {
                    soundEngine.playClick();
                    dispatch({ type: 'SET_TAB', tab: item.id });
                    dispatch({ type: 'SET_MOBILE_SIDEBAR', val: false });
                  }}
                  title={state.sidebarCollapsed ? `${item.label} (${item.shortcut})` : `Atajo ${item.shortcut}`}
                  className={`relative min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center ${
                    state.sidebarCollapsed ? 'justify-center' : 'justify-between'
                  } gap-2.5 transition-colors cursor-pointer ${
                    active ? 'bg-[#E5A93C]/15 text-white border border-[#E5A93C]/45' : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E5A93C]' : 'text-slate-400'}`} />
                    {!state.sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!state.sidebarCollapsed && (
                    <span className="flex items-center gap-1.5 shrink-0">
                      {item.badge !== undefined && (
                        <span className={`px-1.5 py-0.5 rounded text-xs font-mono-tabular font-bold ${item.badgeTone === 'red' ? 'bg-red-500/25 text-red-200' : item.badgeTone === 'amber' ? 'bg-amber-500/25 text-amber-200' : 'bg-[#E5A93C]/20 text-[#F5C663]'}`}>
                          {item.badge}
                        </span>
                      )}
                      <kbd className="text-xs font-mono-tabular text-slate-500 hidden xl:inline">{item.shortcut}</kbd>
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {!state.sidebarCollapsed && (
            <>
              <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-12 rounded-lg overflow-hidden border border-white/15 shrink-0 bg-[#141923]">
                    <GmPortrait
                      portraitUrl={gm.portraitUrl}
                      avatar={gm.avatar}
                      accentColor={gm.accentColor}
                      name={gm.name}
                      age={gm.age}
                      gender={gm.gender}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">General Manager</div>
                    <div className="text-xs font-bold text-white truncate">{gm.name}</div>
                    <div className="text-xs text-[#E5A93C] truncate">
                      "{gm.alias}" · <span className="font-mono-tabular">Rep. {gm.reputation}</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      openGmOffice('perfil');
                    }}
                    className="min-h-[44px] px-2 py-1.5 rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Briefcase className="w-3.5 h-3.5 text-[#E5A93C]" />
                    {t('shell.sidebar.gmOffice')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      openGmOffice('empresas');
                    }}
                    className="min-h-[44px] px-2 py-1.5 rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-sky-300 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    {t('shell.sidebar.switchCompany')}
                  </button>
                </div>
              </div>

              <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    openLeagueProfile('player');
                  }}
                  className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
                >
                  <div className="p-1 rounded-xl bg-[#0B0E14] border shrink-0" style={{ borderColor: `${career.brand.primaryColor}66` }}>
                    <CompanyLogo
                      companyId={career.brand.managedCompanyId}
                      shortCode={career.brand.shortCode}
                      accentColor={career.brand.primaryColor}
                      name={career.brand.name}
                      focus={career.brand.focus}
                      size="md"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-lg font-bold text-white group-hover:text-[#E5A93C] truncate">{career.brand.name}</div>
                    <div className="text-xs truncate" style={{ color: career.brand.primaryColor }}>
                      {career.brand.city || COUNTRIES[career.brand.country].cities[0]} · {COUNTRIES[career.brand.country].flagLabel}
                    </div>
                    <div className="text-xs text-slate-400 font-mono-tabular">
                      #{m.domesticRank} {COUNTRIES[career.brand.country].name} · #{m.globalRank} Mundial
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  title={t('shell.sidebar.editBrand')}
                  aria-label={t('shell.sidebar.editBrand')}
                  onClick={() => {
                    soundEngine.playClick();
                    dispatch({ type: 'SET_EDITING_BRAND', open: true });
                  }}
                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-[#0B0E14] border border-white/10 text-slate-300 hover:text-[#E5A93C] shrink-0 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between"><span className="text-slate-400">Recinto</span><span className="text-slate-200 font-medium truncate max-w-[140px]">{arena.name}</span></div>
                <div className="flex items-center justify-between"><span className="text-slate-400">Emisión TV</span><span className="text-slate-200 font-medium truncate max-w-[140px]">{tvDeal.name}</span></div>
                <div className="flex items-center justify-between"><span className="text-slate-400">Cartelera</span><span className="font-mono-tabular font-bold text-[#E5A93C]">{m.bookedSegmentsCount}/{career.booking.length} listos</span></div>
                <div className="flex items-center justify-between"><span className="text-slate-400">Proy. Show</span><span className={`font-mono-tabular font-semibold ${m.projectedNet >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>{m.projectedNet >= 0 ? '+' : '-'}${Math.abs(m.projectedNet).toLocaleString('es-ES')}</span></div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center gap-3">
                <button
                  type="button"
                  disabled={!m.mainTitle}
                  onClick={() => { if (m.mainTitle) { soundEngine.playClick(); openChampionshipProfile(m.mainTitle.id); } }}
                  aria-label={m.mainTitle ? `Ver ficha de ${m.mainTitle.name}` : 'Campeonato Principal'}
                  className="shrink-0 cursor-pointer"
                >
                  <img
                    src={assetUrl(m.mainTitle?.imageUrl || '/src/assets/images/belt_world_championship_1797350210118.webp')}
                    alt="Campeonato Principal"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-lg object-cover border border-white/10 shrink-0"
                  />
                </button>
                <div className="min-w-0">
                  <div className="text-xs text-slate-400 truncate">{m.mainTitle?.name ?? 'Campeón Mundial'}</div>
                  {m.mainChamp ? (
                    <button
                      type="button"
                      onClick={() => { soundEngine.playClick(); openWrestlerProfile(m.mainChamp!, true); }}
                      className="text-xs font-semibold text-[#E5A93C] hover:underline truncate block text-left cursor-pointer"
                    >
                      {m.mainChamp.name}
                    </button>
                  ) : (
                    <div className="text-xs font-semibold text-slate-400">Vacante</div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setCareer((prev) => (prev ? { ...prev, soundEnabled: !prev.soundEnabled } : prev))}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-white/10 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
                >
                  {career.soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#E5A93C]" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
                  {t('shell.sidebar.sound')}
                </button>
                <button
                  type="button"
                  onClick={() => { soundEngine.playClick(); refreshSaveSlots(); dispatch({ type: 'SET_SAVED_GAMES_MODAL', open: true }); }}
                  className="sm:hidden min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-white/10 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-[#E5A93C]" />
                  {t('shell.header.saves')}
                </button>
                <button
                  type="button"
                  onClick={() => { soundEngine.playClick(); dispatch({ type: 'SET_MOBILE_SIDEBAR', val: false }); dispatch({ type: 'SET_TUTORIAL_OPEN', open: true }); }}
                  className="lg:hidden min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-white/10 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-[#E5A93C]" />
                  {t('shell.header.guide')}
                </button>
                <button
                  type="button"
                  onClick={() => { soundEngine.playClick(); dispatch({ type: 'SET_SETTINGS_OPEN', open: true }); }}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-white/10 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-[#E5A93C]" />
                  {t('shell.header.settings')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    const menuState: CareerState = { ...career, screen: 'TITLE_MENU' };
                    void persistCareerNow(menuState);
                    setCareer(menuState);
                  }}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-white/10 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {t('shell.sidebar.menu')}
                </button>
              </div>
            </>
          )}
        </aside>

        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 w-full focus:outline-none">
          {(state.activeTab === 'rivales' || state.activeTab === 'noticias') && (
            <div className={`${isPhoneLandscape ? 'mb-2' : 'mb-4'} inline-flex items-center gap-1 p-1 rounded-xl bg-[#141923] border border-white/10`}>
              <button
                type="button"
                onClick={() => { soundEngine.playClick(); dispatch({ type: 'SET_TAB', tab: 'rivales' }); }}
                className={`${isPhoneLandscape ? 'min-h-[36px] px-3 py-1' : 'min-h-[44px] px-3.5 py-1.5'} rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${state.activeTab === 'rivales' ? 'bg-[#1B2230] text-white border border-[#E5A93C]/40' : 'text-slate-400 hover:text-white'}`}
              >
                <Globe className="w-3.5 h-3.5 text-[#E5A93C]" />
                Ligas y Feudos
              </button>
              <button
                type="button"
                onClick={() => { soundEngine.playClick(); dispatch({ type: 'SET_TAB', tab: 'noticias' }); }}
                className={`${isPhoneLandscape ? 'min-h-[36px] px-3 py-1' : 'min-h-[44px] px-3.5 py-1.5'} rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${state.activeTab === 'noticias' ? 'bg-[#1B2230] text-white border border-[#E5A93C]/40' : 'text-slate-400 hover:text-white'}`}
              >
                <Newspaper className="w-3.5 h-3.5 text-[#E5A93C]" />
                Noticias
                {unreadNewsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-[#E5A93C]/20 text-[#F5C663] text-xs font-mono-tabular font-bold">{unreadNewsCount}</span>
                )}
              </button>
            </div>
          )}

          <Suspense fallback={LazyViewFallback}>
            <div key={state.activeTab} className="animate-view-enter">
            {state.activeTab === 'hub' && (
              <HubView
                state={career}
                playerGlobalRank={m.globalRank}
                playerPower={m.playerPower}
                bookedCount={m.bookedSegmentsCount}
                hintsEnabled={state.uiPrefs.hintsEnabled}
                onDisableHints={() => dispatch({ type: 'SET_UI_PREFS', updater: (p) => ({ ...p, hintsEnabled: false }) })}
                onOpenTutorial={() => dispatch({ type: 'SET_TUTORIAL_OPEN', open: true })}
                onNavigateTab={(tab) => dispatch({ type: 'SET_TAB', tab })}
                onOpenIncomingOffers={() => {
                  dispatch({ type: 'SET_MARKET_INTENT', intent: { subTab: 'entrantes', nonce: Date.now() } });
                  dispatch({ type: 'SET_TAB', tab: 'mercado' });
                }}
                onAutoBook={actions.handleAutoBook}
                onQuickWeek={actions.handleQuickWeek}
                onOpenSimWeeks={() => setSimWeeksOpen(true)}
                onResolveDynamicEvent={actions.handleResolveDynamicEvent}
                onDismissAlert={actions.handleDismissAlert}
                onDismissAllNonUrgentAlerts={actions.handleDismissAllNonUrgentAlerts}
                onRecoverWrestler={actions.handleRecoverWrestler}
                onUnlockWomensDivision={actions.handleUnlockWomensDivision}
                onOpenProfile={openWrestlerProfile}
                onOpenWrestlerByRef={openWrestlerByRef}
                onOpenLeague={openLeagueProfile}
                onOpenChampionship={openChampionshipProfile}
                onOpenGmOffice={openGmOffice}
              />
            )}
            {state.activeTab === 'cartelera' && (
              <CarteleraView
                state={career}
                onUpdateSlot={actions.handleUpdateSlot}
                onAddSlot={actions.handleAddSlot}
                onRemoveSlot={actions.handleRemoveSlot}
                onReorderSlots={actions.handleReorderSlots}
                onApplyBookedSlots={actions.handleApplyBookedSlots}
                onAutoBook={actions.handleAutoBook}
                onClearBooking={actions.handleClearBooking}
                onResolveDynamicEvent={actions.handleResolveDynamicEvent}
                onDismissAlert={actions.handleDismissAlert}
                onOpenProfile={(w) => openWrestlerProfile(w, true)}
                onOpenLeague={openLeagueProfile}
                onOpenChampionship={openChampionshipProfile}
                onOpenGmOffice={openGmOffice}
                onStartStoryArc={actions.handleStartStoryArc}
                onCancelStoryArc={actions.handleCancelStoryArc}
                onResolveStoryArcDecision={actions.handleResolveStoryArcDecision}
                onResolvePpvPressConference={actions.handleResolvePpvPressConference}
                onResolvePpvPrepActivity={actions.handleResolvePpvPrepActivity}
                onOpenSpecialEvents={() => setSpecialEventsOpen(true)}
                onOpenTournaments={() => setTournamentsOpen(true)}
              />
            )}
            {state.activeTab === 'roster' && (
              <RosterView
                state={career}
                onTurnAlignment={actions.handleTurnAlignment}
                onTrainWrestler={actions.handleTrainWrestler}
                onRecoverWrestler={actions.handleRecoverWrestler}
                onRenewContract={actions.handleRenewContract}
                onNegotiateRenewal={actions.handleNegotiateRenewal}
                onReleaseWrestler={actions.handleReleaseWrestler}
                onCreateChampionship={actions.handleCreateChampionship}
                onUpdateChampionshipDesign={actions.handleUpdateChampionshipDesign}
                onSetChampionshipHolder={actions.handleSetChampionshipHolder}
                onRetireChampionship={actions.handleRetireChampionship}
                onUnlockWomensDivision={actions.handleUnlockWomensDivision}
                onCreateTagTeam={actions.handleCreateTagTeam}
                onDissolveTagTeam={actions.handleDissolveTagTeam}
                onRenameTagTeam={actions.handleRenameTagTeam}
                onSwapTagTeamMember={actions.handleSwapTagTeamMember}
                onCreateFaction={actions.handleCreateFaction}
                onAddFactionMember={actions.handleAddFactionMember}
                onRemoveFactionMember={actions.handleRemoveFactionMember}
                onSetFactionLeader={actions.handleSetFactionLeader}
                onDissolveFaction={actions.handleDissolveFaction}
                onSetFactionRelation={actions.handleSetFactionRelation}
                onDismissAlert={actions.handleDismissAlert}
                onSaveWrestlerCustom={actions.handleSaveWrestlerCustom}
                onOpenProfile={(w) => openWrestlerProfile(w, true)}
                onOpenLeague={openLeagueProfile}
                onOpenChampionship={openChampionshipProfile}
                subTabIntent={state.rosterSubTabIntent}
              />
            )}
            {state.activeTab === 'mercado' && (
              <MercadoView
                state={career}
                marketIntent={state.marketIntent}
                onSignFreeAgentWithOffer={actions.handleSignFreeAgentWithOffer}
                onNegotiatePreContract={actions.handleNegotiatePreContract}
                onScoutMarket={actions.handleScoutMarket}
                onExecuteTrade={actions.handleExecuteTrade}
                onLoanForeignStar={actions.handleLoanForeignStar}
                onExtendLoan={actions.handleExtendLoan}
                onInviteRetiredLegend={actions.handleInviteRetiredLegend}
                onResolveIncomingOffer={actions.handleResolveIncomingOffer}
                onCounterIncomingOffer={actions.handleCounterIncomingOffer}
                onHireScout={actions.handleHireScout}
                onFireScout={actions.handleFireScout}
                onLaunchScoutingMission={actions.handleLaunchScoutingMission}
                onAssignAcademyMentor={actions.handleAssignAcademyMentor}
                onPromoteAcademyProspect={actions.handlePromoteAcademyProspect}
                onLoanOutAcademyProspect={actions.handleLoanOutAcademyProspect}
                onOpenProfile={openWrestlerProfile}
                onOpenLeague={openLeagueProfile}
                onOpenCareerEvents={
                  state.uiPrefs.rulesComplexity !== 'simple'
                    ? () => setCareerEventsOpen(true)
                    : undefined
                }
              />
            )}
            {state.activeTab === 'rivales' && (
              <RivalesView
                state={career}
                onCreateRivalry={actions.handleCreateRivalry}
                onResolveRivalry={actions.handleResolveRivalry}
                onLaunchMarketing={actions.handleLaunchMarketing}
                onCounterProgram={actions.handleCounterProgram}
                onStartInternationalCollab={actions.handleStartInternationalCollab}
                onOpenProfile={openWrestlerProfile}
                onOpenWrestlerByRef={openWrestlerByRef}
                onOpenLeague={openLeagueProfile}
                onOpenChampionship={openChampionshipProfile}
                onOpenGmOffice={openGmOffice}
                onAcquireRival={actions.handleAcquireRival}
                onSetSubBrandRole={actions.handleSetSubBrandRole}
                onTransferSubBrandWrestler={actions.handleTransferSubBrandWrestler}
                onOpenLivingUniverse={
                  state.uiPrefs.rulesComplexity !== 'simple'
                    ? () => setUniverseOpen(true)
                    : undefined
                }
              />
            )}
            {state.activeTab === 'noticias' && (
              <NoticiasView
                state={career}
                onOpenWrestlerByRef={openWrestlerByRef}
                onOpenWrestler={openWrestlerProfile}
                onOpenLeague={openLeagueProfile}
              />
            )}
            {state.activeTab === 'finanzas' && (
              <FinanzasView
                state={career}
                onUpgradeArena={actions.handleUpgradeArena}
                onSignTvDeal={actions.handleSignTvDeal}
                onUpgradeTraining={actions.handleUpgradeTraining}
                onUpgradeFacility={actions.handleUpgradeFacility}
                onTakeBankLoan={actions.handleTakeBankLoan}
                onRepayBankLoan={actions.handleRepayBankLoan}
                onToggleSponsorContract={actions.handleToggleSponsorContract}
                onOpenEconomyDepth={
                  state.uiPrefs.rulesComplexity !== 'simple'
                    ? () => {
                        soundEngine.playClick();
                        setEconomyOpen(true);
                      }
                    : undefined
                }
                onBatchRenewContracts={actions.handleBatchRenewContracts}
                onOpenProfile={openWrestlerProfile}
              />
            )}
            </div>
          </Suspense>
        </main>
      </div>

      {isPhonePortrait && (
        <nav
          aria-label="Navegación móvil"
          className="fixed bottom-0 inset-x-0 z-30 min-h-[60px] pb-[env(safe-area-inset-bottom)] bg-[#0B0E14]/95 backdrop-blur border-t border-white/10 grid grid-cols-6 px-1"
        >
          {navItems.map((item) => {
            const Icon = navIconFor(item.id);
            const active = state.activeTab === item.id || (item.id === 'rivales' && state.activeTab === 'noticias');
            return (
              <button
                key={item.id}
                type="button"
                data-tour={item.id === 'cartelera' ? 'nav-cartelera' : undefined}
                onClick={() => { soundEngine.playClick(); dispatch({ type: 'SET_TAB', tab: item.id }); }}
                className={`relative min-h-[44px] py-1.5 flex flex-col items-center justify-center gap-0.5 text-xs font-semibold cursor-pointer transition-colors ${active ? 'text-[#E5A93C]' : 'text-slate-400 hover:text-white'}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-full px-0.5">{item.mobileLabel}</span>
                {item.badge !== undefined && (
                  <span className={`absolute top-1 right-2 min-w-[16px] h-4 px-1 rounded-full text-xs font-mono-tabular font-bold flex items-center justify-center ${item.badgeTone === 'red' ? 'bg-red-500 text-white' : item.badgeTone === 'amber' ? 'bg-amber-400 text-[#0B0E14]' : 'bg-[#E5A93C] text-[#0B0E14]'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}

      <ProfileModalsHost
        career={career}
        actions={actions}
        openWrestlerProfile={openWrestlerProfile}
        openWrestlerByRef={openWrestlerByRef}
        openLeagueProfile={openLeagueProfile}
        openChampionshipProfile={openChampionshipProfile}
        openGmOffice={openGmOffice}
      />
      <WorkspaceOverlaysHost career={career} actions={actions} />

      {!isOnline && (
        <div role="status" className="fixed bottom-[68px] md:bottom-4 left-4 z-40 flex items-center gap-2 rounded-lg bg-amber-500/95 px-3 py-1.5 text-xs font-semibold text-[#0B0E14] shadow-lg">
          <WifiOff className="w-3.5 h-3.5" />
          {t('shell.offlineBanner')}
        </div>
      )}

      <SavedGamesModalHost />
      <SecondaryDrawersHost
        career={career}
        rulesComplexity={state.uiPrefs.rulesComplexity}
        actions={actions}
        paletteOpen={paletteOpen}
        setPaletteOpen={setPaletteOpen}
        depthOpen={depthOpen}
        setDepthOpen={setDepthOpen}
        economyOpen={economyOpen}
        setEconomyOpen={setEconomyOpen}
        universeOpen={universeOpen}
        setUniverseOpen={setUniverseOpen}
        careerEventsOpen={careerEventsOpen}
        setCareerEventsOpen={setCareerEventsOpen}
        tournamentsOpen={tournamentsOpen}
        setTournamentsOpen={setTournamentsOpen}
        specialEventsOpen={specialEventsOpen}
        setSpecialEventsOpen={setSpecialEventsOpen}
        simWeeksOpen={simWeeksOpen}
        setSimWeeksOpen={setSimWeeksOpen}
        setInspectingSimShow={setInspectingSimShow}
        onNavigateTab={(tab) => dispatch({ type: 'SET_TAB', tab })}
        onOpenSettings={() => dispatch({ type: 'SET_SETTINGS_OPEN', open: true })}
        onOpenSaves={() => {
          refreshSaveSlots();
          dispatch({ type: 'SET_SAVED_GAMES_MODAL', open: true });
        }}
        pushDrawerEntry={pushDrawerEntry}
        showNotice={showNotice}
        setCareer={setCareer}
        persistCareerNow={persistCareerNow}
      />
      <EffectsCanvas
        enabled={quality.particles}
        maxParticles={quality.maxParticles}
        flashEnabled={quality.flashEffects}
      />
      <ToastViewport toasts={state.toasts} onDismiss={dismissToast} />
    </div>
  );
};
