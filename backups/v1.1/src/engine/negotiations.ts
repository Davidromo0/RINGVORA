import {
  CardPosition,
  Championship,
  CompanyTransferDecision,
  ContractAlertLevel,
  ContractClause,
  CountryCode,
  DifficultyMode,
  RivalPromotion,
  Rivalry,
  TransferOfferTerms,
  Wrestler,
  WrestlerEventAlert,
  WrestlerNegotiationDecision,
  WrestlerNegotiationOffer,
} from '../types/game';
import {
  WEEKS_PER_MONTH,
  clamp,
  engineRandom,
  getContractAlertLevel,
} from '../data/wrestlerFactory';
import { getDifficultyEconomyProfile } from '../data/brands';

const POSITION_ORDER: Record<CardPosition, number> = {
  Desarrollo: 1,
  Apertura: 2,
  'Media Cartelera': 3,
  'Co-Estelar': 4,
  Estelar: 5,
};

export function calculateMarketValue(
  w: Wrestler,
  employerPrestige = 55,
  currentWeek = 1
): number {
  const baseQuality = w.skill * 0.45 + w.popularity * 0.4 + w.charisma * 0.15;
  const rawBase = Math.pow(Math.max(40, baseQuality), 2.15) * 4.2;

  const ageFactor =
    w.age <= 22 ? 1.1 : w.age <= 32 ? 1.25 : w.age <= 37 ? 0.95 : 0.65;

  const weeksLeft = Math.max(
    0,
    w.contract ? w.contract.expiryWeek - currentWeek : w.contractWeeks
  );
  const contractFactor =
    weeksLeft === 0
      ? 0.25
      : weeksLeft <= 12
      ? 0.48
      : weeksLeft <= 24
      ? 0.78
      : weeksLeft >= 48
      ? 1.2
      : 1.0;

  const isChamp = Boolean((w.titlesHeld?.length ?? 0) > 0 || w.titleHeld);
  const titleFactor = isChamp ? 1.48 : 1.0;
  const starFactor =
    w.cardPosition === 'Estelar'
      ? 1.32
      : w.cardPosition === 'Co-Estelar'
      ? 1.12
      : 0.95;
  const prestigeFactor = 0.78 + (employerPrestige / 100) * 0.62;

  return Math.round(
    (rawBase * ageFactor * contractFactor * titleFactor * starFactor * prestigeFactor) / 500
  ) * 500;
}

export interface WrestlerNegotiationProfile {
  expectedSalary: number;
  expectedSigningBonus: number;
  expectedWinBonus: number;
  preferredMonths: number;
  preferredPosition: CardPosition;
  preferredDatesPerMonth: number;
  valuedClauses: ContractClause[];
  dealBreakers: string[];
  motivationPitch: string;
  competingPressureSalary: number;
  topCompetingLeagueName?: string;
}

export function getExpectedSalary(
  w: Wrestler,
  targetPrestige: number,
  isTopLeagueOffer: boolean,
  difficulty: DifficultyMode = 'normal'
): number {
  const eco = getDifficultyEconomyProfile(difficulty);
  const qualityAnchor = Math.round(w.skill * 52 + w.popularity * 32 + w.charisma * 8);
  const marketSalary = Math.max(w.salary, qualityAnchor);
  const greedMult = 0.88 + (w.psychology.financialGreed / 100) * 0.36;
  const prestigeMult = 0.92 + (targetPrestige / 100) * 0.25;
  const topBonus = isTopLeagueOffer ? 1.08 : 1.0;
  const motivationMult =
    w.motivation === 'Dinero'
      ? 1.12
      : w.motivation === 'Legado' && targetPrestige >= 72
      ? 0.94
      : w.motivation === 'Lealtad' && w.age >= 34
      ? 0.96
      : w.motivation === 'Desarrollo' && w.age <= 24
      ? 0.95
      : 1.0;
  return (
    Math.round(
      (marketSalary * greedMult * prestigeMult * topBonus * motivationMult * eco.salaryExpectationMult) / 100
    ) * 100
  );
}

export function buildNegotiationProfile(
  wrestler: Wrestler,
  context: {
    targetPrestige: number;
    targetCountry?: CountryCode;
    difficulty?: DifficultyMode;
    isRenewal?: boolean;
    competingOffers?: { leagueName: string; offerSalary: number }[];
  }
): WrestlerNegotiationProfile {
  const difficulty = context.difficulty ?? 'normal';
  const isTopLeagueOffer = context.targetPrestige >= 75;
  const isEarlyRenewal = Boolean(context.isRenewal && wrestler.contractWeeks > 20);
  const rawExpectedSalary = getExpectedSalary(
    wrestler,
    context.targetPrestige,
    isTopLeagueOffer,
    difficulty
  );
  // Anchor early renewals tightly to the active salary to prevent unrealistic sudden wage spikes
  const expectedSalary = isEarlyRenewal
    ? Math.max(
        wrestler.salary,
        Math.min(
          Math.round((wrestler.salary * 1.18) / 100) * 100,
          rawExpectedSalary
        )
      )
    : rawExpectedSalary;

  const highestCompeting = [...(context.competingOffers ?? [])].sort(
    (a, b) => b.offerSalary - a.offerSalary
  )[0];
  const competingPressureSalary = highestCompeting
    ? Math.max(expectedSalary, highestCompeting.offerSalary)
    : expectedSalary;

  const bonusFactor =
    wrestler.motivation === 'Dinero'
      ? 2.8
      : wrestler.tier === 'Estelar'
      ? 2.2
      : wrestler.tier === 'Media Cartelera'
      ? 1.6
      : 1.1;
  const expectedSigningBonus = context.isRenewal
    ? Math.round((expectedSalary * (bonusFactor * 0.55)) / 500) * 500
    : Math.max(
        Math.round((wrestler.signingBonus * 0.55) / 500) * 500,
        Math.round((expectedSalary * bonusFactor) / 500) * 500
      );

  const expectedWinBonus =
    Math.round(
      (expectedSalary * (wrestler.psychology.competitiveness >= 75 || wrestler.motivation === 'Competitividad' ? 0.24 : 0.16)) / 100
    ) * 100;

  const preferredMonths =
    wrestler.age >= 34 || wrestler.motivation === 'Lealtad'
      ? 18
      : wrestler.age <= 25 && (wrestler.psychology.ambition >= 75 || wrestler.motivation === 'Ambición')
      ? 12
      : 12;

  const preferredPosition: CardPosition =
    wrestler.tier === 'Estelar'
      ? 'Estelar'
      : wrestler.cardPosition === 'Desarrollo' && (wrestler.ovr ?? 70) >= 75
      ? 'Media Cartelera'
      : wrestler.cardPosition;

  const preferredDatesPerMonth =
    wrestler.age >= 36 || wrestler.motivation === 'Legado'
      ? 2
      : wrestler.age >= 32
      ? 3
      : 4;

  const valuedClauses: ContractClause[] = [];
  if (wrestler.tier === 'Estelar' || wrestler.psychology.ego >= 76 || wrestler.motivation === 'Popularidad') {
    valuedClauses.push('Garantía Estelar');
  }
  if (
    wrestler.motivation === 'Ambición' ||
    wrestler.motivation === 'Competitividad' ||
    (wrestler.aspirations ?? []).some(
      (a) => a.status === 'activa' && (a.type === 'world_title' || a.type === 'secondary_title')
    )
  ) {
    valuedClauses.push('Oportunidad Titular');
  }
  if (wrestler.psychology.competitiveness >= 72 || wrestler.motivation === 'Dinero' || wrestler.motivation === 'Competitividad') {
    valuedClauses.push('Bono por Victoria');
  }
  if (wrestler.age >= 34 || wrestler.motivation === 'Legado') {
    valuedClauses.push('Calendario Reducido');
  }
  if (wrestler.psychology.loyalty >= 68 || wrestler.motivation === 'Lealtad' || wrestler.motivation === 'Liderazgo') {
    valuedClauses.push('Cláusula No Traspaso');
  }

  const dealBreakers: string[] = [];
  const wOvr = wrestler.ovr ?? 70;
  if ((wrestler.tier === 'Estelar' || wOvr >= 75) && context.targetPrestige < 55) {
    dealBreakers.push(
      `Empresa pequeña (Prestigio ${context.targetPrestige}/100): exige prima superior y garantías deportivas.`
    );
  }
  if (wrestler.age >= 35) {
    dealBreakers.push('Veterano: penaliza agendas de 4 fechas/mes sin descanso.');
  }
  if (wrestler.psychology.ego >= 78) {
    dealBreakers.push(`No acepta descender de su rol (${preferredPosition}).`);
  }
  if (highestCompeting) {
    dealBreakers.push(
      `Tiene sondeo rival de ${highestCompeting.leagueName} (~$${highestCompeting.offerSalary.toLocaleString('es-ES')}/sem.).`
    );
  }

  const motivationLabels: Record<Wrestler['motivation'], string> = {
    Dinero: 'Prioriza salario semanal fuerte y bono de firma inmediato.',
    Popularidad: 'Busca gran proyección televisiva, micrófono y vitrina estelar.',
    Ambición: 'Exige ascenso en la cartelera y oportunidad titular escrita.',
    Competitividad: 'Valora bono por victoria competitivo y retos por campeonatos.',
    Lealtad: 'Responde a contratos largos, estabilidad en su país y cláusula no traspaso.',
    Liderazgo: 'Busca proyecto serio donde encabezar el vestidor y proteger su rol.',
    Legado: 'Responde mejor a prestigio deportivo, calendario cuidado (2-3 fechas/mes) y rivalidades.',
    Desarrollo: 'Prioriza minutos frecuentes en el ring (4 fechas/mes) y crecimiento deportivo.',
  };

  return {
    expectedSalary,
    expectedSigningBonus,
    expectedWinBonus,
    preferredMonths,
    preferredPosition,
    preferredDatesPerMonth,
    valuedClauses: Array.from(new Set(valuedClauses)).slice(0, 3),
    dealBreakers,
    motivationPitch: motivationLabels[wrestler.motivation],
    competingPressureSalary,
    topCompetingLeagueName: highestCompeting?.leagueName,
  };
}

