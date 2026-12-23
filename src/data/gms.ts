import {
  BrandConfig,
  BrandFocus,
  CountryCode,
  Gender,
  GmAttributes,
  GmManagementStyle,
  GmOriginId,
  GmProfile,
  RivalGmProfile,
  RivalPromotion,
  WrestlerAvatarSpec,
} from '../types/game';
import { CHARACTER_GEAR_PALETTE } from './avatars';

export const GM_ATTRIBUTE_MIN = 2;
export const GM_ATTRIBUTE_MAX = 9;
export const GM_ATTRIBUTE_POINTS_BUDGET = 26;

export interface GmPortraitEntry {
  id: string;
  label: string;
  url: string;
  renderUrl: string;
  renderThumbUrl: string;
  gender: Gender;
  regions: CountryCode[];
  masked?: boolean;
  archetype: string;
}

export const GM_PORTRAIT_LIBRARY: GmPortraitEntry[] = [
  {
    id: 'gm_mx_veteran',
    label: 'Veterano Distinguido',
    url: '/src/assets/images/gm_promoter_mx_veteran_1797540364405.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_mx_veteran.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_mx_veteran.webp',
    gender: 'M',
    regions: ['MX', 'US'],
    archetype: 'Promotor Tradicional · Traje y Corbata Esmeralda',
  },
  {
    id: 'gm_us_director_f',
    label: 'Directora Ejecutiva',
    url: '/src/assets/images/gm_director_female_us_1797540363632.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_us_director_f.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_us_director_f.webp',
    gender: 'F',
    regions: ['US', 'CA', 'UK'],
    archetype: 'Ejecutiva TV · Blazer Negro',
  },
  {
    id: 'gm_mx_masked',
    label: 'Promotor Enmascarado',
    url: '/src/assets/images/gm_masked_executive_mx_1797540362873.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_mx_masked.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_mx_masked.webp',
    gender: 'M',
    regions: ['MX'],
    masked: true,
    archetype: 'Ex-Luchador · Máscara Carmesí y Oro con Traje',
  },
  {
    id: 'gm_jp_dojo',
    label: 'Director de Dojo',
    url: '/src/assets/images/gm_dojo_master_jp_1797540364638.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_jp_dojo.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_jp_dojo.webp',
    gender: 'M',
    regions: ['JP'],
    archetype: 'Estratega Puroresu · Cuello Mao y Lentes',
  },
  {
    id: 'gm_us_brawler',
    label: 'Promotor Callejero',
    url: '/src/assets/images/gm_brawler_boss_us_1797540365250.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_us_brawler.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_us_brawler.webp',
    gender: 'M',
    regions: ['US', 'CA'],
    archetype: 'Caos Hardcore · Chamarra de Cuero',
  },
  {
    id: 'gm_mx_director_f',
    label: 'Directora Creativa',
    url: '/src/assets/images/gm_director_female_mx_1797540365664.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_mx_director_f.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_mx_director_f.webp',
    gender: 'F',
    regions: ['MX', 'US'],
    archetype: 'Genio de Taquilla · Blazer con Solapa Dorada',
  },
  {
    id: 'gm_uk_aristocrat',
    label: 'Promotor Aristócrata',
    url: '/src/assets/images/gm_uk_aristocrat_1797988407746.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_uk_aristocrat.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_uk_aristocrat.webp',
    gender: 'M',
    regions: ['UK', 'CA', 'US'],
    archetype: 'Canciller Europeo · Traje Tres Piezas Borgoña',
  },
  {
    id: 'gm_ca_strategist_f',
    label: 'Estratega del Norte',
    url: '/src/assets/images/gm_ca_strategist_f_1797988408102.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_ca_strategist_f.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_ca_strategist_f.webp',
    gender: 'F',
    regions: ['CA', 'US', 'UK'],
    archetype: 'Directiva Corporativa · Blazer Azul Marino',
  },
  {
    id: 'gm_jp_exec_f',
    label: 'Directora de Liga',
    url: '/src/assets/images/gm_jp_exec_f_1797988407309.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_jp_exec_f.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_jp_exec_f.webp',
    gender: 'F',
    regions: ['JP'],
    archetype: 'Mente Analítica · Cuello Mao y Lentes Finos',
  },
  {
    id: 'gm_us_young_mogul',
    label: 'Magnate Moderno',
    url: '/src/assets/images/gm_us_young_mogul_1797988410495.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_us_young_mogul.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_us_young_mogul.webp',
    gender: 'M',
    regions: ['US', 'UK', 'CA'],
    archetype: 'Empresario Joven · Saco Negro y Cuello Alto',
  },
  {
    id: 'gm_mx_masked_f',
    label: 'Directora Enmascarada',
    url: '/src/assets/images/gm_mx_masked_f_1797988410817.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_mx_masked_f.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_mx_masked_f.webp',
    gender: 'F',
    regions: ['MX'],
    masked: true,
    archetype: 'Ex-Gladiadora · Máscara Esmeralda y Plata',
  },
  {
    id: 'gm_us_titan_veteran',
    label: 'Comisionado de Hierro',
    url: '/src/assets/images/gm_us_titan_veteran_1797988410985.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_us_titan_veteran.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_us_titan_veteran.webp',
    gender: 'M',
    regions: ['US', 'CA', 'UK'],
    archetype: 'Autoridad Suprema · Saco de Lana Carbón',
  },
];

/** Strict quarantine check: only assets in GM_PORTRAIT_LIBRARY may be assigned to General Managers. */
export function isExclusiveGmPortraitUrl(url?: string | null): boolean {
  if (!url) return false;
  return GM_PORTRAIT_LIBRARY.some((entry) => entry.url === url);
}

/** Strict quarantine check for exclusive GM full-body renders. */
export function isExclusiveGmRenderUrl(url?: string | null): boolean {
  if (!url) return false;
  return GM_PORTRAIT_LIBRARY.some((entry) => entry.renderUrl === url || entry.renderThumbUrl === url);
}

/** Finds the canonical GM entry matching a portrait URL or full-body render URL. */
export function findGmEntryByPortraitOrRender(
  portraitUrl?: string | null,
  renderUrl?: string | null
): GmPortraitEntry | undefined {
  if (portraitUrl) {
    const byPortrait = GM_PORTRAIT_LIBRARY.find((entry) => entry.url === portraitUrl);
    if (byPortrait) return byPortrait;
  }
  if (renderUrl) {
    const byRender = GM_PORTRAIT_LIBRARY.find(
      (entry) => entry.renderUrl === renderUrl || entry.renderThumbUrl === renderUrl
    );
    if (byRender) return byRender;
  }
  return undefined;
}

export const GM_SKIN_TONES: { hex: string; label: string }[] = [
  { hex: '#F5D0B5', label: 'Claro Cálido' },
  { hex: '#F1C7B1', label: 'Claro Frío' },
  { hex: '#E4B48C', label: 'Trigueño / Latino' },
  { hex: '#C98E63', label: 'Bronce' },
  { hex: '#A56B43', label: 'Moreno Intenso' },
  { hex: '#7A4B2E', label: 'Ébano Oscuro' },
];

export const GM_HAIR_COLORS: { hex: string; label: string }[] = [
  { hex: '#18181B', label: 'Negro Azabache' },
  { hex: '#451A03', label: 'Castaño Oscuro' },
  { hex: '#92400E', label: 'Castaño Claro' },
  { hex: '#D97706', label: 'Cobrizo' },
  { hex: '#FACC15', label: 'Rubio Dorado' },
  { hex: '#E2E8F0', label: 'Plateado / Canoso' },
  { hex: '#DC2626', label: 'Rojo Carmesí' },
  { hex: '#38BDF8', label: 'Azul Eléctrico' },
];

export const GM_ACCENT_COLORS = CHARACTER_GEAR_PALETTE;

