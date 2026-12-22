import {
  ArenaTier,
  BrandFocus,
  Championship,
  ChampionshipDivision,
  CountryCode,
  DifficultyMode,
  RivalPromotion,
  RosterQualityStart,
  SponsorBrand,
  StartingBudgetTier,
  TvDeal,
  WrestlerPersonality,
} from '../types/game';
import { buildOfficialCompaniesEcosystem } from './ecosystemGenerator';
import { PORTRAIT_LIBRARY } from './portraits';
import { createChampionshipRecord } from './wrestlerFactory';

export { PORTRAIT_LIBRARY };

export const COUNTRIES: Record<
  CountryCode,
  {
    code: CountryCode;
    name: string;
    styleIdentity: string;
    flagLabel: string;
    cities: string[];
  }
> = {
  US: {
    code: 'US',
    name: 'Estados Unidos',
    styleIdentity: 'Megaproducción televisiva, rivalidades épicas y grandes estadios.',
    flagLabel: 'USA',
    cities: ['Nueva York', 'Los Ángeles', 'Chicago', 'Dallas'],
  },
  MX: {
    code: 'MX',
    name: 'México',
    styleIdentity: 'Cuna de la Lucha Libre, máscaras legendarias y vuelos de alto riesgo.',
    flagLabel: 'MEX',
    cities: ['Ciudad de México', 'Guadalajara', 'Monterrey', 'Tijuana', 'Mexicali'],
  },
  JP: {
    code: 'JP',
    name: 'Japón',
    styleIdentity: 'Tradición Puroresu, Strong Style y espíritu de combate.',
    flagLabel: 'JPN',
    cities: ['Tokio', 'Osaka', 'Yokohama', 'Sapporo'],
  },
  UK: {
    code: 'UK',
    name: 'Reino Unido',
    styleIdentity: 'Catch Wrestling británico, llaves clásicas y público apasionado.',
    flagLabel: 'GBR',
    cities: ['Londres', 'Mánchester', 'Birmingham', 'Glasgow'],
  },
  CA: {
    code: 'CA',
    name: 'Canadá',
    styleIdentity: 'Escuela técnica de élite, sumisiones implacables y orgullo familiar.',
    flagLabel: 'CAN',
    cities: ['Toronto', 'Montreal', 'Calgary', 'Vancouver'],
  },
};

export const CITY_PROFILES: Record<
  string,
  {
    localArena: string;
    marketMult: number;
    flavor: string;
  }
> = {
  Mexicali: {
    localArena: 'Auditorio del Estado / Plaza Calafia',
    marketMult: 1.06,
    flavor: 'Plaza fronteriza apasionada con tradición cachanilla, duelos de máscaras y choque México-EE. UU.',
  },
  Tijuana: {
    localArena: 'Auditorio Municipal Fausto Gutiérrez',
    marketMult: 1.04,
    flavor: 'Cuna de la lucha extrema fronteriza y público exigente sin filtros.',
  },
  'Ciudad de México': {
    localArena: 'Arena Catedral Capitalina',
    marketMult: 1.12,
    flavor: 'Templo sagrado de la lucha libre tradicional y llaves a ras de lona.',
  },
  Guadalajara: {
    localArena: 'Arena Coliseo de Occidente',
    marketMult: 1.05,
    flavor: 'Público vibrante que premia vuelos espectaculares y rivalidades técnicas.',
  },
  Monterrey: {
    localArena: 'Arena Sultán del Norte',
    marketMult: 1.07,
    flavor: 'Plaza de gran poder adquisitivo y afición ruda e intensa.',
  },
  'Nueva York': {
    localArena: 'Manhattan Garden Arena',
    marketMult: 1.16,
    flavor: 'Meca televisiva del entretenimiento deportivo mundial.',
  },
  'Los Ángeles': {
    localArena: 'Pacific Coast Pavilion',
    marketMult: 1.13,
    flavor: 'Escaparate global con celebridades en primera fila.',
  },
  Chicago: {
    localArena: 'Windy City Stockyard',
    marketMult: 1.1,
    flavor: 'La afición más ruidosa, crítica y fiel de Norteamérica.',
  },
  Dallas: {
    localArena: 'Lone Star Sportatorium',
    marketMult: 1.03,
    flavor: 'Tradición sureña con rivalidades de orgullo y cantera universitaria.',
  },
};

