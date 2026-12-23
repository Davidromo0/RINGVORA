import { ARENA_TIERS, COUNTRIES, TV_DEALS } from '../data/brands';
import {
  addFactionMember,
  createFaction,
  dissolveFaction,
  removeFactionMember,
  setFactionLeader,
  setFactionRelation,
} from '../engine/factionsSystem';
import {
  GmDiplomaticAction,
  GmWrestlerTalkAction,
  applyForGmJob,
  executeGmDiplomaticAction,
  performWrestlerOneOnOne,
  respondToGmJobOffer,
  switchPlayerCompany,
} from '../engine/gmSystem';
import { evaluateCounterIncomingOffer, resolveIncomingTransferOffer } from '../engine/incomingOffers';
import { resolveEmergentStoryEvent } from '../engine/livingUniverse';
import {
  bookGuestStarAppearance,
  draftProspectToRoster,
  openDraftWindowNow,
  refreshGuestStarsNow,
} from '../engine/careerEvents';
import {
  abandonTournament,
  autoResolveTournament,
  createTournament,
  resolveTournamentMatch,
  simulateRoyalRumble,
} from '../engine/tournaments';
import {
  applyTitleShotToBooking,
  cancelInternationalTour,
  cancelSpecialEvent,
  dismissTitleShot,
  scheduleSpecialEvent,
  startInternationalTour,
} from '../engine/specialEvents';
import { calculateVisaCost, evaluateCompanyCommercialAccess } from '../engine/negotiations';
import {
  assignAcademyMentor,
  fireScoutSpecialist,
  hireScoutSpecialist,
  launchScoutingMission,
  loanOutAcademyProspect,
  promoteAcademyProspect,
  upgradeFacility,
} from '../engine/scoutingSystem';
import {
  applyDynamicEventChoice,
  applyWrestlerRecovery,
  applyWrestlerTraining,
  buildAutoBookedSlots,
  isWrestlerEligibleForChampionship,
  repayBankLoan,
  retireVacantChampionship,
  simulateWeekShow,
  takeBankLoan,
  unlockWomensDivision,
} from '../engine/simulator';
import {
  advanceStoryArcsAfterShow,
  cancelStoryArc,
  resolvePpvPressConference,
  resolveStoryArcDecision,
  startStoryArc,
} from '../engine/storyArcs';
import { resolvePpvPrepActivity } from '../engine/ppvPrep';
import {
  holdLockerRoomMeeting,
  setCreativeDirective,
  setWrestlerLoadManagement,
  setWrestlerRecoveryPlan,
  upgradeStaffMember,
} from '../engine/managementDepth';
import {
  acquireRivalPromotion,
  setSubBrandRole,
  transferWrestlerWithSubBrand,
} from '../engine/marketEvolution';
import {
  attachAdvancedClause,
  exerciseClubOption,
  renewTvDealEarly,
  setTvContractTerms,
} from '../engine/economyDepth';
import type {
  ContractClause,
  CreativeDirective,
  RecoveryPlan,
  ScoutingMissionFocus,
  StaffRole,
  SubBrandRole,
  ThemedShowId,
  TournamentFormat,
  TvContractTerms,
  WrestlerLoadManagement,
} from '../types/game';
import {
  MultiWeekSimOptions,
  MultiWeekSimSummary,
  applyBatchRenewals,
  simulateMultipleWeeks,
  simulateQuickWeek,
} from '../engine/weeklyOps';
import {
  runMultiWeekSimulationAsync,
  type AsyncSimRunResult,
  type SimProgressEvent,
} from '../engine/simWorkerClient';
import {
  BookingSlot,
  CareerState,
  ChampionshipDivision,
  CountryCode,
  FactionAlignment,
  FactionStyle,
  GmProfile,
  PromotionFacilities,
  SlotCategory,
  StoryArcTemplateId,
  WrestlerNegotiationOffer,
  WrestlingStyle,
} from '../types/game';
import { soundEngine } from '../utils/audio';
import { recordLocalFunnelEvent } from '../utils/telemetry';
import {
  CustomWrestlerPayload,
  addBookingSlotInState,
  clearBookingInState,
  createChampionshipInState,
  createTagTeamInState,
  evaluateAndApplyRenewal,
  releaseWrestlerInState,
  removeBookingSlotInState,
  renameTagTeamInState,
  renewWrestlerContractInState,
  reorderBookingSlotsInState,
  saveCustomWrestlerInState,
  setChampionshipHolderInState,
  swapTagTeamMemberInState,
  turnWrestlerAlignmentInState,
  updateBookingSlotInState,
} from './handlers/bookingAndRosterHandlers';
import {
  executeTradeInState,
  loanForeignStarInState,
  negotiatePreContractInState,
  scoutMarketInState,
  signFreeAgentWithOffer,
} from './handlers/marketAndSocialHandlers';
import {
  counterProgramInState,
  createRivalryInState,
  extendLoanInState,
  inviteRetiredLegendInState,
  launchMarketingInState,
  signTvDealInState,
  startInternationalCollabInState,
  toggleSponsorInState,
  upgradeArenaInState,
  upgradeTrainingInState,
} from './handlers/socialAndFinanceHandlers';
import { useCareerApp } from './store';

