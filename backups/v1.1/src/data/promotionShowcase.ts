import {
  CareerState,
  CountryCode,
  DifficultyMode,
  RivalPromotion,
  SaveSlotMeta,
} from '../types/game';
import { ARENA_TIERS, CITY_PROFILES, COUNTRIES, TV_DEALS } from './brands';

export type WorldRegion = 'ALL' | 'Norteamérica' | 'Latinoamérica' | 'Europa' | 'Asia';

export const WORLD_REGION_OPTIONS: { id: WorldRegion; label: string }[] = [
  { id: 'ALL', label: 'Todas las regiones' },
  { id: 'Norteamérica', label: 'Norteamérica' },
  { id: 'Latinoamérica', label: 'Latinoamérica' },
  { id: 'Europa', label: 'Europa' },
  { id: 'Asia', label: 'Asia' },
];

export const COUNTRY_TO_REGION: Record<CountryCode, Exclude<WorldRegion, 'ALL'>> = {
  US: 'Norteamérica',
  CA: 'Norteamérica',
  MX: 'Latinoamérica',
  UK: 'Europa',
  JP: 'Asia',
};

export interface HistoricalMilestone {
  year: string;
  title: string;
  detail: string;
}

export interface PromotionBriefing {
  region: Exclude<WorldRegion, 'ALL'>;
  careerDifficultyLabel: 'Accesible' | 'Equilibrada' | 'Exigente' | 'Desafío Elite';
  careerDifficultyTone: 'emerald' | 'sky' | 'amber' | 'red';
  ownerName: string;
  ownerTitle: string;
  ownerMessage: string;
  boardObjective: string;
  initialChallenges: string[];
  milestones: HistoricalMilestone[];
  venueName: string;
  tvDealName: string;
  academyLabel: string;
  productionLabel: string;
  programmingStyle: string;
  financialSituation: string;
  startDateLabel: string;
}

