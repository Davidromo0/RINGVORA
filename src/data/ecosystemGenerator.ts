import {
  Alignment,
  BrandConfig,
  BrandFocus,
  Championship,
  ChampionshipDivision,
  CountryCode,
  Gender,
  PromotionPhilosophy,
  RivalPromotion,
  RivalStoryline,
  RosterTier,
  TagTeam,
  WorldNewsItem,
  Wrestler,
  WrestlerPersonality,
  WrestlingStyle,
} from '../types/game';
import { enforceUniqueAvatarsAndPhotos, pickCharacterGearColor } from './avatars';
import { OFFICIAL_RIVAL_GMS } from './gms';
import { getPortraitEntry, PORTRAIT_LIBRARY } from './portraits';
import {
  buildUniqueBiography,
  pickUniqueAlias,
  pickUniqueFinisher,
} from './wrestlerIdentities';
import {
  calculateWrestlerOvr,
  calculateWrestlerPotential,
  createChampionshipRecord,
  createCompleteWrestler,
  hashNum,
  syncWrestlerTitles,
} from './wrestlerFactory';

export interface IdentityRegistry {
  names: Set<string>;
  aliases: Set<string>;
  finishers: Set<string>;
  bios: Set<string>;
}

export interface CompanyBlueprint {
  id: string;
  name: string;
  shortCode: string;
  country: CountryCode;
  city: string;
  foundedYear: number;
  personality: string;
  philosophy: PromotionPhilosophy;
  focus: BrandFocus;
  lore: string;
  styleLabel: string;
  accentColor: string;
  budget: number;
  fans: number;
  prestige: number;
  powerRating: number;
  targetRosterSize: number;
  skillRange: [number, number];
  popRange: [number, number];
  salaryScale: number;
  championshipSpecs: {
    suffix: string;
    name: string;
    tier: 'principal' | 'secundario' | 'especial';
    division: ChampionshipDivision;
    prestigeBonus: number;
  }[];
  anchorStars: {
    id: string;
    name: string;
    alias: string;
    bio: string;
    age: number;
    gender: Gender;
    nationality?: CountryCode;
    lineage?: string;
    personality: WrestlerPersonality;
    style: WrestlingStyle;
    alignment: Alignment;
    tier: RosterTier;
    skill: number;
    mic: number;
    charisma: number;
    popularity: number;
    finisher: string;
    portraitIndex?: number;
    maskType?: Wrestler['avatar']['maskType'];
  }[];
}

