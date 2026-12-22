import { COUNTRIES } from '../data/brands';
import { enforceUniqueAvatarsAndPhotos, pickCharacterGearColor } from '../data/avatars';
import { pickUniqueName } from '../data/ecosystemGenerator';
import { getPortraitEntry, pickBestPortraitForWrestler } from '../data/portraits';
import {
  buildUniqueBiography,
  pickUniqueAlias,
  pickUniqueFinisher,
} from '../data/wrestlerIdentities';
import {
  calculateWrestlerOvr,
  calculateWrestlerPotential,
  clamp,
  createCompleteWrestler,
  engineRandom,
  hashNum,
} from '../data/wrestlerFactory';
import {
  AcademyHistoryRecord,
  AcademyProspect,
  CareerState,
  CountryCode,
  Gender,
  MotivationType,
  PotentialArchetype,
  PromotionBusinessPersonality,
  PromotionFacilities,
  RivalPromotion,
  ScoutSpecialist,
  ScoutingMission,
  ScoutingMissionFocus,
  ScoutingPrecisionLevel,
  ScoutingReport,
  WorldNewsItem,
  Wrestler,
  WrestlerPersonality,
  WrestlingStyle,
} from '../types/game';
import { calculateMarketValue } from './negotiations';

export interface PublicScoutingReport {
  id: string;
  week: number;
  scoutId: string;
  scoutName: string;
  source: ScoutingReport['source'];
  wrestlerId: string;
  wrestlerName: string;
  promotionName: string;
  nationality: CountryCode;
  age?: number;
  style?: WrestlingStyle;
  popularity?: number;
  stamina?: number;
  ovr: number;
  potentialMin: number;
  potentialMax: number;
  precisionLevel: ScoutingPrecisionLevel;
  discoveryPct: number;
  potentialDiscovered: boolean;
  confirmedPotential?: number;
  personality: WrestlerPersonality;
  motivation: MotivationType;
  estimatedSalary: number;
  estimatedFee?: number;
  interestLevel?: 'bajo' | 'medio' | 'alto';
  contractWeeksLeft?: number;
  strengths?: string[];
  weaknesses?: string[];
  verdict: string;
  highlights: string[];
}

export interface PublicAcademyProspect {
  id: string;
  name: string;
  alias: string;
  gender: Gender;
  nationality: CountryCode;
  age: number;
  style: WrestlingStyle;
  potentialMin: number;
  potentialMax: number;
  precisionLevel: ScoutingPrecisionLevel;
  discoveryPct: number;
  potentialDiscovered: boolean;
  confirmedPotential?: number;
  currentOvr: number;
  skill: number;
  mic: number;
  charisma: number;
  progressPct: number;
  mentorWrestlerId?: string | null;
  loanedToLeagueId?: string | null;
  loanedToLeagueName?: string;
  loanWeeksRemaining?: number;
  readyForPromotion: boolean;
  portraitUrl: string;
  avatar: AcademyProspect['avatar'];
  finisher: string;
  bio: string;
  personality: WrestlerPersonality;
  motivations: MotivationType[];
  preferredCountries: CountryCode[];
  preferredBusinessPersonalities: PromotionBusinessPersonality[];
  competingOffers: NonNullable<AcademyProspect['competingOffers']>;
  rejectionHistory: string[];
  createdWeek: number;
}

/** Deterministic hidden potential archetype derived purely from stable entity id. */
export function getDeterministicPotentialArchetype(id: string): PotentialArchetype {
  const bucket = hashNum(`pot_arch_${id}`) % 100;
  if (bucket < 14) return 'prodigio';
  if (bucket < 32) return 'late_bloomer';
  if (bucket < 46) return 'fracaso';
  return 'estandar';
}

export function getPrecisionLevelFromDiscovery(discoveryPct: number): ScoutingPrecisionLevel {
  if (discoveryPct >= 95) return 'exacta';
  if (discoveryPct >= 72) return 'alta';
  if (discoveryPct >= 45) return 'media';
  return 'baja';
}

export function computeScoutingPotentialRange(params: {
  truePotential: number;
  accuracy: number;
  scoutExperience?: number;
  scoutEvaluation?: number;
  regionalKnowledge?: number;
  scoutedCount?: number;
  allowEstimateError?: boolean;
  idSeed: string;
}): {
  potentialMin: number;
  potentialMax: number;
  discoveryPct: number;
  precisionLevel: ScoutingPrecisionLevel;
  potentialDiscovered: boolean;
  hadEstimateMiss: boolean;
} {
  const exp = params.scoutExperience ?? 20;
  const evalBonus = params.scoutEvaluation !== undefined ? (params.scoutEvaluation - 70) * 0.14 : 0;
  const regBonus = params.regionalKnowledge !== undefined ? (params.regionalKnowledge - 50) * 0.12 : 0;
  const count = Math.max(1, params.scoutedCount ?? 1);
  const discoveryPct = clamp(
    Math.round(params.accuracy * 0.42 + exp * 0.25 + evalBonus + regBonus + (count - 1) * 22),
    20,
    100
  );
  const precisionLevel = getPrecisionLevelFromDiscovery(discoveryPct);
  const potentialDiscovered = precisionLevel === 'exacta';
  if (potentialDiscovered) {
    return {
      potentialMin: params.truePotential,
      potentialMax: params.truePotential,
      discoveryPct: 100,
      precisionLevel: 'exacta',
      potentialDiscovered: true,
      hadEstimateMiss: false,
    };
  }
  const baseSpread = Math.max(2, Math.round((100 - discoveryPct) / 9));
  const noiseBias = (hashNum(`scout_bias_${params.idSeed}`) % (baseSpread * 2 + 1)) - baseSpread;

  // Realistic FM-style scouting fallibility: low-precision reports can occasionally shift
  // slightly outside the true potential until re-scouted with higher confidence.
  const canMiss = Boolean(params.allowEstimateError) && discoveryPct < 58;
  const missRoll = hashNum(`scout_miss_${params.idSeed}`) % 100;
  let hadEstimateMiss = false;
  let center = clamp(params.truePotential + Math.round(noiseBias * 0.35), 62, 95);
  let potentialMin = clamp(center - baseSpread, 58, params.truePotential);
  let potentialMax = clamp(center + baseSpread, params.truePotential, 96);

  if (canMiss && missRoll < 26) {
    const shiftDir = missRoll < 13 ? 1 : -1; // overestimate bust risk OR underestimate hidden gem
    const drift = baseSpread + 2 + (hashNum(`scout_drift_${params.idSeed}`) % 3);
    center = clamp(params.truePotential + shiftDir * drift, 60, 93);
    potentialMin = clamp(center - baseSpread, 58, 92);
    potentialMax = clamp(center + baseSpread, 62, 96);
    hadEstimateMiss =
      params.truePotential < potentialMin || params.truePotential > potentialMax;
  }

  return {
    potentialMin: Math.min(potentialMin, potentialMax - 1),
    potentialMax: Math.max(potentialMax, potentialMin + 1),
    discoveryPct,
    precisionLevel,
    potentialDiscovered: false,
    hadEstimateMiss,
  };
}

/**
 * Privacy projection: NEVER exposes `truePotential` or `hadEstimateMiss` until `potentialDiscovered === true`.
 */
