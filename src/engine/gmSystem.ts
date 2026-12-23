import { ARENA_TIERS, SPONSOR_BRANDS, TV_DEALS } from '../data/brands';
import {
  buildCompanyCodeFromBrand,
  createPresetPlayerGm,
  generateInterimGmForCompany,
  GM_ATTRIBUTE_MAX,
  GM_ATTRIBUTE_MIN,
  GM_ATTRIBUTE_POINTS_BUDGET,
  inferBrandFocusFromPromotion,
  OFFICIAL_RIVAL_GMS,
  resolveRivalGm,
} from '../data/gms';
import { clamp } from '../data/wrestlerFactory';
import { seedInitialFactionsForPromotion, syncRosterFactions } from './factionsSystem';
import { seedInitialAcademyProspects } from './scoutingSystem';
import {
  BookingSlot,
  CareerState,
  GmAttributes,
  GmCareerTenure,
  GmLeagueRelation,
  GmLeagueRelationStatus,
  GmProfile,
  GmWrestlerRelation,
  GmWrestlerRelationStatus,
  PromoType,
  RivalGmProfile,
  RivalPromotion,
  Wrestler,
  WorldNewsItem,
} from '../types/game';

export type GmDiplomaticAction = 'cumbre' | 'elogio' | 'pacto' | 'declaraciones';
export type GmWrestlerTalkAction =
  | 'motivacion'
  | 'promesa_empuje'
  | 'elogio_publico'
  | 'consejo_tactico'
  | 'disciplina'
  | 'sondeo_externo';

export interface GmGameplayBonuses {
  matchRatingBonus: number;
  promoRatingBonus: number;
  negotiationScoreBonus: number;
  transferCashDiscountPct: number;
  merchMultBonus: number;
  sponsorMultBonus: number;
  weeklyMoraleRecoveryBonus: number;
  talkEffectMult: number;
  collabDiscountPct: number;
  switchReputationBonus: number;
}

export function buildGmBookingSlots(isPPV: boolean): BookingSlot[] {
  const layout: { label: string; category: 'combate' | 'segmento'; promoType?: PromoType }[] = isPPV
    ? [
        { label: 'Combate Inaugural (PPV)', category: 'combate' },
        { label: 'Segmento de Apertura', category: 'segmento', promoType: 'Promocionar Luchador' },
        { label: 'Duelo Especial', category: 'combate' },
        { label: 'Activación / Segmento VIP', category: 'segmento', promoType: 'Activación de Marca' },
        { label: 'Combate Co-Estelar', category: 'combate' },
        { label: 'Semifinal Titular', category: 'combate' },
        { label: 'Cara a Cara Pre-Estelar', category: 'segmento', promoType: 'Cara a Cara (Rivalidad)' },
        { label: 'Evento Estelar del PPV', category: 'combate' },
      ]
    : [
        { label: 'Combate Inicial', category: 'combate' },
        { label: 'Segmento Especial', category: 'segmento', promoType: 'Promocionar Luchador' },
        { label: 'Segundo Combate', category: 'combate' },
        { label: 'Segmento de Vestidores', category: 'segmento', promoType: 'Segmento Cómico' },
        { label: 'Combate Co-Estelar', category: 'combate' },
        { label: 'Evento Estelar', category: 'combate' },
      ];

  return layout.map((item, idx) => ({
    slotIndex: idx,
    slotLabel: item.label,
    category: item.category,
    matchType: 'Normal 1v1',
    promoType: item.promoType ?? 'Cara a Cara (Rivalidad)',
    sponsorId: SPONSOR_BRANDS[0].id,
    storyline: 'auto',
    wrestlerAId: null,
    wrestlerBId: null,
    wrestlerCId: null,
    wrestlerDId: null,
    championshipId: null,
    isContenderMatch: false,
    contenderTitleId: null,
    finishPreference: 'auto',
  }));
}

export function sumGmAttributes(attributes: GmAttributes): number {
  return (
    attributes.booking +
    attributes.negotiation +
    attributes.finance +
    attributes.lockerRoom +
    attributes.diplomacy
  );
}

export function sanitizeGmAttributes(attributes: GmAttributes): GmAttributes {
  return {
    booking: clamp(Math.round(attributes.booking), GM_ATTRIBUTE_MIN, GM_ATTRIBUTE_MAX),
    negotiation: clamp(Math.round(attributes.negotiation), GM_ATTRIBUTE_MIN, GM_ATTRIBUTE_MAX),
    finance: clamp(Math.round(attributes.finance), GM_ATTRIBUTE_MIN, GM_ATTRIBUTE_MAX),
    lockerRoom: clamp(Math.round(attributes.lockerRoom), GM_ATTRIBUTE_MIN, GM_ATTRIBUTE_MAX),
    diplomacy: clamp(Math.round(attributes.diplomacy), GM_ATTRIBUTE_MIN, GM_ATTRIBUTE_MAX),
  };
}

export function getGmAttributesRemainingPoints(attributes: GmAttributes): number {
  return GM_ATTRIBUTE_POINTS_BUDGET - sumGmAttributes(attributes);
}

export function getGmLeagueRelationStatus(score: number): GmLeagueRelationStatus {
  if (score >= 55) return 'Aliado Estratégico';
  if (score >= 20) return 'Socio Cordial';
  if (score > -20) return 'Neutral';
  if (score > -55) return 'Competidor Tenso';
  return 'Rival Declarado';
}

export function getGmWrestlerRelationStatus(score: number): GmWrestlerRelationStatus {
  if (score >= 60) return 'Protegido';
  if (score >= 28) return 'Confianza Total';
  if (score >= -10) return 'Respeto Profesional';
  if (score >= -45) return 'Distante';
  return 'Conflicto Abierto';
}

