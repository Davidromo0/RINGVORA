import {
  BookingSlot,
  CardPosition,
  Championship,
  ChampionshipDivision,
  ContractAlertLevel,
  ContractClause,
  CountryCode,
  Division,
  Gender,
  MotivationType,
  Rivalry,
  RosterTier,
  TagTeam,
  Wrestler,
  WrestlerAspiration,
  WrestlerAvatarSpec,
  WrestlerContract,
  WrestlerPersonality,
  WrestlerPsychology,
  WrestlingStyle,
} from '../types/game';
import { buildUniqueAvatar, pickCharacterGearColor } from './avatars';

export const WEEKS_PER_MONTH = 4;

let customRandomFn: (() => number) | null = null;

export function setEngineRandom(fn: (() => number) | null): void {
  customRandomFn = fn;
}

export function engineRandom(): number {
  return customRandomFn ? customRandomFn() : Math.random();
}

export function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic 32-bit FNV-1a hash for campaign seeds and subsystem derivation.
 */
export function hashStringToSeed(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) || 1;
}

/**
 * Derives a reproducible per-week, per-subsystem seed from a persistent campaignSeed.
 */
export function deriveSubSystemSeed(
  campaignSeed: number,
  week: number,
  subsystem: string
): number {
  return hashStringToSeed(`${campaignSeed >>> 0}:${Math.max(0, Math.floor(week))}:${subsystem}`);
}

/**
 * Runs a simulation block under a scoped deterministic RNG derived from `seed`,
 * always restoring the previous `engineRandom` callback (even if an error is thrown).
 */
export function withSeededEngineRandom<T>(
  seed: number,
  fn: () => T,
  options?: { preserveInjected?: boolean }
): T {
  const prev = customRandomFn;
  if (options?.preserveInjected && prev !== null) {
    return fn();
  }
  customRandomFn = createSeededRandom(seed);
  try {
    return fn();
  } finally {
    customRandomFn = prev;
  }
}

export function syncWrestlerTitles(
  roster: Wrestler[],
  championships: Championship[]
): Wrestler[] {
  return roster.map((w) => {
    const held = championships
      .filter((c) => c.holderId === w.id || c.holderPartnerId === w.id)
      .map((c) => c.id);
    const primary = held[0] ?? null;
    const prevHeld = w.titlesHeld ?? [];
    const sameArray =
      prevHeld.length === held.length && prevHeld.every((id, idx) => id === held[idx]);
    if (sameArray && (w.titleHeld ?? null) === primary) return w;
    return {
      ...w,
      titlesHeld: held,
      titleHeld: primary,
    };
  });
}

export function sanitizeDepartingWrestler(
  w: Wrestler,
  targetPromotionId?: string
): Wrestler {
  return {
    ...w,
    titleHeld: null,
    titlesHeld: [],
    tagTeamId: null,
    currentPromotionId: targetPromotionId,
  };
}

export function cleanupPromotionAfterDepartures(params: {
  roster: Wrestler[];
  tagTeams: TagTeam[];
  championships: Championship[];
  rivalries?: Rivalry[];
  booking?: BookingSlot[];
  departingWrestlerIds?: Iterable<string>;
  week: number;
  reasonLabel?: string;
}): {
  roster: Wrestler[];
  tagTeams: TagTeam[];
  championships: Championship[];
  rivalries: Rivalry[];
  booking: BookingSlot[];
} {
  const departedMap = new Map<string, string>();
  const activeIds = new Set(params.roster.map((w) => w.id));
  const departingSet = new Set<string>(params.departingWrestlerIds ?? []);

  for (const w of params.roster) {
    if (departingSet.has(w.id)) {
      departedMap.set(w.id, w.name);
      activeIds.delete(w.id);
    }
  }

  const nextTagTeams = (params.tagTeams ?? []).filter(
    (t) =>
      t.memberIds.length === 2 &&
      t.memberIds[0] !== t.memberIds[1] &&
      activeIds.has(t.memberIds[0]) &&
      activeIds.has(t.memberIds[1])
  );
  const teamMemberMap = new Map<string, string>();
  for (const t of nextTagTeams) {
    teamMemberMap.set(t.memberIds[0], t.id);
    teamMemberMap.set(t.memberIds[1], t.id);
  }

  const nextChampionships = (params.championships ?? []).map((belt) => {
    const holderMissing = Boolean(belt.holderId && !activeIds.has(belt.holderId));
    const partnerMissing = Boolean(belt.holderPartnerId && !activeIds.has(belt.holderPartnerId));
    const orphanPartner = Boolean(!belt.holderId && belt.holderPartnerId);
    const cleanedContenders = (belt.contenderIds ?? []).filter(
      (cid) => activeIds.has(cid) && cid !== belt.holderId
    );
    const contendersChanged = cleanedContenders.length !== (belt.contenderIds ?? []).length;

    if (!holderMissing && !partnerMissing && !orphanPartner) {
      return contendersChanged ? { ...belt, contenderIds: cleanedContenders } : belt;
    }

    const reasonSuffix = params.reasonLabel ?? 'salida del campeón';
    const nextReignHistory = [...(belt.reignHistory ?? [])];
    if (nextReignHistory[0] && nextReignHistory[0].lostWeek === undefined) {
      nextReignHistory[0] = { ...nextReignHistory[0], lostWeek: params.week };
    }
    const nextHistory = belt.history ? [...belt.history] : [];
    const leaverName =
      (belt.holderId && departedMap.get(belt.holderId)) ||
      (belt.holderPartnerId && departedMap.get(belt.holderPartnerId)) ||
      '';
    if (belt.holderId) {
      nextHistory.unshift(
        leaverName
          ? `Vacante por ${reasonSuffix} (${leaverName}, Sem. ${params.week})`
          : `Vacante por ${reasonSuffix} (Sem. ${params.week})`
      );
    }

    return {
      ...belt,
      holderId: null,
      holderPartnerId: null,
      contenderIds: cleanedContenders,
      history: nextHistory.slice(0, 12),
      reignHistory: nextReignHistory.slice(0, 12),
    };
  });

  const cleanedRoster = params.roster
    .filter((w) => !departingSet.has(w.id))
    .map((w) => {
      const expectedTeam = teamMemberMap.get(w.id) ?? null;
      return (w.tagTeamId ?? null) === expectedTeam ? w : { ...w, tagTeamId: expectedTeam };
    });

  const syncedRoster = syncWrestlerTitles(cleanedRoster, nextChampionships);

  const nextRivalries = (params.rivalries ?? []).map((r) => {
    if (r.resolved) return r;
    if (!activeIds.has(r.wrestlerAId) || !activeIds.has(r.wrestlerBId)) {
      return { ...r, resolved: true };
    }
    return r;
  });

  const nextBooking = (params.booking ?? []).map((slot) => ({
    ...slot,
    wrestlerAId: slot.wrestlerAId && activeIds.has(slot.wrestlerAId) ? slot.wrestlerAId : null,
    wrestlerBId: slot.wrestlerBId && activeIds.has(slot.wrestlerBId) ? slot.wrestlerBId : null,
    wrestlerCId: slot.wrestlerCId && activeIds.has(slot.wrestlerCId) ? slot.wrestlerCId : null,
    wrestlerDId: slot.wrestlerDId && activeIds.has(slot.wrestlerDId) ? slot.wrestlerDId : null,
  }));

  return {
    roster: syncedRoster,
    tagTeams: nextTagTeams,
    championships: nextChampionships,
    rivalries: nextRivalries,
    booking: nextBooking,
  };
}