export function getPublicScoutingReport(report: ScoutingReport): PublicScoutingReport {
  const discovered = Boolean(report.potentialDiscovered || report.precisionLevel === 'exacta');
  const precisionLevel =
    report.precisionLevel ?? (discovered ? 'exacta' : getPrecisionLevelFromDiscovery(report.discoveryPct ?? 48));
  const discoveryPct = report.discoveryPct ?? (discovered ? 100 : 48);
  return {
    id: report.id,
    week: report.week,
    scoutId: report.scoutId,
    scoutName: report.scoutName,
    source: report.source,
    wrestlerId: report.wrestlerId,
    wrestlerName: report.wrestlerName,
    promotionName: report.promotionName,
    nationality: report.nationality,
    age: report.age,
    style: report.style,
    popularity: discoveryPct >= 45 ? report.popularity : undefined,
    stamina: discoveryPct >= 60 ? report.stamina : undefined,
    ovr: report.ovr,
    potentialMin: discovered ? report.truePotential : report.potentialMin,
    potentialMax: discovered ? report.truePotential : report.potentialMax,
    precisionLevel,
    discoveryPct,
    potentialDiscovered: discovered,
    confirmedPotential: discovered ? report.truePotential : undefined,
    personality: report.personality,
    motivation: report.motivation,
    estimatedSalary: report.estimatedSalary,
    estimatedFee: report.estimatedFee,
    interestLevel: report.interestLevel,
    contractWeeksLeft: report.contractWeeksLeft,
    strengths: report.strengths ? [...report.strengths] : undefined,
    weaknesses: report.weaknesses ? [...report.weaknesses] : undefined,
    verdict: report.verdict,
    highlights: [...report.highlights],
  };
}

/**
 * Privacy projection: NEVER exposes `truePotential` or `potentialArchetype` before discovery.
 */
export function getPublicAcademyProspect(prospect: AcademyProspect): PublicAcademyProspect {
  const discovered = Boolean(prospect.potentialDiscovered || prospect.precisionLevel === 'exacta');
  const precisionLevel =
    prospect.precisionLevel ?? (discovered ? 'exacta' : getPrecisionLevelFromDiscovery(prospect.discoveryPct ?? 35));
  const discoveryPct = prospect.discoveryPct ?? (discovered ? 100 : 35);
  return {
    id: prospect.id,
    name: prospect.name,
    alias: prospect.alias,
    gender: prospect.gender,
    nationality: prospect.nationality,
    age: prospect.age,
    style: prospect.style,
    potentialMin: discovered ? prospect.truePotential : prospect.potentialMin,
    potentialMax: discovered ? prospect.truePotential : prospect.potentialMax,
    precisionLevel,
    discoveryPct,
    potentialDiscovered: discovered,
    confirmedPotential: discovered ? prospect.truePotential : undefined,
    currentOvr: prospect.currentOvr,
    skill: prospect.skill,
    mic: prospect.mic,
    charisma: prospect.charisma,
    progressPct: prospect.progressPct,
    mentorWrestlerId: prospect.mentorWrestlerId,
    loanedToLeagueId: prospect.loanedToLeagueId,
    loanedToLeagueName: prospect.loanedToLeagueName,
    loanWeeksRemaining: prospect.loanWeeksRemaining,
    readyForPromotion: prospect.readyForPromotion,
    portraitUrl: prospect.portraitUrl,
    avatar: prospect.avatar,
    finisher: prospect.finisher,
    bio: prospect.bio,
    personality: prospect.personality,
    motivations: prospect.motivations ?? ['Desarrollo'],
    preferredCountries: prospect.preferredCountries ?? [prospect.nationality],
    preferredBusinessPersonalities: prospect.preferredBusinessPersonalities ?? ['Juvenil'],
    competingOffers: prospect.competingOffers ?? [],
    rejectionHistory: prospect.rejectionHistory ?? [],
    createdWeek: prospect.createdWeek,
  };
}

/**
 * Searches public scouting reports strictly on visible fields (never matches hidden truePotential).
 */
export function searchPublicScoutingReports(
  reports: ScoutingReport[],
  query: string
): PublicScoutingReport[] {
  const q = query.trim().toLowerCase();
  const projected = reports.map(getPublicScoutingReport);
  if (!q) return projected;
  return projected.filter((r) => {
    const visiblePot = r.potentialDiscovered && r.confirmedPotential !== undefined
      ? String(r.confirmedPotential)
      : `${r.potentialMin}-${r.potentialMax}`;
    return (
      r.wrestlerName.toLowerCase().includes(q) ||
      r.promotionName.toLowerCase().includes(q) ||
      r.scoutName.toLowerCase().includes(q) ||
      r.nationality.toLowerCase().includes(q) ||
      r.verdict.toLowerCase().includes(q) ||
      r.precisionLevel.toLowerCase().includes(q) ||
      visiblePot.toLowerCase().includes(q)
    );
  });
}

/** Evaluates whether a prospect accepts a contract offer or rejects it for sporting, financial, or personal reasons. */
export function evaluateProspectOffer(
  prospect: AcademyProspect,
  offer: {
    weeklySalary: number;
    promotionCountry: CountryCode;
    promotionPrestige: number;
    businessPersonality?: PromotionBusinessPersonality;
    promisedMinutes?: boolean;
  }
): { accepted: boolean; reasonCategory?: 'deportiva' | 'economica' | 'personal'; reason: string } {
  const minSalary = Math.max(2400, Math.round(2200 + (prospect.currentOvr - 58) * 140));
  const bestCompeting = Math.max(
    0,
    ...(prospect.competingOffers ?? []).map((o) => o.offeredSalary)
  );
  if (offer.weeklySalary < minSalary || (bestCompeting > 0 && offer.weeklySalary < bestCompeting * 0.92)) {
    return {
      accepted: false,
      reasonCategory: 'economica',
      reason:
        bestCompeting > offer.weeklySalary
          ? `Rechazó por motivo económico: tiene una puja rival superior ($${bestCompeting.toLocaleString('es-ES')}/sem).`
          : `Rechazó por motivo económico: espera al menos $${minSalary.toLocaleString('es-ES')}/sem.`,
    };
  }
  const prefersHome = (prospect.preferredCountries ?? [prospect.nationality]).includes(offer.promotionCountry);
  const prefersStyle =
    !offer.businessPersonality ||
    !prospect.preferredBusinessPersonalities?.length ||
    prospect.preferredBusinessPersonalities.includes(offer.businessPersonality);
  if (!prefersHome && offer.promotionPrestige < 62 && (prospect.motivations ?? []).includes('Lealtad')) {
    return {
      accepted: false,
      reasonCategory: 'personal',
      reason: `Rechazó por motivo personal: prefiere continuar cerca de su región (${COUNTRIES[prospect.nationality].name}).`,
    };
  }
  if (!prefersStyle && offer.promisedMinutes === false && offer.promotionPrestige < 70) {
    return {
      accepted: false,
      reasonCategory: 'deportiva',
      reason: `Rechazó por motivo deportivo: busca minutos garantizados en un proyecto afín a su estilo.`,
    };
  }
  return {
    accepted: true,
    reason: `${prospect.name} acepta el proyecto deportivo y económico ofrecido.`,
  };
}

export const DEFAULT_FACILITIES: PromotionFacilities = {
  academyLevel: 1,
  medicalLevel: 1,
  productionLevel: 1,
  merchLevel: 1,
};

export const FACILITY_META: Record<
  keyof PromotionFacilities,
  { label: string; shortDesc: string; weeklyUpkeepPerExtraLevel: number; baseUpgradeCost: number }
> = {
  academyLevel: {
    label: 'Academia y Dojo',
    shortDesc: 'Acelera progreso de prospectos juveniles y mejora el entrenamiento del roster.',
    weeklyUpkeepPerExtraLevel: 2600,
    baseUpgradeCost: 48000,
  },
  medicalLevel: {
    label: 'Centro Médico',
    shortDesc: 'Reduce riesgo de lesión (-18% por nivel) y acelera recuperación física.',
    weeklyUpkeepPerExtraLevel: 2400,
    baseUpgradeCost: 44000,
  },
  productionLevel: {
    label: 'Producción TV',
    shortDesc: 'Eleva calidad escénica (+0.04★ por nivel extra) y prestigio de transmisión.',
    weeklyUpkeepPerExtraLevel: 3200,
    baseUpgradeCost: 56000,
  },
  merchLevel: {
    label: 'Tienda y Merchandising',
    shortDesc: 'Potencia ingresos por mercancía (+8% por nivel extra) de estrellas y facciones.',
    weeklyUpkeepPerExtraLevel: 1800,
    baseUpgradeCost: 42000,
  },
};