export function getTransferDifficultyLabel(
  w: Wrestler,
  sellerLeague: RivalPromotion,
  currentWeek: number
): { label: 'Accesible' | 'Moderada' | 'Alta' | 'Intransferible'; color: string } {
  const hasNTC = w.contract?.clauses.includes('Cláusula No Traspaso');
  const isChamp = Boolean((w.titlesHeld?.length ?? 0) > 0 || w.titleHeld);
  const weeksLeft = Math.max(0, (w.contract?.expiryWeek ?? currentWeek + 12) - currentWeek);
  const unhappy = w.psychology.careerSatisfaction < 48;

  if ((hasNTC && w.psychology.loyalty >= 75) || (isChamp && sellerLeague.prestige >= 82 && weeksLeft > 24)) {
    return { label: 'Intransferible', color: 'text-red-400' };
  }
  if ((isChamp || w.cardPosition === 'Estelar') && !unhappy && weeksLeft > 12) {
    return { label: 'Alta', color: 'text-amber-400' };
  }
  if (unhappy || weeksLeft <= 12 || w.cardPosition === 'Apertura' || w.cardPosition === 'Desarrollo') {
    return { label: 'Accesible', color: 'text-emerald-400' };
  }
  return { label: 'Moderada', color: 'text-sky-400' };
}

/**
 * STAGE 1: Seller Company evaluates Buyer Company's transfer/loan offer.
 */
