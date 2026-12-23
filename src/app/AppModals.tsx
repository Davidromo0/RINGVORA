import React, { Suspense, lazy } from 'react';
import { BreadcrumbItem } from '../components/ui';
import type { GmOfficeTab } from '../components/GmOfficeModal';
import { getPhotoUsageMap } from '../engine/simulator';
import { t } from '../i18n';
import { CareerState, Wrestler } from '../types/game';
import { restoreSlotBackupAsync, setActiveSaveSlotId } from '../utils/saveManager';
import { useCareerApp } from './store';
import { useCareerActions } from './useCareerActions';

const EditBrandModal = lazy(() =>
  import('../components/CustomizeModals').then((m) => ({ default: m.EditBrandModal }))
);
const EditWrestlerModal = lazy(() =>
  import('../components/CustomizeModals').then((m) => ({ default: m.EditWrestlerModal }))
);
const WrestlerProfileModal = lazy(() =>
  import('../components/WrestlerProfileModal').then((m) => ({ default: m.WrestlerProfileModal }))
);
const WrestlerSearchModal = lazy(() =>
  import('../components/WrestlerSearchModal').then((m) => ({ default: m.WrestlerSearchModal }))
);
const LeagueProfileModal = lazy(() =>
  import('../components/LeagueProfileModal').then((m) => ({ default: m.LeagueProfileModal }))
);
const ChampionshipProfileModal = lazy(() =>
  import('../components/ChampionshipProfileModal').then((m) => ({
    default: m.ChampionshipProfileModal,
  }))
);
const SavedGamesModal = lazy(() =>
  import('../components/SavedGamesModal').then((m) => ({ default: m.SavedGamesModal }))
);
const GmOfficeModal = lazy(() =>
  import('../components/GmOfficeModal').then((m) => ({ default: m.GmOfficeModal }))
);
const TutorialOverlay = lazy(() =>
  import('../components/TutorialOverlay').then((m) => ({ default: m.TutorialOverlay }))
);
const SettingsDrawer = lazy(() =>
  import('../components/SettingsDrawer').then((m) => ({ default: m.SettingsDrawer }))
);

interface ProfileModalsProps {
  career: CareerState;
  actions: ReturnType<typeof useCareerActions>;
  openWrestlerProfile: (wrestler: Wrestler, isOwned: boolean) => void;
  openWrestlerByRef: (wrestlerId?: string, wrestlerName?: string) => void;
  openLeagueProfile: (leagueId: string) => void;
  openChampionshipProfile: (championshipId: string) => void;
  openGmOffice: (tab?: GmOfficeTab) => void;
}

export const SavedGamesModalHost: React.FC = () => {
  const {
    state,
    dispatch,
    loadSaveSlot,
    saveAsNewSlot,
    overwriteSlot,
    renameSlot,
    duplicateSlot,
    deleteSlot,
    refreshSaveSlots,
    setCareer,
    showNotice,
  } = useCareerApp();
  if (!state.showSavedGamesModal) return null;
  return (
    <Suspense fallback={null}>
      <SavedGamesModal
        slots={state.saveSlots}
        activeSlotId={state.activeSlotId}
        canSaveCurrent={Boolean(state.career && state.career.screen !== 'TITLE_MENU')}
        currentBrandName={state.career?.brand.name}
        currentWeek={state.career?.week}
        storageWarning={state.saveWarning}
        onLoadSlot={loadSaveSlot}
        onSaveAsNewSlot={saveAsNewSlot}
        onOverwriteSlot={overwriteSlot}
        onRenameSlot={renameSlot}
        onDuplicateSlot={duplicateSlot}
        onDeleteSlot={deleteSlot}
        onRestoreBackup={(slotId, backupId) => {
          void (async () => {
            const res = await restoreSlotBackupAsync(slotId, backupId);
            if (res.ok && res.career) {
              setActiveSaveSlotId(slotId);
              dispatch({ type: 'SET_SAVE_META', activeSlotId: slotId, snapshot: res.career, slots: res.slots });
              refreshSaveSlots();
              setCareer({ ...res.career, screen: 'PLAYING' });
              dispatch({ type: 'SET_SAVED_GAMES_MODAL', open: false });
              showNotice(
                t('saves.restoredToast', { brand: res.career.brand.name, week: res.career.week }),
                'success'
              );
            } else {
              showNotice(t('saves.restoreErrorToast'), 'warning');
            }
          })();
        }}
        onClose={() => dispatch({ type: 'SET_SAVED_GAMES_MODAL', open: false })}
      />
    </Suspense>
  );
};