const CUSTOM_MILESTONES_BY_ID: Record<string, HistoricalMilestone[]> = {
  us_apex: [
    {
      year: '1984',
      title: 'Fundación en Nueva York',
      detail: 'Nace como promotor territorial del noreste y rápidamente conquista las arenas más grandes de Manhattan.',
    },
    {
      year: '1996',
      title: 'Expansión televisiva nacional',
      detail: 'Firma su primer acuerdo en horario estelar de costa a costa, marcando el estándar global de producción.',
    },
    {
      year: '2011',
      title: 'Hegemonía internacional',
      detail: 'Consolida giras anuales en América, Europa y Japón con cinco títulos activos y el mayor presupuesto mundial.',
    },
    {
      year: 'Hoy',
      title: 'Nueva era ejecutiva',
      detail: 'La junta directiva exige defender el trono #1 mientras renueva las rivalidades estelares de la década.',
    },
  ],
  us_pacific: [
    {
      year: '2018',
      title: 'Estreno en Los Ángeles',
      detail: 'Irrumpe en la costa oeste con una producción audiovisual ágil y contrataciones de alto impacto mediático.',
    },
    {
      year: '2021',
      title: 'Guerra de ratings',
      detail: 'Logra competir de tú a tú en audiencia semanal apostando por luchas espectaculares y estrellas carismáticas.',
    },
    {
      year: 'Hoy',
      title: 'Asalto al liderazgo',
      detail: 'Con respaldo financiero sólido, el objetivo es destronar a Apex y dominar la conversación global.',
    },
  ],
  us_ironclad: [
    {
      year: '2012',
      title: 'Origen subterráneo en Chicago',
      detail: 'Arranca en bodegas industriales con público fiel, estilo frontal y estipulaciones extremas sin censura.',
    },
    {
      year: '2017',
      title: 'Consolidación del sello Hardcore',
      detail: 'Su campeonato sin reglas y sus veladas brutales convierten a la empresa en culto internacional.',
    },
    {
      year: 'Hoy',
      title: 'Salto a las grandes ligas',
      detail: 'La directiva busca crecer en audiencia sin perder la identidad cruda que enamora a su afición.',
    },
  ],
  us_lonestar: [
    {
      year: '2008',
      title: 'Nace en el corazón de Texas',
      detail: 'Promotora regional centrada en jóvenes promesas, combates recios y rivalidades locales intensas.',
    },
    {
      year: '2019',
      title: 'Academia de desarrollo propia',
      detail: 'Inaugura su dojo de entrenamiento para formar luchadores que atraen la atención de las ligas mayores.',
    },
    {
      year: 'Hoy',
      title: 'Construir un imperio desde abajo',
      detail: 'Con presupuesto contenido, el éxito depende de descubrir talento, cuidar la caja y dar shows memorables.',
    },
  ],
  mx_consejo: [
    {
      year: '1953',
      title: 'Cuna de la lucha mexicana',
      detail: 'Una de las casas más históricas del planeta, guardiana del prestigio de las máscaras y los duelos de apuestas.',
    },
    {
      year: '1975',
      title: 'Época dorada de la arena catedral',
      detail: 'Llenos semanales constantes consolidan dinastías enteras y un estilo aéreo admirado en todo el mundo.',
    },
    {
      year: 'Hoy',
      title: 'Tradición ante el mercado global',
      detail: 'Defender el honor nacional frente a ofertas extranjeras y modernizar la televisión semanal.',
    },
  ],
  mx_vertigo: [
    {
      year: '1999',
      title: 'Revolución en Guadalajara',
      detail: 'Mezcla acrobacia moderna, historias cinematográficas y producciones vibrantes en horario estelar.',
    },
    {
      year: '2016',
      title: 'Giras de exportación',
      detail: 'Lleva el espectáculo mexicano a festivales internacionales y multiplica su base de seguidores jóvenes.',
    },
    {
      year: 'Hoy',
      title: 'La alternativa número uno',
      detail: 'Aumentar el prestigio y retener a sus figuras aéreas frente a los gigantes de Norteamérica.',
    },
  ],
  mx_furia: [
    {
      year: '2014',
      title: 'Frontera sin límites',
      detail: 'Surge en Tijuana como la promotora más rebelde de Latinoamérica, combinando lucha libre y caos extremo.',
    },
    {
      year: '2020',
      title: 'Culto en streaming',
      detail: 'Sus eventos virales multiplican seguidores pese a contar con recursos limitados.',
    },
    {
      year: 'Hoy',
      title: 'Supervivencia y ascenso',
      detail: 'Cada semana cuenta: equilibrar finanzas, fichar talento hambriento y convertir cada show en noticia.',
    },
  ],
  jp_nippon: [
    {
      year: '1972',
      title: 'Tradición del Strong Style',
      detail: 'Fundada en Tokio bajo disciplina marcial, respeto absoluto al cuadrilátero y combates clásicos.',
    },
    {
      year: '2004',
      title: 'El torneo más exigente de Asia',
      detail: 'Su sistema de clasificación y prestigio deportivo la convierten en referencia obligada para puristas.',
    },
    {
      year: 'Hoy',
      title: 'Expansión sin traicionar la esencia',
      detail: 'Sostener el nivel de élite en el ring mientras amplía su alcance comercial fuera de Japón.',
    },
  ],
  jp_osaka: [
    {
      year: '2006',
      title: 'Escuela de velocidad y técnica',
      detail: 'Creada en Osaka para impulsar atletas jóvenes de ritmo vertiginoso y química impecable en parejas.',
    },
    {
      year: '2018',
      title: 'Cantera reconocida mundialmente',
      detail: 'Varios campeones de otras regiones se graduaron en sus giras de desarrollo.',
    },
    {
      year: 'Hoy',
      title: 'Del prestigio regional a la cima',
      detail: 'Consolidar el roster joven y convertir cada defensa titular en espectáculo de cinco estrellas.',
    },
  ],
  gb_britannia: [
    {
      year: '1991',
      title: 'Renacimiento del catch británico',
      detail: 'Nace en Londres rescatando la llaveo clásico europeo con una puesta en escena sobria y elegante.',
    },
    {
      year: '2015',
      title: 'Trono europeo indiscutido',
      detail: 'Se consolida como la principal parada del wrestling profesional en el Reino Unido.',
    },
    {
      year: 'Hoy',
      title: 'Conquista del mercado transatlántico',
      detail: 'Competir en ratings globales y retener estrellas europeas ante el interés americano.',
    },
  ],
  ca_maple: [
    {
      year: '1997',
      title: 'Escuela técnica de Toronto',
      detail: 'Inspirada en el legado de las grandes dinastías canadienses de rendición y juego a ras de lona.',
    },
    {
      year: '2014',
      title: 'Alianza de talentos',
      detail: 'Se posiciona como escaparate respetado para atletas completos y rivales clásicos.',
    },
    {
      year: 'Hoy',
      title: 'Escalar al Top 5 mundial',
      detail: 'Hacer crecer la audiencia semanal y la caja sin sacrificar la calidad deportiva.',
    },
  ],
};