export const OFFICIAL_COMPANY_BLUEPRINTS: CompanyBlueprint[] = [
  // ==================== ESTADOS UNIDOS (4 EMPRESAS) ====================
  {
    id: 'us_apex',
    name: 'Apex World Wrestling',
    shortCode: 'AWW',
    country: 'US',
    city: 'Nueva York',
    foundedYear: 1984,
    personality: 'El Titán Número 1 del Planeta',
    philosophy: 'Hegemonía Global',
    focus: 'espectaculo',
    lore: 'La megacorporación indiscutida del wrestling mundial. Llena estadios de 60,000 personas, domina los derechos de televisión y posee la chequera más temida del planeta.',
    styleLabel: 'Megaproducción Mundial y Estrellas',
    accentColor: '#E5A93C',
    budget: 2450000,
    fans: 195000,
    prestige: 92,
    powerRating: 95,
    targetRosterSize: 31,
    skillRange: [77, 94],
    popRange: [75, 94],
    salaryScale: 1.38,
    championshipSpecs: [
      { suffix: 'world', name: 'Campeonato Mundial Apex', tier: 'principal', division: 'Masculina', prestigeBonus: 0.65 },
      { suffix: 'ic', name: 'Campeonato Intercontinental AWW', tier: 'secundario', division: 'Masculina', prestigeBonus: 0.45 },
      { suffix: 'women', name: 'Campeonato Mundial Femenil AWW', tier: 'principal', division: 'Femenina', prestigeBonus: 0.55 },
      { suffix: 'tag', name: 'Campeonato Mundial de Parejas AWW', tier: 'secundario', division: 'Parejas', prestigeBonus: 0.45 },
      { suffix: 'cruiser', name: 'Campeonato Peso Crucero AWW', tier: 'especial', division: 'Crucero', prestigeBonus: 0.35 },
    ],
    anchorStars: [
      {
        id: 'aww_1',
        name: 'Marcus Rex',
        alias: 'La Ley del Estadio',
        bio: 'Rostro de la empresa #1 del mundo. Combina físico imponente con dominio absoluto del micrófono en los eventos más vistos del año.',
        age: 35,
        gender: 'M',
        nationality: 'US',
        personality: 'Líder Noble',
        style: 'Powerhouse',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 91,
        mic: 92,
        charisma: 95,
        popularity: 94,
        finisher: 'Impacto Apex',
      },
      {
        id: 'aww_2',
        name: 'Damien Sterling',
        alias: 'El Monarca Dorado',
        bio: 'Calculador multicampeón que lidera la facción corporativa de Nueva York y negocia cláusulas de hierro.',
        age: 33,
        gender: 'M',
        nationality: 'US',
        personality: 'Calculador Frío',
        style: 'Showman',
        alignment: 'Heel',
        tier: 'Estelar',
        skill: 89,
        mic: 91,
        charisma: 90,
        popularity: 89,
        finisher: 'Corona de Oro',
        portraitIndex: 22,
      },
      {
        id: 'aww_3',
        name: 'Victoria Cross',
        alias: 'La Emperatriz de Manhattan',
        bio: 'Pionera de la división femenil principal. Ha encabezado tres eventos estelares en estadios internacionales.',
        age: 30,
        gender: 'F',
        nationality: 'US',
        personality: 'Calculador Frío',
        style: 'Técnico',
        alignment: 'Heel',
        tier: 'Estelar',
        skill: 90,
        mic: 87,
        charisma: 89,
        popularity: 88,
        finisher: 'Sentencia Real',
        portraitIndex: 25,
      },
      {
        id: 'aww_4',
        name: 'Devon Mercer',
        alias: 'El Fenómeno Eléctrico',
        bio: 'Atleta explosivo formado en el circuito independiente que conquistó Nueva York con velocidad y vuelos imposibles.',
        age: 27,
        gender: 'M',
        nationality: 'US',
        personality: 'Temerario Carismático',
        style: 'Aéreo',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 88,
        mic: 81,
        charisma: 87,
        popularity: 84,
        finisher: 'Pulso 630',
        portraitIndex: 30,
      },
    ],
  },
  {
    id: 'us_pacific',
    name: 'Pacific Elite Wrestling',
    shortCode: 'PEW',
    country: 'US',
    city: 'Los Ángeles',
    foundedYear: 2018,
    personality: 'Alternativa Moderna de Alto Presupuesto',
    philosophy: 'Espectáculo y Ratings',
    focus: 'tecnica',
    lore: 'Nacida en California para desafiar al gigante de Nueva York. Reúne a los mejores agentes libres de todo el planeta con libertad creativa y luchas de cinco estrellas.',
    styleLabel: 'Ritmo Veloz y Agentes Libres Top',
    accentColor: '#38BDF8',
    budget: 1450000,
    fans: 145000,
    prestige: 84,
    powerRating: 89,
    targetRosterSize: 27,
    skillRange: [75, 90],
    popRange: [69, 88],
    salaryScale: 1.00,
    championshipSpecs: [
      { suffix: 'world', name: 'Campeonato Mundial PEW', tier: 'principal', division: 'Masculina', prestigeBonus: 0.55 },
      { suffix: 'tv', name: 'Campeonato Televisivo Pacífico', tier: 'secundario', division: 'Abierto', prestigeBonus: 0.4 },
      { suffix: 'women', name: 'Campeonato Femenil PEW', tier: 'principal', division: 'Femenina', prestigeBonus: 0.45 },
      { suffix: 'tag', name: 'Campeonato de Parejas Elite', tier: 'secundario', division: 'Parejas', prestigeBonus: 0.4 },
    ],
    anchorStars: [
      {
        id: 'pew_1',
        name: 'Jax Mercer',
        alias: 'El Estándar de Oro',
        bio: 'Estrella técnica oriunda de California que llevó a PEW al horario estelar nacional con combates inolvidables.',
        age: 31,
        gender: 'M',
        nationality: 'US',
        personality: 'Guerrero Estoico',
        style: 'Técnico',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 89,
        mic: 84,
        charisma: 86,
        popularity: 85,
        finisher: 'Cero Pacífico',
      },
      {
        id: 'pew_2',
        name: 'Madison Blaire',
        alias: 'Vuelo Dorado',
        bio: 'Acróbata californiana con enorme arrastre comercial y rivalidades encendidas por todo el circuito femenino.',
        age: 26,
        gender: 'F',
        nationality: 'US',
        personality: 'Temerario Carismático',
        style: 'Aéreo',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 85,
        mic: 82,
        charisma: 86,
        popularity: 82,
        finisher: 'Estrella del Oeste',
        portraitIndex: 31,
      },
    ],
  },
  {
    id: 'us_ironclad',
    name: 'Ironclad Syndicate',
    shortCode: 'ISW',
    country: 'US',
    city: 'Chicago',
    foundedYear: 2012,
    personality: 'Brawl Callejero y Público Feroz',
    philosophy: 'Caos Hardcore',
    focus: 'caos',
    lore: 'Con sede en Chicago, es la casa del wrestling crudo, mesas rotas y público más exigente de Norteamérica.',
    styleLabel: 'Hardcore, Sangre Fría y Brawlers',
    accentColor: '#DC2626',
    budget: 820000,
    fans: 96000,
    prestige: 72,
    powerRating: 79,
    targetRosterSize: 21,
    skillRange: [72, 86],
    popRange: [63, 83],
    salaryScale: 1.30,
    championshipSpecs: [
      { suffix: 'world', name: 'Campeonato Mundial de Hierro', tier: 'principal', division: 'Masculina', prestigeBonus: 0.5 },
      { suffix: 'hardcore', name: 'Campeonato Hardcore Sin Reglas', tier: 'especial', division: 'Abierto', prestigeBonus: 0.4 },
      { suffix: 'women', name: 'Campeonato Femenil de Hierro', tier: 'principal', division: 'Femenina', prestigeBonus: 0.4 },
      { suffix: 'tag', name: 'Campeonato de Parejas ISW', tier: 'secundario', division: 'Parejas', prestigeBonus: 0.35 },
    ],
    anchorStars: [
      {
        id: 'isw_1',
        name: 'Kade "Mazo" Callahan',
        alias: 'El Carnicero de Chicago',
        bio: 'Veterano sin piedad que convirtió el gimnasio de Chicago en territorio hostil para cualquier invasor.',
        age: 37,
        gender: 'M',
        nationality: 'US',
        personality: 'Bestia Implacable',
        style: 'Brawler',
        alignment: 'Heel',
        tier: 'Estelar',
        skill: 82,
        mic: 80,
        charisma: 83,
        popularity: 79,
        finisher: 'Martillo del Muelle',
      },
      {
        id: 'isw_2',
        name: 'Harper Knox',
        alias: 'Acero Puro',
        bio: 'Luchadora de Chicago especialista en combates sin descalificación y llaves de brazo.',
        age: 28,
        gender: 'F',
        nationality: 'US',
        personality: 'Rebelde Imparable',
        style: 'Brawler',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 81,
        mic: 78,
        charisma: 81,
        popularity: 76,
        finisher: 'Rompe Rejas',
      },
    ],
  },
  {
    id: 'us_lonestar',
    name: 'Lone Star Pro',
    shortCode: 'LSP',
    country: 'US',
    city: 'Dallas',
    foundedYear: 2008,
    personality: 'Tradición Sureña y Cantera Texana',
    philosophy: 'Cantera y Desarrollo',
    focus: 'espectaculo',
    lore: 'Promotora clásica de Texas enfocada en forjar futuros campeones universitarios, rivalidades familiares y luchas de honor sureño.',
    styleLabel: 'Tradición Sureña y Nuevos Talentos',
    accentColor: '#EA580C',
    budget: 460000,
    fans: 55000,
    prestige: 55,
    powerRating: 68,
    targetRosterSize: 12,
    skillRange: [67, 81],
    popRange: [54, 75],
    salaryScale: 1.26,
    championshipSpecs: [
      { suffix: 'world', name: 'Campeonato Mundial Lone Star', tier: 'principal', division: 'Masculina', prestigeBonus: 0.45 },
      { suffix: 'texas', name: 'Campeonato Estatal de Texas', tier: 'secundario', division: 'Masculina', prestigeBonus: 0.3 },
    ],
    anchorStars: [
      {
        id: 'lsp_1',
        name: 'Wyatt Boone',
        alias: 'El Sheriff de Dallas',
        bio: 'Heredero de una familia ganadera texana cuya fuerza bruta y carisma tradicional llenan cada coliseo del sur.',
        age: 32,
        gender: 'M',
        nationality: 'US',
        personality: 'Líder Noble',
        style: 'Powerhouse',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 80,
        mic: 81,
        charisma: 82,
        popularity: 76,
        finisher: 'Lazo de Texas',
      },
    ],
  },

  // ==================== MÉXICO (3 EMPRESAS) ====================
  {
    id: 'mx_consejo',
    name: 'Consejo Azteca de Lucha',
    shortCode: 'CAL',
    country: 'MX',
    city: 'Ciudad de México',
    foundedYear: 1953,
    personality: 'Templo Tradicional y Código de Honor',
    philosophy: 'Tradición y Máscaras',
    focus: 'tecnica',
    lore: 'La catedral histórica de la lucha libre mexicana. Defiende la mística sagrada de las máscaras, las llaves a ras de lona y el respeto de dinastías centenarias.',
    styleLabel: 'Lucha Clásica, Llaveo y Máscaras',
    accentColor: '#10B981',
    budget: 1180000,
    fans: 126000,
    prestige: 81,
    powerRating: 85,
    targetRosterSize: 27,
    skillRange: [75, 89],
    popRange: [69, 87],
    salaryScale: 0.92,
    championshipSpecs: [
      { suffix: 'world', name: 'Campeonato Mundial Pesado Azteca', tier: 'principal', division: 'Masculina', prestigeBonus: 0.55 },
      { suffix: 'semi', name: 'Campeonato Nacional Semicompleto', tier: 'secundario', division: 'Crucero', prestigeBonus: 0.35 },
      { suffix: 'women', name: 'Campeonato Femenil Azteca', tier: 'principal', division: 'Femenina', prestigeBonus: 0.45 },
      { suffix: 'tag', name: 'Campeonato Mundial de Parejas CAL', tier: 'secundario', division: 'Parejas', prestigeBonus: 0.4 },
    ],
    anchorStars: [
      {
        id: 'cal_1',
        name: 'El Jaguar Solís',
        alias: 'Hermano Mayor del Oro',
        bio: 'Capitán del Consejo Azteca y hermano mayor de la Dinastía Solís. Su máscara es símbolo de lealtad absoluta a la tradición capitalina.',
        age: 34,
        gender: 'M',
        nationality: 'MX',
        lineage: 'Hermanos Solís',
        personality: 'Líder Noble',
        style: 'Aéreo',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 88,
        mic: 78,
        charisma: 87,
        popularity: 86,
        finisher: 'Plancha del Sol',
        portraitIndex: 27,
        maskType: 'tigre',
      },
      {
        id: 'cal_2',
        name: 'Relámpago Solís',
        alias: 'El Hermano Impetuoso',
        bio: 'Hermano menor de El Jaguar Solís. Su velocidad en las cuerdas deslumbra bajo su máscara azul y naranja de rayos, aunque su impaciencia por brillar solo genera tensión familiar.',
        age: 26,
        gender: 'M',
        nationality: 'MX',
        lineage: 'Hermanos Solís',
        personality: 'Temerario Carismático',
        style: 'Aéreo',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 84,
        mic: 74,
        charisma: 82,
        popularity: 79,
        finisher: 'Huracarrana Solar',
        maskType: 'relampago',
      },
      {
        id: 'cal_3',
        name: 'Alma Dorada',
        alias: 'Reina del Aire',
        bio: 'Referente indiscutida de la división femenil mexicana con vuelos imposibles desde la tercera cuerda.',
        age: 27,
        gender: 'F',
        nationality: 'MX',
        personality: 'Líder Noble',
        style: 'Aéreo',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 85,
        mic: 76,
        charisma: 84,
        popularity: 81,
        finisher: 'Centella Dorada',
        portraitIndex: 20,
        maskType: 'azteca',
      },
    ],
  },
  {
    id: 'mx_vertigo',
    name: 'Vértigo Internacional',
    shortCode: 'VI',
    country: 'MX',
    city: 'Guadalajara',
    foundedYear: 1998,
    personality: 'Espectáculo Global y Vuelos Extremos',
    philosophy: 'Espectáculo y Ratings',
    focus: 'espectaculo',
    lore: 'Nacida para proyectar la lucha mexicana al mundo televisivo. Mezcla luces de gran estadio, colaboraciones internacionales y talento aéreo explosivo.',
    styleLabel: 'Show Internacional y Alto Riesgo',
    accentColor: '#38BDF8',
    budget: 710000,
    fans: 84000,
    prestige: 68,
    powerRating: 76,
    targetRosterSize: 23,
    skillRange: [70, 85],
    popRange: [61, 82],
    salaryScale: 1.24,
    championshipSpecs: [
      { suffix: 'mega', name: 'Megacampeonato Vértigo', tier: 'principal', division: 'Masculina', prestigeBonus: 0.5 },
      { suffix: 'cruiser', name: 'Campeonato Crucero Internacional', tier: 'secundario', division: 'Crucero', prestigeBonus: 0.35 },
      { suffix: 'women', name: 'Campeonato Reina del Vértigo', tier: 'principal', division: 'Femenina', prestigeBonus: 0.4 },
      { suffix: 'tag', name: 'Campeonato de Parejas Vértigo', tier: 'secundario', division: 'Parejas', prestigeBonus: 0.35 },
    ],
    anchorStars: [
      {
        id: 'vi_1',
        name: 'Ciber-Fénix',
        alias: 'El Futuro Aéreo',
        bio: 'Icono moderno de Guadalajara con máscara neón que atrae contratos internacionales.',
        age: 27,
        gender: 'M',
        nationality: 'MX',
        personality: 'Temerario Carismático',
        style: 'Aéreo',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 86,
        mic: 77,
        charisma: 85,
        popularity: 82,
        finisher: 'Destello 450',
        maskType: 'cibernetica',
      },
      {
        id: 'vi_2',
        name: 'Camila Mendoza',
        alias: 'Heredera del Cometa',
        bio: 'Nieta de El Cometa Mendoza que domina la técnica aérea y las llaves en el circuito nacional.',
        age: 25,
        gender: 'F',
        nationality: 'MX',
        lineage: 'Dinastía Mendoza',
        personality: 'Calculador Frío',
        style: 'Técnico',
        alignment: 'Heel',
        tier: 'Estelar',
        skill: 83,
        mic: 81,
        charisma: 82,
        popularity: 77,
        finisher: 'Llave Cometa',
        portraitIndex: 32,
      },
    ],
  },
  {
    id: 'mx_furia',
    name: 'Furia Fronteriza',
    shortCode: 'FF',
    country: 'MX',
    city: 'Tijuana',
    foundedYear: 2014,
    personality: 'Rebeldía Fronteriza y Lucha Extrema',
    philosophy: 'Caos Hardcore',
    focus: 'caos',
    lore: 'La promotora más feroz del norte de México. Famosa por sus duelos sin descalificación, rivalidades callejeras y el intercambio constante con Estados Unidos.',
    styleLabel: 'Callejera, Extrema y Sin Reglas',
    accentColor: '#F59E0B',
    budget: 400000,
    fans: 48000,
    prestige: 51,
    powerRating: 66,
    targetRosterSize: 12,
    skillRange: [66, 80],
    popRange: [52, 74],
    salaryScale: 1.25,
    championshipSpecs: [
      { suffix: 'world', name: 'Campeonato Mundial Fronterizo', tier: 'principal', division: 'Masculina', prestigeBonus: 0.45 },
      { suffix: 'extremo', name: 'Campeonato Extremo Tijuana', tier: 'especial', division: 'Abierto', prestigeBonus: 0.35 },
    ],
    anchorStars: [
      {
        id: 'ff_1',
        name: 'Toro Salvatierra',
        alias: 'La Bestia del Norte',
        bio: 'Brawler imponente de Tijuana que ha sobrevivido a decenas de jaulas y luchas de apuestas.',
        age: 34,
        gender: 'M',
        nationality: 'MX',
        personality: 'Bestia Implacable',
        style: 'Brawler',
        alignment: 'Heel',
        tier: 'Estelar',
        skill: 80,
        mic: 76,
        charisma: 80,
        popularity: 75,
        finisher: 'Cornada Fronteriza',
      },
    ],
  },

  // ==================== JAPÓN (2 EMPRESAS) ====================
  {
    id: 'jp_nippon',
    name: 'Nippon Pro Spirit',
    shortCode: 'NPS',
    country: 'JP',
    city: 'Tokio',
    foundedYear: 1972,
    personality: 'Honor Marcial, Dojo y Strong Style',
    philosophy: 'Strong Style y Dojo',
    focus: 'tecnica',
    lore: 'Potencia histórica del puroresu japonés. Cada combate se vive como una batalla deportiva de resistencia, respeto y golpes devastadores en el Domo de Tokio.',
    styleLabel: 'Puroresu, Strong Style y Joshi',
    accentColor: '#3B82F6',
    budget: 980000,
    fans: 112000,
    prestige: 76,
    powerRating: 82,
    targetRosterSize: 15,
    skillRange: [74, 90],
    popRange: [65, 86],
    salaryScale: 1.72,
    championshipSpecs: [
      { suffix: 'iwjp', name: 'Campeonato Peso Completo IWJP', tier: 'principal', division: 'Masculina', prestigeBonus: 0.6 },
      { suffix: 'ic', name: 'Campeonato Intercontinental Spirit', tier: 'secundario', division: 'Masculina', prestigeBonus: 0.45 },
      { suffix: 'joshi', name: 'Campeonato Joshi Mundial', tier: 'principal', division: 'Femenina', prestigeBonus: 0.5 },
      { suffix: 'tag', name: 'Campeonato de Parejas Pesadas NPS', tier: 'secundario', division: 'Parejas', prestigeBonus: 0.4 },
      { suffix: 'jr', name: 'Campeonato Junior Heavyweight', tier: 'especial', division: 'Crucero', prestigeBonus: 0.35 },
    ],
    anchorStars: [
      {
        id: 'nps_1',
        name: 'Kenji Sato',
        alias: 'Espíritu del Dojo',
        bio: 'Estandarte del Strong Style en Tokio. Su disciplina legendaria le ha dado combates considerados obras maestras.',
        age: 35,
        gender: 'M',
        nationality: 'JP',
        personality: 'Guerrero Estoico',
        style: 'Técnico',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 91,
        mic: 76,
        charisma: 86,
        popularity: 88,
        finisher: 'Rainmaker Imperial',
      },
      {
        id: 'nps_2',
        name: 'Akira Hoshino',
        alias: 'La Tormenta del Sol Naciente',
        bio: 'Reina del Joshi japonés conocida por sus patadas letales y temple invencible bajo presión.',
        age: 28,
        gender: 'F',
        nationality: 'JP',
        personality: 'Guerrero Estoico',
        style: 'Técnico',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 88,
        mic: 75,
        charisma: 84,
        popularity: 83,
        finisher: 'Destello Sakura',
        portraitIndex: 34,
      },
    ],
  },
  {
    id: 'jp_osaka',
    name: 'Osaka Dragon Gate',
    shortCode: 'ODG',
    country: 'JP',
    city: 'Osaka',
    foundedYear: 2004,
    personality: 'Velocidad Junior, Facciones y Cantera',
    philosophy: 'Cantera y Desarrollo',
    focus: 'tecnica',
    lore: 'Conocida en todo Japón por su ritmo vertiginoso, facciones juveniles y exportación de estrellas aéreas y juniors de élite.',
    styleLabel: 'Junior Heavyweight y Facciones Ágiles',
    accentColor: '#14B8A6',
    budget: 590000,
    fans: 71000,
    prestige: 62,
    powerRating: 72,
    targetRosterSize: 12,
    skillRange: [70, 85],
    popRange: [57, 79],
    salaryScale: 1.38,
    championshipSpecs: [
      { suffix: 'dragon', name: 'Campeonato Rey del Dragón', tier: 'principal', division: 'Masculina', prestigeBonus: 0.5 },
      { suffix: 'jr', name: 'Campeonato Junior Veloz ODG', tier: 'secundario', division: 'Crucero', prestigeBonus: 0.35 },
    ],
    anchorStars: [
      {
        id: 'odg_1',
        name: 'Ryota Hayabusa',
        alias: 'Ala de Osaka',
        bio: 'Junior prodigio que encadena secuencias aéreas imposibles y capitanea la nueva ola japonesa.',
        age: 26,
        gender: 'M',
        nationality: 'JP',
        personality: 'Temerario Carismático',
        style: 'Aéreo',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 86,
        mic: 74,
        charisma: 82,
        popularity: 80,
        finisher: 'Vuelo del Dragón',
        portraitIndex: 28,
      },
    ],
  },

  // ==================== REINO UNIDO (1 EMPRESA) ====================
  {
    id: 'uk_britannia',
    name: 'Britannia Crown Wrestling',
    shortCode: 'BCW',
    country: 'UK',
    city: 'Londres',
    foundedYear: 1966,
    personality: 'Catch Técnico y Drama Aristocrático',
    philosophy: 'Catch Clásico',
    focus: 'tecnica',
    lore: 'La gran institución del wrestling británico. Une llaveo clásico de Londres con rivalidades teatrales de alto calibre.',
    styleLabel: 'Catch Wrestling Británico y Prestigio',
    accentColor: '#B91C1C',
    budget: 650000,
    fans: 78000,
    prestige: 65,
    powerRating: 74,
    targetRosterSize: 21,
    skillRange: [71, 86],
    popRange: [59, 81],
    salaryScale: 1.16,
    championshipSpecs: [
      { suffix: 'world', name: 'Campeonato Británico Indiscutible', tier: 'principal', division: 'Masculina', prestigeBonus: 0.55 },
      { suffix: 'euro', name: 'Campeonato Europeo Catch', tier: 'secundario', division: 'Masculina', prestigeBonus: 0.4 },
      { suffix: 'women', name: 'Campeonato Femenil de la Corona', tier: 'principal', division: 'Femenina', prestigeBonus: 0.45 },
      { suffix: 'tag', name: 'Campeonato de Parejas del Reino', tier: 'secundario', division: 'Parejas', prestigeBonus: 0.35 },
    ],
    anchorStars: [
      {
        id: 'bcw_1',
        name: 'Arthur Pendelton',
        alias: 'El Caballero de Londres',
        bio: 'Veterano técnico con más de 20 años defendiendo el prestigio del catch europeo frente a estrellas de todo el mundo.',
        age: 38,
        gender: 'M',
        nationality: 'UK',
        personality: 'Veterano Estratega',
        style: 'Técnico',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 87,
        mic: 83,
        charisma: 84,
        popularity: 83,
        finisher: 'Candado Real',
        portraitIndex: 29,
      },
      {
        id: 'bcw_2',
        name: 'Evelyn Sterling',
        alias: 'La Dama de Hierro',
        bio: 'Estratega británica implacable capaz de manipular al público londinense con una sola frase al micrófono.',
        age: 29,
        gender: 'F',
        nationality: 'UK',
        personality: 'Calculador Frío',
        style: 'Técnico',
        alignment: 'Heel',
        tier: 'Estelar',
        skill: 84,
        mic: 85,
        charisma: 84,
        popularity: 79,
        finisher: 'Corona Quebrada',
      },
    ],
  },

  // ==================== CANADÁ (1 EMPRESA) ====================
  {
    id: 'ca_maple',
    name: 'Maple Leaf Grappling',
    shortCode: 'MLG',
    country: 'CA',
    city: 'Toronto',
    foundedYear: 1978,
    personality: 'Escuela Técnica Canadiense y Honor Familiar',
    philosophy: 'Catch Clásico',
    focus: 'tecnica',
    lore: 'Orgullo absoluto del norte. Forjada sobre los cimientos de la escuela técnica canadiense, produce llaveadores completos y rivalidades de alto nivel deportivo.',
    styleLabel: 'Técnica Canadiense, Suplex y Fortaleza',
    accentColor: '#EF4444',
    budget: 540000,
    fans: 65000,
    prestige: 59,
    powerRating: 70,
    targetRosterSize: 20,
    skillRange: [69, 84],
    popRange: [56, 78],
    salaryScale: 0.68,
    championshipSpecs: [
      { suffix: 'world', name: 'Campeonato Mundial Canadiense', tier: 'principal', division: 'Masculina', prestigeBonus: 0.5 },
      { suffix: 'na', name: 'Campeonato Norteamericano MLG', tier: 'secundario', division: 'Masculina', prestigeBonus: 0.35 },
      { suffix: 'women', name: 'Campeonato Femenil del Norte', tier: 'principal', division: 'Femenina', prestigeBonus: 0.4 },
      { suffix: 'tag', name: 'Campeonato de Parejas Maple', tier: 'secundario', division: 'Parejas', prestigeBonus: 0.35 },
    ],
    anchorStars: [
      {
        id: 'mlg_1',
        name: 'Liam Hartwell',
        alias: 'El Corazón del Norte',
        bio: 'Heredero de la célebre escuela técnica de Calgary y Toronto. Domina las sumisiones con frialdad quirúrgica.',
        age: 31,
        gender: 'M',
        nationality: 'CA',
        lineage: 'Escuela Hartwell',
        personality: 'Líder Noble',
        style: 'Técnico',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 86,
        mic: 80,
        charisma: 84,
        popularity: 81,
        finisher: 'Francotirador del Norte',
        portraitIndex: 37,
      },
      {
        id: 'mlg_2',
        name: 'Claire Tremblay',
        alias: 'La Tormenta de Montreal',
        bio: 'Estrella bilingüe de Quebec con técnica depurada y gran conexión con las gradas canadienses.',
        age: 27,
        gender: 'F',
        nationality: 'CA',
        personality: 'Guerrero Estoico',
        style: 'Técnico',
        alignment: 'Face',
        tier: 'Estelar',
        skill: 83,
        mic: 79,
        charisma: 82,
        popularity: 77,
        finisher: 'Cruz de Montreal',
      },
    ],
  },
];