export const WOMENS_DIVISION_UNLOCK_COST = 55000;
export const WOMENS_DIVISION_MIN_PRESTIGE = 44;

export interface DifficultyEconomyProfile {
  id: DifficultyMode;
  label: string;
  revenueMult: number;
  merchMult: number;
  expenseMult: number;
  salaryExpectationMult: number;
  debtInterestRate: number;
  bankruptcyLimit: number;
  rivalBoost: number;
  crowdGrowthMult: number;
  moralePenalty: number;
  summary: string;
}

export const DIFFICULTY_ECONOMY_PROFILES: Record<DifficultyMode, DifficultyEconomyProfile> = {
  accesible: {
    id: 'accesible',
    label: 'Fácil',
    revenueMult: 1.12,
    merchMult: 1.15,
    expenseMult: 0.88,
    salaryExpectationMult: 0.9,
    debtInterestRate: 0.04,
    bankruptcyLimit: -150000,
    rivalBoost: -0.14,
    crowdGrowthMult: 1.16,
    moralePenalty: 0,
    summary: '+12% ingresos, -12% costos, salarios -10%, 4% interés deuda y quiebra en -$150k.',
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    revenueMult: 1.0,
    merchMult: 1.0,
    expenseMult: 1.0,
    salaryExpectationMult: 1.0,
    debtInterestRate: 0.06,
    bankruptcyLimit: -100000,
    rivalBoost: 0,
    crowdGrowthMult: 1.0,
    moralePenalty: 0,
    summary: 'Curva real: márgenes ajustados al inicio, 6% interés deuda y quiebra en -$100k.',
  },
  dificil: {
    id: 'dificil',
    label: 'Difícil',
    revenueMult: 0.9,
    merchMult: 0.86,
    expenseMult: 1.12,
    salaryExpectationMult: 1.12,
    debtInterestRate: 0.085,
    bankruptcyLimit: -75000,
    rivalBoost: 0.16,
    crowdGrowthMult: 0.84,
    moralePenalty: -1,
    summary: '-10% ingresos, +12% costos/salarios, 8.5% interés, quiebra en -$75k y rivales más duros.',
  },
};

export function getDifficultyEconomyProfile(
  difficulty: DifficultyMode = 'normal'
): DifficultyEconomyProfile {
  return DIFFICULTY_ECONOMY_PROFILES[difficulty] ?? DIFFICULTY_ECONOMY_PROFILES.normal;
}

export const ROSTER_QUALITY_MODES: {
  id: RosterQualityStart;
  label: string;
  difficultyLabel: string;
  startingBudget: number;
  startingFans: number;
  startingPrestige: number;
  description: string;
}[] = [
  {
    id: 'novato',
    label: 'Promesas Independientes',
    difficultyLabel: 'Difícil',
    startingBudget: 160000,
    startingFans: 16500,
    startingPrestige: 25,
    description:
      'Empresa chica sin división femenil inicial y nómina austera. Escalar a arenas grandes exige disciplina.',
  },
  {
    id: 'equilibrado',
    label: 'Elenco Competitivo',
    difficultyLabel: 'Normal',
    startingBudget: 250000,
    startingFans: 34000,
    startingPrestige: 38,
    description:
      'Promotora emergente lista para dar el salto al Teatro Nacional si controlas gastos y ratings.',
  },
  {
    id: 'estelar',
    label: 'Superestrellas Consagradas',
    difficultyLabel: 'Accesible',
    startingBudget: 410000,
    startingFans: 56000,
    startingPrestige: 46,
    description:
      'Elenco consolidado en Teatro Nacional con división femenil activa, aunque con nómina estelar.',
  },
];