export const GM_SECONDARY_COLORS: { hex: string; label: string }[] = [
  { hex: '#F59E0B', label: 'Oro' },
  { hex: '#E2E8F0', label: 'Plata' },
  { hex: '#DC2626', label: 'Carmesí' },
  { hex: '#38BDF8', label: 'Cian' },
  { hex: '#10B981', label: 'Esmeralda' },
  { hex: '#A855F7', label: 'Púrpura' },
  { hex: '#F97316', label: 'Ámbar' },
  { hex: '#EC4899', label: 'Magenta' },
];

export const GM_AVATAR_OPTIONS = {
  faceShapes: [
    { id: 'angular' as const, label: 'Angular' },
    { id: 'oval' as const, label: 'Ovalado' },
    { id: 'square' as const, label: 'Cuadrado' },
    { id: 'broad' as const, label: 'Ancho / Fuerte' },
  ],
  hairStyles: [
    { id: 'slick' as const, label: 'Peinado Atrás' },
    { id: 'short' as const, label: 'Ejecutivo Corto' },
    { id: 'wavy' as const, label: 'Ondulado' },
    { id: 'spiky' as const, label: 'En Punta' },
    { id: 'long' as const, label: 'Largo' },
    { id: 'ponytail' as const, label: 'Coleta' },
    { id: 'braids' as const, label: 'Trenzas' },
    { id: 'mohawk' as const, label: 'Cresta' },
    { id: 'bald' as const, label: 'Rapado' },
  ],
  facialHairs: [
    { id: 'none' as const, label: 'Afeitado' },
    { id: 'stubble' as const, label: 'Barba Corta' },
    { id: 'goatee' as const, label: 'Candado' },
    { id: 'full_beard' as const, label: 'Barba Completa' },
    { id: 'mustache' as const, label: 'Bigote Clásico' },
  ],
  eyewears: [
    { id: 'none' as const, label: 'Sin Lentes' },
    { id: 'glasses' as const, label: 'Lentes Ejecutivos' },
    { id: 'shades' as const, label: 'Gafas Oscuras' },
    { id: 'visor' as const, label: 'Visor Futurista' },
  ],
  maskTypes: [
    { id: 'none' as const, label: 'Rostro Descubierto' },
    { id: 'azteca' as const, label: 'Máscara Azteca' },
    { id: 'tigre' as const, label: 'Máscara Tigre' },
    { id: 'esmeralda' as const, label: 'Máscara Esmeralda' },
    { id: 'relampago' as const, label: 'Máscara Relámpago' },
    { id: 'oni' as const, label: 'Máscara Oni' },
    { id: 'cibernetica' as const, label: 'Casco Cibernético' },
  ],
  facePaints: [
    { id: 'none' as const, label: 'Sin Pintura' },
    { id: 'stripes' as const, label: 'Franjas de Guerra' },
    { id: 'crimson_eye' as const, label: 'Ojo Carmesí' },
    { id: 'lightning' as const, label: 'Rayo Facial' },
    { id: 'skull' as const, label: 'Calavera Sombreada' },
  ],
  scars: [
    { id: 'none' as const, label: 'Sin Cicatrices' },
    { id: 'brow' as const, label: 'Cicatriz en Ceja' },
    { id: 'cheek' as const, label: 'Cicatriz en Mejilla' },
  ],
  gearStyles: [
    { id: 'suit_tie' as const, label: 'Traje y Corbata' },
    { id: 'tuxedo' as const, label: 'Esmoquin de Gala' },
    { id: 'blazer' as const, label: 'Blazer Moderno' },
    { id: 'coach_jacket' as const, label: 'Chamarra de Dojo' },
    { id: 'jacket' as const, label: 'Chaqueta de Promotor' },
    { id: 'robe' as const, label: 'Túnica de Ceremonia' },
  ],
};

export interface GmOriginDefinition {
  id: GmOriginId;
  label: string;
  tagline: string;
  description: string;
  baseAttributes: GmAttributes;
  perkSummary: string;
}

export const GM_ORIGINS: GmOriginDefinition[] = [
  {
    id: 'ex_luchador',
    label: 'Ex-Luchador Legendario',
    tagline: 'Respeto inmediato en el vestidor y ojo clínico para combates.',
    description:
      'Tras años de batallas estelares y campeonatos, colgaste las botas para tomar el control creativo desde el escritorio.',
    baseAttributes: {
      negotiation: 5,
      booking: 7,
      finance: 3,
      lockerRoom: 7,
      diplomacy: 4,
    },
    perkSummary: '+Booking de luchas · +Moral y lealtad en charlas 1v1',
  },
  {
    id: 'promotor_indie',
    label: 'Promotor Independiente',
    tagline: 'Convierte presupuestos ajustados en funciones inolvidables.',
    description:
      'Construiste funciones en arenas locales desde cero negociando cada dólar y descubriendo joyas ocultas antes que nadie.',
    baseAttributes: {
      negotiation: 6,
      booking: 6,
      finance: 6,
      lockerRoom: 4,
      diplomacy: 4,
    },
    perkSummary: '+Descuento en fichas y agentes libres · +Control de costes',
  },
  {
    id: 'ejecutivo_tv',
    label: 'Ejecutivo Televisivo',
    tagline: 'Maestro de contratos, patrocinios y guerra de audiencias.',
    description:
      'Llegaste desde las grandes cadenas de transmisión sabiendo cómo multiplicar patrocinios, ratings y alianzas corporativas.',
    baseAttributes: {
      negotiation: 6,
      booking: 4,
      finance: 7,
      lockerRoom: 3,
      diplomacy: 6,
    },
    perkSummary: '+Ingresos comerciales y TV · +Puertas abiertas en ligas top',
  },
  {
    id: 'estratega_dojo',
    label: 'Estratega de Dojo',
    tagline: 'Disciplina, técnica pura y diplomacia con escuelas globales.',
    description:
      'Formado en la disciplina del catch y el puroresu, priorizas el prestigio deportivo, los intercambios y la excelencia técnica.',
    baseAttributes: {
      negotiation: 4,
      booking: 6,
      finance: 4,
      lockerRoom: 6,
      diplomacy: 6,
    },
    perkSummary: '+Diplomacia internacional · +Calidad de rivalidades y técnica',
  },
  {
    id: 'genio_taquilla',
    label: 'Genio de Taquilla',
    tagline: 'Carisma comercial y promos que llenan estadios.',
    description:
      'Tu especialidad es vender boletos, crear momentos virales y mantener encendida a la afición semana tras semana.',
    baseAttributes: {
      negotiation: 5,
      booking: 5,
      finance: 6,
      lockerRoom: 5,
      diplomacy: 5,
    },
    perkSummary: '+Asistencia y mercancía · Equilibrio sólido en todas las áreas',
  },
];

export interface GmStyleDefinition {
  id: GmManagementStyle;
  label: string;
  summary: string;
}

export const GM_MANAGEMENT_STYLES: GmStyleDefinition[] = [
  {
    id: 'visionario',
    label: 'Visionario Creativo',
    summary: 'Prioriza historias largas, combates memorables y rivalidades profundas.',
  },
  {
    id: 'negociador',
    label: 'Tiburón de Contratos',
    summary: 'Saca ventaja en traspasos, cláusulas y retención de talento clave.',
  },
  {
    id: 'disciplinado',
    label: 'Líder de Vestidor',
    summary: 'Mantiene la moral alta, reduce conflictos internos y protege a sus figuras.',
  },
  {
    id: 'espectaculo',
    label: 'Arquitecto de Espectáculo',
    summary: 'Maximiza taquilla, activaciones comerciales y ritmo televisivo.',
  },
  {
    id: 'provocador',
    label: 'Promotor Provocador',
    summary: 'Genera ruido mediático y rivalidades tensas con otras compañías.',
  },
  {
    id: 'diplomatico',
    label: 'Embajador Global',
    summary: 'Teje alianzas estratégicas, préstamos favorables y puentes entre ligas.',
  },
];

