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
} from '../data/wrestlerFactory';
import {
  AcademyProspect,
  CareerState,
  CountryCode,
  Gender,
  PromotionFacilities,
  ScoutSpecialist,
  ScoutingMission,
  ScoutingReport,
  WorldNewsItem,
  Wrestler,
  WrestlerPersonality,
  WrestlingStyle,
} from '../types/game';
import { calculateMarketValue } from './negotiations';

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
  const truePotential = clamp(
    79 + Math.floor(engineRandom() * 14) + (academyLvl - 1) * 2,
    Math.max(76, currentOvr + 8),
    95
  );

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
    potentialMin: Math.max(72, truePotential - 4),
    potentialMax: Math.min(96, truePotential + 3),
    truePotential,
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
    focus: 'agentes' | 'rivales' | 'juveniles';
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
  const durationWeeks = params.targetRegion === 'ALL' ? 3 : 2;
  const cost = params.targetRegion === 'ALL' ? 11000 : 7500;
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

export function progressScoutingMissionsWeek(
  state: CareerState
): {
  activeMissions: ScoutingMission[];
  newReports: ScoutingReport[];
  discoveredProspects: AcademyProspect[];
  scoutWeeklyPayroll: number;
  newsItems: WorldNewsItem[];
} {
  const scouts = state.scouts ?? [];
  const scoutWeeklyPayroll = scouts.reduce((s, sc) => s + sc.weeklyCost, 0);
  const activeMissions: ScoutingMission[] = [];
  const newReports: ScoutingReport[] = [];
  const discoveredProspects: AcademyProspect[] = [];
  const newsItems: WorldNewsItem[] = [];

  for (const mission of state.activeScoutingMissions ?? []) {
    if (mission.completed) continue;
    const rem = mission.weeksRemaining - 1;
    if (rem > 0) {
      activeMissions.push({ ...mission, weeksRemaining: rem });
      continue;
    }

    const scout = scouts.find((s) => s.id === mission.scoutId);
    const accuracy = scout?.accuracy ?? 80;
    const spread = Math.max(1, Math.round((100 - accuracy) / 4));

    if (mission.focus === 'juveniles') {
      const region: CountryCode =
        mission.targetRegion === 'ALL'
          ? (['MX', 'JP', 'US', 'UK', 'CA'][Math.floor(engineRandom() * 5)] as CountryCode)
          : mission.targetRegion;
      const prospect = generateAcademyProspect(
        {
          ...state,
          academyProspects: [...(state.academyProspects ?? []), ...discoveredProspects],
        },
        region,
        mission.targetStyle === 'Todos' ? undefined : mission.targetStyle,
        mission.id
      );
      discoveredProspects.push(prospect);
      newReports.push({
        id: `rep_${state.week}_${prospect.id}`,
        week: state.week,
        scoutId: mission.scoutId,
        scoutName: mission.scoutName,
        source: 'juvenil',
        wrestlerId: prospect.id,
        wrestlerName: prospect.name,
        promotionName: `Cantera ${COUNTRIES[prospect.nationality].name}`,
        nationality: prospect.nationality,
        ovr: prospect.currentOvr,
        potentialMin: Math.max(65, prospect.truePotential - spread),
        potentialMax: Math.min(96, prospect.truePotential + spread),
        truePotential: prospect.truePotential,
        personality: prospect.personality,
        motivation: 'Desarrollo',
        estimatedSalary: 2800,
        verdict: `Joya juvenil (${prospect.age} años, ${prospect.style}) incorporada a tu Academia.`,
        highlights: [
          `Potencial proyectado ${prospect.potentialMin}-${prospect.potentialMax}`,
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
        headline: `Scouting juvenil: ${state.brand.shortCode} recluta a ${prospect.name} (${prospect.age} años)`,
        detail: `${mission.scoutName} detectó al prospecto en ${COUNTRIES[prospect.nationality].name} y ya entrena en la Academia.`,
      });
    } else {
      const pool: Array<{ w: Wrestler; source: 'agente_libre' | 'rival'; promotionName: string }> =
        mission.focus === 'agentes'
          ? state.freeAgents.map((w) => ({ w, source: 'agente_libre', promotionName: 'Agente Libre' }))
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
        .sort((a, b) => (b.w.potential ?? b.w.ovr ?? 70) - (a.w.potential ?? a.w.ovr ?? 70))
        .slice(0, 3);

      for (const item of filtered) {
        const pot = item.w.potential ?? calculateWrestlerPotential({ age: item.w.age, tier: item.w.tier, ovr: item.w.ovr ?? 72, id: item.w.id });
        const marketVal =
          item.source === 'rival'
            ? calculateMarketValue(item.w, state.prestige, state.week)
            : undefined;
        newReports.push({
          id: `rep_${state.week}_${item.w.id}`,
          week: state.week,
          scoutId: mission.scoutId,
          scoutName: mission.scoutName,
          source: item.source,
          wrestlerId: item.w.id,
          wrestlerName: item.w.name,
          promotionName: item.promotionName,
          nationality: item.w.nationality,
          ovr: item.w.ovr ?? calculateWrestlerOvr(item.w),
          potentialMin: Math.max(60, pot - spread),
          potentialMax: Math.min(96, pot + spread),
          truePotential: pot,
          personality: item.w.personality,
          motivation: item.w.motivation,
          estimatedSalary: item.w.salary,
          estimatedFee: marketVal,
          verdict:
            pot >= 86
              ? 'Objetivo prioritario con techo de campeón estelar.'
              : item.w.contractWeeks <= 12 && item.source === 'rival'
              ? `Oportunidad: contrato expira en ${item.w.contractWeeks} sem.`
              : `Perfil sólido (${item.w.style}, ${item.w.personality}).`,
          highlights: [
            `Lucha ${item.w.skill} · Mic ${item.w.mic} · Pop ${item.w.popularity}`,
            `Motivación principal: ${item.w.motivation}`,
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
  };
}

export function progressAcademyWeek(state: CareerState): {
  prospects: AcademyProspect[];
  newsItems: WorldNewsItem[];
} {
  const academyLvl = state.facilities?.academyLevel ?? 1;
  const prospects = [...(state.academyProspects ?? [])];
  const newsItems: WorldNewsItem[] = [];

  const updated = prospects.map((p) => {
    const mentor = p.mentorWrestlerId
      ? state.roster.find((w) => w.id === p.mentorWrestlerId)
      : undefined;
    const mentorBonus = mentor ? (mentor.ovr >= 80 || mentor.age >= 32 ? 8 : 5) : 0;
    const loanBonus = p.loanWeeksRemaining && p.loanWeeksRemaining > 0 ? 10 : 0;
    const gain = 6 + (academyLvl - 1) * 4 + mentorBonus + loanBonus;

    let progressPct = Math.min(100, p.progressPct + gain);
    let skill = p.skill;
    let mic = p.mic;
    let charisma = p.charisma;

    if (p.progressPct + gain >= 100 && p.currentOvr < p.truePotential - 2) {
      skill = clamp(skill + 2, 55, p.truePotential);
      mic = clamp(mic + 1, 50, p.truePotential);
      charisma = clamp(charisma + 1, 55, p.truePotential);
    } else if (state.week % 3 === 0 && p.currentOvr < p.truePotential - 4) {
      skill = clamp(skill + 1, 55, 92);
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

    return {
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
    };
  });

  // Maintain up to 5 prospects comfortably
  return { prospects: updated.slice(0, 6), newsItems };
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
    detail: `Tras completar su formación en la Academia (Potencial ${prospect.truePotential}), firma contrato de 18 meses.`,
  };

  return {
    ok: true,
    message: `¡${debutWrestler.name} ascendió al roster principal (OVR ${debutWrestler.ovr}, Potencial ${prospect.truePotential})!`,
    nextState: {
      ...state,
      roster: nextRoster,
      academyProspects: [...remainingProspects, replacement],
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