export const STARTING_BUDGET_TIERS: {
  id: StartingBudgetTier;
  label: string;
  multiplier: number;
  summary: string;
}[] = [
  {
    id: 'ajustado',
    label: 'Ajustado',
    multiplier: 0.58,
    summary: '58% del fondo base · Cada peso cuenta desde la Semana 1',
  },
  {
    id: 'medio',
    label: 'Medio',
    multiplier: 1.0,
    summary: '100% del fondo estándar · Crecimiento progresivo',
  },
  {
    id: 'grande',
    label: 'Grande',
    multiplier: 1.6,
    summary: '160% de capital · Margen fuerte para fichajes e infraestructura',
  },
];

export function calculateStartingBudget(
  baseBudget: number,
  tier: StartingBudgetTier = 'medio'
): number {
  const found = STARTING_BUDGET_TIERS.find((t) => t.id === tier) ?? STARTING_BUDGET_TIERS[1];
  return Math.max(85000, Math.round((baseBudget * found.multiplier) / 5000) * 5000);
}

export const PERSONALITY_EFFECTS: Record<WrestlerPersonality, string> = {
  'Líder Noble': 'Eleva la moral del vestidor y brilla en duelos titulares.',
  'Calculador Frío': 'Mantiene regularidad en luchas técnicas y rivalidades largas.',
  'Rebelde Imparable': 'Genera alto impulso (Momentum) en combates sin descalificación.',
  'Showman Narcisista': 'Sobresale en micrófono, recaudación y activaciones comerciales.',
  'Guerrero Estoico': 'Pierde menos energía por combate y rara vez baja la moral.',
  'Temerario Carismático': 'Conquista rápido a la afición y atrae interés de grandes ligas.',
  'Veterano Estratega': 'Aporta estabilidad de rating incluso ante rivales jóvenes.',
  'Bestia Implacable': 'Domina jaulas y estipulaciones físicas con presencia intimidante.',
};

export const INITIAL_CHAMPIONSHIPS: Championship[] = [
  createChampionshipRecord({
    id: 'champ_world',
    leagueId: 'player',
    name: 'Campeonato Mundial Peso Completo',
    tier: 'principal',
    division: 'Masculina',
    prestige: 78,
    prestigeBonus: 0.5,
    holderId: 'w_1',
    holderName: 'Titán Azteca',
    wonWeek: 1,
    defenses: 3,
  }),
  createChampionshipRecord({
    id: 'champ_midcard',
    leagueId: 'player',
    name: 'Campeonato Nacional',
    tier: 'secundario',
    division: 'Crucero',
    prestige: 60,
    prestigeBonus: 0.35,
    holderId: 'w_3',
    holderName: 'Adrián Halcón',
    wonWeek: 1,
    defenses: 2,
  }),
  createChampionshipRecord({
    id: 'champ_women',
    leagueId: 'player',
    name: 'Campeonato Mundial Femenil',
    tier: 'principal',
    division: 'Femenina',
    prestige: 70,
    prestigeBonus: 0.45,
    holderId: 'w_4',
    holderName: 'Valeria Tormenta',
    wonWeek: 1,
    defenses: 1,
  }),
];

