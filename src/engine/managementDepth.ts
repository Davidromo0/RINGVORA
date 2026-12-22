import type {
  BodyZoneKey,
  CareerState,
  CreativeDirective,
  InjuryDetail,
  LocalizedFatigue,
  LockerRoomState,
  LockerRoomStatus,
  MatchType,
  RatingBreakdownItem,
  RecoveryPlan,
  SegmentOutcome,
  StaffMember,
  StaffRole,
  Wrestler,
  WrestlerLoadManagement,
  WrestlingStyle,
} from '../types/game';

/**
 * Documented hard caps for Round 2 Phase B management-depth modifiers.
 * Every modifier is explainable line-by-line in `ratingBreakdown` and drops to 0
 * when `managementDepthEnabled === false` for exact baseline seed parity.
 */
export const MANAGEMENT_DEPTH_CAPS = {
  lockerRoomMin: -0.12,
  lockerRoomMax: 0.1,
  creativeStaffMax: 0.1,
  fatigueDragMin: -0.12,
  totalMin: -0.2,
  totalMax: 0.18,
  meetingCost: 18000,
  meetingCooldownWeeks: 4,
  therapyWeeklyFee: 4500,
  peakZoneWarningThreshold: 70,
  peakZonePenaltyThreshold: 82,
} as const;

export const BODY_ZONE_KEYS: readonly BodyZoneKey[] = ['neck', 'back', 'knees', 'shoulder'];

export const DEFAULT_LOCALIZED_FATIGUE: LocalizedFatigue = {
  neck: 10,
  back: 12,
  knees: 12,
  shoulder: 8,
};

export const BODY_ZONE_LABELS: Record<BodyZoneKey, string> = {
  neck: 'Cuello',
  back: 'Espalda',
  knees: 'Rodillas',
  shoulder: 'Hombro',
};

const ZONE_INJURY_NAMES: Record<BodyZoneKey, Record<'leve' | 'moderada' | 'grave', string>> = {
  neck: {
    leve: 'Distensión cervical',
    moderada: 'Contractura severa de cuello',
    grave: 'Compresión cervical',
  },
  back: {
    leve: 'Sobrecarga lumbar',
    moderada: 'Esguince lumbar agudo',
    grave: 'Hernia discal leve',
  },
  knees: {
    leve: 'Inflamación rotuliana',
    moderada: 'Esguince de ligamento',
    grave: 'Rotura parcial de menisco',
  },
  shoulder: {
    leve: 'Contusión de hombro',
    moderada: 'Subluxación de hombro',
    grave: 'Desgarro del manguito rotador',
  },
};

export interface StaffCatalogTier {
  level: 1 | 2 | 3 | 4;
  name: string;
  specialty: string;
  hireCost: number;
  weeklySalary: number;
  bonusHint: string;
}

/**
 * Starter level 1 staff is included at $0 extra weekly salary so passive economy
 * across all 11 companies remains unchanged unless the player hires upgrades.
 */