const OWNER_BY_COUNTRY: Record<CountryCode, { name: string; title: string }> = {
  US: { name: 'Arthur Vance', title: 'Presidente del Consejo Directivo' },
  MX: { name: 'Don Ernesto Herrera', title: 'Propietario y Patrono Fundador' },
  JP: { name: 'Kenji Takahashi', title: 'Director Ejecutivo y Maestro del Dojo' },
  UK: { name: 'Sir Malcolm Whitaker', title: 'Presidente de la Junta Directiva' },
  CA: { name: 'Gordon MacAllister', title: 'Fundador y Director General' },
};

const PROGRAMMING_STYLE_MAP: Record<string, string> = {
  'Hegemonía Global': 'Espectáculo masivo, megaeventos mensuales y narrativas de alcance mundial.',
  'Espectáculo y Ratings': 'Ritmo ágil, rivalidades mediáticas y enfoque prioritario en audiencia semanal.',
  'Tradición y Máscaras': 'Respeto por las dinastías, duelos de orgullo y prestigio de cada cinturón.',
  'Strong Style y Dojo': 'Combates de máxima exigencia física, honor marcial y valoración por técnica.',
  'Caos Hardcore': 'Estipulaciones sin reglas, brawlers intensos y conexión directa con la grada.',
  'Catch Clásico': 'Llaveo técnico, ritmo estratégico y combates construidos paso a paso.',
  'Cantera y Desarrollo': 'Apuesta por jóvenes talentos, scouting constante y crecimiento progresivo.',
};

export function getPromotionDifficulty(promo: RivalPromotion): {
  label: 'Accesible' | 'Equilibrada' | 'Exigente' | 'Desafío Elite';
  tone: 'emerald' | 'sky' | 'amber' | 'red';
} {
  if (promo.globalRank <= 2) return { label: 'Accesible', tone: 'emerald' };
  if (promo.globalRank <= 6) return { label: 'Equilibrada', tone: 'sky' };
  if (promo.globalRank <= 9) return { label: 'Exigente', tone: 'amber' };
  return { label: 'Desafío Elite', tone: 'red' };
}

export function getPromotionRegion(country: CountryCode): Exclude<WorldRegion, 'ALL'> {
  return COUNTRY_TO_REGION[country];
}

