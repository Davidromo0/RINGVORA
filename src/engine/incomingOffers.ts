import { COUNTRIES } from '../data/brands';
import { resolveRivalGm } from '../data/gms';
import {
  WEEKS_PER_MONTH,
  calculateWrestlerOvr,
  clamp,
  cleanupPromotionAfterDepartures,
  engineRandom,
  sanitizeDepartingWrestler,
  syncWrestlerTitles,
} from '../data/wrestlerFactory';
import {
  CareerState,
  IncomingOfferType,
  IncomingTransferOffer,
  LoanAgreement,
  RivalPromotion,
  WorldNewsItem,
  Wrestler,
} from '../types/game';
import { adjustGmLeagueRelation } from './gmSystem';
import {
  calculateMarketValue,
  computeContractInterest,
  isMarketOfferOnCooldown,
  recordMarketMemoryEntry,
} from './negotiations';
import { recordCompanyTransferStint } from './careerHistory';
import { syncRosterFactions } from './factionsSystem';

const MAX_ACTIVE_INCOMING_OFFERS = 3;
const MIN_PLAYER_ROSTER_AFTER_EXIT = 8;

function shiftMoraleLocal(w: Wrestler, delta: number, minVal = 8, maxVal = 100): Wrestler {
  const baseMorale = w.morale ?? w.psychology?.careerSatisfaction ?? 75;
  const nextMorale = clamp(Math.round(baseMorale + delta), minVal, maxVal);
  return {
    ...w,
    morale: nextMorale,
    psychology: {
      ...w.psychology,
      careerSatisfaction: nextMorale,
    },
  };
}

function round500(n: number): number {
  return Math.max(0, Math.round(n / 500) * 500);
}

function scoreLeagueInterestInWrestler(
  league: RivalPromotion,
  wrestler: Wrestler,
  relationScore: number
): { score: number; reason: string } {
  const ovr = wrestler.ovr ?? calculateWrestlerOvr(wrestler);
  let score = 35 + Math.round((league.prestige - 50) * 0.25);
  const reasons: string[] = [];

  if (league.philosophy === 'Hegemonía Global' && (ovr >= 77 || wrestler.popularity >= 78)) {
    score += 24;
    reasons.push(`encaja en su proyecto de hegemonía global (OVR ${ovr})`);
  } else if (league.philosophy === 'Espectáculo y Ratings' && wrestler.popularity >= 72) {
    score += 22;
    reasons.push(`buscan su carisma y arrastre televisivo (Pop. ${wrestler.popularity})`);
  } else if (
    league.philosophy === 'Strong Style y Dojo' &&
    (wrestler.style === 'Técnico' || wrestler.nationality === 'JP')
  ) {
    score += 22;
    reasons.push(`su estilo ${wrestler.style} encaja en el dojo japonés/técnico`);
  } else if (
    league.philosophy === 'Tradición y Máscaras' &&
    (wrestler.nationality === 'MX' || wrestler.style === 'Aéreo')
  ) {
    score += 22;
    reasons.push(`su perfil aéreo y tradición luchística refuerza la cartelera`);
  } else if (
    league.philosophy === 'Caos Hardcore' &&
    (wrestler.style === 'Brawler' || wrestler.style === 'Powerhouse')
  ) {
    score += 20;
    reasons.push(`necesitan impacto físico y estilo ${wrestler.style}`);
  } else if (league.philosophy === 'Cantera y Desarrollo' && wrestler.age <= 26) {
    score += 24;
    reasons.push(`quieren potenciar su proyección joven (${wrestler.age} años)`);
  }

  if (league.country === wrestler.nationality) {
    score += 14;
    reasons.push(`regresaría como ídolo local a ${COUNTRIES[league.country].name}`);
  }

  if (league.roster.length < 16) {
    score += 14;
    if (reasons.length === 0) reasons.push(`necesitan profundidad inmediata en su plantilla`);
  }

  if (wrestler.satisfactionLog?.wantsToLeave || wrestler.morale < 56) {
    score += 18;
    reasons.push(`su entorno detectó inconformidad en el vestidor`);
  }

  if (wrestler.contractWeeks <= 10) {
    score += 15;
    reasons.push(`entran fuerte antes de que quede libre (${wrestler.contractWeeks} sem.)`);
  }

  if (wrestler.momentum >= 78) {
    score += 10;
  }

  if (relationScore >= 15) score += 6;
  if (relationScore <= -40) score -= 18;

  const reason =
    reasons[0] ??
    `buscan un refuerzo de garantías (OVR ${ovr}) para su cartelera semanal`;
  const capitalized = reason.charAt(0).toUpperCase() + reason.slice(1) + '.';

  return { score, reason: capitalized };
}