export const STAFF_CATALOG: Record<StaffRole, StaffCatalogTier[]> = {
  creative_director: [
    {
      level: 1,
      name: 'Equipo Interno',
      specialty: 'Guiones básicos',
      hireCost: 0,
      weeklySalary: 0,
      bonusHint: 'Estabilidad semanal estándar',
    },
    {
      level: 2,
      name: 'Valeria Cruz',
      specialty: 'Estructura televisiva',
      hireCost: 45000,
      weeklySalary: 2500,
      bonusHint: '+0.04★ con directiva alineada',
    },
    {
      level: 3,
      name: 'Hiroshi Sato',
      specialty: 'Psicología de feudos',
      hireCost: 95000,
      weeklySalary: 5000,
      bonusHint: '+0.07★ con directiva alineada',
    },
    {
      level: 4,
      name: 'Mateo "Pluma de Oro" Vega',
      specialty: 'Booker Hall of Fame',
      hireCost: 165000,
      weeklySalary: 8500,
      bonusHint: '+0.10★ en shows con directiva alineada',
    },
  ],
  head_medic: [
    {
      level: 1,
      name: 'Enfermería de Arena',
      specialty: 'Primeros auxilios',
      hireCost: 0,
      weeklySalary: 0,
      bonusHint: 'Recuperación estándar',
    },
    {
      level: 2,
      name: 'Dra. Elena Navarro',
      specialty: 'Fisioterapia deportiva',
      hireCost: 40000,
      weeklySalary: 2200,
      bonusHint: '-12% desgaste localizado y +6 recuperación',
    },
    {
      level: 3,
      name: 'Dr. Kenji Takeda',
      specialty: 'Medicina ortopédica',
      hireCost: 85000,
      weeklySalary: 4500,
      bonusHint: '-22% desgaste y cura más rápida en terapia',
    },
    {
      level: 4,
      name: 'Dra. Sofia Lindqvist',
      specialty: 'Clínica de alto rendimiento',
      hireCost: 150000,
      weeklySalary: 7800,
      bonusHint: '-32% desgaste y riesgo mínimo de recaída',
    },
  ],
  head_trainer: [
    {
      level: 1,
      name: 'Monitor de Gimnasio',
      specialty: 'Acondicionamiento base',
      hireCost: 0,
      weeklySalary: 0,
      bonusHint: 'Mantenimiento regular del vestuario',
    },
    {
      level: 2,
      name: 'Coach Bruno Reyes',
      specialty: 'Ritmo de combate',
      hireCost: 38000,
      weeklySalary: 2000,
      bonusHint: '+4 química y -10% fatiga en combates',
    },
    {
      level: 3,
      name: 'Coach Claire Mercer',
      specialty: 'Prevención biomecánica',
      hireCost: 80000,
      weeklySalary: 4200,
      bonusHint: '+7 química y -18% fatiga en combates',
    },
    {
      level: 4,
      name: 'Maestro Ricardo "Titan" Solis',
      specialty: 'Alto rendimiento integral',
      hireCost: 140000,
      weeklySalary: 7200,
      bonusHint: '+10 química y -25% fatiga en combates',
    },
  ],
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function createDefaultStaffRoster(week = 1): StaffMember[] {
  const roles: StaffRole[] = ['creative_director', 'head_medic', 'head_trainer'];
  return roles.map((role) => {
    const tier = STAFF_CATALOG[role][0];
    return {
      id: `staff_${role}_1`,
      role,
      name: tier.name,
      level: tier.level,
      specialty: tier.specialty,
      weeklySalary: tier.weeklySalary,
      hiredWeek: week,
      bonusHint: tier.bonusHint,
    };
  });
}

export function getStaffLevel(staffRoster: StaffMember[] | undefined, role: StaffRole): 1 | 2 | 3 | 4 {
  const found = staffRoster?.find((s) => s.role === role);
  return found?.level ?? 1;
}

export function getStaffWeeklyPayroll(staffRoster: StaffMember[] | undefined): number {
  if (!staffRoster || staffRoster.length === 0) return 0;
  return staffRoster.reduce((sum, s) => sum + Math.max(0, s.weeklySalary || 0), 0);
}

export function normalizeLocalizedFatigue(raw?: LocalizedFatigue): LocalizedFatigue {
  return {
    neck: clamp(Math.round(raw?.neck ?? DEFAULT_LOCALIZED_FATIGUE.neck), 0, 100),
    back: clamp(Math.round(raw?.back ?? DEFAULT_LOCALIZED_FATIGUE.back), 0, 100),
    knees: clamp(Math.round(raw?.knees ?? DEFAULT_LOCALIZED_FATIGUE.knees), 0, 100),
    shoulder: clamp(Math.round(raw?.shoulder ?? DEFAULT_LOCALIZED_FATIGUE.shoulder), 0, 100),
  };
}

export function getPeakFatigueZone(fatigue?: LocalizedFatigue): {
  zone: BodyZoneKey;
  value: number;
  label: string;
} {
  const norm = normalizeLocalizedFatigue(fatigue);
  let bestZone: BodyZoneKey = 'back';
  let bestVal = norm.back;
  for (const key of BODY_ZONE_KEYS) {
    if (norm[key] > bestVal) {
      bestVal = norm[key];
      bestZone = key;
    }
  }
  return { zone: bestZone, value: bestVal, label: BODY_ZONE_LABELS[bestZone] };
}

/**
 * B.1 — Evaluates locker room chemistry, cohesion, ego clashes, and cliques
 * using existing `WrestlerPsychology` + morale + factions.
 */
export function evaluateLockerRoom(
  roster: Wrestler[],
  staffRoster: StaffMember[] | undefined,
  lastMeetingWeek?: number
): LockerRoomState {
  const active = roster.filter((w) => !w.retired);
  if (active.length === 0) {
    return {
      mood: 'estable',
      chemistry: 70,
      cohesion: 70,
      egosClashCount: 0,
      cliques: [],
      summary: 'Sin plantel activo para evaluar el vestuario.',
      lastMeetingWeek,
    };
  }

  let moraleSum = 0;
  let profSum = 0;
  let loyaltySum = 0;
  let egosClashCount = 0;
  const personalityCounts = new Map<string, number>();

  for (const w of active) {
    const sat = w.psychology?.careerSatisfaction ?? w.morale ?? 72;
    const ego = w.psychology?.ego ?? 50;
    const prof = w.psychology?.professionalism ?? 65;
    const loy = w.psychology?.loyalty ?? 60;
    moraleSum += sat;
    profSum += prof;
    loyaltySum += loy;
    if (ego >= 74 && sat < 64) {
      egosClashCount += 1;
    }
    const pKey = w.personality ?? 'Profesional';
    personalityCounts.set(pKey, (personalityCounts.get(pKey) ?? 0) + 1);
  }

  const avgMorale = moraleSum / active.length;
  const avgProf = profSum / active.length;
  const avgLoyalty = loyaltySum / active.length;

  const trainerLvl = getStaffLevel(staffRoster, 'head_trainer');
  const trainerBonus = trainerLvl === 4 ? 10 : trainerLvl === 3 ? 7 : trainerLvl === 2 ? 4 : 0;

  const chemistry = clamp(
    Math.round(avgMorale * 0.55 + avgProf * 0.3 + avgLoyalty * 0.15 + trainerBonus - egosClashCount * 5),
    15,
    100
  );
  const cohesion = clamp(
    Math.round(avgLoyalty * 0.45 + avgProf * 0.4 + avgMorale * 0.15 + trainerBonus * 0.5 - egosClashCount * 4),
    15,
    100
  );

  const cliques = Array.from(personalityCounts.entries())
    .filter(([, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, count]) => `${name} (${count})`);

  let mood: LockerRoomStatus = 'estable';
  let summary = 'Ambiente profesional y controlado en bastidores.';
  if (chemistry >= 82 && egosClashCount === 0) {
    mood = 'euforico';
    summary = 'Vestuario unido y motivado: potencia la energía de cada show.';
  } else if (chemistry < 46 || egosClashCount >= 4) {
    mood = 'fracturado';
    summary = 'Tensión grave entre egos y baja moral. Urge una reunión o rotación.';
  } else if (chemistry < 64 || egosClashCount >= 2) {
    mood = 'tenso';
    summary = 'Hay roces puntuales por protagonismo y oportunidades.';
  }

  return {
    mood,
    chemistry,
    cohesion,
    egosClashCount,
    cliques,
    summary,
    lastMeetingWeek,
  };
}

/**
 * B.1 — Player action: call a locker room meeting to ease tensions & lift morale.
 */
export function holdLockerRoomMeeting(
  state: CareerState
): { ok: boolean; nextState: CareerState; cost: number; message: string } {
  const cost = MANAGEMENT_DEPTH_CAPS.meetingCost;
  const lastMeeting = state.lockerRoom?.lastMeetingWeek;
  if (
    lastMeeting !== undefined &&
    state.week - lastMeeting < MANAGEMENT_DEPTH_CAPS.meetingCooldownWeeks
  ) {
    const remaining = MANAGEMENT_DEPTH_CAPS.meetingCooldownWeeks - (state.week - lastMeeting);
    return {
      ok: false,
      nextState: state,
      cost: 0,
      message: `Reunión en espera (${remaining} sem. restantes).`,
    };
  }
  if (state.budget < cost) {
    return {
      ok: false,
      nextState: state,
      cost,
      message: `Presupuesto insuficiente ($${cost.toLocaleString('es-ES')}).`,
    };
  }

  const gmLocker = state.gm?.attributes.lockerRoom ?? 5;
  const creativeLvl = getStaffLevel(state.staffRoster, 'creative_director');
  const gain = clamp(5 + Math.round(gmLocker * 0.4) + (creativeLvl >= 3 ? 2 : 0), 5, 12);

  const nextRoster = state.roster.map((w) => {
    const nextMorale = clamp((w.morale ?? 70) + gain, 0, 100);
    const nextSat = clamp((w.psychology?.careerSatisfaction ?? nextMorale) + gain, 0, 100);
    return {
      ...w,
      morale: nextMorale,
      psychology: {
        ...w.psychology,
        careerSatisfaction: nextSat,
        loyalty: clamp((w.psychology?.loyalty ?? 60) + 2, 1, 100),
      },
    };
  });

  const nextLockerRoom = evaluateLockerRoom(nextRoster, state.staffRoster, state.week);
  return {
    ok: true,
    cost,
    nextState: {
      ...state,
      budget: state.budget - cost,
      roster: nextRoster,
      lockerRoom: nextLockerRoom,
    },
    message: `Reunión completada (+${gain} moral general, química ${nextLockerRoom.chemistry}/100).`,
  };
}

/**
 * B.2 — Calculates zone-specific wear from a match based on style and stipulation.
 */
export function computeZoneWearForMatch(
  style: WrestlingStyle,
  matchType: MatchType | undefined,
  directive: CreativeDirective | undefined,
  staffRoster: StaffMember[] | undefined
): LocalizedFatigue {
  let neck = 7;
  let back = 9;
  let knees = 9;
  let shoulder = 6;

  if (style === 'Aéreo') {
    knees += 9;
    back += 5;
  } else if (style === 'Powerhouse') {
    back += 9;
    shoulder += 6;
  } else if (style === 'Técnico') {
    neck += 7;
    shoulder += 5;
  } else if (style === 'Brawler') {
    neck += 6;
    back += 7;
    shoulder += 4;
  } else if (style === 'Showman') {
    knees += 4;
    back += 4;
    shoulder += 3;
  }

  const extremeTypes = new Set<string>([
    'Jaula de Acero',
    'Mesas y Escaleras',
    'Último Hombre en Pie',
    'I Quit (Me Rindo)',
    'Lucha de Ambulancia',
    'Iron Man (30 Min)',
  ]);
  if (matchType && extremeTypes.has(matchType)) {
    neck += 9;
    back += 11;
    knees += 6;
    shoulder += 6;
  }

  const medLvl = getStaffLevel(staffRoster, 'head_medic');
  const trainerLvl = getStaffLevel(staffRoster, 'head_trainer');
  const medScale = medLvl === 4 ? 0.68 : medLvl === 3 ? 0.78 : medLvl === 2 ? 0.88 : 1.0;
  const trainerScale = trainerLvl === 4 ? 0.75 : trainerLvl === 3 ? 0.82 : trainerLvl === 2 ? 0.9 : 1.0;
  const directiveScale = directive === 'proteger_cuerpo' ? 0.72 : directive === 'lucha_pura' ? 1.12 : 1.0;
  const mult = medScale * trainerScale * directiveScale;

  return {
    neck: Math.round(neck * mult),
    back: Math.round(back * mult),
    knees: Math.round(knees * mult),
    shoulder: Math.round(shoulder * mult),
  };
}

export function applyMatchLocalizedFatigue(
  wrestler: Wrestler,
  matchType: MatchType | undefined,
  directive: CreativeDirective | undefined,
  staffRoster: StaffMember[] | undefined
): Wrestler {
  const current = normalizeLocalizedFatigue(wrestler.localizedFatigue);
  const wear = computeZoneWearForMatch(wrestler.style, matchType, directive, staffRoster);
  return {
    ...wrestler,
    localizedFatigue: {
      neck: clamp(current.neck + wear.neck, 0, 100),
      back: clamp(current.back + wear.back, 0, 100),
      knees: clamp(current.knees + wear.knees, 0, 100),
      shoulder: clamp(current.shoulder + wear.shoulder, 0, 100),
    },
  };
}

export function applyWeeklyLocalizedRecovery(
  wrestler: Wrestler,
  wasBooked: boolean,
  medLevel: number,
  staffRoster: StaffMember[] | undefined
): Wrestler {
  const current = normalizeLocalizedFatigue(wrestler.localizedFatigue);
  const headMedicLvl = getStaffLevel(staffRoster, 'head_medic');
  const plan = wrestler.activeInjuryDetail?.recoveryPlan ?? 'reposo';
  const planBonus = plan === 'terapia' ? 8 : plan === 'acelerado' ? 5 : 0;
  const baseDrop = wasBooked ? 5 : 18 + (medLevel - 1) * 4 + (headMedicLvl - 1) * 5 + planBonus;

  const nextFatigue: LocalizedFatigue = {
    neck: clamp(current.neck - baseDrop, 0, 100),
    back: clamp(current.back - baseDrop, 0, 100),
    knees: clamp(current.knees - baseDrop, 0, 100),
    shoulder: clamp(current.shoulder - baseDrop, 0, 100),
  };

  let nextDetail: InjuryDetail | null | undefined = wrestler.activeInjuryDetail;
  if (wrestler.injuredWeeks <= 0) {
    nextDetail = null;
  } else if (nextDetail) {
    nextDetail = {
      ...nextDetail,
      weeksRemaining: wrestler.injuredWeeks,
    };
  }

  return {
    ...wrestler,
    localizedFatigue: nextFatigue,
    activeInjuryDetail: nextDetail,
  };
}

/**
 * B.2 — Deterministically rolls a localized injury detail using injectable RNG.
 */
export function rollLocalizedInjuryDetail(
  wrestler: Wrestler,
  weeks: number,
  rng: () => number = Math.random
): InjuryDetail {
  const norm = normalizeLocalizedFatigue(wrestler.localizedFatigue);
  const peak = getPeakFatigueZone(norm);
  // 65% chance the most worn zone gives out; 35% weighted random zone
  const chosenZone: BodyZoneKey =
    rng() < 0.65 ? peak.zone : BODY_ZONE_KEYS[Math.floor(rng() * BODY_ZONE_KEYS.length) % BODY_ZONE_KEYS.length];
  const severity: InjuryDetail['severity'] =
    weeks >= 4 ? 'grave' : weeks >= 2 ? 'moderada' : 'leve';
  return {
    zone: chosenZone,
    label: ZONE_INJURY_NAMES[chosenZone][severity],
    severity,
    weeksRemaining: Math.max(1, weeks),
    recoveryPlan: 'reposo',
  };
}

/**
 * B.2 — Sets an injured wrestler's recovery plan (rest / therapy / accelerated).
 */
export function setWrestlerRecoveryPlan(
  state: CareerState,
  wrestlerId: string,
  plan: RecoveryPlan
): { ok: boolean; nextState: CareerState; cost: number; message: string } {
  const target = state.roster.find((w) => w.id === wrestlerId);
  if (!target || target.injuredWeeks <= 0) {
    return {
      ok: false,
      nextState: state,
      cost: 0,
      message: 'El luchador no está lesionado actualmente.',
    };
  }

  const fee = plan === 'terapia' ? MANAGEMENT_DEPTH_CAPS.therapyWeeklyFee : 0;
  if (fee > 0 && state.budget < fee) {
    return {
      ok: false,
      nextState: state,
      cost: fee,
      message: `Presupuesto insuficiente ($${fee.toLocaleString('es-ES')}).`,
    };
  }

  const baseDetail =
    target.activeInjuryDetail ??
    rollLocalizedInjuryDetail(target, target.injuredWeeks, () => 0.1);
  const prevWeeks = target.injuredWeeks;
  const nextWeeks =
    plan === 'acelerado' && prevWeeks > 1 ? prevWeeks - 1 : prevWeeks;

  const nextState: CareerState = {
    ...state,
    budget: state.budget - fee,
    roster: state.roster.map((w) => {
      if (w.id !== wrestlerId) return w;
      return {
        ...w,
        injuredWeeks: nextWeeks,
        activeInjuryDetail: {
          ...baseDetail,
          weeksRemaining: nextWeeks,
          recoveryPlan: plan,
        },
        localizedFatigue:
          plan === 'terapia'
            ? {
                neck: Math.max(0, (w.localizedFatigue?.neck ?? 20) - 18),
                back: Math.max(0, (w.localizedFatigue?.back ?? 20) - 18),
                knees: Math.max(0, (w.localizedFatigue?.knees ?? 20) - 18),
                shoulder: Math.max(0, (w.localizedFatigue?.shoulder ?? 20) - 18),
              }
            : w.localizedFatigue,
      };
    }),
  };

  return {
    ok: true,
    nextState,
    cost: fee,
    message:
      plan === 'acelerado'
        ? `Plan acelerado activado para ${target.name} (${nextWeeks} sem.).`
        : plan === 'terapia'
        ? `Terapia intensiva activada para ${target.name} (-$${fee.toLocaleString('es-ES')}).`
        : `Reposo estándar asignado a ${target.name}.`,
  };
}

/**
 * B.3 — Upgrades a staff member role to the next level (1 -> 2 -> 3 -> 4).
 */
export function upgradeStaffMember(
  state: CareerState,
  role: StaffRole
): { ok: boolean; nextState: CareerState; cost: number; message: string } {
  const currentRoster = state.staffRoster?.length ? state.staffRoster : createDefaultStaffRoster(state.week);
  const currentLevel = getStaffLevel(currentRoster, role);
  if (currentLevel >= 4) {
    return {
      ok: false,
      nextState: state,
      cost: 0,
      message: 'Este puesto ya está al nivel máximo (4).',
    };
  }
  const nextTier = STAFF_CATALOG[role][currentLevel]; // index == level (0-based)
  if (!nextTier) {
    return { ok: false, nextState: state, cost: 0, message: 'No hay mejora disponible.' };
  }
  if (state.budget < nextTier.hireCost) {
    return {
      ok: false,
      nextState: state,
      cost: nextTier.hireCost,
      message: `Fondos insuficientes ($${nextTier.hireCost.toLocaleString('es-ES')}).`,
    };
  }

  const nextStaffRoster = currentRoster.map((s) =>
    s.role === role
      ? {
          id: `staff_${role}_${nextTier.level}`,
          role,
          name: nextTier.name,
          level: nextTier.level,
          specialty: nextTier.specialty,
          weeklySalary: nextTier.weeklySalary,
          hiredWeek: state.week,
          bonusHint: nextTier.bonusHint,
        }
      : s
  );

  return {
    ok: true,
    cost: nextTier.hireCost,
    nextState: {
      ...state,
      budget: state.budget - nextTier.hireCost,
      staffRoster: nextStaffRoster,
      lockerRoom: evaluateLockerRoom(state.roster, nextStaffRoster, state.lockerRoom?.lastMeetingWeek),
    },
    message: `Contratado ${nextTier.name} (Nv. ${nextTier.level}) por -$${nextTier.hireCost.toLocaleString('es-ES')}.`,
  };
}

export function setCreativeDirective(
  state: CareerState,
  directive: CreativeDirective
): CareerState {
  return {
    ...state,
    creativeDirective: directive,
  };
}

export interface ManagementDepthShowModifier {
  lockerRoomBonus: number;
  creativeStaffBonus: number;
  fatigueDrag: number;
  total: number;
  items: RatingBreakdownItem[];
}

/**
 * Evaluates strictly capped, explainable rating modifiers for Round 2 Phase B.
 * Returns zero delta and empty breakdown items when `managementDepthEnabled === false`
 * so the same seed matches prior simulation outputs identically.
 */
export function evaluateManagementDepthShowModifier(input: {
  enabled: boolean;
  lockerRoom: LockerRoomState | undefined;
  staffRoster: StaffMember[] | undefined;
  directive: CreativeDirective | undefined;
  segments: SegmentOutcome[];
  rosterBeforeShow: Wrestler[];
}): ManagementDepthShowModifier {
  if (!input.enabled) {
    return {
      lockerRoomBonus: 0,
      creativeStaffBonus: 0,
      fatigueDrag: 0,
      total: 0,
      items: [],
    };
  }

  const items: RatingBreakdownItem[] = [];

  // 1. Locker room mood & chemistry [-0.12, +0.10]
  let lockerRoomBonus = 0;
  if (input.lockerRoom) {
    if (input.lockerRoom.mood === 'euforico') lockerRoomBonus = 0.08;
    else if (input.lockerRoom.mood === 'tenso') lockerRoomBonus = -0.05;
    else if (input.lockerRoom.mood === 'fracturado') lockerRoomBonus = -0.11;
    if (input.lockerRoom.chemistry >= 90) lockerRoomBonus += 0.02;
  }
  lockerRoomBonus = Number(
    clamp(lockerRoomBonus, MANAGEMENT_DEPTH_CAPS.lockerRoomMin, MANAGEMENT_DEPTH_CAPS.lockerRoomMax).toFixed(2)
  );
  if (lockerRoomBonus !== 0) {
    items.push({
      label: `Vestuario (${input.lockerRoom?.mood ?? 'estable'})`,
      delta: lockerRoomBonus,
      kind: lockerRoomBonus > 0 ? 'bonus' : 'penalty',
    });
  }

  // 2. Creative director + directive synergy [0, +0.10]
  const creativeLvl = getStaffLevel(input.staffRoster, 'creative_director');
  const directive = input.directive ?? 'equilibrada';
  let creativeStaffBonus = 0;
  if (creativeLvl >= 2 && input.segments.length >= 3) {
    const promoCount = input.segments.filter((s) => s.category === 'segmento').length;
    const combatCount = input.segments.filter((s) => s.category === 'combate').length;
    const synergyMatched =
      directive === 'equilibrada' ||
      (directive === 'drama_tv' && promoCount >= 2) ||
      (directive === 'lucha_pura' && combatCount >= 3) ||
      directive === 'proteger_cuerpo';
    if (synergyMatched) {
      creativeStaffBonus = creativeLvl === 4 ? 0.1 : creativeLvl === 3 ? 0.07 : 0.04;
    }
  }
  creativeStaffBonus = Number(
    clamp(creativeStaffBonus, 0, MANAGEMENT_DEPTH_CAPS.creativeStaffMax).toFixed(2)
  );
  if (creativeStaffBonus > 0) {
    items.push({
      label: `Dirección creativa (Nv. ${creativeLvl})`,
      delta: creativeStaffBonus,
      kind: 'bonus',
    });
  }

  // 3. Localized fatigue drag [-0.12, 0]
  const byName = new Map(input.rosterBeforeShow.map((w) => [w.name, w]));
  let overworkedCount = 0;
  for (const seg of input.segments) {
    if (seg.category !== 'combate') continue;
    for (const name of seg.participants) {
      const w = byName.get(name);
      if (!w) continue;
      const peak = getPeakFatigueZone(w.localizedFatigue);
      if (peak.value >= MANAGEMENT_DEPTH_CAPS.peakZonePenaltyThreshold) {
        overworkedCount += 1;
      }
    }
  }
  let fatigueDrag = overworkedCount > 0 ? -Math.min(0.12, overworkedCount * 0.03) : 0;
  if (directive === 'proteger_cuerpo') {
    fatigueDrag = fatigueDrag * 0.5;
  }
  fatigueDrag = Number(clamp(fatigueDrag, MANAGEMENT_DEPTH_CAPS.fatigueDragMin, 0).toFixed(2));
  if (fatigueDrag !== 0) {
    items.push({
      label: 'Desgaste físico localizado',
      delta: fatigueDrag,
      kind: 'penalty',
    });
  }

  const rawTotal = lockerRoomBonus + creativeStaffBonus + fatigueDrag;
  const total = Number(clamp(rawTotal, MANAGEMENT_DEPTH_CAPS.totalMin, MANAGEMENT_DEPTH_CAPS.totalMax).toFixed(2));
  const trim = Number((total - rawTotal).toFixed(2));
  if (Math.abs(trim) >= 0.01) {
    items.push({
      label: 'Tope gestión profunda',
      delta: trim,
      kind: trim > 0 ? 'bonus' : 'penalty',
    });
  }

  return {
    lockerRoomBonus,
    creativeStaffBonus,
    fatigueDrag,
    total,
    items,
  };
}

// ============================================================================
// DEEP ENERGY, FATIGUE, CONDITIONING & RECOVERY SYSTEM (Prompt Maestro Pillar 3)
// ============================================================================

export function getWrestlerConditioning(w: Wrestler): number {
  if (typeof w.conditioning === 'number' && Number.isFinite(w.conditioning)) {
    return clamp(Math.round(w.conditioning), 35, 100);
  }
  const agePenalty = w.age >= 38 ? (w.age - 37) * 2.5 : w.age <= 25 ? -3 : 0;
  const injuryPenalty = Math.min(18, (w.injuryHistoryCount ?? w.careerStats?.injuries ?? 0) * 4);
  const styleBonus = w.style === 'Aéreo' || w.style === 'Técnico' ? 4 : w.style === 'Powerhouse' ? -2 : 0;
  const personalityBonus = w.personality === 'Guerrero Estoico' ? 6 : 0;
  return clamp(Math.round(80 - agePenalty - injuryPenalty + styleBonus + personalityBonus), 40, 96);
}

/**
 * Returns weekly stamina recovery points factoring age, conditioning,
 * injury history, facilities, medical staff, and load management.
 * Younger, healthy, well-conditioned wrestlers recover significantly faster
 * than veterans (37+) or injury-prone athletes.
 */
export function getWrestlerRecoveryRate(
  w: Wrestler,
  medLevel = 1,
  trainingLevel = 1,
  staffRoster?: StaffMember[]
): number {
  const conditioning = getWrestlerConditioning(w);
  const headMedicLvl = getStaffLevel(staffRoster, 'head_medic');
  const ageFactor =
    w.age <= 24 ? 1.24 : w.age <= 30 ? 1.08 : w.age <= 35 ? 0.94 : w.age <= 40 ? 0.76 : 0.62;
  const injuries = w.injuryHistoryCount ?? w.careerStats?.injuries ?? 0;
  const injuryFactor = Math.max(0.65, 1 - injuries * 0.06);
  const condFactor = 0.75 + conditioning / 220;
  const loadBonus = w.loadManagement === 'descanso' ? 12 : w.loadManagement === 'ligero' ? 5 : 0;
  const base = 22 + (trainingLevel - 1) * 5 + (medLevel - 1) * 5 + (headMedicLvl - 1) * 3 + loadBonus;
  return Math.max(8, Math.round(base * ageFactor * injuryFactor * condFactor));
}

export function getDeepFatiguePenalty(w: Wrestler): {
  ratingPenalty: number;
  injuryRiskMult: number;
  isExhausted: boolean;
  fatigueLoad: number;
} {
  const acc = clamp(w.accumulatedFatigue ?? 0, 0, 100);
  const travel = clamp(w.travelFatigue ?? 0, 0, 100);
  const consec = Math.max(0, w.consecutiveBookedWeeks ?? 0);
  const cond = getWrestlerConditioning(w);
  const injuries = w.injuryHistoryCount ?? w.careerStats?.injuries ?? 0;

  let ratingPenalty = 0;
  if (acc >= 55) ratingPenalty += ((acc - 55) / 45) * 0.45;
  if (travel >= 45) ratingPenalty += ((travel - 45) / 55) * 0.22;
  if (consec >= 4) ratingPenalty += Math.min(0.24, (consec - 3) * 0.06);
  if (cond < 62) ratingPenalty += ((62 - cond) / 30) * 0.14;

  const injuryRiskMult = clamp(
    1 +
      (acc >= 50 ? ((acc - 50) / 50) * 0.85 : 0) +
      (travel >= 45 ? ((travel - 45) / 55) * 0.35 : 0) +
      (consec >= 4 ? Math.min(0.6, (consec - 3) * 0.15) : 0) +
      (w.age >= 36 ? (w.age - 35) * 0.04 : 0) +
      Math.min(0.5, injuries * 0.12) +
      (w.loadManagement === 'ligero' ? -0.18 : 0),
    0.6,
    3.2
  );

  const fatigueLoad = clamp(Math.round(acc * 0.55 + travel * 0.25 + Math.min(100, consec * 16) * 0.2), 0, 100);
  const isExhausted = w.stamina < 40 || acc >= 75 || consec >= 6;
  return {
    ratingPenalty: Number(clamp(ratingPenalty, 0, 0.72).toFixed(2)),
    injuryRiskMult: Number(injuryRiskMult.toFixed(2)),
    isExhausted,
    fatigueLoad,
  };
}

export function computeDeepMatchFatigueImpact(
  w: Wrestler,
  params: {
    baseStaminaDrain: number;
    isExtreme: boolean;
    onTour?: boolean;
    eventStaminaMult?: number;
    directive?: CreativeDirective;
    staffRoster?: StaffMember[];
  }
): {
  staminaDrain: number;
  accumulatedFatigueDelta: number;
  travelFatigueDelta: number;
  conditioningDelta: number;
  nextConsecutiveWeeks: number;
} {
  const cond = getWrestlerConditioning(w);
  const trainerLvl = getStaffLevel(params.staffRoster, 'head_trainer');
  const nextConsecutiveWeeks = (w.consecutiveBookedWeeks ?? 0) + 1;
  const ageWearMult = w.age >= 38 ? 1.24 : w.age >= 34 ? 1.1 : w.age <= 24 ? 0.9 : 1.0;
  const condMult = clamp(1.22 - cond / 260, 0.82, 1.18);
  const loadMult = w.loadManagement === 'ligero' ? 0.8 : 1.0;
  const dirMult = params.directive === 'proteger_cuerpo' ? 0.78 : params.directive === 'lucha_pura' ? 1.12 : 1.0;
  const trainerMult = trainerLvl >= 4 ? 0.82 : trainerLvl === 3 ? 0.88 : trainerLvl === 2 ? 0.94 : 1.0;
  const tourMult = params.eventStaminaMult ?? 1.0;

  const staminaDrain = Math.max(
    6,
    Math.round(params.baseStaminaDrain * ageWearMult * condMult * loadMult * dirMult * trainerMult * tourMult)
  );
  const accumulatedFatigueDelta = Math.max(
    4,
    Math.round(
      (6 + (params.isExtreme ? 8 : 0) + (nextConsecutiveWeeks >= 4 ? 4 : 0)) *
        ageWearMult *
        loadMult *
        dirMult *
        trainerMult
    )
  );
  const travelFatigueDelta = params.onTour ? Math.round(12 * ageWearMult) : 0;
  const conditioningDelta = nextConsecutiveWeeks <= 3 && w.stamina >= 45 ? (w.age <= 28 ? 1 : 0) : w.stamina < 30 ? -1 : 0;

  return {
    staminaDrain,
    accumulatedFatigueDelta,
    travelFatigueDelta,
    conditioningDelta,
    nextConsecutiveWeeks,
  };
}

export function applyDeepWeeklyRecovery(
  w: Wrestler,
  wasBooked: boolean,
  params: {
    medLevel?: number;
    trainingLevel?: number;
    staffRoster?: StaffMember[];
    onTour?: boolean;
  }
): Pick<
  Wrestler,
  'stamina' | 'conditioning' | 'accumulatedFatigue' | 'travelFatigue' | 'consecutiveBookedWeeks'
> {
  const medLevel = params.medLevel ?? 1;
  const trainingLevel = params.trainingLevel ?? 1;
  const cond = getWrestlerConditioning(w);
  const acc = clamp(w.accumulatedFatigue ?? 0, 0, 100);
  const travel = clamp(w.travelFatigue ?? 0, 0, 100);
  const prevConsec = Math.max(0, w.consecutiveBookedWeeks ?? 0);

  if (wasBooked) {
    const minorTravelDecay = params.onTour ? 0 : 4;
    return {
      stamina: clamp(w.stamina, 5, 100),
      conditioning: cond,
      accumulatedFatigue: acc,
      travelFatigue: clamp(travel - minorTravelDecay, 0, 100),
      consecutiveBookedWeeks: prevConsec,
    };
  }

  const recoveryRate = getWrestlerRecoveryRate(w, medLevel, trainingLevel, params.staffRoster);
  const ageAccDropMult = w.age <= 24 ? 1.25 : w.age <= 30 ? 1.08 : w.age <= 35 ? 0.92 : w.age <= 40 ? 0.72 : 0.56;
  const injuries = w.injuryHistoryCount ?? w.careerStats?.injuries ?? 0;
  const injuryDropMult = Math.max(0.6, 1 - injuries * 0.06);
  const loadAccBonus = w.loadManagement === 'descanso' ? 12 : w.loadManagement === 'ligero' ? 5 : 0;
  const accDrop = Math.max(5, Math.round((13 + (medLevel - 1) * 3 + loadAccBonus) * ageAccDropMult * injuryDropMult));
  const travelDrop = params.onTour ? 4 : Math.round(16 * ageAccDropMult);

  return {
    stamina: clamp(w.stamina + recoveryRate, 5, 100),
    conditioning: clamp(cond + (w.loadManagement === 'descanso' && cond < 92 ? 1 : 0), 35, 100),
    accumulatedFatigue: clamp(acc - accDrop, 0, 100),
    travelFatigue: clamp(travel - travelDrop, 0, 100),
    consecutiveBookedWeeks: 0,
  };
}

/**
 * Player tool: toggles a wrestler's schedule load ('normal' | 'ligero' | 'descanso').
 */
export function setWrestlerLoadManagement(
  state: CareerState,
  wrestlerId: string,
  mode: WrestlerLoadManagement
): { ok: boolean; nextState: CareerState; message: string } {
  const target = state.roster.find((w) => w.id === wrestlerId);
  if (!target) {
    return { ok: false, nextState: state, message: 'Luchador no encontrado en tu roster.' };
  }
  const labels: Record<WrestlerLoadManagement, string> = {
    normal: 'Carga normal',
    ligero: 'Carga ligera (-20% desgaste)',
    descanso: 'Descanso programado (recuperación reforzada)',
  };
  return {
    ok: true,
    nextState: {
      ...state,
      roster: state.roster.map((w) =>
        w.id === wrestlerId ? { ...w, loadManagement: mode } : w
      ),
    },
    message: `${target.name}: ${labels[mode]}.`,
  };
}

