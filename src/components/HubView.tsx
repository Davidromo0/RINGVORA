import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Briefcase,
  Calendar,
  FileWarning,
  Lock,
  Play,
  Unlock,
} from './ui/icons';
import {
  ARENA_TIERS,
  CITY_PROFILES,
  COUNTRIES,
  WOMENS_DIVISION_MIN_PRESTIGE,
  WOMENS_DIVISION_UNLOCK_COST,
  getDifficultyEconomyProfile,
} from '../data/brands';
import { createPresetPlayerGm } from '../data/gms';
import { getSeasonAndCalendar } from '../engine/careerHistory';
import { findMainEventIndex } from '../engine/showPresentation';
import {
  buildPreMatchPreview,
  estimateBookingCost,
  estimateExpectedRevenue,
} from '../engine/simulator';
import { CareerState, WorkspaceTab, Wrestler } from '../types/game';
import { soundEngine } from '../utils/audio';
import { DynamicEventCard } from './DynamicEventCard';
import { EventLogo } from './events';
import { GmOfficeTab } from './GmOfficeModal';
import { GmPortrait } from './GmPortrait';
import { ContextualHint } from './TutorialOverlay';
import { Badge, Card, Tabs } from './ui';
import { buildInboxMessages, InboxFilter } from './hub/buildInboxMessages';
import { HubFeudsTab, HubObjectivesTab } from './hub/HubFeudsAndObjectives';
import { HubInboxTab } from './hub/HubInboxTab';
import { HubKpiStrip } from './hub/HubKpiStrip';
import { HubSummaryTab } from './hub/HubSummaryTab';

type HubSectionTab = 'resumen' | 'bandeja' | 'feudos' | 'objetivos';

interface HubViewProps {
  state: CareerState;
  playerGlobalRank: number;
  playerPower: number;
  bookedCount: number;
  hintsEnabled?: boolean;
  onDisableHints?: () => void;
  onOpenTutorial?: () => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onOpenIncomingOffers?: () => void;
  onAutoBook: () => void;
  onQuickWeek?: () => void;
  onOpenSimWeeks?: () => void;
  onResolveDynamicEvent: (optionId: string) => void;
  onDismissAlert: (alertId: string) => void;
  onDismissAllNonUrgentAlerts?: () => void;
  onRecoverWrestler: (wrestlerId: string) => void;
  onUnlockWomensDivision: () => void;
  onOpenProfile: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenWrestlerByRef?: (wrestlerId?: string, wrestlerName?: string) => void;
  onOpenLeague?: (leagueId: string) => void;
  onOpenChampionship?: (championshipId: string) => void;
  onOpenGmOffice?: (tab?: GmOfficeTab) => void;
}