export function getGmGameplayBonuses(gm?: GmProfile | null): GmGameplayBonuses {
  if (!gm) {
    return {
      matchRatingBonus: 0,
      promoRatingBonus: 0,
      negotiationScoreBonus: 0,
      transferCashDiscountPct: 0,
      merchMultBonus: 0,
      sponsorMultBonus: 0,
      weeklyMoraleRecoveryBonus: 0,
      talkEffectMult: 1,
      collabDiscountPct: 0,
      switchReputationBonus: 0,
    };
  }
  const a = gm.attributes;
  const bookingExcess = Math.max(0, a.booking - 3);
  const negExcess = Math.max(0, a.negotiation - 3);
  const finExcess = Math.max(0, a.finance - 3);
  const lockExcess = Math.max(0, a.lockerRoom - 3);
  const dipExcess = Math.max(0, a.diplomacy - 3);

  const styleBookingBonus = gm.managementStyle === 'visionario' ? 0.04 : 0;
  const stylePromoBonus = gm.managementStyle === 'espectaculo' ? 0.05 : 0;
  const styleNegBonus = gm.managementStyle === 'negociador' ? 3 : 0;
  const styleLockBonus = gm.managementStyle === 'disciplinado' ? 1 : 0;
  const styleDipBonus = gm.managementStyle === 'diplomatico' ? 4 : 0;

  return {
    matchRatingBonus: Number((bookingExcess * 0.03 + styleBookingBonus).toFixed(2)),
    promoRatingBonus: Number((bookingExcess * 0.025 + dipExcess * 0.01 + stylePromoBonus).toFixed(2)),
    negotiationScoreBonus: Math.round(negExcess * 1.8 + styleNegBonus),
    transferCashDiscountPct: Number((negExcess * 0.02 + (gm.managementStyle === 'negociador' ? 0.03 : 0)).toFixed(3)),
    merchMultBonus: Number((finExcess * 0.025 + (gm.managementStyle === 'espectaculo' ? 0.03 : 0)).toFixed(3)),
    sponsorMultBonus: Number((finExcess * 0.022).toFixed(3)),
    weeklyMoraleRecoveryBonus: Math.round(lockExcess * 0.45 + styleLockBonus),
    talkEffectMult: Number((1 + lockExcess * 0.08).toFixed(2)),
    collabDiscountPct: Number((dipExcess * 0.035 + (gm.managementStyle === 'diplomatico' ? 0.05 : 0)).toFixed(3)),
    switchReputationBonus: Math.round(dipExcess * 1.6 + styleDipBonus),
  };
}

function computeInitialAffinity(gm: GmProfile, league: RivalPromotion, rivalGm: RivalGmProfile): number {
  let score = 0;
  if (league.country === gm.nationality) score += 12;
  if (gm.managementStyle === 'diplomatico') score += 14;
  if (gm.managementStyle === 'provocador') score -= 12;
  if (gm.origin === 'estratega_dojo' && league.country === 'JP') score += 14;
  if (gm.origin === 'ejecutivo_tv' && (league.country === 'US' || league.prestige >= 75)) score += 8;
  if (gm.origin === 'promotor_indie' && league.prestige < 72) score += 10;

  if (rivalGm.managementStyle === 'diplomatico') score += 10;
  if (rivalGm.managementStyle === 'provocador') score -= 10;
  if (rivalGm.managementStyle === gm.managementStyle) score += 6;

  score += Math.round((gm.attributes.diplomacy - 5) * 2.5);
  return clamp(score, -35, 40);
}

export function buildInitialGmLeagueRelations(
  gm: GmProfile,
  leagues: RivalPromotion[],
  week: number,
  existing: Record<string, GmLeagueRelation> = {}
): Record<string, GmLeagueRelation> {
  const next: Record<string, GmLeagueRelation> = {};
  for (const league of leagues) {
    const rivalGm = resolveRivalGm(league);
    const rawExisting = existing[league.id] as
      | (Partial<GmLeagueRelation> & { lastInteractionWeek?: number; note?: string })
      | undefined;
    if (rawExisting) {
      const score = clamp(Math.round(rawExisting.score ?? 0), -100, 100);
      next[league.id] = {
        leagueId: league.id,
        gmId: rawExisting.gmId ?? rivalGm.id,
        gmName: rawExisting.gmName ?? rivalGm.name,
        score,
        status: rawExisting.status ?? getGmLeagueRelationStatus(score),
        lastActionWeek: rawExisting.lastActionWeek ?? rawExisting.lastInteractionWeek,
        notes:
          rawExisting.notes ??
          rawExisting.note ??
          `Relación profesional cordial con la oficina de ${league.shortCode}.`,
      };
      continue;
    }
    const score = computeInitialAffinity(gm, league, rivalGm);
    next[league.id] = {
      leagueId: league.id,
      gmId: rivalGm.id,
      gmName: rivalGm.name,
      score,
      status: getGmLeagueRelationStatus(score),
      notes:
        score >= 20
          ? `Buena sintonía inicial con ${rivalGm.name} al arrancar la temporada.`
          : score <= -15
          ? `Tensión competitiva inicial frente al estilo de ${rivalGm.name}.`
          : `Relación profesional cordial con la oficina de ${league.shortCode}.`,
    };
  }
  for (const [k, rel] of Object.entries(existing)) {
    if (!next[k] && rel) {
      const legacy = rel as Partial<GmLeagueRelation> & {
        lastInteractionWeek?: number;
        note?: string;
      };
      const score = clamp(Math.round(legacy.score ?? 0), -100, 100);
      next[k] = {
        leagueId: legacy.leagueId ?? k,
        gmId: legacy.gmId ?? `gm_${k}`,
        gmName: legacy.gmName ?? 'GM Rival',
        score,
        status: legacy.status ?? getGmLeagueRelationStatus(score),
        lastActionWeek: legacy.lastActionWeek ?? legacy.lastInteractionWeek,
        notes: legacy.notes ?? legacy.note ?? '',
      };
    }
  }
  void week;
  return next;
}

export function buildInitialGmWrestlerRelations(
  gm: GmProfile,
  roster: Wrestler[],
  week: number,
  existing: Record<string, GmWrestlerRelation> = {}
): Record<string, GmWrestlerRelation> {
  const next: Record<string, GmWrestlerRelation> = { ...existing };
  const lockBonus = (gm.attributes.lockerRoom - 5) * 4;
  for (const w of roster) {
    if (next[w.id]) continue;
    const natBonus = w.nationality === gm.nationality ? 8 : 0;
    const base = Math.round(
      (w.morale - 68) * 0.65 + ((w.psychology?.boardTrust ?? 65) - 65) * 0.45 + lockBonus + natBonus + 12
    );
    const score = clamp(base, -40, 68);
    next[w.id] = {
      wrestlerId: w.id,
      score,
      status: getGmWrestlerRelationStatus(score),
      lastTalkWeek: 0,
      note:
        score >= 30
          ? `Confía plenamente en tu dirección creativa desde el primer día.`
          : `Vínculo profesional estable en vestidores.`,
    };
  }
  return next;
}

