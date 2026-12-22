import React, { Suspense, lazy } from 'react';
import type { CareerState, WorkspaceTab } from '../types/game';
import type { CareerAppContextValue } from './store';
import type { useCareerActions } from './useCareerActions';

const SimWeeksModal = lazy(() =>
  import('../components/hub/SimWeeksModal').then((m) => ({ default: m.SimWeeksModal }))
);
const LegacyGalaModal = lazy(() =>
  import('../components/hub/LegacyGalaModal').then((m) => ({ default: m.LegacyGalaModal }))
);
const CommandPaletteModal = lazy(() =>
  import('../components/CommandPaletteModal').then((m) => ({ default: m.CommandPaletteModal }))
);
const ManagementDepthPanel = lazy(() =>
  import('../components/ManagementDepthPanel').then((m) => ({ default: m.ManagementDepthPanel }))
);
const EconomyDepthDrawer = lazy(() =>
  import('../components/EconomyDepthDrawer').then((m) => ({ default: m.EconomyDepthDrawer }))
);
const LivingUniverseDrawer = lazy(() =>
  import('../components/LivingUniverseDrawer').then((m) => ({ default: m.LivingUniverseDrawer }))
);
const CareerEventsDrawer = lazy(() =>
  import('../components/CareerEventsDrawer').then((m) => ({ default: m.CareerEventsDrawer }))
);
const TournamentsDrawer = lazy(() =>
  import('../components/TournamentsDrawer').then((m) => ({ default: m.TournamentsDrawer }))
);
const SpecialEventsDrawer = lazy(() =>
  import('../components/SpecialEventsDrawer').then((m) => ({ default: m.SpecialEventsDrawer }))
);

interface SecondaryDrawersHostProps {
  career: CareerState | null;
  rulesComplexity: CareerAppContextValue['state']['uiPrefs']['rulesComplexity'];
  actions: ReturnType<typeof useCareerActions>;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  depthOpen: boolean;
  setDepthOpen: (open: boolean) => void;
  economyOpen: boolean;
  setEconomyOpen: (open: boolean) => void;
  universeOpen: boolean;
  setUniverseOpen: (open: boolean) => void;
  careerEventsOpen: boolean;
  setCareerEventsOpen: (open: boolean) => void;
  tournamentsOpen: boolean;
  setTournamentsOpen: (open: boolean) => void;
  specialEventsOpen: boolean;
  setSpecialEventsOpen: (open: boolean) => void;
  simWeeksOpen: boolean;
  setSimWeeksOpen: (open: boolean) => void;
  setInspectingSimShow: (val: boolean) => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onOpenSettings: () => void;
  onOpenSaves: () => void;
  pushDrawerEntry: CareerAppContextValue['pushDrawerEntry'];
  showNotice: CareerAppContextValue['showNotice'];
  setCareer: React.Dispatch<React.SetStateAction<CareerState | null>>;
  persistCareerNow: CareerAppContextValue['persistCareerNow'];
}