export const GM_ATTRIBUTE_META: {
  key: keyof GmAttributes;
  label: string;
  shortLabel: string;
  effect: string;
}[] = [
  {
    key: 'booking',
    label: 'Visión de Booking',
    shortLabel: 'Booking',
    effect: 'Eleva la calidad (★) de combates y promos clave en cartelera.',
  },
  {
    key: 'negotiation',
    label: 'Negociación Contractual',
    shortLabel: 'Negociación',
    effect: 'Mejora la aceptación de fichajes/renovaciones y reduce exigencias.',
  },
  {
    key: 'finance',
    label: 'Gestión Financiera',
    shortLabel: 'Finanzas',
    effect: 'Incrementa ingresos por mercancía/patrocinios y optimiza gastos.',
  },
  {
    key: 'lockerRoom',
    label: 'Liderazgo de Vestidor',
    shortLabel: 'Vestidor',
    effect: 'Potencia charlas 1v1, protege la moral y frena fugas de talento.',
  },
  {
    key: 'diplomacy',
    label: 'Diplomacia Interligas',
    shortLabel: 'Diplomacia',
    effect: 'Mejora relaciones con otros GMs, cesiones y ofertas de otras empresas.',
  },
];

export const DEFAULT_PLAYER_GM_AVATAR: WrestlerAvatarSpec = {
  avatarId: 'gm_player_custom',
  faceShape: 'angular',
  skinTone: '#E4B48C',
  maskType: 'none',
  hairStyle: 'slick',
  hairColor: '#E2E8F0',
  facialHair: 'mustache',
  eyewear: 'none',
  facePaint: 'none',
  scar: 'none',
  gearStyle: 'suit_tie',
  secondaryColor: '#10B981',
};

export interface PlayerGmPreset {
  presetId: string;
  headline: string;
  profile: GmProfile;
}