export function getFacilityUpgradeCost(key: keyof PromotionFacilities, currentLevel: number): number {
  if (currentLevel >= 4) return 0;
  return Math.round(FACILITY_META[key].baseUpgradeCost * (currentLevel === 1 ? 1 : currentLevel === 2 ? 1.55 : 2.25));
}

export function getFacilitiesWeeklyUpkeep(facilities?: PromotionFacilities): number {
  const f = facilities ?? DEFAULT_FACILITIES;
  // Level 1 baseline is $0 extra upkeep so default campaigns preserve baseline economic curves.
  return (
    Math.max(0, f.academyLevel - 1) * FACILITY_META.academyLevel.weeklyUpkeepPerExtraLevel +
    Math.max(0, f.medicalLevel - 1) * FACILITY_META.medicalLevel.weeklyUpkeepPerExtraLevel +
    Math.max(0, f.productionLevel - 1) * FACILITY_META.productionLevel.weeklyUpkeepPerExtraLevel +
    Math.max(0, f.merchLevel - 1) * FACILITY_META.merchLevel.weeklyUpkeepPerExtraLevel
  );
}

export const SCOUT_SPECIALISTS_CATALOG: ScoutSpecialist[] = [
  {
    id: 'scout_mx_aereo',
    name: 'Héctor "El Radar" Valdés',
    nationality: 'MX',
    specialty: 'Aéreo',
    focusCountry: 'MX',
    accuracy: 86,
    networkLevel: 4,
    experience: 62,
    evaluation: 84,
    reputation: 79,
    regionalKnowledge: { MX: 94, US: 68, CA: 45, UK: 38, JP: 42 },
    weeklyCost: 2200,
    hireCost: 14000,
    bio: 'Veterano promotor de arenas mexicanas especializado en detectar voladores enmascarados.',
  },
  {
    id: 'scout_jp_dojo',
    name: 'Kenji Takahashi',
    nationality: 'JP',
    specialty: 'Técnico',
    focusCountry: 'JP',
    accuracy: 90,
    networkLevel: 4,
    experience: 78,
    evaluation: 91,
    reputation: 86,
    regionalKnowledge: { JP: 96, UK: 64, US: 58, MX: 50, CA: 48 },
    weeklyCost: 2600,
    hireCost: 18000,
    bio: 'Ex instructor de dojo en Tokio con acceso directo a jóvenes técnicos y talento joshi.',
  },
  {
    id: 'scout_us_show',
    name: 'Marcus Vance',
    nationality: 'US',
    specialty: 'Showman',
    focusCountry: 'US',
    accuracy: 84,
    networkLevel: 3,
    experience: 48,
    evaluation: 81,
    reputation: 76,
    regionalKnowledge: { US: 90, CA: 74, MX: 56, UK: 52, JP: 38 },
    weeklyCost: 2400,
    hireCost: 16000,
    bio: 'Cazatalentos televisivo experto en carisma al micrófono y atletas de alto impacto.',
  },
  {
    id: 'scout_uk_catch',
    name: 'Alistair Finch',
    nationality: 'UK',
    specialty: 'Brawler',
    focusCountry: 'UK',
    accuracy: 82,
    networkLevel: 3,
    experience: 54,
    evaluation: 80,
    reputation: 72,
    regionalKnowledge: { UK: 92, CA: 66, US: 60, JP: 46, MX: 36 },
    weeklyCost: 2000,
    hireCost: 13000,
    bio: 'Ojeador británico conectado con el circuito europeo y canadiense de llaveo clásico.',
  },
  {
    id: 'scout_global_elite',
    name: 'Elena Korhonen',
    nationality: 'CA',
    specialty: 'Global',
    focusCountry: 'ALL',
    accuracy: 92,
    networkLevel: 5,
    experience: 88,
    evaluation: 93,
    reputation: 94,
    regionalKnowledge: { CA: 92, US: 88, UK: 86, JP: 82, MX: 80 },
    weeklyCost: 3400,
    hireCost: 24000,
    bio: 'Directora internacional de scouting capaz de rastrear joyas ocultas en los 5 países.',
  },
];

function collectAllUsedVisuals(state: CareerState) {
  const all = [
    ...state.roster,
    ...state.leagues.flatMap((l) => l.roster),
    ...state.freeAgents,
    ...state.retiredLegends,
  ];
  return {
    usedNames: new Set(all.map((w) => w.name.toLowerCase())),
    usedAliases: new Set(all.map((w) => w.alias.toLowerCase())),
    usedFinishers: new Set(all.map((w) => w.finisher.toLowerCase())),
    usedBios: new Set(all.map((w) => w.bio.toLowerCase())),
    usedPortraits: new Set([
      ...all.map((w) => w.portraitUrl).filter(Boolean),
      ...(state.academyProspects ?? []).map((p) => p.portraitUrl).filter(Boolean),
    ]),
  };
}

