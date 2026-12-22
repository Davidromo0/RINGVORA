import {
  WEEKS_PER_MONTH,
  cleanupPromotionAfterDepartures,
  sanitizeDepartingWrestler,
  syncWrestlerTitles,
} from '../../data/wrestlerFactory';
import {
  adjustGmLeagueRelation,
  adjustGmWrestlerRelation,
  getGmGameplayBonuses,
} from '../../engine/gmSystem';
import {
  calculateVisaCost,
  evaluateCompanyCommercialAccess,
  evaluatePreContractOffer,
  evaluateWrestlerNegotiation,
  pushRecentVariantKey,
  recordMarketMemoryEntry,
} from '../../engine/negotiations';
import { getFreeAgentCompetingInterest } from '../../engine/rivalAI';
import { generateFreshFreeAgents, syncRosterTagTeams } from '../../engine/simulator';
import {
  CareerState,
  LoanAgreement,
  PreContractAgreement,
  Wrestler,
  WrestlerNegotiationDecision,
  WrestlerNegotiationOffer,
} from '../../types/game';

export function signFreeAgentWithOffer(
  career: CareerState,
  agentId: string,
  offer: WrestlerNegotiationOffer
): { decision: WrestlerNegotiationDecision; nextState?: CareerState; notice?: string } {
  const agent = career.freeAgents.find((w) => w.id === agentId);
  if (!agent) {
    return {
      decision: { status: 'rejected', headline: 'No disponible', reason: 'El agente ya fue fichado.' },
    };
  }
  if (agent.gender === 'F' && career.womensDivisionUnlocked === false) {
    return {
      decision: {
        status: 'rejected',
        headline: 'División Femenil bloqueada',
        reason: 'Tu promoción debe inaugurar primero la división femenil desde el HUB o Roster.',
      },
    };
  }
  const visaCost = calculateVisaCost(agent, career.brand.country);
  const negotiatedBonus = offer.signingBonus ?? agent.signingBonus;
  const totalUpfront = negotiatedBonus + visaCost;
  if (career.budget < totalUpfront) {
    return {
      decision: {
        status: 'rejected',
        headline: 'Presupuesto insuficiente',
        reason: `Necesitas $${totalUpfront.toLocaleString('es-ES')} (bono firma $${negotiatedBonus.toLocaleString('es-ES')}${visaCost > 0 ? ` + visa $${visaCost.toLocaleString('es-ES')}` : ''}).`,
      },
    };
  }
  const avgSkill =
    career.roster.reduce((s, w) => s + w.skill, 0) / Math.max(1, career.roster.length);
  const competingOffers = getFreeAgentCompetingInterest(agent, career.leagues);
  const gmBonuses = getGmGameplayBonuses(career.gm);
  const gmWrestlerRel = career.gmWrestlerRelations?.[agentId]?.score ?? 0;
  const decision = evaluateWrestlerNegotiation(
    agent,
    { ...offer, signingBonus: negotiatedBonus },
    {
      targetCompanyName: career.brand.name,
      targetCountry: career.brand.country,
      targetPrestige: career.prestige,
      targetRosterAvgSkill: avgSkill,
      isRenewal: false,
      isFreeAgent: true,
      difficulty: career.brand.difficulty,
      competingOffers,
      gmNegotiationBonus: gmBonuses.negotiationScoreBonus,
      gmWrestlerRelationScore: gmWrestlerRel,
      recentVariantKeys: career.marketMemory?.recentVariantKeys,
    }
  );
  const nextMemBase = decision.responseVariantKey
    ? pushRecentVariantKey(career.marketMemory, decision.responseVariantKey, career.week)
    : career.marketMemory;
  if (decision.status !== 'accepted') {
    const nextMem =
      decision.status === 'rejected'
        ? recordMarketMemoryEntry(
            nextMemBase,
            {
              id: `mm_fa_rej_${career.week}_${agentId}`,
              week: career.week,
              expiresWeek: career.week + 6,
              kind: 'rejected_negotiation',
              wrestlerId: agentId,
              summary: `${agent.name} rechazó la oferta de agente libre ($${offer.weeklySalary.toLocaleString('es-ES')}/sem.).`,
              amount: offer.weeklySalary,
            },
            career.week
          )
        : nextMemBase;
    return {
      decision,
      nextState: nextMem !== career.marketMemory ? { ...career, marketMemory: nextMem } : undefined,
    };
  }
  const weeksDur = offer.durationMonths * WEEKS_PER_MONTH;
  const signed: Wrestler = {
    ...sanitizeDepartingWrestler(agent, 'player'),
    originLeagueId: 'player',
    originLeagueName: undefined,
    salary: offer.weeklySalary,
    signingBonus: negotiatedBonus,
    cardPosition: offer.promisedPosition,
    contractWeeks: weeksDur,
    morale: 90,
    psychology: { ...agent.psychology, careerSatisfaction: 90 },
    contract: {
      ...agent.contract,
      signedWeek: career.week,
      durationMonths: offer.durationMonths,
      expiryWeek: career.week + weeksDur,
      salary: offer.weeklySalary,
      winBonus: offer.winBonus,
      clauses: [...offer.clauses],
      promisedPosition: offer.promisedPosition,
      promisedTitleShot: offer.promisedTitleShot,
      promiseDeadlineWeek: offer.promisedTitleShot ? career.week + 16 : undefined,
      datesPerMonth: offer.datesPerMonth ?? 4,
      renewalStatus: 'aceptada',
      lastAlertLevel: offer.durationMonths <= 6 ? '6m' : 'estable',
    },
  };
  return {
    decision,
    notice: `¡${agent.name} firmó contrato con ${career.brand.name}${visaCost > 0 ? ` (Visa: -$${visaCost.toLocaleString('es-ES')})` : ''}!`,
    nextState: {
      ...career,
      budget: career.budget - totalUpfront,
      roster: [signed, ...career.roster],
      freeAgents: career.freeAgents.filter((w) => w.id !== agentId),
      gmWrestlerRelations: adjustGmWrestlerRelation(
        career.gmWrestlerRelations,
        agentId,
        8,
        'Fichaje cerrado directamente por el GM.'
      ),
    },
  };
}