export const HubView: React.FC<HubViewProps> = ({
  state,
  playerGlobalRank,
  playerPower,
  bookedCount,
  hintsEnabled = false,
  onDisableHints,
  onOpenTutorial,
  onNavigateTab,
  onOpenIncomingOffers,
  onAutoBook,
  onQuickWeek,
  onOpenSimWeeks,
  onResolveDynamicEvent,
  onDismissAlert,
  onDismissAllNonUrgentAlerts,
  onRecoverWrestler,
  onUnlockWomensDivision,
  onOpenProfile,
  onOpenWrestlerByRef,
  onOpenLeague,
  onOpenChampionship: _onOpenChampionship,
  onOpenGmOffice,
}) => {
  const [sectionTab, setSectionTab] = useState<HubSectionTab>('resumen');
  const [inboxFilter, setInboxFilter] = useState<InboxFilter>('todos');
  const [selectedMsgId, setSelectedMsgId] = useState<string | null>(null);
  const [showRankingsDrawer, setShowRankingsDrawer] = useState<boolean>(false);
  const eventCardRef = useRef<HTMLDivElement | null>(null);

  const activeGm =
    state.gm ??
    createPresetPlayerGm({
      nationality: state.brand.country,
      accentColor: state.brand.primaryColor,
    });
  const calendar = getSeasonAndCalendar(state.week);
  const isPPV = state.week % 4 === 0;
  const weeksToPPV = isPPV ? 0 : 4 - (state.week % 4);
  const arena = ARENA_TIERS[state.arenaTierIndex] ?? ARENA_TIERS[0];
  const cityInfo = CITY_PROFILES[state.brand.city];
  const eco = getDifficultyEconomyProfile(state.brand.difficulty);
  const estimatedCost = estimateBookingCost(state);
  const expectedRevenue = estimateExpectedRevenue(state);
  const expectedNet = expectedRevenue - estimatedCost;

  const expectedShowRating = useMemo(() => {
    const slotRatings: number[] = [];
    const mainEventIdx = findMainEventIndex(state.booking);
    state.booking.forEach((slot, idx) => {
      const participants = [
        slot.wrestlerAId,
        slot.wrestlerBId,
        slot.wrestlerCId,
        slot.wrestlerDId,
      ]
        .map((id) => state.roster.find((w) => w.id === id))
        .filter((w): w is Wrestler => Boolean(w));
      if (participants.length === 0) return;
      const prev = buildPreMatchPreview({
        state,
        slot,
        participants,
        isMainEvent: idx === mainEventIdx,
      });
      slotRatings.push(prev.estimatedStars);
    });
    if (slotRatings.length === 0) return null;
    const avg = slotRatings.reduce((a, b) => a + b, 0) / slotRatings.length;
    return Number(avg.toFixed(2));
  }, [state]);

  const injuredList = state.roster.filter((w) => w.injuredWeeks > 0);
  const fatiguedList = state.roster.filter((w) => w.injuredWeeks === 0 && w.stamina < 55);
  const expiringContracts = state.roster
    .filter((w) => !w.originLeagueName && w.contractWeeks <= 12)
    .sort((a, b) => a.contractWeeks - b.contractWeeks);
  const urgentContracts = expiringContracts.filter((w) => w.contractWeeks <= 4);
  const pendingIncomingOffers = (state.incomingOffers ?? []).filter(
    (o) => o.status === 'pendiente'
  );
  const activeRivalriesCount = state.rivalries.filter((r) => !r.resolved).length;

  const canUnlockWomen =
    state.womensDivisionUnlocked === false &&
    state.prestige >= WOMENS_DIVISION_MIN_PRESTIGE &&
    state.budget >= WOMENS_DIVISION_UNLOCK_COST;

  const domesticLeagues = state.leagues.filter((l) => l.country === state.brand.country);
  const domesticRank =
    [
      { id: 'player', fans: state.fans },
      ...domesticLeagues.map((l) => ({ id: l.id, fans: l.fans })),
    ]
      .sort((a, b) => b.fans - a.fans)
      .findIndex((x) => x.id === 'player') + 1;

  const inboxMessages = useMemo(
    () =>
      buildInboxMessages({
        state,
        eco,
        arenaName: arena.name,
        arenaCapacity: arena.capacity,
        activeGmName: activeGm.name,
        expiringContracts,
        injuredList,
        onOpenProfile,
        onOpenWrestlerByRef,
        onOpenLeague,
        onOpenIncomingOffers,
        onRecoverWrestler,
        onNavigateTab,
      }),
    [
      state,
      eco,
      arena.name,
      arena.capacity,
      activeGm.name,
      expiringContracts,
      injuredList,
      onOpenProfile,
      onOpenWrestlerByRef,
      onOpenLeague,
      onOpenIncomingOffers,
      onRecoverWrestler,
      onNavigateTab,
    ]
  );

  const filteredMessages = useMemo(
    () =>
      inboxFilter === 'todos'
        ? inboxMessages
        : inboxMessages.filter((m) => m.category === inboxFilter),
    [inboxMessages, inboxFilter]
  );

  const selectedMessage =
    filteredMessages.find((m) => m.id === selectedMsgId) ?? filteredMessages[0] ?? null;

  const inboxCounts = useMemo(
    () => ({
      todos: inboxMessages.length,
      gm: inboxMessages.filter((m) => m.category === 'gm').length,
      agentes: inboxMessages.filter((m) => m.category === 'agentes').length,
      directiva: inboxMessages.filter((m) => m.category === 'directiva').length,
      prensa: inboxMessages.filter((m) => m.category === 'prensa').length,
    }),
    [inboxMessages]
  );

  const lastShow = state.lastShowOutcome;
  const bookingComplete = bookedCount >= state.booking.length && state.booking.length > 0;

  // Single "Decisión principal" CTA (strict priority order)
  const primaryDecision = useMemo(() => {
    if (state.pendingEvent) {
      return {
        label: 'Resolver evento pendiente',
        hint: state.pendingEvent.title,
        icon: <AlertTriangle className="w-4 h-4 shrink-0" />,
        toneClass: 'bg-amber-400 hover:bg-amber-300 text-[#0B0E14]',
        onClick: () => {
          soundEngine.playClick();
          eventCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        },
      };
    }
    if (urgentContracts.length > 0) {
      const target = urgentContracts[0];
      return {
        label: `Renovar contrato (${urgentContracts.length})`,
        hint: `${target.name} vence en ${target.contractWeeks} sem.`,
        icon: <FileWarning className="w-4 h-4 shrink-0" />,
        toneClass: 'bg-red-500 hover:bg-red-400 text-white',
        onClick: () => {
          soundEngine.playClick();
          onOpenProfile(target, true);
        },
      };
    }
    if (!bookingComplete) {
      return {
        label: `Armar show (${bookedCount}/${state.booking.length})`,
        hint: 'Completa los segmentos de la cartelera semanal',
        icon: <ArrowRight className="w-4 h-4 shrink-0" />,
        toneClass: 'bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14]',
        onClick: () => {
          soundEngine.playClick();
          onNavigateTab('cartelera');
        },
      };
    }
    return {
      label: 'Emitir show',
      hint: 'Cartelera lista para salir al aire',
      icon: <Play className="w-4 h-4 shrink-0 fill-current" />,
      toneClass: 'bg-emerald-500 hover:bg-emerald-400 text-[#0B0E14]',
      onClick: () => {
        soundEngine.playClick();
        onNavigateTab('cartelera');
      },
    };
  }, [
    state.pendingEvent,
    state.booking.length,
    urgentContracts,
    bookingComplete,
    bookedCount,
    onOpenProfile,
    onNavigateTab,
  ]);

  const seasonObjectives = useMemo(() => {
    const fanMilestones = [50000, 100000, 250000, 500000, 1000000];
    const nextFanGoal = fanMilestones.find((m) => state.fans < m) ?? 1000000;
    const prestigeMilestones = [45, 60, 75, 90, 100];
    const nextPrestigeGoal = prestigeMilestones.find((p) => state.prestige < p) ?? 100;
    const bestRating = state.history.reduce((mx, h) => Math.max(mx, h.overallRating), 0);
    const targetStars = bestRating >= 3.75 ? 4.25 : 3.75;
    const targetGlobalRank = playerGlobalRank <= 3 ? 1 : 5;
    const rankProgress =
      playerGlobalRank <= targetGlobalRank
        ? 100
        : Math.max(12, Math.round(((12 - playerGlobalRank) / (12 - targetGlobalRank)) * 100));

    return [
      {
        id: 'obj_rank',
        label:
          targetGlobalRank === 1
            ? 'Alcanzar #1 del Ranking Mundial'
            : `Entrar al Top ${targetGlobalRank} Mundial`,
        valueLabel: `#${playerGlobalRank} / 11`,
        pct: rankProgress,
        done: playerGlobalRank <= targetGlobalRank,
        tone: 'gold' as const,
      },
      {
        id: 'obj_fans',
        label: `Superar ${nextFanGoal.toLocaleString('es-ES')} fans`,
        valueLabel: `${Math.round(state.fans / 1000)}k / ${Math.round(nextFanGoal / 1000)}k`,
        pct: Math.min(100, Math.round((state.fans / nextFanGoal) * 100)),
        done: state.fans >= nextFanGoal,
        tone: 'sky' as const,
      },
      {
        id: 'obj_prestige',
        label: `Alcanzar Prestigio ${nextPrestigeGoal}`,
        valueLabel: `${state.prestige} / ${nextPrestigeGoal}`,
        pct: Math.min(100, Math.round((state.prestige / nextPrestigeGoal) * 100)),
        done: state.prestige >= nextPrestigeGoal,
        tone: 'emerald' as const,
      },
      {
        id: 'obj_show',
        label: `Emitir show de ${targetStars.toFixed(2)}★+ con caja positiva`,
        valueLabel: bestRating > 0 ? `${bestRating.toFixed(2)}★` : 'Sin shows',
        pct: Math.min(100, Math.round((bestRating / targetStars) * 100)),
        done: bestRating >= targetStars && state.budget > 0,
        tone: 'gold' as const,
      },
    ];
  }, [state.fans, state.prestige, state.history, state.budget, playerGlobalRank]);

  const urgentInboxCount = inboxMessages.filter((m) => m.urgent).length;

  return (
    <div className="rs-land-compact-stack space-y-5">
      {hintsEnabled && onDisableHints && (
        <div className="rs-land-hide">
          <ContextualHint
            title="Pista de Dirección"
            text="Usa el botón principal superior para avanzar sin perderte y navega entre Resumen, Bandeja, Feudos y Objetivos."
            onDisableHints={onDisableHints}
            onOpenTutorial={onOpenTutorial}
          />
        </div>
      )}

      {/* Compact Broadcast Header with SINGLE Primary Decision CTA */}
      <Card padding="md" accent="gold" className="rs-land-tight-pad">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 lg:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <EventLogo brandKey={calendar.isSeasonFinale ? 'magno_evento' : isPPV ? 'ppv' : 'semanal'} size="sm" showAura={calendar.isSeasonFinale || isPPV} />
            <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <Badge tone={calendar.isSeasonFinale ? 'red' : isPPV ? 'red' : 'gold'}>
                {calendar.isSeasonFinale ? 'Cumbre Eterna' : isPPV ? 'Noche de PPV' : `PPV en ${weeksToPPV}s`}
              </Badge>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0B0E14] border border-white/10 text-xs font-medium text-slate-200">
                <Calendar className="w-3 h-3 text-[#E5A93C]" />
                T{calendar.season} · {calendar.monthName} (S{calendar.seasonWeek}/48)
              </span>
              <span className="text-slate-400 truncate rs-land-hide">
                {state.brand.city}, {COUNTRIES[state.brand.country].name}
                {cityInfo ? ` · ${cityInfo.localArena}` : ''}
              </span>
            </div>
            <h1 className="rs-land-title font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight truncate">
              {state.brand.name}
            </h1>
            <div className="rs-land-hide flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
              {state.brand.motto && (
                <p className="italic text-[#E5A93C] truncate">&ldquo;{state.brand.motto}&rdquo;</p>
              )}
              <span className="text-slate-400">{calendar.nextMilestoneText}</span>
            </div>
            {onOpenGmOffice && (
              <div className="pt-0.5 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenGmOffice('perfil');
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[36px] rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/10 hover:border-[#E5A93C]/50 text-xs transition-colors cursor-pointer"
                >
                  <div className="w-5 h-5 rounded overflow-hidden border border-white/15 shrink-0">
                    <GmPortrait
                      portraitUrl={activeGm.portraitUrl}
                      avatar={activeGm.avatar}
                      accentColor={activeGm.accentColor}
                      name={activeGm.name}
                      age={activeGm.age}
                      gender={activeGm.gender}
                    />
                  </div>
                  <span className="text-slate-200 font-semibold">{activeGm.name}</span>
                  <span className="text-[#E5A93C] font-mono-tabular">Rep. {activeGm.reputation}</span>
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenGmOffice('empresas');
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[36px] rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/10 hover:border-sky-400/50 text-xs text-sky-300 font-medium transition-colors cursor-pointer"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  Cambiar Empresa
                </button>
              </div>
            )}
          </div></div>

          <div className="flex flex-col items-stretch md:items-end gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="hub-primary-decision"
              onClick={primaryDecision.onClick}
              className={`px-4 py-2 min-h-[42px] rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${primaryDecision.toneClass}`}
            >
              {primaryDecision.icon}
              <span>{primaryDecision.label}</span>
            </button>
            {(onQuickWeek || onOpenSimWeeks) && (
              <div className="flex items-center gap-1.5">
                {onQuickWeek && (
                  <button type="button" data-testid="hub-quick-week" onClick={() => { soundEngine.playClick(); onQuickWeek(); }} className="flex-1 md:flex-initial min-h-[36px] px-2.5 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 hover:border-[#E5A93C]/50 text-xs font-semibold text-slate-200 whitespace-nowrap cursor-pointer">
                    Semana rápida
                  </button>
                )}
                {onOpenSimWeeks && (
                  <button type="button" data-testid="hub-sim-weeks" onClick={() => { soundEngine.playClick(); onOpenSimWeeks(); }} className="flex-1 md:flex-initial min-h-[36px] px-2.5 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 hover:border-[#E5A93C]/50 text-xs font-semibold text-[#E5A93C] whitespace-nowrap cursor-pointer">
                    Simular N sem.
                  </button>
                )}
              </div>
            )}
            <span className="rs-land-hide text-xs text-slate-400 md:text-right">{primaryDecision.hint}</span>
          </div>
        </div>
      </Card>

      {state.pendingEvent && (
        <div ref={eventCardRef}>
          <DynamicEventCard
            event={state.pendingEvent}
            involvedWrestler={
              state.roster.find((w) => w.id === state.pendingEvent?.involvedWrestlerId) ??
              state.retiredLegends.find((w) => w.id === state.pendingEvent?.involvedWrestlerId)
            }
            secondaryWrestler={
              state.pendingEvent.secondaryWrestlerId
                ? state.roster.find((w) => w.id === state.pendingEvent?.secondaryWrestlerId)
                : undefined
            }
            leagues={state.leagues}
            onOpenWrestler={(w) => onOpenProfile(w, true)}
            onOpenLeague={onOpenLeague}
            onChoose={onResolveDynamicEvent}
          />
        </div>
      )}

      {state.womensDivisionUnlocked === false && (
        <Card padding="md" className="border-[#E5A93C]/35">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                División Femenil aún bloqueada
              </div>
              <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                Alcanza{' '}
                <span className="font-mono-tabular font-semibold text-white">
                  Prestigio {WOMENS_DIVISION_MIN_PRESTIGE}+
                </span>{' '}
                (actual {state.prestige}) e invierte{' '}
                <span className="font-mono-tabular font-semibold text-white">
                  ${WOMENS_DIVISION_UNLOCK_COST.toLocaleString('es-ES')}
                </span>{' '}
                para inaugurar la división y su campeonato oficial.
              </p>
            </div>
            <button
              type="button"
              disabled={!canUnlockWomen}
              onClick={() => {
                soundEngine.playClick();
                onUnlockWomensDivision();
              }}
              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#E5A93C] hover:bg-[#eab654] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-[#0B0E14] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Unlock className="w-4 h-4" />
              Abrir División (${(WOMENS_DIVISION_UNLOCK_COST / 1000).toFixed(0)}k)
            </button>
          </div>
        </Card>
      )}

      {/* 4-Card Weekly KPI Strip */}
      <HubKpiStrip
        budget={state.budget}
        expectedNet={expectedNet}
        expectedShowRating={expectedShowRating}
        lastShow={lastShow}
        bookedCount={bookedCount}
        totalSlots={state.booking.length}
        bookingComplete={bookingComplete}
        fans={state.fans}
        arena={arena}
        playerGlobalRank={playerGlobalRank}
        domesticRank={domesticRank}
        prestige={state.prestige}
        onNavigateTab={onNavigateTab}
      />

      {/* Primary Hub Tabs: Resumen | Bandeja | Feudos | Objetivos */}
      <Tabs<HubSectionTab>
        value={sectionTab}
        onChange={(next) => {
          soundEngine.playClick();
          setSectionTab(next);
        }}
        items={[
          { id: 'resumen', label: 'Resumen' },
          {
            id: 'bandeja',
            label: 'Bandeja',
            badge: inboxCounts.todos,
            badgeTone: urgentInboxCount > 0 ? 'red' : 'neutral',
          },
          { id: 'feudos', label: 'Feudos', badge: activeRivalriesCount },
          {
            id: 'objetivos',
            label: 'Objetivos',
            badge: `${seasonObjectives.filter((o) => o.done).length}/${seasonObjectives.length}`,
            badgeTone: 'gold',
          },
        ]}
      />

      {sectionTab === 'resumen' && (
        <HubSummaryTab
          state={state}
          playerGlobalRank={playerGlobalRank}
          playerPower={playerPower}
          bookedCount={bookedCount}
          bookingComplete={bookingComplete}
          pendingIncomingOffers={pendingIncomingOffers}
          expiringContracts={expiringContracts}
          injuredList={injuredList}
          fatiguedList={fatiguedList}
          showRankingsDrawer={showRankingsDrawer}
          onToggleRankings={() => setShowRankingsDrawer((v) => !v)}
          onAutoBook={onAutoBook}
          onNavigateTab={onNavigateTab}
          onOpenIncomingOffers={onOpenIncomingOffers}
          onOpenProfile={onOpenProfile}
          onOpenLeague={onOpenLeague}
        />
      )}

      {sectionTab === 'bandeja' && (
        <HubInboxTab
          inboxFilter={inboxFilter}
          onChangeFilter={setInboxFilter}
          inboxCounts={inboxCounts}
          filteredMessages={filteredMessages}
          selectedMessage={selectedMessage}
          onSelectMessage={setSelectedMsgId}
          hasPendingEvent={Boolean(state.pendingEvent)}
          hasUrgentExpiry={urgentContracts.length > 0}
          inDebt={state.budget < 0}
          onDismissAlert={onDismissAlert}
          onDismissAllNonUrgentAlerts={onDismissAllNonUrgentAlerts}
        />
      )}

      {sectionTab === 'feudos' && (
        <HubFeudsTab
          state={state}
          onNavigateTab={onNavigateTab}
          onOpenProfile={onOpenProfile}
        />
      )}

      {sectionTab === 'objetivos' && (
        <HubObjectivesTab state={state} seasonObjectives={seasonObjectives} />
      )}
    </div>
  );
};