export function evaluateCompanyTransferOffer(
  target: Wrestler,
  sellerLeague: RivalPromotion,
  terms: TransferOfferTerms,
  playerRoster: Wrestler[],
  playerPrestige: number,
  currentWeek: number,
  gmContext?: {
    gmNegotiationBonus?: number;
    gmLeagueRelationScore?: number;
  }
): CompanyTransferDecision {
  const valuation = calculateMarketValue(target, sellerLeague.prestige, currentWeek);
  const weeksLeft = Math.max(
    0,
    target.contract ? target.contract.expiryWeek - currentWeek : target.contractWeeks
  );
  const sameDivisionCount = sellerLeague.roster.filter(
    (w) => w.division === target.division && !w.retired
  ).length;

  const offeredWrestlers = playerRoster.filter((w) =>
    terms.playerWrestlerIds.includes(w.id)
  );
  const offeredWrestlersValue = offeredWrestlers.reduce(
    (sum, w) => sum + calculateMarketValue(w, playerPrestige, currentWeek),
    0
  );
  const totalOfferValue = terms.cashOffer + offeredWrestlersValue;

  const sellerPrincipalChamp = sellerLeague.championships.some(
    (c) => c.tier === 'principal' && c.holderId === target.id
  );
  const hasChampionProtection =
    target.contract?.clauses.includes('Protección Campeón') &&
    Boolean((target.titlesHeld?.length ?? 0) > 0 || target.titleHeld);

  // Loan Evaluation Branch
  if (terms.preferLoan) {
    if (sellerPrincipalChamp) {
      return {
        status: 'rejected',
        headline: `${sellerLeague.name} rechaza ceder a su campeón`,
        reason: `${target.name} porta un cinturón principal en ${sellerLeague.name} y es pieza clave de sus eventos estelares.`,
      };
    }
    const loanWeeks = terms.loanWeeks ?? 6;
    const minLoanFee = Math.round((valuation * 0.14 * (loanWeeks / 6)) / 500) * 500;
    const minShare = target.cardPosition === 'Estelar' ? 75 : 55;
    const share = terms.loanSalarySharePct ?? 60;

    if (terms.cashOffer >= minLoanFee && share >= minShare) {
      return {
        status: 'loan_only',
        headline: `${sellerLeague.name} aprueba la cesión por ${loanWeeks} semanas`,
        reason: `Acuerdo de préstamo cerrado con cargo de $${terms.cashOffer.toLocaleString('es-ES')} y cobertura del ${share}% salarial.`,
        suggestedLoanWeeks: loanWeeks,
        suggestedLoanFee: terms.cashOffer,
        suggestedSalarySharePct: share,
      };
    }

    return {
      status: 'counter',
      headline: `${sellerLeague.name} pide mejores condiciones de préstamo`,
      reason: `Para liberar temporalmente a ${target.name} exigen al menos $${minLoanFee.toLocaleString('es-ES')} y cubrir el ${minShare}% de su ficha semanal.`,
      demandedCash: minLoanFee,
      suggestedLoanWeeks: loanWeeks,
      suggestedLoanFee: minLoanFee,
      suggestedSalarySharePct: minShare,
    };
  }

  // Hard Rejection: Cornerstone / Principal Champion with long contract & high loyalty
  if (
    sellerPrincipalChamp &&
    sellerLeague.prestige >= 75 &&
    weeksLeft > 20 &&
    target.psychology.careerSatisfaction >= 65
  ) {
    return {
      status: 'rejected',
      headline: `${sellerLeague.name} declara intransferible a ${target.name}`,
      reason: `Es su campeón principal con contrato vigente (${Math.ceil(weeksLeft / WEEKS_PER_MONTH)} meses) y valor comercial estratégico.`,
    };
  }

  // Division thinness guard
  if (sameDivisionCount <= 4 && offeredWrestlers.length === 0) {
    return {
      status: 'counter',
      headline: `${sellerLeague.name} necesita reemplazo en la división ${target.division}`,
      reason: `Su plantilla en la división ${target.division} quedaría corta. Incluya al menos un luchador en la operación o suba la oferta.`,
      demandedCash: Math.round((valuation * 1.25) / 500) * 500,
      demandedExtraWrestler: true,
    };
  }

  // Contract expiring soon -> seller might refuse cheap transfer & gamble on retaining or ask to wait
  if (weeksLeft <= 8 && terms.cashOffer < valuation * 0.7 && offeredWrestlers.length === 0) {
    return {
      status: 'wait_expiry',
      headline: `${sellerLeague.name} prefiere retenerlo hasta fin de contrato`,
      reason: `Restan pocas semanas de contrato (${weeksLeft} sem.). La directiva vendedora solo acepta una oferta superior a $${Math.round(valuation * 0.85).toLocaleString('es-ES')} o esperar a que quede libre.`,
      demandedCash: Math.round((valuation * 0.85) / 500) * 500,
    };
  }

  // Multiplier based on title/role/seller strength + GM negotiation & diplomacy
  let requiredMultiplier = 1.0;
  if (hasChampionProtection) requiredMultiplier += 0.35;
  if (target.cardPosition === 'Estelar') requiredMultiplier += 0.2;
  if (target.psychology.careerSatisfaction < 48) requiredMultiplier -= 0.22; // Wrestler pushing for exit lowers price!
  if (sellerLeague.budget < 250000) requiredMultiplier -= 0.1; // Cash-strapped seller negotiates easier
  const relScore = gmContext?.gmLeagueRelationScore ?? 0;
  const negDiscount = (gmContext?.gmNegotiationBonus ?? 0) * 0.008;
  const relModifier = relScore >= 25 ? -Math.min(0.14, relScore * 0.0018) : relScore <= -25 ? Math.min(0.18, Math.abs(relScore) * 0.0022) : 0;
  requiredMultiplier = Math.max(0.58, requiredMultiplier - negDiscount + relModifier);

  const requiredValue = Math.round((valuation * requiredMultiplier) / 500) * 500;

  if (totalOfferValue >= requiredValue) {
    return {
      status: 'accepted',
      headline: `Acuerdo entre empresas con ${sellerLeague.name}`,
      reason: `${sellerLeague.name} aceptó el paquete por ${target.name}. Ahora debes negociar directamente los términos contractuales con el talento.`,
    };
  }

  if (totalOfferValue >= requiredValue * 0.62) {
    const gapCash = Math.max(5000, Math.round((requiredValue - offeredWrestlersValue) / 500) * 500);
    const needExtraPlayer =
      target.cardPosition === 'Estelar' && offeredWrestlers.length === 0 && terms.cashOffer < requiredValue * 0.85;

    return {
      status: 'counter',
      headline: `Contraoferta de ${sellerLeague.name}`,
      reason: needExtraPlayer
        ? `${sellerLeague.name} valora a ${target.name} como estelar y exige $${gapCash.toLocaleString('es-ES')} o sumar un luchador competitivo al traspaso.`
        : `La oferta se queda corta respecto a la tasación actual. Exigen $${gapCash.toLocaleString('es-ES')} en efectivo junto con los talentos incluidos.`,
      demandedCash: gapCash,
      demandedExtraWrestler: needExtraPlayer,
      suggestedLoanWeeks: 8,
      suggestedLoanFee: Math.round((valuation * 0.2) / 500) * 500,
      suggestedSalarySharePct: 70,
    };
  }

  return {
    status: 'rejected',
    headline: `${sellerLeague.name} rechaza la propuesta por insuficiente`,
    reason: `Tu oferta ($${totalOfferValue.toLocaleString('es-ES')}) está muy por debajo del valor de mercado ($${requiredValue.toLocaleString('es-ES')}).`,
    demandedCash: requiredValue,
  };
}

/**
 * STAGE 2 (and Direct Free Agent / Contract Renewal Negotiation):
 * Wrestler evaluates salary, signing bonus, win bonus, dates/month, duration, card position, title promise, clauses, prestige & loyalty.
 */