// Regional culturally authentic name pools (guarantee zero collisions across 250+ wrestlers)
const REGIONAL_POOLS: Record<
  CountryCode,
  {
    maleFirst: string[];
    femaleFirst: string[];
    lastNames: string[];
    aliases: string[];
    finishers: Record<WrestlingStyle, string[]>;
  }
> = {
  US: {
    maleFirst: [
      'Logan', 'Chase', 'Bryce', 'Caleb', 'Tyson', 'Gideon', 'Brandon', 'Grant',
      'Zane', 'Colton', 'Garrett', 'Trevor', 'Miles', 'Nolan', 'Derrick', 'Hunter',
      'Cody', 'Roman', 'Parker', 'Shane', 'Trent', 'Cole', 'Dillon', 'Dominic',
    ],
    femaleFirst: [
      'Scarlett', 'Brooke', 'Tessa', 'Chloe', 'Jordan', 'Kenzie', 'Dakota', 'Aubrey',
      'Sienna', 'Paige', 'Morgan', 'Kayla', 'Riley', 'Brianna', 'Natalie', 'Hayden',
    ],
    lastNames: [
      'Vance', 'Steele', 'Maddox', 'Keller', 'Rhodes', 'Graves', 'Bennett', 'Holloway',
      'Fletcher', 'Dawson', 'Bryant', 'Strickland', 'Wolfe', 'Hayes', 'Hollis', 'Driscoll',
      'Reyes', 'Calhoun', 'Mercer', 'Prescott', 'Cross', 'Kemp', 'Ransom', 'Garner',
    ],
    aliases: [
      'El Depredador', 'Voltaje Puro', 'Furia Americana', 'El Implacable',
      'Estrella del Prime Time', 'Coloso de Acero', 'Relámpago Urbano', 'El Estratega',
      'Garra de Águila', 'Soberano del Ring',
    ],
    finishers: {
      Powerhouse: ['Bomba Titán', 'Rompe Columnas', 'Impacto Sísmico'],
      Aéreo: ['Estrella Fugaz 450', 'Salto Supersónico', 'Huracán Aéreo'],
      Técnico: ['Candado de Hierro', 'Suplex Alemán Doble', 'Llave Maestra'],
      Brawler: ['Lanza Brutal', 'Codazo Callejero', 'Desnucadora Final'],
      Showman: ['Golpe de Fama', 'Veredicto de Oro', 'Destello Estelar'],
    },
  },
  MX: {
    maleFirst: [
      'Hector', 'Rodrigo', 'Emiliano', 'Saúl', 'Octavio', 'Ángel', 'Raúl', 'Esteban',
      'Ernesto', 'Mauricio', 'Cristian', 'Alonso', 'Braulio', 'Fabián', 'Iván', 'Gael',
      'Arturo', 'César', 'Óscar', 'Patricio',
    ],
    femaleFirst: [
      'Marisol', 'Xóchitl', 'Paloma', 'Lucía', 'Sofía', 'Diana', 'Carmen', 'Jimena',
      'Fabiola', 'Daniela', 'Citlali', 'Regina', 'Andrea', 'Natalia',
    ],
    lastNames: [
      'Montoya', 'Guerrero', 'Cárdenas', 'Velázquez', 'Delgado', 'Salinas', 'Ibarra', 'Pacheco',
      'Núñez', 'Santana', 'Cervantes', 'Villalobos', 'Escobar', 'Fuentes', 'Armenta', 'Zamora',
      'Cortés', 'Espinoza', 'Mejía', 'Ríos',
    ],
    aliases: [
      'Halcón Nocturno', 'Máscara Imperial', 'Sombra de Jade', 'Guerrero Azteca',
      'Fuego del Valle', 'Centella Roja', 'Heredero del Ring', 'Furia de Plata',
      'Espíritu Dorado', 'Tempestad',
    ],
    finishers: {
      Powerhouse: ['Martinete Azteca', 'Desnucadora Real', 'Bomba del Valle'],
      Aéreo: ['Tornillo Celestial', 'Plancha Suicida', 'Mística Voladora'],
      Técnico: ['La Tapatía Suprema', 'Llave del Ángel', 'Nudo Azteca'],
      Brawler: ['Lazo Fronterizo', 'Rodillazo Letal', 'Quiebra Espaldas'],
      Showman: ['Beso del Sol', 'Remate de Gala', 'Destello Capital'],
    },
  },
  JP: {
    maleFirst: [
      'Haruto', 'Ren', 'Daiki', 'Kenta', 'Shingo', 'Tomohiro', 'Kazuki', 'Yuki',
      'Takashi', 'Noboru', 'Riku', 'Masato', 'Tetsuya', 'Sota', 'Kota', 'Minoru',
    ],
    femaleFirst: [
      'Sakura', 'Haruka', 'Kaori', 'Yuna', 'Mei', 'Sora', 'Asuka', 'Ayaka',
      'Miyu', 'Chihiro', 'Natsumi', 'Rina',
    ],
    lastNames: [
      'Tanaka', 'Kobayashi', 'Suzuki', 'Fujimoto', 'Mori', 'Yoshida', 'Matsumoto', 'Yamada',
      'Hashimoto', 'Ito', 'Nakamura', 'Kojima', 'Goto', 'Shibata', 'Okada', 'Naito',
    ],
    aliases: [
      'Filo del Norte', 'Dragón de Acero', 'Samurái Carmesí', 'Puño de Tokio',
      'Lobo de Osaka', 'Relámpago Puro', 'Estrella Joshi', 'Espíritu Inmortal',
    ],
    finishers: {
      Powerhouse: ['Lazo Imperial', 'Bomba Kamikaze', 'Suplex Exploder'],
      Aéreo: ['Fénix Splash', 'Patada Meteoro', 'Estrella del Este'],
      Técnico: ['Palanca Tokio', 'Suplex del Dragón', 'Candado Samurai'],
      Brawler: ['Antebrazo Letal', 'Rodillazo Kamikaze', 'Cabeza de Hierro'],
      Showman: ['Destello Imperial', 'Golpe Dorado', 'Veredicto de Kioto'],
    },
  },
  UK: {
    maleFirst: [
      'Oliver', 'Callum', 'Alistair', 'Harrison', 'Finley', 'Gavin', 'Liam', 'Sebastian',
      'Rhys', 'Tobias', 'Aidan', 'Dominic',
    ],
    femaleFirst: [
      'Charlotte', 'Freya', 'Amelia', 'Imogen', 'Hannah', 'Phoebe', 'Ruby', 'Lucy',
    ],
    lastNames: [
      'Whitaker', 'Gallagher', 'Bennett', 'Fletcher', 'Crawford', 'Vaughn', 'Sinclair', 'Mercer',
      'Kensington', 'Hargreaves', 'Byrne', 'McAllister', 'Blackwood', 'Aldridge',
    ],
    aliases: [
      'Maestro del Támesis', 'Espada de Londres', 'Furia Obrera', 'Orgullo Real',
      'El Relojero', 'Sombra de Glasgow',
    ],
    finishers: {
      Powerhouse: ['Bomba Real', 'Martillo Británico', 'Impacto de Hierro'],
      Aéreo: ['Cometa Celta', 'Salto del Norte', 'Vuelo Real'],
      Técnico: ['Candado del Támesis', 'Palanca Real', 'Puente Europeo'],
      Brawler: ['Codazo de Mánchester', 'Lazo de Acero', 'Golpe Obrero'],
      Showman: ['Cetro Dorado', 'Firma de la Corona', 'Desprecio Real'],
    },
  },
  CA: {
    maleFirst: [
      'Connor', 'Ethan', 'Mathieu', 'Owen', 'Noah', 'Tyler', 'Gabriel', 'Kieran',
      'Landon', 'Tristan', 'Devon', 'Cédric',
    ],
    femaleFirst: [
      'Camille', 'Emma', 'Sophie', 'Lauren', 'Rachel', 'Mélanie', 'Natalie', 'Tessa',
    ],
    lastNames: [
      'Bouchard', 'MacLeod', 'Fraser', 'Leblanc', 'Gagnon', 'Beaulieu', 'Morrison', 'Campbell',
      'Côté', 'Roy', 'Sinclair', 'McIntyre', 'Stewart', 'Poirier',
    ],
    aliases: [
      'Corazón del Norte', 'Acero de Calgary', 'Tormenta de Quebec', 'Furia de Ontario',
      'Espíritu Maple', 'Francotirador',
    ],
    finishers: {
      Powerhouse: ['Avalancha del Norte', 'Bomba Canadiense', 'Golpe Glaciar'],
      Aéreo: ['Vuelo Polar', 'Plancha de Toronto', 'Huracán Ártico'],
      Técnico: ['Francotirador Clásico', 'Candado Maple', 'Suplex de Calgary'],
      Brawler: ['Lazo de Hierro', 'Rompe Hielo', 'Impacto de Ontario'],
      Showman: ['Estrella del Norte', 'Destello Real', 'Veredicto Canadiense'],
    },
  },
};