export const PLAYER_GM_PRESETS: PlayerGmPreset[] = [
  {
    presetId: 'preset_mx_patrimonio',
    headline: 'Promotor Mexicano · Balance Taquilla y Tradición',
    profile: {
      id: 'gm_preset_renato',
      name: 'Renato Montes',
      alias: 'El Arquitecto del Ring',
      age: 44,
      gender: 'M',
      nationality: 'MX',
      origin: 'promotor_indie',
      managementStyle: 'visionario',
      bio: 'Promotor formado entre arenas fronterizas y giras nacionales. Sabe levantar carteleras rentables desde cero sin perder el respeto del vestidor.',
      accentColor: '#E5A93C',
      portraitUrl: '/src/assets/images/gm_us_titan_veteran_1797988410985.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_us_titan_veteran.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_us_titan_veteran.webp',
      avatar: {
        avatarId: 'gm_preset_renato',
        faceShape: 'angular',
        skinTone: '#E4B48C',
        maskType: 'none',
        hairStyle: 'slick',
        hairColor: '#E2E8F0',
        facialHair: 'mustache',
        eyewear: 'none',
        facePaint: 'none',
        scar: 'none',
        gearStyle: 'suit_tie',
        secondaryColor: '#10B981',
      },
      attributes: { negotiation: 6, booking: 6, finance: 6, lockerRoom: 4, diplomacy: 4 },
      reputation: 52,
      careerShowsBooked: 0,
      careerTitlesAwarded: 0,
      bestShowRating: 0,
    },
  },
  {
    presetId: 'preset_us_ejecutiva',
    headline: 'Ejecutiva TV · Contratos y Patrocinios',
    profile: {
      id: 'gm_preset_sophia',
      name: 'Sophia Vance',
      alias: 'La Estratega del Prime Time',
      age: 35,
      gender: 'F',
      nationality: 'US',
      origin: 'ejecutivo_tv',
      managementStyle: 'negociador',
      bio: 'Exdirectora de programación deportiva en California. Convierte contratos televisivos y patrocinios en combustible para fichar estrellas de élite.',
      accentColor: '#38BDF8',
      portraitUrl: '/src/assets/images/gm_director_female_us_1797540363632.webp',
      avatar: {
        avatarId: 'gm_preset_sophia',
        faceShape: 'oval',
        skinTone: '#F1C7B1',
        maskType: 'none',
        hairStyle: 'wavy',
        hairColor: '#451A03',
        facialHair: 'none',
        eyewear: 'none',
        facePaint: 'none',
        scar: 'none',
        gearStyle: 'blazer',
        secondaryColor: '#38BDF8',
      },
      attributes: { negotiation: 7, booking: 4, finance: 7, lockerRoom: 3, diplomacy: 5 },
      reputation: 54,
      careerShowsBooked: 0,
      careerTitlesAwarded: 0,
      bestShowRating: 0,
    },
  },
  {
    presetId: 'preset_mx_enmascarado',
    headline: 'Ex-Luchador · Mística y Vestidor Fuerte',
    profile: {
      id: 'gm_preset_halcon',
      name: 'El Halcón Dorado',
      alias: 'La Máscara Ejecutiva',
      age: 40,
      gender: 'M',
      nationality: 'MX',
      origin: 'ex_luchador',
      managementStyle: 'espectaculo',
      bio: 'Multicampeón retirado que jamás reveló su identidad. Lleva el código del cuadrilátero al escritorio y goza de enorme credibilidad ante cualquier figura.',
      accentColor: '#DC2626',
      portraitUrl: '/src/assets/images/gm_masked_executive_mx_1797540362873.webp',
      avatar: {
        avatarId: 'gm_preset_halcon',
        faceShape: 'broad',
        skinTone: '#C98E63',
        maskType: 'azteca',
        hairStyle: 'short',
        hairColor: '#18181B',
        facialHair: 'none',
        eyewear: 'none',
        facePaint: 'none',
        scar: 'none',
        gearStyle: 'suit_tie',
        secondaryColor: '#F59E0B',
      },
      attributes: { negotiation: 5, booking: 7, finance: 3, lockerRoom: 7, diplomacy: 4 },
      reputation: 55,
      careerShowsBooked: 0,
      careerTitlesAwarded: 0,
      bestShowRating: 0,
    },
  },
  {
    presetId: 'preset_mx_directora',
    headline: 'Genio de Taquilla · Ratings y Ritmo Moderno',
    profile: {
      id: 'gm_preset_mariana',
      name: 'Mariana Salgado',
      alias: 'Visión de Occidente',
      age: 32,
      gender: 'F',
      nationality: 'MX',
      origin: 'genio_taquilla',
      managementStyle: 'espectaculo',
      bio: 'Productora tapatía que revolucionó el entretenimiento luchístico con rivalidades virales, talento joven y arenas llenas de principio a fin.',
      accentColor: '#A855F7',
      portraitUrl: '/src/assets/images/gm_director_female_mx_1797540365664.webp',
      avatar: {
        avatarId: 'gm_preset_mariana',
        faceShape: 'oval',
        skinTone: '#C98E63',
        maskType: 'none',
        hairStyle: 'ponytail',
        hairColor: '#18181B',
        facialHair: 'none',
        eyewear: 'none',
        facePaint: 'none',
        scar: 'none',
        gearStyle: 'blazer',
        secondaryColor: '#F59E0B',
      },
      attributes: { negotiation: 5, booking: 5, finance: 6, lockerRoom: 5, diplomacy: 5 },
      reputation: 52,
      careerShowsBooked: 0,
      careerTitlesAwarded: 0,
      bestShowRating: 0,
    },
  },
  {
    presetId: 'preset_jp_dojo',
    headline: 'Estratega de Dojo · Técnica y Alianzas',
    profile: {
      id: 'gm_preset_kazuki',
      name: 'Kazuki Hasegawa',
      alias: 'El Arquitecto del Dojo',
      age: 47,
      gender: 'M',
      nationality: 'JP',
      origin: 'estratega_dojo',
      managementStyle: 'disciplinado',
      bio: 'Exentrenador en jefe de Osaka convertido en directivo global. Prioriza el prestigio deportivo, los intercambios entre ligas y la disciplina en el vestidor.',
      accentColor: '#3B82F6',
      portraitUrl: '/src/assets/images/gm_dojo_master_jp_1797540364638.webp',
      avatar: {
        avatarId: 'gm_preset_kazuki',
        faceShape: 'angular',
        skinTone: '#F5D0B5',
        maskType: 'none',
        hairStyle: 'short',
        hairColor: '#18181B',
        facialHair: 'none',
        eyewear: 'glasses',
        facePaint: 'none',
        scar: 'none',
        gearStyle: 'coach_jacket',
        secondaryColor: '#38BDF8',
      },
      attributes: { negotiation: 4, booking: 6, finance: 4, lockerRoom: 6, diplomacy: 6 },
      reputation: 54,
      careerShowsBooked: 0,
      careerTitlesAwarded: 0,
      bestShowRating: 0,
    },
  },
  {
    presetId: 'preset_uk_diplomatica',
    headline: 'Embajadora Europea · Diplomacia y Prestigio',
    profile: {
      id: 'gm_preset_eleanor',
      name: 'Eleanor Hawthorne',
      alias: 'La Dama de Hierro',
      age: 39,
      gender: 'F',
      nationality: 'UK',
      origin: 'ejecutivo_tv',
      managementStyle: 'diplomatico',
      bio: 'Estratega londinense que domina el arte de las cláusulas internacionales, cesiones limpias y el equilibrio financiero de promotoras históricas.',
      accentColor: '#B91C1C',
      portraitUrl: '/src/assets/images/gm_director_female_us_1797540363632.webp',
      avatar: {
        avatarId: 'gm_preset_eleanor',
        faceShape: 'angular',
        skinTone: '#F1C7B1',
        maskType: 'none',
        hairStyle: 'slick',
        hairColor: '#451A03',
        facialHair: 'none',
        eyewear: 'none',
        facePaint: 'none',
        scar: 'none',
        gearStyle: 'blazer',
        secondaryColor: '#DC2626',
      },
      attributes: { negotiation: 6, booking: 4, finance: 6, lockerRoom: 3, diplomacy: 7 },
      reputation: 54,
      careerShowsBooked: 0,
      careerTitlesAwarded: 0,
      bestShowRating: 0,
    },
  },
  {
    presetId: 'preset_us_brawler',
    headline: 'Promotor Hardcore · Intensidad y Callejón',
    profile: {
      id: 'gm_preset_colton',
      name: 'Colton Reyes',
      alias: 'Sin Filtros',
      age: 43,
      gender: 'M',
      nationality: 'US',
      origin: 'ex_luchador',
      managementStyle: 'provocador',
      bio: 'Forjado en circuitos extremos del Medio Oeste estadounidense. Convierte cada rivalidad en guerra personal y mantiene la adrenalina al máximo.',
      accentColor: '#EF4444',
      portraitUrl: '/src/assets/images/gm_brawler_boss_us_1797540365250.webp',
      avatar: {
        avatarId: 'gm_preset_colton',
        faceShape: 'broad',
        skinTone: '#E4B48C',
        maskType: 'none',
        hairStyle: 'bald',
        hairColor: '#18181B',
        facialHair: 'full_beard',
        eyewear: 'none',
        facePaint: 'none',
        scar: 'brow',
        gearStyle: 'jacket',
        secondaryColor: '#DC2626',
      },
      attributes: { negotiation: 5, booking: 7, finance: 3, lockerRoom: 7, diplomacy: 4 },
      reputation: 53,
      careerShowsBooked: 0,
      careerTitlesAwarded: 0,
      bestShowRating: 0,
    },
  },
  {
    presetId: 'preset_showman_taquilla',
    headline: 'Showman Mediático · Espectáculo y Promos',
    profile: {
      id: 'gm_preset_johnny',
      name: 'Johnny Delgado',
      alias: 'Showtime',
      age: 36,
      gender: 'M',
      nationality: 'US',
      origin: 'genio_taquilla',
      managementStyle: 'espectaculo',
      bio: 'Maestro del micrófono y las activaciones comerciales. Transforma cualquier función semanal en un espectáculo de luces, taquilla llena y títulos memorables.',
      accentColor: '#F59E0B',
      portraitUrl: '/src/assets/images/gm_us_young_mogul_1797988410495.webp',
      renderUrl: '/src/assets/gm_renders/full/gm_us_young_mogul.webp',
      renderThumbUrl: '/src/assets/gm_renders/thumb/gm_us_young_mogul.webp',
      avatar: {
        avatarId: 'gm_preset_johnny',
        faceShape: 'angular',
        skinTone: '#A56B43',
        maskType: 'none',
        hairStyle: 'short',
        hairColor: '#18181B',
        facialHair: 'stubble',
        eyewear: 'none',
        facePaint: 'none',
        scar: 'none',
        gearStyle: 'tuxedo',
        secondaryColor: '#F59E0B',
      },
      attributes: { negotiation: 5, booking: 6, finance: 6, lockerRoom: 4, diplomacy: 5 },
      reputation: 52,
      careerShowsBooked: 0,
      careerTitlesAwarded: 0,
      bestShowRating: 0,
    },
  },
  {
    presetId: 'preset_uk_aristocrat',
    headline: 'Aristócrata Británico · Diplomacia y Catch Clásico',
    profile: {
      id: 'gm_preset_reginald',
      name: 'Reginald Ashford',
      alias: 'El Duque del Cuadrilátero',
      age: 54,
      gender: 'M',
      nationality: 'UK',
      origin: 'ejecutivo_tv',
      managementStyle: 'diplomatico',
      bio: 'Promotor londinense de impecable etiqueta y mano firme en los despachos. Eleva el prestigio de cualquier cartelera con acuerdos internacionales de alto nivel.',
      accentColor: '#991B1B',
      portraitUrl: '/src/assets/images/gm_uk_aristocrat_1797988407746.webp',
      renderUrl: '/src/assets/gm_renders/full/gm_uk_aristocrat.webp',
      renderThumbUrl: '/src/assets/gm_renders/thumb/gm_uk_aristocrat.webp',
      avatar: {
        avatarId: 'gm_preset_reginald',
        faceShape: 'angular',
        skinTone: '#F1C7B1',
        maskType: 'none',
        hairStyle: 'slick',
        hairColor: '#E2E8F0',
        facialHair: 'none',
        eyewear: 'none',
        facePaint: 'none',
        scar: 'none',
        gearStyle: 'suit_tie',
        secondaryColor: '#F59E0B',
      },
      attributes: { negotiation: 7, booking: 4, finance: 6, lockerRoom: 3, diplomacy: 6 },
      reputation: 54,
      careerShowsBooked: 0,
      careerTitlesAwarded: 0,
      bestShowRating: 0,
    },
  },
  {
    presetId: 'preset_ca_estratega',
    headline: 'Ejecutiva Canadiense · Talento y Alianzas',
    profile: {
      id: 'gm_preset_claire',
      name: 'Claire Moreau',
      alias: 'La Estratega del Norte',
      age: 35,
      gender: 'F',
      nationality: 'CA',
      origin: 'promotor_indie',
      managementStyle: 'visionario',
      bio: 'Directora moderna formada en Toronto y Montreal. Equilibra la disciplina financiera con el desarrollo de futuras estrellas técnicas.',
      accentColor: '#38BDF8',
      portraitUrl: '/src/assets/images/gm_ca_strategist_f_1797988408102.webp',
      renderUrl: '/src/assets/gm_renders/full/gm_ca_strategist_f.webp',
      renderThumbUrl: '/src/assets/gm_renders/thumb/gm_ca_strategist_f.webp',
      avatar: {
        avatarId: 'gm_preset_claire',
        faceShape: 'oval',
        skinTone: '#F5D0B5',
        maskType: 'none',
        hairStyle: 'short',
        hairColor: '#FACC15',
        facialHair: 'none',
        eyewear: 'none',
        facePaint: 'none',
        scar: 'none',
        gearStyle: 'blazer',
        secondaryColor: '#38BDF8',
      },
      attributes: { negotiation: 6, booking: 5, finance: 6, lockerRoom: 4, diplomacy: 5 },
      reputation: 53,
      careerShowsBooked: 0,
      careerTitlesAwarded: 0,
      bestShowRating: 0,
    },
  },
  {
    presetId: 'preset_jp_directora',
    headline: 'Ejecutiva de Tokio · Precisión y Prestigio',
    profile: {
      id: 'gm_preset_akemi',
      name: 'Akemi Takahashi',
      alias: 'La Mente del Strong Style',
      age: 38,
      gender: 'F',
      nationality: 'JP',
      origin: 'estratega_dojo',
      managementStyle: 'disciplinado',
      bio: 'Analista y dirigente formada entre Osaka y Tokio. Combina rigor táctico, respeto absoluto al ring y relaciones diplomáticas sólidas.',
      accentColor: '#DC2626',
      portraitUrl: '/src/assets/images/gm_jp_exec_f_1797988407309.webp',
      renderUrl: '/src/assets/gm_renders/full/gm_jp_exec_f.webp',
      renderThumbUrl: '/src/assets/gm_renders/thumb/gm_jp_exec_f.webp',
      avatar: {
        avatarId: 'gm_preset_akemi',
        faceShape: 'oval',
        skinTone: '#F5D0B5',
        maskType: 'none',
        hairStyle: 'long',
        hairColor: '#18181B',
        facialHair: 'none',
        eyewear: 'glasses',
        facePaint: 'none',
        scar: 'none',
        gearStyle: 'coach_jacket',
        secondaryColor: '#DC2626',
      },
      attributes: { negotiation: 5, booking: 6, finance: 4, lockerRoom: 5, diplomacy: 6 },
      reputation: 54,
      careerShowsBooked: 0,
      careerTitlesAwarded: 0,
      bestShowRating: 0,
    },
  },
  {
    presetId: 'preset_mx_enmascarada',
    headline: 'Ex-Gladiadora Enmascarada · Mística y Carisma',
    profile: {
      id: 'gm_preset_aguila_gm',
      name: 'Dama Esmeralda',
      alias: 'La Sombra del Despacho',
      age: 34,
      gender: 'F',
      nationality: 'MX',
      origin: 'ex_luchador',
      managementStyle: 'visionario',
      bio: 'Leyenda enmascarada que pasó del evento estelar a la presidencia creativa. Defiende la tradición aérea y la lealtad del vestidor.',
      accentColor: '#10B981',
      portraitUrl: '/src/assets/images/gm_mx_masked_f_1797988410817.webp',
      renderUrl: '/src/assets/gm_renders/full/gm_mx_masked_f.webp',
      renderThumbUrl: '/src/assets/gm_renders/thumb/gm_mx_masked_f.webp',
      avatar: {
        avatarId: 'gm_preset_aguila_gm',
        faceShape: 'oval',
        skinTone: '#C98E63',
        maskType: 'esmeralda',
        hairStyle: 'ponytail',
        hairColor: '#451A03',
        facialHair: 'none',
        eyewear: 'none',
        facePaint: 'none',
        scar: 'none',
        gearStyle: 'blazer',
        secondaryColor: '#10B981',
      },
      attributes: { negotiation: 4, booking: 7, finance: 3, lockerRoom: 7, diplomacy: 5 },
      reputation: 54,
      careerShowsBooked: 0,
      careerTitlesAwarded: 0,
      bestShowRating: 0,
    },
  },
];