export function generateAcademyProspect(
  state: CareerState,
  countryOverride?: CountryCode,
  styleOverride?: WrestlingStyle,
  seedSuffix = ''
): AcademyProspect {
  const visuals = collectAllUsedVisuals(state);
  const styles: WrestlingStyle[] = ['Aéreo', 'Técnico', 'Powerhouse', 'Brawler', 'Showman'];
  const personalities: WrestlerPersonality[] = [
    'Temerario Carismático',
    'Guerrero Estoico',
    'Líder Noble',
    'Calculador Frío',
    'Rebelde Imparable',
  ];
  const style = styleOverride ?? styles[Math.floor(engineRandom() * styles.length)];
  const country = countryOverride ?? state.brand.country;
  const allowFemale = state.womensDivisionUnlocked !== false && engineRandom() < 0.35;
  const gender: Gender = allowFemale ? 'F' : 'M';
  const age = 18 + Math.floor(engineRandom() * 4);
  const id = `acad_pr_${state.week}_${seedSuffix}_${Math.floor(engineRandom() * 99999)}`;

  const portraitUrl = pickBestPortraitForWrestler(
    {
      id,
      gender,
      style,
      nationality: country,
      age,
      avatar: { maskType: country === 'MX' && style === 'Aéreo' ? 'azteca' : 'none' },
    },
    visuals.usedPortraits,
    undefined,
    { strictUnused: true, strictRegion: true }
  );
  const meta = portraitUrl ? getPortraitEntry(portraitUrl) : undefined;
  const finalCountry =
    meta && meta.regions.length > 0 && !meta.regions.includes(country) ? meta.regions[0] : country;

  const name = pickUniqueName(finalCountry, gender, id, visuals.usedNames);
  const alias = pickUniqueAlias({
    country: finalCountry,
    gender,
    style,
    seed: id,
    usedAliases: visuals.usedAliases,
  });
  const finisher = pickUniqueFinisher({
    country: finalCountry,
    style,
    seed: id,
    usedFinishers: visuals.usedFinishers,
  });
  const personality = personalities[Math.floor(engineRandom() * personalities.length)];
  const bio = buildUniqueBiography({
    id,
    name,
    alias,
    gender,
    age,
    nationality: finalCountry,
    style,
    alignment: 'Face',
    personality,
    finisher,
    promotionName: `${state.brand.name} Dojo`,
    tier: 'Promesa',
    masked: meta ? Boolean(meta.masked) : finalCountry === 'MX' && style === 'Aéreo',
    visualTrait: meta?.bioTrait,
    usedBios: visuals.usedBios,
  });

  const academyLvl = state.facilities?.academyLevel ?? 1;
  const baseSkill = 60 + Math.floor(engineRandom() * 7) + (academyLvl - 1) * 2;
  const baseMic = 56 + Math.floor(engineRandom() * 9) + (academyLvl - 1);
  const baseCharisma = 60 + Math.floor(engineRandom() * 8) + (academyLvl - 1);
  const currentOvr = calculateWrestlerOvr({
    skill: baseSkill,
    mic: baseMic,
    popularity: 42,
    momentum: 55,
  });
  const archetype = getDeterministicPotentialArchetype(id);
  const archDelta =
    archetype === 'prodigio'
      ? 6
      : archetype === 'late_bloomer'
      ? 4
      : archetype === 'fracaso'
      ? -7
      : 0;
  const rawTruePotential = 79 + Math.floor(engineRandom() * 11) + (academyLvl - 1) * 2 + archDelta;
  const truePotential = clamp(rawTruePotential, Math.max(70, currentOvr + 6), 95);
  const initialRange = computeScoutingPotentialRange({
    truePotential,
    accuracy: 62 + (academyLvl - 1) * 6,
    scoutExperience: 24,
    scoutedCount: 1,
    idSeed: id,
  });

  const motivationPool: MotivationType[] = ['Desarrollo', 'Legado', 'Dinero', 'Ambición', 'Lealtad'];
  const m1 = motivationPool[hashNum(`m1_${id}`) % motivationPool.length];
  const m2 = motivationPool[(hashNum(`m2_${id}`) + 1) % motivationPool.length];
  const motivations: MotivationType[] = m1 === m2 ? [m1] : [m1, m2];

  const bizPrefsByStyle: Record<WrestlingStyle, PromotionBusinessPersonality[]> = {
    Aéreo: ['Espectacular', 'Tradicional', 'Internacional'],
    Técnico: ['Deportiva', 'Tradicional', 'Juvenil'],
    Powerhouse: ['Entretenimiento', 'Internacional', 'Deportiva'],
    Brawler: ['Hardcore', 'Deportiva', 'Entretenimiento'],
    Showman: ['Entretenimiento', 'Espectacular', 'Internacional'],
  };
  const preferredCountries: CountryCode[] =
    finalCountry === 'MX'
      ? ['MX', 'US']
      : finalCountry === 'JP'
      ? ['JP', 'UK']
      : finalCountry === 'UK'
      ? ['UK', 'CA']
      : finalCountry === 'CA'
      ? ['CA', 'US']
      : ['US', 'CA'];

  const builtAvatar = createCompleteWrestler({
    id,
    name,
    alias,
    bio,
    age,
    gender,
    nationality: finalCountry,
    personality,
    style,
    alignment: 'Face',
    tier: 'Promesa',
    skill: baseSkill,
    mic: baseMic,
    charisma: baseCharisma,
    popularity: 42,
    salary: 2600,
    finisher,
    portraitUrl,
    accentColor: pickCharacterGearColor(id),
    currentWeek: state.week,
  }).avatar;

  return {
    id,
    name,
    alias,
    gender,
    nationality: finalCountry,
    age,
    style,
    potentialMin: initialRange.potentialMin,
    potentialMax: initialRange.potentialMax,
    truePotential,
    potentialArchetype: archetype,
    precisionLevel: initialRange.precisionLevel,
    discoveryPct: initialRange.discoveryPct,
    potentialDiscovered: initialRange.potentialDiscovered,
    scoutedCount: 1,
    currentOvr,
    skill: baseSkill,
    mic: baseMic,
    charisma: baseCharisma,
    progressPct: 35,
    mentorWrestlerId: null,
    loanedToLeagueId: null,
    readyForPromotion: false,
    portraitUrl,
    avatar: builtAvatar,
    finisher,
    bio,
    personality,
    motivations,
    preferredCountries,
    preferredBusinessPersonalities: bizPrefsByStyle[style],
    competingOffers: [],
    rejectionHistory: [],
    createdWeek: state.week,
  };
}

export function seedInitialAcademyProspects(state: CareerState): AcademyProspect[] {
  if (state.academyProspects && state.academyProspects.length > 0) {
    return state.academyProspects;
  }
  const first = generateAcademyProspect(state, state.brand.country, 'Aéreo', 'seed1');
  const second = generateAcademyProspect(
    { ...state, academyProspects: [first] },
    state.brand.country,
    'Técnico',
    'seed2'
  );
  return [first, second];
}

export function hireScoutSpecialist(
  state: CareerState,
  scoutId: string
): { ok: boolean; message: string; nextState: CareerState } {
  const existing = state.scouts ?? [];
  if (existing.some((s) => s.id === scoutId)) {
    return { ok: false, message: 'Ese ojeador ya trabaja en tu departamento de scouting.', nextState: state };
  }
  if (existing.length >= 3) {
    return { ok: false, message: 'Ya tienes el máximo de 3 ojeadores activos.', nextState: state };
  }
  const spec = SCOUT_SPECIALISTS_CATALOG.find((s) => s.id === scoutId);
  if (!spec) {
    return { ok: false, message: 'Ojeador no encontrado.', nextState: state };
  }
  if (state.budget < spec.hireCost) {
    return { ok: false, message: `Fondos insuficientes ($${spec.hireCost.toLocaleString('es-ES')}).`, nextState: state };
  }
  return {
    ok: true,
    message: `${spec.name} contratado para tu red de scouting (-$${spec.hireCost.toLocaleString('es-ES')}).`,
    nextState: {
      ...state,
      budget: state.budget - spec.hireCost,
      scouts: [...existing, spec],
    },
  };
}

export function fireScoutSpecialist(
  state: CareerState,
  scoutId: string
): { ok: boolean; message: string; nextState: CareerState } {
  const existing = state.scouts ?? [];
  const target = existing.find((s) => s.id === scoutId);
  if (!target) return { ok: false, message: 'Ojeador no encontrado.', nextState: state };
  return {
    ok: true,
    message: `${target.name} finalizó su servicio de ojeador.`,
    nextState: {
      ...state,
      scouts: existing.filter((s) => s.id !== scoutId),
      activeScoutingMissions: (state.activeScoutingMissions ?? []).filter((m) => m.scoutId !== scoutId),
    },
  };
}

export function launchScoutingMission(
  state: CareerState,
  params: {
    scoutId: string;
    targetRegion: CountryCode | 'ALL';
    targetStyle: WrestlingStyle | 'Todos';
    focus: ScoutingMissionFocus;
  }
): { ok: boolean; message: string; nextState: CareerState } {
  const scout = (state.scouts ?? []).find((s) => s.id === params.scoutId);
  if (!scout) {
    return { ok: false, message: 'Contrata primero al ojeador antes de enviar una misión.', nextState: state };
  }
  const active = state.activeScoutingMissions ?? [];
  if (active.some((m) => m.scoutId === scout.id && !m.completed)) {
    return { ok: false, message: `${scout.name} ya está en una misión activa.`, nextState: state };
  }
  const isGlobal = params.targetRegion === 'ALL';
  const focusDurationBoost = params.focus === 'academias' || params.focus === 'indies' ? 1 : 0;
  const durationWeeks = (isGlobal ? 3 : 2) + focusDurationBoost;
  const baseCost = isGlobal ? 11000 : 7500;
  const focusCostDelta =
    params.focus === 'academias' ? 1500 : params.focus === 'expirando' ? 1000 : params.focus === 'indies' ? -500 : 0;
  const cost = Math.max(5500, baseCost + focusCostDelta);
  if (state.budget < cost) {
    return { ok: false, message: `Presupuesto insuficiente ($${cost.toLocaleString('es-ES')}).`, nextState: state };
  }
  const mission: ScoutingMission = {
    id: `sm_${state.week}_${scout.id}_${Math.floor(Math.random() * 9999)}`,
    scoutId: scout.id,
    scoutName: scout.name,
    targetRegion: params.targetRegion,
    targetStyle: params.targetStyle,
    focus: params.focus,
    startWeek: state.week,
    durationWeeks,
    weeksRemaining: durationWeeks,
    cost,
    completed: false,
  };
  return {
    ok: true,
    message: `Misión iniciada con ${scout.name} (${durationWeeks} sem., -$${cost.toLocaleString('es-ES')}).`,
    nextState: {
      ...state,
      budget: state.budget - cost,
      activeScoutingMissions: [mission, ...active],
    },
  };
}