const PERSONALITIES: WrestlerPersonality[] = [
  'Líder Noble',
  'Calculador Frío',
  'Rebelde Imparable',
  'Showman Narcisista',
  'Guerrero Estoico',
  'Temerario Carismático',
  'Veterano Estratega',
  'Bestia Implacable',
];

const STYLES: WrestlingStyle[] = ['Powerhouse', 'Aéreo', 'Técnico', 'Brawler', 'Showman'];

const MALE_TAG_TEAM_NAMES = [
  'Los Titanes de Hierro',
  'Hermanos de Acero',
  'Dinastía Imperial',
  'Los Reyes del Impacto',
  'Colosos del Ring',
  'Hijos del Trueno',
  'Caballeros de Plata',
  'Escuadrón Implacable',
  'Guerreros de la Lona',
  'Artillería Pesada',
];

const FEMALE_TAG_TEAM_NAMES = [
  'Reinas del Cuadrilátero',
  'Amazonas Doradas',
  'Valquirias del Ring',
  'Diosas de la Lona',
  'Furia Femenil',
  'Guerreras de Jade',
  'Las Soberanas',
  'Estrellas de Plata',
];

const NEUTRAL_TAG_TEAM_NAMES = [
  'Furia Aérea',
  'Dinastía Real',
  'Impacto Supremo',
  'La Guardia Nocturna',
  'Fuego y Acero',
  'Vanguardia Dorada',
  'Tormenta Eléctrica',
  'Hermandad del Ring',
  'Legión Implacable',
  'Cometas de Plata',
  'Alianza Estelar',
  'Trueno y Relámpago',
  'Cazadores de Gloria',
  'Código Letal',
];

export function isGenderMismatchedTeamName(
  teamName: string,
  genderA: Gender,
  genderB: Gender
): boolean {
  const normalized = teamName.trim().toLowerCase();
  const isFemalePool = FEMALE_TAG_TEAM_NAMES.some((n) => n.toLowerCase() === normalized);
  const isMalePool = MALE_TAG_TEAM_NAMES.some((n) => n.toLowerCase() === normalized);
  if (genderA === 'M' && genderB === 'M') {
    return (
      isFemalePool ||
      /\b(reinas|amazonas|valquirias|diosas|soberanas|femenil|chicas|damas)\b/i.test(teamName)
    );
  }
  if (genderA === 'F' && genderB === 'F') {
    return (
      isMalePool ||
      /\b(hermanos|reyes|titanes|caballeros|colosos|guerreros|hijos)\b/i.test(teamName)
    );
  }
  return isFemalePool || isMalePool;
}

export function pickTagTeamName(
  genderA: Gender,
  genderB: Gender,
  seed: string | number,
  existingNames: Set<string> = new Set()
): string {
  const pool =
    genderA === 'M' && genderB === 'M'
      ? [...MALE_TAG_TEAM_NAMES, ...NEUTRAL_TAG_TEAM_NAMES]
      : genderA === 'F' && genderB === 'F'
      ? [...FEMALE_TAG_TEAM_NAMES, ...NEUTRAL_TAG_TEAM_NAMES]
      : NEUTRAL_TAG_TEAM_NAMES;

  const h = hashNum(String(seed));
  for (let i = 0; i < pool.length; i++) {
    const candidate = pool[(h + i) % pool.length];
    if (!existingNames.has(candidate.toLowerCase())) {
      existingNames.add(candidate.toLowerCase());
      return candidate;
    }
  }
  return pool[h % pool.length];
}

export function sanitizeTagTeamName(
  name: string,
  memberA?: Wrestler,
  memberB?: Wrestler,
  seed: string = 'team',
  existingNames?: Set<string>
): string {
  if (!memberA || !memberB) return name;
  if (!name.trim() || isGenderMismatchedTeamName(name, memberA.gender, memberB.gender)) {
    return pickTagTeamName(memberA.gender, memberB.gender, seed, existingNames);
  }
  return name;
}

export function pickUniqueName(
  country: CountryCode,
  gender: Gender,
  seed: string,
  usedNames: Set<string>
): string {
  const pool = REGIONAL_POOLS[country];
  const firstPool = gender === 'F' ? pool.femaleFirst : pool.maleFirst;
  let attempt = 0;

  while (attempt < 200) {
    const h = hashNum(`${seed}_name_${attempt}`);
    const first = firstPool[(h + attempt) % firstPool.length];
    const last = pool.lastNames[(Math.floor(h / 7) + attempt * 3) % pool.lastNames.length];
    const candidate = `${first} ${last}`;
    if (!usedNames.has(candidate.toLowerCase())) {
      usedNames.add(candidate.toLowerCase());
      return candidate;
    }
    attempt++;
  }
  const fallback = `${firstPool[0]} ${pool.lastNames[0]} ${hashNum(seed) % 99}`;
  usedNames.add(fallback.toLowerCase());
  return fallback;
}

const COMPANY_TARGET_WOMEN: Record<string, number> = {
  us_apex: 12,
  us_pacific: 10,
  mx_consejo: 10,
  jp_nippon: 5,
  us_ironclad: 8,
  mx_vertigo: 9,
  uk_britannia: 8,
  jp_osaka: 4,
  ca_maple: 8,
  us_lonestar: 0,
  mx_furia: 0,
};

interface PlannedSlot {
  gender: Gender;
  nationality: CountryCode;
  maskType?: Wrestler['avatar']['maskType'];
}

function buildNationalSlotsForCompany(
  bp: CompanyBlueprint,
  menToGen: number,
  womenToGen: number
): PlannedSlot[] {
  const maskChoices: NonNullable<Wrestler['avatar']['maskType']>[] = [
    'azteca',
    'tigre',
    'relampago',
    'esmeralda',
  ];
  const men: PlannedSlot[] = [];
  const women: PlannedSlot[] = [];

  if (bp.id === 'jp_nippon') {
    for (let m = 0; m < menToGen; m++) {
      if (m < menToGen - 2) {
        men.push({ gender: 'M', nationality: 'JP', maskType: m === 0 ? 'oni' : undefined });
      } else {
        men.push({ gender: 'M', nationality: m % 2 === 0 ? 'US' : 'UK' });
      }
    }
    for (let f = 0; f < womenToGen; f++) {
      if (f < womenToGen - 1) {
        women.push({ gender: 'F', nationality: 'JP', maskType: f === 0 ? 'oni' : undefined });
      } else {
        women.push({ gender: 'F', nationality: 'US' });
      }
    }
  } else if (bp.id === 'jp_osaka') {
    for (let m = 0; m < menToGen; m++) {
      if (m < menToGen - 3) {
        men.push({
          gender: 'M',
          nationality: 'JP',
          maskType: m < 2 ? (m === 0 ? 'oni' : 'tigre') : undefined,
        });
      } else {
        const nat: CountryCode = m === menToGen - 1 ? 'UK' : 'MX';
        men.push({
          gender: 'M',
          nationality: nat,
          maskType: nat === 'MX' ? maskChoices[m % maskChoices.length] : undefined,
        });
      }
    }
    for (let f = 0; f < womenToGen; f++) {
      if (f < womenToGen - 1) {
        women.push({ gender: 'F', nationality: 'JP' });
      } else {
        women.push({ gender: 'F', nationality: 'MX', maskType: 'tigre' });
      }
    }
  } else if (bp.id === 'us_apex' || bp.id === 'us_pacific') {
    // Top US megabrands feature ~55% US core plus international stars (MX, UK, CA)
    const maleForeign: CountryCode[] =
      bp.id === 'us_apex'
        ? ['MX', 'UK', 'CA', 'MX', 'UK', 'CA', 'MX', 'UK']
        : ['MX', 'CA', 'UK', 'MX', 'CA', 'MX', 'UK', 'CA'];
    const femaleForeign: CountryCode[] =
      bp.id === 'us_apex'
        ? ['MX', 'UK', 'CA', 'MX']
        : ['MX', 'CA', 'MX'];

    const usMenCount = menToGen - maleForeign.length;
    for (let m = 0; m < menToGen; m++) {
      const nat = m < usMenCount ? 'US' : maleForeign[m - usMenCount];
      men.push({
        gender: 'M',
        nationality: nat,
        maskType: nat === 'MX' ? maskChoices[m % maskChoices.length] : undefined,
      });
    }
    const usWomenCount = womenToGen - femaleForeign.length;
    for (let f = 0; f < womenToGen; f++) {
      const nat = f < usWomenCount ? 'US' : femaleForeign[f - usWomenCount];
      const wantsMask = nat === 'MX' || (bp.id === 'us_apex' && nat === 'US' && f === 0);
      women.push({
        gender: 'F',
        nationality: nat,
        maskType: wantsMask ? maskChoices[f % maskChoices.length] : undefined,
      });
    }
  } else {
    // All remaining companies have ~83-88% domestic wrestlers + 3 foreign challengers
    const foreignChoices: CountryCode[] = (['US', 'UK', 'CA', 'MX'] as CountryCode[]).filter(
      (c) => c !== bp.country
    );
    const foreignMenCount = 2;
    const foreignWomenCount = womenToGen > 0 ? 1 : 0;
    const domMenCount = Math.max(0, menToGen - foreignMenCount);
    const domWomenCount = Math.max(0, womenToGen - foreignWomenCount);

    for (let m = 0; m < menToGen; m++) {
      const nat = m < domMenCount ? bp.country : foreignChoices[(m - domMenCount) % foreignChoices.length];
      let maskType: Wrestler['avatar']['maskType'] | undefined = undefined;
      if (nat === 'MX' && bp.country === 'MX') {
        const shouldMask =
          bp.id === 'mx_consejo'
            ? m % 6 !== 5
            : bp.id === 'mx_vertigo'
            ? m % 5 !== 4
            : m % 2 === 0;
        if (shouldMask) maskType = maskChoices[m % maskChoices.length];
      }
      men.push({ gender: 'M', nationality: nat, maskType });
    }

    for (let f = 0; f < womenToGen; f++) {
      const nat =
        f < domWomenCount
          ? bp.country
          : foreignChoices[(f - domWomenCount + 1) % foreignChoices.length];
      let maskType: Wrestler['avatar']['maskType'] | undefined = undefined;
      if (nat === 'MX' && bp.country === 'MX') {
        const shouldMask =
          bp.id === 'mx_consejo'
            ? f % 3 !== 2
            : bp.id === 'mx_vertigo'
            ? f % 3 !== 2
            : f % 2 === 0;
        if (shouldMask) maskType = maskChoices[f % maskChoices.length];
      }
      women.push({ gender: 'F', nationality: nat, maskType });
    }
  }

  // Interleave men & women slots evenly so tiers/card positions stay balanced across genders
  const combined: PlannedSlot[] = [];
  let mi = 0;
  let wi = 0;
  let step = 0;
  while (mi < men.length || wi < women.length) {
    if (wi < women.length && (mi >= men.length || step % 3 === 1)) {
      combined.push(women[wi++]);
    } else if (mi < men.length) {
      combined.push(men[mi++]);
    }
    step++;
  }
  return combined;
}