export function resolveGmRenderUrl(
  gm: Pick<GmProfile | RivalGmProfile, 'id' | 'gender' | 'nationality' | 'portraitUrl' | 'renderUrl' | 'renderThumbUrl' | 'avatar'>,
  size: 'full' | 'thumb' = 'full'
): string {
  if (size === 'thumb' && gm.renderThumbUrl) return gm.renderThumbUrl;
  if (size === 'full' && gm.renderUrl) return gm.renderUrl;
  if (gm.renderUrl) return gm.renderUrl;

  const byPortrait = findGmEntryByPortraitOrRender(gm.portraitUrl, gm.renderUrl);
  if (byPortrait) return size === 'thumb' ? byPortrait.renderThumbUrl : byPortrait.renderUrl;

  const isMasked = gm.avatar?.maskType && gm.avatar.maskType !== 'none';
  if (isMasked) {
    const masked =
      GM_PORTRAIT_LIBRARY.find((e) => e.masked && e.gender === gm.gender) ??
      GM_PORTRAIT_LIBRARY.find((e) => e.masked);
    if (masked) return size === 'thumb' ? masked.renderThumbUrl : masked.renderUrl;
  }

  const exact = GM_PORTRAIT_LIBRARY.find(
    (entry) => entry.gender === gm.gender && entry.regions.includes(gm.nationality) && !entry.masked
  );
  if (exact) return size === 'thumb' ? exact.renderThumbUrl : exact.renderUrl;

  const byGender = GM_PORTRAIT_LIBRARY.find(
    (entry) => entry.gender === gm.gender && !entry.masked
  );
  if (byGender) return size === 'thumb' ? byGender.renderThumbUrl : byGender.renderUrl;

  return size === 'thumb'
    ? GM_PORTRAIT_LIBRARY[0].renderThumbUrl
    : GM_PORTRAIT_LIBRARY[0].renderUrl;
}

export function resolveGmPortraitUrl(
  gm: Pick<GmProfile | RivalGmProfile, 'id' | 'gender' | 'nationality' | 'portraitUrl' | 'avatar'>
): string {
  if (gm.portraitUrl) return gm.portraitUrl;

  const isMasked = gm.avatar?.maskType && gm.avatar.maskType !== 'none';
  if (isMasked) {
    const masked =
      GM_PORTRAIT_LIBRARY.find((entry) => entry.masked && entry.gender === gm.gender) ??
      GM_PORTRAIT_LIBRARY.find((entry) => entry.masked);
    if (masked) return masked.url;
  }

  const exact = GM_PORTRAIT_LIBRARY.find(
    (entry) => entry.gender === gm.gender && entry.regions.includes(gm.nationality) && !entry.masked
  );
  if (exact) return exact.url;

  const byGender = GM_PORTRAIT_LIBRARY.find(
    (entry) => entry.gender === gm.gender && !entry.masked
  );
  if (byGender) return byGender.url;

  return GM_PORTRAIT_LIBRARY[0].url;
}