export function adjustGmLeagueRelation(
  relations: Record<string, GmLeagueRelation> | undefined,
  league: RivalPromotion,
  delta: number,
  week: number,
  note: string,
  extraFields?: Partial<GmLeagueRelation>
): Record<string, GmLeagueRelation> {
  const currentMap = { ...(relations ?? {}) };
  const rivalGm = resolveRivalGm(league);
  const prev = currentMap[league.id] ?? {
    leagueId: league.id,
    gmId: rivalGm.id,
    gmName: rivalGm.name,
    score: 0,
    status: 'Neutral' as GmLeagueRelationStatus,
    notes: '',
  };
  const nextScore = clamp(Math.round(prev.score + delta), -100, 100);
  currentMap[league.id] = {
    ...prev,
    ...extraFields,
    gmId: rivalGm.id,
    gmName: rivalGm.name,
    score: nextScore,
    status: getGmLeagueRelationStatus(nextScore),
    notes: note,
  };
  void week;
  return currentMap;
}

export function adjustGmWrestlerRelation(
  relations: Record<string, GmWrestlerRelation> | undefined,
  wrestlerId: string,
  delta: number,
  note: string,
  extraFields?: Partial<GmWrestlerRelation>
): Record<string, GmWrestlerRelation> {
  const currentMap = { ...(relations ?? {}) };
  const prev = currentMap[wrestlerId] ?? {
    wrestlerId,
    score: 10,
    status: 'Respeto Profesional' as GmWrestlerRelationStatus,
    lastTalkWeek: 0,
    note: '',
  };
  const nextScore = clamp(Math.round(prev.score + delta), -100, 100);
  currentMap[wrestlerId] = {
    ...prev,
    ...extraFields,
    score: nextScore,
    status: getGmWrestlerRelationStatus(nextScore),
    note,
  };
  return currentMap;
}

export function executeGmDiplomaticAction(
  state: CareerState,
  leagueId: string,
  action: GmDiplomaticAction
): { ok: boolean; nextState: CareerState; message: string } {
  const league = state.leagues.find((l) => l.id === leagueId);
  if (!league) {
    return { ok: false, nextState: state, message: 'No se encontró la empresa seleccionada.' };
  }
  const gm = state.gm ?? createPresetPlayerGm({ nationality: state.brand.country });
  const rivalGm = resolveRivalGm(league);
  const currentRel = (state.gmLeagueRelations ?? {})[league.id];

  if (currentRel?.lastActionWeek === state.week) {
    return {
      ok: false,
      nextState: state,
      message: `Ya realizaste una gestión diplomática directa con ${rivalGm.name} esta semana.`,
    };
  }

  const bonuses = getGmGameplayBonuses(gm);
  const dipFactor = Math.round((gm.attributes.diplomacy - 5) * 1.5);
  let budgetDelta = 0;
  let scoreDelta = 0;
  let prestigeDelta = 0;
  let nextShowModDelta = 0;
  let repDelta = 0;
  let note = '';
  let headline = '';
  let detail = '';

  if (action === 'cumbre') {
    const cost = Math.round(8500 * Math.max(0.7, 1 - bonuses.collabDiscountPct));
    if (state.budget < cost) {
      return {
        ok: false,
        nextState: state,
        message: `Necesitas $${cost.toLocaleString()} para organizar una cumbre ejecutiva con ${league.shortCode}.`,
      };
    }
    budgetDelta = -cost;
    scoreDelta = 16 + Math.max(0, dipFactor);
    repDelta = 1;
    note = `Cumbre privada en ${league.city} con ${rivalGm.name} (+${scoreDelta} afinidad).`;
    headline = `${gm.name} y ${rivalGm.name} celebran cumbre de negocios entre ${state.brand.shortCode} y ${league.shortCode}`;
    detail = `Ambos directivos acercaron posturas sobre intercambios de talento, giras conjuntas y respeto territorial.`;
  } else if (action === 'elogio') {
    scoreDelta = 9 + Math.max(0, Math.round(dipFactor * 0.6));
    repDelta = 1;
    note = `Declaración pública positiva hacia el trabajo de ${rivalGm.name}.`;
    headline = `${gm.name} elogia la cartelera reciente de ${league.name}`;
    detail = `${rivalGm.name} recibió con agrado el gesto deportivo desde la oficina de ${state.brand.name}.`;
  } else if (action === 'pacto') {
    const minNeeded = 15;
    if ((currentRel?.score ?? 0) < minNeeded) {
      return {
        ok: false,
        nextState: state,
        message: `Necesitas al menos +${minNeeded} de relación con ${rivalGm.name} para firmar un pacto comercial.`,
      };
    }
    const cost = Math.round(14000 * Math.max(0.65, 1 - bonuses.collabDiscountPct));
    if (state.budget < cost) {
      return {
        ok: false,
        nextState: state,
        message: `Presupuesto insuficiente ($${cost.toLocaleString()} requeridos para el pacto).`,
      };
    }
    budgetDelta = -cost;
    scoreDelta = 20;
    prestigeDelta = 1;
    repDelta = 2;
    note = `Pacto de no agresión y prioridad en cesiones firmado con ${league.shortCode}.`;
    headline = `Alianza ejecutiva: ${state.brand.shortCode} y ${league.shortCode} firman protocolo de cooperación`;
    detail = `${gm.name} y ${rivalGm.name} facilitan futuros préstamos de estrellas y reducen fricción en el mercado.`;
  } else {
    // declaraciones hostiles
    scoreDelta = -18;
    nextShowModDelta = 0.14;
    prestigeDelta = gm.managementStyle === 'provocador' ? 1 : 0;
    repDelta = gm.managementStyle === 'provocador' ? 1 : 0;
    note = `Cruce público de declaraciones contra ${rivalGm.name} para calentar audiencias.`;
    headline = `Tensión en los despachos: ${gm.name} lanza dardo mediático a ${rivalGm.name}`;
    detail = `La guerra de declaraciones enciende las redes sociales y promete mayor expectación para la próxima función de ${state.brand.shortCode}.`;
  }

  const nextRelations = adjustGmLeagueRelation(
    state.gmLeagueRelations,
    league,
    scoreDelta,
    state.week,
    note,
    { lastActionWeek: state.week }
  );

  const newsItem: WorldNewsItem = {
    id: `news_gm_dip_${state.week}_${league.id}_${Date.now()}`,
    week: state.week,
    leagueId: league.id,
    leagueName: league.name,
    country: league.country,
    scope: league.country === state.brand.country ? 'nacional' : 'internacional',
    category: action === 'declaraciones' ? 'crisis' : 'alianza',
    headline,
    detail,
  };

  return {
    ok: true,
    message: `${note} (${scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} relación con ${rivalGm.name}).`,
    nextState: {
      ...state,
      budget: state.budget + budgetDelta,
      prestige: clamp(state.prestige + prestigeDelta, 1, 100),
      nextShowRatingMod: Number((state.nextShowRatingMod + nextShowModDelta).toFixed(2)),
      gm: {
        ...gm,
        reputation: clamp(gm.reputation + repDelta, 1, 100),
      },
      gmLeagueRelations: nextRelations,
      worldNews: [newsItem, ...(state.worldNews ?? [])].slice(0, 40),
    },
  };
}

