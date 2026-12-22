import { useCallback, useEffect, useState } from 'react';
import {
  CardPosition,
  CountryCode,
  DifficultyMode,
  Wrestler,
  WrestlerNegotiationOffer,
} from '../types/game';
import { WrestlerNegotiationProfile } from '../engine/negotiations';

const SHORTLIST_STORAGE_KEY = 'ringside_gm_shortlist_v1';

export function loadShortlistIds(): string[] {
  try {
    const raw = localStorage.getItem(SHORTLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveShortlistIds(ids: string[]): void {
  try {
    localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota issues for optional shortlist UI state
  }
}

export function useShortlist() {
  const [shortlistIds, setShortlistIds] = useState<string[]>(() => loadShortlistIds());

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SHORTLIST_STORAGE_KEY) {
        setShortlistIds(loadShortlistIds());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggleShortlist = useCallback((wrestlerId: string) => {
    setShortlistIds((prev) => {
      const next = prev.includes(wrestlerId)
        ? prev.filter((id) => id !== wrestlerId)
        : [...prev, wrestlerId];
      saveShortlistIds(next);
      return next;
    });
  }, []);

  const isShortlisted = useCallback(
    (wrestlerId: string) => shortlistIds.includes(wrestlerId),
    [shortlistIds]
  );

  return { shortlistIds, toggleShortlist, isShortlisted };
}

const POSITION_RANK: Record<CardPosition, number> = {
  Desarrollo: 1,
  Apertura: 2,
  'Media Cartelera': 3,
  'Co-Estelar': 4,
  Estelar: 5,
};

export interface NegotiationPreview {
  moodScore: number; // 0..100
  moodLabel: 'Hostil' | 'Escéptico' | 'Receptivo' | 'Entusiasmado';
  moodTone: 'red' | 'amber' | 'sky' | 'emerald';
  acceptancePct: number; // 4..98
  agentCue: string;
  privateThought: string;
  spokenQuote: string;
  isEarlyRenewal: boolean;
}

export function computeNegotiationPreview(
  wrestler: Wrestler,
  offer: WrestlerNegotiationOffer,
  profile: WrestlerNegotiationProfile,
  context: {
    targetPrestige: number;
    targetCountry: CountryCode;
    isRenewal: boolean;
    isFreeAgent: boolean;
    currentEmployerPrestige?: number;
    difficulty?: DifficultyMode;
    gmNegotiationBonus?: number;
    gmWrestlerRelationScore?: number;
  }
): NegotiationPreview {
  const isEarlyRenewal = Boolean(context.isRenewal && wrestler.contractWeeks > 20);
  const anchorSalary = Math.max(
    profile.expectedSalary,
    Math.round(profile.competingPressureSalary * 0.96)
  );
  const salaryRatio = offer.weeklySalary / Math.max(1000, anchorSalary);
  const signRatio = (offer.signingBonus ?? 0) / Math.max(1500, profile.expectedSigningBonus);
  const winRatio = offer.winBonus / Math.max(400, profile.expectedWinBonus);
  const posDiff = POSITION_RANK[offer.promisedPosition] - POSITION_RANK[wrestler.cardPosition];

  let score = 48 + Math.round((context.gmNegotiationBonus ?? 0) * 0.85);
  if (typeof context.gmWrestlerRelationScore === 'number') {
    score += Math.round(context.gmWrestlerRelationScore * 0.12);
  }

  // Strictly monotonic salary curve aligned with evaluateWrestlerNegotiation
  const greedScale = wrestler.motivation === 'Dinero' ? 1.24 : 1.0;
  const moneyWeight = (22 + (wrestler.psychology.financialGreed / 100) * 26) * greedScale;
  const salaryDelta = salaryRatio - 1;
  if (salaryDelta >= 0) {
    score += moneyWeight * (0.62 + Math.min(1.15, salaryDelta * 2.4));
  } else {
    score -= moneyWeight * Math.min(1.85, Math.abs(salaryDelta) * 2.85);
  }

  if (signRatio >= 1.2) score += wrestler.motivation === 'Dinero' ? 13 : 9;
  else if (signRatio >= 0.85) score += 5;
  else if (signRatio < 0.25 && !context.isRenewal) score -= 12;
  else if (signRatio < 0.5 && !context.isRenewal) score -= 6;

  if (profile.topCompetingLeagueName && offer.weeklySalary < profile.competingPressureSalary * 1.08) {
    score -= context.targetPrestige < 55 ? 15 : 10;
  }

  if (offer.clauses.includes('Bono por Victoria') || offer.winBonus > 0) {
    if (winRatio >= 1.0) score += 7;
    else if (winRatio >= 0.65) score += 3;
  }

  if ((offer.performanceBonus ?? 0) > 0) {
    const perfRatio = (offer.performanceBonus ?? 0) / Math.max(400, profile.expectedSalary * 0.12);
    score += Math.min(10, Math.round(perfRatio * (wrestler.motivation === 'Competitividad' ? 7 : 5)));
  }
  if (offer.exclusivity === 'abierto_indies') {
    score += wrestler.motivation === 'Desarrollo' || wrestler.age <= 27 ? 6 : 3;
  }
  if (offer.exitClause) {
    score += context.targetPrestige < 65 || wrestler.psychology.ambition >= 70 ? 6 : 3;
  }
  if (offer.durationMonths >= 24 && wrestler.age <= 26 && wrestler.psychology.ambition >= 75 && context.targetPrestige < 70) {
    score -= offer.exitClause ? 3 : 8;
  } else if (offer.durationMonths >= 18 && (wrestler.age >= 34 || wrestler.motivation === 'Lealtad')) {
    score += 7;
  } else if (offer.durationMonths <= 6 && wrestler.age >= 34) {
    score -= 4;
  }
  if (isEarlyRenewal && offer.weeklySalary >= wrestler.salary) {
    score += 4;
  }

  if (wrestler.age >= 34 || wrestler.motivation === 'Legado') {
    if ((offer.datesPerMonth ?? 4) <= profile.preferredDatesPerMonth || offer.clauses.includes('Calendario Reducido')) {
      score += 9;
    } else if ((offer.datesPerMonth ?? 4) >= 4) {
      score -= 6;
    }
  }

  if (posDiff >= 1) score += 11 + (wrestler.psychology.ambition / 100) * 10;
  else if (posDiff === 0) score += 4;
  else score -= (16 + (wrestler.psychology.ego / 100) * 18) * Math.abs(posDiff);

  if (offer.promisedTitleShot || offer.clauses.includes('Oportunidad Titular')) {
    score += wrestler.motivation === 'Ambición' || wrestler.motivation === 'Competitividad' ? 14 : 9;
  } else if (wrestler.motivation === 'Ambición' && wrestler.tier === 'Estelar') {
    score -= 9;
  }

  if (offer.clauses.includes('Garantía Estelar')) score += 7;
  if (offer.clauses.includes('Cláusula No Traspaso')) score += 7;

  if (wrestler.nationality === context.targetCountry) score += 7;
  if (context.targetPrestige >= 72) score += 10;
  else if (context.targetPrestige < 56 && (wrestler.tier === 'Estelar' || (wrestler.ovr ?? 70) >= 75)) {
    score -= Math.min(26, Math.round((60 - context.targetPrestige) * 0.72)) + 8;
  }

  if (!context.isRenewal && !context.isFreeAgent) {
    const employerPres = context.currentEmployerPrestige ?? 60;
    const prestigeDrop = Math.max(0, employerPres - context.targetPrestige);
    score -= (wrestler.psychology.loyalty / 100) * 24;
    if ((wrestler.titlesHeld?.length ?? 0) > 0 || wrestler.titleHeld) score -= 12;
    if (prestigeDrop >= 15) score -= Math.round(prestigeDrop * 0.65);
  }

  if (context.isRenewal && wrestler.satisfactionLog?.refusesRenewal && salaryRatio < 1.32) {
    score = Math.min(score, 28);
  }

  const moodScore = Math.max(5, Math.min(99, Math.round(score)));
  const acceptancePct = Math.max(
    4,
    Math.min(98, Math.round(100 / (1 + Math.exp(-(score - 60) / 8))))
  );

  const gmRel = context.gmWrestlerRelationScore ?? 0;
  let moodLabel: NegotiationPreview['moodLabel'] = 'Escéptico';
  let moodTone: NegotiationPreview['moodTone'] = 'amber';
  let agentCue = `"Mi cliente espera acercarse a $${anchorSalary.toLocaleString('es-ES')}/sem. y mantener su estatus de ${profile.preferredPosition}."`;
  let privateThought =
    salaryRatio < 0.92
      ? `Siento que todavía se quedan cortos frente a lo que genero ($${anchorSalary.toLocaleString('es-ES')}/sem. ref.).`
      : `La oferta va tomando forma, aunque ${gmRel >= 20 ? 'confío en el GM' : 'necesito garantías claras'}.`;
  let spokenQuote = `Si acercamos el salario a $${anchorSalary.toLocaleString('es-ES')}/sem. y cuidamos el rol de ${profile.preferredPosition}, podemos cerrarlo.`;

  if (moodScore >= 72) {
    moodLabel = 'Entusiasmado';
    moodTone = 'emerald';
    agentCue = `"La propuesta es muy sólida. ${wrestler.name} ve con excelentes ojos firmar bajo estos términos."`;
    privateThought = isEarlyRenewal
      ? `Asegurar mi contrato antes de tiempo a $${offer.weeklySalary.toLocaleString('es-ES')}/sem. me da tranquilidad y respaldo real.`
      : `Me están valorando como figura de ${offer.promisedPosition}. Merece la pena comprometerme aquí.`;
    spokenQuote = `Así sí da gusto negociar. Estos números y el plan deportivo me convencen.`;
  } else if (moodScore >= 58) {
    moodLabel = 'Receptivo';
    moodTone = 'sky';
    agentCue = `"Estamos cerca de un acuerdo. Un pequeño ajuste en salario, prima o rol cerraría la firma hoy."`;
    privateThought = profile.topCompetingLeagueName
      ? `No está nada mal, aunque ${profile.topCompetingLeagueName} también sondea mi ficha. Un empujón más y acepto.`
      : `Estoy bastante cerca de decir que sí; un bono extra o mejor cláusula inclinaría la balanza.`;
    spokenQuote = `Vamos bien encaminados. Ajustemos un detalle más en salario, bonos o cláusulas y firmamos.`;
  } else if (moodScore < 42) {
    moodLabel = 'Hostil';
    moodTone = 'red';
    agentCue =
      salaryRatio < 0.85
        ? `"Esa cifra queda muy por debajo del valor de mercado de ${wrestler.name}. Necesitamos una mejora seria."`
        : `"Las condiciones deportivas o económicas no convencen todavía a ${wrestler.name}."`;
    privateThought =
      salaryRatio < 0.85
        ? `Con esta cifra prefiero escuchar ofertas en otro lado; no me están tomando en serio.`
        : `El rol ofrecido (${offer.promisedPosition}) o la falta de incentivos no encajan con mi ambición.`;
    spokenQuote =
      wrestler.personality === 'Showman Narcisista' || wrestler.personality === 'Rebelde Imparable'
        ? `Por debajo de mi estatus ni me siento a firmar. Mejora la propuesta si me quieres en tu show.`
        : `Sinceramente, estas condiciones quedan lejos de lo que busco ahora mismo.`;
  }

  return {
    moodScore,
    moodLabel,
    moodTone,
    acceptancePct,
    agentCue,
    privateThought,
    spokenQuote,
    isEarlyRenewal,
  };
}