export function createPresetPlayerGm(
  overrides: Partial<Omit<GmProfile, 'avatar' | 'attributes'>> & {
    avatar?: Partial<WrestlerAvatarSpec>;
    attributes?: Partial<GmAttributes>;
  } = {}
): GmProfile {
  const defaultPreset = PLAYER_GM_PRESETS[0].profile;
  const originId: GmOriginId = overrides.origin ?? defaultPreset.origin;
  const originCfg = GM_ORIGINS.find((o) => o.id === originId) ?? GM_ORIGINS[1];
  const mergedAvatar: WrestlerAvatarSpec = {
    ...DEFAULT_PLAYER_GM_AVATAR,
    ...overrides.avatar,
  };
  const resolvedGender = overrides.gender ?? defaultPreset.gender;
  const resolvedNationality = overrides.nationality ?? defaultPreset.nationality;
  const resolvedId = overrides.id ?? 'gm_player';

  const resolvedPortraitUrl =
    overrides.portraitUrl ??
    resolveGmPortraitUrl({
      id: resolvedId,
      gender: resolvedGender,
      nationality: resolvedNationality,
      avatar: mergedAvatar,
    });
  const matchingEntry = findGmEntryByPortraitOrRender(resolvedPortraitUrl, overrides.renderUrl);

  return {
    id: resolvedId,
    name: overrides.name ?? defaultPreset.name,
    alias: overrides.alias ?? defaultPreset.alias,
    age: overrides.age ?? defaultPreset.age,
    gender: resolvedGender,
    nationality: resolvedNationality,
    origin: originId,
    managementStyle: overrides.managementStyle ?? defaultPreset.managementStyle,
    bio: overrides.bio ?? defaultPreset.bio,
    accentColor: overrides.accentColor ?? defaultPreset.accentColor,
    portraitUrl: resolvedPortraitUrl,
    renderUrl: overrides.renderUrl ?? matchingEntry?.renderUrl ?? resolveGmRenderUrl({
      id: resolvedId,
      gender: resolvedGender,
      nationality: resolvedNationality,
      portraitUrl: resolvedPortraitUrl,
      avatar: mergedAvatar,
    }, 'full'),
    renderThumbUrl: overrides.renderThumbUrl ?? matchingEntry?.renderThumbUrl ?? resolveGmRenderUrl({
      id: resolvedId,
      gender: resolvedGender,
      nationality: resolvedNationality,
      portraitUrl: resolvedPortraitUrl,
      avatar: mergedAvatar,
    }, 'thumb'),
    avatar: mergedAvatar,
    attributes: {
      ...originCfg.baseAttributes,
      ...overrides.attributes,
    },
    reputation: overrides.reputation ?? 52,
    careerShowsBooked: overrides.careerShowsBooked ?? 0,
    careerTitlesAwarded: overrides.careerTitlesAwarded ?? 0,
    bestShowRating: overrides.bestShowRating ?? 0,
    ...(overrides.promoterSpecialty !== undefined ? { promoterSpecialty: overrides.promoterSpecialty } : {}),
    ...(overrides.negotiationStyle !== undefined ? { negotiationStyle: overrides.negotiationStyle } : {}),
    ...(overrides.lockerRoomApproach !== undefined ? { lockerRoomApproach: overrides.lockerRoomApproach } : {}),
    ...(overrides.managementCapacity !== undefined ? { managementCapacity: overrides.managementCapacity } : {}),
  };
}