export function findWrestlerAcrossWorld(
  state: CareerState,
  wrestlerId: string
): { wrestler: Wrestler; location: 'roster' | 'freeAgent' | 'league'; league?: RivalPromotion } | null {
  const owned = state.roster.find((w) => w.id === wrestlerId);
  if (owned) return { wrestler: owned, location: 'roster' };
  const fa = state.freeAgents.find((w) => w.id === wrestlerId);
  if (fa) return { wrestler: fa, location: 'freeAgent' };
  for (const league of state.leagues) {
    const rw = league.roster.find((w) => w.id === wrestlerId);
    if (rw) return { wrestler: rw, location: 'league', league };
  }
  return null;
}

export function performWrestlerOneOnOne(
  state: CareerState,
  wrestlerId: string,
  action: GmWrestlerTalkAction
): { ok: boolean; nextState: CareerState; message: string } {
  const found = findWrestlerAcrossWorld(state, wrestlerId);
  if (!found) {
    return { ok: false, nextState: state, message: 'No se encontró al luchador especificado.' };
  }
  const gm = state.gm ?? createPresetPlayerGm({ nationality: state.brand.country });
  const bonuses = getGmGameplayBonuses(gm);
  const currentRel = (state.gmWrestlerRelations ?? {})[wrestlerId];

  if (currentRel?.lastTalkWeek === state.week) {
    return {
      ok: false,
      nextState: state,
      message: `Ya tuviste una charla ejecutiva con ${found.wrestler.name} esta semana.`,
    };
  }

  if (found.location !== 'roster') {
    // External wrestler interaction (elogio_publico or sondeo_externo)
    const isProbe = action === 'sondeo_externo';
    const cost = isProbe ? 3500 : 0;
    if (state.budget < cost) {
      return {
        ok: false,
        nextState: state,
        message: `Necesitas $${cost.toLocaleString()} para enviar una comitiva de acercamiento.`,
      };
    }
    const relGain = Math.round((isProbe ? 14 : 9) * bonuses.talkEffectMult);
    const note = isProbe
      ? `Sondeo directo de ${gm.name}: interés genuino en futuros contratos con ${state.brand.shortCode}.`
      : `Elogio público de ${gm.name} en medios especializados.`;
    const nextWrestlerRels = adjustGmWrestlerRelation(
      state.gmWrestlerRelations,
      wrestlerId,
      relGain,
      note,
      { lastTalkWeek: state.week }
    );
    return {
      ok: true,
      message: `${found.wrestler.name} agradece el acercamiento de ${gm.name} (+${relGain} relación con GM).`,
      nextState: {
        ...state,
        budget: state.budget - cost,
        gmWrestlerRelations: nextWrestlerRels,
      },
    };
  }

  const w = found.wrestler;
  let relDelta = 0;
  let moraleDelta = 0;
  let satDelta = 0;
  let trustDelta = 0;
  let momDelta = 0;
  let skillDelta = 0;
  let micDelta = 0;
  let promiseTitle = Boolean(w.contract?.promisedTitleShot);
  let note = '';

  if (action === 'motivacion') {
    relDelta = Math.round(11 * bonuses.talkEffectMult);
    moraleDelta = Math.round(8 * bonuses.talkEffectMult);
    satDelta = 6;
    trustDelta = 5;
    note = `Reunión motivacional 1v1 en la oficina de ${gm.name}.`;
  } else if (action === 'promesa_empuje') {
    relDelta = Math.round(15 * bonuses.talkEffectMult);
    moraleDelta = Math.round(11 * bonuses.talkEffectMult);
    satDelta = 10;
    trustDelta = 7;
    momDelta = 6;
    promiseTitle = true;
    note = `${gm.name} le prometió protagonismo titular próximo.`;
  } else if (action === 'elogio_publico') {
    relDelta = Math.round(9 * bonuses.talkEffectMult);
    moraleDelta = 5;
    momDelta = 7;
    satDelta = 5;
    note = `Reconocimiento público de ${gm.name} frente al vestidor.`;
  } else if (action === 'consejo_tactico') {
    relDelta = Math.round(8 * bonuses.talkEffectMult);
    moraleDelta = 4;
    if (gm.attributes.booking >= 6) {
      skillDelta = 1;
    } else {
      micDelta = 1;
    }
    note = `Sesión táctica y repaso de psicología en el ring junto a ${gm.name}.`;
  } else {
    // disciplina / llamado de atención
    relDelta = gm.managementStyle === 'disciplinado' || gm.attributes.lockerRoom >= 7 ? -2 : -8;
    moraleDelta = -3;
    trustDelta = 4;
    momDelta = 4;
    note = `Llamado de atención profesional para exigir foco competitivo.`;
  }

  const nextRoster = state.roster.map((item) => {
    if (item.id !== w.id) return item;
    const baseMorale = item.morale ?? item.psychology?.careerSatisfaction ?? 75;
    const nextMorale = clamp(baseMorale + moraleDelta, 8, 100);
    const nextBoardTrust = clamp(item.psychology.boardTrust + trustDelta, 10, 100);
    const contractSatDelta = satDelta !== 0 ? satDelta : moraleDelta;
    return {
      ...item,
      morale: nextMorale,
      momentum: clamp(item.momentum + momDelta, 10, 100),
      skill: clamp(item.skill + skillDelta, 35, 99),
      mic: clamp(item.mic + micDelta, 35, 99),
      psychology: {
        ...item.psychology,
        careerSatisfaction: nextMorale,
        boardTrust: nextBoardTrust,
      },
      contract: {
        ...item.contract,
        contractSatisfaction: clamp(item.contract.contractSatisfaction + contractSatDelta, 10, 100),
        promisedTitleShot: promiseTitle,
        promiseDeadlineWeek:
          promiseTitle && !item.contract.promiseDeadlineWeek
            ? state.week + 8
            : item.contract.promiseDeadlineWeek,
      },
    };
  });

  const nextWrestlerRels = adjustGmWrestlerRelation(
    state.gmWrestlerRelations,
    w.id,
    relDelta,
    note,
    { lastTalkWeek: state.week }
  );

  return {
    ok: true,
    message: `${note} (${relDelta >= 0 ? `+${relDelta}` : relDelta} afinidad · ${moraleDelta >= 0 ? `+${moraleDelta}` : moraleDelta} moral).`,
    nextState: {
      ...state,
      roster: nextRoster,
      gmWrestlerRelations: nextWrestlerRels,
    },
  };
}