export const CHAMPIONSHIP_BLUEPRINTS: {
  tier: 'principal' | 'secundario' | 'especial';
  division: ChampionshipDivision;
  label: string;
  cost: number;
  prestigeBonus: number;
  description: string;
}[] = [
  {
    tier: 'secundario',
    division: 'Masculina',
    label: 'Título Secundario Masculino',
    cost: 48000,
    prestigeBonus: 0.35,
    description: 'Abierto a toda la división masculina sin límite de peso o estilo (+0.35★).',
  },
  {
    tier: 'principal',
    division: 'Femenina',
    label: 'Campeonato Femenil',
    cost: 68000,
    prestigeBonus: 0.45,
    description: 'Corona principal para consolidar la división femenil de tu promoción (+0.45★).',
  },
  {
    tier: 'secundario',
    division: 'Parejas',
    label: 'Campeonato Mundial de Parejas',
    cost: 62000,
    prestigeBonus: 0.4,
    description: 'Cinturones dobles para impulsar tus equipos reales y rivalidades en dupla (+0.40★).',
  },
  {
    tier: 'especial',
    division: 'Abierto',
    label: 'Título Extremo / Puroresu Abierto',
    cost: 62000,
    prestigeBonus: 0.45,
    description: 'Cinturón temático sin límites de peso perfecto para rivalidades intensas (+0.45★).',
  },
  {
    tier: 'principal',
    division: 'Masculina',
    label: 'Megacampeonato Supremo',
    cost: 95000,
    prestigeBonus: 0.6,
    description: 'Joya máxima de prestigio para eventos estelares y PPVs históricos (+0.60★).',
  },
];

export const BRAND_COLOR_OPTIONS = [
  { label: 'Oro Campeón', hex: '#E5A93C' },
  { label: 'Carmesí Arena', hex: '#DC2626' },
  { label: 'Azul Eléctrico', hex: '#38BDF8' },
  { label: 'Esmeralda', hex: '#10B981' },
  { label: 'Púrpura Real', hex: '#A855F7' },
];

export const BRAND_PRESETS: {
  name: string;
  shortCode: string;
  country: CountryCode;
  city: string;
  focus: BrandFocus;
  primaryColor: string;
  tagline: string;
}[] = [
  {
    name: 'Lucha Suprema',
    shortCode: 'LS',
    country: 'MX',
    city: 'Ciudad de México',
    focus: 'tecnica',
    primaryColor: '#E5A93C',
    tagline: 'Pureza en el ring, llaves maestras y combates de cinco estrellas.',
  },
  {
    name: 'Imperio Titán',
    shortCode: 'IT',
    country: 'US',
    city: 'Nueva York',
    focus: 'espectaculo',
    primaryColor: '#38BDF8',
    tagline: 'Grandes rivalidades, promos inolvidables y megaproducción televisiva.',
  },
  {
    name: 'Furia Underground',
    shortCode: 'FU',
    country: 'JP',
    city: 'Tokio',
    focus: 'caos',
    primaryColor: '#DC2626',
    tagline: 'Estipulaciones extremas, golpes secos y adrenalina sin frenos.',
  },
  {
    name: 'Albión Pro Catch',
    shortCode: 'AP',
    country: 'UK',
    city: 'Londres',
    focus: 'tecnica',
    primaryColor: '#10B981',
    tagline: 'Tradición británica, llaveo clásico y rivalidades de honor.',
  },
  {
    name: 'Norte Dorado Pro',
    shortCode: 'ND',
    country: 'CA',
    city: 'Toronto',
    focus: 'tecnica',
    primaryColor: '#EF4444',
    tagline: 'Escuela técnica canadiense, combate limpio y dinastías históricas.',
  },
];

export const FOCUS_DESCRIPTIONS: Record<
  BrandFocus,
  { label: string; bonusText: string; detail: string }
> = {
  tecnica: {
    label: 'Técnica y Espectáculo',
    bonusText: '+0.30★ en luchas de Técnicos y Aéreos',
    detail: 'Premia la calidad pura sobre la lona y las secuencias atléticas.',
  },
  espectaculo: {
    label: 'Mainstream y Promos',
    bonusText: '+0.35★ en Segmentos y +10% en taquilla',
    detail: 'Maximiza el carisma, las historias personales y el negocio televisivo.',
  },
  caos: {
    label: 'Hardcore y Caos',
    bonusText: '+0.40★ en Jaulas, Mesas y Sin Descalificación',
    detail: 'Atrae al público más intenso con luchas extremas y brawlers.',
  },
};