export function evaluateWrestlerNegotiation(
  wrestler: Wrestler,
  offer: WrestlerNegotiationOffer,
  context: {
    targetCompanyName: string;
    targetCountry: CountryCode;
    targetPrestige: number;
    targetRosterAvgSkill: number;
    isRenewal: boolean;
    isFreeAgent: boolean;
    currentEmployerPrestige?: number;
    difficulty?: DifficultyMode;
    competingOffers?: { leagueName: string; offerSalary: number }[];
    gmNegotiationBonus?: number;
    gmWrestlerRelationScore?: number;
  }
): WrestlerNegotiationDecision {
  const profile = buildNegotiationProfile(wrestler, {
    targetPrestige: context.targetPrestige,
    targetCountry: context.targetCountry,
    difficulty: context.difficulty ?? 'normal',
    isRenewal: context.isRenewal,
    competingOffers: context.competingOffers,
  });

  const expectedSalary = profile.expectedSalary;
  const anchorSalary = Math.max(
    expectedSalary,
    Math.round(profile.competingPressureSalary * 0.96)
  );
  const salaryRatio = offer.weeklySalary / Math.max(1000, anchorSalary);

  const curPosRank = POSITION_ORDER[wrestler.cardPosition];
  const offPosRank = POSITION_ORDER[offer.promisedPosition];
  const posDiff = offPosRank - curPosRank;

  let score = 48 + Math.round((context.gmNegotiationBonus ?? 0) * 0.85);
  if (typeof context.gmWrestlerRelationScore === 'number' && context.gmWrestlerRelationScore !== 0) {
    score += Math.round(context.gmWrestlerRelationScore * 0.12);
  }

  // 1. Weekly salary weight (strictly monotonic with offered wage, stronger for Dinero/greed)
  const greedScale = wrestler.motivation === 'Dinero' ? 1.24 : 1.0;
  const moneyWeight = (22 + (wrestler.psychology.financialGreed / 100) * 26) * greedScale;
  const salaryDelta = salaryRatio - 1;
  if (salaryDelta >= 0) {
    score += moneyWeight * (0.62 + Math.min(1.15, salaryDelta * 2.4));
  } else {
    score -= moneyWeight * Math.min(1.85, Math.abs(salaryDelta) * 2.85);
  }

  // 2. Signing bonus impact (upfront cash) & competing-bid margin
  const offeredSign = offer.signingBonus ?? 0;
  const signRatio = offeredSign / Math.max(1500, profile.expectedSigningBonus);
  if (signRatio >= 1.2) score += wrestler.motivation === 'Dinero' ? 13 : 9;
  else if (signRatio >= 0.85) score += 5;
  else if (signRatio < 0.25 && !context.isRenewal) {
    score -= wrestler.motivation === 'Dinero' || wrestler.psychology.financialGreed >= 80 ? 18 : 8;
  } else if (signRatio < 0.5 && !context.isRenewal) {
    score -= wrestler.motivation === 'Dinero' ? 10 : 5;
  }

  if ((context.competingOffers?.length ?? 0) > 0 && offer.weeklySalary < profile.competingPressureSalary * 1.1) {
    const compPenalty = context.targetPrestige < 55 ? 16 : 11;
    score -= compPenalty;
  }

  // 3. Win bonus & competitive incentive
  const winRatio = offer.winBonus / Math.max(400, profile.expectedWinBonus);
  if (offer.clauses.includes('Bono por Victoria') || offer.winBonus > 0) {
    if (winRatio >= 1.0) score += wrestler.motivation === 'Competitividad' ? 9 : 6;
    else if (winRatio >= 0.65) score += 3;
  }

  // 4. Dates per month & veteran / family schedule
  const datesPerMonth = offer.datesPerMonth ?? 4;
  if (wrestler.age >= 34 || wrestler.motivation === 'Legado') {
    if (datesPerMonth <= profile.preferredDatesPerMonth || offer.clauses.includes('Calendario Reducido')) {
      score += 9;
    } else if (datesPerMonth >= 4) {
      score -= 6;
    }
  } else if (datesPerMonth <= 2 && (wrestler.psychology.ambition >= 75 || wrestler.motivation === 'Desarrollo')) {
    score -= 4; // Hungry stars/prospects want ring time
  }

  // 5. Card position & ego
  if (posDiff >= 1) score += 11 + (wrestler.psychology.ambition / 100) * 10;
  else if (posDiff === 0) score += 4;
  else score -= (16 + (wrestler.psychology.ego / 100) * 18) * Math.abs(posDiff);

  // 6. Motivation & aspirations alignment
  const wantsTitleByAspiration = (wrestler.aspirations ?? []).some(
    (a) => a.status === 'activa' && (a.type === 'world_title' || a.type === 'secondary_title')
  );
  if (offer.promisedTitleShot || offer.clauses.includes('Oportunidad Titular')) {
    const titleBoost =
      wrestler.motivation === 'Ambición' || wrestler.motivation === 'Competitividad' || wantsTitleByAspiration
        ? 15
        : 10;
    score += titleBoost + (wrestler.psychology.competitiveness / 100) * 8;
  } else if (wrestler.motivation === 'Ambición' && wrestler.tier === 'Estelar') {
    score -= 9;
  }

  if (offer.clauses.includes('Garantía Estelar')) score += wrestler.motivation === 'Popularidad' ? 10 : 7;
  if (offer.clauses.includes('Cláusula No Traspaso')) {
    score += wrestler.motivation === 'Lealtad' || wrestler.motivation === 'Liderazgo' ? 10 : 6;
  }
  if (offer.clauses.includes('Cláusula de Liberación')) {
    score += wrestler.psychology.loyalty >= 65 ? 5 : 2;
  }
  if (offer.clauses.includes('Opción del Club (+1 año)')) {
    score -= wrestler.psychology.ambition >= 75 ? 5 : 2;
  }
  if (offer.clauses.includes('Bono de Merchandising')) {
    score += wrestler.popularity >= 65 || wrestler.motivation === 'Popularidad' ? 9 : 6;
  }

  // 6b. Performance bonus, exclusivity & exit clause trade-offs
  if ((offer.performanceBonus ?? 0) > 0) {
    const perfRatio = (offer.performanceBonus ?? 0) / Math.max(400, expectedSalary * 0.12);
    score += Math.min(10, Math.round(perfRatio * (wrestler.motivation === 'Competitividad' ? 7 : 5)));
  }
  if (offer.exclusivity === 'abierto_indies') {
    score += wrestler.motivation === 'Desarrollo' || wrestler.age <= 27 ? 6 : 3;
  }
  if (offer.exitClause) {
    score += context.targetPrestige < 65 || wrestler.psychology.ambition >= 70 ? 6 : 3;
  }

  // 7. Duration preference (long = security, short = flexibility)
  if (offer.durationMonths >= 24 && wrestler.age <= 26 && wrestler.psychology.ambition >= 75 && context.targetPrestige < 70) {
    score -= offer.exitClause ? 3 : 8;
  } else if (offer.durationMonths >= 18 && (wrestler.age >= 34 || wrestler.motivation === 'Lealtad')) {
    score += 7;
  } else if (offer.durationMonths <= 6 && wrestler.age >= 34) {
    score -= 4;
  }

  const isEarlyRenewal = Boolean(context.isRenewal && wrestler.contractWeeks > 20);
  if (isEarlyRenewal && offer.weeklySalary >= wrestler.salary) {
    score += 4; // Stability appreciation when extending ahead of schedule
  }
  const hasBrokenPromise = (wrestler.satisfactionLog?.unfulfilledPromises ?? 0) > 0;
  if (hasBrokenPromise) {
    score -= 8;
  }

  // 8. Country affinity & roster prestige
  if (wrestler.nationality === context.targetCountry) {
    score += wrestler.motivation === 'Lealtad' ? 12 : 7;
  }
  if (context.targetPrestige >= 72) {
    const presBoost = wrestler.motivation === 'Popularidad' || wrestler.motivation === 'Legado' ? 12 : 8;
    score += presBoost + (wrestler.psychology.fameDrive / 100) * 8;
  } else if (context.targetPrestige < 56) {
    const wOvr = wrestler.ovr ?? 70;
    if (wrestler.tier === 'Estelar' || wOvr >= 75) {
      const gapPenalty = Math.min(26, Math.round((60 - context.targetPrestige) * 0.72));
      score -= (wrestler.motivation === 'Popularidad' ? 12 : 8) + gapPenalty;
    } else if (wOvr >= 72 && context.targetPrestige < 46) {
      score -= 10;
    }
  }
  if (context.targetRosterAvgSkill >= 78) score += 5;

  // 9. Loyalty & transfer friction (even if two companies already agreed!)
  if (!context.isRenewal && !context.isFreeAgent) {
    const employerPres = context.currentEmployerPrestige ?? 60;
    const prestigeDrop = Math.max(0, employerPres - context.targetPrestige);
    score -= (wrestler.psychology.loyalty / 100) * 24;
    if ((wrestler.titlesHeld?.length ?? 0) > 0 || wrestler.titleHeld) score -= 12;
    if (wrestler.psychology.careerSatisfaction >= 78) score -= 10;
    if (prestigeDrop >= 15) score -= Math.round(prestigeDrop * 0.65);
    if (wrestler.contract?.clauses.includes('Cláusula No Traspaso') && score < 70) {
      return {
        status: 'rejected',
        headline: `${wrestler.name} activa su Cláusula No Traspaso`,
        reason: `Aunque su empresa aceptó el traspaso, ${wrestler.name} rechaza mudarse a ${context.targetCompanyName} por lealtad (${wrestler.psychology.loyalty}/100) y estabilidad deportiva.`,
      };
    }
  }

  // 10. Renewal friction if morale/trust collapsed
  if (context.isRenewal && wrestler.satisfactionLog?.refusesRenewal && salaryRatio < 1.32) {
    return {
      status: 'rejected',
      headline: `${wrestler.name} rechaza renovar contrato`,
      reason: `Su confianza en la directiva (${wrestler.psychology.boardTrust}/100) y satisfacción (${wrestler.psychology.careerSatisfaction}/100) están fracturadas. Planea escuchar ofertas en el mercado libre.`,
    };
  }

  const lowballBonusBlock =
    !context.isRenewal &&
    signRatio < 0.35 &&
    (wrestler.motivation === 'Dinero' || wrestler.psychology.financialGreed >= 80) &&
    salaryRatio < 1.12;

  const buildVoices = (
    status: WrestlerNegotiationDecision['status'],
    asksList: string[]
  ): { privateThought: string; spokenQuote: string } => {
    const gmRel = context.gmWrestlerRelationScore ?? 0;
    const compName = profile.topCompetingLeagueName;
    const relTag =
      gmRel >= 25
        ? 'confío en la palabra del GM'
        : gmRel <= -20
        ? 'no me fío todavía de esta directiva'
        : 'la relación con el GM es profesional';
    const moneyDiff = offer.weeklySalary - anchorSalary;

    let privateThought = '';
    if (status === 'accepted') {
      privateThought =
        moneyDiff >= 0
          ? `Me valoraron de verdad ($${offer.weeklySalary.toLocaleString('es-ES')}/sem.) y ${relTag}. Toca responder en el ring.`
          : `El sueldo podría ser mayor, pero el rol de ${offer.promisedPosition}${offer.promisedTitleShot ? ' y la oportunidad titular' : ''} compensan.`;
    } else if (status === 'need_time' || status === 'counter') {
      if (compName) {
        privateThought = `${compName} también pregunta por mí; si mejoran ${asksList[0] ?? 'la oferta'}, firmo sin dudar.`;
      } else if (moneyDiff < -anchorSalary * 0.12) {
        privateThought = `Están ofreciendo por debajo de mi valor real; no voy a regalar mi mejor momento.`;
      } else if (hasBrokenPromise) {
        privateThought = `Aún recuerdo promesas incumplidas. Necesito garantías concretas por escrito.`;
      } else {
        privateThought = `Me interesa escuchar, ${relTag}, pero falta ajustar ${asksList.join(' y ') || 'las cifras'}.`;
      }
    } else {
      privateThought =
        salaryRatio < 0.85
          ? `Con este salario siento que no valoran mi trabajo. Mejor escucho ofertas fuera.`
          : `Este proyecto no encaja con mi motivación de ${wrestler.motivation} ahora mismo.`;
    }

    let spokenQuote = '';
    if (status === 'accepted') {
      spokenQuote = isEarlyRenewal
        ? `Aprecio que me aseguren antes de vencer el contrato. Estoy listo para seguir dando la cara por ${context.targetCompanyName}.`
        : `Me convenciste. El proyecto como ${offer.promisedPosition} y estos términos son justo lo que buscaba.`;
    } else if (status === 'need_time') {
      spokenQuote = `Vamos por buen camino, pero antes de firmar necesito cerrar ${asksList.join(', ') || 'un último ajuste económico'}.`;
    } else if (status === 'counter') {
      spokenQuote =
        wrestler.personality === 'Showman Narcisista' || wrestler.personality === 'Rebelde Imparable'
          ? `Si quieres mi nombre en la marquesina, pon ${asksList.join(', ') || `$${Math.round(anchorSalary * 1.1).toLocaleString('es-ES')}/sem.`} sobre la mesa.`
          : `Me gustaría llegar a un acuerdo, pero siendo directo espero ${asksList.join(', ') || `$${Math.round(anchorSalary * 1.06).toLocaleString('es-ES')}/sem.`}.`;
    } else {
      spokenQuote =
        hasBrokenPromise || gmRel <= -25
          ? `No voy a firmar promesas vacías. Con estas cifras y cómo están las cosas, prefiero esperar.`
          : `Con todo respeto, esta propuesta queda lejos de lo que busco para mi carrera.`;
    }
    return { privateThought, spokenQuote };
  };

  if (score >= 66 && !lowballBonusBlock) {
    const voices = buildVoices('accepted', []);
    return {
      status: 'accepted',
      headline: isEarlyRenewal
        ? `¡${wrestler.name} renueva anticipadamente con ${context.targetCompanyName}!`
        : `¡${wrestler.name} firma con ${context.targetCompanyName}!`,
      reason: `El salario ($${offer.weeklySalary.toLocaleString('es-ES')}/sem.), su bono inicial y el proyecto como ${offer.promisedPosition} encajan con su motivación de ${wrestler.motivation}.`,
      privateThought: voices.privateThought,
      spokenQuote: voices.spokenQuote,
      isEarlyRenewal,
    };
  }

  if (score >= 43) {
    const demandedSalary =
      Math.round((anchorSalary * (wrestler.psychology.ego >= 75 ? 1.14 : 1.06)) / 100) * 100;
    const demandedSigningBonus =
      offeredSign < profile.expectedSigningBonus ? profile.expectedSigningBonus : undefined;
    const demandedWinBonus =
      offer.winBonus < profile.expectedWinBonus ? profile.expectedWinBonus : undefined;
    const demandedDatesPerMonth =
      datesPerMonth > profile.preferredDatesPerMonth ? profile.preferredDatesPerMonth : undefined;
    const wantTitle =
      !offer.promisedTitleShot &&
      (wrestler.motivation === 'Ambición' || wantsTitleByAspiration || wrestler.psychology.ambition >= 68);
    const wantPosition: CardPosition | undefined =
      offPosRank < curPosRank
        ? wrestler.cardPosition
        : wrestler.tier === 'Estelar' && offer.promisedPosition !== 'Estelar'
        ? 'Estelar'
        : undefined;

    const asks: string[] = [];
    if (demandedSalary > offer.weeklySalary) {
      asks.push(`$${demandedSalary.toLocaleString('es-ES')}/sem.`);
    }
    if (demandedSigningBonus && demandedSigningBonus > offeredSign) {
      asks.push(`bono de firma de $${demandedSigningBonus.toLocaleString('es-ES')}`);
    }
    if (wantPosition) asks.push(`estatus ${wantPosition}`);
    if (wantTitle) asks.push('oportunidad titular');
    if (demandedDatesPerMonth) asks.push(`${demandedDatesPerMonth} fechas/mes`);
    const competingNote =
      profile.topCompetingLeagueName && offer.weeklySalary < profile.competingPressureSalary
        ? ` (${profile.topCompetingLeagueName} también presiona por su firma)`
        : '';

    if (score >= 57 && !wantPosition && offer.weeklySalary >= anchorSalary * 0.94) {
      const voices = buildVoices('need_time', asks);
      return {
        status: 'need_time',
        headline: `${wrestler.name} pide ajustar los detalles finales`,
        reason: `Ve con buenos ojos firmar con ${context.targetCompanyName}, pero pide ${asks.length > 0 ? asks.join(', ') : `alcanzar $${demandedSalary.toLocaleString('es-ES')}/sem.`}${competingNote}.`,
        privateThought: voices.privateThought,
        spokenQuote: voices.spokenQuote,
        isEarlyRenewal,
        demandedSalary,
        demandedSigningBonus,
        demandedWinBonus,
        demandedDatesPerMonth,
        demandedPosition: wantPosition,
        demandedTitleShot: wantTitle,
      };
    }

    const voices = buildVoices('counter', asks);
    return {
      status: 'counter',
      headline: `Contraoferta personal de ${wrestler.name}`,
      reason: `Para cerrar el acuerdo solicita ${asks.length > 0 ? asks.join(', ') : `$${demandedSalary.toLocaleString('es-ES')}/sem.`}${competingNote}.`,
      privateThought: voices.privateThought,
      spokenQuote: voices.spokenQuote,
      isEarlyRenewal,
      demandedSalary,
      demandedSigningBonus,
      demandedWinBonus,
      demandedDatesPerMonth,
      demandedPosition: wantPosition,
      demandedTitleShot: wantTitle,
      demandedClause:
        wrestler.tier === 'Estelar' && !offer.clauses.includes('Garantía Estelar')
          ? 'Garantía Estelar'
          : wrestler.age >= 35 && !offer.clauses.includes('Calendario Reducido')
          ? 'Calendario Reducido'
          : undefined,
    };
  }

  const rejVoices = buildVoices('rejected', []);
  return {
    status: 'rejected',
    headline: `${wrestler.name} rechaza la oferta contractual`,
    reason: context.isRenewal
      ? `Considera que el paquete ($${offer.weeklySalary.toLocaleString('es-ES')}/sem.) y rol actual no cumplen con su meta de ${wrestler.motivation.toLowerCase()}.`
      : `Prefiere esperar otras propuestas: tu oferta quedó lejos de su valor esperado ($${anchorSalary.toLocaleString('es-ES')}/sem.) o de su motivación (${wrestler.motivation}).`,
    privateThought: rejVoices.privateThought,
    spokenQuote: rejVoices.spokenQuote,
    isEarlyRenewal,
    demandedSalary: Math.round((anchorSalary * 1.12) / 100) * 100,
    demandedSigningBonus: profile.expectedSigningBonus,
  };
}