export interface CompanySwitchEvaluation {
  allowed: boolean;
  minReputation: number;
  effectiveScore: number;
  relationScore: number;
  fitLabel: string;
  reason: string;
}

export interface GmCareerOffer {
  leagueId: string;
  leagueName: string;
  shortCode: string;
  country: string;
  prestige: number;
  budget: number;
  interestScore: number;
  tierLabel: 'Oferta Prioritaria' | 'Oferta Formal' | 'Negociación Abierta';
  reason: string;
  minReputation: number;
}

/**
 * Generates proactive incoming GM job offers from rival promotions based on real career merit (§4):
 * reputation, recent show quality, profitability, tenure experience, and diplomatic relations.
 */
export function generateGmCareerOffers(state: CareerState): GmCareerOffer[] {
  const gm = state.gm ?? createPresetPlayerGm({ nationality: state.brand.country });
  const totalShows = state.history.length;
  const recentShows = state.history.slice(-6);
  const avgRecentRating =
    recentShows.length > 0
      ? recentShows.reduce((s, r) => s + r.overallRating, 0) / recentShows.length
      : 0;
  const weeksInCurrent = state.week - (state.gmLastSwitchWeek ?? 1);
  if (weeksInCurrent < 12 || totalShows < 8) return [];

  const offers: GmCareerOffer[] = [];
  for (const lig of state.leagues) {
    if (lig.status === 'cerrada' || lig.status === 'fusionada') continue;
    const rel = (state.gmLeagueRelations ?? {})[lig.id]?.score ?? 0;
    const ev = evaluateCompanySwitchEligibility(state, lig);
    const interest = Math.round(
      gm.reputation * 0.45 +
        avgRecentRating * 10 +
        Math.min(18, totalShows * 0.35) +
        rel * 0.28 +
        (state.budget >= 400000 ? 6 : 0) -
        Math.max(0, lig.prestige - state.prestige) * 0.45
    );
    if (ev.allowed && interest >= 58) {
      offers.push({
        leagueId: lig.id,
        leagueName: lig.name,
        shortCode: lig.shortCode,
        country: lig.country,
        prestige: lig.prestige,
        budget: lig.budget,
        interestScore: clamp(interest, 0, 100),
        tierLabel:
          interest >= 78
            ? 'Oferta Prioritaria'
            : interest >= 68
            ? 'Oferta Formal'
            : 'Negociación Abierta',
        reason: `${lig.name} valora tu media reciente de ${avgRecentRating.toFixed(2)}★ y ${totalShows} shows emitidos.`,
        minReputation: ev.minReputation,
      });
    }
  }
  return offers.sort((a, b) => b.interestScore - a.interestScore).slice(0, 3);
}

export function evaluateCompanySwitchEligibility(
  state: CareerState,
  targetLeague: RivalPromotion
): CompanySwitchEvaluation {
  const gm = state.gm ?? createPresetPlayerGm({ nationality: state.brand.country });
  const bonuses = getGmGameplayBonuses(gm);
  const relationScore = (state.gmLeagueRelations ?? {})[targetLeague.id]?.score ?? 0;
  const weeksInCurrent = state.week - (state.gmLastSwitchWeek ?? 1);
  const totalShows = state.history.length;
  const recentShows = state.history.slice(-4);
  const avgRecentRating =
    recentShows.length > 0
      ? recentShows.reduce((s, r) => s + r.overallRating, 0) / recentShows.length
      : 0;

  // §4 Strict contract commitment: minimum 12 weeks before voluntary switch
  const minCommitmentWeeks = 12;
  const minReputation = clamp(
    Math.round(targetLeague.prestige * 0.94 - relationScore * 0.18 - bonuses.switchReputationBonus * 0.65),
    35,
    95
  );
  const effectiveScore = Math.round(
    gm.reputation +
      bonuses.switchReputationBonus * 0.4 +
      relationScore * 0.15 +
      (avgRecentRating >= 3.5 ? 5 : avgRecentRating > 0 && avgRecentRating < 2.2 ? -6 : 0)
  );

  if (weeksInCurrent < minCommitmentWeeks) {
    return {
      allowed: false,
      minReputation,
      effectiveScore,
      relationScore,
      fitLabel: 'Compromiso vigente',
      reason: `Tienes contrato vigente con ${state.brand.shortCode}. Debes cumplir al menos ${minCommitmentWeeks} semanas en el puesto (faltan ${minCommitmentWeeks - weeksInCurrent}).`,
    };
  }

  // Prevent escaping debt/bankruptcy without proving competence first
  if (state.budget < 0 && gm.reputation < minReputation + 8) {
    return {
      allowed: false,
      minReputation: minReputation + 8,
      effectiveScore,
      relationScore,
      fitLabel: 'Rechazo por crisis',
      reason: `${targetLeague.shortCode} rechaza tu solicitud mientras tu empresa actual esté en números rojos. Estabiliza las finanzas primero.`,
    };
  }

  if (relationScore <= -50) {
    return {
      allowed: false,
      minReputation,
      effectiveScore,
      relationScore,
      fitLabel: 'Veto de Directiva',
      reason: `La relación con la directiva de ${targetLeague.shortCode} está rota (${relationScore}). Mejora la diplomacia primero.`,
    };
  }

  // Elite promotions require proven track record
  const minShowsRequired = targetLeague.prestige >= 80 ? 16 : targetLeague.prestige >= 65 ? 8 : 4;
  if (totalShows < minShowsRequired) {
    return {
      allowed: false,
      minReputation,
      effectiveScore,
      relationScore,
      fitLabel: 'Experiencia insuficiente',
      reason: `${targetLeague.name} exige un historial mínimo de ${minShowsRequired} shows emitidos (tienes ${totalShows}).`,
    };
  }

  if (gm.reputation < minReputation) {
    return {
      allowed: false,
      minReputation,
      effectiveScore,
      relationScore,
      fitLabel: 'Reputación insuficiente',
      reason: `La junta directiva de ${targetLeague.name} exige reputación ${minReputation}+ (tienes ${gm.reputation}). Mejora shows, rentabilidad o diplomacia.`,
    };
  }

  const fitLabel =
    relationScore >= 35
      ? 'Oferta Prioritaria'
      : gm.reputation >= targetLeague.prestige + 6
      ? 'Candidato Favorito'
      : 'Negociación Aprobada';

  return {
    allowed: true,
    minReputation,
    effectiveScore,
    relationScore,
    fitLabel,
    reason: `La junta de ${targetLeague.name} acepta tu incorporación tras validar tu trayectoria (${totalShows} shows, reputación ${gm.reputation}).`,
  };
}