export const SecondaryDrawersHost: React.FC<SecondaryDrawersHostProps> = ({
  career,
  rulesComplexity,
  actions,
  paletteOpen,
  setPaletteOpen,
  depthOpen,
  setDepthOpen,
  economyOpen,
  setEconomyOpen,
  universeOpen,
  setUniverseOpen,
  careerEventsOpen,
  setCareerEventsOpen,
  tournamentsOpen,
  setTournamentsOpen,
  specialEventsOpen,
  setSpecialEventsOpen,
  simWeeksOpen,
  setSimWeeksOpen,
  setInspectingSimShow,
  onNavigateTab,
  onOpenSettings,
  onOpenSaves,
  pushDrawerEntry,
  showNotice,
  setCareer,
  persistCareerNow,
}) => {
  if (!career) return null;

  const isAdvanced = rulesComplexity !== 'simple';
  const latestSeason = [...(career.universeHistory ?? [])].sort((a, b) => b.season - a.season)[0];
  const shouldShowGala =
    career.screen === 'PLAYING' &&
    !simWeeksOpen &&
    Boolean(latestSeason && latestSeason.season > (career.lastCelebratedSeason ?? 0));

  return (
    <>
      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPaletteModal
            open={paletteOpen}
            state={career}
            onClose={() => setPaletteOpen(false)}
            onNavigateTab={onNavigateTab}
            onBroadcastShow={actions.handleBroadcastShow}
            onOpenAutoBook={() => onNavigateTab('cartelera')}
            onOpenSettings={onOpenSettings}
            onOpenSaves={onOpenSaves}
            onOpenSimWeeks={() => setSimWeeksOpen(true)}
            onOpenDetailedSearch={() => pushDrawerEntry({ kind: 'search', label: 'Buscador' })}
            onOpenDepthPanel={isAdvanced ? () => setDepthOpen(true) : undefined}
            onOpenEconomyPanel={isAdvanced ? () => setEconomyOpen(true) : undefined}
            onOpenLivingUniverse={isAdvanced ? () => setUniverseOpen(true) : undefined}
            onOpenCareerEvents={isAdvanced ? () => setCareerEventsOpen(true) : undefined}
            onOpenTournaments={() => setTournamentsOpen(true)}
            onOpenSpecialEvents={() => setSpecialEventsOpen(true)}
            onSelectWrestler={(w, isOwned) =>
              pushDrawerEntry({ kind: 'wrestler', wrestler: w, isOwned, label: w.name })
            }
            onSelectChampionship={(championshipId) => {
              const champ =
                career.championships.find((c) => c.id === championshipId) ??
                career.leagues.flatMap((l) => l.championships ?? []).find((c) => c.id === championshipId);
              if (champ) {
                pushDrawerEntry({ kind: 'championship', championshipId, label: champ.name });
              }
            }}
            onSelectLeague={(leagueId) => {
              const lig = career.leagues.find((l) => l.id === leagueId);
              if (lig) {
                pushDrawerEntry({ kind: 'league', leagueId, label: lig.shortCode });
              }
            }}
          />
        </Suspense>
      )}
      {depthOpen && isAdvanced && (
        <Suspense fallback={null}>
          <ManagementDepthPanel
            career={career}
            rulesComplexity={rulesComplexity}
            onClose={() => setDepthOpen(false)}
            onHoldMeeting={actions.handleHoldLockerRoomMeeting}
            onSetRecoveryPlan={actions.handleSetRecoveryPlan}
            onSetLoadManagement={actions.handleSetLoadManagement}
            onUpgradeStaff={actions.handleUpgradeStaff}
            onSetDirective={actions.handleSetCreativeDirective}
          />
        </Suspense>
      )}
      {economyOpen && isAdvanced && (
        <Suspense fallback={null}>
          <EconomyDepthDrawer
            career={career}
            onClose={() => setEconomyOpen(false)}
            onAttachClause={actions.handleAttachAdvancedClause}
            onExerciseClubOption={actions.handleExerciseClubOption}
            onSetTvTerms={actions.handleSetTvTerms}
            onRenewTvEarly={actions.handleRenewTvEarly}
          />
        </Suspense>
      )}
      {universeOpen && isAdvanced && (
        <Suspense fallback={null}>
          <LivingUniverseDrawer
            career={career}
            onClose={() => setUniverseOpen(false)}
            onResolveEvent={actions.handleResolveEmergentStory}
          />
        </Suspense>
      )}
      {careerEventsOpen && isAdvanced && (
        <Suspense fallback={null}>
          <CareerEventsDrawer
            career={career}
            onClose={() => setCareerEventsOpen(false)}
            onOpenDraftWindow={actions.handleOpenDraftWindow}
            onDraftProspect={actions.handleDraftProspect}
            onRefreshGuests={actions.handleRefreshGuestStars}
            onBookGuestStar={actions.handleBookGuestStar}
          />
        </Suspense>
      )}
      {specialEventsOpen && (
        <Suspense fallback={null}>
          <SpecialEventsDrawer
            career={career}
            onClose={() => setSpecialEventsOpen(false)}
            onScheduleEvent={actions.handleScheduleSpecialEvent}
            onCancelEvent={actions.handleCancelSpecialEvent}
            onStartTour={actions.handleStartInternationalTour}
            onCancelTour={actions.handleCancelInternationalTour}
            onApplyTitleShot={actions.handleApplyTitleShot}
            onDismissTitleShot={actions.handleDismissTitleShot}
            onOpenTournaments={() => {
              setSpecialEventsOpen(false);
              setTournamentsOpen(true);
            }}
          />
        </Suspense>
      )}
      {tournamentsOpen && (
        <Suspense fallback={null}>
          <TournamentsDrawer
            career={career}
            onClose={() => setTournamentsOpen(false)}
            onCreateTournament={actions.handleCreateTournament}
            onResolveMatch={actions.handleResolveTournamentMatch}
            onAutoResolveTournament={actions.handleAutoResolveTournament}
            onSimulateRoyalRumble={actions.handleSimulateRoyalRumble}
            onAbandonTournament={actions.handleAbandonTournament}
          />
        </Suspense>
      )}
      {simWeeksOpen && (
        <Suspense fallback={null}>
          <SimWeeksModal
            currentWeek={career.week}
            budget={career.budget}
            onClose={() => setSimWeeksOpen(false)}
            onRunSimulation={(weeks, opts) => actions.handleSimulateMultipleWeeks(weeks, opts)}
            onRunSimulationAsync={(weeks, opts, hooks) =>
              actions.handleSimulateMultipleWeeksAsync(weeks, opts, hooks)
            }
            onInspectLastShow={() => {
              setSimWeeksOpen(false);
              if (career.lastShowOutcome) {
                setInspectingSimShow(true);
              }
            }}
          />
        </Suspense>
      )}
      {shouldShowGala && latestSeason && (
        <Suspense fallback={null}>
          <LegacyGalaModal
            state={career}
            initialTab="gala"
            targetSeason={latestSeason.season}
            onNotify={showNotice}
            onClose={() => {
              setCareer((prev) => {
                if (!prev) return prev;
                const updated = { ...prev, lastCelebratedSeason: latestSeason.season };
                void persistCareerNow(updated);
                return updated;
              });
            }}
          />
        </Suspense>
      )}
    </>
  );
};