export function negotiatePreContractInState(
  career: CareerState,
  leagueId: string,
  wrestlerId: string,
  offer: WrestlerNegotiationOffer
): { decision: WrestlerNegotiationDecision; nextState?: CareerState; notice?: string } {
  const lig = career.leagues.find((l) => l.id === leagueId);
  const pool = lig?.roster?.length ? lig.roster : lig?.topStars ?? [];
  const star = pool.find((w) => w.id === wrestlerId);
  if (!lig || !star) {
    return {
      decision: { status: 'rejected', headline: 'No disponible', reason: 'Luchador no encontrado.' },
    };
  }
  if (star.gender === 'F' && career.womensDivisionUnlocked === false) {
    return {
      decision: {
        status: 'rejected',
        headline: 'División Femenil bloqueada',
        reason: 'Inaugura la división femenil antes de acordar un precontrato.',
      },
    };
  }
  if ((career.preContracts ?? []).some((p) => p.wrestlerId === wrestlerId)) {
    return {
      decision: {
        status: 'rejected',
        headline: 'Precontrato ya firmado',
        reason: `${star.name} ya tiene un acuerdo previo contigo para incorporarse al vencer su vínculo.`,
      },
    };
  }
  const access = evaluateCompanyCommercialAccess(lig, career.prestige, career.budget, career.fans);
  if (!access.allowed) {
    return {
      decision: { status: 'rejected', headline: 'Empresa fuera de alcance', reason: access.summary },
    };
  }
  const visaCost = calculateVisaCost(star, career.brand.country);
  if (career.budget < visaCost) {
    return {
      decision: {
        status: 'rejected',
        headline: 'Sin fondos para visa',
        reason: `El traspaso no tiene coste de ficha, pero requiere $${visaCost.toLocaleString('es-ES')} de trámite de visa.`,
      },
    };
  }
  const avgSkill =
    career.roster.reduce((s, w) => s + w.skill, 0) / Math.max(1, career.roster.length);
  const decision = evaluatePreContractOffer(star, lig, offer, {
    targetCompanyName: career.brand.name,
    targetCountry: career.brand.country,
    targetPrestige: career.prestige,
    targetRosterAvgSkill: avgSkill,
    currentWeek: career.week,
    difficulty: career.brand.difficulty,
  });
  if (decision.status !== 'accepted') return { decision };
  const arrivalWeek = career.week + Math.max(1, star.contractWeeks);
  const agreement: PreContractAgreement = {
    id: `prec_${Date.now()}_${star.id}`,
    wrestlerId: star.id,
    wrestlerName: star.name,
    fromLeagueId: lig.id,
    fromLeagueName: lig.name,
    agreedWeek: career.week,
    effectiveWeek: arrivalWeek,
    offer,
    visaCost,
  };
  return {
    decision,
    notice: `¡Precontrato gratuito cerrado con ${star.name}! Llegará en Semana ${arrivalWeek}${visaCost > 0 ? ` (Visa $${visaCost.toLocaleString('es-ES')})` : ''}.`,
    nextState: {
      ...career,
      budget: career.budget - visaCost,
      preContracts: [agreement, ...(career.preContracts ?? [])],
    },
  };
}