function pickArenaTierIndexForFans(fans: number, prestige: number): number {
  let idx = 0;
  for (let i = 0; i < ARENA_TIERS.length; i++) {
    if (prestige >= ARENA_TIERS[i].minPrestige - 5 && fans >= ARENA_TIERS[i].capacity * 0.65) {
      idx = i;
    }
  }
  return clamp(idx, 0, ARENA_TIERS.length - 1);
}

function pickTvDealIndexForPrestige(prestige: number, rating: number): number {
  let idx = 0;
  for (let i = 0; i < TV_DEALS.length; i++) {
    if (prestige >= TV_DEALS[i].minPrestige - 4 && rating >= TV_DEALS[i].minAvgRating - 0.2) {
      idx = i;
    }
  }
  return clamp(idx, 0, TV_DEALS.length - 1);
}

function makeOutgoingCompanyId(state: CareerState): string {
  if (state.brand.managedCompanyId && !state.leagues.some((l) => l.id === state.brand.managedCompanyId)) {
    return state.brand.managedCompanyId;
  }
  const slug = state.brand.shortCode
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 8) || 'org';
  let candidate = `custom_${slug}`;
  let counter = 2;
  while (state.leagues.some((l) => l.id === candidate)) {
    candidate = `custom_${slug}_${counter++}`;
  }
  return candidate;
}

