import { COUNTRIES } from '../data/brands';
import { enforceUniqueAvatarsAndPhotos, pickCharacterGearColor } from '../data/avatars';
import {
  deriveRivalLockerRoomMood,
  pickRivalStorySeed,
  pickUniqueName,
  rankContendersForDivision,
  seedInitialRivalStories,
} from '../data/ecosystemGenerator';
import {
  pickUniqueAlias,
  pickUniqueFinisher,
  buildUniqueBiography,
} from '../data/wrestlerIdentities';
import { syncBioCurrentAge } from '../utils/ageConsistency';
import {
  WEEKS_PER_MONTH,
  calculateWrestlerOvr,
  calculateWrestlerPotential,
  clamp,
  cleanupPromotionAfterDepartures,
  createCompleteWrestler,
  engineRandom,
  hashNum,
  sanitizeDepartingWrestler,
  syncWrestlerTitles,
} from '../data/wrestlerFactory';
import {
  Championship,
  CountryCode,
  MatchHistoryEntry,
  PromotionBusinessPersonality,
  RivalAcademyInfo,
  RivalDecisionMemoryEntry,
  RivalPromotion,
  RivalStoryline,
  WorldNewsItem,
  Wrestler,
  WrestlingStyle,
} from '../types/game';
import {
  ensureWrestlerCareerData,
  inductToHallOfFameIfEligible,
  recordCompanyTransferStint,
  recordWrestlerMatchCareer,
} from './careerHistory';
import {
  processFactionsWeeklyEvolution,
  seedInitialFactionsForPromotion,
  syncRosterFactions,
} from './factionsSystem';
import { calculateMarketValue, computeContractInterest } from './negotiations';
import {
  getAnnualGrowthDelta,
  getPostMatchGrowthChance,
} from './progressionBalance';
import { pickMegaEventName } from './viralNews';
import {
  applyDeepWeeklyRecovery,
  computeDeepMatchFatigueImpact,
  getDeepFatiguePenalty,
} from './managementDepth';

export { deriveRivalLockerRoomMood, pickRivalStorySeed, seedInitialRivalStories };

export interface BusinessPersonalityProfile {
  id: PromotionBusinessPersonality;
  label: string;
  targetAgeMin: number;
  targetAgeMax: number;
  spendMultiplier: number;
  youthPushBias: number;
  hiringMinOvr: number;
  wageRaiseCap: number;
  preferredStyles: WrestlingStyle[];
  showStyleNote: string;
}

export const BUSINESS_PERSONALITY_PROFILES: Record<
  PromotionBusinessPersonality,
  BusinessPersonalityProfile
> = {
  Tradicional: {
    id: 'Tradicional',
    label: 'Tradicional',
    targetAgeMin: 24,
    targetAgeMax: 35,
    spendMultiplier: 0.94,
    youthPushBias: 2,
    hiringMinOvr: 71,
    wageRaiseCap: 1.015,
    preferredStyles: ['Aéreo', 'Técnico'],
    showStyleNote: 'Respeto por linajes, máscaras y reinados largos.',
  },
  Deportiva: {
    id: 'Deportiva',
    label: 'Deportiva',
    targetAgeMin: 22,
    targetAgeMax: 33,
    spendMultiplier: 1.02,
    youthPushBias: 4,
    hiringMinOvr: 73,
    wageRaiseCap: 1.02,
    preferredStyles: ['Técnico', 'Brawler'],
    showStyleNote: 'Énfasis en técnica, racha competitiva y prestigio titular.',
  },
  Espectacular: {
    id: 'Espectacular',
    label: 'Espectacular',
    targetAgeMin: 20,
    targetAgeMax: 31,
    spendMultiplier: 1.06,
    youthPushBias: 5,
    hiringMinOvr: 71,
    wageRaiseCap: 1.02,
    preferredStyles: ['Aéreo', 'Showman'],
    showStyleNote: 'Combates vertiginosos y momentos virales.',
  },
  Hardcore: {
    id: 'Hardcore',
    label: 'Hardcore',
    targetAgeMin: 23,
    targetAgeMax: 34,
    spendMultiplier: 0.92,
    youthPushBias: 2,
    hiringMinOvr: 69,
    wageRaiseCap: 1.01,
    preferredStyles: ['Brawler', 'Powerhouse'],
    showStyleNote: 'Intensidad extrema, rivalidades ásperas y físico.',
  },
  Internacional: {
    id: 'Internacional',
    label: 'Internacional',
    targetAgeMin: 24,
    targetAgeMax: 34,
    spendMultiplier: 1.12,
    youthPushBias: 3,
    hiringMinOvr: 74,
    wageRaiseCap: 1.022,
    preferredStyles: ['Showman', 'Powerhouse', 'Técnico'],
    showStyleNote: 'Alcance global, fichajes estelares y alianzas cruzadas.',
  },
  Juvenil: {
    id: 'Juvenil',
    label: 'Juvenil',
    targetAgeMin: 18,
    targetAgeMax: 27,
    spendMultiplier: 0.86,
    youthPushBias: 9,
    hiringMinOvr: 65,
    wageRaiseCap: 1.015,
    preferredStyles: ['Aéreo', 'Técnico'],
    showStyleNote: 'Desarrollo agresivo de cantera y apuesta por sub-26.',
  },
  Entretenimiento: {
    id: 'Entretenimiento',
    label: 'Entretenimiento',
    targetAgeMin: 23,
    targetAgeMax: 34,
    spendMultiplier: 1.08,
    youthPushBias: 3,
    hiringMinOvr: 72,
    wageRaiseCap: 1.02,
    preferredStyles: ['Showman', 'Powerhouse'],
    showStyleNote: 'Carisma, promos largas y grandes espectáculos.',
  },
};

export const PROMOTION_BUSINESS_PERSONALITY_MAP: Record<string, PromotionBusinessPersonality> = {
  us_apex: 'Internacional',
  us_pacific: 'Entretenimiento',
  us_ironclad: 'Hardcore',
  us_lonestar: 'Juvenil',
  mx_consejo: 'Tradicional',
  mx_vertigo: 'Espectacular',
  mx_furia: 'Hardcore',
  jp_nippon: 'Deportiva',
  jp_osaka: 'Juvenil',
  uk_britannia: 'Deportiva',
  ca_maple: 'Tradicional',
};

const ACADEMY_TRAINERS: Record<string, { name: string; specialty: WrestlingStyle }> = {
  us_apex: { name: 'Coach Carter Hayes', specialty: 'Showman' },
  us_pacific: { name: 'Devon Brooks', specialty: 'Showman' },
  us_ironclad: { name: 'Rico "Cicatriz" Malone', specialty: 'Brawler' },
  us_lonestar: { name: 'Hank Sterling', specialty: 'Técnico' },
  mx_consejo: { name: 'Maestro Aurelio Solís', specialty: 'Aéreo' },
  mx_vertigo: { name: 'Fénix Dorado Sr.', specialty: 'Aéreo' },
  mx_furia: { name: 'El Verdugo Negro', specialty: 'Brawler' },
  jp_nippon: { name: 'Sensei Takeshi Mori', specialty: 'Técnico' },
  jp_osaka: { name: 'Haruki Sato', specialty: 'Aéreo' },
  uk_britannia: { name: 'Arthur Pendelton', specialty: 'Técnico' },
  ca_maple: { name: 'Jacques Bouchard', specialty: 'Técnico' },
};

export function resolvePromotionBusinessPersonality(
  lig: Pick<RivalPromotion, 'id' | 'philosophy' | 'businessPersonality'>
): PromotionBusinessPersonality {
  if (lig.businessPersonality && BUSINESS_PERSONALITY_PROFILES[lig.businessPersonality]) {
    return lig.businessPersonality;
  }
  const mapped = PROMOTION_BUSINESS_PERSONALITY_MAP[lig.id];
  if (mapped) return mapped;
  switch (lig.philosophy) {
    case 'Hegemonía Global':
      return 'Internacional';
    case 'Tradición y Máscaras':
      return 'Tradicional';
    case 'Strong Style y Dojo':
      return 'Deportiva';
    case 'Espectáculo y Ratings':
      return 'Entretenimiento';
    case 'Caos Hardcore':
      return 'Hardcore';
    case 'Cantera y Desarrollo':
      return 'Juvenil';
    case 'Catch Clásico':
    default:
      return 'Tradicional';
  }
}

export function getBusinessPersonalityProfile(
  lig: Pick<RivalPromotion, 'id' | 'philosophy' | 'businessPersonality'>
): BusinessPersonalityProfile {
  return BUSINESS_PERSONALITY_PROFILES[resolvePromotionBusinessPersonality(lig)];
}

function appendDecisionMemory(
  prev: RivalDecisionMemoryEntry[] | undefined,
  entry: RivalDecisionMemoryEntry
): RivalDecisionMemoryEntry[] {
  const list = prev ?? [];
  // Avoid exact contradictory/repetitive decision on same target within 6 weeks
  if (
    entry.targetId &&
    list.some((m) => m.kind === entry.kind && m.targetId === entry.targetId && entry.week - m.week < 6)
  ) {
    return list;
  }
  return [entry, ...list].slice(0, 10);
}

/**
 * Returns up to 2 rival companies actively interested in a given free agent.
 */
export function getFreeAgentCompetingInterest(
  agent: Wrestler,
  leagues: RivalPromotion[]
): { leagueId: string; leagueName: string; offerSalary: number }[] {
  const interested: { leagueId: string; leagueName: string; offerSalary: number; score: number }[] = [];
  const ovr = agent.ovr ?? Math.round((agent.skill + agent.popularity) / 2);

  for (const lig of leagues) {
    if (lig.status === 'cerrada' || lig.status === 'fusionada') continue;
    if (lig.budget < 145000) continue;
    if (agent.gender === 'F' && !lig.championships.some((c) => c.division === 'Femenina')) continue;

    const avgQuality = agent.skill * 0.5 + agent.popularity * 0.5;
    const fitsPhilosophy =
      (lig.philosophy === 'Hegemonía Global' && (avgQuality >= 74 || ovr >= 75)) ||
      (lig.philosophy === 'Espectáculo y Ratings' && agent.popularity >= 68) ||
      (lig.philosophy === 'Strong Style y Dojo' && (agent.style === 'Técnico' || agent.nationality === 'JP')) ||
      (lig.philosophy === 'Tradición y Máscaras' && (agent.nationality === 'MX' || agent.style === 'Aéreo')) ||
      (lig.philosophy === 'Caos Hardcore' && (agent.style === 'Brawler' || agent.style === 'Powerhouse')) ||
      (lig.philosophy === 'Cantera y Desarrollo' && agent.age <= 26) ||
      lig.roster.length < 17 ||
      (ovr >= 76 && lig.budget >= 260000) ||
      (lig.country === agent.nationality && ovr >= 71);

    if (fitsPhilosophy) {
      const prestigePremium = lig.prestige >= 82 ? 1.24 : lig.prestige >= 70 ? 1.14 : 1.06;
      const ovrPremium = ovr >= 77 ? 1.08 : 1.0;
      interested.push({
        leagueId: lig.id,
        leagueName: lig.name,
        offerSalary: Math.round((agent.salary * prestigePremium * ovrPremium) / 100) * 100,
        score: lig.prestige + (lig.country === agent.nationality ? 12 : 0) + (lig.roster.length < 16 ? 8 : 0),
      });
    }
  }
  return interested
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map(({ score: _s, ...rest }) => rest);
}

/**
 * Weekly autonomous simulation for all rival companies (safe across 10-20+ seasons):
 * balanced finances, aging, youth growth / veteran decline, unique academy rookies,
 * contract renewals, free-agent signings, title prestige & world rankings.
 */