export function executeTradeInState(
  prev: CareerState,
  params: {
    leagueId: string;
    requestedWrestlerId: string;
    offeredWrestlerIds: string[];
    cashOffer: number;
    wrestlerOffer?: WrestlerNegotiationOffer;
  },
  totalCash: number
): CareerState {
  const targetLeague = prev.leagues.find((l) => l.id === params.leagueId);
  const leagueRoster = targetLeague?.roster?.length
    ? targetLeague.roster
    : targetLeague?.topStars ?? [];
  const targetStar = leagueRoster.find((s) => s.id === params.requestedWrestlerId);
  if (!targetLeague || !targetStar || prev.budget < totalCash) return prev;

  const offeredStars = prev.roster.filter((w) => params.offeredWrestlerIds.includes(w.id));
  const cleanedPlayer = cleanupPromotionAfterDepartures({
    roster: prev.roster,
    tagTeams: prev.tagTeams ?? [],
    championships: prev.championships,
    rivalries: prev.rivalries,
    booking: prev.booking,
    departingWrestlerIds: params.offeredWrestlerIds,
    week: prev.week,
    reasonLabel: 'traspaso',
  });

  const durMonths = params.wrestlerOffer?.durationMonths ?? 12;
  const durWeeks = durMonths * WEEKS_PER_MONTH;
  const acquiredStar: Wrestler = {
    ...sanitizeDepartingWrestler(targetStar, 'player'),
    originLeagueId: 'player',
    originLeagueName: undefined,
    salary: params.wrestlerOffer?.weeklySalary ?? targetStar.salary,
    cardPosition: params.wrestlerOffer?.promisedPosition ?? targetStar.cardPosition,
    contractWeeks: durWeeks,
    morale: 88,
    psychology: { ...targetStar.psychology, careerSatisfaction: 88 },
    contract: {
      ...targetStar.contract,
      signedWeek: prev.week,
      durationMonths: durMonths,
      expiryWeek: prev.week + durWeeks,
      salary: params.wrestlerOffer?.weeklySalary ?? targetStar.salary,
      winBonus: params.wrestlerOffer?.winBonus ?? targetStar.contract.winBonus,
      clauses: params.wrestlerOffer?.clauses ?? targetStar.contract.clauses,
      promisedPosition: params.wrestlerOffer?.promisedPosition ?? targetStar.cardPosition,
      promisedTitleShot: params.wrestlerOffer?.promisedTitleShot ?? false,
      promiseDeadlineWeek: params.wrestlerOffer?.promisedTitleShot ? prev.week + 16 : undefined,
      datesPerMonth: params.wrestlerOffer?.datesPerMonth ?? 4,
      renewalStatus: 'aceptada',
      lastAlertLevel: durMonths <= 6 ? '6m' : 'estable',
    },
  };

  const cleanedTargetLeague = cleanupPromotionAfterDepartures({
    roster: leagueRoster,
    tagTeams: targetLeague.tagTeams ?? [],
    championships: targetLeague.championships ?? [],
    departingWrestlerIds: [params.requestedWrestlerId],
    week: prev.week,
    reasonLabel: 'traspaso',
  });
  const nextLeagueRoster = [
    ...cleanedTargetLeague.roster,
    ...offeredStars.map((w) => ({
      ...sanitizeDepartingWrestler(w, targetLeague.id),
      originLeagueId: undefined,
      originLeagueName: undefined,
    })),
  ];
  const nextTopStars = [...nextLeagueRoster]
    .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))
    .slice(0, 5);
  const nextLeagueChamps = cleanedTargetLeague.championships;
  const syncedPlayer = syncRosterTagTeams(
    [acquiredStar, ...cleanedPlayer.roster],
    cleanedPlayer.tagTeams,
    'player'
  );

  return {
    ...prev,
    budget: prev.budget - totalCash,
    championships: cleanedPlayer.championships,
    tagTeams: syncedPlayer.tagTeams,
    roster: syncWrestlerTitles(syncedPlayer.roster, cleanedPlayer.championships),
    rivalries: cleanedPlayer.rivalries,
    leagues: prev.leagues.map((l) =>
      l.id === params.leagueId
        ? {
            ...l,
            budget: l.budget + params.cashOffer,
            roster: syncWrestlerTitles(nextLeagueRoster, nextLeagueChamps),
            tagTeams: cleanedTargetLeague.tagTeams,
            topStars: nextTopStars,
            championships: nextLeagueChamps,
            championName: nextLeagueChamps[0]?.holderId
              ? nextLeagueRoster.find((w) => w.id === nextLeagueChamps[0].holderId)?.name ??
                l.championName
              : 'Vacante',
            lastHeadline: `${l.name} cerró un traspaso oficial con ${prev.brand.name}.`,
          }
        : l
    ),
    booking: cleanedPlayer.booking,
  };
}