export function hashNum(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

const FEMALE_NAME_MARKERS = [
  'valeria',
  'valentina',
  'estrella',
  'renata',
  'evelyn',
  'sakura',
  'akira hoshino',
  'mei',
  'sora',
  'haruka',
  'kaori',
  'yuna',
  'reina',
  'camila',
  'camille',
  'sofía',
  'sofia',
  'lucía',
  'lucia',
  'marisol',
  'xóchitl',
  'xochitl',
  'paloma',
  'alma',
  'carmen',
  'diana',
  'roxy',
  'harper',
  'charlotte',
  'madison',
  'victoria',
  'scarlett',
  'brooke',
  'jade',
  'tessa',
  'freya',
  'chloe',
  'emma',
  'claire',
  'natasha',
  'laura',
  'natsumi',
  'chihiro',
  'asuka',
  'regina',
  'daniela',
  'jimena',
  'citlali',
  'natalia',
  'paige',
  'phoebe',
  'sienna',
  'rachel',
  'natalie',
  'lucy',
  'lauren',
  'ruby',
  'dakota',
];

const FEMALE_BIO_PHRASES = [
  'la valkiria',
  'dama de',
  'luchadora',
  'la emperatriz',
  'convertirla',
  'peleadora',
  'estratega ruda',
  'voladora',
  'técnica implacable',
  'división femenil',
];

function hasWordBoundaryMatch(text: string, token: string): boolean {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu');
  return regex.test(text);
}

export function inferGenderFromName(name: string, bio = ''): Gender {
  const lowerName = name.toLowerCase();
  const lowerBio = bio.toLowerCase();
  if (FEMALE_NAME_MARKERS.some((m) => hasWordBoundaryMatch(lowerName, m))) {
    return 'F';
  }
  if (FEMALE_BIO_PHRASES.some((p) => hasWordBoundaryMatch(lowerBio, p))) {
    return 'F';
  }
  return 'M';
}

export function deriveDivision(gender: Gender, _style: WrestlingStyle, _skill: number): Division {
  return gender === 'F' ? 'Femenina' : 'Masculina';
}

export function deriveCardPosition(
  tier: RosterTier,
  popularity: number,
  skill: number
): CardPosition {
  const score = popularity * 0.55 + skill * 0.45;
  if (tier === 'Estelar' && score >= 82) return 'Estelar';
  if (tier === 'Estelar' || score >= 78) return 'Co-Estelar';
  if (tier === 'Media Cartelera' && score >= 68) return 'Media Cartelera';
  if (tier === 'Media Cartelera') return 'Apertura';
  return score >= 66 ? 'Apertura' : 'Desarrollo';
}

export function deriveMotivation(
  personality: WrestlerPersonality,
  age: number,
  tier: RosterTier,
  seedId: string
): MotivationType {
  const h = hashNum(seedId + '_mot');
  if (age >= 38) return h % 2 === 0 ? 'Legado' : 'Lealtad';
  if (tier === 'Promesa') return h % 3 === 0 ? 'Ambición' : 'Desarrollo';

  switch (personality) {
    case 'Líder Noble':
      return h % 2 === 0 ? 'Lealtad' : 'Liderazgo';
    case 'Calculador Frío':
      return h % 2 === 0 ? 'Ambición' : 'Competitividad';
    case 'Showman Narcisista':
      return h % 2 === 0 ? 'Popularidad' : 'Dinero';
    case 'Bestia Implacable':
      return h % 2 === 0 ? 'Competitividad' : 'Dinero';
    case 'Veterano Estratega':
      return h % 2 === 0 ? 'Legado' : 'Liderazgo';
    case 'Temerario Carismático':
      return h % 2 === 0 ? 'Popularidad' : 'Ambición';
    case 'Guerrero Estoico':
      return h % 2 === 0 ? 'Competitividad' : 'Lealtad';
    case 'Rebelde Imparable':
      return h % 2 === 0 ? 'Ambición' : 'Popularidad';
  }
}

export function buildPsychologyForWrestler(
  seedId: string,
  personality: WrestlerPersonality,
  motivation: MotivationType,
  age: number,
  morale: number
): WrestlerPsychology {
  const h = hashNum(seedId + '_psy');
  const jitter = (offset: number, span = 18) =>
    ((h >>> offset) % span) - Math.floor(span / 2);

  let loyalty = 58 + jitter(0, 22);
  let ambition = 60 + jitter(3, 22);
  let professionalism = 64 + jitter(6, 20);
  let patience = 58 + jitter(9, 22);
  let ego = 50 + jitter(12, 24);
  let competitiveness = 65 + jitter(15, 20);
  let financialGreed = 48 + jitter(18, 24);
  let fameDrive = 56 + jitter(21, 22);

  if (personality === 'Líder Noble' || personality === 'Guerrero Estoico') {
    loyalty += 18;
    professionalism += 16;
    ego -= 14;
    patience += 12;
  } else if (personality === 'Showman Narcisista') {
    ego += 24;
    fameDrive += 22;
    financialGreed += 16;
    patience -= 12;
  } else if (personality === 'Calculador Frío') {
    ambition += 18;
    professionalism += 12;
    competitiveness += 14;
  } else if (personality === 'Rebelde Imparable') {
    patience -= 16;
    ego += 12;
    loyalty -= 10;
    competitiveness += 14;
  } else if (personality === 'Veterano Estratega') {
    professionalism += 18;
    patience += 14;
    loyalty += 10;
  } else if (personality === 'Bestia Implacable') {
    competitiveness += 20;
    ego += 10;
    patience -= 10;
  }

  if (motivation === 'Lealtad') loyalty += 16;
  if (motivation === 'Ambición') ambition += 16;
  if (motivation === 'Dinero') financialGreed += 20;
  if (motivation === 'Popularidad') fameDrive += 18;
  if (motivation === 'Competitividad') competitiveness += 16;
  if (motivation === 'Legado' && age >= 35) professionalism += 10;

  return {
    loyalty: clamp(loyalty, 18, 98),
    ambition: clamp(ambition, 25, 98),
    professionalism: clamp(professionalism, 25, 98),
    patience: clamp(patience, 15, 96),
    ego: clamp(ego, 15, 97),
    competitiveness: clamp(competitiveness, 30, 99),
    financialGreed: clamp(financialGreed, 15, 97),
    fameDrive: clamp(fameDrive, 20, 98),
    boardTrust: clamp(Math.round((morale + professionalism) / 2), 35, 95),
    careerSatisfaction: clamp(morale, 8, 100),
  };
}

export function buildAspirationsForWrestler(
  seedId: string,
  tier: RosterTier,
  division: Division,
  age: number,
  motivation: MotivationType,
  titleHeld: string | null | undefined,
  currentWeek: number
): WrestlerAspiration[] {
  const list: WrestlerAspiration[] = [];
  const h = hashNum(seedId + '_asp');

  if (titleHeld) {
    list.push({
      id: `${seedId}_asp_1`,
      type: 'ppv_main_event',
      label: 'Encabezar un evento estelar PPV como campeón',
      targetNote: 'Defender el oro en la lucha principal de un evento mensual.',
      status: 'activa',
      progress: 35,
      createdWeek: currentWeek,
    });
  } else if (tier === 'Estelar' || motivation === 'Ambición') {
    list.push({
      id: `${seedId}_asp_1`,
      type: 'world_title',
      label:
        division === 'Femenina'
          ? 'Conquistar el Campeonato Femenil'
          : 'Conquistar el Campeonato Mundial',
      targetNote: 'Llegar a la cima de la división principal.',
      status: 'activa',
      progress: tier === 'Estelar' ? 45 : 20,
      createdWeek: currentWeek,
    });
  } else {
    list.push({
      id: `${seedId}_asp_1`,
      type: 'secondary_title',
      label: 'Ganar un campeonato divisional o secundario',
      targetNote: 'Consolidar credibilidad alzando su primer cinturón.',
      status: 'activa',
      progress: 25,
      createdWeek: currentWeek,
    });
  }

  if (age >= 38 && (motivation === 'Legado' || motivation === 'Lealtad')) {
    list.push({
      id: `${seedId}_asp_2`,
      type: 'retire_home',
      label: 'Retirarse en lo más alto dejando un legado',
      targetNote: 'Cerrar su carrera con prestigio y respeto del vestidor.',
      status: 'activa',
      progress: 50,
      createdWeek: currentWeek,
    });
  } else if (h % 3 === 0) {
    list.push({
      id: `${seedId}_asp_2`,
      type: 'tag_title',
      label: 'Ganar el Campeonato de Parejas con un socio estable',
      targetNote: 'Formar dupla dominante y capturar los cinturones en parejas.',
      status: 'activa',
      progress: 15,
      createdWeek: currentWeek,
    });
  } else if (motivation === 'Popularidad' || motivation === 'Liderazgo') {
    list.push({
      id: `${seedId}_asp_2`,
      type: 'face_of_company',
      label: 'Convertirse en la cara comercial de la empresa',
      targetNote: 'Superar los 85 puntos de popularidad y liderar la taquilla.',
      status: 'activa',
      progress: 30,
      createdWeek: currentWeek,
    });
  } else {
    list.push({
      id: `${seedId}_asp_2`,
      type: 'win_rivalry',
      label: 'Triunfar en una rivalidad personal intensa',
      targetNote: 'Salir victorioso ante un enemigo declarado.',
      status: 'activa',
      progress: 20,
      createdWeek: currentWeek,
    });
  }

  return list;
}

export function buildContractForWrestler(
  seedId: string,
  salary: number,
  cardPosition: CardPosition,
  titleHeld: string | null | undefined,
  psychology: WrestlerPsychology,
  currentWeek: number,
  durationMonthsOverride?: number
): WrestlerContract {
  const h = hashNum(seedId + '_ctr');
  // Natural mix of short expiring contracts (2-6m), medium (9-14m), and long-term (18-30m)
  const bucket = h % 10;
  const durationMonths =
    durationMonthsOverride ??
    (bucket === 0
      ? 2
      : bucket === 1
      ? 3
      : bucket === 2 || bucket === 3
      ? 6
      : bucket <= 6
      ? 12
      : bucket <= 8
      ? 18
      : 24);

  const clauses: ContractClause[] = [];
  if (titleHeld) clauses.push('Protección Campeón');
  if (cardPosition === 'Estelar' && psychology.ego >= 65) clauses.push('Garantía Estelar');
  if (cardPosition === 'Estelar' && psychology.loyalty >= 72 && h % 2 === 0) {
    clauses.push('Cláusula No Traspaso');
  }
  if (psychology.financialGreed >= 65 || h % 4 === 0) {
    clauses.push('Bono por Victoria');
  }

  const expiryWeek = currentWeek + durationMonths * WEEKS_PER_MONTH;
  return {
    signedWeek: Math.max(1, currentWeek - (h % 6)),
    durationMonths,
    expiryWeek,
    salary,
    payFrequency: cardPosition === 'Estelar' && h % 3 === 0 ? 'Mensual' : 'Semanal',
    winBonus: Math.round(salary * 0.18),
    clauses,
    renewalStatus: durationMonths <= 6 ? 'abierta' : 'ninguna',
    contractSatisfaction: clamp(psychology.careerSatisfaction, 35, 96),
    promisedPosition: cardPosition,
    promisedTitleShot: false,
    datesPerMonth: cardPosition === 'Estelar' && psychology.ego > 78 ? 3 : 4,
    lastAlertLevel: getContractAlertLevel(expiryWeek - currentWeek),
  };
}

export function getContractAlertLevel(weeksRemaining: number): ContractAlertLevel {
  if (weeksRemaining <= 0) return 'vencido';
  if (weeksRemaining <= 4) return '1m';
  if (weeksRemaining <= 12) return '3m';
  if (weeksRemaining <= 24) return '6m';
  if (weeksRemaining <= 48) return '12m';
  return 'estable';
}

export function formatContractMonthsAndWeeks(weeksRemaining: number): string {
  if (weeksRemaining <= 0) return 'Vencido';
  const months = Math.floor(weeksRemaining / WEEKS_PER_MONTH);
  const remWeeks = weeksRemaining % WEEKS_PER_MONTH;
  if (months <= 0) return `${weeksRemaining} sem.`;
  if (remWeeks === 0) return `${months} ${months === 1 ? 'mes' : 'meses'}`;
  return `${months}m ${remWeeks}s`;
}

export const BELT_IMAGES = {
  world: '/src/assets/images/belt_world_championship_1797350210118.webp',
  women: '/src/assets/images/belt_women_championship_1797422776930.webp',
  tag: '/src/assets/images/belt_tag_championship_1797422776989.webp',
  cruiser: '/src/assets/images/belt_cruiser_championship_1797422776554.webp',
  hardcore: '/src/assets/images/belt_hardcore_championship_1797422776614.webp',
  regional: '/src/assets/images/belt_regional_championship_1797422776972.webp',
  puroresu: '/src/assets/images/belt_puroresu_championship_1797422777330.webp',
  aztecJade: '/src/assets/images/belt_aztec_jade_1797454778717.webp',
  silverCrown: '/src/assets/images/belt_silver_crown_1797454778723.webp',
  crimsonSkull: '/src/assets/images/belt_crimson_skull_1797454779168.webp',
  emeraldHeritage: '/src/assets/images/belt_emerald_heritage_1797454779199.webp',
  cobaltIntercontinental: '/src/assets/images/belt_cobalt_intercontinental_1797454780351.webp',
  violetStar: '/src/assets/images/belt_violet_star_1797454780034.webp',
} as const;

export interface BeltDesignOption {
  id: string;
  name: string;
  category: string;
  imageUrl: string;
}

export const BELT_DESIGN_CATALOG: BeltDesignOption[] = [
  { id: 'world', name: 'Águila Dorada Mundial', category: 'Principal', imageUrl: BELT_IMAGES.world },
  { id: 'aztecJade', name: 'Jade Azteca Imperial', category: 'Principal', imageUrl: BELT_IMAGES.aztecJade },
  { id: 'silverCrown', name: 'Corona Platino Real', category: 'Principal', imageUrl: BELT_IMAGES.silverCrown },
  { id: 'puroresu', name: 'Dragón Puroresu', category: 'Principal', imageUrl: BELT_IMAGES.puroresu },
  { id: 'women', name: 'Zafiro Femenil', category: 'Femenina', imageUrl: BELT_IMAGES.women },
  { id: 'violetStar', name: 'Estrella Violeta', category: 'Crucero', imageUrl: BELT_IMAGES.violetStar },
  { id: 'cruiser', name: 'Relámpago Crucero', category: 'Crucero', imageUrl: BELT_IMAGES.cruiser },
  { id: 'cobaltIntercontinental', name: 'Globo Intercontinental', category: 'Secundario', imageUrl: BELT_IMAGES.cobaltIntercontinental },
  { id: 'regional', name: 'Clásico Regional', category: 'Secundario', imageUrl: BELT_IMAGES.regional },
  { id: 'emeraldHeritage', name: 'Esmeralda Tradición', category: 'Parejas', imageUrl: BELT_IMAGES.emeraldHeritage },
  { id: 'tag', name: 'Doble Corona Parejas', category: 'Parejas', imageUrl: BELT_IMAGES.tag },
  { id: 'crimsonSkull', name: 'Acero y Cadenas', category: 'Extremo', imageUrl: BELT_IMAGES.crimsonSkull },
  { id: 'hardcore', name: 'Hierro Sin Reglas', category: 'Extremo', imageUrl: BELT_IMAGES.hardcore },
];

export function isValidBeltImageUrl(url?: string | null): url is string {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

export function resolveBeltImageUrl(input: {
  id?: string;
  leagueId?: string;
  name?: string;
  division: ChampionshipDivision;
  tier: 'principal' | 'secundario' | 'especial';
}): string {
  const nameLower = `${input.id ?? ''} ${input.leagueId ?? ''} ${input.name ?? ''}`.toLowerCase();
  if (input.division === 'Femenina' || nameLower.includes('femen') || nameLower.includes('joshi') || nameLower.includes('reina')) {
    return BELT_IMAGES.women;
  }
  if (input.division === 'Parejas' || nameLower.includes('parejas')) {
    return nameLower.includes('cal') || nameLower.includes('reino') || nameLower.includes('maple')
      ? BELT_IMAGES.emeraldHeritage
      : BELT_IMAGES.tag;
  }
  if (
    nameLower.includes('extremo') ||
    nameLower.includes('tijuana') ||
    nameLower.includes('sin reglas')
  ) {
    return BELT_IMAGES.crimsonSkull;
  }
  if (
    nameLower.includes('hardcore') ||
    nameLower.includes('hierro') ||
    input.division === 'Abierto'
  ) {
    return BELT_IMAGES.hardcore;
  }
  if (input.division === 'Crucero' || nameLower.includes('crucero') || nameLower.includes('junior') || nameLower.includes('semicompleto')) {
    return nameLower.includes('odg') || nameLower.includes('veloz') || nameLower.includes('vertigo')
      ? BELT_IMAGES.violetStar
      : BELT_IMAGES.cruiser;
  }
  if (
    nameLower.includes('intercontinental') ||
    nameLower.includes('norteamericano') ||
    nameLower.includes('tv') ||
    nameLower.includes('televisivo')
  ) {
    return BELT_IMAGES.cobaltIntercontinental;
  }
  if (
    nameLower.includes('britannia') ||
    nameLower.includes('uk_') ||
    nameLower.includes('corona') ||
    nameLower.includes('canadiense') ||
    nameLower.includes('ca_')
  ) {
    return BELT_IMAGES.silverCrown;
  }
  if (
    nameLower.includes('azteca') ||
    nameLower.includes('mx_consejo') ||
    nameLower.includes('fronterizo') ||
    nameLower.includes('mx_furia')
  ) {
    return input.tier === 'principal' ? BELT_IMAGES.aztecJade : BELT_IMAGES.emeraldHeritage;
  }
  if (
    nameLower.includes('jp_') ||
    nameLower.includes('iwjp') ||
    nameLower.includes('nippon') ||
    nameLower.includes('osaka') ||
    nameLower.includes('dragón') ||
    nameLower.includes('dragon') ||
    nameLower.includes('puroresu')
  ) {
    return BELT_IMAGES.puroresu;
  }
  if (
    input.tier === 'secundario' ||
    nameLower.includes('nacional') ||
    nameLower.includes('estatal') ||
    nameLower.includes('europeo') ||
    nameLower.includes('costa')
  ) {
    return BELT_IMAGES.regional;
  }
  return BELT_IMAGES.world;
}

export function calculateRawWrestlerOvr(w: {
  skill: number;
  mic: number;
  popularity: number;
  momentum: number;
}): number {
  const weighted =
    w.skill * 0.42 +
    w.popularity * 0.28 +
    w.mic * 0.16 +
    w.momentum * 0.14;
  return weighted * 0.96 + 4;
}

export function calculateWrestlerOvr(w: {
  skill: number;
  mic: number;
  popularity: number;
  momentum: number;
}): number {
  return clamp(Math.round(calculateRawWrestlerOvr(w)), 60, 96);
}

export function calculateOvrThresholdProgress(w: {
  skill: number;
  mic: number;
  popularity: number;
  momentum: number;
}): {
  ovr: number;
  rawOvr: number;
  pctToRiseOvr: number;
  pctToDropOvr: number;
  levelProgressPct: number;
} {
  const rawOvr = calculateRawWrestlerOvr(w);
  const ovr = clamp(Math.round(rawOvr), 60, 96);
  if (ovr >= 96) {
    const pctToDropOvr = clamp(Math.round((rawOvr - 95.5) * 100), 1, 99);
    return {
      ovr,
      rawOvr,
      pctToRiseOvr: 0,
      pctToDropOvr,
      levelProgressPct: 100,
    };
  }
  if (ovr <= 60) {
    const pctToRiseOvr = clamp(Math.round((60.5 - rawOvr) * 100), 1, 99);
    return {
      ovr,
      rawOvr,
      pctToRiseOvr,
      pctToDropOvr: 0,
      levelProgressPct: clamp(100 - pctToRiseOvr, 0, 99),
    };
  }
  const pctToRiseOvr = clamp(Math.round((ovr + 0.5 - rawOvr) * 100), 1, 99);
  const pctToDropOvr = clamp(Math.round((rawOvr - (ovr - 0.5)) * 100), 1, 99);
  const levelProgressPct = clamp(Math.round((rawOvr - (ovr - 0.5)) * 100), 1, 99);
  return {
    ovr,
    rawOvr,
    pctToRiseOvr,
    pctToDropOvr,
    levelProgressPct,
  };
}

export function calculateWrestlerPotential(input: {
  age: number;
  tier: RosterTier;
  ovr: number;
  id: string;
}): number {
  const h = hashNum(input.id + '_pot');
  if (input.age <= 24) {
    const upside = (input.tier === 'Promesa' ? 11 : 8) + (h % 6);
    return clamp(input.ovr + upside, Math.min(96, input.ovr + 4), 96);
  }
  if (input.age <= 29) {
    const upside = 4 + (h % 5);
    return clamp(input.ovr + upside, Math.min(96, input.ovr + 2), 96);
  }
  if (input.age <= 34) {
    return clamp(input.ovr + 1 + (h % 3), input.ovr, 96);
  }
  return clamp(input.ovr, 60, 96);
}

export function createCompleteWrestler(input: {
  id: string;
  name: string;
  alias: string;
  bio: string;
  age: number;
  retirementAge?: number;
  retired?: boolean;
  gender?: Gender;
  division?: Division;
  nationality: CountryCode;
  lineage?: string;
  personality: WrestlerPersonality;
  motivation?: MotivationType;
  psychology?: Partial<WrestlerPsychology>;
  style: WrestlingStyle;
  alignment: 'Face' | 'Heel';
  tier: RosterTier;
  skill: number;
  mic: number;
  charisma: number;
  popularity: number;
  momentum?: number;
  stamina?: number;
  morale?: number;
  salary: number;
  signingBonus?: number;
  durationMonths?: number;
  wins?: number;
  losses?: number;
  finisher: string;
  portraitUrl?: string;
  accentColor?: string;
  titleHeld?: string | null;
  titlesHeld?: string[];
  tagTeamId?: string | null;
  originLeagueId?: string;
  originLeagueName?: string;
  currentPromotionId?: string;
  avatarOverrides?: Partial<WrestlerAvatarSpec>;
  usedSignatures?: Set<string>;
  currentWeek?: number;
}): Wrestler {
  const currentWeek = input.currentWeek ?? 1;
  const gender = input.gender ?? inferGenderFromName(input.name, input.bio);
  const division = input.division ?? deriveDivision(gender, input.style, input.skill);
  const cardPosition = deriveCardPosition(input.tier, input.popularity, input.skill);
  const motivation =
    input.motivation ?? deriveMotivation(input.personality, input.age, input.tier, input.id);
  const morale = input.morale ?? 84;
  const psychology: WrestlerPsychology = {
    ...buildPsychologyForWrestler(
      input.id,
      input.personality,
      motivation,
      input.age,
      morale
    ),
    ...(input.psychology ?? {}),
  };
  const contract = buildContractForWrestler(
    input.id,
    input.salary,
    cardPosition,
    input.titleHeld,
    psychology,
    currentWeek,
    input.durationMonths
  );
  const accentColor = input.accentColor ?? pickCharacterGearColor(input.id);
  const momentum = input.momentum ?? 68;
  const ovr = calculateWrestlerOvr({
    skill: input.skill,
    mic: input.mic,
    popularity: input.popularity,
    momentum,
  });
  const potential = calculateWrestlerPotential({
    age: input.age,
    tier: input.tier,
    ovr,
    id: input.id,
  });

  return {
    id: input.id,
    name: input.name,
    alias: input.alias,
    bio: input.bio,
    age: input.age,
    retirementAge: input.retirementAge ?? (gender === 'F' ? 44 : 46),
    retired: input.retired ?? false,
    gender,
    division,
    nationality: input.nationality,
    lineage: input.lineage,
    personality: input.personality,
    motivation,
    psychology,
    aspirations: buildAspirationsForWrestler(
      input.id,
      input.tier,
      division,
      input.age,
      motivation,
      input.titleHeld,
      currentWeek
    ),
    contract,
    satisfactionLog: {
      weeksWithoutBooking: 0,
      consecutiveLosses: 0,
      unfulfilledPromises: 0,
    },
    cardPosition,
    style: input.style,
    alignment: input.alignment,
    tier: input.tier,
    skill: input.skill,
    mic: input.mic,
    charisma: input.charisma,
    popularity: input.popularity,
    momentum,
    initialMomentum: momentum,
    prevMomentum: momentum,
    ovr,
    initialOvr: ovr,
    prevOvr: ovr,
    potential,
    stamina: input.stamina ?? 94,
    morale,
    salary: input.salary,
    signingBonus: input.signingBonus ?? Math.round(input.salary * 3.8),
    contractWeeks: Math.max(0, contract.expiryWeek - currentWeek),
    injuredWeeks: 0,
    wins: input.wins ?? 6,
    losses: input.losses ?? 3,
    finisher: input.finisher,
    portraitUrl: input.portraitUrl ?? '',
    accentColor,
    titleHeld: input.titlesHeld?.[0] ?? input.titleHeld ?? null,
    titlesHeld:
      input.titlesHeld ??
      (input.titleHeld ? [input.titleHeld] : []),
    tagTeamId: input.tagTeamId ?? null,
    originLeagueId: input.originLeagueId,
    originLeagueName: input.originLeagueName,
    currentPromotionId: input.currentPromotionId,
    avatar: buildUniqueAvatar(
      input.id,
      { secondaryColor: accentColor, ...input.avatarOverrides },
      input.usedSignatures,
      gender
    ),
  };
}

/**
 * Hydrates a partial/legacy Wrestler safely without resetting existing progress or portraits.
 */
export function hydrateWrestler(
  raw: Partial<Wrestler> & { id: string; name: string },
  currentWeek: number,
  promotionId?: string
): Wrestler {
  const gender: Gender = raw.gender ?? inferGenderFromName(raw.name, raw.bio ?? '');
  const style: WrestlingStyle = raw.style ?? 'Técnico';
  const skill = raw.skill ?? 75;
  const mic = raw.mic ?? 70;
  const popularity = raw.popularity ?? 65;
  const momentum = raw.momentum ?? 65;
  const tier: RosterTier = raw.tier ?? 'Media Cartelera';
  const division: Division = raw.division ?? deriveDivision(gender, style, skill);
  const cardPosition: CardPosition =
    raw.cardPosition ?? deriveCardPosition(tier, popularity, skill);
  const personality: WrestlerPersonality = raw.personality ?? 'Líder Noble';
  const motivation: MotivationType =
    raw.motivation ?? deriveMotivation(personality, raw.age ?? 28, tier, raw.id);
  const morale = clamp(raw.morale ?? raw.psychology?.careerSatisfaction ?? 82, 8, 100);
  const psychology: WrestlerPsychology = raw.psychology
    ? {
        loyalty: raw.psychology.loyalty ?? 60,
        ambition: raw.psychology.ambition ?? 65,
        professionalism: raw.psychology.professionalism ?? 70,
        patience: raw.psychology.patience ?? 60,
        ego: raw.psychology.ego ?? 55,
        competitiveness: raw.psychology.competitiveness ?? 70,
        financialGreed: raw.psychology.financialGreed ?? 50,
        fameDrive: raw.psychology.fameDrive ?? 60,
        boardTrust: raw.psychology.boardTrust ?? 75,
        careerSatisfaction: morale,
      }
    : buildPsychologyForWrestler(raw.id, personality, motivation, raw.age ?? 28, morale);

  const salary = raw.contract?.salary ?? raw.salary ?? 4500;
  const rawWeeks = raw.contractWeeks ?? 12;
  const contract: WrestlerContract = raw.contract
    ? {
        ...raw.contract,
        salary: raw.contract.salary ?? salary,
        expiryWeek: raw.contract.expiryWeek ?? currentWeek + Math.max(1, rawWeeks),
        clauses: Array.isArray(raw.contract.clauses) ? raw.contract.clauses : [],
        datesPerMonth: raw.contract.datesPerMonth ?? 4,
      }
    : {
        ...buildContractForWrestler(
          raw.id,
          salary,
          cardPosition,
          raw.titleHeld,
          psychology,
          currentWeek,
          Math.max(1, Math.round(rawWeeks / WEEKS_PER_MONTH))
        ),
        expiryWeek: currentWeek + Math.max(1, rawWeeks),
      };

  const accentColor = raw.accentColor ?? pickCharacterGearColor(raw.id);
  const avatar = raw.avatar
    ? { ...raw.avatar, facialHair: gender === 'F' ? 'none' : raw.avatar.facialHair }
    : buildUniqueAvatar(raw.id, { secondaryColor: accentColor }, undefined, gender);

  const age = raw.age ?? 28;
  const ovr = calculateWrestlerOvr({ skill, mic, popularity, momentum });
  const potential = raw.potential ?? calculateWrestlerPotential({ age, tier, ovr, id: raw.id });

  return {
    id: raw.id,
    name: raw.name,
    alias: raw.alias ?? 'Competidor',
    bio: raw.bio ?? 'Luchador profesional activo en el circuito internacional.',
    age,
    retirementAge: raw.retirementAge ?? (gender === 'F' ? 44 : 46),
    retired: raw.retired ?? false,
    activeLegend: raw.activeLegend,
    specialReturnWeeks: raw.specialReturnWeeks,
    gender,
    division,
    nationality: raw.nationality ?? 'US',
    lineage: raw.lineage,
    personality,
    motivation,
    psychology,
    aspirations:
      Array.isArray(raw.aspirations) && raw.aspirations.length > 0
        ? raw.aspirations
        : buildAspirationsForWrestler(
            raw.id,
            tier,
            division,
            age,
            motivation,
            raw.titleHeld,
            currentWeek
          ),
    contract,
    satisfactionLog: raw.satisfactionLog ?? {
      weeksWithoutBooking: 0,
      consecutiveLosses: 0,
      unfulfilledPromises: 0,
    },
    cardPosition,
    style,
    alignment: raw.alignment ?? 'Face',
    tier,
    skill,
    mic,
    charisma: raw.charisma ?? 72,
    popularity,
    momentum,
    initialMomentum: raw.initialMomentum ?? momentum,
    prevMomentum: raw.prevMomentum ?? momentum,
    ovr,
    initialOvr: raw.initialOvr ?? ovr,
    prevOvr: raw.prevOvr ?? ovr,
    potential,
    stamina: raw.stamina ?? 92,
    morale,
    salary: contract.salary,
    signingBonus: raw.signingBonus ?? Math.round(contract.salary * 3.5),
    contractWeeks: Math.max(0, contract.expiryWeek - currentWeek),
    injuredWeeks: raw.injuredWeeks ?? 0,
    wins: raw.wins ?? 0,
    losses: raw.losses ?? 0,
    finisher: raw.finisher ?? 'Remate Estelar',
    avatar,
    portraitUrl: raw.portraitUrl ?? '',
    accentColor,
    titleHeld:
      (Array.isArray(raw.titlesHeld)
        ? raw.titlesHeld
        : raw.titleHeld
        ? [raw.titleHeld]
        : [])[0] ?? null,
    titlesHeld: Array.isArray(raw.titlesHeld)
      ? Array.from(new Set(raw.titlesHeld))
      : raw.titleHeld
      ? [raw.titleHeld]
      : [],
    tagTeamId: raw.tagTeamId ?? null,
    lastBookedWeek: raw.lastBookedWeek,
    lastTrainedWeek: raw.lastTrainedWeek,
    lastRecoveredWeek: raw.lastRecoveredWeek,
    careerTrainings: raw.careerTrainings,
    careerRecoveries: raw.careerRecoveries,
    trainingProgress: raw.trainingProgress,
    loanWeeksRemaining: raw.loanWeeksRemaining,
    originLeagueName: raw.originLeagueName,
    originLeagueId: raw.originLeagueId,
    currentPromotionId: raw.currentPromotionId ?? promotionId,
    recentMatches: raw.recentMatches,
    factionId: raw.factionId ?? null,
    careerStats: raw.careerStats,
    careerMilestones: raw.careerMilestones,
    companyStints: raw.companyStints,
    hallOfFame: raw.hallOfFame,
    scoutingTag: raw.scoutingTag,
  };
}

export function createChampionshipRecord(input: {
  id: string;
  leagueId: string;
  name: string;
  tier: 'principal' | 'secundario' | 'especial';
  division: ChampionshipDivision;
  prestige?: number;
  prestigeBonus: number;
  creationCost?: number;
  holderId: string | null;
  holderName?: string | null;
  holderPartnerId?: string | null;
  holderPartnerName?: string | null;
  wonWeek?: number;
  defenses?: number;
  contenderIds?: string[];
  imageUrl?: string;
}): Championship {
  const holderLabel = input.holderName
    ? input.holderPartnerName
      ? `${input.holderName} & ${input.holderPartnerName} (Campeones Inaugurales)`
      : `${input.holderName} (Campeón Inaugural)`
    : [];

  const defaultPrestige =
    input.tier === 'principal' ? 76 : input.tier === 'secundario' ? 58 : 54;

  const resolvedImage = isValidBeltImageUrl(input.imageUrl)
    ? input.imageUrl
    : resolveBeltImageUrl({
        id: input.id,
        leagueId: input.leagueId,
        name: input.name,
        division: input.division,
        tier: input.tier,
      });

  return {
    id: input.id,
    leagueId: input.leagueId,
    name: input.name,
    tier: input.tier,
    division: input.division,
    prestige: clamp(input.prestige ?? defaultPrestige, 15, 100),
    prestigeBonus: input.prestigeBonus,
    creationCost: input.creationCost ?? (input.tier === 'principal' ? 85000 : 55000),
    holderId: input.holderId,
    holderPartnerId: input.holderPartnerId ?? null,
    wonWeek: input.wonWeek ?? 1,
    defenses: input.defenses ?? (input.holderId ? 1 : 0),
    contenderIds: input.contenderIds ?? [],
    associatedRivalryIds: [],
    history: Array.isArray(holderLabel) ? holderLabel : [holderLabel],
    reignHistory: input.holderName
      ? [
          {
            championId: input.holderId,
            championName: input.holderName,
            partnerName: input.holderPartnerName ?? undefined,
            wonWeek: input.wonWeek ?? 1,
            defenses: input.defenses ?? 1,
          },
        ]
      : [],
    stats: {
      totalReigns: input.holderId ? 1 : 0,
      longestReignWeeks: input.holderId ? 4 : 0,
      bestDefenseRating: input.holderId ? 3.8 : 0,
    },
    imageUrl: resolvedImage,
  };
}