function buildGeneratedRosterForCompany(
  bp: CompanyBlueprint,
  registry: IdentityRegistry,
  currentWeek: number
): Wrestler[] {
  const roster: Wrestler[] = [];

  // 1) Add anchor stars first
  for (const anchor of bp.anchorStars) {
    registry.names.add(anchor.name.toLowerCase());
    registry.aliases.add(anchor.alias.toLowerCase());
    registry.finishers.add(anchor.finisher.toLowerCase());
    registry.bios.add(anchor.bio.toLowerCase());

    const portraitUrl =
      anchor.portraitIndex !== undefined && PORTRAIT_LIBRARY[anchor.portraitIndex]
        ? PORTRAIT_LIBRARY[anchor.portraitIndex].url
        : '';
    const baseSalary = Math.round((anchor.skill * 62 + anchor.popularity * 34) * bp.salaryScale);

    roster.push(
      createCompleteWrestler({
        id: anchor.id,
        name: anchor.name,
        alias: anchor.alias,
        bio: anchor.bio,
        age: anchor.age,
        gender: anchor.gender,
        nationality: anchor.nationality ?? bp.country,
        lineage: anchor.lineage,
        personality: anchor.personality,
        style: anchor.style,
        alignment: anchor.alignment,
        tier: anchor.tier,
        skill: anchor.skill,
        mic: anchor.mic,
        charisma: anchor.charisma,
        popularity: anchor.popularity,
        momentum: 72 + (hashNum(anchor.id) % 18),
        salary: baseSalary,
        finisher: anchor.finisher,
        portraitUrl,
        accentColor: pickCharacterGearColor(anchor.id),
        originLeagueId: bp.id,
        currentPromotionId: bp.id,
        avatarOverrides: { maskType: anchor.maskType ?? 'none' },
        currentWeek,
      })
    );
  }

  // 2) Fill remaining roster slots with balanced Male/Female/Cruiserweight & domestic distribution
  const remaining = Math.max(0, bp.targetRosterSize - roster.length);
  const currentWomen = roster.filter((w) => w.gender === 'F').length;
  const targetWomen = COMPANY_TARGET_WOMEN[bp.id] ?? 6;
  const womenToGen = Math.max(0, Math.min(remaining, targetWomen - currentWomen));
  const menToGen = Math.max(0, remaining - womenToGen);
  const plannedSlots = buildNationalSlotsForCompany(bp, menToGen, womenToGen);

  for (let i = 0; i < plannedSlots.length; i++) {
    const slot = plannedSlots[i];
    const id = `${bp.id}_r_${i + 1}`;
    const h = hashNum(id);
    const gender = slot.gender;
    const nationality = slot.nationality;
    const name = pickUniqueName(nationality, gender, id, registry.names);

    const tier: RosterTier =
      i < 2 && roster.filter((w) => w.tier === 'Estelar').length < 5
        ? 'Estelar'
        : i < Math.floor(remaining * 0.6)
        ? 'Media Cartelera'
        : 'Promesa';

    const [minSkill, maxSkill] = bp.skillRange;
    const [minPop, maxPop] = bp.popRange;
    const tierBoost = tier === 'Estelar' ? 5 : tier === 'Media Cartelera' ? 0 : -6;
    const skill = Math.max(64, Math.min(93, minSkill + (h % (maxSkill - minSkill + 1)) + tierBoost));
    const popularity = Math.max(
      48,
      Math.min(91, minPop + ((h >>> 3) % (maxPop - minPop + 1)) + tierBoost)
    );
    const mic = Math.max(60, Math.min(91, skill - 5 + ((h >>> 5) % 14)));
    const charisma = Math.max(62, Math.min(92, popularity - 2 + ((h >>> 7) % 10)));
    const age =
      tier === 'Promesa'
        ? 21 + (h % 6)
        : tier === 'Media Cartelera'
        ? 25 + (h % 11)
        : 28 + (h % 13);

    const currentCrucero = roster.filter((w) => w.division === 'Crucero').length;
    const forceCrucero = gender === 'M' && currentCrucero < 3 && i >= 2;
    const style: WrestlingStyle =
      forceCrucero || Boolean(slot.maskType && nationality === 'MX')
        ? 'Aéreo'
        : bp.focus === 'caos' && h % 2 === 0
        ? h % 4 === 0
          ? 'Powerhouse'
          : 'Brawler'
        : bp.country === 'MX' && h % 2 === 0
        ? 'Aéreo'
        : STYLES[(h >>> 4) % STYLES.length];

    const personality = PERSONALITIES[(h >>> 6) % PERSONALITIES.length];
    const alignment: Alignment = h % 2 === 0 ? 'Face' : 'Heel';
    const alias = pickUniqueAlias({
      country: nationality,
      gender,
      style,
      seed: id,
      usedAliases: registry.aliases,
    });
    const finisher = pickUniqueFinisher({
      country: nationality,
      style,
      seed: id,
      usedFinishers: registry.finishers,
    });
    const salary = Math.round((skill * 48 + popularity * 28) * bp.salaryScale);
    const maskType = slot.maskType;

    const bio = buildUniqueBiography({
      id,
      name,
      alias,
      gender,
      age,
      nationality,
      style,
      alignment,
      personality,
      finisher,
      promotionName: bp.name,
      tier,
      masked: Boolean(maskType),
      usedBios: registry.bios,
    });

    roster.push(
      createCompleteWrestler({
        id,
        name,
        alias,
        bio,
        age,
        gender,
        division: forceCrucero ? 'Crucero' : undefined,
        nationality,
        personality,
        style,
        alignment,
        tier,
        skill,
        mic,
        charisma,
        popularity,
        momentum: 58 + (h % 26),
        salary,
        wins: 4 + (h % 12),
        losses: 2 + ((h >>> 2) % 7),
        finisher,
        accentColor: pickCharacterGearColor(id),
        originLeagueId: bp.id,
        currentPromotionId: bp.id,
        avatarOverrides: { maskType: maskType ?? 'none' },
        currentWeek,
      })
    );
  }

  return roster;
}

export function buildTagTeamsForRoster(
  promotionId: string,
  roster: Wrestler[],
  maxTeams = 4
): TagTeam[] {
  const teams: TagTeam[] = [];
  const usedIds = new Set<string>();
  const usedTeamNames = new Set<string>();

  // Build men's tag pairs + at least 1 women's tag pair using real roster members
  const men = roster.filter((w) => w.gender === 'M' && !w.retired && !w.tagTeamId);
  const women = roster.filter((w) => w.gender === 'F' && !w.retired && !w.tagTeamId);

  const tryFormTeam = (pool: Wrestler[], idxLabel: number, teamPrefix: string) => {
    const avail = pool.filter((w) => !usedIds.has(w.id));
    if (avail.length < 2 || teams.length >= maxTeams) return;
    // Prefer same alignment, fallback to first two
    let a = avail[0];
    let b = avail.find((cand) => cand.id !== a.id && cand.alignment === a.alignment) ?? avail[1];
    usedIds.add(a.id);
    usedIds.add(b.id);

    const h = hashNum(`${promotionId}_team_${idxLabel}`);
    const teamId = `${promotionId}_tt_${teams.length + 1}`;
    const baseName = pickTagTeamName(a.gender, b.gender, `${promotionId}_team_${idxLabel}`, usedTeamNames);
    const name = `${baseName}${teamPrefix}`;
    const team: TagTeam = {
      id: teamId,
      name,
      promotionId,
      memberIds: [a.id, b.id],
      chemistry: 72 + (h % 22),
      wins: 4 + (h % 8),
      losses: 1 + (h % 4),
      finisher: 'Doble Impacto Combinado',
      active: true,
    };
    a.tagTeamId = teamId;
    b.tagTeamId = teamId;
    teams.push(team);
  };

  tryFormTeam(men, 0, '');
  tryFormTeam(men, 1, '');
  tryFormTeam(women, 2, '');
  if (roster.length >= 16) {
    tryFormTeam(men, 3, '');
  }
  if (women.length >= 4) {
    tryFormTeam(women, 4, '');
  }
  if (roster.length >= 22) {
    tryFormTeam(men, 5, '');
  }
  if (roster.length >= 28) {
    tryFormTeam(men, 6, '');
  }

  return teams;
}

export function buildChampionshipsForCompany(
  bp: CompanyBlueprint,
  roster: Wrestler[],
  tagTeams: TagTeam[],
  vacantStart = false,
  currentWeek = 1
): Championship[] {
  const assignedHolders = new Set<string>();

  return bp.championshipSpecs.map((spec) => {
    const champId = `${bp.id}_champ_${spec.suffix}`;
    const baseBeltPrestige =
      spec.tier === 'principal'
        ? Math.min(94, Math.max(54, Math.round(bp.prestige * 0.96)))
        : spec.tier === 'secundario'
        ? Math.min(82, Math.max(46, Math.round(bp.prestige * 0.78)))
        : Math.min(78, Math.max(44, Math.round(bp.prestige * 0.72)));

    if (vacantStart) {
      return createChampionshipRecord({
        id: champId,
        leagueId: bp.id,
        name: spec.name,
        tier: spec.tier,
        division: spec.division,
        prestige: baseBeltPrestige,
        prestigeBonus: spec.prestigeBonus,
        holderId: null,
        wonWeek: currentWeek,
        defenses: 0,
        contenderIds: rankContendersForDivision(roster, spec.division, null),
      });
    }

    let holder: Wrestler | undefined;
    let partner: Wrestler | undefined;

    if (spec.division === 'Parejas' && tagTeams.length > 0) {
      const team = tagTeams[0];
      holder = roster.find((w) => w.id === team.memberIds[0]);
      partner = roster.find((w) => w.id === team.memberIds[1]);
    } else if (spec.division === 'Femenina') {
      holder = roster
        .filter((w) => w.gender === 'F' && !assignedHolders.has(w.id))
        .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))[0];
    } else if (spec.division === 'Crucero') {
      holder =
        roster
          .filter((w) => w.gender === 'M' && w.style === 'Aéreo' && !assignedHolders.has(w.id))
          .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))[0] ??
        roster.find((w) => w.gender === 'M' && !assignedHolders.has(w.id));
    } else {
      holder = roster
        .filter((w) => w.gender === 'M' && !assignedHolders.has(w.id))
        .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))[0];
    }

    if (holder) {
      assignedHolders.add(holder.id);
      holder.titlesHeld = Array.from(new Set([...(holder.titlesHeld ?? []), champId]));
      holder.titleHeld = holder.titlesHeld[0] ?? champId;
    }
    if (partner) {
      assignedHolders.add(partner.id);
      partner.titlesHeld = Array.from(new Set([...(partner.titlesHeld ?? []), champId]));
      partner.titleHeld = partner.titlesHeld[0] ?? champId;
    }

    const contenders = rankContendersForDivision(roster, spec.division, holder?.id ?? null);

    return createChampionshipRecord({
      id: champId,
      leagueId: bp.id,
      name: spec.name,
      tier: spec.tier,
      division: spec.division,
      prestige: baseBeltPrestige,
      prestigeBonus: spec.prestigeBonus,
      holderId: holder?.id ?? null,
      holderName: holder?.name ?? null,
      holderPartnerId: partner?.id ?? null,
      holderPartnerName: partner?.name ?? null,
      wonWeek: Math.max(1, currentWeek - (hashNum(champId) % 5)),
      defenses: 1 + (hashNum(champId) % 3),
      contenderIds: contenders,
    });
  });
}

export function rankContendersForDivision(
  roster: Wrestler[],
  division: Championship['division'],
  excludeId: string | null
): string[] {
  return roster
    .filter((w) => {
      if (w.id === excludeId || w.retired) return false;
      if (division === 'Femenina') return w.gender === 'F';
      if (division === 'Masculina' || division === 'Crucero') return w.gender === 'M';
      return true;
    })
    .sort((a, b) => b.momentum * 0.4 + b.popularity * 0.35 + b.skill * 0.25 - (a.momentum * 0.4 + a.popularity * 0.35 + a.skill * 0.25))
    .slice(0, 5)
    .map((w) => w.id);
}

export function buildOfficialCompaniesEcosystem(
  currentWeek = 1,
  reserved?:
    | Iterable<string>
    | {
        names?: Iterable<string>;
        aliases?: Iterable<string>;
        finishers?: Iterable<string>;
        bios?: Iterable<string>;
        portraits?: Iterable<string>;
      }
): RivalPromotion[] {
  const isIterable =
    reserved != null &&
    typeof (reserved as Iterable<string>)[Symbol.iterator] === 'function';
  const resObj = isIterable ? undefined : (reserved as Exclude<typeof reserved, Iterable<string>>);

  const registry: IdentityRegistry = {
    names: new Set<string>(
      isIterable ? (reserved as Iterable<string>) : resObj?.names ?? []
    ),
    aliases: new Set<string>(resObj?.aliases ?? []),
    finishers: new Set<string>(resObj?.finishers ?? []),
    bios: new Set<string>(resObj?.bios ?? []),
  };

  // Pre-seed anchor stars so dynamically generated wrestlers in earlier companies never steal their names/aliases/finishers
  for (const bp of OFFICIAL_COMPANY_BLUEPRINTS) {
    for (const a of bp.anchorStars) {
      registry.names.add(a.name.toLowerCase());
      registry.aliases.add(a.alias.toLowerCase());
      registry.finishers.add(a.finisher.toLowerCase());
      registry.bios.add(a.bio.toLowerCase());
    }
  }

  const companies: RivalPromotion[] = OFFICIAL_COMPANY_BLUEPRINTS.map((bp) => {
    const roster = buildGeneratedRosterForCompany(bp, registry, currentWeek);
    const tagTeams = buildTagTeamsForRoster(
      bp.id,
      roster,
      bp.targetRosterSize >= 24 ? 6 : bp.targetRosterSize >= 18 ? 5 : 4
    );
    const championships = buildChampionshipsForCompany(bp, roster, tagTeams, false, currentWeek);
    const weeklyPayroll = roster.reduce((sum, w) => sum + w.salary, 0);
    const weeklyRevenue = Math.round(bp.fans * 1.15 + bp.prestige * 1650);
    const mainChampId = championships[0]?.holderId;
    const mainChamp = roster.find((w) => w.id === mainChampId) ?? roster[0];

    return {
      id: bp.id,
      name: bp.name,
      shortCode: bp.shortCode,
      country: bp.country,
      city: bp.city,
      foundedYear: bp.foundedYear,
      personality: bp.personality,
      philosophy: bp.philosophy,
      lore: bp.lore,
      styleLabel: bp.styleLabel,
      accentColor: bp.accentColor,
      budget: bp.budget,
      weeklyRevenue,
      weeklyPayroll,
      fans: bp.fans,
      prestige: bp.prestige,
      weeklyRating: Number((2.65 + (bp.prestige - 45) * 0.025).toFixed(2)),
      championName: mainChamp?.name ?? 'Vacante',
      lastHeadline: `${mainChamp?.name ?? bp.name} lidera la nueva temporada en ${bp.city}.`,
      powerRating: bp.powerRating,
      globalRank: 1,
      roster,
      topStars: [],
      championships,
      tagTeams,
      collabCooldown: 0,
      gm: OFFICIAL_RIVAL_GMS[bp.id],
    };
  });

  // Sort global rankings descending by powerRating & prestige
  const ranked = [...companies].sort(
    (a, b) => b.powerRating * 0.6 + b.prestige * 0.4 - (a.powerRating * 0.6 + a.prestige * 0.4)
  );
  ranked.forEach((c, idx) => {
    c.globalRank = idx + 1;
  });

  enforceUniqueAvatarsAndPhotos(
    companies.map((c) => c.roster),
    resObj?.portraits
  );

  const anchorProtectedIds = new Set<string>(
    OFFICIAL_COMPANY_BLUEPRINTS.flatMap((bp) => bp.anchorStars.map((a) => a.id))
  );
  const companyById = new Map(companies.map((c) => [c.id, c.name]));

  reconcileIdentitiesWithPortraits(
    companies.map((c) => c.roster),
    anchorProtectedIds,
    (w) => companyById.get(w.currentPromotionId ?? w.originLeagueId ?? '') ?? 'el circuito profesional',
    {
      names: resObj?.names ?? (isIterable ? (reserved as Iterable<string>) : undefined),
      aliases: resObj?.aliases,
      finishers: resObj?.finishers,
      bios: resObj?.bios,
    }
  );

  for (const c of companies) {
    c.roster = syncWrestlerTitles(c.roster, c.championships);
    const byId = new Map(c.roster.map((w) => [w.id, w]));
    c.championships = refreshChampionshipNames(c.championships, byId);
    const mainHolder = c.championships[0]?.holderId ? byId.get(c.championships[0].holderId!) : undefined;
    c.championName = mainHolder?.name ?? c.championName;
    c.lastHeadline = `${c.championName} lidera la nueva temporada en ${c.city}.`;
    c.topStars = [...c.roster]
      .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))
      .slice(0, 5);
  }

  return seedInitialRivalStories(companies, currentWeek);
}