export const ProfileModalsHost: React.FC<ProfileModalsProps> = ({
  career,
  actions,
  openWrestlerProfile,
  openWrestlerByRef,
  openLeagueProfile,
  openChampionshipProfile,
  openGmOffice,
}) => {
  const { state, dispatch, advanceFromShowResultsIfNeeded } = useCareerApp();
  const drawerStack = state.drawerStack;
  const activeDrawer = drawerStack.length > 0 ? drawerStack[drawerStack.length - 1] : null;
  const profileTarget =
    activeDrawer?.kind === 'wrestler'
      ? { wrestler: activeDrawer.wrestler, isOwned: activeDrawer.isOwned }
      : null;
  const leagueProfileId = activeDrawer?.kind === 'league' ? activeDrawer.leagueId : null;
  const championshipProfileId =
    activeDrawer?.kind === 'championship' ? activeDrawer.championshipId : null;
  const showWrestlerSearch = activeDrawer?.kind === 'search';
  const gmOfficeTab = activeDrawer?.kind === 'gmOffice' ? activeDrawer.tab : null;

  const closeAllDrawers = () => dispatch({ type: 'SET_DRAWER_STACK', updater: [] });
  const popDrawer = () => dispatch({ type: 'SET_DRAWER_STACK', updater: (prev) => prev.slice(0, -1) });
  const drawerBack = drawerStack.length > 1 ? popDrawer : undefined;
  const drawerBreadcrumbs: BreadcrumbItem[] =
    drawerStack.length > 1
      ? drawerStack.map((entry, idx) => ({
          label: entry.label,
          onClick:
            idx < drawerStack.length - 1
              ? () => dispatch({ type: 'SET_DRAWER_STACK', updater: (prev) => prev.slice(0, idx + 1) })
              : undefined,
        }))
      : [];

  const liveProfileWrestler = profileTarget
    ? career.roster.find((w) => w.id === profileTarget.wrestler.id) ??
      career.retiredLegends.find((w) => w.id === profileTarget.wrestler.id) ??
      career.freeAgents.find((w) => w.id === profileTarget.wrestler.id) ??
      career.leagues
        .flatMap((l) => (l.roster?.length ? l.roster : l.topStars))
        .find((w) => w.id === profileTarget.wrestler.id) ??
      profileTarget.wrestler
    : null;
  const liveProfileIsOwned = Boolean(
    liveProfileWrestler && career.roster.some((w) => w.id === liveProfileWrestler.id)
  );
  const liveChampionship = championshipProfileId
    ? career.championships.find((c) => c.id === championshipProfileId) ??
      career.leagues.flatMap((l) => l.championships ?? []).find((c) => c.id === championshipProfileId) ??
      null
    : null;
  const isGameOver = career.screen === 'GAME_OVER';

  const handleGoToMarketFromWrestler = (wrestler: Wrestler, matchedLeagueId?: string) => {
    if (isGameOver) return;
    advanceFromShowResultsIfNeeded();
    closeAllDrawers();
    if (matchedLeagueId) {
      dispatch({
        type: 'SET_MARKET_INTENT',
        intent: { subTab: 'traspasos', leagueId: matchedLeagueId, wrestlerId: wrestler.id, nonce: Date.now() },
      });
    } else if (wrestler.retired) {
      dispatch({
        type: 'SET_MARKET_INTENT',
        intent: { subTab: 'leyendas', wrestlerId: wrestler.id, searchQuery: wrestler.name, nonce: Date.now() },
      });
    } else {
      dispatch({
        type: 'SET_MARKET_INTENT',
        intent: { subTab: 'agentes', wrestlerId: wrestler.id, searchQuery: wrestler.name, nonce: Date.now() },
      });
    }
    dispatch({ type: 'SET_TAB', tab: 'mercado' });
  };

  const handleGoToTransfersFromLeague = (leagueId: string) => {
    if (isGameOver) return;
    advanceFromShowResultsIfNeeded();
    closeAllDrawers();
    dispatch({
      type: 'SET_MARKET_INTENT',
      intent: { subTab: 'traspasos', leagueId, nonce: Date.now() },
    });
    dispatch({ type: 'SET_TAB', tab: 'mercado' });
  };

  return (
    <>
      {liveProfileWrestler && profileTarget && (
        <Suspense fallback={null}>
          <WrestlerProfileModal
            key={liveProfileWrestler.id}
            wrestler={liveProfileWrestler}
            isOwned={liveProfileIsOwned}
            companyName={career.brand.name}
            currentWeek={career.week}
            difficulty={career.brand.difficulty}
            playerPrestige={career.prestige}
            playerBudget={career.budget}
            playerFans={career.fans}
            womensDivisionUnlocked={career.womensDivisionUnlocked ?? true}
            championships={career.championships}
            rivalries={career.rivalries}
            roster={career.roster}
            tagTeams={career.tagTeams ?? []}
            leagues={career.leagues}
            onClose={closeAllDrawers}
            onBack={drawerBack}
            breadcrumbs={drawerBreadcrumbs}
            onEdit={
              !isGameOver && liveProfileIsOwned
                ? () => {
                    dispatch({ type: 'SET_EDITING_WRESTLER', wrestler: liveProfileWrestler });
                  }
                : undefined
            }
            onTrain={!isGameOver && liveProfileIsOwned ? () => actions.handleTrainWrestler(liveProfileWrestler.id) : undefined}
            onRecover={!isGameOver && liveProfileIsOwned ? () => actions.handleRecoverWrestler(liveProfileWrestler.id) : undefined}
            onTurn={
              !isGameOver && liveProfileIsOwned && career.budget >= 5000
                ? () => actions.handleTurnAlignment(liveProfileWrestler.id)
                : undefined
            }
            onNegotiateRenewal={
              !isGameOver && liveProfileIsOwned && !liveProfileWrestler.originLeagueName
                ? (offer) => actions.handleNegotiateRenewal(liveProfileWrestler.id, offer)
                : undefined
            }
            onOpenWrestler={openWrestlerProfile}
            onOpenLeague={openLeagueProfile}
            onOpenChampionship={openChampionshipProfile}
            onGoToMarket={!isGameOver ? handleGoToMarketFromWrestler : undefined}
            gmName={career.gm?.name}
            gmWrestlerRelation={career.gmWrestlerRelations?.[liveProfileWrestler.id]}
            onWrestlerTalk={!isGameOver ? actions.handleWrestlerOneOnOne : undefined}
          />
        </Suspense>
      )}

      {leagueProfileId && (
        <Suspense fallback={null}>
          <LeagueProfileModal
            key={leagueProfileId}
            leagueId={leagueProfileId}
            state={career}
            onClose={closeAllDrawers}
            onBack={drawerBack}
            breadcrumbs={drawerBreadcrumbs}
            onOpenWrestler={openWrestlerProfile}
            onOpenChampionship={openChampionshipProfile}
            onGoToTransfers={!isGameOver ? handleGoToTransfersFromLeague : undefined}
            onOpenGmOffice={!isGameOver ? openGmOffice : undefined}
            onSwitchCompany={!isGameOver ? actions.handleSwitchCompany : undefined}
            onNavigateTab={
              !isGameOver
                ? (tab) => {
                    advanceFromShowResultsIfNeeded();
                    closeAllDrawers();
                    if (tab === 'roster') {
                      dispatch({ type: 'SET_ROSTER_INTENT', intent: { tab: 'plantilla', nonce: Date.now() } });
                    }
                    dispatch({ type: 'SET_TAB', tab });
                  }
                : undefined
            }
          />
        </Suspense>
      )}

      {liveChampionship && (
        <Suspense fallback={null}>
          <ChampionshipProfileModal
            key={liveChampionship.id}
            championship={liveChampionship}
            state={career}
            onClose={closeAllDrawers}
            onBack={drawerBack}
            breadcrumbs={drawerBreadcrumbs}
            onOpenWrestler={openWrestlerProfile}
            onOpenWrestlerByRef={openWrestlerByRef}
            onOpenLeague={openLeagueProfile}
            onNavigateTab={
              !isGameOver
                ? (tab) => {
                    advanceFromShowResultsIfNeeded();
                    closeAllDrawers();
                    if (tab === 'roster') {
                      dispatch({ type: 'SET_ROSTER_INTENT', intent: { tab: 'campeonatos', nonce: Date.now() } });
                    }
                    dispatch({ type: 'SET_TAB', tab });
                  }
                : undefined
            }
          />
        </Suspense>
      )}

      {showWrestlerSearch && (
        <Suspense fallback={null}>
          <WrestlerSearchModal
            state={career}
            onSelectWrestler={(w, isOwned) => openWrestlerProfile(w, isOwned)}
            onClose={closeAllDrawers}
            onBack={drawerBack}
            breadcrumbs={drawerBreadcrumbs}
          />
        </Suspense>
      )}

      {gmOfficeTab !== null && (
        <Suspense fallback={null}>
          <GmOfficeModal
            isOpen
            initialTab={gmOfficeTab}
            state={career}
            onClose={closeAllDrawers}
            onBack={drawerBack}
            breadcrumbs={drawerBreadcrumbs}
            onUpdateGm={actions.handleUpdateGm}
            onDiplomaticAction={actions.handleGmDiplomaticAction}
            onWrestlerTalk={actions.handleWrestlerOneOnOne}
            onSwitchCompany={actions.handleSwitchCompany}
            onApplyForGmJob={actions.handleApplyForGmJob}
            onRespondToGmJobOffer={actions.handleRespondToGmJobOffer}
            onOpenLeague={(league) => openLeagueProfile(league.id)}
            onOpenWrestler={(w, readOnly) =>
              openWrestlerProfile(w, !readOnly && career.roster.some((x) => x.id === w.id))
            }
          />
        </Suspense>
      )}
    </>
  );
};