export const SPONSOR_BRANDS: SponsorBrand[] = [
  {
    id: 'sp_voltaje',
    name: 'Bebida Voltaje',
    sector: 'Hidratación Deportiva',
    minPrestige: 28,
    activationPayout: 9500,
    weeklyContractBonus: 4500,
    description: 'Patrocinio energético ideal para segmentos dinámicos y activaciones en ringside.',
    accentColor: '#38BDF8',
  },
  {
    id: 'sp_titan_auto',
    name: 'Motores Titán',
    sector: 'Automotriz',
    minPrestige: 45,
    activationPayout: 15500,
    weeklyContractBonus: 9000,
    description: 'Entradas espectaculares en vehículos y presencia de marca en eventos PPV.',
    accentColor: '#DC2626',
  },
  {
    id: 'sp_cronos',
    name: 'Relojes Cronos',
    sector: 'Alta Relojería',
    minPrestige: 62,
    activationPayout: 23000,
    weeklyContractBonus: 15000,
    description: 'Socio oficial de cronometraje para combates titulares de prestigio.',
    accentColor: '#E5A93C',
  },
  {
    id: 'sp_arena_games',
    name: 'Arena Interactive',
    sector: 'Videojuegos',
    minPrestige: 76,
    activationPayout: 32000,
    weeklyContractBonus: 24000,
    description: 'Alianza global con torneos digitales y activaciones interactivas con fans.',
    accentColor: '#A855F7',
  },
];

export const ARENA_TIERS: ArenaTier[] = [
  {
    id: 'gym',
    name: 'Gimnasio Metropolitano',
    capacity: 1500,
    weeklyRent: 7500,
    upgradeCost: 0,
    minPrestige: 0,
    description: 'Recinto íntimo para construir base fiel. Margen ajustado hasta ganar audiencia.',
  },
  {
    id: 'theater',
    name: 'Teatro Nacional',
    capacity: 4600,
    weeklyRent: 22000,
    upgradeCost: 110000,
    minPrestige: 42,
    description: 'Acústica vibrante, iluminación televisiva y un salto claro en ingresos de taquilla.',
  },
  {
    id: 'coliseum',
    name: 'Coliseo Central',
    capacity: 15000,
    weeklyRent: 62000,
    upgradeCost: 340000,
    minPrestige: 62,
    description: 'Arena de primer nivel capaz de albergar eventos PPV memorables.',
  },
  {
    id: 'stadium',
    name: 'Estadio Olímpico Titan',
    capacity: 48000,
    weeklyRent: 165000,
    upgradeCost: 850000,
    minPrestige: 80,
    description: 'La cumbre mundial de la lucha libre profesional.',
  },
];

export const TV_DEALS: TvDeal[] = [
  {
    id: 'streaming_indie',
    name: 'Streaming Independiente',
    weeklyPayout: 12000,
    minPrestige: 0,
    minAvgRating: 0,
    audienceBonus: 1.0,
    description: 'Emisión digital básica que exige controlar nómina y gastos para no perder dinero.',
  },
  {
    id: 'cable_deportes',
    name: 'Cadena Cable Deportes',
    weeklyPayout: 34000,
    minPrestige: 44,
    minAvgRating: 2.8,
    audienceBonus: 1.22,
    description: 'Franja semanal en horario estelar con mayor exposición nacional.',
  },
  {
    id: 'prime_tv',
    name: 'Red Nacional Prime',
    weeklyPayout: 84000,
    minPrestige: 64,
    minAvgRating: 3.35,
    audienceBonus: 1.5,
    description: 'Derechos televisivos de élite que multiplican tus ingresos semanales.',
  },
  {
    id: 'global_network',
    name: 'Sindicato Global PPV',
    weeklyPayout: 175000,
    minPrestige: 82,
    minAvgRating: 3.85,
    audienceBonus: 1.9,
    description: 'Distribución internacional en 90 países y prima masiva en PPV.',
  },
];

export const INITIAL_LEAGUES: RivalPromotion[] = buildOfficialCompaniesEcosystem(1);