function refreshChampionshipNames(
  championships: Championship[],
  byId: Map<string, Wrestler>
): Championship[] {
  return championships.map((ch) => {
    if (!ch.holderId) return ch;
    const holder = byId.get(ch.holderId);
    if (!holder) return ch;
    const partner = ch.holderPartnerId ? byId.get(ch.holderPartnerId) : undefined;
    const holderLabel = partner
      ? `${holder.name} & ${partner.name} (Campeones Inaugurales)`
      : `${holder.name} (Campeón Inaugural)`;
    return {
      ...ch,
      history: ch.history.length > 0 ? [holderLabel, ...ch.history.slice(1)] : [holderLabel],
      reignHistory:
        ch.reignHistory.length > 0
          ? [
              {
                ...ch.reignHistory[0],
                championName: holder.name,
                partnerName: partner?.name,
              },
              ...ch.reignHistory.slice(1),
            ]
          : ch.reignHistory,
    };
  });
}

/**
 * Reconciles generated wrestlers' names, aliases, finishers, nationalities, and biographies
 * AFTER portraits are assigned so masked wrestlers adopt authentic mask personas,
 * single-region portraits match origin, and visual portrait traits enrich every bio.
 */
export function reconcileIdentitiesWithPortraits(
  groups: Wrestler[][],
  protectedIds: Set<string>,
  resolvePromotionName: (w: Wrestler) => string,
  extraReserved?: {
    names?: Iterable<string>;
    aliases?: Iterable<string>;
    finishers?: Iterable<string>;
    bios?: Iterable<string>;
  }
): void {
  const usedNames = new Set<string>(extraReserved?.names ?? []);
  const usedAliases = new Set<string>(extraReserved?.aliases ?? []);
  const usedFinishers = new Set<string>(extraReserved?.finishers ?? []);
  const usedBios = new Set<string>(extraReserved?.bios ?? []);

  const keepsNameAliasFinisher = (w: Wrestler): boolean => {
    if (protectedIds.has(w.id)) return true;
    const meta = getPortraitEntry(w.portraitUrl);
    if (!meta) return true;
    if (meta.persona) return false;
    if (meta.regions.length === 1 && w.nationality !== meta.regions[0]) return false;
    return true;
  };

  for (const group of groups) {
    for (const w of group) {
      const meta = getPortraitEntry(w.portraitUrl);
      if (keepsNameAliasFinisher(w)) {
        usedNames.add(w.name.toLowerCase());
        usedAliases.add(w.alias.toLowerCase());
        usedFinishers.add(w.finisher.toLowerCase());
        if (protectedIds.has(w.id) || !meta?.bioTrait) {
          usedBios.add(w.bio.toLowerCase());
        }
      }
    }
  }

  for (const group of groups) {
    for (const w of group) {
      if (protectedIds.has(w.id)) continue;
      const meta = getPortraitEntry(w.portraitUrl);
      if (!meta) continue;

      const promotionName = resolvePromotionName(w);

      if (meta.persona) {
        if (meta.id === 'wl_15') {
          w.nationality = 'US';
        } else if (meta.id === 'wl_27') {
          if (w.nationality !== 'MX' && w.nationality !== 'JP') {
            w.nationality = 'MX';
          }
        } else if (!meta.regions.includes(w.nationality)) {
          w.nationality = meta.regions[0];
        }

        const pickedName =
          meta.persona.names.find((cand) => !usedNames.has(cand.toLowerCase())) ??
          pickUniqueName(w.nationality, w.gender, `${w.id}_p`, usedNames);
        usedNames.add(pickedName.toLowerCase());
        w.name = pickedName;

        const pickedAlias =
          meta.persona.aliases.find((cand) => !usedAliases.has(cand.toLowerCase())) ??
          pickUniqueAlias({
            country: w.nationality,
            gender: w.gender,
            style: w.style,
            seed: `${w.id}_p`,
            usedAliases,
          });
        usedAliases.add(pickedAlias.toLowerCase());
        w.alias = pickedAlias;

        const pickedFinisher =
          meta.persona.finishers.find((cand) => !usedFinishers.has(cand.toLowerCase())) ??
          pickUniqueFinisher({
            country: w.nationality,
            style: w.style,
            seed: `${w.id}_p`,
            usedFinishers,
          });
        usedFinishers.add(pickedFinisher.toLowerCase());
        w.finisher = pickedFinisher;

        w.bio = buildUniqueBiography({
          id: w.id,
          name: w.name,
          alias: w.alias,
          gender: w.gender,
          age: w.age,
          nationality: w.nationality,
          style: w.style,
          alignment: w.alignment,
          personality: w.personality,
          finisher: w.finisher,
          promotionName,
          tier: w.tier,
          masked: Boolean(meta.masked),
          visualTrait: meta.bioTrait,
          usedBios,
        });
      } else if (meta.regions.length === 1 && w.nationality !== meta.regions[0]) {
        w.nationality = meta.regions[0];
        w.name = pickUniqueName(w.nationality, w.gender, `${w.id}_reg`, usedNames);
        w.alias = pickUniqueAlias({
          country: w.nationality,
          gender: w.gender,
          style: w.style,
          seed: `${w.id}_reg`,
          usedAliases,
        });
        w.finisher = pickUniqueFinisher({
          country: w.nationality,
          style: w.style,
          seed: `${w.id}_reg`,
          usedFinishers,
        });
        w.bio = buildUniqueBiography({
          id: w.id,
          name: w.name,
          alias: w.alias,
          gender: w.gender,
          age: w.age,
          nationality: w.nationality,
          style: w.style,
          alignment: w.alignment,
          personality: w.personality,
          finisher: w.finisher,
          promotionName,
          tier: w.tier,
          masked: Boolean(meta.masked),
          visualTrait: meta.bioTrait,
          usedBios,
        });
      } else if (meta.bioTrait) {
        w.bio = buildUniqueBiography({
          id: w.id,
          name: w.name,
          alias: w.alias,
          gender: w.gender,
          age: w.age,
          nationality: w.nationality,
          style: w.style,
          alignment: w.alignment,
          personality: w.personality,
          finisher: w.finisher,
          promotionName,
          tier: w.tier,
          masked: Boolean(meta.masked),
          visualTrait: meta.bioTrait,
          usedBios,
        });
      }
    }
  }
}

export function buildExtendedFreeAgentPool(
  existingNames: Set<string>,
  currentWeek = 1,
  reserved?: {
    aliases?: Iterable<string>;
    finishers?: Iterable<string>;
    bios?: Iterable<string>;
  }
): Wrestler[] {
  const usedAliases = new Set<string>(reserved?.aliases ?? []);
  const usedFinishers = new Set<string>(reserved?.finishers ?? []);
  const usedBios = new Set<string>(reserved?.bios ?? []);

  // Handpicked + generated free agents across all 5 countries including women, cruisers, and veterans
  const extraSpecs: {
    id: string;
    country: CountryCode;
    gender: Gender;
    tier: RosterTier;
    age: number;
    style: WrestlingStyle;
    skill: number;
    pop: number;
    monthsLeft?: number;
  }[] = [
    { id: 'fa_x1', country: 'CA', gender: 'M', tier: 'Media Cartelera', age: 30, style: 'Técnico', skill: 78, pop: 71 },
    { id: 'fa_x2', country: 'CA', gender: 'F', tier: 'Media Cartelera', age: 25, style: 'Aéreo', skill: 76, pop: 67 },
    { id: 'fa_x3', country: 'JP', gender: 'F', tier: 'Media Cartelera', age: 27, style: 'Técnico', skill: 79, pop: 70 },
    { id: 'fa_x4', country: 'MX', gender: 'F', tier: 'Media Cartelera', age: 24, style: 'Aéreo', skill: 76, pop: 66 },
    { id: 'fa_x5', country: 'US', gender: 'F', tier: 'Media Cartelera', age: 29, style: 'Powerhouse', skill: 78, pop: 72 },
    { id: 'fa_x6', country: 'UK', gender: 'M', tier: 'Media Cartelera', age: 26, style: 'Técnico', skill: 77, pop: 66 },
    { id: 'fa_x7', country: 'MX', gender: 'M', tier: 'Promesa', age: 21, style: 'Aéreo', skill: 73, pop: 58 },
    { id: 'fa_x8', country: 'US', gender: 'M', tier: 'Promesa', age: 22, style: 'Showman', skill: 72, pop: 60 },
  ];

  return extraSpecs.map((sp) => {
    const h = hashNum(sp.id + '_fa');
    const name = pickUniqueName(sp.country, sp.gender, 'fa_pool_' + sp.id, existingNames);
    const personality = PERSONALITIES[h % PERSONALITIES.length];
    const alignment: Alignment = h % 2 === 0 ? 'Face' : 'Heel';
    const alias = pickUniqueAlias({
      country: sp.country,
      gender: sp.gender,
      style: sp.style,
      seed: sp.id,
      usedAliases,
    });
    const finisher = pickUniqueFinisher({
      country: sp.country,
      style: sp.style,
      seed: sp.id,
      usedFinishers,
    });
    const maskType =
      sp.country === 'MX' && (sp.gender === 'F' || sp.style === 'Aéreo')
        ? (['azteca', 'tigre', 'relampago', 'esmeralda'] as const)[h % 4]
        : undefined;
    const bio = buildUniqueBiography({
      id: sp.id,
      name,
      alias,
      gender: sp.gender,
      age: sp.age,
      nationality: sp.country,
      style: sp.style,
      alignment,
      personality,
      finisher,
      promotionName: 'el circuito internacional de agentes libres',
      tier: sp.tier,
      masked: Boolean(maskType),
      usedBios,
    });
    const salary = Math.round(sp.skill * 68 + sp.pop * 40);
    return createCompleteWrestler({
      id: sp.id,
      name,
      alias,
      bio,
      age: sp.age,
      gender: sp.gender,
      nationality: sp.country,
      personality,
      style: sp.style,
      alignment,
      tier: sp.tier,
      skill: sp.skill,
      mic: sp.skill - 4 + (h % 10),
      charisma: sp.pop + 2,
      popularity: sp.pop,
      salary,
      durationMonths: sp.monthsLeft ?? 12,
      finisher,
      accentColor: pickCharacterGearColor(sp.id),
      portraitUrl: `/src/assets/images/roster_portraits/${sp.id}.webp`,
      avatarOverrides: { maskType: maskType ?? 'none' },
      currentWeek,
    });
  });
}