function buildWrestlerStrengthsAndWeaknesses(w: Wrestler): {
  strengths: string[];
  weaknesses: string[];
} {
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  if (w.skill >= 82) strengths.push('Gran técnica en el ring');
  if (w.mic >= 80) strengths.push('Dominio al micrófono');
  if (w.charisma >= 82) strengths.push('Carisma estelar');
  if (w.popularity >= 80) strengths.push('Arrastre de taquilla');
  if (w.age <= 24) strengths.push('Alto margen de crecimiento');
  if ((w.stamina ?? 85) >= 85) strengths.push('Excelente condición física');

  if (w.skill < 68) weaknesses.push('Pulir ejecución en lona');
  if (w.mic < 66) weaknesses.push('Promo limitada');
  if ((w.stamina ?? 85) < 62) weaknesses.push('Desgaste físico notable');
  if (w.age >= 36) weaknesses.push('Veteranía / declive próximo');
  if ((w.injuryHistoryCount ?? 0) >= 2) weaknesses.push('Historial de lesiones');
  if (w.popularity < 52) weaknesses.push('Bajo reconocimiento actual');

  if (strengths.length === 0) strengths.push('Perfil equilibrado');
  if (weaknesses.length === 0) weaknesses.push('Sin carencias graves');
  return { strengths: strengths.slice(0, 3), weaknesses: weaknesses.slice(0, 2) };
}

function estimateInterestLevel(w: Wrestler, companyPrestige: number, isExpiring: boolean): 'bajo' | 'medio' | 'alto' {
  const sat = w.morale ?? w.psychology?.careerSatisfaction ?? 70;
  if (isExpiring || sat < 56 || companyPrestige >= (w.ovr ?? 70) - 8) return 'alto';
  if (companyPrestige >= 55 || sat < 72) return 'medio';
  return 'bajo';
}