export function useCareerActions() {
  const { state, dispatch, metrics, setCareer, showNotice, persistCareerNow } = useCareerApp();
  const career = state.career;

  const handleUpdateSlot = (slotIndex: number, patch: Partial<BookingSlot>) =>
    setCareer((prev) => (prev ? updateBookingSlotInState(prev, slotIndex, patch) : prev));

  const handleAddSlot = (category: SlotCategory) => {
    setCareer((prev) => (prev ? addBookingSlotInState(prev, category) : prev));
    showNotice('Nuevo espacio añadido a la cartelera.');
  };

  const handleRemoveSlot = (slotIndex: number) =>
    setCareer((prev) => (prev ? removeBookingSlotInState(prev, slotIndex) : prev));

  const handleClearBooking = () =>
    setCareer((prev) => (prev ? clearBookingInState(prev) : prev));

  const handleReorderSlots = (fromIndex: number, toIndex: number) =>
    setCareer((prev) => (prev ? reorderBookingSlotsInState(prev, fromIndex, toIndex) : prev));

  const handleApplyBookedSlots = (slots: BookingSlot[]) => {
    setCareer((prev) => (prev ? { ...prev, booking: slots } : prev));
    showNotice('Cartelera aplicada. Revisa o ajusta cualquier segmento cuando quieras.');
  };

  const handleAutoBook = () => {
    setCareer((prev) => {
      if (!prev) return prev;
      if (prev.roster.filter((w) => w.injuredWeeks === 0).length < 2) {
        showNotice('No hay suficientes luchadores sanos para armar una cartelera.');
        return prev;
      }
      showNotice(
        'Cartelera completa sugerida por división (combates y segmentos extras). Revisa o ajusta a tu gusto.'
      );
      return { ...prev, booking: buildAutoBookedSlots(prev) };
    });
  };

  const handleResolveDynamicEvent = (optionId: string) =>
    setCareer((prev) => {
      if (!prev) return prev;
      const { nextState, feedback } = applyDynamicEventChoice(prev, optionId);
      showNotice(feedback);
      return nextState;
    });

  const recordShowMilestones = (nextState: CareerState) => {
    const optedIn = state.uiPrefs.localAnalyticsOptIn;
    if (!optedIn) return;
    const key = nextState.brand.shortCode;
    if (nextState.history.length >= 1) {
      recordLocalFunnelEvent('primer_show', {
        optedIn,
        week: nextState.week,
        meta: nextState.brand.shortCode,
        oncePerKey: key,
      });
    }
    if (nextState.week >= 5) {
      recordLocalFunnelEvent('semana_5', {
        optedIn,
        week: nextState.week,
        meta: nextState.brand.shortCode,
        oncePerKey: key,
      });
    }
    if (nextState.week >= 10) {
      recordLocalFunnelEvent('semana_10', {
        optedIn,
        week: nextState.week,
        meta: nextState.brand.shortCode,
        oncePerKey: key,
      });
    }
  };

  const handleBroadcastShow = () => {
    if (!career || !metrics) return;
    if (metrics.bookedSegmentsCount === 0) {
      showNotice('Asigna al menos un combate o segmento antes de emitir el show.');
      return;
    }
    const { nextState, outcome } = simulateWeekShow(career);
    const withArcs = advanceStoryArcsAfterShow(nextState, career.booking, outcome);
    soundEngine.playRingBell(true);
    if (outcome.weeklyRank === 1 || outcome.overallRating >= 4.0) {
      setTimeout(() => soundEngine.playVictoryFanfare(), 450);
    }
    recordShowMilestones(withArcs);
    setCareer(withArcs);
    void persistCareerNow(withArcs);
  };

  const handleQuickWeek = () => {
    if (!career) return;
    const res = simulateQuickWeek(career);
    if (!res.ok || !res.outcome) {
      showNotice(res.message ?? 'No se pudo emitir la semana rápida.', 'error');
      return;
    }
    soundEngine.playRingBell(true);
    if (res.outcome.weeklyRank === 1 || res.outcome.overallRating >= 4.0) {
      setTimeout(() => soundEngine.playVictoryFanfare(), 450);
    }
    recordShowMilestones(res.nextState);
    setCareer(res.nextState);
    void persistCareerNow(res.nextState);
    if (res.autoBooked) {
      showNotice(`Semana ${res.outcome.week} auto-armada y emitida.`);
    }
  };

  const handleSimulateMultipleWeeks = (
    weeks: number,
    options: MultiWeekSimOptions
  ): MultiWeekSimSummary | null => {
    if (!career) return null;
    const summary = simulateMultipleWeeks(career, weeks, options);
    // Keep the player on the main screen so they see the digest modal before inspecting the last show
    const stayOnHubState =
      summary.nextState.screen === 'GAME_OVER'
        ? summary.nextState
        : { ...summary.nextState, screen: 'PLAYING' as const };
    recordShowMilestones(stayOnHubState);
    setCareer(stayOnHubState);
    void persistCareerNow(stayOnHubState);
    if (summary.weeksSimulated > 0) {
      if (summary.stopReason === 'star_injury' || summary.stopReason === 'bankrupt') {
        soundEngine.playInjuryAlert();
      } else if (summary.stopReason === 'pending_event' || summary.stopReason === 'urgent_contract') {
        soundEngine.playOfferReceived();
      } else if (summary.titleChanges.length > 0) {
        soundEngine.playTitleChange();
      } else {
        soundEngine.playCashRegister(summary.cashDelta >= 0);
      }
      showNotice(
        `Avance rápido completado: ${summary.weeksSimulated} sem. (media ${summary.avgRating.toFixed(2)}★).`
      );
    }
    return { ...summary, nextState: stayOnHubState };
  };

  const applyMultiWeekSummary = (summary: MultiWeekSimSummary): MultiWeekSimSummary => {
    const stayOnHubState =
      summary.nextState.screen === 'GAME_OVER'
        ? summary.nextState
        : { ...summary.nextState, screen: 'PLAYING' as const };
    recordShowMilestones(stayOnHubState);
    setCareer(stayOnHubState);
    void persistCareerNow(stayOnHubState);
    if (summary.weeksSimulated > 0) {
      if (summary.stopReason === 'star_injury' || summary.stopReason === 'bankrupt') {
        soundEngine.playInjuryAlert();
      } else if (summary.stopReason === 'pending_event' || summary.stopReason === 'urgent_contract') {
        soundEngine.playOfferReceived();
      } else if (summary.titleChanges.length > 0) {
        soundEngine.playTitleChange();
      } else {
        soundEngine.playCashRegister(summary.cashDelta >= 0);
      }
      showNotice(
        `Avance rápido completado: ${summary.weeksSimulated} sem. (media ${summary.avgRating.toFixed(2)}★).`
      );
    }
    return { ...summary, nextState: stayOnHubState };
  };

  const handleSimulateMultipleWeeksAsync = async (
    weeks: number,
    options: MultiWeekSimOptions,
    hooks?: { onProgress?: (evt: SimProgressEvent) => void; signal?: AbortSignal }
  ): Promise<AsyncSimRunResult | null> => {
    if (!career) return null;
    const result = await runMultiWeekSimulationAsync(career, weeks, options, hooks);
    if (result.cancelled && result.summary.weeksSimulated === 0) {
      return result;
    }
    const applied = applyMultiWeekSummary(result.summary);
    return { ...result, summary: applied };
  };

  const handleBatchRenewContracts = (wrestlerIds: string[], addedWeeks = 24) => {
    if (!career) return;
    const res = applyBatchRenewals(career, wrestlerIds, addedWeeks);
    if (res.renewedIds.length > 0) {
      soundEngine.playCashRegister(true);
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    } else {
      soundEngine.playCashRegister(false);
    }
    showNotice(res.message, res.renewedIds.length > 0 ? 'success' : 'error');
  };

  const handleDismissAllNonUrgentAlerts = () => {
    setCareer((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        satisfactionAlerts: (prev.satisfactionAlerts ?? []).map((a) =>
          a.urgent ? a : { ...a, resolved: true }
        ),
      };
    });
    showNotice('Avisos no urgentes archivados.');
  };

  const handleTurnAlignment = (wrestlerId: string) => {
    setCareer((prev) => (prev ? turnWrestlerAlignmentInState(prev, wrestlerId) : prev));
    showNotice('Cambio de bando completado (-$5.000).');
  };

  const handleTrainWrestler = (wrestlerId: string) => {
    if (!career) return;
    const res = applyWrestlerTraining(career, wrestlerId);
    if (res.ok) setCareer(res.nextState);
    showNotice(res.message);
  };

  const handleRecoverWrestler = (wrestlerId: string) => {
    if (!career) return;
    const res = applyWrestlerRecovery(career, wrestlerId);
    if (res.ok) setCareer(res.nextState);
    showNotice(res.message);
  };

  const handleRenewContract = (wrestlerId: string) => {
    setCareer((prev) => (prev ? renewWrestlerContractInState(prev, wrestlerId) : prev));
    showNotice('Contrato extendido 6 meses (24 semanas).');
  };

  const handleNegotiateRenewal = (wrestlerId: string, offer: WrestlerNegotiationOffer) => {
    if (!career) {
      return { status: 'rejected' as const, headline: 'Error', reason: 'Sin partida activa.' };
    }
    const res = evaluateAndApplyRenewal(career, wrestlerId, offer);
    if (res.nextState) setCareer(res.nextState);
    if (res.notice) showNotice(res.notice);
    return res.decision;
  };

  const handleReleaseWrestler = (wrestlerId: string) => {
    setCareer((prev) => (prev ? releaseWrestlerInState(prev, wrestlerId) : prev));
    showNotice('Luchador liberado del roster.');
  };

  const handleCreateTagTeam = (
    name: string,
    memberAId: string,
    memberBId: string,
    finisher: string
  ) => {
    if (!memberAId || !memberBId || memberAId === memberBId) return;
    setCareer((prev) =>
      prev ? createTagTeamInState(prev, name, memberAId, memberBId, finisher) : prev
    );
    showNotice(`Nuevo equipo "${name || 'Nueva Dupla'}" registrado en la división de parejas.`);
  };

  const handleRenameTagTeam = (teamId: string, nextName: string, nextFinisher: string) => {
    setCareer((prev) => (prev ? renameTagTeamInState(prev, teamId, nextName, nextFinisher) : prev));
    showNotice(`Equipo actualizado: "${nextName.trim()}".`);
  };

  const handleSwapTagTeamMember = (teamId: string, replaceIndex: 0 | 1, newMemberId: string) => {
    setCareer((prev) =>
      prev ? swapTagTeamMemberInState(prev, teamId, replaceIndex, newMemberId) : prev
    );
    showNotice('Integrante de pareja actualizado.');
  };

  const handleDissolveTagTeam = (teamId: string) => {
    setCareer((prev) =>
      prev
        ? {
            ...prev,
            tagTeams: (prev.tagTeams ?? []).filter((t) => t.id !== teamId),
            roster: prev.roster.map((w) => (w.tagTeamId === teamId ? { ...w, tagTeamId: null } : w)),
          }
        : prev
    );
    showNotice('Equipo disuelto.');
  };

  const handleDismissAlert = (alertId: string) =>
    setCareer((prev) =>
      prev
        ? {
            ...prev,
            satisfactionAlerts: (prev.satisfactionAlerts ?? []).map((a) =>
              a.id === alertId ? { ...a, resolved: true } : a
            ),
          }
        : prev
    );

  const handleUnlockWomensDivision = () => {
    if (!career) return;
    const result = unlockWomensDivision(career);
    if (result.ok) {
      soundEngine.playVictoryFanfare();
      setCareer(result.nextState);
    }
    showNotice(result.message);
  };

  const handleRetireChampionship = (championshipId: string) => {
    if (!career) return;
    const result = retireVacantChampionship(career, championshipId);
    if (result.ok) {
      soundEngine.playClick();
      setCareer(result.nextState);
    }
    showNotice(result.message);
  };

  const handleCreateChampionship = (params: {
    name: string;
    tier: 'principal' | 'secundario' | 'especial';
    division: ChampionshipDivision;
    prestigeBonus: number;
    cost: number;
    holderId: string | null;
    holderPartnerId?: string | null;
    imageUrl?: string;
  }) => {
    if (!career) return;
    if (params.division === 'Femenina' && career.womensDivisionUnlocked === false) {
      showNotice('Desbloquea primero la división femenil antes de crear un cinturón femenino.');
      return;
    }
    setCareer((prev) => (prev ? createChampionshipInState(prev, params) : prev));
    showNotice(`¡Nuevo campeonato "${params.name}" creado (+2 Prestigio)!`);
  };

  const handleUpdateChampionshipDesign = (championshipId: string, imageUrl: string) => {
    setCareer((prev) =>
      prev
        ? {
            ...prev,
            championships: prev.championships.map((c) =>
              c.id === championshipId ? { ...c, imageUrl } : c
            ),
          }
        : prev
    );
    showNotice('Diseño visual del campeonato actualizado.');
  };

  const handleSetChampionshipHolder = (
    championshipId: string,
    holderId: string | null,
    partnerId: string | null = null
  ) => {
    if (!career) return;
    const targetChamp = career.championships.find((c) => c.id === championshipId);
    const candidate = holderId ? career.roster.find((w) => w.id === holderId) : undefined;
    if (targetChamp && candidate && !isWrestlerEligibleForChampionship(candidate, targetChamp)) {
      showNotice(
        `${candidate.name} (${candidate.division}) no es elegible para la división ${targetChamp.division} del ${targetChamp.name}.`
      );
      return;
    }
    setCareer((prev) =>
      prev ? setChampionshipHolderInState(prev, championshipId, holderId, partnerId) : prev
    );
    showNotice(holderId ? 'Nuevo campeón asignado oficialmente.' : 'Título declarado vacante.');
  };

  const handleSaveWrestlerCustom = (data: CustomWrestlerPayload) => {
    if (!career) return;
    if (!data.id && data.gender === 'F' && career.womensDivisionUnlocked === false) {
      showNotice('Desbloquea primero la División Femenil para incorporar luchadoras.');
      return;
    }
    setCareer((prev) => (prev ? saveCustomWrestlerInState(prev, data) : prev));
    showNotice(
      data.id
        ? `Perfil de ${data.name} actualizado.`
        : `¡${data.name} se une al roster desde tu Academia (-$18,000)!`
    );
  };

  const handleSignFreeAgentWithOffer = (agentId: string, offer: WrestlerNegotiationOffer) => {
    if (!career) {
      return { status: 'rejected' as const, headline: 'Error', reason: 'Sin partida activa.' };
    }
    const res = signFreeAgentWithOffer(career, agentId, offer);
    if (res.nextState) setCareer(res.nextState);
    if (res.notice) showNotice(res.notice);
    return res.decision;
  };

  const handleNegotiatePreContract = (
    leagueId: string,
    wrestlerId: string,
    offer: WrestlerNegotiationOffer
  ) => {
    if (!career) {
      return { status: 'rejected' as const, headline: 'Error', reason: 'Sin partida activa.' };
    }
    const res = negotiatePreContractInState(career, leagueId, wrestlerId, offer);
    if (res.nextState) setCareer(res.nextState);
    if (res.notice) showNotice(res.notice);
    return res.decision;
  };

  const handleScoutMarket = () => {
    setCareer((prev) => (prev ? scoutMarketInState(prev) : prev));
    showNotice('Ojeadores regresaron con 4 nuevos talentos únicos disponibles en el mercado.');
  };

  const handleExecuteTrade = (params: {
    leagueId: string;
    requestedWrestlerId: string;
    offeredWrestlerIds: string[];
    cashOffer: number;
    wrestlerOffer?: WrestlerNegotiationOffer;
  }) => {
    if (!career) return;
    const preLeague = career.leagues.find((l) => l.id === params.leagueId);
    const prePool = preLeague?.roster?.length ? preLeague.roster : preLeague?.topStars ?? [];
    const preStar = prePool.find((s) => s.id === params.requestedWrestlerId);
    if (!preLeague || !preStar) return;
    if (preStar.gender === 'F' && career.womensDivisionUnlocked === false) {
      showNotice('Debes desbloquear la División Femenil antes de fichar luchadoras.');
      return;
    }
    const visaCost = calculateVisaCost(preStar, career.brand.country);
    const totalCash = params.cashOffer + visaCost + (params.wrestlerOffer?.signingBonus ?? 0);
    if (career.budget < totalCash) {
      showNotice(`Fondos insuficientes incluyendo bono de firma y visa ($${totalCash.toLocaleString('es-ES')}).`);
      return;
    }
    setCareer((prev) => (prev ? executeTradeInState(prev, params, totalCash) : prev));
    showNotice(
      `¡Traspaso y contrato cerrados!${visaCost > 0 ? ` Visa internacional: -$${visaCost.toLocaleString('es-ES')}.` : ''}`
    );
  };

  const handleLoanForeignStar = (
    leagueId: string,
    wrestlerId: string,
    durationWeeks = 6,
    feeOverride?: number,
    salarySharePct = 65
  ) => {
    if (!career) return;
    const preLeague = career.leagues.find((l) => l.id === leagueId);
    const prePool = preLeague?.roster?.length ? preLeague.roster : preLeague?.topStars ?? [];
    const preStar = prePool.find((s) => s.id === wrestlerId);
    if (!preLeague || !preStar) return;
    if (preStar.gender === 'F' && career.womensDivisionUnlocked === false) {
      showNotice('Desbloquea la División Femenil antes de pedir cesiones femeninas.');
      return;
    }
    const access = evaluateCompanyCommercialAccess(preLeague, career.prestige, career.budget, career.fans);
    if (!access.allowed) {
      showNotice(access.summary);
      return;
    }
    setCareer((prev) =>
      prev ? loanForeignStarInState(prev, leagueId, wrestlerId, durationWeeks, feeOverride, salarySharePct) : prev
    );
    showNotice(`¡Préstamo internacional confirmado por ${durationWeeks} semanas!`);
  };

  const handleExtendLoan = (loanId: string, extraWeeks = 4) => {
    setCareer((prev) => (prev ? extendLoanInState(prev, loanId, extraWeeks) : prev));
    showNotice(`Préstamo extendido ${extraWeeks} semanas adicionales.`);
  };

  const handleInviteRetiredLegend = (legendId: string) => {
    let legendName = 'Leyenda';
    setCareer((prev) => {
      if (!prev) return prev;
      const res = inviteRetiredLegendInState(prev, legendId);
      legendName = res.legendName;
      return res.nextState;
    });
    showNotice(`¡${legendName} regresa del retiro por 2 semanas especiales (+2,500 Fans)!`);
  };

  const handleCreateRivalry = (wrestlerAId: string, wrestlerBId: string) => {
    setCareer((prev) => {
      if (!prev) return prev;
      const res = createRivalryInState(prev, wrestlerAId, wrestlerBId);
      if (res.duplicate) showNotice('Ya existe una rivalidad activa entre estos dos luchadores.');
      return res.nextState;
    });
    showNotice('Nueva rivalidad creada. ¡Resérvalos juntos para elevar el calor!');
  };

  const handleResolveRivalry = (rivalryId: string) =>
    setCareer((prev) =>
      prev
        ? {
            ...prev,
            rivalries: prev.rivalries.map((r) => (r.id === rivalryId ? { ...r, resolved: true } : r)),
          }
        : prev
    );

  const handleLaunchMarketing = () => {
    setCareer((prev) => (prev ? launchMarketingInState(prev) : prev));
    showNotice('Campaña publicitaria activa durante las próximas 2 semanas.');
  };

  const handleCounterProgram = () => {
    setCareer((prev) => (prev ? counterProgramInState(prev) : prev));
    showNotice('Contra-programación lista para el show de esta semana.');
  };

  const handleStartInternationalCollab = (leagueId: string) => {
    if (!career) return;
    const target = career.leagues.find((l) => l.id === leagueId);
    if (!target) return;
    const access = evaluateCompanyCommercialAccess(target, career.prestige, career.budget, career.fans);
    if (!access.allowed) {
      showNotice(access.summary);
      return;
    }
    setCareer((prev) => (prev ? startInternationalCollabInState(prev, leagueId) : prev));
    showNotice('¡Show conjunto internacional confirmado! Bono de taquilla y calidad listo.');
  };

  const handleUpdateGm = (nextGm: GmProfile) => {
    setCareer((prev) =>
      prev ? { ...prev, gm: nextGm, brand: { ...prev.brand, gm: nextGm } } : prev
    );
    showNotice(`Perfil ejecutivo actualizado: ${nextGm.name}.`);
  };

  const handleGmDiplomaticAction = (leagueId: string, action: GmDiplomaticAction) => {
    if (!career) return { ok: false, message: 'Sin partida activa.' };
    const res = executeGmDiplomaticAction(career, leagueId, action);
    if (res.ok) setCareer(res.nextState);
    showNotice(res.message);
    return { ok: res.ok, message: res.message };
  };

  const handleWrestlerOneOnOne = (wrestlerId: string, action: GmWrestlerTalkAction) => {
    if (!career) return { ok: false, message: 'Sin partida activa.' };
    const res = performWrestlerOneOnOne(career, wrestlerId, action);
    if (res.ok) setCareer(res.nextState);
    showNotice(res.message);
    return { ok: res.ok, message: res.message };
  };

  const handleSwitchCompany = (leagueId: string) => {
    if (!career) return { ok: false, message: 'Sin partida activa.' };
    const res = switchPlayerCompany(career, leagueId);
    if (res.ok) {
      soundEngine.playSignContract();
      setCareer(res.nextState);
      dispatch({ type: 'SET_DRAWER_STACK', updater: [] });
      dispatch({ type: 'SET_TAB', tab: 'hub' });
    }
    showNotice(res.message);
    return { ok: res.ok, message: res.message };
  };

  const handleApplyForGmJob = (leagueId: string) => {
    if (!career) return { ok: false, message: 'Sin partida activa.' };
    const res = applyForGmJob(career, leagueId);
    setCareer(res.nextState);
    if (res.ok) soundEngine.playSignContract();
    showNotice(res.message);
    return { ok: res.ok, message: res.message };
  };

  const handleRespondToGmJobOffer = (
    offerId: string,
    action: 'aceptar' | 'rechazar' | 'negociar'
  ) => {
    if (!career) return { ok: false, message: 'Sin partida activa.' };
    const res = respondToGmJobOffer(career, offerId, action);
    setCareer(res.nextState);
    if (res.ok && action === 'aceptar') {
      soundEngine.playSignContract();
      dispatch({ type: 'SET_DRAWER_STACK', updater: [] });
      dispatch({ type: 'SET_TAB', tab: 'hub' });
    }
    showNotice(res.message);
    return { ok: res.ok, message: res.message };
  };

  const handleToggleSponsorContract = (sponsorId: string) => {
    setCareer((prev) => (prev ? toggleSponsorInState(prev, sponsorId) : prev));
    showNotice('Estado de patrocinio actualizado.');
  };

  const handleUpgradeArena = (tierIndex: number) => {
    setCareer((prev) => (prev ? upgradeArenaInState(prev, tierIndex) : prev));
    showNotice(`¡Mudanza confirmada a ${ARENA_TIERS[tierIndex].name}!`);
  };

  const handleSignTvDeal = (dealIndex: number) => {
    setCareer((prev) => (prev ? signTvDealInState(prev, dealIndex) : prev));
    showNotice(`¡Nuevo acuerdo televisivo firmado con ${TV_DEALS[dealIndex].name}!`);
  };

  const handleUpgradeTraining = () => {
    setCareer((prev) => (prev ? upgradeTrainingInState(prev) : prev));
    showNotice('Centro médico y de rendimiento mejorado.');
  };

  const handleResolveIncomingOffer = (offerId: string, decision: 'accept' | 'reject') => {
    if (!career) return;
    const res = resolveIncomingTransferOffer(career, offerId, decision);
    if (res.ok) {
      if (decision === 'accept') soundEngine.playSignContract();
      else soundEngine.playClick();
      setCareer(res.nextState);
    }
    showNotice(res.message, res.ok ? 'info' : 'error');
  };

  const handleCounterIncomingOffer = (offerId: string, requestedCash: number) => {
    if (!career) return { ok: false, accepted: false, message: 'Sin partida activa.' };
    const res = evaluateCounterIncomingOffer(career, offerId, requestedCash);
    if (res.ok) setCareer(res.nextState);
    showNotice(res.message, res.accepted ? 'success' : 'info');
    return { ok: res.ok, accepted: res.accepted, walkedAway: res.walkedAway, message: res.message };
  };

  const handleHireScout = (scoutId: string) => {
    if (!career) return;
    const res = hireScoutSpecialist(career, scoutId);
    if (res.ok) {
      soundEngine.playSignContract();
      setCareer(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleResolvePpvPrepActivity = (activityId: string, optionId: string) => {
    if (!career) return;
    const nextState = resolvePpvPrepActivity(career, activityId, optionId);
    if (nextState !== career) {
      soundEngine.playCrowdPop('big');
      setCareer(nextState);
      void persistCareerNow(nextState);
      showNotice('Actividad especial del PPV completada con impacto en tu cartelera.', 'success');
    }
  };

  const handleFireScout = (scoutId: string) => {
    if (!career) return;
    const res = fireScoutSpecialist(career, scoutId);
    if (res.ok) {
      soundEngine.playClick();
      setCareer(res.nextState);
    }
    showNotice(res.message);
  };

  const handleLaunchScoutingMission = (params: {
    scoutId: string;
    targetRegion: CountryCode | 'ALL';
    targetStyle: WrestlingStyle | 'Todos';
    focus: ScoutingMissionFocus;
  }) => {
    if (!career) return;
    const res = launchScoutingMission(career, params);
    if (res.ok) {
      soundEngine.playClick();
      setCareer(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleAssignAcademyMentor = (prospectId: string, mentorId: string | null) => {
    if (!career) return;
    const res = assignAcademyMentor(career, prospectId, mentorId);
    if (res.ok) {
      soundEngine.playClick();
      setCareer(res.nextState);
    }
    showNotice(res.message);
  };

  const handlePromoteAcademyProspect = (prospectId: string) => {
    if (!career) return;
    const res = promoteAcademyProspect(career, prospectId);
    if (res.ok) {
      soundEngine.playSignContract();
      setCareer(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleLoanOutAcademyProspect = (prospectId: string, leagueId: string) => {
    if (!career) return;
    const res = loanOutAcademyProspect(career, prospectId, leagueId);
    if (res.ok) {
      soundEngine.playClick();
      setCareer(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleCreateFaction = (params: {
    name: string;
    leaderId: string;
    memberIds: string[];
    alignment: FactionAlignment;
    style: FactionStyle;
  }) => {
    if (!career) return;
    const res = createFaction({
      roster: career.roster,
      factions: career.factions ?? [],
      promotionId: 'player',
      promotionName: career.brand.name,
      week: career.week,
      ...params,
    });
    if (res.ok) {
      soundEngine.playSignContract();
      setCareer((prev) => (prev ? { ...prev, roster: res.roster, factions: res.factions } : prev));
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleAddFactionMember = (factionId: string, wrestlerId: string) => {
    if (!career) return;
    const res = addFactionMember({
      roster: career.roster,
      factions: career.factions ?? [],
      promotionId: 'player',
      promotionName: career.brand.name,
      factionId,
      wrestlerId,
      week: career.week,
    });
    if (res.ok) {
      soundEngine.playClick();
      setCareer((prev) => (prev ? { ...prev, roster: res.roster, factions: res.factions } : prev));
    }
    showNotice(res.message, res.ok ? 'info' : 'error');
  };

  const handleRemoveFactionMember = (factionId: string, wrestlerId: string) => {
    if (!career) return;
    const res = removeFactionMember({
      roster: career.roster,
      factions: career.factions ?? [],
      promotionId: 'player',
      factionId,
      wrestlerId,
      week: career.week,
    });
    if (res.ok) {
      soundEngine.playClick();
      setCareer((prev) => (prev ? { ...prev, roster: res.roster, factions: res.factions } : prev));
    }
    showNotice(res.message);
  };

  const handleSetFactionLeader = (factionId: string, leaderId: string) => {
    if (!career) return;
    const nextFactions = setFactionLeader({
      factions: career.factions ?? [],
      factionId,
      newLeaderId: leaderId,
      roster: career.roster,
      week: career.week,
    });
    soundEngine.playClick();
    setCareer((prev) => (prev ? { ...prev, factions: nextFactions } : prev));
    showNotice('Liderazgo de facción actualizado.');
  };

  const handleDissolveFaction = (factionId: string) => {
    if (!career) return;
    const res = dissolveFaction({
      roster: career.roster,
      factions: career.factions ?? [],
      promotionId: 'player',
      factionId,
    });
    soundEngine.playClick();
    setCareer((prev) => (prev ? { ...prev, roster: res.roster, factions: res.factions } : prev));
    showNotice('Facción disuelta.');
  };

  const handleSetFactionRelation = (
    factionId: string,
    targetFactionId: string | null,
    relation: 'rival' | 'aliada'
  ) => {
    if (!career) return;
    const nextFactions = setFactionRelation({
      factions: career.factions ?? [],
      factionId,
      targetFactionId,
      relation,
    });
    setCareer((prev) => (prev ? { ...prev, factions: nextFactions } : prev));
    showNotice('Relación entre facciones actualizada.');
  };

  const handleUpgradeFacility = (key: keyof PromotionFacilities) => {
    if (!career) return;
    const res = upgradeFacility(career, key);
    if (res.ok) {
      soundEngine.playSignContract();
      setCareer(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleTakeBankLoan = (amount: number) => {
    if (!career) return;
    const res = takeBankLoan(career, amount);
    if (res.ok) {
      soundEngine.playSignContract();
      setCareer(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleRepayBankLoan = (amount: number) => {
    if (!career) return;
    const res = repayBankLoan(career, amount);
    if (res.ok) {
      soundEngine.playSignContract();
      setCareer(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleEditBrandSave = (updated: NonNullable<typeof career>['brand']) => {
    setCareer((prev) => (prev ? { ...prev, brand: updated } : prev));
    showNotice(`Marca actualizada: ${updated.name} (${COUNTRIES[updated.country].name}).`);
  };

  const handleStartStoryArc = (
    templateId: StoryArcTemplateId,
    wrestlerAId: string,
    wrestlerBId: string,
    factionId?: string | null
  ) => {
    if (!career) return;
    const res = startStoryArc(career, templateId, wrestlerAId, wrestlerBId, factionId);
    if (res.ok) {
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleCancelStoryArc = (arcId: string) => {
    if (!career) return;
    const next = cancelStoryArc(career, arcId);
    setCareer(next);
    void persistCareerNow(next);
    showNotice('Historia con arco cancelada.');
  };

  const handleResolveStoryArcDecision = (arcId: string, optionId: string) => {
    if (!career) return;
    const res = resolveStoryArcDecision(career, arcId, optionId);
    if (res.ok) {
      soundEngine.playCrowdPop('big');
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleResolvePpvPressConference = (optionId: string) => {
    if (!career) return;
    const res = resolvePpvPressConference(career, optionId);
    if (res.ok) {
      soundEngine.playCrowdPop('big');
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleHoldLockerRoomMeeting = () => {
    if (!career) return;
    const res = holdLockerRoomMeeting(career);
    if (res.ok) {
      soundEngine.playCrowdPop('mild');
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleSetRecoveryPlan = (wrestlerId: string, plan: RecoveryPlan) => {
    if (!career) return;
    const res = setWrestlerRecoveryPlan(career, wrestlerId, plan);
    if (res.ok) {
      soundEngine.playClick();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleUpgradeStaff = (role: StaffRole) => {
    if (!career) return;
    const res = upgradeStaffMember(career, role);
    if (res.ok) {
      soundEngine.playCashRegister(true);
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleSetCreativeDirective = (directive: CreativeDirective) => {
    if (!career) return;
    const nextState = setCreativeDirective(career, directive);
    setCareer(nextState);
    void persistCareerNow(nextState);
    showNotice(`Directiva creativa actualizada.`, 'info');
  };

  const handleSetLoadManagement = (wrestlerId: string, mode: WrestlerLoadManagement) => {
    if (!career) return;
    const res = setWrestlerLoadManagement(career, wrestlerId, mode);
    if (res.ok) {
      soundEngine.playClick();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleAcquireRival = (
    leagueId: string,
    mode: 'absorber' | 'submarca',
    subBrandRole: SubBrandRole = 'regional'
  ) => {
    if (!career) return;
    const res = acquireRivalPromotion(career, leagueId, mode, subBrandRole);
    if (res.ok) {
      soundEngine.playVictoryFanfare();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleSetSubBrandRole = (leagueId: string, role: SubBrandRole) => {
    if (!career) return;
    const res = setSubBrandRole(career, leagueId, role);
    if (res.ok) {
      soundEngine.playClick();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleTransferSubBrandWrestler = (
    leagueId: string,
    wrestlerId: string,
    direction: 'call_up' | 'send_down'
  ) => {
    if (!career) return;
    const res = transferWrestlerWithSubBrand(career, leagueId, wrestlerId, direction);
    if (res.ok) {
      soundEngine.playSignContract();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleAttachAdvancedClause = (wrestlerId: string, clause: ContractClause) => {
    if (!career) return;
    const res = attachAdvancedClause(career, wrestlerId, clause);
    if (res.ok) {
      soundEngine.playSignContract();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleExerciseClubOption = (wrestlerId: string) => {
    if (!career) return;
    const res = exerciseClubOption(career, wrestlerId);
    if (res.ok) {
      soundEngine.playSignContract();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleSetTvTerms = (terms: TvContractTerms) => {
    if (!career) return;
    const nextState = setTvContractTerms(career, terms);
    setCareer(nextState);
    void persistCareerNow(nextState);
    showNotice(`Perfil de contrato TV actualizado.`, 'info');
  };

  const handleRenewTvEarly = () => {
    if (!career) return;
    const res = renewTvDealEarly(career);
    if (res.ok) {
      soundEngine.playCashRegister(true);
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleResolveEmergentStory = (
    eventId: string,
    choice: 'capitalizar' | 'ignorar'
  ) => {
    if (!career) return;
    const res = resolveEmergentStoryEvent(career, eventId, choice);
    if (res.ok) {
      if (choice === 'capitalizar') {
        soundEngine.playCrowdPop('mild');
      }
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'info');
  };

  const handleOpenDraftWindow = () => {
    if (!career) return;
    const res = openDraftWindowNow(career);
    if (res.ok) {
      soundEngine.playClick();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'info');
  };

  const handleDraftProspect = (prospectId: string) => {
    if (!career) return;
    const res = draftProspectToRoster(career, prospectId);
    if (res.ok) {
      soundEngine.playDraftPick();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    } else {
      soundEngine.playErrorTone();
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleRefreshGuestStars = () => {
    if (!career) return;
    const nextState = refreshGuestStarsNow(career);
    soundEngine.playClick();
    setCareer(nextState);
    void persistCareerNow(nextState);
    showNotice(`Lista de estrellas invitadas actualizada.`, 'info');
  };

  const handleBookGuestStar = (offerId: string) => {
    if (!career) return;
    const res = bookGuestStarAppearance(career, offerId);
    if (res.ok) {
      soundEngine.playCrowdPop('mild');
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleCreateTournament = (params: {
    name?: string;
    format: TournamentFormat;
    size: 4 | 8 | 12 | 20;
  }) => {
    if (!career) return;
    const res = createTournament(career, params);
    if (res.ok) {
      soundEngine.playDraftPick();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    } else {
      soundEngine.playErrorTone();
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleResolveTournamentMatch = (
    tournamentId: string,
    matchId: string,
    winnerId?: string
  ) => {
    if (!career) return;
    const res = resolveTournamentMatch(career, tournamentId, matchId, winnerId);
    if (res.ok) {
      if (res.message.startsWith('¡')) {
        soundEngine.playTournamentWin();
      } else {
        soundEngine.playCrowdPop('mild');
      }
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    } else {
      soundEngine.playErrorTone();
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleAutoResolveTournament = (tournamentId: string) => {
    if (!career) return;
    const res = autoResolveTournament(career, tournamentId);
    if (res.ok) {
      soundEngine.playTournamentWin();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    } else {
      soundEngine.playErrorTone();
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleSimulateRoyalRumble = (tournamentId: string) => {
    if (!career) return;
    const res = simulateRoyalRumble(career, tournamentId);
    if (res.ok) {
      soundEngine.playTournamentWin();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    } else {
      soundEngine.playErrorTone();
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleAbandonTournament = (tournamentId: string) => {
    if (!career) return;
    const res = abandonTournament(career, tournamentId);
    if (res.ok) {
      soundEngine.playClick();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'info' : 'error');
  };

  const handleScheduleSpecialEvent = (params: {
    type: 'tematico' | 'aniversario';
    week: number;
    themeId?: ThemedShowId;
    customName?: string;
  }) => {
    if (!career) return;
    const res = scheduleSpecialEvent(career, params);
    if (res.ok) {
      soundEngine.playDraftPick();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    } else {
      soundEngine.playErrorTone();
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleCancelSpecialEvent = (eventId: string) => {
    if (!career) return;
    const res = cancelSpecialEvent(career, eventId);
    if (res.ok) {
      soundEngine.playClick();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'info' : 'error');
  };

  const handleStartInternationalTour = (params: {
    country: CountryCode;
    city?: string;
    totalWeeks: 2 | 3 | 4;
    customName?: string;
  }) => {
    if (!career) return;
    const res = startInternationalTour(career, params);
    if (res.ok) {
      soundEngine.playTournamentWin();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    } else {
      soundEngine.playErrorTone();
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleCancelInternationalTour = () => {
    if (!career) return;
    const res = cancelInternationalTour(career);
    if (res.ok) {
      soundEngine.playClick();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'info' : 'error');
  };

  const handleApplyTitleShot = (shotId: string) => {
    if (!career) return;
    const res = applyTitleShotToBooking(career, shotId);
    if (res.ok) {
      soundEngine.playDraftPick();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    } else {
      soundEngine.playErrorTone();
    }
    showNotice(res.message, res.ok ? 'success' : 'error');
  };

  const handleDismissTitleShot = (shotId: string) => {
    if (!career) return;
    const res = dismissTitleShot(career, shotId);
    if (res.ok) {
      soundEngine.playClick();
      setCareer(res.nextState);
      void persistCareerNow(res.nextState);
    }
    showNotice(res.message, res.ok ? 'info' : 'error');
  };

  return {
    handleUpdateSlot,
    handleAddSlot,
    handleRemoveSlot,
    handleClearBooking,
    handleReorderSlots,
    handleApplyBookedSlots,
    handleAutoBook,
    handleResolveDynamicEvent,
    handleBroadcastShow,
    handleQuickWeek,
    handleSimulateMultipleWeeks,
    handleSimulateMultipleWeeksAsync,
    handleBatchRenewContracts,
    handleDismissAllNonUrgentAlerts,
    handleTurnAlignment,
    handleTrainWrestler,
    handleRecoverWrestler,
    handleRenewContract,
    handleNegotiateRenewal,
    handleReleaseWrestler,
    handleCreateTagTeam,
    handleRenameTagTeam,
    handleSwapTagTeamMember,
    handleDissolveTagTeam,
    handleDismissAlert,
    handleUnlockWomensDivision,
    handleRetireChampionship,
    handleCreateChampionship,
    handleUpdateChampionshipDesign,
    handleSetChampionshipHolder,
    handleSaveWrestlerCustom,
    handleSignFreeAgentWithOffer,
    handleNegotiatePreContract,
    handleScoutMarket,
    handleExecuteTrade,
    handleLoanForeignStar,
    handleExtendLoan,
    handleInviteRetiredLegend,
    handleCreateRivalry,
    handleResolveRivalry,
    handleLaunchMarketing,
    handleCounterProgram,
    handleStartInternationalCollab,
    handleUpdateGm,
    handleGmDiplomaticAction,
    handleWrestlerOneOnOne,
    handleSwitchCompany,
    handleApplyForGmJob,
    handleRespondToGmJobOffer,
    handleToggleSponsorContract,
    handleUpgradeArena,
    handleSignTvDeal,
    handleUpgradeTraining,
    handleResolveIncomingOffer,
    handleCounterIncomingOffer,
    handleHireScout,
    handleFireScout,
    handleLaunchScoutingMission,
    handleAssignAcademyMentor,
    handlePromoteAcademyProspect,
    handleLoanOutAcademyProspect,
    handleCreateFaction,
    handleAddFactionMember,
    handleRemoveFactionMember,
    handleSetFactionLeader,
    handleDissolveFaction,
    handleSetFactionRelation,
    handleUpgradeFacility,
    handleTakeBankLoan,
    handleRepayBankLoan,
    handleEditBrandSave,
    handleStartStoryArc,
    handleCancelStoryArc,
    handleResolveStoryArcDecision,
    handleResolvePpvPressConference,
    handleResolvePpvPrepActivity,
    handleHoldLockerRoomMeeting,
    handleSetRecoveryPlan,
    handleUpgradeStaff,
    handleSetCreativeDirective,
    handleAttachAdvancedClause,
    handleExerciseClubOption,
    handleSetTvTerms,
    handleRenewTvEarly,
    handleResolveEmergentStory,
    handleOpenDraftWindow,
    handleDraftProspect,
    handleRefreshGuestStars,
    handleBookGuestStar,
    handleCreateTournament,
    handleResolveTournamentMatch,
    handleAutoResolveTournament,
    handleSimulateRoyalRumble,
    handleAbandonTournament,
    handleScheduleSpecialEvent,
    handleCancelSpecialEvent,
    handleStartInternationalTour,
    handleCancelInternationalTour,
    handleApplyTitleShot,
    handleDismissTitleShot,
    handleSetLoadManagement,
    handleAcquireRival,
    handleSetSubBrandRole,
    handleTransferSubBrandWrestler,
  };
}