export function loanForeignStarInState(
  prev: CareerState,
  leagueId: string,
  wrestlerId: string,
  durationWeeks: number,
  feeOverride: number | undefined,
  salarySharePct: number
): CareerState {
  const lig = prev.leagues.find((l) => l.id === leagueId);
  const pool = lig?.roster?.length ? lig.roster : lig?.topStars ?? [];
  const star = pool.find((s) => s.id === wrestlerId);
  if (!lig || !star) return prev;
  const loanCost =
    feeOverride ?? Math.round((star.signingBonus * 0.45 * (durationWeeks / 4)) / 500) * 500;
  if (prev.budget < loanCost) return prev;
  const loanRecord: LoanAgreement = {
    id: `loan_${Date.now()}_${wrestlerId}`,
    wrestlerId: star.id,
    fromLeagueId: lig.id,
    fromLeagueName: lig.name,
    toLeagueId: 'player',
    durationWeeks,
    weeksRemaining: durationWeeks,
    fee: loanCost,
    salarySharePct,
    conditions: `Cesión por ${durationWeeks} sem. (${salarySharePct}% sueldo cubierto)`,
    startWeek: prev.week,
    canExtend: true,
    extendedCount: 0,
  };
  const cleanedSource = cleanupPromotionAfterDepartures({
    roster: pool,
    tagTeams: lig.tagTeams ?? [],
    championships: lig.championships ?? [],
    departingWrestlerIds: [star.id],
    week: prev.week,
    reasonLabel: 'cesión internacional',
  });
  return {
    ...prev,
    budget: prev.budget - loanCost,
    activeLoans: [loanRecord, ...(prev.activeLoans ?? [])],
    roster: [
      {
        ...sanitizeDepartingWrestler(star, 'player'),
        loanWeeksRemaining: durationWeeks,
        originLeagueId: lig.id,
        originLeagueName: lig.name,
        stamina: 98,
      },
      ...prev.roster,
    ],
    leagues: prev.leagues.map((l) =>
      l.id === lig.id
        ? {
            ...l,
            roster: cleanedSource.roster,
            tagTeams: cleanedSource.tagTeams,
            championships: cleanedSource.championships,
            topStars: [...cleanedSource.roster]
              .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))
              .slice(0, 5),
          }
        : l
    ),
    gmLeagueRelations: adjustGmLeagueRelation(
      prev.gmLeagueRelations,
      lig,
      3,
      prev.week,
      `Préstamo internacional acordado para ${star.name}.`
    ),
  };
}

export function scoutMarketInState(prev: CareerState): CareerState {
  if (prev.budget < 15000 || prev.scoutCooldown > 0) return prev;
  const fresh = generateFreshFreeAgents(prev.week, prev);
  return {
    ...prev,
    budget: prev.budget - 15000,
    freeAgents: [...fresh, ...prev.freeAgents],
    scoutCooldown: 2,
  };
}