export function switchPlayerCompany(
  state: CareerState,
  targetLeagueId: string,
  options: { bypassEligibility?: boolean } = {}
): { ok: boolean; nextState: CareerState; message: string } {
  const targetLeague = state.leagues.find((l) => l.id === targetLeagueId);
  if (!targetLeague) {
    return { ok: false, nextState: state, message: 'Empresa destino no encontrada.' };
  }

  const evalRes = evaluateCompanySwitchEligibility(state, targetLeague);
  if (!options.bypassEligibility && !evalRes.allowed) {
    return { ok: false, nextState: state, message: evalRes.reason };
  }

  const gm = state.gm ?? createPresetPlayerGm({ nationality: state.brand.country });
  const outgoingCompanyId = makeOutgoingCompanyId(state);

  // Return any active loaned-in stars on the player's outgoing roster cleanly back to their origin league
  // so no orphan loan agreements remain after the GM leaves Company A.
  const loanedIds = new Set(state.activeLoans.map((l) => l.wrestlerId));
  const returningToLeagueMap: Record<string, Wrestler[]> = {};
  const outgoingCleanRoster: Wrestler[] = [];
  for (const w of state.roster) {
    if (loanedIds.has(w.id) && w.originLeagueId && w.originLeagueId !== outgoingCompanyId) {
      const originList = returningToLeagueMap[w.originLeagueId] ?? [];
      originList.push({
        ...w,
        currentPromotionId: w.originLeagueId,
        originLeagueId: undefined,
        originLeagueName: undefined,
        loanWeeksRemaining: undefined,
      });
      returningToLeagueMap[w.originLeagueId] = originList;
    } else {
      outgoingCleanRoster.push({
        ...w,
        currentPromotionId: outgoingCompanyId,
        originLeagueId: undefined,
        originLeagueName: undefined,
        loanWeeksRemaining: undefined,
      });
    }
  }

  const outgoingChamps = state.championships.map((c) => ({
    ...c,
    leagueId: outgoingCompanyId,
  }));
  const outgoingTagTeams = state.tagTeams.map((t) => ({
    ...t,
    promotionId: outgoingCompanyId,
  }));
  const outgoingTopStars = [...outgoingCleanRoster]
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 5);
  const outgoingWeeklyPayroll = outgoingCleanRoster.reduce((acc, w) => acc + w.salary, 0);
  const outgoingPower = Math.round(
    (outgoingTopStars.reduce((acc, w) => acc + w.ovr, 0) / Math.max(1, outgoingTopStars.length)) * 0.65 +
      state.prestige * 0.35
  );

  const officialOutgoingGm = OFFICIAL_RIVAL_GMS[outgoingCompanyId];
  const outgoingGm: RivalGmProfile =
    officialOutgoingGm ??
    generateInterimGmForCompany({
      companyId: outgoingCompanyId,
      companyName: state.brand.name,
      country: state.brand.country,
      accentColor: state.brand.primaryColor,
      focus: state.brand.focus,
      seedOffset: state.week,
    });

  const lastPlayerOutcome = state.lastShowOutcome;
  const outgoingWorldChamp = outgoingChamps.find((c) => c.tier === 'principal') ?? outgoingChamps[0];
  const outgoingWorldChampName =
    (outgoingWorldChamp?.holderId
      ? outgoingCleanRoster.find((w) => w.id === outgoingWorldChamp.holderId)?.name
      : undefined) ?? 'Vacante';
  const outgoingSyncedFac = syncRosterFactions(
    outgoingCleanRoster,
    (state.factions ?? []).map((f) => ({ ...f, promotionId: outgoingCompanyId })),
    outgoingCompanyId
  );

  const outgoingCompany: RivalPromotion = {
    id: outgoingCompanyId,
    name: state.brand.name,
    shortCode: buildCompanyCodeFromBrand(state.brand),
    country: state.brand.country,
    city: state.brand.city,
    foundedYear: 2020,
    personality: `Organización moldeada bajo la era de ${gm.name}`,
    philosophy:
      state.brand.focus === 'caos'
        ? 'Caos Hardcore'
        : state.brand.focus === 'espectaculo'
        ? 'Espectáculo y Ratings'
        : 'Strong Style y Dojo',
    lore: `Compañía dirigida anteriormente por ${gm.name}, ahora bajo el mando interino de ${outgoingGm.name}.`,
    styleLabel:
      state.brand.focus === 'caos'
        ? 'Acción Extrema'
        : state.brand.focus === 'espectaculo'
        ? 'Entretenimiento TV'
        : 'Lucha Técnica',
    accentColor: state.brand.primaryColor,
    budget: Math.max(60000, state.budget),
    weeklyRevenue: lastPlayerOutcome
      ? lastPlayerOutcome.financials.ticketRevenue +
        lastPlayerOutcome.financials.tvRevenue +
        lastPlayerOutcome.financials.merchRevenue +
        lastPlayerOutcome.financials.sponsorRevenue
      : Math.round(state.fans * 1.15 + state.prestige * 500),
    weeklyPayroll: outgoingWeeklyPayroll,
    fans: state.fans,
    prestige: state.prestige,
    weeklyRating: lastPlayerOutcome?.overallRating ?? Number((2.8 + state.prestige / 70).toFixed(2)),
    championName: outgoingWorldChampName,
    lastHeadline: `${outgoingGm.name} asume la gerencia de ${state.brand.shortCode} tras la salida de ${gm.name}`,
    powerRating: outgoingPower,
    globalRank: 1,
    roster: outgoingSyncedFac.roster,
    topStars: outgoingTopStars,
    championships: outgoingChamps,
    tagTeams: outgoingTagTeams,
    factions: outgoingSyncedFac.factions,
    academyLevel: state.facilities?.academyLevel ?? 1,
    productionLevel: state.facilities?.productionLevel ?? 1,
    collabCooldown: 0,
    gm: outgoingGm,
  };

  // Build updated leagues list: remove targetLeague, apply returning loans if any, add outgoingCompany
  const nextLeaguesBase = state.leagues
    .filter((l) => l.id !== targetLeague.id)
    .map((l) => {
      const returned = returningToLeagueMap[l.id];
      if (!returned || returned.length === 0) return l;
      const mergedRoster = [...l.roster];
      for (const rw of returned) {
        if (!mergedRoster.some((x) => x.id === rw.id)) mergedRoster.push(rw);
      }
      return {
        ...l,
        roster: mergedRoster,
        topStars: [...mergedRoster].sort((a, b) => b.ovr - a.ovr).slice(0, 5),
      };
    });
  const nextLeagues = [...nextLeaguesBase, outgoingCompany];

  // Extract incoming company assets and remap to 'player'
  const returnedForTarget = returningToLeagueMap[targetLeague.id] ?? [];
  const targetCombinedRosterRaw = [...targetLeague.roster];
  for (const rw of returnedForTarget) {
    if (!targetCombinedRosterRaw.some((x) => x.id === rw.id)) targetCombinedRosterRaw.push(rw);
  }

  const incomingRosterRaw: Wrestler[] = targetCombinedRosterRaw.map((w) => ({
    ...w,
    currentPromotionId: 'player',
    originLeagueId: undefined,
    originLeagueName: undefined,
    loanWeeksRemaining: undefined,
  }));

  const incomingChamps = (targetLeague.championships ?? []).map((c) => ({
    ...c,
    leagueId: 'player',
  }));
  const incomingTagTeams = (targetLeague.tagTeams ?? []).map((t) => ({
    ...t,
    promotionId: 'player',
  }));

  const rawIncomingFactions =
    (targetLeague.factions ?? []).length > 0
      ? targetLeague.factions!.map((f) => ({ ...f, promotionId: 'player' }))
      : seedInitialFactionsForPromotion('player', targetLeague.name, incomingRosterRaw, state.week, 2).factions;
  const incomingSyncedFac = syncRosterFactions(incomingRosterRaw, rawIncomingFactions, 'player');
  const incomingRoster = incomingSyncedFac.roster;
  const incomingFactions = incomingSyncedFac.factions;

  // Seed 1 initial rivalry on incoming roster if >= 2 wrestlers
  const sortedByOvr = [...incomingRoster].sort((a, b) => b.ovr - a.ovr);
  const seedRivalries =
    sortedByOvr.length >= 2
      ? [
          {
            id: `riv_switch_${state.week}_${sortedByOvr[0].id}_${sortedByOvr[1].id}`,
            wrestlerAId: sortedByOvr[0].id,
            wrestlerBId: sortedByOvr[1].id,
            heat: 58,
            weeksActive: 1,
            resolved: false,
            titleInvolved: Boolean(incomingChamps[0]),
            category: 'titular' as const,
            stage: 'escalada' as const,
            originNote: `${gm.name} activa la rivalidad estelar en el arranque de su gestión en ${targetLeague.shortCode}.`,
          },
        ]
      : [];

  // Update career history
  const prevHistory = [...(state.gmCareerHistory ?? [])];
  if (prevHistory.length > 0) {
    const lastIdx = prevHistory.length - 1;
    prevHistory[lastIdx] = {
      ...prevHistory[lastIdx],
      endWeek: state.week,
      peakRating: Math.max(prevHistory[lastIdx].peakRating, state.lastShowOutcome?.overallRating ?? 0),
    };
  }
  const newTenure: GmCareerTenure = {
    companyId: targetLeague.id,
    companyName: targetLeague.name,
    shortCode: targetLeague.shortCode,
    country: targetLeague.country,
    startWeek: state.week,
    showsBooked: 0,
    peakRating: 0,
  };

  // Update GM-League relations: leaving before 24 weeks creates mild board friction; later leaves stay warm.
  const tenureWeeks = state.week - (state.gmLastSwitchWeek ?? 1);
  const outgoingRelScore = tenureWeeks < 24 ? -18 : 28;
  const nextLeagueRelations = { ...(state.gmLeagueRelations ?? {}) };
  delete nextLeagueRelations[targetLeague.id];
  nextLeagueRelations[outgoingCompany.id] = {
    leagueId: outgoingCompany.id,
    gmId: outgoingGm.id,
    gmName: outgoingGm.name,
    score: outgoingRelScore,
    status: getGmLeagueRelationStatus(outgoingRelScore),
    lastActionWeek: state.week,
    notes:
      tenureWeeks < 24
        ? `Tu salida prematura tras ${tenureWeeks} semanas generó molestia en la directiva de ${outgoingCompany.shortCode}.`
        : `Cerraste un ciclo sólido en ${outgoingCompany.shortCode} para emprender un nuevo reto.`,
  };

  const nextWrestlerRelations = buildInitialGmWrestlerRelations(
    gm,
    incomingRoster,
    state.week,
    state.gmWrestlerRelations ?? {}
  );

  const newsHeadline = `BOMBAZO DIRECTIVO: ${gm.name} deja ${state.brand.shortCode} y asume como nuevo GM de ${targetLeague.name}`;
  const newsItem: WorldNewsItem = {
    id: `news_gm_switch_${state.week}_${targetLeague.id}_${Date.now()}`,
    week: state.week,
    leagueId: targetLeague.id,
    leagueName: targetLeague.name,
    country: targetLeague.country,
    scope: 'internacional',
    category: 'oportunidad',
    headline: newsHeadline,
    detail: `La junta directiva de ${targetLeague.name} oficializa la contratación de ${gm.name} ("${gm.alias}"). Mientras tanto, ${outgoingGm.name} toma el relevo en ${state.brand.name}.`,
  };

  const prestigeDiffBonus = targetLeague.prestige > state.prestige ? 2 : 1;
  const nextGm: GmProfile = {
    ...gm,
    reputation: clamp(gm.reputation + prestigeDiffBonus, 1, 100),
  };

  const nextBrandFocus = inferBrandFocusFromPromotion(targetLeague);
  const nextIsPPV = state.week % 4 === 0;
  const hasFemaleDivision =
    incomingRoster.some((w) => w.gender === 'F') ||
    incomingChamps.some((c) => c.division === 'Femenina') ||
    targetLeague.prestige >= 55;

  return {
    ok: true,
    message: `Bienvenido a ${targetLeague.name}. Ahora diriges el destino de ${targetLeague.shortCode}.`,
    nextState: {
      ...state,
      brand: {
        ...state.brand,
        name: targetLeague.name,
        shortCode: targetLeague.shortCode,
        country: targetLeague.country,
        city: targetLeague.city,
        focus: nextBrandFocus,
        primaryColor: targetLeague.accentColor,
        managedCompanyId: targetLeague.id,
        gm: nextGm,
      },
      gm: nextGm,
      gmLeagueRelations: nextLeagueRelations,
      gmWrestlerRelations: nextWrestlerRelations,
      gmCareerHistory: [...prevHistory, newTenure],
      gmLastSwitchWeek: state.week,
      budget: Math.max(80000, targetLeague.budget),
      fans: targetLeague.fans,
      prestige: targetLeague.prestige,
      arenaTierIndex: pickArenaTierIndexForFans(targetLeague.fans, targetLeague.prestige),
      tvDealIndex: pickTvDealIndexForPrestige(targetLeague.prestige, targetLeague.weeklyRating),
      activeSponsorIds:
        targetLeague.prestige >= 62
          ? [SPONSOR_BRANDS[0].id, SPONSOR_BRANDS[1].id, SPONSOR_BRANDS[3].id]
          : targetLeague.prestige >= 45
          ? [SPONSOR_BRANDS[0].id, SPONSOR_BRANDS[1].id]
          : [SPONSOR_BRANDS[0].id],
      womensDivisionUnlocked: hasFemaleDivision,
      championships: incomingChamps,
      roster: incomingRoster,
      tagTeams: incomingTagTeams,
      factions: incomingFactions,
      facilities: {
        academyLevel: (Math.min(4, Math.max(1, targetLeague.academyLevel ?? 1)) as 1 | 2 | 3 | 4),
        medicalLevel: 1,
        productionLevel: (Math.min(4, Math.max(1, targetLeague.productionLevel ?? 1)) as 1 | 2 | 3 | 4),
        merchLevel: 1,
      },
      academyProspects: seedInitialAcademyProspects({
        ...state,
        brand: { ...state.brand, name: targetLeague.name, shortCode: targetLeague.shortCode, country: targetLeague.country },
        roster: incomingRoster,
        leagues: nextLeagues,
        womensDivisionUnlocked: hasFemaleDivision,
        academyProspects: undefined,
        facilities: {
          academyLevel: (Math.min(4, Math.max(1, targetLeague.academyLevel ?? 1)) as 1 | 2 | 3 | 4),
          medicalLevel: 1,
          productionLevel: (Math.min(4, Math.max(1, targetLeague.productionLevel ?? 1)) as 1 | 2 | 3 | 4),
          merchLevel: 1,
        },
      }),
      incomingOffers: [],
      rivalries: seedRivalries,
      leagues: nextLeagues,
      activeLoans: [],
      preContracts: [],
      satisfactionAlerts: [],
      booking: buildGmBookingSlots(nextIsPPV),
      lastShowOutcome: null,
      pendingEvent: null,
      activeCollabLeagueId: null,
      marketingBoostWeeks: 0,
      counterProgramActive: false,
      consecutiveDebtWeeks: 0,
      consecutiveFundraisingWeeks: 0,
      worldNews: [newsItem, ...(state.worldNews ?? [])].slice(0, 40),
    },
  };
}