export function simulateRivalEcosystemWeek(input: {
  leagues: RivalPromotion[];
  freeAgents: Wrestler[];
  retiredLegends: Wrestler[];
  excludeLegendIds?: Set<string>;
  playerCountry: CountryCode;
  counterProgramActive: boolean;
  isPPV: boolean;
  diffRivalBoost: number;
  week: number;
  yearTick: boolean;
}): {
  updatedLeagues: RivalPromotion[];
  updatedFreeAgents: Wrestler[];
  updatedLegends: Wrestler[];
  marketNews: string[];
  worldNewsItems: WorldNewsItem[];
} {
  let poolFreeAgents = input.freeAgents.map((w) => ({ ...w }));
  const updatedLegends = [...input.retiredLegends];
  const marketNews: string[] = [];
  const worldNewsItems: WorldNewsItem[] = [];

  const usedNames = new Set<string>([
    ...poolFreeAgents.map((w) => w.name.toLowerCase()),
    ...updatedLegends.map((w) => w.name.toLowerCase()),
    ...input.leagues.flatMap((l) => l.roster.map((w) => w.name.toLowerCase())),
  ]);
  const usedAliases = new Set<string>([
    ...poolFreeAgents.map((w) => w.alias.toLowerCase()),
    ...input.leagues.flatMap((l) => l.roster.map((w) => w.alias.toLowerCase())),
  ]);
  const usedFinishers = new Set<string>([
    ...poolFreeAgents.map((w) => w.finisher.toLowerCase()),
    ...input.leagues.flatMap((l) => l.roster.map((w) => w.finisher.toLowerCase())),
  ]);
  const usedBios = new Set<string>([
    ...poolFreeAgents.map((w) => w.bio.toLowerCase()),
    ...input.leagues.flatMap((l) => l.roster.map((w) => w.bio.toLowerCase())),
  ]);

  const scopeFor = (country: CountryCode): 'nacional' | 'internacional' =>
    country === input.playerCountry ? 'nacional' : 'internacional';

  const prevRankMap = new Map<string, number>();
  const prevLeaderLeague = [...input.leagues].sort((a, b) => a.globalRank - b.globalRank)[0];
  for (const l of input.leagues) {
    prevRankMap.set(l.id, l.globalRank);
  }

  const updatedLeagues: RivalPromotion[] = input.leagues.map((lig): RivalPromotion => {
    if (lig.status === 'cerrada' || lig.status === 'fusionada') {
      return lig;
    }
    const isDomestic = lig.country === input.playerCountry;
    const scope = scopeFor(lig.country);
    const counterPenalty = isDomestic && input.counterProgramActive ? -0.35 : 0;
    const hasWomensBelt = lig.championships.some((c) => c.division === 'Femenina');
    let oppNewsEmittedThisLeague = false;

    let leagueTeams = (lig.tagTeams ?? []).map((t) => ({ ...t }));
    const workingChampionships = lig.championships.map((ch) => ({
      ...ch,
      history: [...ch.history],
      reignHistory: [...ch.reignHistory],
    }));

    const bizPersonality = resolvePromotionBusinessPersonality(lig);
    const bizProfile = BUSINESS_PERSONALITY_PROFILES[bizPersonality];
    let decisionMemory: RivalDecisionMemoryEntry[] = [...(lig.decisionMemory ?? [])];
    const dynastyNotes: string[] = [...(lig.dynastyNotes ?? [])];
    const prevAcademy = lig.academyInfo;
    const trainerMeta = ACADEMY_TRAINERS[lig.id] ?? { name: 'Instructor Principal', specialty: 'Técnico' as WrestlingStyle };
    const academyInfo: RivalAcademyInfo = {
      level: prevAcademy?.level ?? lig.academyLevel ?? (bizPersonality === 'Juvenil' ? 3 : lig.prestige >= 75 ? 2 : 1),
      trainerName: prevAcademy?.trainerName ?? trainerMeta.name,
      specialty: prevAcademy?.specialty ?? trainerMeta.specialty,
      graduatesCount: prevAcademy?.graduatesCount ?? 0,
      recentGraduates: [...(prevAcademy?.recentGraduates ?? [])],
      history: [...(prevAcademy?.history ?? [])].slice(0, 8),
    };

    // 1. Snapshot prev OVR/Momentum & update aging, contracts, special legend returns, injuries & retirements
    const nextRoster: Wrestler[] = [];
    const departedIds: string[] = [];
    for (const orig of lig.roster) {
      const w = { ...orig };
      w.initialOvr = w.initialOvr ?? w.ovr;
      w.prevOvr = w.ovr;
      w.initialMomentum = w.initialMomentum ?? w.momentum;
      w.prevMomentum = w.momentum;

      // Return special retired legends after 2-week rival run
      if (w.specialReturnWeeks !== undefined) {
        w.specialReturnWeeks -= 1;
        if (w.specialReturnWeeks <= 0) {
          departedIds.push(w.id);
          updatedLegends.unshift({
            ...sanitizeDepartingWrestler(w),
            retired: true,
            activeLegend: undefined,
            specialReturnWeeks: undefined,
            ovr: calculateWrestlerOvr(w),
          });
          continue;
        }
      }

      if (w.injuredWeeks > 0) {
        w.injuredWeeks = Math.max(0, w.injuredWeeks - 1);
      }

      if (input.yearTick) {
        w.age += 1;
        w.bio = syncBioCurrentAge(w.bio, w.age);
        const capPot = w.potential ?? 84;
        const annual = getAnnualGrowthDelta({
          age: w.age,
          prestige: lig.prestige,
          academyLevel: academyInfo.level,
          currentOvr: w.ovr ?? 70,
          potential: capPot,
          isJuvenilFocus: bizPersonality === 'Juvenil',
        });
        if (annual.skill > 0 || annual.mic > 0 || annual.pop > 0) {
          w.skill = clamp(w.skill + annual.skill, 55, 95);
          w.mic = clamp(
            w.mic + (w.age > 26 ? (hashNum(`${w.id}_${input.week}`) % 2 === 0 ? annual.mic : 0) : annual.mic),
            50,
            95
          );
          w.popularity = clamp(w.popularity + annual.pop, 42, 95);
        } else if (w.age >= 35) {
          const drop = w.age >= 39 ? 2 : 1;
          w.skill = clamp(w.skill - drop, 58, 95);
          w.stamina = clamp(w.stamina - 2, 65, 100);
          w.popularity = clamp(w.popularity - (w.age >= 40 ? 1 : 0), 40, 95);
        }
      }

      w.contractWeeks = Math.max(0, w.contractWeeks - 1);
      if (w.contract) {
        w.contract = { ...w.contract, expiryWeek: input.week + w.contractWeeks };
      }

      if (!w.activeLegend && w.specialReturnWeeks === undefined && w.age >= w.retirementAge) {
        departedIds.push(w.id);
        const retiredBase: Wrestler = {
          ...sanitizeDepartingWrestler(w),
          factionId: null,
          retired: true,
          activeLegend: undefined,
          ovr: calculateWrestlerOvr(w),
        };
        const hofRes = inductToHallOfFameIfEligible(retiredBase, input.week, lig.name);
        updatedLegends.unshift(hofRes.wrestler);
        if (hofRes.newsItem) worldNewsItems.push(hofRes.newsItem);
        continue;
      }

      // Contract renewal decision when <= 4 weeks remain (bounded wage inflation <= ~3%/yr)
      if (w.specialReturnWeeks === undefined && w.contractWeeks <= 4) {
        const holdsTitle = Boolean((w.titlesHeld?.length ?? 0) > 0 || w.titleHeld);
        const wantsToRenew =
          w.psychology.loyalty >= 45 &&
          lig.budget > 110000 &&
          (w.tier === 'Estelar' || holdsTitle || engineRandom() < 0.72);

        if (wantsToRenew) {
          const shouldRaise =
            lig.budget >= 220000 &&
            (w.tier === 'Estelar' || holdsTitle) &&
            w.salary < 19000;
          const raise = shouldRaise ? bizProfile.wageRaiseCap : w.salary < 19000 ? 1.01 : 1.0;
          w.salary = clamp(Math.round((w.salary * raise) / 100) * 100, 2200, 24000);
          w.contractWeeks = 44 + (hashNum(w.id + input.week) % 24);
          if (w.contract) {
            w.contract.salary = w.salary;
            w.contract.expiryWeek = input.week + w.contractWeeks;
            w.contract.durationMonths = Math.round(w.contractWeeks / WEEKS_PER_MONTH);
          }
          decisionMemory = appendDecisionMemory(decisionMemory, {
            week: input.week,
            kind: 'renovacion',
            targetId: w.id,
            summary: `Renovó a ${w.name} (${bizPersonality})`,
          });
        } else if (w.contractWeeks <= 0) {
          departedIds.push(w.id);
          const freed = sanitizeDepartingWrestler(w);
          freed.originLeagueId = undefined;
          freed.originLeagueName = undefined;
          freed.contractWeeks = 12;
          freed.ovr = calculateWrestlerOvr(freed);
          poolFreeAgents.unshift(freed);
          marketNews.push(`${w.name} quedó libre tras finalizar su contrato con ${lig.name}.`);
          worldNewsItems.push({
            id: `wn_exp_${lig.id}_${w.id}_${input.week}`,
            week: input.week,
            leagueId: lig.id,
            leagueName: lig.name,
            country: lig.country,
            scope,
            category: 'fichaje',
            headline: `${w.name} queda libre tras dejar ${lig.name}`,
            detail: `No hubo acuerdo de renovación y el talento (OVR ${freed.ovr}) entra al mercado de agentes libres.`,
            wrestlerId: w.id,
            wrestlerName: w.name,
          });
          continue;
        }
      }

      // Emit market opportunity news when an intriguing rival talent approaches free agency or grows unhappy
      if (
        !oppNewsEmittedThisLeague &&
        w.specialReturnWeeks === undefined &&
        (w.ovr ?? 70) >= 73 &&
        (w.contractWeeks === 8 ||
          (w.psychology.careerSatisfaction <= 45 && input.week % 3 === 0))
      ) {
        oppNewsEmittedThisLeague = true;
        worldNewsItems.push({
          id: `wn_opp_${lig.id}_${w.id}_${input.week}`,
          week: input.week,
          leagueId: lig.id,
          leagueName: lig.name,
          country: lig.country,
          scope,
          category: 'oportunidad',
          headline:
            w.contractWeeks === 8
              ? `Oportunidad de precontrato: ${w.name} entra en recta final con ${lig.shortCode}`
              : `Malestar en ${lig.shortCode}: ${w.name} escucha ofertas de traspaso`,
          detail:
            w.contractWeeks === 8
              ? `${w.name} (OVR ${w.ovr}) entra en sus últimos 2 meses de vínculo con ${lig.name} y puede negociar sin costo de traspaso.`
              : `Con satisfacción de ${w.psychology.careerSatisfaction}% en ${lig.name}, la directiva está abierta a escuchar ofertas.`,
          wrestlerId: w.id,
          wrestlerName: w.name,
        });
      }

      w.ovr = calculateWrestlerOvr(w);
      w.potential = calculateWrestlerPotential({
        age: w.age,
        tier: w.tier,
        ovr: w.ovr,
        id: w.id,
      });
      nextRoster.push(w);
    }

    let cleanedAfterDepart = cleanupPromotionAfterDepartures({
      roster: nextRoster,
      tagTeams: leagueTeams,
      championships: workingChampionships,
      week: input.week,
      reasonLabel: 'baja en cartelera',
    });
    nextRoster.splice(0, nextRoster.length, ...cleanedAfterDepart.roster);
    leagueTeams = cleanedAfterDepart.tagTeams;
    workingChampionships.splice(0, workingChampionships.length, ...cleanedAfterDepart.championships);

    // 2. Rival AI Free Agent Signings & Special Legend Bookings (strategy & tier-aware)
    const strategy: 'expansion' | 'equilibrio' | 'austeridad' =
      lig.budget < 220000
        ? 'austeridad'
        : lig.budget >= 420000 || lig.philosophy === 'Hegemonía Global'
        ? 'expansion'
        : 'equilibrio';
    const rivalAcademyLvl = lig.academyLevel ?? (lig.philosophy === 'Cantera y Desarrollo' ? 3 : lig.prestige >= 75 ? 2 : 1);
    const rivalProdLvl = lig.productionLevel ?? (lig.prestige >= 78 ? 3 : lig.prestige >= 60 ? 2 : 1);

    const minRosterFloor = Math.max(14, lig.prestige >= 78 ? 20 : lig.prestige >= 58 ? 16 : 14);
    const needDepth = nextRoster.length < minRosterFloor;
    const womenCount = nextRoster.filter((w) => w.gender === 'F').length;
    const needsWomen = hasWomensBelt && womenCount < 4;
    const rosterCap = Math.min(40, lig.prestige >= 78 ? 31 : lig.prestige >= 58 ? 23 : 18);
    const splurgeRoll =
      (strategy === 'expansion' ? 0.44 : strategy === 'austeridad' ? 0.14 : 0.32) *
      bizProfile.spendMultiplier;
    const canSplurge =
      lig.budget > 260000 &&
      nextRoster.length < rosterCap &&
      engineRandom() < (input.isPPV ? splurgeRoll + 0.16 : splurgeRoll);

    if ((needDepth || needsWomen || canSplurge) && poolFreeAgents.length > 0 && lig.budget > 145000) {
      const sortedEligibleIndices = poolFreeAgents
        .map((fa, idx) => ({ fa, idx }))
        .filter(({ fa }) => {
          if (!fa.activeLegend && fa.age >= fa.retirementAge) return false;
          if (needsWomen) return fa.gender === 'F';
          if (!hasWomensBelt && fa.gender === 'F') return false;
          // Avoid re-signing someone just let go / rejected in decision memory
          if (decisionMemory.some((m) => m.targetId === fa.id && input.week - m.week < 12 && m.kind === 'despido')) {
            return false;
          }
          return fa.signingBonus + 48000 <= lig.budget;
        })
        .sort((a, b) => {
          const ageFitA = a.fa.age >= bizProfile.targetAgeMin && a.fa.age <= bizProfile.targetAgeMax ? 4 : 0;
          const ageFitB = b.fa.age >= bizProfile.targetAgeMin && b.fa.age <= bizProfile.targetAgeMax ? 4 : 0;
          const styleFitA = bizProfile.preferredStyles.includes(a.fa.style) ? 3 : 0;
          const styleFitB = bizProfile.preferredStyles.includes(b.fa.style) ? 3 : 0;
          const scoreA =
            (a.fa.ovr ?? 70) +
            (a.fa.nationality === lig.country ? 4 : 0) +
            ageFitA +
            styleFitA +
            (a.fa.age <= 25 ? bizProfile.youthPushBias : 0);
          const scoreB =
            (b.fa.ovr ?? 70) +
            (b.fa.nationality === lig.country ? 4 : 0) +
            ageFitB +
            styleFitB +
            (b.fa.age <= 25 ? bizProfile.youthPushBias : 0);
          return scoreB - scoreA;
        });

      const bestPick = sortedEligibleIndices.find(({ fa }) => {
        if (fa.signingBonus + 48000 > lig.budget) return false;
        const aiInterest = computeContractInterest(
          fa,
          {
            weeklySalary: fa.salary,
            signingBonus: fa.signingBonus,
            durationMonths: 9,
            promisedPosition: (fa.ovr ?? 70) >= 78 ? 'Estelar' : (fa.ovr ?? 70) >= 72 ? 'Co-Estelar' : 'Media Cartelera',
            promisedTitleShot: (fa.ovr ?? 70) >= 79,
            winBonus: Math.round(fa.salary * 0.16),
            clauses: [],
            datesPerMonth: fa.age >= 34 ? 3 : 4,
          },
          {
            targetCountry: lig.country,
            targetPrestige: lig.prestige,
            isRenewal: false,
            isFreeAgent: true,
          }
        );
        if (!needsWomen && !needDepth && aiInterest.interest < 42) return false;
        if (needsWomen || needDepth) return true;
        if (lig.philosophy === 'Hegemonía Global') return (fa.ovr ?? 70) >= 74 || fa.skill >= 76;
        if (lig.philosophy === 'Tradición y Máscaras') return fa.nationality === 'MX' || fa.style === 'Aéreo' || (fa.ovr ?? 70) >= 73;
        if (lig.philosophy === 'Strong Style y Dojo') return fa.nationality === 'JP' || fa.style === 'Técnico' || (fa.ovr ?? 70) >= 73;
        return (fa.ovr ?? 70) >= 72;
      });

      if (bestPick) {
        const { idx: candidateIdx, fa: picked } = bestPick;
        const signCost = picked.signingBonus;
        if (lig.budget >= signCost + 48000) {
          poolFreeAgents.splice(candidateIdx, 1);
          const signed: Wrestler = recordCompanyTransferStint(
            {
              ...ensureWrestlerCareerData(picked, lig.id, lig.name, input.week),
              initialOvr: picked.initialOvr ?? picked.ovr,
              prevOvr: picked.ovr,
              initialMomentum: picked.initialMomentum ?? picked.momentum,
              prevMomentum: picked.momentum,
              titleHeld: null,
              titlesHeld: [],
              factionId: null,
              currentPromotionId: lig.id,
              tagTeamId: null,
              originLeagueId: undefined,
              originLeagueName: undefined,
              contractWeeks: 36,
              contract: {
                ...picked.contract,
                signedWeek: input.week,
                durationMonths: 9,
                expiryWeek: input.week + 36,
                renewalStatus: 'aceptada',
              },
            },
            {
              week: input.week,
              newPromotionId: lig.id,
              newPromotionName: lig.name,
              type: 'traspaso',
              exitReason: `Contratado como agente libre por ${lig.name}`,
            }
          );
          nextRoster.push(signed);
          lig.budget -= signCost;
          marketNews.push(`${lig.name} fichó al agente libre ${signed.name}.`);
          const signOvr = signed.ovr ?? 72;
          const isBigSigning = signOvr >= 78 || signCost >= 120000;
          worldNewsItems.push({
            id: `wn_sign_${lig.id}_${signed.id}_${input.week}`,
            week: input.week,
            leagueId: lig.id,
            leagueName: lig.name,
            country: lig.country,
            scope,
            category: 'fichaje',
            headline: isBigSigning
              ? `¡Bombazo de mercado! ${lig.name} ficha a ${signed.name}`
              : `${lig.name} ficha al agente libre ${signed.name}`,
            detail: `La promotora de ${lig.city} se impuso en el mercado y firmó al talento (OVR ${signOvr}) por ${signed.contract.durationMonths} meses.`,
            wrestlerId: signed.id,
            wrestlerName: signed.name,
            virality: isBigSigning ? 78 : 44,
            viralTag: isBigSigning ? 'EXCLUSIVA' : undefined,
            eventKind: isBigSigning ? 'traspaso_bomba' : undefined,
          });
        }
      }
    }

    // 2b. Wealthy/prestigious rival promotions also compete to book Retired Legends for PPV/marquee specials
    const alreadyHasLegendReturn = nextRoster.some((w) => w.specialReturnWeeks !== undefined);
    const legendBookChance = input.isPPV ? 0.24 : 0.08;
    if (
      !alreadyHasLegendReturn &&
      updatedLegends.length > 0 &&
      lig.prestige >= 58 &&
      lig.budget >= 250000 &&
      engineRandom() < legendBookChance
    ) {
      const legIdx = updatedLegends.findIndex(
        (l) =>
          !l.hallOfFame &&
          !input.excludeLegendIds?.has(l.id) &&
          (l.nationality === lig.country || l.popularity >= 85)
      );
      const pickedIdx =
        legIdx >= 0
          ? legIdx
          : updatedLegends.findIndex((l) => !l.hallOfFame && !input.excludeLegendIds?.has(l.id));
      const leg = pickedIdx >= 0 ? updatedLegends[pickedIdx] : undefined;
      const legFee = leg ? Math.round(leg.signingBonus * 0.7) : 0;
      if (leg && !nextRoster.some((x) => x.id === leg.id) && lig.budget >= legFee + 95000) {
        updatedLegends.splice(pickedIdx, 1);
        lig.budget -= legFee;
        nextRoster.unshift({
          ...leg,
          retired: false,
          activeLegend: true,
          specialReturnWeeks: 2,
          contractWeeks: 2,
          stamina: 95,
          titleHeld: null,
          titlesHeld: [],
          tagTeamId: null,
          currentPromotionId: lig.id,
        });
        marketNews.push(`¡Regreso de impacto! ${lig.name} contrató a la leyenda ${leg.name} por 2 semanas.`);
        worldNewsItems.push({
          id: `wn_leg_${lig.id}_${leg.id}_${input.week}`,
          week: input.week,
          leagueId: lig.id,
          leagueName: lig.name,
          country: lig.country,
          scope,
          category: 'fichaje',
          headline: `${lig.name} sorprende firmando el regreso de ${leg.name}`,
          detail: `La promotora cerró un caché de $${legFee.toLocaleString('es-ES')} para traer de vuelta al ícono histórico por dos funciones.`,
          wrestlerId: leg.id,
          wrestlerName: leg.name,
        });
      }
    }

    // 3. Safeguard Youth Call-up with unique names/bios/avatars & dynasty lineage (strict 14+ roster floor)
    while (nextRoster.length < 14) {
      const rookieId = `${lig.id}_acad_${input.week}_${nextRoster.length}`;
      const styles: WrestlingStyle[] = ['Técnico', 'Aéreo', 'Brawler', 'Powerhouse', 'Showman'];
      const h = hashNum(rookieId);
      const liveWomenCount = nextRoster.filter((w) => w.gender === 'F').length;
      const isFemale = hasWomensBelt && liveWomenCount < 4;
      const gender = isFemale ? 'F' : 'M';
      const style =
        bizProfile.preferredStyles[h % bizProfile.preferredStyles.length] ??
        styles[h % styles.length];
      const alignment = h % 2 === 0 ? 'Face' : 'Heel';
      const rookieName = pickUniqueName(lig.country, gender, rookieId, usedNames);
      const rookieAlias = pickUniqueAlias({
        country: lig.country,
        gender,
        style,
        seed: rookieId,
        usedAliases,
      });
      const rookieFinisher = pickUniqueFinisher({
        country: lig.country,
        style,
        seed: rookieId,
        usedFinishers,
      });
      const dynastyLegend =
        updatedLegends.length > 0 && h % 5 === 0
          ? updatedLegends[h % updatedLegends.length]
          : undefined;
      const baseBio = buildUniqueBiography({
        id: rookieId,
        name: rookieName,
        alias: rookieAlias,
        gender,
        age: 19 + (h % 4),
        nationality: lig.country,
        style,
        alignment,
        personality: 'Temerario Carismático',
        finisher: rookieFinisher,
        promotionName: lig.name,
        tier: 'Promesa',
        masked: lig.country === 'MX' && style === 'Aéreo',
        usedBios,
      });
      const rookieBio = dynastyLegend
        ? `${baseBio} Discípulo directo del linaje de ${dynastyLegend.name}.`
        : baseBio;
      if (dynastyLegend) {
        dynastyNotes.unshift(
          `T${Math.ceil(input.week / 48)}: ${rookieName} debuta ligado al legado de ${dynastyLegend.name}.`
        );
        decisionMemory = appendDecisionMemory(decisionMemory, {
          week: input.week,
          kind: 'dinastia',
          targetId: rookieId,
          summary: `Debut dinástico de ${rookieName} (${dynastyLegend.name})`,
        });
      }
      academyInfo.graduatesCount += 1;
      academyInfo.recentGraduates = [rookieName, ...academyInfo.recentGraduates].slice(0, 5);
      const rookie = createCompleteWrestler({
        id: rookieId,
        name: rookieName,
        alias: rookieAlias,
        bio: rookieBio,
        age: 19 + (h % 4),
        gender,
        nationality: lig.country,
        personality: 'Temerario Carismático',
        style,
        alignment,
        tier: 'Promesa',
        skill: 67 + (h % 7) + Math.max(0, academyInfo.level - 1),
        mic: 64 + (h % 10),
        charisma: 66 + (h % 10),
        popularity: 48 + (h % 12),
        salary: 2800 + (h % 5) * 100,
        finisher: rookieFinisher,
        accentColor: pickCharacterGearColor(rookieId),
        currentPromotionId: lig.id,
        currentWeek: input.week,
      });
      nextRoster.push(rookie);
      if (dynastyLegend || rookie.skill >= 72 || rookie.age <= 20) {
        const rookieVirality = dynastyLegend ? 84 : rookie.skill >= 74 ? 76 : 68;
        worldNewsItems.push({
          id: `wn_star_${lig.id}_${rookie.id}_${input.week}`,
          week: input.week,
          leagueId: lig.id,
          leagueName: lig.name,
          country: lig.country,
          scope,
          category: 'oportunidad',
          headline: dynastyLegend
            ? `¡Heredero del ring! ${rookieName} debuta en ${lig.shortCode} con el legado de ${dynastyLegend.name}`
            : `¡Nace una estrella en ${lig.shortCode}! ${rookieName} deslumbra con ${rookie.age} años`,
          detail: `${lig.name} descubre a un fenómeno en su academia (Lucha ${rookie.skill} · OVR ${rookie.ovr ?? 69}). Los ojeadores ya siguen su explosión.`,
          wrestlerId: rookie.id,
          wrestlerName: rookie.name,
          virality: rookieVirality,
          viralTag: 'EXCLUSIVA',
          eventKind: 'estrella_revelacion',
        });
      }
    }

    // 4. Individual Parallel Weekly 3-Match Card Simulation for This Rival Company
    const showName = input.isPPV
      ? pickMegaEventName(lig.shortCode, lig.name, input.week, lig.country)
      : `${lig.shortCode} Live · Sem. ${input.week}`;
    const usedIdsThisCard = new Set<string>();
    const matchRatings: number[] = [];
    const matchHighlights: string[] = [];
    let mainEventSummary = `${lig.name} — Cartelera semanal en ${lig.city}`;

    const updatedChampionships = workingChampionships.map((ch) => ({
      ...ch,
      history: [...ch.history],
      reignHistory: [...ch.reignHistory],
    }));

    const pickOpponentFor = (anchor: Wrestler): Wrestler | undefined => {
      const candidates = nextRoster.filter(
        (w) =>
          w.id !== anchor.id &&
          !usedIdsThisCard.has(w.id) &&
          w.gender === anchor.gender &&
          (w.injuredWeeks ?? 0) === 0
      );
      if (candidates.length === 0) return undefined;
      // Prefer opposite alignment, similar OVR, and healthy non-exhausted talent
      candidates.sort((a, b) => {
        const alignA = a.alignment !== anchor.alignment ? -8 : 0;
        const alignB = b.alignment !== anchor.alignment ? -8 : 0;
        const fatigueA = getDeepFatiguePenalty(a).isExhausted ? 14 : (a.accumulatedFatigue ?? 0) >= 65 ? 6 : 0;
        const fatigueB = getDeepFatiguePenalty(b).isExhausted ? 14 : (b.accumulatedFatigue ?? 0) >= 65 ? 6 : 0;
        const diffA = Math.abs((a.ovr ?? 74) - (anchor.ovr ?? 74)) + alignA + fatigueA;
        const diffB = Math.abs((b.ovr ?? 74) - (anchor.ovr ?? 74)) + alignB + fatigueB;
        return diffA - diffB;
      });
      const poolSlice = candidates.slice(0, Math.min(3, candidates.length));
      return poolSlice[Math.floor(engineRandom() * poolSlice.length)];
    };

    const pickTagPartnerFor = (
      leader: Wrestler,
      preferredPartnerId?: string | null
    ): Wrestler | undefined => {
      if (preferredPartnerId) {
        const preferred = nextRoster.find(
          (w) =>
            w.id === preferredPartnerId &&
            w.id !== leader.id &&
            !usedIdsThisCard.has(w.id) &&
            (w.injuredWeeks ?? 0) === 0
        );
        if (preferred) return preferred;
      }
      if (leader.tagTeamId) {
        const team = leagueTeams.find((t) => t.id === leader.tagTeamId);
        const mateId = team?.memberIds.find((id) => id !== leader.id);
        if (mateId) {
          const mate = nextRoster.find(
            (w) =>
              w.id === mateId &&
              !usedIdsThisCard.has(w.id) &&
              w.gender === leader.gender &&
              (w.injuredWeeks ?? 0) === 0
          );
          if (mate) return mate;
        }
      }
      return (
        nextRoster.find(
          (w) =>
            w.id !== leader.id &&
            !usedIdsThisCard.has(w.id) &&
            w.gender === leader.gender &&
            w.alignment === leader.alignment &&
            (w.injuredWeeks ?? 0) === 0
        ) ??
        nextRoster.find(
          (w) =>
            w.id !== leader.id &&
            !usedIdsThisCard.has(w.id) &&
            w.gender === leader.gender &&
            (w.injuredWeeks ?? 0) === 0
        )
      );
    };

    const simulateRivalBout = (
      wA: Wrestler,
      wB: Wrestler,
      beltIdx: number | null,
      isMainEvent: boolean
    ) => {
      usedIdsThisCard.add(wA.id);
      usedIdsThisCard.add(wB.id);

      const belt = beltIdx !== null ? updatedChampionships[beltIdx] : undefined;
      const isTagBelt = belt?.division === 'Parejas';
      const wAPartner = isTagBelt
        ? pickTagPartnerFor(
            wA,
            belt?.holderId === wA.id
              ? belt.holderPartnerId
              : belt?.holderPartnerId === wA.id
              ? belt.holderId
              : null
          )
        : undefined;
      if (wAPartner) usedIdsThisCard.add(wAPartner.id);
      const wBPartner = isTagBelt
        ? pickTagPartnerFor(
            wB,
            belt?.holderId === wB.id
              ? belt.holderPartnerId
              : belt?.holderPartnerId === wB.id
              ? belt.holderId
              : null
          )
        : undefined;
      if (wBPartner) usedIdsThisCard.add(wBPartner.id);

      const isTitleMatch = Boolean(
        belt &&
          (isTagBelt
            ? Boolean(wAPartner && wBPartner && wA.gender === wB.gender) &&
              (!belt.holderId ||
                (belt.holderPartnerId
                  ? (belt.holderId === wA.id && belt.holderPartnerId === wAPartner?.id) ||
                    (belt.holderPartnerId === wA.id && belt.holderId === wAPartner?.id) ||
                    (belt.holderId === wB.id && belt.holderPartnerId === wBPartner?.id) ||
                    (belt.holderPartnerId === wB.id && belt.holderId === wBPartner?.id)
                  : belt.holderId === wA.id || belt.holderId === wB.id))
            : (belt.holderId === wA.id || belt.holderId === wB.id || !belt.holderId) &&
              (belt.division === 'Abierto'
                ? wA.gender === wB.gender
                : wA.gender === (belt.division === 'Femenina' ? 'F' : 'M') &&
                  wB.gender === (belt.division === 'Femenina' ? 'F' : 'M')))
      );

      const scoreA =
        (wA.ovr ?? 74) * 0.6 + wA.momentum * 0.25 + engineRandom() * 14;
      const scoreB =
        (wB.ovr ?? 74) * 0.6 + wB.momentum * 0.25 + engineRandom() * 14;

      let winner = scoreA >= scoreB ? wA : wB;
      let loser = winner.id === wA.id ? wB : wA;
      let winnerPartner = winner.id === wA.id ? wAPartner : wBPartner;
      let loserPartner = winner.id === wA.id ? wBPartner : wAPartner;

      // Apply hot-potato protection if a reigning champ would lose too early
      if (isTitleMatch && belt && belt.holderId) {
        const reignLength = Math.max(0, input.week - belt.wonWeek);
        const allowTitleChange = reignLength >= 4 && engineRandom() < (input.isPPV ? 0.42 : 0.22);
        const winnerIsReigning =
          winner.id === belt.holderId || (isTagBelt && winner.id === belt.holderPartnerId);
        if (!winnerIsReigning && !allowTitleChange) {
          const holderSide = winner.id === wA.id ? wB : wA;
          const challengerSide = winner;
          winner = holderSide;
          loser = challengerSide;
          winnerPartner = winner.id === wA.id ? wAPartner : wBPartner;
          loserPartner = winner.id === wA.id ? wBPartner : wAPartner;
        }
      }

      const avgPairPower =
        ((wA.skill * 0.55 + wA.popularity * 0.45) + (wB.skill * 0.55 + wB.popularity * 0.45)) / 2;
      const alignBonus = wA.alignment !== wB.alignment ? 0.22 : 0.05;
      const titleBonus = isTitleMatch ? 0.24 : 0;
      const boutVariance = (engineRandom() - 0.45) * 0.52;
      const boutStars = Number(
        clamp(
          avgPairPower / 24.4 + alignBonus + titleBonus + (isMainEvent ? 0.14 : 0) + boutVariance + input.diffRivalBoost,
          1.75,
          4.9
        ).toFixed(2)
      );
      matchRatings.push(boutStars);

      winner.wins += 1;
      winner.satisfactionLog = { ...winner.satisfactionLog, consecutiveLosses: 0 };
      winner.momentum = clamp(winner.momentum + (boutStars >= 3.8 ? 5 : 3), 35, 97);
      winner.popularity = clamp(winner.popularity + (isMainEvent || boutStars >= 3.9 ? 2 : 1), 35, 96);
      const winGrowthChance = getPostMatchGrowthChance({
        prestige: lig.prestige,
        trainingLevel: lig.academyLevel ?? 1,
        academyLevel: lig.academyLevel ?? 1,
        age: winner.age,
        currentOvr: winner.ovr ?? 70,
        potential: winner.potential ?? 86,
        starRating: boutStars,
        isWinner: true,
        isMainEvent,
        opponentHigherOvr: (loser.ovr ?? 70) >= (winner.ovr ?? 70) + 2,
      });
      if (winGrowthChance > 0 && engineRandom() < winGrowthChance) {
        winner.skill = clamp(winner.skill + 1, 58, 95);
      }
      if (winnerPartner) {
        winnerPartner.wins += 1;
        winnerPartner.satisfactionLog = { ...winnerPartner.satisfactionLog, consecutiveLosses: 0 };
        winnerPartner.momentum = clamp(winnerPartner.momentum + (boutStars >= 3.8 ? 4 : 2), 35, 97);
      }

      loser.losses += 1;
      if (loserPartner) loserPartner.losses += 1;
      const loserStreak = (loser.satisfactionLog?.consecutiveLosses ?? 0) + 1;
      loser.satisfactionLog = { ...loser.satisfactionLog, consecutiveLosses: loserStreak };
      if (boutStars >= 3.95) {
        loser.popularity = clamp(loser.popularity + 2, 35, 97);
        loser.momentum = clamp(loser.momentum + 2, 32, 97);
        const loseGrowthChance = getPostMatchGrowthChance({
          prestige: lig.prestige,
          trainingLevel: lig.academyLevel ?? 1,
          academyLevel: lig.academyLevel ?? 1,
          age: loser.age,
          currentOvr: loser.ovr ?? 70,
          potential: loser.potential ?? 90,
          starRating: boutStars,
          isWinner: false,
          isMainEvent,
          opponentHigherOvr: (winner.ovr ?? 70) >= (loser.ovr ?? 70) + 2,
        });
        if (loseGrowthChance > 0 && engineRandom() < loseGrowthChance) {
          loser.skill = clamp(loser.skill + 1, 58, 95);
        }
      } else if (boutStars >= 3.35) {
        loser.popularity = clamp(loser.popularity + 1, 35, 96);
      } else if (boutStars < 2.65 && loserStreak >= 3) {
        loser.popularity = clamp(loser.popularity - (loserStreak >= 4 ? 3 : 2), 28, 96);
        loser.momentum = clamp(loser.momentum - (loserStreak >= 4 ? 7 : 5), 24, 95);
        if (loserStreak >= 4 && loser.skill > 58) {
          loser.skill = clamp(loser.skill - 1, 56, 95);
        }
      } else if (boutStars < 2.65) {
        loser.popularity = clamp(loser.popularity - 1, 30, 96);
        loser.momentum = clamp(loser.momentum - 2, 30, 95);
      } else if (loserStreak >= 3) {
        loser.momentum = clamp(loser.momentum - 2, 30, 95);
      }

      // Realistic occasional injury on rival shows
      if (
        (loser.injuredWeeks ?? 0) === 0 &&
        loser.specialReturnWeeks === undefined &&
        engineRandom() < (input.isPPV ? 0.065 : 0.035)
      ) {
        loser.injuredWeeks = engineRandom() < 0.35 ? 2 : 1;
        const isMajorInj = loser.tier === 'Estelar' || loser.injuredWeeks >= 2;
        worldNewsItems.push({
          id: `wn_inj_${lig.id}_${loser.id}_${input.week}`,
          week: input.week,
          leagueId: lig.id,
          leagueName: lig.name,
          country: lig.country,
          scope,
          category: 'lesion',
          headline: isMajorInj
            ? `¡Alarma en ${lig.shortCode}! La figura ${loser.name} cae lesionada (${loser.injuredWeeks} sem.)`
            : `Parte médico en ${lig.shortCode}: ${loser.name} sufre baja de ${loser.injuredWeeks} sem.`,
          detail: `Durante su combate ante ${winner.name} en ${lig.city}, ${loser.name} sufrió una sobrecarga y descansará ${loser.injuredWeeks} semana${loser.injuredWeeks > 1 ? 's' : ''}.`,
          wrestlerId: loser.id,
          wrestlerName: loser.name,
          virality: isMajorInj ? 69 : 36,
          viralTag: isMajorInj ? 'ÚLTIMA HORA' : undefined,
        });
      }

      let tag = '';
      if (isTitleMatch && belt) {
        const reigningTeamParticipated = Boolean(
          belt.holderId &&
            (isTagBelt && belt.holderPartnerId
              ? (belt.holderId === wA.id && belt.holderPartnerId === wAPartner?.id) ||
                (belt.holderPartnerId === wA.id && belt.holderId === wAPartner?.id) ||
                (belt.holderId === wB.id && belt.holderPartnerId === wBPartner?.id) ||
                (belt.holderPartnerId === wB.id && belt.holderId === wBPartner?.id)
              : belt.holderId === wA.id || belt.holderId === wB.id)
        );
        const winnerAlreadyReigns =
          belt.holderId === winner.id || (isTagBelt && belt.holderPartnerId === winner.id);
        if (!belt.holderId || (reigningTeamParticipated && !winnerAlreadyReigns)) {
          const finalPartner = isTagBelt ? winnerPartner : undefined;
          const championDisplay = finalPartner
            ? `${winner.name} & ${finalPartner.name}`
            : winner.name;
          const prevHolderName = loserPartner ? `${loser.name} & ${loserPartner.name}` : loser.name;
          const prevReignWeeks = Math.max(0, input.week - (belt.wonWeek ?? input.week));
          const prevDefenses = belt.defenses ?? 0;
          const isWorldBelt = belt.tier === 'principal';
          const isLongReignEnd = Boolean(belt.holderId) && (prevReignWeeks >= 12 || prevDefenses >= 3);
          const isMajorUpset = Boolean(belt.holderId) && (loser.ovr ?? 74) >= (winner.ovr ?? 70) + 5;
          if (belt.reignHistory[0]) belt.reignHistory[0].lostWeek = input.week;
          belt.holderId = winner.id;
          belt.holderPartnerId = isTagBelt ? finalPartner?.id ?? null : null;
          belt.wonWeek = input.week;
          belt.lastDefendedWeek = input.week;
          belt.defenses = 0;
          belt.prestige = clamp((belt.prestige ?? 70) + (input.isPPV ? 1 : 0), 25, 100);
          belt.history.unshift(`${championDisplay} (Sem. ${input.week})`);
          belt.reignHistory.unshift({
            championId: winner.id,
            championName: winner.name,
            partnerName: finalPartner?.name,
            wonWeek: input.week,
            defenses: 0,
          });
          tag = ` [Nuevo ${belt.name}]`;
          marketNews.push(`¡Cambio titular en ${lig.name}! ${championDisplay} ganó el ${belt.name}.`);

          const headline = isMajorUpset
            ? `¡Batacazo histórico en ${lig.shortCode}! ${championDisplay} destrona a ${prevHolderName}`
            : isLongReignEnd
            ? `¡Fin de una era en ${lig.name}! Cae ${prevHolderName} tras ${prevDefenses} defensas`
            : isWorldBelt
            ? `¡Nuevo campeón mundial en ${lig.shortCode}! ${championDisplay} conquista el ${belt.name}`
            : `Cambio titular en ${lig.shortCode}: ${championDisplay} gana el ${belt.name}`;
          const beltVirality = isMajorUpset ? 92 : isLongReignEnd ? 90 : isWorldBelt ? 82 : 48;

          worldNewsItems.push({
            id: `wn_belt_${lig.id}_${belt.id}_${input.week}`,
            week: input.week,
            leagueId: lig.id,
            leagueName: lig.name,
            country: lig.country,
            scope,
            category: 'campeonato',
            headline,
            detail: `${championDisplay} arrebató el ${belt.name} a ${prevHolderName}${prevReignWeeks > 0 ? ` (reinado de ${prevReignWeeks} sem. y ${prevDefenses} def.)` : ''} en un duelo de ${boutStars.toFixed(1)}★ ante ${lig.city}.`,
            wrestlerId: winner.id,
            wrestlerName: championDisplay,
            virality: beltVirality,
            viralTag: beltVirality >= 86 ? 'BOMBAZO' : beltVirality >= 65 ? 'VIRAL' : undefined,
            eventKind: isMajorUpset ? 'sorpresa_mundial' : isLongReignEnd ? 'fin_reinado' : undefined,
          });
        } else if (reigningTeamParticipated && winnerAlreadyReigns) {
          belt.defenses += 1;
          belt.lastDefendedWeek = input.week;
          belt.prestige = clamp((belt.prestige ?? 70) + (belt.defenses % 3 === 0 ? 1 : 0), 25, 100);
          if (belt.reignHistory[0]) belt.reignHistory[0].defenses = belt.defenses;
          tag = ` [Retiene ${belt.name}]`;
        }
      }

      const titleWonByWinner = Boolean(isTitleMatch && belt && tag.startsWith(' [Nuevo'));
      const titleDefendedByWinner = Boolean(isTitleMatch && belt && tag.startsWith(' [Retiene'));
      const matchLabel = `${isTagBelt && isTitleMatch ? 'Parejas' : '1v1'}: ${winner.name} vs ${loser.name}`;

      const updatedWinnerCareer = recordWrestlerMatchCareer(winner, {
        week: input.week,
        promotionId: lig.id,
        promotionName: lig.name,
        won: true,
        starRating: boutStars,
        matchTitle: matchLabel,
        isMainEvent,
        isPPV: input.isPPV,
        wonTitleName: titleWonByWinner ? belt?.name : undefined,
        defendedTitleName: titleDefendedByWinner ? belt?.name : undefined,
      });
      winner.careerStats = updatedWinnerCareer.careerStats;
      winner.careerMilestones = updatedWinnerCareer.careerMilestones;
      winner.companyStints = updatedWinnerCareer.companyStints;

      const updatedLoserCareer = recordWrestlerMatchCareer(loser, {
        week: input.week,
        promotionId: lig.id,
        promotionName: lig.name,
        won: false,
        starRating: boutStars,
        matchTitle: matchLabel,
        isMainEvent,
        isPPV: input.isPPV,
      });
      loser.careerStats = updatedLoserCareer.careerStats;
      loser.careerMilestones = updatedLoserCareer.careerMilestones;
      loser.companyStints = updatedLoserCareer.companyStints;

      const winnerMatchEntry: MatchHistoryEntry = {
        week: input.week,
        showName,
        promotionName: lig.name,
        matchType: isTagBelt && isTitleMatch ? 'Combate en Parejas' : 'Normal 1v1',
        opponentNames: [loser.name],
        won: true,
        starRating: boutStars,
        titleChanged: titleWonByWinner,
      };
      const loserMatchEntry: MatchHistoryEntry = {
        week: input.week,
        showName,
        promotionName: lig.name,
        matchType: isTagBelt && isTitleMatch ? 'Combate en Parejas' : 'Normal 1v1',
        opponentNames: [winner.name],
        won: false,
        starRating: boutStars,
        titleChanged: false,
      };
      winner.recentMatches = [winnerMatchEntry, ...(winner.recentMatches ?? [])].slice(0, 8);
      loser.recentMatches = [loserMatchEntry, ...(loser.recentMatches ?? [])].slice(0, 8);

      const summaryLine = `${isMainEvent ? 'Estelar' : 'Cartelera'}: ${winner.name} venció a ${loser.name} (${boutStars.toFixed(1)}★)${tag}`;
      matchHighlights.push(summaryLine);
      if (isMainEvent) {
        mainEventSummary = `${winner.name} venció a ${loser.name} (${boutStars.toFixed(1)}★)${tag}`;
      }
    };

    // Match 3 (Main Event): feature primary title or top star (guarantee defense gap <= 6-8 weeks)
    const primaryBeltIdx = updatedChampionships.length > 0 ? 0 : null;
    const primaryBelt = primaryBeltIdx !== null ? updatedChampionships[primaryBeltIdx] : undefined;
    const primaryGap = primaryBelt
      ? Math.max(0, input.week - (primaryBelt.lastDefendedWeek ?? primaryBelt.wonWeek ?? 1))
      : 0;
    const meAnchor =
      (primaryBelt?.holderId ? nextRoster.find((w) => w.id === primaryBelt.holderId) : undefined) ??
      [...nextRoster].sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70))[0];
    if (meAnchor) {
      const meOpp = pickOpponentFor(meAnchor);
      if (meOpp) {
        const shouldDefendMain = Boolean(
          primaryBelt &&
            (!primaryBelt.holderId || input.isPPV || primaryGap >= 6 || engineRandom() < 0.45)
        );
        simulateRivalBout(meAnchor, meOpp, shouldDefendMain ? primaryBeltIdx : null, true);
      }
    }

    // Match 2 (Co-Main): prioritize the secondary/women's/tag belt longest overdue for a defense!
    let secBeltIdx: number | null = null;
    let maxSecGap = -1;
    for (let i = 1; i < updatedChampionships.length; i++) {
      const ch = updatedChampionships[i];
      const gap = !ch.holderId
        ? 999
        : Math.max(0, input.week - (ch.lastDefendedWeek ?? ch.wonWeek ?? 1));
      if (gap > maxSecGap) {
        maxSecGap = gap;
        secBeltIdx = i;
      }
    }
    const secBelt = secBeltIdx !== null ? updatedChampionships[secBeltIdx] : undefined;
    const coPool = nextRoster.filter((w) => !usedIdsThisCard.has(w.id));
    const healthyCoPool = coPool.filter((w) => !getDeepFatiguePenalty(w).isExhausted);
    const preferredCoPool = healthyCoPool.length >= 2 ? healthyCoPool : coPool;
    const coAnchor =
      (secBelt?.holderId
        ? coPool.find((w) => w.id === secBelt.holderId && !getDeepFatiguePenalty(w).isExhausted) ??
          (maxSecGap >= 5 || input.isPPV ? coPool.find((w) => w.id === secBelt.holderId) : undefined)
        : secBelt?.division === 'Femenina'
        ? preferredCoPool.find((w) => w.gender === 'F')
        : undefined) ?? preferredCoPool[0];
    if (coAnchor) {
      const coOpp = pickOpponentFor(coAnchor);
      if (coOpp) {
        const shouldDefendSec = Boolean(
          secBelt &&
            (!secBelt.holderId || input.isPPV || maxSecGap >= 5 || engineRandom() < 0.5)
        );
        simulateRivalBout(coAnchor, coOpp, shouldDefendSec ? secBeltIdx : null, false);
      }
    }

    // Match 1 (Opener): rising talent showcase OR overdue tertiary belt defense
    let openerBeltIdx: number | null = null;
    if (updatedChampionships.length > 2) {
      let bestOpenGap = -1;
      for (let i = 1; i < updatedChampionships.length; i++) {
        if (i === secBeltIdx) continue;
        const ch = updatedChampionships[i];
        const gap = Math.max(0, input.week - (ch.lastDefendedWeek ?? ch.wonWeek ?? 1));
        if (gap >= 8 && gap > bestOpenGap) {
          bestOpenGap = gap;
          openerBeltIdx = i;
        }
      }
    }
    const openerBelt = openerBeltIdx !== null ? updatedChampionships[openerBeltIdx] : undefined;
    const opPool = nextRoster.filter((w) => !usedIdsThisCard.has(w.id));
    const healthyOpPool = opPool.filter((w) => !getDeepFatiguePenalty(w).isExhausted);
    const preferredOpPool = healthyOpPool.length >= 2 ? healthyOpPool : opPool;
    const opAnchor =
      (openerBelt?.holderId ? opPool.find((w) => w.id === openerBelt.holderId) : undefined) ??
      preferredOpPool[Math.floor(engineRandom() * Math.max(1, preferredOpPool.length))];
    if (opAnchor) {
      const opOpp = pickOpponentFor(opAnchor);
      if (opOpp) {
        simulateRivalBout(opAnchor, opOpp, openerBeltIdx, false);
      }
    }

    // Replenish active tag teams when retirements/transfers drop a promotion below 2 duos
    if (leagueTeams.length < 2 && nextRoster.length >= 14) {
      const takenIds = new Set(leagueTeams.flatMap((t) => t.memberIds));
      const freeSingles = nextRoster.filter(
        (w) => !w.retired && !takenIds.has(w.id) && w.specialReturnWeeks === undefined
      );
      const lead = freeSingles[0];
      const partner = freeSingles.find(
        (w) => w.id !== lead?.id && w.gender === lead?.gender && w.alignment === lead?.alignment
      ) ?? freeSingles.find((w) => w.id !== lead?.id && w.gender === lead?.gender);
      if (lead && partner) {
        const teamId = `tt_${lig.id}_${input.week}_${hashNum(lead.id + partner.id) % 9999}`;
        const teamPrefixes = ['Dinastía', 'Alianza', 'Fuerza', 'Sindicato', 'Escuadrón', 'Legión'];
        const prefix = teamPrefixes[hashNum(teamId) % teamPrefixes.length];
        const newTeam = {
          id: teamId,
          name: `${prefix} ${lig.shortCode} ${input.week % 99 || 1}`,
          promotionId: lig.id,
          memberIds: [lead.id, partner.id] as [string, string],
          chemistry: 52,
          wins: 0,
          losses: 0,
          finisher: 'Doble Impacto',
          active: true,
          formedWeek: input.week,
          sharedMatches: 0,
          trust: 55,
          tension: 15,
          prestige: 40,
          history: [`Sem. ${input.week}: Alianza formada en ${lig.shortCode}`],
        };
        lead.tagTeamId = teamId;
        partner.tagTeamId = teamId;
        leagueTeams.push(newTeam);
      }
    }

    // Evolve active tag teams weekly (training, shared reps, chemistry & prestige growth)
    leagueTeams = leagueTeams.map((team, tIdx) => {
      const activeMembers = team.memberIds.every((id) =>
        nextRoster.some((w) => w.id === id && !w.retired)
      );
      if (!activeMembers) return team;
      const featured = team.memberIds.some((id) => usedIdsThisCard.has(id));
      const tickMod = (input.week + tIdx) % 3 === 0;
      if (!featured && !tickMod) return team;
      const nextShared = (team.sharedMatches ?? 0) + 1;
      const won = featured || hashNum(`${team.id}_${input.week}`) % 3 !== 0;
      const nextChemistry = clamp((team.chemistry ?? 55) + (won ? 2 : 1), 15, 100);
      const nextTrust = clamp((team.trust ?? 55) + (won ? 1 : 0), 15, 100);
      const nextPrestige = clamp((team.prestige ?? 40) + (won && nextShared % 4 === 0 ? 1 : 0), 15, 100);
      const nextHistory =
        nextShared % 8 === 0
          ? [`Sem. ${input.week}: Química ${nextChemistry}% (${team.wins + (won ? 1 : 0)}V)`, ...(team.history ?? [])].slice(0, 6)
          : team.history;
      return {
        ...team,
        sharedMatches: nextShared,
        wins: team.wins + (won ? 1 : 0),
        losses: team.losses + (won ? 0 : 1),
        chemistry: nextChemistry,
        trust: nextTrust,
        prestige: nextPrestige,
        history: nextHistory,
      };
    });

    // Ensure vacant championships (including Parejas with partner!) crown cleanly and update stats/contenders
    const finalizedChampionships: Championship[] = updatedChampionships.map((ch) => {
      let holderId = ch.holderId && nextRoster.some((w) => w.id === ch.holderId) ? ch.holderId : null;
      let holderPartnerId =
        ch.division === 'Parejas' &&
        holderId &&
        ch.holderPartnerId &&
        nextRoster.some((w) => w.id === ch.holderPartnerId)
          ? ch.holderPartnerId
          : null;
      if (ch.division === 'Parejas' && holderId && !holderPartnerId) {
        holderId = null;
      }

      const contenders = rankContendersForDivision(nextRoster, ch.division, holderId);
      let defenses = ch.defenses;
      let wonWeek = ch.wonWeek;
      let prestige = ch.prestige ?? (ch.tier === 'principal' ? 75 : 58);

      if (!holderId && contenders.length > 0) {
        if (ch.division === 'Parejas') {
          const validTeam = leagueTeams.find(
            (t) =>
              t.memberIds.length === 2 &&
              nextRoster.some((w) => w.id === t.memberIds[0] && !w.retired) &&
              nextRoster.some((w) => w.id === t.memberIds[1] && !w.retired)
          );
          const lead = validTeam
            ? nextRoster.find((w) => w.id === validTeam.memberIds[0])
            : nextRoster.find((w) => w.id === contenders[0]);
          const partner = validTeam
            ? nextRoster.find((w) => w.id === validTeam.memberIds[1])
            : nextRoster.find(
                (w) => w.id !== lead?.id && !w.retired && w.gender === (lead?.gender ?? 'M')
              );
          if (lead && partner) {
            holderId = lead.id;
            holderPartnerId = partner.id;
            wonWeek = input.week;
            defenses = 0;
            prestige = clamp(prestige - 1, 25, 100);
            ch.history.unshift(`${lead.name} & ${partner.name} (Sem. ${input.week})`);
            ch.reignHistory.unshift({
              championId: lead.id,
              championName: lead.name,
              partnerName: partner.name,
              wonWeek: input.week,
              defenses: 0,
            });
          }
        } else {
          holderId = contenders[0];
          const newChamp = nextRoster.find((w) => w.id === holderId);
          if (newChamp) {
            wonWeek = input.week;
            defenses = 0;
            prestige = clamp(prestige - 1, 25, 100);
            ch.history.unshift(`${newChamp.name} (Sem. ${input.week})`);
            ch.reignHistory.unshift({
              championId: newChamp.id,
              championName: newChamp.name,
              wonWeek: input.week,
              defenses: 0,
            });
          }
        }
      }

      const reignWeeks = Math.max(1, input.week - wonWeek + 1);
      return {
        ...ch,
        prestige,
        holderId,
        holderPartnerId,
        wonWeek,
        defenses,
        contenderIds: contenders,
        history: ch.history.slice(0, 12),
        reignHistory: ch.reignHistory.slice(0, 12),
        stats: {
          totalReigns: ch.reignHistory.length,
          longestReignWeeks: Math.max(ch.stats?.longestReignWeeks ?? 1, reignWeeks),
          bestDefenseRating: Math.max(
            ch.stats?.bestDefenseRating ?? 3.5,
            matchRatings[0] ?? 3.5
          ),
        },
      };
    });

    const syncedTitleRoster = syncWrestlerTitles(nextRoster, finalizedChampionships);
    nextRoster.splice(0, nextRoster.length, ...syncedTitleRoster);

    // Recalculate OVR after weekly bouts (protect losers unless on a bad-match losing streak)
    for (const w of nextRoster) {
      const prevOvr = w.ovr ?? calculateWrestlerOvr(w);
      const nextOvr = calculateWrestlerOvr(w);
      const slumpBadStreak =
        (w.satisfactionLog?.consecutiveLosses ?? 0) >= 3 &&
        (w.recentMatches?.[0]?.starRating ?? 3.0) < 2.85;
      w.ovr = nextOvr < prevOvr && !slumpBadStreak ? prevOvr : nextOvr;
      w.potential = calculateWrestlerPotential({
        age: w.age,
        tier: w.tier,
        ovr: w.ovr,
        id: w.id,
      });
    }

    const avgRosterPower =
      nextRoster.length > 0
        ? nextRoster.reduce((s, w) => s + w.skill * 0.55 + w.popularity * 0.45, 0) /
          nextRoster.length
        : 70;

    const rawShowRating =
      matchRatings.length > 0
        ? matchRatings.reduce((acc, r, i) => acc + r * (i === 0 ? 1.35 : 1), 0) /
          (matchRatings.length + 0.35)
        : avgRosterPower / 24.8 + 0.08 + input.diffRivalBoost;

    const ligRating = Number(
      clamp(rawShowRating + counterPenalty, 1.85, 4.8).toFixed(2)
    );

    const rawFanTarget = 28000 + lig.prestige * 1750;
    const reversionPull = Math.round((rawFanTarget - lig.fans) * 0.015);
    const ligFansDelta =
      Math.round((ligRating - 3.12) * 1450 + (input.isPPV ? 650 : 120)) + reversionPull;
    const nextFans = clamp(lig.fans + ligFansDelta, 18000, 320000);

    // Prestige expectation scales steeply near the top so mid-tier leagues stay differentiated
    const philosophyPrestigeBias =
      lig.philosophy === 'Espectáculo y Ratings'
        ? -0.05
        : lig.philosophy === 'Cantera y Desarrollo'
        ? 0.08
        : 0;
    const prestigeExpectation = 2.95 + (lig.prestige / 100) * 1.18 + philosophyPrestigeBias;
    const prestigeDiff = ligRating - prestigeExpectation;
    let rivalPrestigeDelta = 0;
    if (prestigeDiff >= 0.48 || (input.isPPV && prestigeDiff >= 0.28)) {
      rivalPrestigeDelta = lig.prestige >= 86 && !input.isPPV ? 0 : 1;
    } else if (prestigeDiff >= 0.2 && (input.week + lig.name.length) % 4 === 0) {
      rivalPrestigeDelta = 1;
    } else if (prestigeDiff <= -0.45) {
      rivalPrestigeDelta = -2;
    } else if (prestigeDiff <= -0.18) {
      rivalPrestigeDelta = -1;
    }
    const nextPrestige = clamp(lig.prestige + rivalPrestigeDelta, 28, 96);

    // 5. Realistic Long-Term Rival Finances (tier & philosophy differentiated, prevents floor collapse)
    const weeklyPayroll = nextRoster.reduce((s, w) => s + w.salary, 0);
    const philRevMult =
      lig.philosophy === 'Espectáculo y Ratings'
        ? 1.1
        : lig.philosophy === 'Strong Style y Dojo'
        ? 1.03
        : lig.philosophy === 'Cantera y Desarrollo'
        ? 0.94
        : 1.0;
    const philOverheadMult =
      lig.philosophy === 'Cantera y Desarrollo'
        ? 0.84
        : lig.philosophy === 'Caos Hardcore'
        ? 1.08
        : lig.philosophy === 'Espectáculo y Ratings'
        ? 1.06
        : 0.96;

    const tvAndSponsorBase = Math.round(
      (nextPrestige >= 80
        ? nextPrestige * 2150 + 62000
        : nextPrestige >= 62
        ? nextPrestige * 1450 + 22000
        : nextPrestige * 850 + 8000) * philRevMult
    );
    const tierGateFactor = nextPrestige >= 78 ? 1.08 : nextPrestige >= 62 ? 0.92 : 0.72;
    const gateAndMerch = Math.min(
      390000,
      Math.round(nextFans * tierGateFactor * (0.68 + ligRating / 5.8) * philRevMult)
    );
    const weeklyRevenue = Math.round(
      gateAndMerch + tvAndSponsorBase + (input.isPPV ? 34000 + nextPrestige * 320 : 0)
    );
    const operatingOverhead = Math.round(
      (nextFans * 0.28 +
        nextPrestige * 740 +
        weeklyPayroll * 0.18 +
        (lig.budget < 220000 ? 0 : input.isPPV ? 14000 : 4200)) *
        philOverheadMult
    );
    const highCapTarget =
      nextPrestige >= 82
        ? 1950000
        : nextPrestige >= 64
        ? 1050000
        : 520000;
    // Progressive luxury tax & production reinvestment keeps healthy leagues prosperous without hitting the hard cap wall
    const excessBudget = Math.max(0, lig.budget - highCapTarget);
    const taxDrag = Math.round(excessBudget * 0.24);
    const netWeekly = weeklyRevenue - weeklyPayroll - operatingOverhead - taxDrag;
    const softFloor = nextPrestige >= 78 ? 320000 : nextPrestige >= 58 ? 200000 : 135000;
    const nextBudget = clamp(lig.budget + netWeekly, softFloor, 4200000);

    const worldBelt = finalizedChampionships[0];
    const champ = nextRoster.find((w) => w.id === worldBelt?.holderId) ?? nextRoster[0];
    const topStars = [...nextRoster]
      .sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70))
      .slice(0, 5);

    const newPower = clamp(
      Math.round(avgRosterPower * 0.5 + nextPrestige * 0.4 + ligRating * 3.2),
      55,
      98
    );

    const attendance = Math.round(
      clamp(nextFans * (0.045 + (ligRating - 2.0) * 0.014) + (input.isPPV ? 3200 : 0), 900, 38000)
    );

    // 6. Evolve Rival Internal Locker-Room Satisfaction, Deep Fatigue/Recovery & Persistent Stories
    const austeroDrag = nextBudget < 190000 ? -2 : 0;
    const rivalMedLevel = lig.prestige >= 80 ? 3 : lig.prestige >= 62 ? 2 : 1;
    for (const w of nextRoster) {
      const workedThisWeek = usedIdsThisCard.has(w.id);
      if (workedThisWeek) {
        const impact = computeDeepMatchFatigueImpact(w, {
          baseStaminaDrain: input.isPPV ? 19 : 14,
          isExtreme: input.isPPV && lig.philosophy === 'Caos Hardcore',
          onTour: input.isPPV,
        });
        w.stamina = clamp(w.stamina - impact.staminaDrain, 10, 100);
        w.accumulatedFatigue = clamp((w.accumulatedFatigue ?? 0) + impact.accumulatedFatigueDelta, 0, 100);
        w.travelFatigue = clamp((w.travelFatigue ?? 0) + impact.travelFatigueDelta, 0, 100);
        w.conditioning = clamp((w.conditioning ?? 78) + impact.conditioningDelta, 35, 100);
        w.consecutiveBookedWeeks = impact.nextConsecutiveWeeks;
      } else {
        const rec = applyDeepWeeklyRecovery(w, false, {
          medLevel: rivalMedLevel,
          trainingLevel: rivalMedLevel,
        });
        w.stamina = rec.stamina;
        w.accumulatedFatigue = rec.accumulatedFatigue;
        w.travelFatigue = rec.travelFatigue;
        w.conditioning = rec.conditioning;
        w.consecutiveBookedWeeks = rec.consecutiveBookedWeeks;
      }
      const prevSat = w.morale ?? w.psychology?.careerSatisfaction ?? 72;
      const satDelta = (workedThisWeek ? 1 : w.tier === 'Estelar' ? -2 : -1) + austeroDrag;
      const nextSat = clamp(prevSat + satDelta, 34, 96);
      w.morale = nextSat;
      w.psychology = {
        ...w.psychology,
        careerSatisfaction: nextSat,
      };
    }

    const lockerRoomMood = deriveRivalLockerRoomMood({
      budget: nextBudget,
      weeklyRating: ligRating,
      roster: nextRoster,
    });

    const evolvedStories: RivalStoryline[] = [];
    for (const st of lig.internalStories ?? []) {
      if (st.resolved) {
        evolvedStories.push(st);
        continue;
      }
      const nextWeeks = st.weeksActive + 1;
      const deltaInt = input.isPPV ? 16 : 8 + (hashNum(st.id + input.week) % 7);
      const nextIntensity = clamp(st.intensity + deltaInt, 30, 100);
      const shouldResolve = nextIntensity >= 92 || (input.isPPV && nextWeeks >= 4) || nextWeeks >= 7;
      if (shouldResolve) {
        const resolvedStory: RivalStoryline = {
          ...st,
          intensity: 100,
          weeksActive: nextWeeks,
          resolved: true,
          lastUpdateWeek: input.week,
        };
        evolvedStories.push(resolvedStory);
        worldNewsItems.push({
          id: `wn_story_${lig.id}_${st.id}_${input.week}`,
          week: input.week,
          leagueId: lig.id,
          leagueName: lig.name,
          country: lig.country,
          scope,
          category: st.category === 'crisis_presupuesto' ? 'crisis' : 'historia_interna',
          headline: `Desenlace en ${lig.shortCode}: ${st.title}`,
          detail: `${st.participants.join(' y ')} cerraron su capítulo semanal en ${lig.name} tras ${nextWeeks} semanas de tensión.`,
        });
      } else {
        evolvedStories.push({
          ...st,
          intensity: nextIntensity,
          weeksActive: nextWeeks,
          lastUpdateWeek: input.week,
        });
      }
    }

    const activeStoryCount = evolvedStories.filter((s) => !s.resolved).length;
    if (activeStoryCount === 0) {
      const freshStory = pickRivalStorySeed(
        { ...lig, budget: nextBudget, roster: nextRoster, championships: finalizedChampionships },
        input.week
      );
      if (freshStory) evolvedStories.unshift(freshStory);
    }

    // 6b. Rival Mega-Event (PPV) viral coverage
    if (input.isPPV) {
      if (ligRating >= 4.05 || attendance >= 24000) {
        const isClassicShow = ligRating >= 4.3;
        worldNewsItems.push({
          id: `wn_ppv_${lig.id}_${input.week}`,
          week: input.week,
          leagueId: lig.id,
          leagueName: lig.name,
          country: lig.country,
          scope,
          category: 'historico',
          headline: isClassicShow
            ? `¡${showName} paraliza el wrestling! ${lig.name} firma una noche histórica de ${ligRating.toFixed(2)}★`
            : `¡Éxito arrollador en ${showName}! ${attendance.toLocaleString('es-ES')} fans vibran con ${lig.shortCode}`,
          detail: `El mega-evento de ${lig.name} en ${lig.city} registró ${ligRating.toFixed(2)}★ y ${attendance.toLocaleString('es-ES')} asistentes. ${mainEventSummary}.`,
          virality: isClassicShow ? 89 : 76,
          viralTag: isClassicShow ? 'BOMBAZO' : 'VIRAL',
          eventKind: 'mega_evento',
        });
      } else if (lig.prestige >= 74 && ligRating < 2.85) {
        worldNewsItems.push({
          id: `wn_ppvflop_${lig.id}_${input.week}`,
          week: input.week,
          leagueId: lig.id,
          leagueName: lig.name,
          country: lig.country,
          scope,
          category: 'crisis',
          headline: `¡Decepción total en ${showName}! El público abuchea a ${lig.shortCode}`,
          detail: `Se esperaba un gran espectáculo de ${lig.name}, pero el evento cayó a ${ligRating.toFixed(2)}★ y enciende críticas en redes.`,
          virality: 74,
          viralTag: 'ÚLTIMA HORA',
          eventKind: 'escandalo',
        });
      }
    }

    // 6c. Financial Crisis & Emergency Layoffs into Free Agency
    const atSoftFloorBleeding = nextBudget <= softFloor + 25000 && netWeekly < 0;
    const severelyStrained =
      atSoftFloorBleeding ||
      nextBudget < 210000 ||
      (weeklyPayroll > weeklyRevenue * 1.18 && nextBudget < softFloor + 120000);
    if (
      severelyStrained &&
      nextRoster.length >= 16 &&
      (nextBudget <= softFloor + 10000 || nextBudget < 165000 || input.week % 3 === 0)
    ) {
      const topProtectedIds = new Set(topStars.slice(0, 3).map((s) => s.id));
      const cutCandidates = nextRoster
        .filter(
          (w) =>
            !topProtectedIds.has(w.id) &&
            !w.tagTeamId &&
            !(w.titlesHeld?.length || w.titleHeld) &&
            w.specialReturnWeeks === undefined &&
            (w.injuredWeeks ?? 0) === 0
        )
        .sort((a, b) => b.salary - a.salary);
      const maxAllowedCuts = Math.max(0, nextRoster.length - 15);
      const desiredCutCount =
        (nextBudget <= softFloor + 10000 || nextBudget < 165000) && cutCandidates.length >= 2
          ? 2
          : 1;
      const cutCount = Math.min(maxAllowedCuts, desiredCutCount);
      const fired = cutCandidates.slice(0, cutCount);
      if (fired.length > 0) {
        const firedIds = new Set(fired.map((f) => f.id));
        for (const f of fired) {
          departedIds.push(f.id);
          const released = sanitizeDepartingWrestler(f, undefined);
          released.originLeagueId = undefined;
          released.originLeagueName = undefined;
          released.contractWeeks = 12;
          released.morale = clamp((released.morale ?? 65) - 10, 25, 95);
          released.ovr = calculateWrestlerOvr(released);
          poolFreeAgents.unshift(released);
          decisionMemory = appendDecisionMemory(decisionMemory, {
            week: input.week,
            kind: 'despido',
            targetId: f.id,
            summary: `Despido económico: ${f.name} ($${f.salary.toLocaleString('es-ES')}/sem.)`,
          });
        }
        for (let ri = nextRoster.length - 1; ri >= 0; ri--) {
          if (firedIds.has(nextRoster[ri].id)) nextRoster.splice(ri, 1);
        }
        const names = fired.map((f) => f.name).join(' y ');
        marketNews.push(`Recortes en ${lig.name}: ${names} quedan libres por crisis económica.`);
        worldNewsItems.push({
          id: `wn_cut_${lig.id}_${input.week}_${fired[0].id}`,
          week: input.week,
          leagueId: lig.id,
          leagueName: lig.name,
          country: lig.country,
          scope,
          category: 'crisis',
          headline:
            fired.length > 1
              ? `¡Recortes de emergencia en ${lig.name}! Despiden a ${names}`
              : `¡Golpe económico en ${lig.shortCode}! ${names} queda despedido`,
          detail: `Con la caja en $${nextBudget.toLocaleString('es-ES')}, ${lig.name} liberó contratos para sobrevivir. ${names} ya negocia como agente libre.`,
          wrestlerId: fired[0].id,
          wrestlerName: fired[0].name,
          virality: fired.length > 1 ? 91 : 84,
          viralTag: 'ÚLTIMA HORA',
          eventKind: 'despido_masivo',
        });
      }
    }

    if (lockerRoomMood === 'austero' && lig.lockerRoomMood !== 'austero') {
      worldNewsItems.push({
        id: `wn_crisis_${lig.id}_${input.week}`,
        week: input.week,
        leagueId: lig.id,
        leagueName: lig.name,
        country: lig.country,
        scope,
        category: 'crisis',
        headline: `¡Crisis de caja en ${lig.name}! Congelan fichajes y peligra el vestidor`,
        detail: `La caja cayó a $${nextBudget.toLocaleString('es-ES')} y el vestidor entra en régimen austero con riesgo de salidas.`,
        virality: 79,
        viralTag: 'ÚLTIMA HORA',
        eventKind: 'crisis_financiera',
      });
    }

    const orderedHighlights = [...matchHighlights].reverse();

    // Evolve or seed rival promotion factions dynamically
    const baseFactions =
      lig.factions && lig.factions.length > 0
        ? syncRosterFactions(nextRoster, lig.factions, lig.id)
        : seedInitialFactionsForPromotion(lig.id, lig.name, nextRoster, input.week, 2);
    const factionTick = processFactionsWeeklyEvolution({
      roster: baseFactions.roster,
      factions: baseFactions.factions,
      promotionId: lig.id,
      promotionName: lig.name,
      week: input.week,
      country: lig.country,
      playerCountry: input.playerCountry,
    });
    if (factionTick.newsItems.length > 0) {
      worldNewsItems.push(...factionTick.newsItems);
    }

    return {
      ...lig,
      budget: nextBudget,
      weeklyRevenue,
      weeklyPayroll,
      fans: nextFans,
      prestige: nextPrestige,
      weeklyRating: ligRating,
      powerRating: newPower,
      championName: champ?.name ?? 'Vacante',
      lastHeadline: `${showName}: ${mainEventSummary}`,
      lastShowSummary: {
        week: input.week,
        showName,
        rating: ligRating,
        attendance,
        mainEvent: mainEventSummary,
        matchHighlights: orderedHighlights,
      },
      internalStories: evolvedStories.slice(0, 3),
      lockerRoomMood,
      collabCooldown: Math.max(0, lig.collabCooldown - 1),
      roster: factionTick.roster,
      factions: factionTick.factions,
      financialStrategy: strategy,
      businessPersonality: bizPersonality,
      allianceIds: lig.allianceIds ?? [],
      decisionMemory: decisionMemory.slice(0, 10),
      dynastyNotes: dynastyNotes.slice(0, 6),
      academyInfo,
      academyLevel: rivalAcademyLvl,
      productionLevel: rivalProdLvl,
      tagTeams: leagueTeams,
      topStars,
      championships: finalizedChampionships,
    };
  });

  // 6b. Autonomous Alliances between compatible business personalities (without repetitive flips)
  if (input.week >= 4 && input.week % 16 === 0 && updatedLeagues.length >= 2) {
    const a = updatedLeagues[input.week % updatedLeagues.length];
    const persA = resolvePromotionBusinessPersonality(a);
    const partner = updatedLeagues.find(
      (b) =>
        b.id !== a.id &&
        !(a.allianceIds ?? []).includes(b.id) &&
        (a.allianceIds ?? []).length < 2 &&
        (b.allianceIds ?? []).length < 2 &&
        (resolvePromotionBusinessPersonality(b) === persA ||
          (persA === 'Tradicional' && resolvePromotionBusinessPersonality(b) === 'Deportiva') ||
          (persA === 'Deportiva' && resolvePromotionBusinessPersonality(b) === 'Tradicional') ||
          (persA === 'Internacional' && b.country !== a.country))
    );
    if (partner) {
      a.allianceIds = [...(a.allianceIds ?? []), partner.id].slice(0, 2);
      partner.allianceIds = [...(partner.allianceIds ?? []), a.id].slice(0, 2);
      a.decisionMemory = appendDecisionMemory(a.decisionMemory, {
        week: input.week,
        kind: 'alianza',
        targetId: partner.id,
        summary: `Alianza estratégica con ${partner.shortCode}`,
      });
      partner.decisionMemory = appendDecisionMemory(partner.decisionMemory, {
        week: input.week,
        kind: 'alianza',
        targetId: a.id,
        summary: `Alianza estratégica con ${a.shortCode}`,
      });
      worldNewsItems.push({
        id: `wn_ally_${a.id}_${partner.id}_${input.week}`,
        week: input.week,
        leagueId: a.id,
        leagueName: `${a.shortCode} & ${partner.shortCode}`,
        country: a.country,
        scope: a.country === partner.country ? 'nacional' : 'internacional',
        category: 'alianza',
        headline: `Alianza de talento entre ${a.name} y ${partner.name}`,
        detail: `Ambas compañías (${persA} / ${resolvePromotionBusinessPersonality(partner)}) acuerdan intercambiar experiencia y proteger sus carteleras.`,
      });
    }
  }

  // 7. Realistic Inter-League AI Transfers & Swaps
  if (input.week >= 2 && (input.week % 2 === 0 || engineRandom() < 0.6)) {
    const buyers = updatedLeagues
      .filter((l) => l.budget >= 290000 && l.roster.length < 26 && l.prestige >= 48)
      .sort((a, b) => b.budget - a.budget);

    const sellers = updatedLeagues
      .filter((l) => l.roster.length >= 15)
      .sort((a, b) => a.budget - b.budget);

    const movedIdsThisTick = new Set<string>();
    let transfersDone = 0;
    const maxTransfers = input.isPPV ? 2 : 1;

    for (const buyer of buyers) {
      if (transfersDone >= maxTransfers) break;
      const buyerHasWomen = buyer.championships.some((c) => c.division === 'Femenina');
      for (const seller of sellers) {
        if (transfersDone >= maxTransfers) break;
        if (seller.id === buyer.id) continue;
        const candidate = seller.roster
          .filter(
            (w) =>
              !movedIdsThisTick.has(w.id) &&
              !w.retired &&
              !(w.titlesHeld?.length || w.titleHeld) &&
              w.specialReturnWeeks === undefined &&
              (w.injuredWeeks ?? 0) === 0 &&
              !w.contract?.clauses?.includes('Cláusula No Traspaso') &&
              (w.ovr ?? 70) >= 71 &&
              (w.gender !== 'F' || buyerHasWomen) &&
              (w.psychology.careerSatisfaction < 68 ||
                w.contractWeeks <= 18 ||
                seller.budget < 300000 ||
                seller.roster.length >= 18)
          )
          .sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70))[0];

        if (!candidate) continue;

        // Decide whether to execute a realistic player-swap + cash or straight cash buyout
        const sellerHasWomen = seller.championships.some((c) => c.division === 'Femenina');
        const swapCounterpart =
          buyer.roster.length >= 17 && (seller.roster.length <= 17 || engineRandom() < 0.4)
            ? buyer.roster
                .filter(
                  (w) =>
                    !movedIdsThisTick.has(w.id) &&
                    !w.retired &&
                    !(w.titlesHeld?.length || w.titleHeld) &&
                    w.specialReturnWeeks === undefined &&
                    (w.injuredWeeks ?? 0) === 0 &&
                    !w.contract?.clauses?.includes('Cláusula No Traspaso') &&
                    (w.gender !== 'F' || sellerHasWomen) &&
                    (w.ovr ?? 70) >= 68 &&
                    (w.ovr ?? 70) <= (candidate.ovr ?? 74) + 1
                )
                .sort((a, b) => (a.ovr ?? 70) - (b.ovr ?? 70))[0]
            : undefined;

        const baseFee = calculateMarketValue(candidate, seller.prestige, input.week);
        const swapDiscount = swapCounterpart
          ? Math.max(0.28, 1 - calculateMarketValue(swapCounterpart, buyer.prestige, input.week) / Math.max(1, baseFee * 1.12))
          : 1;
        const transferFee = Math.max(
          swapCounterpart ? 18000 : 45000,
          Math.round((baseFee * swapDiscount) / 1000) * 1000
        );
        const safetyReserve = Math.max(240000, buyer.weeklyPayroll * 5);

        if (buyer.budget < transferFee + safetyReserve) continue;

        movedIdsThisTick.add(candidate.id);
        const sellerCleaned = cleanupPromotionAfterDepartures({
          roster: seller.roster,
          tagTeams: seller.tagTeams ?? [],
          championships: seller.championships ?? [],
          departingWrestlerIds: [candidate.id],
          week: input.week,
          reasonLabel: 'traspaso',
        });
        seller.roster = sellerCleaned.roster;
        seller.tagTeams = sellerCleaned.tagTeams;
        seller.championships = sellerCleaned.championships;

        const transferredIn: Wrestler = recordCompanyTransferStint(
          {
            ...sanitizeDepartingWrestler(candidate, buyer.id),
            factionId: null,
            originLeagueId: undefined,
            originLeagueName: undefined,
            contractWeeks: 48,
            morale: 86,
            salary: clamp(Math.round((candidate.salary * 1.02) / 100) * 100, 3000, 24000),
            psychology: {
              ...candidate.psychology,
              careerSatisfaction: 86,
            },
            contract: {
              ...candidate.contract,
              signedWeek: input.week,
              durationMonths: 12,
              expiryWeek: input.week + 48,
              salary: clamp(Math.round((candidate.salary * 1.08) / 100) * 100, 3200, 26000),
              renewalStatus: 'aceptada',
            },
          },
          {
            week: input.week,
            newPromotionId: buyer.id,
            newPromotionName: buyer.name,
            type: 'traspaso',
            exitReason: swapCounterpart ? `Intercambio desde ${seller.name}` : `Traspaso desde ${seller.name}`,
          }
        );

        buyer.roster.unshift(transferredIn);
        buyer.budget -= transferFee;
        seller.budget = clamp(seller.budget + transferFee, 95000, 4800000);

        if (swapCounterpart) {
          movedIdsThisTick.add(swapCounterpart.id);
          const buyerCleaned = cleanupPromotionAfterDepartures({
            roster: buyer.roster,
            tagTeams: buyer.tagTeams ?? [],
            championships: buyer.championships ?? [],
            departingWrestlerIds: [swapCounterpart.id],
            week: input.week,
            reasonLabel: 'intercambio',
          });
          buyer.roster = buyerCleaned.roster;
          buyer.tagTeams = buyerCleaned.tagTeams;
          buyer.championships = buyerCleaned.championships;
          const swappedBack: Wrestler = recordCompanyTransferStint(
            {
              ...sanitizeDepartingWrestler(swapCounterpart, seller.id),
              factionId: null,
              originLeagueId: undefined,
              originLeagueName: undefined,
              contractWeeks: 44,
              morale: 84,
              psychology: { ...swapCounterpart.psychology, careerSatisfaction: 84 },
              contract: {
                ...swapCounterpart.contract,
                signedWeek: input.week,
                durationMonths: 11,
                expiryWeek: input.week + 44,
                renewalStatus: 'aceptada',
              },
            },
            {
              week: input.week,
              newPromotionId: seller.id,
              newPromotionName: seller.name,
              type: 'traspaso',
              exitReason: `Intercambio desde ${buyer.name}`,
            }
          );
          seller.roster.unshift(swappedBack);
          seller.lastHeadline = `Intercambio: ${seller.name} recibe a ${swappedBack.name} y $${transferFee.toLocaleString('es-ES')} por ${transferredIn.name}.`;
          buyer.lastHeadline = `Bombazo: ${buyer.name} incorpora a ${transferredIn.name} en intercambio con ${seller.name}.`;
          marketNews.push(
            `Intercambio interligas: ${buyer.name} recibe a ${transferredIn.name} y envía a ${swappedBack.name} + $${transferFee.toLocaleString('es-ES')} a ${seller.name}.`
          );
        } else {
          seller.lastHeadline = `${candidate.name} fue traspasado a ${buyer.name} por $${transferFee.toLocaleString('es-ES')}.`;
          buyer.lastHeadline = `Bombazo: ${buyer.name} ficha vía traspaso a ${transferredIn.name}.`;
          marketNews.push(
            `Traspaso interligas: ${buyer.name} compró a ${transferredIn.name} de ${seller.name} por $${transferFee.toLocaleString('es-ES')}.`
          );
        }

        const syncedSellerFacs = syncRosterFactions(seller.roster, seller.factions, seller.id);
        seller.roster = syncedSellerFacs.roster;
        seller.factions = syncedSellerFacs.factions;
        const syncedBuyerFacs = syncRosterFactions(buyer.roster, buyer.factions, buyer.id);
        buyer.roster = syncedBuyerFacs.roster;
        buyer.factions = syncedBuyerFacs.factions;

        seller.topStars = [...seller.roster].sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70)).slice(0, 5);
        buyer.topStars = [...buyer.roster].sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70)).slice(0, 5);

        const xferScope: 'nacional' | 'internacional' =
          buyer.country === input.playerCountry || seller.country === input.playerCountry
            ? 'nacional'
            : 'internacional';
        const isBlockbuster = transferFee >= 280000 || (transferredIn.ovr ?? 74) >= 82;
        worldNewsItems.unshift({
          id: `wn_xfer_${buyer.id}_${transferredIn.id}_${input.week}`,
          week: input.week,
          leagueId: buyer.id,
          leagueName: `${buyer.shortCode} ↔ ${seller.shortCode}`,
          country: buyer.country,
          scope: xferScope,
          category: 'fichaje',
          headline: swapCounterpart
            ? `¡Trueque bomba! ${transferredIn.name} pasa a ${buyer.shortCode} por ${swapCounterpart.name}`
            : isBlockbuster
            ? `¡Traspaso millonario! ${buyer.shortCode} paga $${transferFee.toLocaleString('es-ES')} por ${transferredIn.name}`
            : `Traspaso oficial: ${transferredIn.name} pasa de ${seller.name} a ${buyer.name}`,
          detail: swapCounterpart
            ? `${buyer.name} envió a ${swapCounterpart.name} más $${transferFee.toLocaleString('es-ES')} para reforzar su cartelera con ${transferredIn.name} (OVR ${transferredIn.ovr ?? 74}).`
            : `${buyer.name} pagó $${transferFee.toLocaleString('es-ES')} para incorporar al talento (OVR ${transferredIn.ovr ?? 74}) por 12 meses.`,
          wrestlerId: transferredIn.id,
          wrestlerName: transferredIn.name,
          virality: isBlockbuster ? 88 : 68,
          viralTag: isBlockbuster ? 'BOMBAZO' : 'EXCLUSIVA',
          eventKind: 'traspaso_bomba',
        });
        transfersDone += 1;
      }
    }
  }

  // 8. Very Sporadic Rival Contract Walkout / Breach to Free Agency (~4.5% weekly, max 1)
  if (input.week >= 4 && engineRandom() < 0.05) {
    const walkoutLeagues = updatedLeagues.filter(
      (l) =>
        l.roster.length >= 15 &&
        l.roster.some(
          (w) =>
            !w.retired &&
            !(w.titlesHeld?.length || w.titleHeld) &&
            w.specialReturnWeeks === undefined &&
            ((w.psychology?.careerSatisfaction ?? w.morale) < 58 ||
              (w.psychology?.ego ?? 50) >= 72 ||
              w.personality === 'Rebelde Imparable')
        )
    );
    if (walkoutLeagues.length > 0) {
      const sourceLeague =
        walkoutLeagues.find((l) => l.lockerRoomMood === 'tenso' || l.lockerRoomMood === 'austero') ??
        walkoutLeagues[Math.floor(engineRandom() * walkoutLeagues.length)];
      const candidates = sourceLeague.roster.filter(
        (w) =>
          !w.retired &&
          !(w.titlesHeld?.length || w.titleHeld) &&
          w.specialReturnWeeks === undefined &&
          ((w.psychology?.careerSatisfaction ?? w.morale) < 58 ||
            (w.psychology?.ego ?? 50) >= 72 ||
            w.personality === 'Rebelde Imparable')
      );
      candidates.sort(
        (a, b) =>
          (a.psychology?.careerSatisfaction ?? a.morale) -
          (b.psychology?.careerSatisfaction ?? b.morale)
      );
      const walker = candidates[0];
      if (walker) {
        // Rival GM may occasionally talk them into staying if loyalty is solid, otherwise they break contract!
        const rivalTalkSuccess =
          (walker.psychology?.loyalty ?? 55) >= 68 &&
          (walker.psychology?.careerSatisfaction ?? walker.morale) >= 52 &&
          engineRandom() < 0.25;
        if (rivalTalkSuccess) {
          walker.morale = clamp(walker.morale + 10, 40, 92);
          walker.psychology = {
            ...walker.psychology,
            careerSatisfaction: walker.morale,
          };
        } else {
          const walkCleaned = cleanupPromotionAfterDepartures({
            roster: sourceLeague.roster,
            tagTeams: sourceLeague.tagTeams ?? [],
            championships: sourceLeague.championships ?? [],
            departingWrestlerIds: [walker.id],
            week: input.week,
            reasonLabel: 'ruptura contractual',
          });
          sourceLeague.roster = walkCleaned.roster;
          sourceLeague.tagTeams = walkCleaned.tagTeams;
          sourceLeague.championships = walkCleaned.championships;
          const syncedWalkFacs = syncRosterFactions(sourceLeague.roster, sourceLeague.factions, sourceLeague.id);
          sourceLeague.roster = syncedWalkFacs.roster;
          sourceLeague.factions = syncedWalkFacs.factions;
          sourceLeague.topStars = [...sourceLeague.roster]
            .sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70))
            .slice(0, 5);
          sourceLeague.lastHeadline = `¡Ruptura en ${sourceLeague.shortCode}! ${walker.name} rescindió su contrato.`;

          const freedWalker: Wrestler = {
            ...sanitizeDepartingWrestler(walker),
            factionId: null,
            originLeagueId: undefined,
            originLeagueName: undefined,
            morale: 66,
            psychology: {
              ...walker.psychology,
              careerSatisfaction: 66,
              boardTrust: 65,
            },
            contract: {
              ...walker.contract,
              renewalStatus: 'abierta',
            },
          };
          poolFreeAgents.unshift(freedWalker);
          const walkoutScope: 'nacional' | 'internacional' =
            sourceLeague.country === input.playerCountry ? 'nacional' : 'internacional';
          worldNewsItems.unshift({
            id: `wn_rwalk_${sourceLeague.id}_${walker.id}_${input.week}`,
            week: input.week,
            leagueId: sourceLeague.id,
            leagueName: sourceLeague.name,
            country: sourceLeague.country,
            scope: walkoutScope,
            category: 'crisis',
            headline: `¡Ruptura contractual en ${sourceLeague.shortCode}! ${walker.name} queda libre`,
            detail: `Tras desacuerdos internos con la gerencia de ${sourceLeague.name}, ${walker.name} (OVR ${walker.ovr ?? 72}) rompió su contrato y entra al mercado de agentes libres.`,
            wrestlerId: walker.id,
            wrestlerName: walker.name,
          });
          marketNews.push(`Agente Libre sorpresa: ${walker.name} rompió su contrato con ${sourceLeague.name}.`);
        }
      }
    }
  }

  // Clean cap: retire oldest/lowest-value surplus free agents into Salón de Leyendas instead of silently dropping them
  let cappedFreeAgents = poolFreeAgents.map((fa) => sanitizeDepartingWrestler(fa));
  if (cappedFreeAgents.length > 48) {
    const scored = [...cappedFreeAgents].sort(
      (a, b) =>
        (b.ovr ?? 70) - b.age * 0.45 - ((a.ovr ?? 70) - a.age * 0.45)
    );
    cappedFreeAgents = scored.slice(0, 48);
    const retiredSurplus = scored.slice(48).map((fa) => ({
      ...sanitizeDepartingWrestler(fa),
      retired: true,
    }));
    updatedLegends.unshift(...retiredSurplus);
  }
  // Always preserve Hall of Fame inductees; cap only non-HoF retired archive to keep saves lean
  const normalizedLegends = updatedLegends.map((l) => ({ ...sanitizeDepartingWrestler(l), retired: true }));
  const hofLegends = normalizedLegends.filter((l) => Boolean(l.hallOfFame));
  const nonHofLegends = normalizedLegends.filter((l) => !l.hallOfFame).slice(0, 48);
  const cappedLegends = [...hofLegends, ...nonHofLegends];

  // Ensure active league rosters & free agents retain unique portraits first without duplicating any image
  enforceUniqueAvatarsAndPhotos([
    ...updatedLeagues.map((l) => l.roster),
    cappedFreeAgents,
    cappedLegends,
  ]);

  // Post-transfer & post-walkout integrity pass: recompute weeklyPayroll, contenderIds, and titlesHeld/titleHeld
  for (const l of updatedLeagues) {
    const rosterIds = new Set(l.roster.map((w) => w.id));
    l.championships = l.championships.map((ch) => {
      const validContenders = (ch.contenderIds ?? []).filter(
        (cid) => rosterIds.has(cid) && cid !== ch.holderId
      );
      return {
        ...ch,
        contenderIds:
          validContenders.length > 0 && validContenders.length === (ch.contenderIds ?? []).length
            ? validContenders
            : rankContendersForDivision(l.roster, ch.division, ch.holderId),
      };
    });
    l.roster = syncWrestlerTitles(l.roster, l.championships);
    l.weeklyPayroll = l.roster.reduce((s, w) => s + w.salary, 0);
    l.topStars = [...l.roster]
      .sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70))
      .slice(0, 5);
  }

  // Update Global World Ranks & detect power shifts for viral global headlines
  const sortedByRank = [...updatedLeagues].sort(
    (a, b) => b.powerRating * 0.6 + b.prestige * 0.4 - (a.powerRating * 0.6 + a.prestige * 0.4)
  );
  sortedByRank.forEach((c, idx) => {
    c.globalRank = idx + 1;
  });

  const newLeader = sortedByRank[0];
  if (input.week >= 2 && newLeader && prevLeaderLeague && newLeader.id !== prevLeaderLeague.id) {
    worldNewsItems.unshift({
      id: `wn_leader_${newLeader.id}_${input.week}`,
      week: input.week,
      leagueId: newLeader.id,
      leagueName: newLeader.name,
      country: newLeader.country,
      scope: 'internacional',
      category: 'economia',
      headline: `¡Terremoto en la cima mundial! ${newLeader.name} destrona a ${prevLeaderLeague.shortCode} como #1`,
      detail: `Con un poder global de ${newLeader.powerRating} y prestigio ${newLeader.prestige}, ${newLeader.shortCode} asume el liderazgo del wrestling mundial.`,
      virality: 95,
      viralTag: 'BOMBAZO',
      eventKind: 'cambio_lider',
    });
  } else if (input.week >= 3) {
    const climber = sortedByRank.find(
      (c) => c.globalRank <= 3 && (prevRankMap.get(c.id) ?? 99) - c.globalRank >= 2
    );
    if (climber) {
      worldNewsItems.unshift({
        id: `wn_climb_${climber.id}_${input.week}`,
        week: input.week,
        leagueId: climber.id,
        leagueName: climber.name,
        country: climber.country,
        scope: 'internacional',
        category: 'economia',
        headline: `¡Ascenso imparable! ${climber.name} irrumpe en el Top ${climber.globalRank} mundial`,
        detail: `${climber.shortCode} escaló ${((prevRankMap.get(climber.id) ?? climber.globalRank) - climber.globalRank)} puestos y amenaza a los gigantes globales.`,
        virality: 78,
        viralTag: 'VIRAL',
        eventKind: 'cambio_lider',
      });
    }
  }

  return {
    updatedLeagues,
    updatedFreeAgents: cappedFreeAgents,
    updatedLegends: cappedLegends,
    marketNews,
    worldNewsItems: worldNewsItems.slice(0, 32),
  };
}