/**
 * Weekly update for contracts, alert milestones (12m, 6m, 3m, 1m, expired),
 * professional satisfaction, unfulfilled promises, and aspiration progress.
 */
export function processWeeklyContractsAndSatisfaction(
  roster: Wrestler[],
  championships: Championship[],
  rivalries: Rivalry[],
  week: number,
  difficulty: DifficultyMode
): {
  activeRoster: Wrestler[];
  expiredWrestlers: Wrestler[];
  walkoutWrestlers: Wrestler[];
  newAlerts: WrestlerEventAlert[];
} {
  const activeRoster: Wrestler[] = [];
  const expiredWrestlers: Wrestler[] = [];
  const walkoutWrestlers: Wrestler[] = [];
  const newAlerts: WrestlerEventAlert[] = [];

  for (const w of roster) {
    // Sync contract expiry countdown
    const weeksLeft = Math.max(0, (w.contract?.expiryWeek ?? week + w.contractWeeks) - week);
    w.contractWeeks = weeksLeft;
    if (w.contract) {
      w.salary = w.contract.salary;
    }

    // Track booking & satisfaction log
    const bookedThisWeek = w.lastBookedWeek === week;
    if (!w.satisfactionLog) {
      w.satisfactionLog = { weeksWithoutBooking: 0, consecutiveLosses: 0, unfulfilledPromises: 0 };
    }

    if (bookedThisWeek) {
      w.satisfactionLog.weeksWithoutBooking = 0;
    } else if (w.injuredWeeks === 0) {
      w.satisfactionLog.weeksWithoutBooking += 1;
    }

    let satDelta = 0;

    // 1. Unbooked frustration
    const patienceTol = w.psychology.patience >= 75 ? 4 : w.psychology.patience >= 50 ? 3 : 2;
    if (w.satisfactionLog.weeksWithoutBooking >= patienceTol) {
      satDelta -= w.cardPosition === 'Estelar' ? 6 : 4;
    } else if (bookedThisWeek) {
      satDelta += 2;
    }

    // 2. Losing streak impact
    if (w.satisfactionLog.consecutiveLosses >= 3) {
      satDelta -= 4 + Math.round(w.psychology.ego * 0.04);
    }

    // 3. Underpaid relative to current popularity/skill
    const marketSal = getExpectedSalary(w, 60, false);
    if (w.salary < marketSal * 0.72) {
      satDelta -= 2;
    }

    // 4. Promise fulfillment check (promised title shot)
    if (w.contract?.promisedTitleShot && ((w.titlesHeld?.length ?? 0) > 0 || w.titleHeld)) {
      w.contract.promisedTitleShot = false;
      w.psychology.boardTrust = clamp(w.psychology.boardTrust + 10, 10, 100);
      satDelta += 8;
    } else if (
      w.contract?.promisedTitleShot &&
      w.contract.promiseDeadlineWeek &&
      week > w.contract.promiseDeadlineWeek
    ) {
      w.contract.promisedTitleShot = false;
      w.satisfactionLog.unfulfilledPromises += 1;
      w.psychology.boardTrust = clamp(w.psychology.boardTrust - 15, 5, 100);
      satDelta -= 14;
    }

    const diffPenalty = difficulty === 'dificil' ? -1 : 0;
    // Single source of truth: morale carries all event/segment/talk/match changes into weekly processing
    const baseMorale = clamp(w.morale ?? w.psychology?.careerSatisfaction ?? 75, 8, 100);
    const nextMorale = clamp(baseMorale + satDelta + diffPenalty, 8, 100);
    w.morale = nextMorale;
    w.psychology.careerSatisfaction = nextMorale;
    if (w.contract) {
      w.contract.contractSatisfaction = clamp(
        Math.round((nextMorale + w.psychology.boardTrust) / 2),
        10,
        100
      );
    }

    // 5. Update Aspirations dynamically
    for (const asp of w.aspirations ?? []) {
      if (asp.status !== 'activa') continue;
      if (asp.type === 'world_title') {
        const holdsPrincipal = championships.some(
          (c) => c.tier === 'principal' && (c.holderId === w.id || c.holderPartnerId === w.id)
        );
        if (holdsPrincipal) {
          asp.status = 'cumplida';
          asp.progress = 100;
          asp.resolvedWeek = week;
          w.psychology.careerSatisfaction = clamp(w.psychology.careerSatisfaction + 12, 10, 100);
          w.morale = w.psychology.careerSatisfaction;
        } else {
          asp.progress = clamp(Math.round(w.momentum * 0.8), 10, 90);
        }
      } else if (asp.type === 'secondary_title') {
        if ((w.titlesHeld?.length ?? 0) > 0 || w.titleHeld) {
          asp.status = 'cumplida';
          asp.progress = 100;
          asp.resolvedWeek = week;
        } else {
          asp.progress = clamp(Math.round(w.momentum * 0.7), 10, 85);
        }
      } else if (asp.type === 'tag_title') {
        const holdsTag = championships.some(
          (c) => c.division === 'Parejas' && (c.holderId === w.id || c.holderPartnerId === w.id)
        );
        if (holdsTag) {
          asp.status = 'cumplida';
          asp.progress = 100;
          asp.resolvedWeek = week;
        }
      } else if (asp.type === 'face_of_company') {
        if (w.popularity >= 86) {
          asp.status = 'cumplida';
          asp.progress = 100;
          asp.resolvedWeek = week;
        } else {
          asp.progress = clamp(Math.round((w.popularity / 86) * 100), 15, 95);
        }
      } else if (asp.type === 'win_rivalry') {
        const resolvedWin = rivalries.some(
          (r) => r.resolved && (r.wrestlerAId === w.id || r.wrestlerBId === w.id)
        );
        if (resolvedWin) {
          asp.status = 'cumplida';
          asp.progress = 100;
          asp.resolvedWeek = week;
        }
      }
    }

    // 6. Contract Expiration & Milestone Alerts (12m, 6m, 3m, 1m, expired)
    if (!w.originLeagueName && w.specialReturnWeeks === undefined && w.loanWeeksRemaining === undefined) {
      if (weeksLeft <= 0) {
        // Free agent walkout if not renewed!
        w.titleHeld = null;
        w.titlesHeld = [];
        w.tagTeamId = null;
        w.currentPromotionId = undefined;
        w.contract.renewalStatus = 'rechazada';
        expiredWrestlers.push(w);
        newAlerts.push({
          id: `al_exp_${w.id}_${week}`,
          week,
          wrestlerId: w.id,
          wrestlerName: w.name,
          kind: 'contract_expired',
          title: `Contrato vencido: ${w.name}`,
          detail: `${w.name} finalizó su vínculo sin acuerdo de renovación y pasó a la agencia libre.`,
          urgent: true,
        });
        continue;
      }

      // Rare unilateral walkout when chronically dissatisfied (careerSatisfaction <= 20 & wantsToLeave)
      if (
        walkoutWrestlers.length === 0 &&
        roster.length >= 10 &&
        w.psychology.careerSatisfaction <= 20 &&
        w.satisfactionLog.wantsToLeave &&
        (w.psychology.loyalty < 65 || w.psychology.careerSatisfaction <= 14) &&
        engineRandom() < 0.1
      ) {
        w.titleHeld = null;
        w.titlesHeld = [];
        w.tagTeamId = null;
        w.currentPromotionId = undefined;
        w.contract.renewalStatus = 'rechazada';
        w.morale = Math.max(42, w.morale + 18);
        w.psychology.careerSatisfaction = w.morale;
        walkoutWrestlers.push(w);
        newAlerts.push({
          id: `al_walkout_${w.id}_${week}`,
          week,
          wrestlerId: w.id,
          wrestlerName: w.name,
          kind: 'release_request',
          title: `¡Ruptura contractual!: ${w.name}`,
          detail: `Tras semanas de malestar crónico, ${w.name} rompió su contrato unilateralmente y se declaró agente libre.`,
          urgent: true,
        });
        continue;
      }

      const alertLvl: ContractAlertLevel = getContractAlertLevel(weeksLeft);
      const prevLvl = w.contract.lastAlertLevel;
      if (alertLvl !== prevLvl && alertLvl !== 'estable' && alertLvl !== 'vencido') {
        w.contract.lastAlertLevel = alertLvl;
        if (alertLvl === '6m') w.contract.renewalStatus = 'abierta';
        const labelMap: Record<Exclude<ContractAlertLevel, 'estable' | 'vencido'>, { kind: WrestlerEventAlert['kind']; txt: string; urgent: boolean }> = {
          '12m': { kind: 'contract_12m', txt: 'Entra en su último año de contrato (12 meses).', urgent: false },
          '6m': { kind: 'contract_6m', txt: 'Ventana de renovación abierta: restan 6 meses de contrato.', urgent: false },
          '3m': { kind: 'contract_3m', txt: 'Riesgo alto de fuga: restan menos de 3 meses de contrato.', urgent: true },
          '1m': { kind: 'contract_1m', txt: '¡Prioridad máxima! Queda 1 mes antes de perder al talento.', urgent: true },
        };
        const info = labelMap[alertLvl];
        if (info) {
          newAlerts.push({
            id: `al_${alertLvl}_${w.id}_${week}`,
            week,
            wrestlerId: w.id,
            wrestlerName: w.name,
            kind: info.kind,
            title: `Seguimiento Contractual (${alertLvl.toUpperCase()}) · ${w.name}`,
            detail: info.txt,
            urgent: info.urgent,
          });
        }
      }
    }

    // 7. Contextual Dissatisfaction Alerts (rate-limited: max 1 every 4 weeks per wrestler)
    const canFireContextAlert =
      !w.satisfactionLog.lastContextualEventWeek ||
      week - w.satisfactionLog.lastContextualEventWeek >= 4;

    if (canFireContextAlert && w.psychology.careerSatisfaction < 46) {
      w.satisfactionLog.lastContextualEventWeek = week;
      if (w.satisfactionLog.weeksWithoutBooking >= 3) {
        w.satisfactionLog.wantsToLeave = true;
        newAlerts.push({
          id: `al_unbook_${w.id}_${week}`,
          week,
          wrestlerId: w.id,
          wrestlerName: w.name,
          kind: 'release_request',
          title: `Solicitud de minutos o salida · ${w.name}`,
          detail: `${w.name} lleva ${w.satisfactionLog.weeksWithoutBooking} semanas sin luchar y evalúa pedir su liberación si no recibe protagonismo.`,
          urgent: true,
        });
      } else if (w.salary < marketSal * 0.78) {
        newAlerts.push({
          id: `al_raise_${w.id}_${week}`,
          week,
          wrestlerId: w.id,
          wrestlerName: w.name,
          kind: 'raise_demand',
          title: `Exigencia de mejora salarial · ${w.name}`,
          detail: `Su rendimiento supera su sueldo actual ($${w.salary.toLocaleString('es-ES')}/sem.). Pide una renegociación acorde a su estatus.`,
          urgent: false,
        });
      } else if (w.psychology.boardTrust < 40) {
        w.satisfactionLog.refusesRenewal = true;
        newAlerts.push({
          id: `al_refuse_${w.id}_${week}`,
          week,
          wrestlerId: w.id,
          wrestlerName: w.name,
          kind: 'refuse_renewal',
          title: `Tensión con la directiva · ${w.name}`,
          detail: `Las promesas incumplidas redujeron su confianza (${w.psychology.boardTrust}/100); podría negarse a renovar sin un giro urgente.`,
          urgent: true,
        });
      }
    }

    activeRoster.push(w);
  }

  return { activeRoster, expiredWrestlers, walkoutWrestlers, newAlerts };
}