export const OFFICIAL_RIVAL_GMS: Record<string, RivalGmProfile> = {
  us_apex: {
    id: 'gm_us_apex',
    companyId: 'us_apex',
    name: 'Arthur Sterling',
    alias: 'El Arquitecto del Prime Time',
    age: 58,
    gender: 'M',
    nationality: 'US',
    origin: 'ejecutivo_tv',
    managementStyle: 'negociador',
    bio: 'Desde las torres corporativas de Nueva York dirige la hegemonía global de AWW fundada en 1984. Negocia con frialdad absoluta cada derecho televisivo y protege sus cinco campeonatos mundiales como activos estratégicos.',
    accentColor: '#E5A93C',
    portraitUrl: '/src/assets/images/gm_uk_aristocrat_1797988407746.webp',
    renderUrl: '/src/assets/gm_renders/full/gm_uk_aristocrat.webp',
    renderThumbUrl: '/src/assets/gm_renders/thumb/gm_uk_aristocrat.webp',
    preferredFocus: 'espectaculo',
    avatar: {
      avatarId: 'gm_us_apex',
      faceShape: 'square',
      skinTone: '#F5D0B5',
      maskType: 'none',
      hairStyle: 'slick',
      hairColor: '#E2E8F0',
      facialHair: 'none',
      eyewear: 'none',
      facePaint: 'none',
      scar: 'none',
      gearStyle: 'tuxedo',
      secondaryColor: '#F59E0B',
    },
    attributes: { negotiation: 9, booking: 7, finance: 9, lockerRoom: 5, diplomacy: 5 },
  },
  us_pacific: {
    id: 'gm_us_pacific',
    companyId: 'us_pacific',
    name: 'Elena Vasquez',
    alias: 'La Productora de Hollywood',
    age: 36,
    gender: 'F',
    nationality: 'US',
    origin: 'ejecutivo_tv',
    managementStyle: 'visionario',
    bio: 'Arquitecta del ascenso televisivo de PEW en Los Ángeles desde 2018. Combina producción de alto calibre con libertad creativa para competir frente a Nueva York por los mejores agentes libres.',
    accentColor: '#38BDF8',
    portraitUrl: '/src/assets/images/gm_director_female_us_1797540363632.webp',
    preferredFocus: 'tecnica',
    avatar: {
      avatarId: 'gm_us_pacific',
      faceShape: 'oval',
      skinTone: '#F1C7B1',
      maskType: 'none',
      hairStyle: 'wavy',
      hairColor: '#451A03',
      facialHair: 'none',
      eyewear: 'none',
      facePaint: 'none',
      scar: 'none',
      gearStyle: 'blazer',
      secondaryColor: '#38BDF8',
    },
    attributes: { negotiation: 7, booking: 8, finance: 8, lockerRoom: 7, diplomacy: 8 },
  },
  us_ironclad: {
    id: 'gm_us_ironclad',
    companyId: 'us_ironclad',
    name: "Declan O'Rourke",
    alias: 'El Carnicero de Chicago',
    age: 45,
    gender: 'M',
    nationality: 'US',
    origin: 'ex_luchador',
    managementStyle: 'provocador',
    bio: 'Excampeón callejero que levantó Ironclad Syndicate en Chicago en 2012 a base de estipulaciones extremas y público feroz. Desprecia los protocolos corporativos y respeta únicamente a quien resiste la batalla.',
    accentColor: '#DC2626',
    portraitUrl: '/src/assets/images/gm_brawler_boss_us_1797540365250.webp',
    preferredFocus: 'caos',
    avatar: {
      avatarId: 'gm_us_ironclad',
      faceShape: 'broad',
      skinTone: '#F5D0B5',
      maskType: 'none',
      hairStyle: 'bald',
      hairColor: '#18181B',
      facialHair: 'full_beard',
      eyewear: 'none',
      facePaint: 'none',
      scar: 'brow',
      gearStyle: 'jacket',
      secondaryColor: '#DC2626',
    },
    attributes: { negotiation: 5, booking: 7, finance: 5, lockerRoom: 8, diplomacy: 4 },
  },
  us_lonestar: {
    id: 'gm_us_lonestar',
    companyId: 'us_lonestar',
    name: 'Travis Mercer',
    alias: 'El Capataz de Dallas',
    age: 56,
    gender: 'M',
    nationality: 'US',
    origin: 'promotor_indie',
    managementStyle: 'disciplinado',
    bio: 'Veterano promotor texano que fundó Lone Star Pro en Dallas en 2008 como cantera de pesos pesados y lucha territorial clásica. Exige respeto a la vieja escuela y construye estrellas desde abajo.',
    accentColor: '#EA580C',
    portraitUrl: '/src/assets/images/gm_brawler_boss_us_1797540365250.webp',
    preferredFocus: 'caos',
    avatar: {
      avatarId: 'gm_us_lonestar',
      faceShape: 'square',
      skinTone: '#F5D0B5',
      maskType: 'none',
      hairStyle: 'long',
      hairColor: '#E2E8F0',
      facialHair: 'full_beard',
      eyewear: 'none',
      facePaint: 'none',
      scar: 'none',
      gearStyle: 'jacket',
      secondaryColor: '#F97316',
    },
    attributes: { negotiation: 6, booking: 6, finance: 6, lockerRoom: 7, diplomacy: 6 },
  },
  mx_consejo: {
    id: 'gm_mx_consejo',
    companyId: 'mx_consejo',
    name: 'Don Aurelio Castellanos',
    alias: 'El Guardián de la Catedral',
    age: 61,
    gender: 'M',
    nationality: 'MX',
    origin: 'estratega_dojo',
    managementStyle: 'diplomatico',
    bio: 'Heredero de la promotora más longeva de la Ciudad de México, fundada en 1953. Custodia la mística de las máscaras, el llaveo clásico y las alianzas solemnes entre empresas de prestigio.',
    accentColor: '#10B981',
    portraitUrl: '/src/assets/images/gm_promoter_mx_veteran_1797540364405.webp',
    preferredFocus: 'tecnica',
    avatar: {
      avatarId: 'gm_mx_consejo',
      faceShape: 'angular',
      skinTone: '#E4B48C',
      maskType: 'none',
      hairStyle: 'slick',
      hairColor: '#E2E8F0',
      facialHair: 'mustache',
      eyewear: 'none',
      facePaint: 'none',
      scar: 'none',
      gearStyle: 'suit_tie',
      secondaryColor: '#10B981',
    },
    attributes: { negotiation: 6, booking: 8, finance: 7, lockerRoom: 8, diplomacy: 9 },
  },
  mx_vertigo: {
    id: 'gm_mx_vertigo',
    companyId: 'mx_vertigo',
    name: 'Camila Ibarra',
    alias: 'La Joya de Occidente',
    age: 33,
    gender: 'F',
    nationality: 'MX',
    origin: 'genio_taquilla',
    managementStyle: 'espectaculo',
    bio: 'Directora creativa tapatía al frente de Vértigo Internacional en Guadalajara (1998). Impulsó la lucha aérea de alto impacto hacia la televisión continental con producciones vibrantes y contratos ágiles.',
    accentColor: '#38BDF8',
    portraitUrl: '/src/assets/images/gm_director_female_mx_1797540365664.webp',
    preferredFocus: 'espectaculo',
    avatar: {
      avatarId: 'gm_mx_vertigo',
      faceShape: 'oval',
      skinTone: '#C98E63',
      maskType: 'none',
      hairStyle: 'ponytail',
      hairColor: '#18181B',
      facialHair: 'none',
      eyewear: 'none',
      facePaint: 'none',
      scar: 'none',
      gearStyle: 'blazer',
      secondaryColor: '#F59E0B',
    },
    attributes: { negotiation: 6, booking: 8, finance: 7, lockerRoom: 7, diplomacy: 7 },
  },
  mx_furia: {
    id: 'gm_mx_furia',
    companyId: 'mx_furia',
    name: 'Soberano Negro',
    alias: 'El Padrino de la Frontera',
    age: 43,
    gender: 'M',
    nationality: 'MX',
    origin: 'ex_luchador',
    managementStyle: 'provocador',
    bio: 'Enigmático promotor enmascarado de Tijuana que dirige Furia Fronteriza desde 2014. Convierte cada choque fronterizo en guerra sin cuartel y exige coraje real antes de sentarse a negociar.',
    accentColor: '#F59E0B',
    portraitUrl: '/src/assets/images/gm_masked_executive_mx_1797540362873.webp',
    preferredFocus: 'caos',
    avatar: {
      avatarId: 'gm_mx_furia',
      faceShape: 'broad',
      skinTone: '#C98E63',
      maskType: 'azteca',
      hairStyle: 'short',
      hairColor: '#18181B',
      facialHair: 'none',
      eyewear: 'none',
      facePaint: 'none',
      scar: 'none',
      gearStyle: 'suit_tie',
      secondaryColor: '#F59E0B',
    },
    attributes: { negotiation: 6, booking: 7, finance: 5, lockerRoom: 6, diplomacy: 4 },
  },
  jp_nippon: {
    id: 'gm_jp_nippon',
    companyId: 'jp_nippon',
    name: 'Takeshi Morimoto',
    alias: 'El Patriarca del Strong Style',
    age: 63,
    gender: 'M',
    nationality: 'JP',
    origin: 'estratega_dojo',
    managementStyle: 'disciplinado',
    bio: 'Leyenda viviente del dojo de Tokio que preside Nippon Pro Spirit, estandarte japonés desde 1972. Respeta el espíritu de combate, las giras de intercambio serio y la jerarquía dentro del ring.',
    accentColor: '#3B82F6',
    portraitUrl: '/src/assets/images/gm_dojo_master_jp_1797540364638.webp',
    preferredFocus: 'tecnica',
    avatar: {
      avatarId: 'gm_jp_nippon',
      faceShape: 'angular',
      skinTone: '#F5D0B5',
      maskType: 'none',
      hairStyle: 'short',
      hairColor: '#E2E8F0',
      facialHair: 'mustache',
      eyewear: 'none',
      facePaint: 'none',
      scar: 'none',
      gearStyle: 'tuxedo',
      secondaryColor: '#3B82F6',
    },
    attributes: { negotiation: 7, booking: 9, finance: 7, lockerRoom: 8, diplomacy: 7 },
  },
  jp_osaka: {
    id: 'gm_jp_osaka',
    companyId: 'jp_osaka',
    name: 'Daichi Sakamoto',
    alias: 'El Maestro de Kansai',
    age: 48,
    gender: 'M',
    nationality: 'JP',
    origin: 'estratega_dojo',
    managementStyle: 'visionario',
    bio: 'Director de cantera en Osaka desde la fundación de Osaka Dragon Gate en 2004. Forja talentos veloces, apuesta por divisiones ligeras eléctricas y promueve intercambios internacionales.',
    accentColor: '#14B8A6',
    portraitUrl: '/src/assets/images/gm_dojo_master_jp_1797540364638.webp',
    preferredFocus: 'tecnica',
    avatar: {
      avatarId: 'gm_jp_osaka',
      faceShape: 'oval',
      skinTone: '#F5D0B5',
      maskType: 'none',
      hairStyle: 'short',
      hairColor: '#18181B',
      facialHair: 'none',
      eyewear: 'glasses',
      facePaint: 'none',
      scar: 'none',
      gearStyle: 'coach_jacket',
      secondaryColor: '#14B8A6',
    },
    attributes: { negotiation: 6, booking: 8, finance: 6, lockerRoom: 8, diplomacy: 8 },
  },
  uk_britannia: {
    id: 'gm_uk_britannia',
    companyId: 'uk_britannia',
    name: 'Sir Cedric Kensington',
    alias: 'El Canciller del Támesis',
    age: 60,
    gender: 'M',
    nationality: 'UK',
    origin: 'ejecutivo_tv',
    managementStyle: 'diplomatico',
    bio: 'Estratega londinense al mando de Britannia Crown Wrestling, institución británica fundada en 1966. Combina modales aristocráticos con rigor táctico para preservar el catch clásico europeo.',
    accentColor: '#B91C1C',
    portraitUrl: '/src/assets/images/gm_promoter_mx_veteran_1797540364405.webp',
    preferredFocus: 'tecnica',
    avatar: {
      avatarId: 'gm_uk_britannia',
      faceShape: 'angular',
      skinTone: '#F1C7B1',
      maskType: 'none',
      hairStyle: 'slick',
      hairColor: '#E2E8F0',
      facialHair: 'mustache',
      eyewear: 'none',
      facePaint: 'none',
      scar: 'none',
      gearStyle: 'tuxedo',
      secondaryColor: '#B91C1C',
    },
    attributes: { negotiation: 8, booking: 7, finance: 7, lockerRoom: 6, diplomacy: 8 },
  },
  ca_maple: {
    id: 'gm_ca_maple',
    companyId: 'ca_maple',
    name: 'Liam MacAllister',
    alias: 'El Ingeniero de Ontario',
    age: 41,
    gender: 'M',
    nationality: 'CA',
    origin: 'ex_luchador',
    managementStyle: 'disciplinado',
    bio: 'Excampeón técnico de Toronto que encabeza Maple Leaf Grappling, legado canadiense nacido en 1978. Defiende la pureza de las sumisiones, el trato leal al talento y la diplomacia deportiva.',
    accentColor: '#EF4444',
    portraitUrl: '/src/assets/images/gm_dojo_master_jp_1797540364638.webp',
    preferredFocus: 'tecnica',
    avatar: {
      avatarId: 'gm_ca_maple',
      faceShape: 'square',
      skinTone: '#F5D0B5',
      maskType: 'none',
      hairStyle: 'short',
      hairColor: '#451A03',
      facialHair: 'goatee',
      eyewear: 'none',
      facePaint: 'none',
      scar: 'none',
      gearStyle: 'blazer',
      secondaryColor: '#EF4444',
    },
    attributes: { negotiation: 6, booking: 7, finance: 6, lockerRoom: 8, diplomacy: 8 },
  },
};