export interface WrestlerRivalInterest {
  leagueId: string;
  leagueName: string;
  shortCode: string;
  country: RivalPromotion['country'];
  urgency: 'alta' | 'media';
  reason: string;
}

export function getWrestlerRivalInterest(
  wrestler: Wrestler,
  leagues: RivalPromotion[],
  currentWeek: number
): WrestlerRivalInterest[] {
  if (!leagues || leagues.length === 0 || wrestler.retired) return [];

  const ovr = wrestler.ovr ?? 70;
  const sat = wrestler.psychology?.careerSatisfaction ?? wrestler.morale;
  const expiryWeek = wrestler.contract?.expiryWeek ?? currentWeek + wrestler.contractWeeks;
  const weeksRemaining = Math.max(0, expiryWeek - currentWeek);
  const isExpiring = weeksRemaining <= 16;
  const isHotStreak = wrestler.momentum >= 74 || wrestler.popularity >= 76;
  const isYoungProspect = wrestler.age <= 25 && (wrestler.potential ?? ovr) >= 82;

  const matches: Array<WrestlerRivalInterest & { score: number }> = [];

  for (const lig of leagues) {
    if (lig.status === 'cerrada' || lig.status === 'fusionada') continue;
    if (wrestler.originLeagueId && lig.id === wrestler.originLeagueId) continue;
    if (lig.budget < Math.max(95000, wrestler.signingBonus + 50000)) continue;
    if (wrestler.gender === 'F' && !lig.championships.some((c) => c.division === 'Femenina')) {
      continue;
    }

    let score = 0;
    const reasons: string[] = [];

    if (lig.prestige >= 78) {
      if (ovr >= 82 || (wrestler.popularity >= 78 && wrestler.momentum >= 75)) {
        score += 48 + (ovr - 80) * 3;
        reasons.push(`Estrella OVR ${ovr} en gran momento`);
      } else if (isExpiring && ovr >= 76) {
        score += 34;
        reasons.push(`Contrato próximo a vencer (${weeksRemaining} sem.)`);
      }
    } else if (lig.prestige >= 60) {
      if (ovr >= 74 && (isHotStreak || isExpiring || sat < 58)) {
        score += 36;
        if (sat < 58) reasons.push('Vestidor tenso / posible salida');
        else if (isExpiring) reasons.push(`Contrato expira pronto (${weeksRemaining} sem.)`);
        else reasons.push(`Alto momentum (${wrestler.momentum}%)`);
      }
    } else if (isYoungProspect || isExpiring || sat < 55) {
      score += 24;
      if (isYoungProspect) reasons.push(`Joven promesa (POT ${wrestler.potential ?? ovr})`);
      else reasons.push('Busca refuerzo inmediato');
    }

    if (lig.philosophy === 'Strong Style y Dojo' && (wrestler.style === 'Técnico' || wrestler.nationality === 'JP')) {
      score += 18;
      if (reasons.length === 0) reasons.push('Encaja en su estilo Strong Style');
    } else if (lig.philosophy === 'Tradición y Máscaras' && (wrestler.style === 'Aéreo' || wrestler.nationality === 'MX')) {
      score += 18;
      if (reasons.length === 0) reasons.push('Perfil ideal de lucha libre');
    } else if (lig.philosophy === 'Caos Hardcore' && (wrestler.style === 'Brawler' || wrestler.style === 'Powerhouse')) {
      score += 16;
      if (reasons.length === 0) reasons.push('Estilo físico/hardcore buscado');
    } else if (lig.philosophy === 'Cantera y Desarrollo' && isYoungProspect) {
      score += 20;
      if (reasons.length === 0) reasons.push(`Cantera busca sub-25 (POT ${wrestler.potential ?? ovr})`);
    } else if (lig.philosophy === 'Espectáculo y Ratings' && (wrestler.mic >= 78 || wrestler.popularity >= 77)) {
      score += 16;
      if (reasons.length === 0) reasons.push('Gran arrastre televisivo');
    }

    if (lig.country === wrestler.nationality && (ovr >= 73 || isHotStreak || isExpiring)) {
      score += 10;
    }

    if (score >= 42) {
      const urgency: 'alta' | 'media' =
        score >= 62 || (isExpiring && ovr >= 75) || (sat < 52 && ovr >= 74)
          ? 'alta'
          : 'media';
      matches.push({
        leagueId: lig.id,
        leagueName: lig.name,
        shortCode: lig.shortCode,
        country: lig.country,
        urgency,
        reason: reasons[0] ?? `Interés en talento OVR ${ovr}`,
        score,
      });
    }
  }

  return matches
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ score: _score, ...rest }) => rest);
}