export function getPromotionBriefing(promo: RivalPromotion): PromotionBriefing {
  const region = getPromotionRegion(promo.country);
  const diff = getPromotionDifficulty(promo);
  const cityProfile = CITY_PROFILES[promo.city];
  const owner = OWNER_BY_COUNTRY[promo.country];
  const countryInfo = COUNTRIES[promo.country];

  const arenaTierIdx =
    promo.prestige >= 85 ? 4 : promo.prestige >= 74 ? 3 : promo.prestige >= 64 ? 2 : promo.prestige >= 54 ? 1 : 0;
  const tvTierIdx =
    promo.prestige >= 86 ? 4 : promo.prestige >= 76 ? 3 : promo.prestige >= 66 ? 2 : promo.prestige >= 56 ? 1 : 0;
  const arena = ARENA_TIERS[Math.min(arenaTierIdx, ARENA_TIERS.length - 1)];
  const tvDeal = TV_DEALS[Math.min(tvTierIdx, TV_DEALS.length - 1)];

  const netWeekly = promo.weeklyRevenue - promo.weeklyPayroll;
  const financialSituation =
    netWeekly >= 35000
      ? `Solvencia holgada: margen operativo semanal estimado de +$${Math.round(netWeekly).toLocaleString('es-ES')}.`
      : netWeekly >= 0
      ? `Finanzas equilibradas: flujo semanal estimado de +$${Math.round(netWeekly).toLocaleString('es-ES')}.`
      : `Presión presupuestaria: requiere ajustar nómina o elevar audiencia ($${Math.round(netWeekly).toLocaleString('es-ES')}/sem).`;

  const academyLvl = promo.academyLevel ?? (promo.philosophy === 'Cantera y Desarrollo' ? 3 : 2);
  const prodLvl = promo.productionLevel ?? (promo.prestige >= 80 ? 4 : promo.prestige >= 65 ? 3 : 2);

  const milestones: HistoricalMilestone[] = CUSTOM_MILESTONES_BY_ID[promo.id] ?? [
    {
      year: String(promo.foundedYear),
      title: `Fundación en ${promo.city}`,
      detail: `Inicio oficial de ${promo.name} dentro del circuito de ${countryInfo.name}.`,
    },
    {
      year: String(Math.min(2024, promo.foundedYear + 6)),
      title: 'Identidad consolidada',
      detail: `Adopta el enfoque de ${promo.philosophy.toLowerCase()} como sello frente a la afición local.`,
    },
    {
      year: 'Hoy',
      title: 'Nueva dirección ejecutiva',
      detail: `Busca escalar desde el puesto #${promo.globalRank} mundial bajo un nuevo General Manager.`,
    },
  ];

  const boardObjective =
    promo.globalRank === 1
      ? 'Defender el puesto #1 mundial, mantener prestigio por encima de 90 y cerrar la temporada con beneficio neto.'
      : promo.globalRank <= 3
      ? `Alcanzar el #1 mundial en ${promo.name}, elevar el prestigio a ${Math.min(98, promo.prestige + 6)} y proteger el talento estelar.`
      : promo.globalRank <= 6
      ? `Entrar al Top 3 mundial, superar los ${(Math.round((promo.fans * 1.35) / 1000) * 1000).toLocaleString('es-ES')} aficionados y sostener finanzas positivas.`
      : `Escalar al Top 5 mundial, multiplicar la audiencia base y convertir a ${promo.name} en un contendiente internacional.`;

  const initialChallenges: string[] = [
    promo.roster.length <= 14
      ? `Plantilla compacta (${promo.roster.length} luchadores): necesitarás fichajes inteligentes o desarrollo juvenil para evitar desgaste.`
      : `Gestionar el tiempo en televisión y la moral de un elenco amplio de ${promo.roster.length} competidores.`,
    promo.globalRank > 1
      ? `Competir por ratings y talento frente a las potencias globales encabezadas por el #1 del ranking.`
      : `Sostener las expectativas del público más exigente y evitar fugas de tus figuras principales.`,
    netWeekly < 10000
      ? `Optimizar costos de producción y salarios para construir un colchón financiero seguro.`
      : `Reinvertir el superávit semanal en infraestructura, acuerdos de TV y nuevas rivalidades de alto calibre.`,
  ];

  const ownerMessage =
    promo.globalRank === 1
      ? `Te entregamos las llaves del estándar mundial. Aquí no basta con ganar: cada semana debemos demostrar por qué ${promo.name} domina el cuadrilátero en ${countryInfo.name} y en todo el planeta.`
      : promo.globalRank <= 5
      ? `${promo.name} tiene la historia, el público y la ambición para dar el golpe definitivo. Confiamos en tu criterio para construir rivalidades inolvidables y llevarnos a la cima.`
      : `No partimos con la chequera de los gigantes, pero tenemos algo más difícil de comprar: identidad y hambre de gloria. Construye sobre nuestras raíces en ${promo.city} y haz que el mundo entero nos respete.`;

  return {
    region,
    careerDifficultyLabel: diff.label,
    careerDifficultyTone: diff.tone,
    ownerName: owner.name,
    ownerTitle: owner.title,
    ownerMessage,
    boardObjective,
    initialChallenges,
    milestones,
    venueName: cityProfile?.localArena ?? arena.name,
    tvDealName: tvDeal.name,
    academyLabel: `Academia Nivel ${academyLvl}/5`,
    productionLabel: `Producción Nivel ${prodLvl}/5`,
    programmingStyle:
      PROGRAMMING_STYLE_MAP[promo.philosophy] ??
      `${promo.styleLabel}. Programación enfocada en el prestigio de sus campeonatos.`,
    financialSituation,
    startDateLabel: 'Enero · Temporada 1 · Semana 1',
  };
}