export function generateInterimGmForCompany(params: {
  companyId: string;
  companyName: string;
  country: CountryCode;
  accentColor: string;
  focus?: BrandFocus;
  seedOffset?: number;
}): RivalGmProfile {
  const poolProfiles: Record<
    CountryCode,
    { name: string; alias: string; gender: Gender; age: number; portraitUrl: string; style: GmManagementStyle }[]
  > = {
    MX: [
      {
        name: 'Sebastián Mendoza',
        alias: 'El Comisionado',
        gender: 'M',
        age: 46,
        portraitUrl: '/src/assets/images/gm_promoter_mx_veteran_1797540364405.webp',
        style: 'diplomatico',
      },
      {
        name: 'Lucía Castellanos',
        alias: 'La Directora Ejecutiva',
        gender: 'F',
        age: 34,
        portraitUrl: '/src/assets/images/gm_director_female_mx_1797540365664.webp',
        style: 'espectaculo',
      },
      {
        name: 'Centauro Dorado',
        alias: 'Voz de la Arena',
        gender: 'M',
        age: 42,
        portraitUrl: '/src/assets/images/gm_masked_executive_mx_1797540362873.webp',
        style: 'visionario',
      },
    ],
    US: [
      {
        name: 'Derrick Holloway',
        alias: 'El Negociador de Red',
        gender: 'M',
        age: 49,
        portraitUrl: '/src/assets/images/gm_promoter_mx_veteran_1797540364405.webp',
        style: 'negociador',
      },
      {
        name: 'Natalie Brooks',
        alias: 'La Productora Ejecutiva',
        gender: 'F',
        age: 37,
        portraitUrl: '/src/assets/images/gm_director_female_us_1797540363632.webp',
        style: 'visionario',
      },
      {
        name: 'Grant Donovan',
        alias: 'El Promotor del Ring',
        gender: 'M',
        age: 44,
        portraitUrl: '/src/assets/images/gm_brawler_boss_us_1797540365250.webp',
        style: 'espectaculo',
      },
    ],
    JP: [
      {
        name: 'Masaru Kurosawa',
        alias: 'El Director del Dojo',
        gender: 'M',
        age: 50,
        portraitUrl: '/src/assets/images/gm_dojo_master_jp_1797540364638.webp',
        style: 'disciplinado',
      },
      {
        name: 'Ryohei Sato',
        alias: 'Guardián del Puroresu',
        gender: 'M',
        age: 57,
        portraitUrl: '/src/assets/images/gm_dojo_master_jp_1797540364638.webp',
        style: 'diplomatico',
      },
    ],
    UK: [
      {
        name: 'Arthur Pendelton',
        alias: 'El Comisionado de Londres',
        gender: 'M',
        age: 53,
        portraitUrl: '/src/assets/images/gm_promoter_mx_veteran_1797540364405.webp',
        style: 'diplomatico',
      },
      {
        name: 'Beatrice Langford',
        alias: 'La Estratega Real',
        gender: 'F',
        age: 38,
        portraitUrl: '/src/assets/images/gm_director_female_us_1797540363632.webp',
        style: 'negociador',
      },
    ],
    CA: [
      {
        name: 'Étienne Tremblay',
        alias: 'El Maestro de Quebec',
        gender: 'M',
        age: 43,
        portraitUrl: '/src/assets/images/gm_dojo_master_jp_1797540364638.webp',
        style: 'disciplinado',
      },
      {
        name: 'Claire Moreau',
        alias: 'La Arquitecta del Norte',
        gender: 'F',
        age: 36,
        portraitUrl: '/src/assets/images/gm_director_female_us_1797540363632.webp',
        style: 'visionario',
      },
    ],
  };

  const list = poolProfiles[params.country] ?? poolProfiles.US;
  const pick = list[(params.seedOffset ?? params.companyName.length) % list.length];
  return {
    id: `gm_${params.companyId}_interim`,
    companyId: params.companyId,
    name: pick.name,
    alias: pick.alias,
    age: pick.age,
    gender: pick.gender,
    nationality: params.country,
    origin: 'promotor_indie',
    managementStyle: pick.style,
    bio: `Directivo designado por la junta de ${params.companyName} para liderar su estrategia deportiva, contratos y proyección internacional.`,
    accentColor: params.accentColor,
    portraitUrl: pick.portraitUrl,
    preferredFocus: params.focus ?? 'tecnica',
    avatar: {
      avatarId: `gm_int_${params.companyId}`,
      faceShape: pick.gender === 'F' ? 'oval' : 'square',
      skinTone: params.country === 'MX' ? '#E4B48C' : '#F5D0B5',
      maskType: 'none',
      hairStyle: pick.gender === 'F' ? 'wavy' : 'slick',
      hairColor: '#18181B',
      facialHair: pick.gender === 'M' ? 'stubble' : 'none',
      eyewear: 'glasses',
      facePaint: 'none',
      scar: 'none',
      gearStyle: pick.gender === 'F' ? 'blazer' : 'suit_tie',
      secondaryColor: params.accentColor,
    },
    attributes: { negotiation: 6, booking: 6, finance: 6, lockerRoom: 6, diplomacy: 6 },
  };
}

export function resolveRivalGm(
  league: Pick<RivalPromotion, 'id' | 'name' | 'country' | 'accentColor' | 'gm' | 'philosophy'>
): RivalGmProfile {
  const official = OFFICIAL_RIVAL_GMS[league.id];
  if (league.gm) {
    const portraitUrl = league.gm.portraitUrl ?? official?.portraitUrl ?? resolveGmPortraitUrl(league.gm);
    const renderUrl = league.gm.renderUrl ?? official?.renderUrl ?? resolveGmRenderUrl({ ...league.gm, portraitUrl }, 'full');
    const renderThumbUrl = league.gm.renderThumbUrl ?? official?.renderThumbUrl ?? resolveGmRenderUrl({ ...league.gm, portraitUrl }, 'thumb');
    if (
      portraitUrl === league.gm.portraitUrl &&
      renderUrl === league.gm.renderUrl &&
      renderThumbUrl === league.gm.renderThumbUrl
    ) {
      return league.gm;
    }
    return { ...league.gm, portraitUrl, renderUrl, renderThumbUrl };
  }
  if (official) return official;
  const focus: BrandFocus =
    league.philosophy === 'Caos Hardcore'
      ? 'caos'
      : league.philosophy === 'Espectáculo y Ratings' || league.philosophy === 'Hegemonía Global'
      ? 'espectaculo'
      : 'tecnica';
  return generateInterimGmForCompany({
    companyId: league.id,
    companyName: league.name,
    country: league.country,
    accentColor: league.accentColor,
    focus,
  });
}

export function inferBrandFocusFromPromotion(
  league: Pick<RivalPromotion, 'philosophy' | 'gm'>
): BrandFocus {
  if (league.gm?.preferredFocus) return league.gm.preferredFocus;
  if (league.philosophy === 'Caos Hardcore') return 'caos';
  if (league.philosophy === 'Espectáculo y Ratings' || league.philosophy === 'Hegemonía Global') {
    return 'espectaculo';
  }
  return 'tecnica';
}

export function buildCompanyCodeFromBrand(brand: Pick<BrandConfig, 'shortCode' | 'name'>): string {
  return brand.shortCode || brand.name.slice(0, 3).toUpperCase();
}