export function extractPlayerCompanyAndRivals(
  brand: BrandConfig,
  customStarterPool: Wrestler[],
  freeAgents: Wrestler[],
  legends: Wrestler[]
): {
  playerRoster: Wrestler[];
  playerTagTeams: TagTeam[];
  playerChampionships: Championship[];
  playerBudget: number;
  playerFans: number;
  playerPrestige: number;
  womensDivisionUnlocked: boolean;
  leagues: RivalPromotion[];
} {
  const isOfficialTakeover = Boolean(brand.managedCompanyId);
  // Build the 11 official companies strictly canonically (no external reserved pool)
  // so every official wrestler keeps their exact ID, name, portrait, and approved render.
  const allCompanies = buildOfficialCompaniesEcosystem(1);

  // Determine which of the 11 companies the player controls / replaces
  const targetCompanyIdx =
    brand.managedCompanyId
      ? allCompanies.findIndex((c) => c.id === brand.managedCompanyId)
      : allCompanies.findIndex((c) => c.country === brand.country);
  const chosenIdx = targetCompanyIdx >= 0 ? targetCompanyIdx : 0;
  const chosen = allCompanies[chosenIdx];
  const rivalLeagues = allCompanies.filter((_, i) => i !== chosenIdx);

  let playerRoster: Wrestler[];
  let playerTagTeams: TagTeam[];
  let playerChampionships: Championship[];
  let playerBudget = chosen.budget;
  let playerFans = chosen.fans;
  let playerPrestige = chosen.prestige;
  let womensDivisionUnlocked = true;

  if (isOfficialTakeover) {
    womensDivisionUnlocked =
      brand.womensDivisionStart === 'abierta'
        ? true
        : brand.womensDivisionStart === 'cerrada'
        ? false
        : chosen.id !== 'us_lonestar' && chosen.id !== 'mx_furia';
    playerRoster = chosen.roster.map((w) => ({
      ...w,
      currentPromotionId: 'player',
      originLeagueId: undefined,
      originLeagueName: undefined,
    }));
    playerTagTeams = chosen.tagTeams.map((t) => ({ ...t, promotionId: 'player' }));
    if (brand.vacantTitlesStart) {
      playerRoster.forEach((w) => {
        w.titleHeld = null;
        w.titlesHeld = [];
      });
      playerChampionships = chosen.championships.map((c) => ({
        ...c,
        leagueId: 'player',
        holderId: null,
        holderPartnerId: null,
        defenses: 0,
        history: [],
        reignHistory: [],
        stats: { totalReigns: 0, longestReignWeeks: 0, bestDefenseRating: 0 },
      }));
    } else {
      playerChampionships = chosen.championships.map((c) => ({ ...c, leagueId: 'player' }));
    }

    if (womensDivisionUnlocked && !playerRoster.some((w) => w.gender === 'F')) {
      const takenNames = new Set(
        [
          ...playerRoster,
          ...freeAgents,
          ...legends,
          ...rivalLeagues.flatMap((l) => l.roster),
        ].map((w) => w.name.toLowerCase())
      );
      const takenAliases = new Set(
        [
          ...playerRoster,
          ...freeAgents,
          ...legends,
          ...rivalLeagues.flatMap((l) => l.roster),
        ].map((w) => w.alias.toLowerCase())
      );
      const takenFinishers = new Set(
        [
          ...playerRoster,
          ...freeAgents,
          ...legends,
          ...rivalLeagues.flatMap((l) => l.roster),
        ].map((w) => w.finisher.toLowerCase())
      );
      const takenBios = new Set(
        [
          ...playerRoster,
          ...freeAgents,
          ...legends,
          ...rivalLeagues.flatMap((l) => l.roster),
        ].map((w) => w.bio.toLowerCase())
      );
      const extraFemaleTemplates = [
        { style: 'Técnico' as const, tier: 'Estelar' as const, skill: 78, pop: 72 },
        { style: 'Aéreo' as const, tier: 'Media Cartelera' as const, skill: 75, pop: 66 },
        { style: 'Brawler' as const, tier: 'Promesa' as const, skill: 71, pop: 58 },
      ];
      const seedFemales: Wrestler[] = extraFemaleTemplates.map((tpl, idx) => {
        const wId = `w_extra_f_${chosen.id}_${idx + 1}`;
        const h = hashNum(wId);
        const name = pickUniqueName(chosen.country, 'F', wId, takenNames);
        const personality = PERSONALITIES[h % PERSONALITIES.length];
        const alignment: Alignment = idx % 2 === 0 ? 'Face' : 'Heel';
        const alias = pickUniqueAlias({
          country: chosen.country,
          gender: 'F',
          style: tpl.style,
          seed: wId,
          usedAliases: takenAliases,
        });
        const finisher = pickUniqueFinisher({
          country: chosen.country,
          style: tpl.style,
          seed: wId,
          usedFinishers: takenFinishers,
        });
        const age = 22 + (h % 6);
        const bio = buildUniqueBiography({
          id: wId,
          name,
          alias,
          gender: 'F',
          age,
          nationality: chosen.country,
          style: tpl.style,
          alignment,
          personality,
          finisher,
          promotionName: chosen.name,
          tier: tpl.tier,
          masked: false,
          usedBios: takenBios,
        });
        return createCompleteWrestler({
          id: wId,
          name,
          alias,
          bio,
          age,
          gender: 'F',
          nationality: chosen.country,
          personality,
          style: tpl.style,
          alignment,
          tier: tpl.tier,
          skill: tpl.skill,
          mic: 72 + (h % 10),
          charisma: 74 + (h % 10),
          popularity: tpl.pop,
          salary: Math.round(tpl.skill * 54 + tpl.pop * 28),
          finisher,
          accentColor: pickCharacterGearColor(wId),
          currentPromotionId: 'player',
          currentWeek: 1,
        });
      });
      playerRoster.push(...seedFemales);
    }
    if (
      womensDivisionUnlocked &&
      !playerChampionships.some((c) => c.division === 'Femenina')
    ) {
      const firstFemale = playerRoster.find((w) => w.gender === 'F');
      const femChampId = `champ_${chosen.id}_women`;
      playerChampionships.push(
        createChampionshipRecord({
          id: femChampId,
          name: `Campeonato Femenil ${chosen.shortCode}`,
          leagueId: 'player',
          tier: 'principal',
          division: 'Femenina',
          prestigeBonus: 0.45,
          holderId: brand.vacantTitlesStart ? null : firstFemale?.id ?? null,
          holderName: brand.vacantTitlesStart ? undefined : firstFemale?.name,
          wonWeek: 1,
        })
      );
      if (!brand.vacantTitlesStart && firstFemale) {
        firstFemale.titlesHeld = Array.from(new Set([...(firstFemale.titlesHeld ?? []), femChampId]));
        firstFemale.titleHeld = firstFemale.titlesHeld[0] ?? femChampId;
      }
    }
    if (!womensDivisionUnlocked) {
      playerChampionships = playerChampionships.filter((c) => c.division !== 'Femenina');
    }
  } else {
    // Small custom startups ('novato') begin without Women's division until unlocked unless overridden
    womensDivisionUnlocked =
      brand.womensDivisionStart === 'abierta'
        ? true
        : brand.womensDivisionStart === 'cerrada'
        ? false
        : brand.rosterQuality !== 'novato';

    const activeSet = [
      ...customStarterPool,
      ...freeAgents,
      ...legends,
      ...rivalLeagues.flatMap((l) => l.roster),
    ];
    const usedNames = new Set<string>(activeSet.map((w) => w.name.toLowerCase()));
    const usedAliases = new Set<string>(activeSet.map((w) => w.alias.toLowerCase()));
    const usedFinishers = new Set<string>(activeSet.map((w) => w.finisher.toLowerCase()));
    const usedBios = new Set<string>(activeSet.map((w) => w.bio.toLowerCase()));

    const extraCustom: Wrestler[] = [];
    const extrasNeeded = womensDivisionUnlocked
      ? [
          { id: 'w_c11', gender: 'F' as const, style: 'Técnico' as const, tier: 'Media Cartelera' as const },
          { id: 'w_c12', gender: 'F' as const, style: 'Aéreo' as const, tier: 'Media Cartelera' as const },
          { id: 'w_c13', gender: 'F' as const, style: 'Powerhouse' as const, tier: 'Promesa' as const },
          { id: 'w_c14', gender: 'M' as const, style: 'Aéreo' as const, tier: 'Media Cartelera' as const },
          { id: 'w_c15', gender: 'M' as const, style: 'Brawler' as const, tier: 'Promesa' as const },
        ]
      : [
          { id: 'w_c11', gender: 'M' as const, style: 'Técnico' as const, tier: 'Media Cartelera' as const },
          { id: 'w_c12', gender: 'M' as const, style: 'Aéreo' as const, tier: 'Media Cartelera' as const },
          { id: 'w_c13', gender: 'M' as const, style: 'Powerhouse' as const, tier: 'Promesa' as const },
          { id: 'w_c14', gender: 'M' as const, style: 'Aéreo' as const, tier: 'Media Cartelera' as const },
          { id: 'w_c15', gender: 'M' as const, style: 'Brawler' as const, tier: 'Promesa' as const },
        ];

    extrasNeeded.forEach((ex, idx) => {
      const h = hashNum(ex.id + brand.country);
      const customForeignPool: CountryCode[] = ['US', 'MX', 'UK', 'CA'].filter(
        (c) => c !== brand.country
      ) as CountryCode[];
      const nat =
        idx < 4
          ? brand.country
          : customForeignPool[h % customForeignPool.length];
      const name = pickUniqueName(nat, ex.gender, ex.id, usedNames);
      const personality = PERSONALITIES[h % PERSONALITIES.length];
      const alignment: Alignment = h % 2 === 0 ? 'Face' : 'Heel';
      const alias = pickUniqueAlias({
        country: nat,
        gender: ex.gender,
        style: ex.style,
        seed: ex.id,
        usedAliases,
      });
      const finisher = pickUniqueFinisher({
        country: nat,
        style: ex.style,
        seed: ex.id,
        usedFinishers,
      });
      const age = 21 + (h % 7);
      const maskType =
        nat === 'MX' && ex.style === 'Aéreo'
          ? (['azteca', 'relampago', 'esmeralda'] as const)[h % 3]
          : undefined;
      const bio = buildUniqueBiography({
        id: ex.id,
        name,
        alias,
        gender: ex.gender,
        age,
        nationality: nat,
        style: ex.style,
        alignment,
        personality,
        finisher,
        promotionName: brand.name,
        tier: ex.tier,
        masked: Boolean(maskType),
        usedBios,
      });
      const skill = ex.tier === 'Media Cartelera' ? 74 + (h % 6) : 69 + (h % 5);
      const pop = ex.tier === 'Media Cartelera' ? 62 + (h % 8) : 52 + (h % 7);
      const extraSalScale =
        brand.rosterQuality === 'novato'
          ? 0.42
          : brand.rosterQuality === 'estelar'
          ? 1.00
          : 0.44;
      extraCustom.push(
        createCompleteWrestler({
          id: ex.id,
          name,
          alias,
          bio,
          age,
          gender: ex.gender,
          nationality: nat,
          personality,
          style: ex.style,
          alignment,
          tier: ex.tier,
          skill,
          mic: 68 + (h % 12),
          charisma: 70 + (h % 12),
          popularity: pop,
          salary: Math.round((skill * 48 + pop * 28) * extraSalScale),
          finisher,
          accentColor: pickCharacterGearColor(ex.id),
          avatarOverrides: { maskType: maskType ?? 'none' },
          currentPromotionId: 'player',
          currentWeek: 1,
        })
      );
    });

    playerRoster = [
      ...customStarterPool.map((w) => ({
        ...w,
        titleHeld: null,
        titlesHeld: [],
        currentPromotionId: 'player',
        originLeagueId: undefined,
        originLeagueName: undefined,
      })),
      ...extraCustom,
    ];
    playerTagTeams = buildTagTeamsForRoster(
      'player',
      playerRoster,
      playerRoster.length >= 22 ? 6 : playerRoster.length >= 16 ? 5 : 4
    );

    const bpMock = OFFICIAL_COMPANY_BLUEPRINTS[chosenIdx];
    const baseSpecs = womensDivisionUnlocked
      ? bpMock.championshipSpecs
      : bpMock.championshipSpecs.filter((sp) => sp.division !== 'Femenina');
    let filteredSpecs =
      brand.rosterQuality === 'novato'
        ? baseSpecs.slice(0, 2)
        : brand.rosterQuality === 'equilibrado'
        ? baseSpecs.slice(0, 3)
        : baseSpecs;
    if (womensDivisionUnlocked && !filteredSpecs.some((sp) => sp.division === 'Femenina')) {
      const femSpec = bpMock.championshipSpecs.find((sp) => sp.division === 'Femenina') ?? {
        suffix: 'femenil',
        name: `Campeonato Femenil ${brand.shortCode}`,
        tier: 'secundario' as const,
        division: 'Femenina' as const,
        prestigeBonus: 0.4,
      };
      filteredSpecs =
        brand.rosterQuality === 'novato' && filteredSpecs.length >= 2
          ? [filteredSpecs[0], femSpec]
          : [...filteredSpecs, femSpec];
    }
    playerChampionships = buildChampionshipsForCompany(
      { ...bpMock, id: 'player', name: brand.name, championshipSpecs: filteredSpecs },
      playerRoster,
      playerTagTeams,
      Boolean(brand.vacantTitlesStart),
      1
    );
    playerBudget = brand.rosterQuality === 'novato' ? 160000 : brand.rosterQuality === 'estelar' ? 410000 : 250000;
    playerFans = brand.rosterQuality === 'novato' ? 16500 : brand.rosterQuality === 'estelar' ? 56000 : 34000;
    playerPrestige = brand.rosterQuality === 'novato' ? 25 : brand.rosterQuality === 'estelar' ? 46 : 38;
  }

  const officialIds = new Set<string>(
    allCompanies.flatMap((c) => c.roster.map((w) => w.id))
  );
  // Keep official company rosters ahead of free agents/legends (and custom starters)
  // so canonical portraits and identities never drift away from approved renders.
  const orderedGroups: Wrestler[][] = isOfficialTakeover
    ? [playerRoster, ...rivalLeagues.map((l) => l.roster), freeAgents, legends]
    : [...rivalLeagues.map((l) => l.roster), playerRoster, freeAgents, legends];

  enforceUniqueAvatarsAndPhotos(orderedGroups);

  const protectedIds = new Set<string>([
    ...officialIds,
    ...(!isOfficialTakeover && brand.rosterQuality !== 'novato' ? customStarterPool.map((w) => w.id) : []),
    ...freeAgents.filter((w) => !w.id.startsWith('fa_x')).map((w) => w.id),
    ...legends.map((w) => w.id),
  ]);
  const promoNameById = new Map<string, string>([
    ['player', brand.name],
    ...rivalLeagues.map((l) => [l.id, l.name] as [string, string]),
  ]);

  reconcileIdentitiesWithPortraits(
    orderedGroups,
    protectedIds,
    (w) =>
      promoNameById.get(w.currentPromotionId ?? w.originLeagueId ?? '') ??
      (w.id.startsWith('fa_') ? 'el circuito internacional de agentes libres' : brand.name)
  );

  // Deduplicate any residual alias/name/finisher collisions on secondary pools
  // without altering canonical official company wrestlers.
  const canonicalNames = new Set<string>();
  const canonicalAliases = new Set<string>();
  const canonicalFinishers = new Set<string>();
  const officialGroups = isOfficialTakeover
    ? [playerRoster, ...rivalLeagues.map((l) => l.roster)]
    : rivalLeagues.map((l) => l.roster);
  for (const grp of officialGroups) {
    for (const w of grp) {
      canonicalNames.add(w.name.toLowerCase());
      canonicalAliases.add(w.alias.toLowerCase());
      canonicalFinishers.add(w.finisher.toLowerCase());
    }
  }
  const secondaryGroups = isOfficialTakeover
    ? [freeAgents, legends]
    : [playerRoster, freeAgents, legends];
  for (const grp of secondaryGroups) {
    for (const w of grp) {
      if (officialIds.has(w.id)) continue;
      if (canonicalNames.has(w.name.toLowerCase())) {
        w.name = pickUniqueName(w.nationality, w.gender, `${w.id}_dup`, canonicalNames);
      } else {
        canonicalNames.add(w.name.toLowerCase());
      }
      if (canonicalAliases.has(w.alias.toLowerCase())) {
        w.alias = pickUniqueAlias({
          country: w.nationality,
          gender: w.gender,
          style: w.style,
          seed: `${w.id}_dup`,
          usedAliases: canonicalAliases,
        });
      } else {
        canonicalAliases.add(w.alias.toLowerCase());
      }
      if (canonicalFinishers.has(w.finisher.toLowerCase())) {
        w.finisher = pickUniqueFinisher({
          country: w.nationality,
          style: w.style,
          seed: `${w.id}_dup`,
          usedFinishers: canonicalFinishers,
        });
      } else {
        canonicalFinishers.add(w.finisher.toLowerCase());
      }
    }
  }

  // Sync OVR, potential, and initial/prev baselines on all wrestlers after reconciliation
  for (const w of [...playerRoster, ...freeAgents, ...legends, ...rivalLeagues.flatMap((l) => l.roster)]) {
    w.ovr = calculateWrestlerOvr(w);
    w.initialOvr = w.ovr;
    w.prevOvr = w.ovr;
    w.initialMomentum = w.momentum;
    w.prevMomentum = w.momentum;
    w.potential = calculateWrestlerPotential({ age: w.age, tier: w.tier, ovr: w.ovr, id: w.id });
  }

  playerRoster = syncWrestlerTitles(playerRoster, playerChampionships);
  const playerById = new Map(playerRoster.map((w) => [w.id, w]));
  playerChampionships = refreshChampionshipNames(playerChampionships, playerById);

  const refreshedRivals = rivalLeagues.map((l) => {
    const syncedRoster = syncWrestlerTitles(l.roster, l.championships);
    const byId = new Map(syncedRoster.map((w) => [w.id, w]));
    const updatedChamps = refreshChampionshipNames(l.championships, byId);
    const mainHolder = updatedChamps[0]?.holderId
      ? byId.get(updatedChamps[0].holderId!)
      : undefined;
    const championName = mainHolder?.name ?? l.championName;
    return {
      ...l,
      roster: syncedRoster,
      championships: updatedChamps,
      championName,
      lastHeadline: `${championName} lidera la nueva temporada en ${l.city}.`,
      topStars: [...syncedRoster]
        .sort((a, b) => b.skill + b.popularity - (a.skill + a.popularity))
        .slice(0, 5),
    };
  });

  return {
    playerRoster,
    playerTagTeams,
    playerChampionships,
    playerBudget,
    playerFans,
    playerPrestige,
    womensDivisionUnlocked,
    leagues: seedInitialRivalStories(refreshedRivals, 1),
  };
}