export function generateWeeklyIncomingOffers(state: CareerState): {
  offers: IncomingTransferOffer[];
  newsItems: WorldNewsItem[];
} {
  const existing = (state.incomingOffers ?? []).filter((o) => {
    if (o.status !== 'pendiente') return false;
    if (o.expiresWeek < state.week) return false;
    const stillOnRoster = state.roster.some(
      (w) => w.id === o.targetWrestlerId && !w.originLeagueName && w.specialReturnWeeks === undefined
    );
    if (!stillOnRoster) return false;
    const lig = state.leagues.find((l) => l.id === o.fromLeagueId);
    if (!lig || lig.budget < 120000) return false;
    if (o.type === 'intercambio' && o.offeredRivalWrestlerId) {
      const swapAlive = lig.roster.some((rw) => rw.id === o.offeredRivalWrestlerId);
      if (!swapAlive) return false;
    }
    return true;
  });

  if (state.week < 2 || state.roster.length <= MIN_PLAYER_ROSTER_AFTER_EXIT) {
    return { offers: existing, newsItems: [] };
  }

  if (existing.length >= MAX_ACTIVE_INCOMING_OFFERS) {
    return { offers: existing.slice(0, MAX_ACTIVE_INCOMING_OFFERS), newsItems: [] };
  }

  const eligibleTargets = state.roster.filter(
    (w) =>
      w.injuredWeeks <= 1 &&
      !w.originLeagueName &&
      w.specialReturnWeeks === undefined &&
      (w.contract?.signedWeek ?? 0) < state.week
  );
  if (eligibleTargets.length === 0) {
    return { offers: existing, newsItems: [] };
  }

  const hasHotTargets = eligibleTargets.some(
    (w) => w.satisfactionLog?.wantsToLeave || w.contractWeeks <= 10 || w.momentum >= 80
  );
  const rollChance = hasHotTargets ? 0.88 : eligibleTargets.length >= 9 ? 0.78 : 0.65;
  if (engineRandom() > rollChance) {
    return { offers: existing, newsItems: [] };
  }

  const maxToAdd =
    existing.length === 0 && state.roster.length >= 12 && engineRandom() < 0.35 ? 2 : 1;
  const createdOffers: IncomingTransferOffer[] = [];
  const newsItems: WorldNewsItem[] = [];
  const usedPairKeys = new Set(
    existing.map((o) => `${o.fromLeagueId}::${o.targetWrestlerId}`)
  );
  const usedSwapIds = new Set(
    existing.map((o) => o.offeredRivalWrestlerId).filter((id): id is string => Boolean(id))
  );

  // Build scored league-wrestler candidate pairs
  const candidates: {
    league: RivalPromotion;
    wrestler: Wrestler;
    score: number;
    reason: string;
  }[] = [];

  for (const w of eligibleTargets) {
    for (const lig of state.leagues) {
      if (lig.budget < 220000 || lig.roster.length >= 26) continue;
      if (w.gender === 'F' && !lig.championships.some((c) => c.division === 'Femenina')) continue;
      const pairKey = `${lig.id}::${w.id}`;
      if (usedPairKeys.has(pairKey)) continue;
      if (isMarketOfferOnCooldown(state.marketMemory, lig.id, w.id, state.week)) continue;

      const relScore = state.gmLeagueRelations?.[lig.id]?.score ?? 0;
      const fit = scoreLeagueInterestInWrestler(lig, w, relScore);
      const wOvrLocal = w.ovr ?? calculateWrestlerOvr(w);
      const prestigePull =
        state.prestige < 62 && lig.prestige >= state.prestige + 10 && wOvrLocal >= 74
          ? 16
          : 0;
      if (fit.score + prestigePull >= 52) {
        candidates.push({
          league: lig,
          wrestler: w,
          score: fit.score + prestigePull + Math.round(engineRandom() * 14),
          reason:
            prestigePull > 0 && fit.score < 58
              ? `${lig.name} busca fichar a la figura emergente de ${state.brand.shortCode} (OVR ${wOvrLocal}).`
              : fit.reason,
        });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  const pickedWrestlerIds = new Set<string>();
  const pickedLeagueIds = new Set<string>();

  for (const cand of candidates) {
    if (createdOffers.length >= maxToAdd) break;
    if (existing.length + createdOffers.length >= MAX_ACTIVE_INCOMING_OFFERS) break;
    if (pickedWrestlerIds.has(cand.wrestler.id) || pickedLeagueIds.has(cand.league.id)) continue;

    const target = cand.wrestler;
    const lig = cand.league;
    const targetOvr = target.ovr ?? calculateWrestlerOvr(target);
    const marketVal = calculateMarketValue(target, state.prestige, state.week);
    const holdsTitle = Boolean((target.titlesHeld?.length ?? 0) > 0 || target.titleHeld);
    const maxLeagueSpend = Math.max(0, lig.budget - 160000);
    if (maxLeagueSpend < 45000) continue;

    const loanEligible =
      !holdsTitle &&
      (target.age <= 27 ||
        target.cardPosition === 'Desarrollo' ||
        target.cardPosition === 'Apertura' ||
        target.lastBookedWeek === undefined);

    const swapCandidate = lig.roster
      .filter(
        (rw) =>
          !usedSwapIds.has(rw.id) &&
          !(rw.titlesHeld?.length ?? 0) &&
          !rw.titleHeld &&
          !rw.originLeagueName &&
          rw.specialReturnWeeks === undefined &&
          rw.injuredWeeks === 0 &&
          (rw.gender === 'M' || state.womensDivisionUnlocked !== false)
      )
      .sort((a, b) => {
        const diffA = Math.abs((a.ovr ?? 70) - (targetOvr - 3));
        const diffB = Math.abs((b.ovr ?? 70) - (targetOvr - 3));
        return diffA - diffB;
      })[0];

    const typeRoll = engineRandom();
    let offerType: IncomingOfferType = 'traspaso';
    if (loanEligible && typeRoll < 0.28) {
      offerType = 'cesion';
    } else if (swapCandidate && typeRoll >= 0.28 && typeRoll < 0.56) {
      offerType = 'intercambio';
    }

    const gmName = resolveRivalGm(lig).name;
    let cashOffer = 0;
    let loanWeeks: number | undefined;
    let loanSalarySharePct: number | undefined;
    let offeredRivalWrestlerId: string | undefined;
    let offeredRivalWrestlerName: string | undefined;
    let offeredRivalWrestlerOvr: number | undefined;
    let offeredRivalWrestlerPortrait: string | undefined;
    let reason = cand.reason;

    if (offerType === 'cesion') {
      loanWeeks = engineRandom() < 0.45 ? 4 : engineRandom() < 0.8 ? 6 : 8;
      loanSalarySharePct = lig.prestige >= 70 ? 100 : 85;
      const baseLoanFee = clamp(Math.round(marketVal * 0.14 * (loanWeeks / 4)), 14000, 110000);
      cashOffer = round500(Math.min(maxLeagueSpend, baseLoanFee));
      reason = `${lig.name} solicita una cesión de ${loanWeeks} semanas cubriendo el ${loanSalarySharePct}% de su ficha. ${cand.reason}`;
    } else if (offerType === 'intercambio' && swapCandidate) {
      const swapVal = calculateMarketValue(swapCandidate, lig.prestige, state.week);
      const rawCashDiff = Math.max(15000, marketVal - swapVal * 0.85);
      cashOffer = round500(Math.min(maxLeagueSpend, rawCashDiff));
      offeredRivalWrestlerId = swapCandidate.id;
      offeredRivalWrestlerName = swapCandidate.name;
      offeredRivalWrestlerOvr = swapCandidate.ovr ?? calculateWrestlerOvr(swapCandidate);
      offeredRivalWrestlerPortrait = swapCandidate.portraitUrl;
      usedSwapIds.add(swapCandidate.id);
      reason = `${lig.name} ofrece a ${swapCandidate.name} (OVR ${offeredRivalWrestlerOvr}) más compensación económica. ${cand.reason}`;
    } else {
      offerType = 'traspaso';
      const premiumMult =
        wrestlerContractFactor(target) * (0.95 + engineRandom() * 0.25) * (lig.prestige >= 78 ? 1.12 : 1);
      const rawCash = Math.max(45000, marketVal * premiumMult);
      cashOffer = round500(Math.min(maxLeagueSpend, rawCash));
      if (cashOffer < 40000) continue;
    }

    const prestigeGap = lig.prestige - state.prestige;
    const proposedRole: IncomingTransferOffer['proposedRole'] =
      targetOvr >= 80
        ? 'Estelar'
        : targetOvr >= 74
        ? 'Co-Estelar'
        : targetOvr >= 67
        ? 'Media Cartelera'
        : target.age <= 24
        ? 'Desarrollo'
        : 'Apertura';
    const buyerImportance: IncomingTransferOffer['buyerImportance'] =
      offerType === 'cesion'
        ? 'Rotación'
        : targetOvr >= 79 || target.cardPosition === 'Estelar'
        ? 'Estelar'
        : cand.score >= 72
        ? 'Prioritario'
        : target.age <= 24
        ? 'Desarrollo'
        : 'Rotación';

    const relVal = state.gmWrestlerRelations?.[target.id]?.score ?? 0;
    const simulatedOfferSalary = round500(
      Math.max(target.salary * 1.04, target.salary + Math.max(0, prestigeGap * 40))
    );
    const interestBreakdown = computeContractInterest(
      target,
      {
        weeklySalary: simulatedOfferSalary,
        signingBonus: Math.round(simulatedOfferSalary * 1.5),
        durationMonths: 18,
        promisedPosition: proposedRole,
        promisedTitleShot: buyerImportance === 'Estelar',
        winBonus: Math.round(simulatedOfferSalary * 0.16),
        clauses: [],
        datesPerMonth: target.age >= 34 ? 3 : 4,
      },
      {
        targetCountry: lig.country,
        targetPrestige: lig.prestige,
        isRenewal: false,
        isFreeAgent: false,
        currentEmployerPrestige: state.prestige,
        difficulty: state.brand.difficulty,
        gmWrestlerRelationScore: relVal,
      }
    );
    const wrestlerAcceptancePct = clamp(interestBreakdown.interest, 8, 96);
    const acceptanceProbabilityPct = clamp(
      Math.round(
        (cashOffer / Math.max(1000, marketVal)) * 48 +
          (wrestlerAcceptancePct * 0.45) +
          (target.contractWeeks <= 10 ? 12 : 0)
      ),
      8,
      96
    );
    const wrestlerInterest: IncomingTransferOffer['wrestlerInterest'] =
      wrestlerAcceptancePct >= 62
        ? 'quiere_salir'
        : wrestlerAcceptancePct >= 38
        ? 'indeciso'
        : 'quiere_quedarse';
    const wrestlerOpinion =
      wrestlerInterest === 'quiere_salir'
        ? `Ve con buenos ojos marcharse a ${lig.shortCode} por el rol de ${proposedRole} y la proyección deportiva.`
        : wrestlerInterest === 'quiere_quedarse'
        ? `Prefiere seguir en ${state.brand.name}, aunque escucha por respeto profesional.`
        : `Está indeciso: analiza el salto a ${lig.shortCode} (${proposedRole}) frente a su momento actual aquí.`;

    const offer: IncomingTransferOffer = {
      id: `inc_${state.week}_${lig.id}_${target.id}`,
      weekCreated: state.week,
      expiresWeek: state.week + 3,
      type: offerType,
      fromLeagueId: lig.id,
      fromLeagueName: lig.name,
      fromLeagueShortCode: lig.shortCode,
      fromLeagueCountry: lig.country,
      fromLeaguePrestige: lig.prestige,
      fromGmName: gmName,
      targetWrestlerId: target.id,
      targetWrestlerName: target.name,
      cashOffer,
      loanWeeks,
      loanSalarySharePct,
      offeredRivalWrestlerId,
      offeredRivalWrestlerName,
      offeredRivalWrestlerOvr,
      offeredRivalWrestlerPortrait,
      reason,
      counterUsed: false,
      status: 'pendiente',
      proposedRole,
      buyerImportance,
      wrestlerInterest,
      wrestlerAcceptancePct,
      wrestlerOpinion,
      marketValuation: marketVal,
      acceptanceProbabilityPct,
      interestBreakdown,
    };

    createdOffers.push(offer);
    pickedWrestlerIds.add(target.id);
    pickedLeagueIds.add(lig.id);

    if (targetOvr >= 75 || cashOffer >= 150000 || offerType === 'intercambio') {
      newsItems.push({
        id: `wn_incoff_${state.week}_${lig.id}_${target.id}`,
        week: state.week,
        leagueId: lig.id,
        leagueName: lig.name,
        country: lig.country,
        scope: lig.country === state.brand.country ? 'nacional' : 'internacional',
        category: 'oportunidad',
        wrestlerId: target.id,
        wrestlerName: target.name,
        headline:
          offerType === 'cesion'
            ? `${lig.shortCode} pide la cesión de ${target.name} (${loanWeeks} sem.)`
            : offerType === 'intercambio'
            ? `Trueque sobre la mesa: ${lig.shortCode} ofrece a ${offeredRivalWrestlerName} + $${cashOffer.toLocaleString('es-ES')} por ${target.name}`
            : `Oferta formal: ${lig.name} puja $${cashOffer.toLocaleString('es-ES')} por ${target.name}`,
        detail: `${gmName} (${lig.shortCode}) abrió conversaciones con ${state.brand.name}. ${cand.reason}`,
      });
    }
  }

  return {
    offers: [...createdOffers, ...existing].slice(0, MAX_ACTIVE_INCOMING_OFFERS),
    newsItems,
  };
}

function wrestlerContractFactor(w: Wrestler): number {
  if (w.contractWeeks <= 6) return 0.78;
  if (w.contractWeeks <= 14) return 0.9;
  if (w.contractWeeks >= 40) return 1.12;
  return 1.0;
}

export function getIncomingOfferCounterCeiling(
  state: CareerState,
  offer: IncomingTransferOffer
): number {
  const lig = state.leagues.find((l) => l.id === offer.fromLeagueId);
  const target = state.roster.find((w) => w.id === offer.targetWrestlerId);
  if (!lig || !target) return offer.cashOffer;

  const relScore = state.gmLeagueRelations?.[lig.id]?.score ?? 0;
  const relBonus = relScore >= 20 ? 0.08 : relScore <= -25 ? -0.06 : 0;
  const maxReserveCash = Math.max(offer.cashOffer, lig.budget - 70000);
  const marketVal = calculateMarketValue(target, state.prestige, state.week);

  if (offer.type === 'cesion') {
    const ceiling = Math.max(offer.cashOffer * (1.28 + relBonus), marketVal * 0.24);
    return round500(Math.min(maxReserveCash, ceiling));
  }
  if (offer.type === 'intercambio') {
    const ceiling = offer.cashOffer * (1.3 + relBonus) + 6000;
    return round500(Math.min(maxReserveCash, ceiling));
  }
  const marketCap = marketVal * (1.34 + relBonus);
  const ceiling = Math.max(offer.cashOffer * (1.22 + relBonus), Math.min(marketCap, offer.cashOffer * 1.42));
  return round500(Math.min(maxReserveCash, ceiling));
}

export function estimateCounterAcceptance(
  state: CareerState,
  offer: IncomingTransferOffer,
  requestedCash: number
): { label: 'Muy probable' | 'Equilibrada' | 'Arriesgada' | 'Improbable'; tone: 'emerald' | 'gold' | 'amber' | 'red' } {
  const ceiling = getIncomingOfferCounterCeiling(state, offer);
  if (requestedCash <= offer.cashOffer) {
    return { label: 'Muy probable', tone: 'emerald' };
  }
  const ratio = requestedCash / Math.max(1000, ceiling);
  if (ratio <= 0.92) return { label: 'Muy probable', tone: 'emerald' };
  if (ratio <= 1.03) return { label: 'Equilibrada', tone: 'gold' };
  if (ratio <= 1.18) return { label: 'Arriesgada', tone: 'amber' };
  return { label: 'Improbable', tone: 'red' };
}

export function evaluateCounterIncomingOffer(
  state: CareerState,
  offerId: string,
  requestedCashRaw: number
): {
  ok: boolean;
  accepted: boolean;
  walkedAway?: boolean;
  nextState: CareerState;
  message: string;
} {
  const offer = (state.incomingOffers ?? []).find(
    (o) => o.id === offerId && o.status === 'pendiente'
  );
  if (!offer) {
    return { ok: false, accepted: false, nextState: state, message: 'Oferta no encontrada.' };
  }
  if (offer.counterUsed) {
    return {
      ok: false,
      accepted: false,
      nextState: state,
      message: 'Ya enviaste una contraoferta para esta propuesta.',
    };
  }

  const requestedCash = round500(Math.max(offer.cashOffer, requestedCashRaw));
  const ceiling = getIncomingOfferCounterCeiling(state, offer);
  const lig = state.leagues.find((l) => l.id === offer.fromLeagueId);
  if (!lig) {
    return { ok: false, accepted: false, nextState: state, message: 'La empresa ofertante ya no está disponible.' };
  }

  if (requestedCash <= ceiling) {
    const updatedOffers = (state.incomingOffers ?? []).map((o) =>
      o.id === offerId
        ? {
            ...o,
            cashOffer: requestedCash,
            counterUsed: true,
            reason: `${offer.fromGmName} aceptó tu contraoferta de $${requestedCash.toLocaleString('es-ES')}. Lista para cerrar.`,
          }
        : o
    );
    return {
      ok: true,
      accepted: true,
      nextState: { ...state, incomingOffers: updatedOffers },
      message: `${offer.fromGmName} (${offer.fromLeagueShortCode}) aceptó tu contraoferta de $${requestedCash.toLocaleString('es-ES')}. Pulsa "Aceptar" para sellar el acuerdo.`,
    };
  }

  if (requestedCash > ceiling * 1.24) {
    const remainingOffers = (state.incomingOffers ?? []).filter((o) => o.id !== offerId);
    const nextRel = adjustGmLeagueRelation(
      state.gmLeagueRelations,
      lig,
      -4,
      state.week,
      `Exigencia excesiva en negociación por ${offer.targetWrestlerName}.`
    );
    const nextMemory = recordMarketMemoryEntry(
      state.marketMemory,
      {
        id: `mm_walk_${state.week}_${offer.id}`,
        week: state.week,
        expiresWeek: state.week + 8,
        kind: 'walked_away',
        leagueId: lig.id,
        wrestlerId: offer.targetWrestlerId,
        summary: `${lig.shortCode} se retiró tras contraoferta excesiva de $${requestedCash.toLocaleString('es-ES')}.`,
        amount: requestedCash,
      },
      state.week,
      8
    );
    return {
      ok: true,
      accepted: false,
      walkedAway: true,
      nextState: {
        ...state,
        incomingOffers: remainingOffers,
        gmLeagueRelations: nextRel,
        marketMemory: nextMemory,
      },
      message: `${offer.fromGmName} consideró excesiva la contraoferta ($${requestedCash.toLocaleString('es-ES')}) y retiró la propuesta de ${offer.fromLeagueShortCode}.`,
    };
  }

  const compromise = Math.max(
    offer.cashOffer,
    round500((offer.cashOffer + ceiling) / 2)
  );
  const updatedOffers = (state.incomingOffers ?? []).map((o) =>
    o.id === offerId
      ? {
          ...o,
          cashOffer: compromise,
          counterUsed: true,
          reason: `${offer.fromGmName} no alcanza tu cifra completa, pero mejora su oferta final a $${compromise.toLocaleString('es-ES')}.`,
        }
      : o
  );
  return {
    ok: true,
    accepted: false,
    nextState: { ...state, incomingOffers: updatedOffers },
    message: `${offer.fromGmName} plantó su oferta final en $${compromise.toLocaleString('es-ES')}.`,
  };
}

export function resolveIncomingTransferOffer(
  state: CareerState,
  offerId: string,
  decision: 'accept' | 'reject'
): { ok: boolean; nextState: CareerState; message: string } {
  const offer = (state.incomingOffers ?? []).find(
    (o) => o.id === offerId && o.status === 'pendiente'
  );
  if (!offer) {
    return { ok: false, nextState: state, message: 'Esta oferta ya expiró o fue resuelta.' };
  }

  const target = state.roster.find((w) => w.id === offer.targetWrestlerId);
  const buyerLeague = state.leagues.find((l) => l.id === offer.fromLeagueId);

  if (decision === 'reject') {
    const remaining = (state.incomingOffers ?? []).filter((o) => o.id !== offerId);
    let nextRoster = state.roster;
    let moraleNote = '';
    if (target) {
      const frustrated =
        target.satisfactionLog?.wantsToLeave ||
        target.contractWeeks <= 8 ||
        (offer.fromLeaguePrestige >= state.prestige + 10 && target.psychology.ambition >= 74);
      if (frustrated) {
        nextRoster = state.roster.map((w) =>
          w.id === target.id ? shiftMoraleLocal(w, -6, 15) : w
        );
        moraleNote = ` ${target.name} esperaba evaluar ese salto (-6 Moral).`;
      } else {
        nextRoster = state.roster.map((w) =>
          w.id === target.id
            ? {
                ...shiftMoraleLocal(w, 3),
                psychology: {
                  ...w.psychology,
                  boardTrust: Math.min(100, w.psychology.boardTrust + 4),
                },
              }
            : w
        );
        moraleNote = ` ${target.name} valora que lo declares pieza clave (+3 Moral).`;
      }
    }
    const nextMemory = recordMarketMemoryEntry(
      state.marketMemory,
      {
        id: `mm_rej_${state.week}_${offer.id}`,
        week: state.week,
        expiresWeek: state.week + 6,
        kind: 'rejected_incoming',
        leagueId: offer.fromLeagueId,
        wrestlerId: offer.targetWrestlerId,
        summary: `Oferta rechazada de ${offer.fromLeagueShortCode} por ${offer.targetWrestlerName}.`,
        amount: offer.cashOffer,
      },
      state.week,
      6
    );
    return {
      ok: true,
      nextState: {
        ...state,
        roster: nextRoster,
        incomingOffers: remaining,
        marketMemory: nextMemory,
      },
      message: `Oferta de ${offer.fromLeagueShortCode} rechazada.${moraleNote}`,
    };
  }

  // decision === 'accept'
  if (!target || !buyerLeague) {
    return {
      ok: false,
      nextState: state,
      message: 'El luchador o la empresa compradora ya no están disponibles.',
    };
  }

  const isSwap = offer.type === 'intercambio';
  if (!isSwap && state.roster.length - 1 < 7) {
    return {
      ok: false,
      nextState: state,
      message: 'No puedes aceptar más salidas: necesitas al menos 7 luchadores en plantilla.',
    };
  }

  let swapRivalWrestler: Wrestler | undefined;
  if (isSwap) {
    swapRivalWrestler = buyerLeague.roster.find((rw) => rw.id === offer.offeredRivalWrestlerId);
    if (!swapRivalWrestler) {
      return {
        ok: false,
        nextState: state,
        message: 'El luchador incluido en el intercambio ya no pertenece a esa empresa.',
      };
    }
  }

  const actualCash = Math.min(offer.cashOffer, Math.max(0, buyerLeague.budget - 40000));
  const cleanedPlayer = cleanupPromotionAfterDepartures({
    roster: state.roster,
    tagTeams: state.tagTeams ?? [],
    championships: state.championships,
    rivalries: state.rivalries,
    booking: state.booking,
    departingWrestlerIds: [target.id],
    week: state.week,
    reasonLabel:
      offer.type === 'cesion'
        ? `cesión a ${buyerLeague.shortCode}`
        : `traspaso a ${buyerLeague.shortCode}`,
  });

  let nextRoster = cleanedPlayer.roster;
  let nextLoans = [...(state.activeLoans ?? [])];
  let nextLeagues = state.leagues.map((l) => ({
    ...l,
    roster: [...l.roster],
    tagTeams: [...(l.tagTeams ?? [])],
    championships: l.championships.map((c) => ({ ...c })),
    topStars: [...l.topStars],
  }));

  const targetBuyerIdx = nextLeagues.findIndex((l) => l.id === buyerLeague.id);
  const buyer = nextLeagues[targetBuyerIdx];

  if (offer.type === 'cesion') {
    const loanWeeks = offer.loanWeeks ?? 6;
    const sharePct = offer.loanSalarySharePct ?? 90;
    const loanEntry: LoanAgreement = {
      id: `loan_out_${state.week}_${target.id}`,
      wrestlerId: target.id,
      fromLeagueId: 'player',
      fromLeagueName: state.brand.name,
      toLeagueId: buyer.id,
      durationWeeks: loanWeeks,
      weeksRemaining: loanWeeks,
      fee: actualCash,
      salarySharePct: sharePct,
      conditions: `Cedido a ${buyer.name} (${sharePct}% salario cubierto)`,
      startWeek: state.week,
      canExtend: false,
      extendedCount: 0,
    };
    nextLoans.unshift(loanEntry);

    const loanedToRival: Wrestler = recordCompanyTransferStint(
      {
        ...sanitizeDepartingWrestler(target, buyer.id),
        factionId: null,
        originLeagueId: 'player',
        originLeagueName: state.brand.name,
        loanWeeksRemaining: loanWeeks,
        currentPromotionId: buyer.id,
      },
      {
        week: state.week,
        newPromotionId: buyer.id,
        newPromotionName: buyer.name,
        type: 'cesion',
        exitReason: `Cedido ${loanWeeks} semanas desde ${state.brand.name}`,
      }
    );
    buyer.budget = Math.max(0, buyer.budget - actualCash);
    buyer.roster = syncWrestlerTitles([loanedToRival, ...buyer.roster], buyer.championships);
    buyer.topStars = [...buyer.roster]
      .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))
      .slice(0, 5);
    buyer.lastHeadline = `${buyer.name} suma cedido a ${target.name} desde ${state.brand.shortCode} por ${loanWeeks} sem.`;
  } else {
    // Clean buyer roster if swap
    if (isSwap && swapRivalWrestler) {
      const cleanedBuyer = cleanupPromotionAfterDepartures({
        roster: buyer.roster,
        tagTeams: buyer.tagTeams ?? [],
        championships: buyer.championships,
        departingWrestlerIds: [swapRivalWrestler.id],
        week: state.week,
        reasonLabel: `intercambio con ${state.brand.shortCode}`,
      });
      buyer.roster = cleanedBuyer.roster;
      buyer.tagTeams = cleanedBuyer.tagTeams;
      buyer.championships = cleanedBuyer.championships;

      const acquiredForPlayer: Wrestler = recordCompanyTransferStint(
        {
          ...sanitizeDepartingWrestler(swapRivalWrestler, 'player'),
          factionId: null,
          originLeagueId: undefined,
          originLeagueName: undefined,
          currentPromotionId: 'player',
          morale: 82,
          contractWeeks: 48,
          contract: {
            ...swapRivalWrestler.contract,
            signedWeek: state.week,
            durationMonths: 12,
            expiryWeek: state.week + 48,
            renewalStatus: 'aceptada',
          },
          psychology: {
            ...swapRivalWrestler.psychology,
            careerSatisfaction: 82,
            boardTrust: 78,
          },
        },
        {
          week: state.week,
          newPromotionId: 'player',
          newPromotionName: state.brand.name,
          type: 'traspaso',
          exitReason: `Intercambio con ${buyer.name}`,
        }
      );
      nextRoster = syncWrestlerTitles([acquiredForPlayer, ...nextRoster], cleanedPlayer.championships);
    }

    const soldToBuyer: Wrestler = recordCompanyTransferStint(
      {
        ...sanitizeDepartingWrestler(target, buyer.id),
        factionId: null,
        originLeagueId: undefined,
        originLeagueName: undefined,
        loanWeeksRemaining: undefined,
        currentPromotionId: buyer.id,
        morale: 84,
        contractWeeks: 14 * WEEKS_PER_MONTH,
        contract: {
          ...target.contract,
          signedWeek: state.week,
          durationMonths: 14,
          expiryWeek: state.week + 14 * WEEKS_PER_MONTH,
          renewalStatus: 'aceptada',
        },
        psychology: {
          ...target.psychology,
          careerSatisfaction: 84,
        },
      },
      {
        week: state.week,
        newPromotionId: buyer.id,
        newPromotionName: buyer.name,
        type: 'traspaso',
        exitReason: isSwap ? `Trueque desde ${state.brand.name}` : `Traspaso desde ${state.brand.name}`,
      }
    );
    buyer.budget = Math.max(0, buyer.budget - actualCash);
    buyer.roster = syncWrestlerTitles([soldToBuyer, ...buyer.roster], buyer.championships);
    const syncedBuyerFacs = syncRosterFactions(buyer.roster, buyer.factions, buyer.id);
    buyer.roster = syncedBuyerFacs.roster;
    buyer.factions = syncedBuyerFacs.factions;
    const mainHolder = buyer.championships[0]?.holderId
      ? buyer.roster.find((w) => w.id === buyer.championships[0].holderId)?.name
      : undefined;
    buyer.championName = mainHolder ?? 'Vacante';
    buyer.topStars = [...buyer.roster]
      .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))
      .slice(0, 5);
    buyer.lastHeadline = isSwap && swapRivalWrestler
      ? `Intercambio entre ${buyer.shortCode} y ${state.brand.shortCode}: llega ${target.name} por ${swapRivalWrestler.name}.`
      : `${buyer.name} ficha a ${target.name} desde ${state.brand.name}.`;
  }

  const syncedPlayerFacs = syncRosterFactions(nextRoster, state.factions, 'player');
  nextRoster = syncedPlayerFacs.roster;

  const newsHeadline =
    offer.type === 'cesion'
      ? `Cesión oficial: ${target.name} jugará ${offer.loanWeeks} semanas en ${buyer.name}`
      : isSwap && swapRivalWrestler
      ? `¡Trueque oficial! ${target.name} pasa a ${buyer.shortCode} y ${swapRivalWrestler.name} llega a ${state.brand.shortCode}`
      : `¡Traspaso cerrado! ${buyer.name} ficha a ${target.name} por $${actualCash.toLocaleString('es-ES')}`;

  const newsDetail =
    offer.type === 'cesion'
      ? `${state.brand.name} percibe $${actualCash.toLocaleString('es-ES')} de tarifa y el ${offer.loanSalarySharePct ?? 90}% del salario queda cubierto durante su excursión.`
      : isSwap && swapRivalWrestler
      ? `Acuerdo completo entre directivas con +$${actualCash.toLocaleString('es-ES')} para ${state.brand.shortCode}.`
      : `Operación formal acordada entre ${state.brand.shortCode} y ${buyer.shortCode}.`;

  const newsItem: WorldNewsItem = {
    id: `wn_incoff_acc_${state.week}_${target.id}`,
    week: state.week,
    leagueId: buyer.id,
    leagueName: buyer.name,
    country: buyer.country,
    scope: buyer.country === state.brand.country ? 'nacional' : 'internacional',
    category: 'fichaje',
    wrestlerId: target.id,
    wrestlerName: target.name,
    headline: newsHeadline,
    detail: newsDetail,
  };

  // Remove the accepted offer and any other pending offer for the same wrestler
  const remainingOffers = (state.incomingOffers ?? []).filter(
    (o) => o.id !== offerId && o.targetWrestlerId !== target.id
  );

  const nextRelations = adjustGmLeagueRelation(
    state.gmLeagueRelations,
    buyer,
    6,
    state.week,
    `Negociación cordial cerrada por ${target.name}.`
  );

  const nextGm = state.gm
    ? { ...state.gm, reputation: clamp(state.gm.reputation + 1, 1, 100) }
    : undefined;

  const feedbackMsg =
    offer.type === 'cesion'
      ? `Cesión cerrada: ${target.name} parte a ${buyer.shortCode} por ${offer.loanWeeks} sem. (+$${actualCash.toLocaleString('es-ES')}).`
      : isSwap && swapRivalWrestler
      ? `Intercambio completado: ${swapRivalWrestler.name} se une a tu plantilla y recibes +$${actualCash.toLocaleString('es-ES')}.`
      : `Traspaso completado: ${target.name} ficha por ${buyer.name} (+$${actualCash.toLocaleString('es-ES')}).`;

  const nextMemory = recordMarketMemoryEntry(
    state.marketMemory,
    {
      id: `mm_deal_${state.week}_${offer.id}`,
      week: state.week,
      expiresWeek: state.week + 24,
      kind: offer.type === 'cesion' ? 'loan_deal' : 'transfer_deal',
      leagueId: buyer.id,
      wrestlerId: target.id,
      summary: feedbackMsg,
      amount: actualCash,
    },
    state.week,
    4
  );

  return {
    ok: true,
    nextState: {
      ...state,
      budget: state.budget + actualCash,
      roster: nextRoster,
      factions: syncedPlayerFacs.factions,
      tagTeams: cleanedPlayer.tagTeams,
      championships: cleanedPlayer.championships,
      rivalries: cleanedPlayer.rivalries,
      booking: cleanedPlayer.booking,
      leagues: nextLeagues,
      activeLoans: nextLoans,
      incomingOffers: remainingOffers,
      marketMemory: nextMemory,
      gmLeagueRelations: nextRelations,
      gm: nextGm,
      worldNews: [newsItem, ...(state.worldNews ?? [])].slice(0, 50),
    },
    message: feedbackMsg,
  };
}