/**
 * Calculates visa & relocation cost for signing a foreign wrestler outside the company's home country.
 */
export function calculateVisaCost(wrestler: Wrestler, companyCountry: CountryCode): number {
  if (wrestler.nationality === companyCountry) return 0;
  const ovrFactor = wrestler.ovr ?? Math.round((wrestler.skill + wrestler.popularity) / 2);
  const tierExtra =
    wrestler.tier === 'Estelar' ? 3500 : wrestler.tier === 'Media Cartelera' ? 1500 : 0;
  return Math.round((4500 + ovrFactor * 95 + tierExtra) / 500) * 500;
}

/**
 * Gates commercial negotiations (transfers, loans, collabs) with stronger rival promotions
 * based on player prestige, fan base, and budget.
 */
export function evaluateCompanyCommercialAccess(
  league: RivalPromotion,
  playerPrestige: number,
  playerBudget: number,
  playerFans: number
): {
  allowed: boolean;
  tierLabel: 'Par / Accesible' | 'Media Alta' | 'Élite Mundial';
  missingReasons: string[];
  summary: string;
} {
  const isElite = league.prestige >= 80 || league.globalRank <= 2;
  const isUpper = !isElite && league.prestige >= 64;

  if (isElite) {
    const reqPrestige = Math.max(60, league.prestige - 22);
    const reqFans = 85000;
    const reqBudget = 260000;
    const missing: string[] = [];
    if (playerPrestige < reqPrestige) missing.push(`Prestigio ${reqPrestige}+ (tienes ${playerPrestige})`);
    if (playerFans < reqFans) {
      missing.push(`${(reqFans / 1000).toFixed(0)}k fans (tienes ${(playerFans / 1000).toFixed(1)}k)`);
    }
    if (playerBudget < reqBudget && playerPrestige < reqPrestige + 8) {
      missing.push(`Caja $${(reqBudget / 1000).toFixed(0)}k+`);
    }
    return {
      allowed: missing.length === 0,
      tierLabel: 'Élite Mundial',
      missingReasons: missing,
      summary:
        missing.length === 0
          ? `${league.name} reconoce tu estatus internacional y acepta negociar.`
          : `Empresa élite bloqueada. Requiere: ${missing.join(' · ')}.`,
    };
  }

  if (isUpper) {
    const reqPrestige = Math.max(42, league.prestige - 22);
    const reqFans = 42000;
    const missing: string[] = [];
    if (playerPrestige < reqPrestige) missing.push(`Prestigio ${reqPrestige}+ (tienes ${playerPrestige})`);
    if (playerFans < reqFans) {
      missing.push(`${(reqFans / 1000).toFixed(0)}k fans (tienes ${(playerFans / 1000).toFixed(1)}k)`);
    }
    return {
      allowed: missing.length === 0,
      tierLabel: 'Media Alta',
      missingReasons: missing,
      summary:
        missing.length === 0
          ? `Relación comercial abierta con ${league.name}.`
          : `Requiere mayor reconocimiento: ${missing.join(' · ')}.`,
    };
  }

  return {
    allowed: true,
    tierLabel: 'Par / Accesible',
    missingReasons: [],
    summary: `Negociación directa disponible con ${league.name}.`,
  };
}