export function progressScoutingMissionsWeek(
  state: CareerState
): {
  activeMissions: ScoutingMission[];
  newReports: ScoutingReport[];
  discoveredProspects: AcademyProspect[];
  scoutWeeklyPayroll: number;
  newsItems: WorldNewsItem[];
  updatedScouts: ScoutSpecialist[];
} {
  const scouts = state.scouts ?? [];
  const scoutWeeklyPayroll = scouts.reduce((s, sc) => s + sc.weeklyCost, 0);
  const updatedScouts: ScoutSpecialist[] = scouts.map((sc) => ({
    ...sc,
    regionalKnowledge: sc.regionalKnowledge ? { ...sc.regionalKnowledge } : undefined,
  }));
  const activeMissions: ScoutingMission[] = [];
  const newReports: ScoutingReport[] = [];
  const discoveredProspects: AcademyProspect[] = [];
  const newsItems: WorldNewsItem[] = [];
  const academyBonus = Math.max(0, (state.facilities?.academyLevel ?? 1) - 1) * 4;
  const prestigeBonus = state.prestige >= 75 ? 4 : state.prestige >= 55 ? 2 : 0;

  for (const mission of state.activeScoutingMissions ?? []) {
    if (mission.completed) continue;
    const rem = mission.weeksRemaining - 1;
    if (rem > 0) {
      activeMissions.push({ ...mission, weeksRemaining: rem });
      continue;
    }

    const scout = updatedScouts.find((s) => s.id === mission.scoutId);
    const accuracy = clamp((scout?.accuracy ?? 80) + prestigeBonus, 50, 99);
    const scoutExp = scout?.experience ?? 30;
    const scoutEval = scout?.evaluation ?? accuracy;
    const targetRegionKnowledge =
      mission.targetRegion === 'ALL'
        ? 65
        : scout?.regionalKnowledge?.[mission.targetRegion] ??
          (scout?.focusCountry === mission.targetRegion ? 86 : 48);

    // Reward scout experience & regional knowledge on completed mission
    if (scout) {
      scout.experience = Math.min(100, (scout.experience ?? 30) + 3);
      if (mission.targetRegion !== 'ALL') {
        scout.regionalKnowledge = scout.regionalKnowledge ?? {};
        scout.regionalKnowledge[mission.targetRegion] = Math.min(
          100,
          (scout.regionalKnowledge[mission.targetRegion] ?? 48) + 4
        );
      }
    }

    const prevReportsMap = new Map<string, number>();
    for (const r of [...(state.scoutingReports ?? []), ...newReports]) {
      prevReportsMap.set(r.wrestlerId, Math.max(prevReportsMap.get(r.wrestlerId) ?? 0, r.scoutedCount ?? 1));
    }

    if (mission.focus === 'juveniles' || mission.focus === 'academias') {
      const recruitCount = mission.focus === 'academias' && academyBonus >= 4 ? 2 : 1;
      for (let idx = 0; idx < recruitCount; idx++) {
        const region: CountryCode =
          mission.targetRegion === 'ALL'
            ? (['MX', 'JP', 'US', 'UK', 'CA'][Math.floor(engineRandom() * 5)] as CountryCode)
            : mission.targetRegion;
        const baseProspect = generateAcademyProspect(
          {
            ...state,
            academyProspects: [...(state.academyProspects ?? []), ...discoveredProspects],
          },
          region,
          mission.targetStyle === 'Todos' ? undefined : mission.targetStyle,
          `${mission.id}_${idx}`
        );
        const refined = computeScoutingPotentialRange({
          truePotential: baseProspect.truePotential,
          accuracy: accuracy + (mission.focus === 'academias' ? 3 : 0),
          scoutExperience: scoutExp,
          scoutEvaluation: scoutEval,
          regionalKnowledge: targetRegionKnowledge,
          scoutedCount: 1,
          allowEstimateError: true,
          idSeed: `${baseProspect.id}_${mission.scoutId}`,
        });
        const prospect: AcademyProspect = {
          ...baseProspect,
          potentialMin: refined.potentialMin,
          potentialMax: refined.potentialMax,
          precisionLevel: refined.precisionLevel,
          discoveryPct: refined.discoveryPct,
          potentialDiscovered: refined.potentialDiscovered,
        };
        discoveredProspects.push(prospect);
        const potLabel = refined.potentialDiscovered
          ? `${prospect.truePotential} (exacto)`
          : `${refined.potentialMin}-${refined.potentialMax}`;
        newReports.push({
          id: `rep_${state.week}_${prospect.id}`,
          week: state.week,
          scoutId: mission.scoutId,
          scoutName: mission.scoutName,
          source: mission.focus === 'academias' ? 'academia' : 'juvenil',
          wrestlerId: prospect.id,
          wrestlerName: prospect.name,
          promotionName:
            mission.focus === 'academias'
              ? `Escuela Regional (${COUNTRIES[prospect.nationality].name})`
              : `Cantera ${COUNTRIES[prospect.nationality].name}`,
          nationality: prospect.nationality,
          age: prospect.age,
          style: prospect.style,
          ovr: prospect.currentOvr,
          potentialMin: refined.potentialMin,
          potentialMax: refined.potentialMax,
          truePotential: prospect.truePotential,
          hadEstimateMiss: refined.hadEstimateMiss,
          precisionLevel: refined.precisionLevel,
          discoveryPct: refined.discoveryPct,
          potentialDiscovered: refined.potentialDiscovered,
          scoutedCount: 1,
          personality: prospect.personality,
          motivation: prospect.motivations?.[0] ?? 'Desarrollo',
          estimatedSalary: 2800,
          interestLevel: 'alto',
          strengths: ['Potencial en formación', `Estilo ${prospect.style}`],
          weaknesses: ['Inexperiencia en televisión'],
          verdict:
            mission.focus === 'academias'
              ? `Talento de academia (${prospect.age}a, ${prospect.style}) · Precisión ${refined.precisionLevel}.`
              : `Joya juvenil (${prospect.age} años, ${prospect.style}) · Precisión ${refined.precisionLevel}.`,
          highlights: [
            `Potencial estimado ${potLabel}`,
            `Remate característico: ${prospect.finisher}`,
          ],
        });
        newsItems.push({
          id: `wn_scoutjuv_${state.week}_${prospect.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: prospect.nationality,
          scope: prospect.nationality === state.brand.country ? 'nacional' : 'internacional',
          category: 'oportunidad',
          headline: `Scouting ${mission.focus === 'academias' ? 'de escuelas' : 'juvenil'}: ${state.brand.shortCode} recluta a ${prospect.name} (${prospect.age} años)`,
          detail: `${mission.scoutName} detectó al prospecto en ${COUNTRIES[prospect.nationality].name} y ya entrena en la Academia.`,
        });
      }
    } else {
      const pool: Array<{ w: Wrestler; source: ScoutingReport['source']; promotionName: string }> =
        mission.focus === 'agentes'
          ? state.freeAgents.map((w) => ({ w, source: 'agente_libre', promotionName: 'Agente Libre' }))
          : mission.focus === 'expirando'
          ? state.leagues.flatMap((l) =>
              l.roster
                .filter((w) => (w.contractWeeks ?? 24) <= 18)
                .map((w) => ({ w, source: 'expirando' as const, promotionName: l.name }))
            )
          : mission.focus === 'indies'
          ? [
              ...state.freeAgents
                .filter((w) => w.age <= 29 || (w.popularity ?? 50) < 68)
                .map((w) => ({ w, source: 'indie' as const, promotionName: 'Circuito Independiente' })),
              ...state.leagues
                .filter((l) => l.prestige <= 68 || l.status === 'submarca')
                .flatMap((l) =>
                  l.roster
                    .filter((w) => (w.ovr ?? 70) <= 80)
                    .map((w) => ({ w, source: 'indie' as const, promotionName: `${l.name} (Indie/Reg.)` }))
                ),
            ]
          : state.leagues.flatMap((l) =>
              l.roster.map((w) => ({ w, source: 'rival', promotionName: l.name }))
            );

      const filtered = pool
        .filter((item) => {
          if (mission.targetRegion !== 'ALL' && item.w.nationality !== mission.targetRegion) return false;
          if (mission.targetStyle !== 'Todos' && item.w.style !== mission.targetStyle) return false;
          if (state.womensDivisionUnlocked === false && item.w.gender === 'F') return false;
          return true;
        })
        .sort((a, b) => {
          if (mission.focus === 'expirando') {
            return (a.w.contractWeeks ?? 24) - (b.w.contractWeeks ?? 24);
          }
          if (mission.focus === 'indies') {
            return (b.w.potential ?? b.w.ovr ?? 70) - b.w.age * 0.4 - ((a.w.potential ?? a.w.ovr ?? 70) - a.w.age * 0.4);
          }
          return (b.w.potential ?? b.w.ovr ?? 70) - (a.w.potential ?? a.w.ovr ?? 70);
        })
        .slice(0, 3);

      for (const item of filtered) {
        const pot = item.w.potential ?? calculateWrestlerPotential({ age: item.w.age, tier: item.w.tier, ovr: item.w.ovr ?? 72, id: item.w.id });
        const nextCount = (prevReportsMap.get(item.w.id) ?? 0) + 1;
        const refined = computeScoutingPotentialRange({
          truePotential: pot,
          accuracy,
          scoutExperience: scoutExp,
          scoutEvaluation: scoutEval,
          regionalKnowledge: targetRegionKnowledge,
          scoutedCount: nextCount,
          allowEstimateError: true,
          idSeed: `${item.w.id}_${mission.scoutId}_${nextCount}`,
        });
        const marketVal =
          item.source === 'rival' || item.source === 'expirando'
            ? calculateMarketValue(item.w, state.prestige, state.week)
            : undefined;
        const sw = buildWrestlerStrengthsAndWeaknesses(item.w);
        const isExpiring = (item.w.contractWeeks ?? 99) <= 16;
        const interestLevel = estimateInterestLevel(item.w, state.prestige, isExpiring || item.source === 'agente_libre');
        newReports.push({
          id: `rep_${state.week}_${item.w.id}_${nextCount}`,
          week: state.week,
          scoutId: mission.scoutId,
          scoutName: mission.scoutName,
          source: item.source,
          wrestlerId: item.w.id,
          wrestlerName: item.w.name,
          promotionName: item.promotionName,
          nationality: item.w.nationality,
          age: item.w.age,
          style: item.w.style,
          popularity: item.w.popularity,
          stamina: item.w.stamina,
          ovr: item.w.ovr ?? calculateWrestlerOvr(item.w),
          potentialMin: refined.potentialMin,
          potentialMax: refined.potentialMax,
          truePotential: pot,
          hadEstimateMiss: refined.hadEstimateMiss,
          precisionLevel: refined.precisionLevel,
          discoveryPct: refined.discoveryPct,
          potentialDiscovered: refined.potentialDiscovered,
          scoutedCount: nextCount,
          personality: item.w.personality,
          motivation: item.w.motivation,
          estimatedSalary: item.w.salary,
          estimatedFee: marketVal,
          interestLevel,
          contractWeeksLeft: item.source === 'agente_libre' ? 0 : item.w.contractWeeks,
          strengths: sw.strengths,
          weaknesses: sw.weaknesses,
          verdict:
            item.source === 'expirando'
              ? `Contrato finaliza en ${item.w.contractWeeks} sem. · Interés ${interestLevel}.`
              : refined.potentialMin >= 84
              ? `Objetivo prioritario (precisión ${refined.precisionLevel}).`
              : item.w.contractWeeks <= 12 && item.source === 'rival'
              ? `Oportunidad: contrato expira en ${item.w.contractWeeks} sem.`
              : `Perfil sólido (${item.w.style}, ${item.w.personality}).`,
          highlights: [
            `Lucha ${item.w.skill} · Mic ${item.w.mic} · Pop ${item.w.popularity}`,
            `Motivación principal: ${item.w.motivation} · Interés ${interestLevel}`,
          ],
        });
      }
    }
  }

  return {
    activeMissions,
    newReports,
    discoveredProspects,
    scoutWeeklyPayroll,
    newsItems,
    updatedScouts,
  };
}

export function progressAcademyWeek(state: CareerState): {
  prospects: AcademyProspect[];
  newsItems: WorldNewsItem[];
  poachedToLeagues: Array<{ leagueId: string; wrestler: Wrestler }>;
  historyRecords: AcademyHistoryRecord[];
} {
  const academyLvl = state.facilities?.academyLevel ?? 1;
  const prospects = [...(state.academyProspects ?? [])];
  const newsItems: WorldNewsItem[] = [];
  const poachedToLeagues: Array<{ leagueId: string; wrestler: Wrestler }> = [];
  const historyRecords: AcademyHistoryRecord[] = [];
  const season = Math.floor((Math.max(1, state.week) - 1) / 48) + 1;

  const survivors: AcademyProspect[] = [];
  for (const p of prospects) {
    const mentor = p.mentorWrestlerId
      ? state.roster.find((w) => w.id === p.mentorWrestlerId)
      : undefined;
    const mentorBonus = mentor ? (mentor.ovr >= 80 || mentor.age >= 32 ? 8 : 5) : 0;
    const loanBonus = p.loanWeeksRemaining && p.loanWeeksRemaining > 0 ? 10 : 0;
    const arch = p.potentialArchetype ?? getDeterministicPotentialArchetype(p.id);

    // Archetype growth curve: prodigies climb quickly, late bloomers accelerate after 55%, busts stall
    const archProgressMod =
      arch === 'prodigio'
        ? 3
        : arch === 'late_bloomer'
        ? p.progressPct >= 55
          ? 4
          : -1
        : arch === 'fracaso'
        ? -2
        : 0;
    const gain = Math.max(3, 6 + (academyLvl - 1) * 4 + mentorBonus + loanBonus + archProgressMod);

    let progressPct = Math.min(100, p.progressPct + gain);
    let skill = p.skill;
    let mic = p.mic;
    let charisma = p.charisma;

    if (p.progressPct + gain >= 100 && p.currentOvr < p.truePotential - 2) {
      skill = clamp(skill + (arch === 'fracaso' ? 1 : 2), 55, p.truePotential);
      mic = clamp(mic + 1, 50, p.truePotential);
      charisma = clamp(charisma + (arch === 'prodigio' ? 2 : 1), 55, p.truePotential);
    } else if (state.week % 3 === 0 && p.currentOvr < p.truePotential - 4) {
      if (arch !== 'fracaso' || engineRandom() < 0.45) {
        skill = clamp(skill + 1, 55, 92);
      }
      if (arch === 'late_bloomer' && p.progressPct >= 60 && engineRandom() < 0.5) {
        charisma = clamp(charisma + 1, 55, 92);
      }
    }

    const currentOvr = calculateWrestlerOvr({
      skill,
      mic,
      popularity: 45 + Math.floor(progressPct / 10),
      momentum: 58,
    });
    const nextLoanRem =
      p.loanWeeksRemaining && p.loanWeeksRemaining > 1
        ? p.loanWeeksRemaining - 1
        : undefined;
    const finishedLoan = Boolean(p.loanWeeksRemaining && p.loanWeeksRemaining === 1);
    if (finishedLoan) {
      skill = clamp(skill + 2, 58, 92);
      mic = clamp(mic + 1, 52, 92);
      newsItems.push({
        id: `wn_acadloanret_${state.week}_${p.id}`,
        week: state.week,
        leagueId: 'player',
        leagueName: state.brand.name,
        country: p.nationality,
        scope: 'nacional',
        category: 'oportunidad',
        headline: `${p.name} regresa de su excursión en ${p.loanedToLeagueName ?? 'el extranjero'}`,
        detail: `El prospecto de la Academia vuelve más maduro (OVR ${currentOvr}) listo para ascender al roster.`,
      });
    }

    // Rival promotions submit competing offers AND can genuinely poach unpromoted prospects!
    let competingOffers = [...(p.competingOffers ?? [])].filter((o) => state.week - o.week <= 8);
    const maturedCompetingOffer = competingOffers.find(
      (o) => !nextLoanRem && state.week - o.week >= 5
    );
    if (
      maturedCompetingOffer &&
      state.leagues.some((l) => l.id === maturedCompetingOffer.promotionId) &&
      progressPct >= 65 &&
      engineRandom() < 0.28
    ) {
      const winnerLeague = state.leagues.find((l) => l.id === maturedCompetingOffer.promotionId)!;
      const poachedWrestler = createCompleteWrestler({
        id: `poach_${p.id}`,
        name: p.name,
        alias: p.alias,
        bio: `${p.bio} Captado por ${winnerLeague.name} desde la academia de ${state.brand.name}.`,
        age: p.age,
        gender: p.gender,
        nationality: p.nationality,
        personality: p.personality,
        style: p.style,
        alignment: 'Heel',
        tier: 'Promesa',
        skill,
        mic,
        charisma,
        popularity: 48,
        salary: maturedCompetingOffer.offeredSalary,
        durationMonths: 18,
        finisher: p.finisher,
        portraitUrl: p.portraitUrl,
        accentColor: winnerLeague.accentColor,
        currentPromotionId: winnerLeague.id,
        currentWeek: state.week,
      });
      poachedWrestler.potential = p.truePotential;
      poachedWrestler.scoutingTag = 'Fichaje Juvenil Rival';
      poachedToLeagues.push({ leagueId: winnerLeague.id, wrestler: poachedWrestler });
      historyRecords.push({
        week: state.week,
        season,
        prospectName: p.name,
        style: p.style,
        outcome: 'fichado_rival',
        detail: `Fichado por ${winnerLeague.shortCode} ($${maturedCompetingOffer.offeredSalary.toLocaleString('es-ES')}/sem) antes de ascender.`,
      });
      newsItems.push({
        id: `wn_poach_${state.week}_${p.id}_${winnerLeague.id}`,
        week: state.week,
        leagueId: winnerLeague.id,
        leagueName: winnerLeague.name,
        country: winnerLeague.country,
        scope: 'internacional',
        category: 'fichaje',
        headline: `¡Golpe de cantera! ${winnerLeague.shortCode} ficha al juvenil ${p.name}`,
        detail: `La competencia se adelantó y arrebató la promesa (${p.style}, OVR ${currentOvr}) de la academia de ${state.brand.shortCode}.`,
      });
      continue;
    }

    if (
      progressPct >= 55 &&
      !nextLoanRem &&
      competingOffers.length < 2 &&
      state.leagues.length > 0 &&
      state.week % 6 === 0 &&
      engineRandom() < 0.25
    ) {
      const rival =
        state.leagues.find((l) => l.country === p.nationality && l.budget >= 200000) ??
        state.leagues[Math.floor(engineRandom() * state.leagues.length)];
      if (rival && !competingOffers.some((o) => o.promotionId === rival.id)) {
        const offeredSalary = Math.round((2700 + (currentOvr - 60) * 140) / 100) * 100;
        competingOffers.push({
          promotionId: rival.id,
          promotionName: rival.shortCode,
          offeredSalary,
          week: state.week,
        });
        newsItems.push({
          id: `wn_comp_pr_${state.week}_${p.id}_${rival.id}`,
          week: state.week,
          leagueId: rival.id,
          leagueName: rival.name,
          country: rival.country,
          scope: 'internacional',
          category: 'oportunidad',
          headline: `${rival.shortCode} muestra interés en el juvenil ${p.name}`,
          detail: `Oferta estimada de $${offeredSalary.toLocaleString('es-ES')}/sem por el prospecto (${p.potentialMin}-${p.potentialMax} POT).`,
        });
      }
    }

    survivors.push({
      ...p,
      skill,
      mic,
      charisma,
      currentOvr,
      progressPct,
      readyForPromotion: progressPct >= 75 || currentOvr >= 70,
      loanWeeksRemaining: nextLoanRem,
      loanedToLeagueId: nextLoanRem ? p.loanedToLeagueId : null,
      loanedToLeagueName: nextLoanRem ? p.loanedToLeagueName : undefined,
      competingOffers,
    });
  }

  // Maintain up to 6 prospects comfortably
  return { prospects: survivors.slice(0, 6), newsItems, poachedToLeagues, historyRecords };
}

/**
 * Re-scouts an existing academy prospect with an active scout to tighten their potential range.
 */
export function rescoutAcademyProspect(
  state: CareerState,
  prospectId: string,
  scoutId: string
): { ok: boolean; message: string; nextState: CareerState } {
  const prospect = (state.academyProspects ?? []).find((p) => p.id === prospectId);
  if (!prospect) return { ok: false, message: 'Prospecto no encontrado.', nextState: state };
  const scout = (state.scouts ?? []).find((s) => s.id === scoutId);
  if (!scout) return { ok: false, message: 'Necesitas un ojeador contratado.', nextState: state };
  const cost = 3500;
  if (state.budget < cost) {
    return { ok: false, message: `Fondos insuficientes ($${cost.toLocaleString('es-ES')}).`, nextState: state };
  }
  const nextCount = (prospect.scoutedCount ?? 1) + 1;
  const refined = computeScoutingPotentialRange({
    truePotential: prospect.truePotential,
    accuracy: scout.accuracy,
    scoutExperience: (scout.experience ?? 30) + 2,
    scoutedCount: nextCount,
    idSeed: `${prospect.id}_${scout.id}_${nextCount}`,
  });
  const nextProspects = (state.academyProspects ?? []).map((p) =>
    p.id === prospectId
      ? {
          ...p,
          potentialMin: refined.potentialMin,
          potentialMax: refined.potentialMax,
          precisionLevel: refined.precisionLevel,
          discoveryPct: refined.discoveryPct,
          potentialDiscovered: refined.potentialDiscovered,
          scoutedCount: nextCount,
        }
      : p
  );
  const nextScouts = (state.scouts ?? []).map((s) =>
    s.id === scoutId ? { ...s, experience: Math.min(100, (s.experience ?? 30) + 2) } : s
  );
  const potText = refined.potentialDiscovered
    ? `${prospect.truePotential} (exacto)`
    : `${refined.potentialMin}-${refined.potentialMax}`;
  return {
    ok: true,
    message: `Informe refinado para ${prospect.name}: Potencial ${potText} · precisión ${refined.precisionLevel}.`,
    nextState: {
      ...state,
      budget: state.budget - cost,
      academyProspects: nextProspects,
      scouts: nextScouts,
    },
  };
}

export function assignAcademyMentor(
  state: CareerState,
  prospectId: string,
  mentorId: string | null
): { ok: boolean; message: string; nextState: CareerState } {
  const prospect = (state.academyProspects ?? []).find((p) => p.id === prospectId);
  if (!prospect) return { ok: false, message: 'Prospecto no encontrado.', nextState: state };
  const mentor = mentorId ? state.roster.find((w) => w.id === mentorId) : undefined;
  return {
    ok: true,
    message: mentor
      ? `${mentor.name} asignado como mentor personal de ${prospect.name}.`
      : `Mentoría retirada para ${prospect.name}.`,
    nextState: {
      ...state,
      academyProspects: (state.academyProspects ?? []).map((p) =>
        p.id === prospectId ? { ...p, mentorWrestlerId: mentor?.id ?? null } : p
      ),
    },
  };
}

export function promoteAcademyProspect(
  state: CareerState,
  prospectId: string
): { ok: boolean; message: string; nextState: CareerState } {
  const prospect = (state.academyProspects ?? []).find((p) => p.id === prospectId);
  if (!prospect) return { ok: false, message: 'Prospecto no encontrado.', nextState: state };
  if (prospect.loanWeeksRemaining && prospect.loanWeeksRemaining > 0) {
    return {
      ok: false,
      message: `${prospect.name} aún está en excursión (${prospect.loanWeeksRemaining} sem. restantes).`,
      nextState: state,
    };
  }
  const debutWrestler = createCompleteWrestler({
    id: `grad_${prospect.id}`,
    name: prospect.name,
    alias: prospect.alias,
    bio: `${prospect.bio} Graduado oficialmente de la Academia de ${state.brand.name}.`,
    age: prospect.age,
    gender: prospect.gender,
    nationality: prospect.nationality,
    personality: prospect.personality,
    style: prospect.style,
    alignment: 'Face',
    tier: 'Promesa',
    skill: prospect.skill,
    mic: prospect.mic,
    charisma: prospect.charisma,
    popularity: 48 + Math.round(prospect.progressPct * 0.12),
    salary: 2900,
    durationMonths: 18,
    finisher: prospect.finisher,
    portraitUrl: prospect.portraitUrl,
    accentColor: pickCharacterGearColor(prospect.id),
    currentPromotionId: 'player',
    currentWeek: state.week,
  });
  debutWrestler.potential = prospect.truePotential;
  debutWrestler.scoutingTag = 'Graduado Academia';

  const nextRoster = [debutWrestler, ...state.roster];
  const remainingProspects = (state.academyProspects ?? []).filter((p) => p.id !== prospectId);

  enforceUniqueAvatarsAndPhotos([
    nextRoster,
    ...state.leagues.map((l) => l.roster),
    state.freeAgents,
    state.retiredLegends,
  ]);

  const replacement = generateAcademyProspect(
    { ...state, roster: nextRoster, academyProspects: remainingProspects },
    state.brand.country,
    undefined,
    `rep_${state.week}`
  );

  const visiblePotText = prospect.potentialDiscovered
    ? `Potencial confirmado ${prospect.truePotential}`
    : `Proyección ${prospect.potentialMin}-${prospect.potentialMax}`;
  const newsItem: WorldNewsItem = {
    id: `wn_grad_${state.week}_${debutWrestler.id}`,
    week: state.week,
    leagueId: 'player',
    leagueName: state.brand.name,
    country: debutWrestler.nationality,
    scope: 'nacional',
    category: 'fichaje',
    wrestlerId: debutWrestler.id,
    wrestlerName: debutWrestler.name,
    headline: `¡Ascenso desde la Cantera! ${debutWrestler.name} debuta en el elenco principal de ${state.brand.shortCode}`,
    detail: `Tras completar su formación en la Academia (${visiblePotText}), firma contrato de 18 meses.`,
  };

  const season = Math.floor((Math.max(1, state.week) - 1) / 48) + 1;
  const gradRecord: AcademyHistoryRecord = {
    week: state.week,
    season,
    prospectName: debutWrestler.name,
    style: debutWrestler.style,
    outcome: 'graduado',
    detail: `Graduado al roster principal (OVR ${debutWrestler.ovr}, ${visiblePotText}).`,
  };

  return {
    ok: true,
    message: `¡${debutWrestler.name} ascendió al roster principal (OVR ${debutWrestler.ovr}, ${visiblePotText})!`,
    nextState: {
      ...state,
      roster: nextRoster,
      academyProspects: [...remainingProspects, replacement],
      academyHistory: [gradRecord, ...(state.academyHistory ?? [])].slice(0, 40),
      worldNews: [newsItem, ...(state.worldNews ?? [])].slice(0, 50),
    },
  };
}

export function loanOutAcademyProspect(
  state: CareerState,
  prospectId: string,
  leagueId: string
): { ok: boolean; message: string; nextState: CareerState } {
  const prospect = (state.academyProspects ?? []).find((p) => p.id === prospectId);
  const lig = state.leagues.find((l) => l.id === leagueId);
  if (!prospect || !lig) return { ok: false, message: 'Prospecto o liga no válidos.', nextState: state };
  if (prospect.loanWeeksRemaining && prospect.loanWeeksRemaining > 0) {
    return { ok: false, message: `${prospect.name} ya se encuentra cedido en excursión.`, nextState: state };
  }
  const travelCost = 3500;
  if (state.budget < travelCost) {
    return { ok: false, message: 'Presupuesto insuficiente ($3,500) para enviar al joven de excursión.', nextState: state };
  }
  return {
    ok: true,
    message: `${prospect.name} partió de excursión 6 semanas a ${lig.shortCode} (${COUNTRIES[lig.country].name}) para acelerar su desarrollo.`,
    nextState: {
      ...state,
      budget: state.budget - travelCost,
      academyProspects: (state.academyProspects ?? []).map((p) =>
        p.id === prospectId
          ? {
              ...p,
              loanedToLeagueId: lig.id,
              loanedToLeagueName: lig.shortCode,
              loanWeeksRemaining: 6,
            }
          : p
      ),
    },
  };
}

export function upgradeFacility(
  state: CareerState,
  key: keyof PromotionFacilities
): { ok: boolean; message: string; nextState: CareerState } {
  const current = state.facilities ?? DEFAULT_FACILITIES;
  const lvl = current[key];
  if (lvl >= 4) {
    return { ok: false, message: `${FACILITY_META[key].label} ya alcanzó el nivel máximo (Nv. 4).`, nextState: state };
  }
  const cost = getFacilityUpgradeCost(key, lvl);
  if (state.budget < cost) {
    return { ok: false, message: `Fondos insuficientes ($${cost.toLocaleString('es-ES')}).`, nextState: state };
  }
  const nextLvl = (lvl + 1) as 1 | 2 | 3 | 4;
  return {
    ok: true,
    message: `${FACILITY_META[key].label} mejorado a Nivel ${nextLvl} (-$${cost.toLocaleString('es-ES')}).`,
    nextState: {
      ...state,
      budget: state.budget - cost,
      facilities: {
        ...current,
        [key]: nextLvl,
      },
    },
  };
}