export function pickRivalStorySeed(
  lig: RivalPromotion,
  week: number,
  excludeIds: Set<string> = new Set()
): RivalStoryline | null {
  const sorted = [...lig.roster].filter((w) => !w.retired).sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70));
  if (sorted.length < 2) return null;
  const champ = lig.championships[0]?.holderId
    ? sorted.find((w) => w.id === lig.championships[0].holderId) ?? sorted[0]
    : sorted[0];
  const challenger =
    sorted.find((w) => w.id !== champ.id && w.alignment !== champ.alignment && !excludeIds.has(w.id)) ??
    sorted.find((w) => w.id !== champ.id) ??
    sorted[1];
  const prospect =
    [...lig.roster]
      .filter((w) => !w.retired && w.age <= 25 && w.id !== champ.id && w.id !== challenger.id)
      .sort((a, b) => (b.potential ?? 80) - (a.potential ?? 80))[0] ?? sorted[Math.min(2, sorted.length - 1)];

  const h = hashNum(`${lig.id}_${week}_${sorted.length}`);
  const roll = h % 4;
  if (lig.budget < 190000 || roll === 3) {
    return {
      id: `rst_${lig.id}_fin_${week}`,
      title: `Recorte de Presupuesto en ${lig.shortCode}`,
      summary: `La directiva de ${lig.name} exige reducir nómina; varias figuras negocian su futuro mientras ${challenger.name} lidera la presión del vestidor.`,
      category: 'crisis_presupuesto',
      participants: [challenger.name, champ.name],
      intensity: 48 + (h % 20),
      weeksActive: 1,
      resolved: false,
      lastUpdateWeek: week,
    };
  }
  if (roll === 0) {
    return {
      id: `rst_${lig.id}_title_${week}`,
      title: `Caza por el Trono: ${challenger.name} vs ${champ.name}`,
      summary: `${challenger.name} acorrala a ${champ.name} tras meses de cruces verbales rumbo al estelar de ${lig.name}.`,
      category: 'feudo_estelar',
      participants: [champ.name, challenger.name],
      intensity: 52 + (h % 18),
      weeksActive: 1,
      resolved: false,
      lastUpdateWeek: week,
    };
  }
  if (roll === 1) {
    return {
      id: `rst_${lig.id}_rise_${week}`,
      title: `Ascenso Meteórico de ${prospect.name}`,
      summary: `La afición de ${lig.city} empuja a ${prospect.name} (${prospect.age} años) hacia la órbita estelar ante la mirada fría de ${champ.name}.`,
      category: 'ascenso',
      participants: [prospect.name, champ.name],
      intensity: 44 + (h % 20),
      weeksActive: 1,
      resolved: false,
      lastUpdateWeek: week,
    };
  }
  return {
    id: `rst_${lig.id}_tra_${week}`,
    title: `Fractura en la Cúpula de ${lig.shortCode}`,
    summary: `Diferencias creativas y celos por los minutos televisivos dividen a ${champ.name} y ${challenger.name} tras bastidores.`,
    category: 'traicion',
    participants: [champ.name, challenger.name],
    intensity: 50 + (h % 20),
    weeksActive: 1,
    resolved: false,
    lastUpdateWeek: week,
  };
}

export function deriveRivalLockerRoomMood(lig: {
  budget: number;
  weeklyRating: number;
  roster: Wrestler[];
}): RivalPromotion['lockerRoomMood'] {
  const avgSat =
    lig.roster.length > 0
      ? lig.roster.reduce((s, w) => s + (w.psychology?.careerSatisfaction ?? w.morale ?? 70), 0) /
        lig.roster.length
      : 70;
  if (lig.budget < 185000) return 'austero';
  if (avgSat < 57) return 'tenso';
  if (lig.weeklyRating >= 3.85 && avgSat >= 72) return 'euforico';
  return 'estable';
}

export function seedInitialRivalStories(leagues: RivalPromotion[], week = 1): RivalPromotion[] {
  return leagues.map((lig) => {
    const existing = lig.internalStories ?? [];
    if (existing.length > 0 && lig.lockerRoomMood) return lig;
    const first = pickRivalStorySeed(lig, week);
    return {
      ...lig,
      internalStories: existing.length > 0 ? existing : first ? [first] : [],
      lockerRoomMood: lig.lockerRoomMood ?? deriveRivalLockerRoomMood(lig),
    };
  });
}

export function seedInitialWorldNews(
  playerCountry: CountryCode,
  leagues: RivalPromotion[],
  freeAgents: Wrestler[],
  week = 1
): WorldNewsItem[] {
  const news: WorldNewsItem[] = [];
  const domestic = leagues.find((l) => l.country === playerCountry);
  const international = leagues.find((l) => l.country !== playerCountry && l.prestige >= 70) ?? leagues[0];

  if (domestic) {
    const domStory = domestic.internalStories?.[0];
    if (domStory) {
      news.push({
        id: `wn_init_dom_story_${week}`,
        week,
        leagueId: domestic.id,
        leagueName: domestic.name,
        country: domestic.country,
        scope: 'nacional',
        category: 'historia_interna',
        headline: `${domestic.shortCode}: ${domStory.title}`,
        detail: domStory.summary,
      });
    }
    const domExpiring = [...domestic.roster]
      .filter((w) => !w.titleHeld)
      .sort((a, b) => a.contractWeeks - b.contractWeeks)[0];
    if (domExpiring) {
      news.push({
        id: `wn_init_dom_opp_${week}`,
        week,
        leagueId: domestic.id,
        leagueName: domestic.name,
        country: domestic.country,
        scope: 'nacional',
        category: 'oportunidad',
        headline: `Radar nacional: ${domExpiring.name} analiza su futuro en ${domestic.shortCode}`,
        detail: `Con ${domExpiring.contractWeeks} semanas de vínculo restantes en ${domestic.name}, ojeadores locales siguen de cerca su situación contractual.`,
        wrestlerId: domExpiring.id,
        wrestlerName: domExpiring.name,
      });
    }
  }

  if (international) {
    const intlStory = international.internalStories?.[0];
    if (intlStory) {
      news.push({
        id: `wn_init_intl_story_${week}`,
        week,
        leagueId: international.id,
        leagueName: international.name,
        country: international.country,
        scope: 'internacional',
        category: 'historia_interna',
        headline: `Pulso internacional en ${international.name}: ${intlStory.title}`,
        detail: intlStory.summary,
      });
    }
    const hurtTarget = international.roster.find((w) => !w.titleHeld && w.tier !== 'Estelar') ?? international.roster[2];
    if (hurtTarget) {
      news.push({
        id: `wn_init_intl_inj_${week}`,
        week,
        leagueId: international.id,
        leagueName: international.name,
        country: international.country,
        scope: 'internacional',
        category: 'lesion',
        headline: `Parte médico previo en ${international.shortCode}: precaución con ${hurtTarget.name}`,
        detail: `${hurtTarget.name} arrastró molestias físicas tras las grabaciones de pretemporada en ${international.city} y será evaluado semana a semana.`,
        wrestlerId: hurtTarget.id,
        wrestlerName: hurtTarget.name,
      });
    }
  }

  const topFA = [...freeAgents].sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70))[0];
  if (topFA) {
    news.push({
      id: `wn_init_fa_opp_${week}`,
      week,
      country: topFA.nationality,
      scope: topFA.nationality === playerCountry ? 'nacional' : 'internacional',
      category: 'oportunidad',
      headline: `Mercado libre activo: ${topFA.name} (OVR ${topFA.ovr}) recibe sondeos`,
      detail: `Varias promotoras evalúan presentar oferta por el ${topFA.style.toLowerCase()} ${topFA.name}; la competencia promete encarecer su firma.`,
      wrestlerId: topFA.id,
      wrestlerName: topFA.name,
    });
  }

  return news;
}

export function getUnusedPortraitCount(): number {
  return PORTRAIT_LIBRARY.length;
}
export { getPortraitEntry };