/**
 * Flags rival wrestlers who are realistically transfer-listed (unhappy, surplus, or expiring non-champions).
 */
export function isWrestlerTransferListed(
  w: Wrestler,
  league: RivalPromotion,
  currentWeek: number
): { listed: boolean; reason?: string } {
  if (w.retired) return { listed: false };
  const weeksLeft = Math.max(0, w.contract ? w.contract.expiryWeek - currentWeek : w.contractWeeks);
  if (w.psychology.careerSatisfaction < 55) {
    return { listed: true, reason: 'Descontento en vestidores' };
  }
  const holdsAnyBelt = Boolean((w.titlesHeld?.length ?? 0) > 0 || w.titleHeld);
  if (!holdsAnyBelt && weeksLeft <= 12) {
    return { listed: true, reason: 'Últimos meses de contrato' };
  }
  if (!holdsAnyBelt && league.roster.length >= 21 && w.cardPosition === 'Desarrollo') {
    return { listed: true, reason: 'Excedente de rotación' };
  }
  return { listed: false };
}

/**
 * Evaluates a free Pre-Contract agreement for a rival wrestler entering their final 12 weeks.
 */
export function evaluatePreContractOffer(
  wrestler: Wrestler,
  sellerLeague: RivalPromotion,
  offer: WrestlerNegotiationOffer,
  context: {
    targetCompanyName: string;
    targetCountry: CountryCode;
    targetPrestige: number;
    targetRosterAvgSkill: number;
    currentWeek: number;
    difficulty?: DifficultyMode;
  }
): WrestlerNegotiationDecision {
  const weeksLeft = Math.max(
    0,
    wrestler.contract ? wrestler.contract.expiryWeek - context.currentWeek : wrestler.contractWeeks
  );
  if (weeksLeft > 12) {
    return {
      status: 'rejected',
      headline: 'Ventana de precontrato aún cerrada',
      reason: `${wrestler.name} tiene ${weeksLeft} semanas de contrato con ${sellerLeague.name}. Solo puedes negociar un precontrato gratuito cuando resten 12 semanas o menos.`,
    };
  }

  return evaluateWrestlerNegotiation(wrestler, offer, {
    targetCompanyName: context.targetCompanyName,
    targetCountry: context.targetCountry,
    targetPrestige: context.targetPrestige + 4,
    targetRosterAvgSkill: context.targetRosterAvgSkill,
    isRenewal: false,
    isFreeAgent: true,
    currentEmployerPrestige: sellerLeague.prestige,
    difficulty: context.difficulty,
  });
}