export const WorkspaceOverlaysHost: React.FC<{
  career: CareerState;
  actions: ReturnType<typeof useCareerActions>;
}> = ({ career, actions }) => {
  const { state, dispatch, setCareer, refreshSaveSlots, showNotice } = useCareerApp();
  return (
    <>
      {state.editingProfileWrestler && (
        <Suspense fallback={null}>
          <EditWrestlerModal
            wrestler={state.editingProfileWrestler}
            photoUsage={getPhotoUsageMap(career, state.editingProfileWrestler.id)}
            defaultNationality={career.brand.country}
            onSave={actions.handleSaveWrestlerCustom}
            onClose={() => dispatch({ type: 'SET_EDITING_WRESTLER', wrestler: null })}
          />
        </Suspense>
      )}

      {state.editingBrand && (
        <Suspense fallback={null}>
          <EditBrandModal
            brand={career.brand}
            onSave={actions.handleEditBrandSave}
            onClose={() => dispatch({ type: 'SET_EDITING_BRAND', open: false })}
          />
        </Suspense>
      )}

      {state.tutorialOpen && (
        <Suspense fallback={null}>
          <TutorialOverlay
            open={state.tutorialOpen}
            onNavigateTab={(tab) => dispatch({ type: 'SET_TAB', tab })}
            onClose={(completed) => {
              dispatch({ type: 'SET_TUTORIAL_OPEN', open: false });
              if (completed && !state.uiPrefs.tutorialCompleted) {
                dispatch({ type: 'SET_UI_PREFS', updater: (prev) => ({ ...prev, tutorialCompleted: true }) });
              }
            }}
          />
        </Suspense>
      )}

      {state.settingsOpen && (
        <Suspense fallback={null}>
          <SettingsDrawer
            open={state.settingsOpen}
            prefs={state.uiPrefs}
            soundEnabled={career.soundEnabled}
            career={career}
            onClose={() => dispatch({ type: 'SET_SETTINGS_OPEN', open: false })}
            onChangePrefs={(updater) => dispatch({ type: 'SET_UI_PREFS', updater })}
            onToggleSoundEnabled={(next) => setCareer((prev) => (prev ? { ...prev, soundEnabled: next } : prev))}
            onReplayTutorial={() => {
              dispatch({ type: 'SET_TAB', tab: 'hub' });
              dispatch({ type: 'SET_TUTORIAL_OPEN', open: true });
            }}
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
        </Suspense>
      )}
    </>
  );
};