export function getCustomCompanyBriefing(params: {
  name: string;
  city: string;
  country: CountryCode;
  philosophy: string;
  startingBudget: number;
  difficulty: DifficultyMode;
}): PromotionBriefing {
  const countryInfo = COUNTRIES[params.country];
  const region = getPromotionRegion(params.country);
  const owner = OWNER_BY_COUNTRY[params.country];
  const cityProfile = CITY_PROFILES[params.city];
  const diffLabel =
    params.difficulty === 'accesible'
      ? 'Accesible'
      : params.difficulty === 'dificil'
      ? 'Exigente'
      : 'Equilibrada';
  const diffTone =
    params.difficulty === 'accesible'
      ? 'emerald'
      : params.difficulty === 'dificil'
      ? 'amber'
      : 'sky';

  return {
    region,
    careerDifficultyLabel: diffLabel,
    careerDifficultyTone: diffTone,
    ownerName: owner.name,
    ownerTitle: 'Inversor Principal',
    ownerMessage: `Acabamos de inscribir a ${params.name} en el circuito profesional de ${countryInfo.name}. Tienes libertad total para forjar una cultura propia en ${params.city}, firmar estrellas y dejar huella desde el primer evento.`,
    boardObjective: `Consolidar a ${params.name} dentro de su región, mantener caja positiva y construir los primeros reinados históricos de la promotora.`,
    initialChallenges: [
      'Establecer una base de aficionados leales frente a las 11 promotoras consolidadas.',
      `Administrar con precisión un capital inicial de $${Math.round(params.startingBudget).toLocaleString('es-ES')}.`,
      'Crear rivalidades inaugurales capaces de impulsar los ratings desde la semana 1.',
    ],
    milestones: [
      {
        year: 'Día 1',
        title: `Inauguración en ${params.city}`,
        detail: `${params.name} abre sus puertas como una nueva promotora independiente en ${countryInfo.name}.`,
      },
    ],
    venueName: cityProfile?.localArena ?? ARENA_TIERS[0].name,
    tvDealName: TV_DEALS[0].name,
    academyLabel: 'Academia Inicial Nivel 1/5',
    productionLabel: 'Producción Inicial Nivel 1/5',
    programmingStyle:
      PROGRAMMING_STYLE_MAP[params.philosophy] ??
      'Identidad abierta definida por el General Manager desde la primera cartelera.',
    financialSituation: `Capital de arranque listo: $${Math.round(params.startingBudget).toLocaleString('es-ES')}.`,
    startDateLabel: 'Enero · Temporada 1 · Semana 1',
  };
}

export interface GlobalHistoryStats {
  totalSaves: number;
  totalWeeksPlayed: number;
  highestFans: number;
  highestFansBrand: string;
  highestPrestige: number;
  highestPrestigeBrand: string;
  highestBudget: number;
  highestBudgetBrand: string;
  uniqueCompaniesCount: number;
  completedCareers: number;
  activeTitlesInLastSave: number;
  topSavesByPrestige: SaveSlotMeta[];
}

export function computeGlobalHistoryStats(
  slots: SaveSlotMeta[],
  savedSnapshot?: CareerState | null
): GlobalHistoryStats {
  if (slots.length === 0) {
    return {
      totalSaves: 0,
      totalWeeksPlayed: 0,
      highestFans: 0,
      highestFansBrand: '—',
      highestPrestige: 0,
      highestPrestigeBrand: '—',
      highestBudget: 0,
      highestBudgetBrand: '—',
      uniqueCompaniesCount: 0,
      completedCareers: 0,
      activeTitlesInLastSave: savedSnapshot?.championships.length ?? 0,
      topSavesByPrestige: [],
    };
  }

  let totalWeeksPlayed = 0;
  let completedCareers = 0;
  let bestFans = slots[0];
  let bestPrestige = slots[0];
  let bestBudget = slots[0];
  const companies = new Set<string>();

  for (const s of slots) {
    totalWeeksPlayed += Math.max(0, s.week || 0);
    if (s.gameOverReason === 'completed') completedCareers += 1;
    companies.add(s.managedCompanyId || s.brandName);
    if (s.fans > bestFans.fans) bestFans = s;
    if (s.prestige > bestPrestige.prestige) bestPrestige = s;
    if (s.budget > bestBudget.budget) bestBudget = s;
  }

  const topSavesByPrestige = [...slots]
    .sort((a, b) => b.prestige - a.prestige || b.fans - a.fans)
    .slice(0, 6);

  return {
    totalSaves: slots.length,
    totalWeeksPlayed,
    highestFans: bestFans.fans,
    highestFansBrand: bestFans.brandName,
    highestPrestige: bestPrestige.prestige,
    highestPrestigeBrand: bestPrestige.brandName,
    highestBudget: bestBudget.budget,
    highestBudgetBrand: bestBudget.brandName,
    uniqueCompaniesCount: companies.size,
    completedCareers,
    activeTitlesInLastSave: savedSnapshot?.championships.length ?? 0,
    topSavesByPrestige,
  };
}

export function formatSeasonWeek(week: number, seasonOverride?: number): string {
  const safeWeek = Math.max(1, week || 1);
  const season = seasonOverride && seasonOverride >= 1
    ? seasonOverride
    : Math.floor((safeWeek - 1) / 48) + 1;
  return `Temp. ${season} · Sem. ${safeWeek}`;
}