/**
 * Evaluates whether the player's promotion has the prestige and budget to lure a Retired Legend,
 * applying realistic small-company premiums and competing rival league pressure.
 */
export function evaluateLegendInvitation(
  legend: Wrestler,
  companyPrestige: number,
  companyBudget: number,
  leagues: RivalPromotion[]
): {
  allowed: boolean;
  fee: number;
  minPrestige: number;
  competingLeagueName?: string;
  reason: string;
} {
  const ovr = legend.ovr ?? 82;
  const minPrestige = ovr >= 86 || legend.popularity >= 90 ? 48 : 34;
  const baseFee = Math.round(legend.signingBonus * 0.65);
  const competingLeague = leagues.find(
    (l) =>
      l.prestige >= Math.max(60, companyPrestige + 8) &&
      l.budget >= baseFee + 120000 &&
      (l.country === legend.nationality || l.philosophy === 'Hegemonía Global')
  );
  const smallCompanySurcharge = companyPrestige < 55 ? 1.28 : companyPrestige < 72 ? 1.08 : 1.0;
  const rivalCompetitionMult = competingLeague ? 1.12 : 1.0;
  const fee = Math.round((baseFee * smallCompanySurcharge * rivalCompetitionMult) / 500) * 500;

  if (companyPrestige < minPrestige) {
    return {
      allowed: false,
      fee,
      minPrestige,
      competingLeagueName: competingLeague?.name,
      reason: `${legend.name} exige Prestigio ${minPrestige}+ para aceptar un regreso especial (tienes ${companyPrestige}).`,
    };
  }
  if (companyBudget < fee) {
    return {
      allowed: false,
      fee,
      minPrestige,
      competingLeagueName: competingLeague?.name,
      reason: `Requiere $${fee.toLocaleString('es-ES')} para cubrir su caché de regreso${competingLeague ? ` ante el interés de ${competingLeague.name}` : ''}.`,
    };
  }
  return {
    allowed: true,
    fee,
    minPrestige,
    competingLeagueName: competingLeague?.name,
    reason: competingLeague
      ? `Disponible con prima competitiva frente al sondeo de ${competingLeague.name}.`
      : 'Disponible para aparición especial de 2 semanas.',
  };
}
