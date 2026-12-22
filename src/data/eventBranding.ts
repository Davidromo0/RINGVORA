import type {
  CountryCode,
  SpecialShowType,
  ThemedShowId,
  TournamentFormat,
} from '../types/game';

export type EventBrandKey =
  | 'magno_evento'
  | 'aniversario'
  | 'ppv'
  | 'gira_internacional'
  | 'king_of_the_ring'
  | 'royal_rumble'
  | 'jaula_de_acero'
  | 'choque_aereo'
  | 'noche_hardcore'
  | 'noche_de_campeones'
  | 'clasico_tecnico'
  | 'retorno_de_leyendas'
  | 'tag_team'
  | 'eliminatoria'
  | 'round_robin'
  | 'semanal';

export type EventIconName =
  | 'crown'
  | 'flame'
  | 'globe'
  | 'trophy'
  | 'shield'
  | 'plane'
  | 'award'
  | 'target'
  | 'star'
  | 'users'
  | 'swords'
  | 'compass'
  | 'tv'
  | 'sparkles';

export type EventAnimationPreset =
  | 'imperial_rise'
  | 'jubilee_shimmer'
  | 'bolt_slam'
  | 'royal_crown'
  | 'ember_surge'
  | 'orbital_glide'
  | 'cage_lock'
  | 'aerial_sweep'
  | 'shockwave'
  | 'champion_glint'
  | 'precision_iris'
  | 'spotlight_fade';

export type EventParticleTone =
  | 'gold'
  | 'crimson'
  | 'emerald'
  | 'sky'
  | 'amber'
  | 'silver';

export type EventEmblemShape =
  | 'shield'
  | 'octagon'
  | 'diamond'
  | 'circle'
  | 'hexagon';

export interface EventBrandSpec {
  key: EventBrandKey;
  name: string;
  shortLabel: string;
  kicker: string;
  tagline: string;
  primaryHex: string;
  secondaryHex: string;
  glowRgba: string;
  accentTextClass: string;
  borderClass: string;
  activeCardClass: string;
  surfaceGradientClass: string;
  logoImagePath?: string;
  iconName: EventIconName;
  emblemShape: EventEmblemShape;
  animationPreset: EventAnimationPreset;
  animationClass: string;
  particleTone: EventParticleTone;
  soundCue: 'title_change' | 'crowd_huge' | 'crowd_big' | 'main_event';
  stingerDurationMs: number;
}

export interface CountryTourAccent {
  country: CountryCode;
  code: string;
  label: string;
  accentHex: string;
  secondaryHex: string;
}

export const COUNTRY_TOUR_ACCENTS: Record<CountryCode, CountryTourAccent> = {
  JP: {
    country: 'JP',
    code: 'JP',
    label: 'Japón',
    accentHex: '#EF4444',
    secondaryHex: '#F8FAFC',
  },
  MX: {
    country: 'MX',
    code: 'MX',
    label: 'México',
    accentHex: '#10B981',
    secondaryHex: '#EF4444',
  },
  US: {
    country: 'US',
    code: 'US',
    label: 'EE. UU.',
    accentHex: '#38BDF8',
    secondaryHex: '#EF4444',
  },
  UK: {
    country: 'UK',
    code: 'UK',
    label: 'Reino Unido',
    accentHex: '#60A5FA',
    secondaryHex: '#F43F5E',
  },
  CA: {
    country: 'CA',
    code: 'CA',
    label: 'Canadá',
    accentHex: '#F43F5E',
    secondaryHex: '#E2E8F0',
  },
};

export const EVENT_BRANDS: Record<EventBrandKey, EventBrandSpec> = {
  magno_evento: {
    key: 'magno_evento',
    name: 'Cumbre Eterna',
    shortLabel: 'Cumbre Eterna',
    kicker: 'Magno Evento de Final de Temporada',
    tagline: 'Donde las leyendas reclaman la inmortalidad.',
    primaryHex: '#E5A93C',
    secondaryHex: '#FEF08A',
    glowRgba: 'rgba(229, 169, 60, 0.45)',
    accentTextClass: 'text-[#E5A93C]',
    borderClass: 'border-[#E5A93C]/55',
    activeCardClass: 'bg-[#E5A93C]/14 border-[#E5A93C]',
    surfaceGradientClass: 'from-[#2A1E0A] via-[#141923] to-[#0B0E14]',
    logoImagePath: '/src/assets/images/event_cumbre_eterna_1797927391928.jpg',
    iconName: 'crown',
    emblemShape: 'shield',
    animationPreset: 'imperial_rise',
    animationClass: 'evt-anim-imperial-rise',
    particleTone: 'gold',
    soundCue: 'title_change',
    stingerDurationMs: 2800,
  },
  aniversario: {
    key: 'aniversario',
    name: 'Gala de Aniversario',
    shortLabel: 'Aniversario',
    kicker: 'Edición Histórica Conmemorativa',
    tagline: 'Un legado forjado en el cuadrilátero.',
    primaryHex: '#F59E0B',
    secondaryHex: '#BE123C',
    glowRgba: 'rgba(245, 158, 11, 0.4)',
    accentTextClass: 'text-amber-300',
    borderClass: 'border-amber-400/50',
    activeCardClass: 'bg-amber-500/14 border-amber-400',
    surfaceGradientClass: 'from-[#2A1118] via-[#141923] to-[#0B0E14]',
    logoImagePath: '/src/assets/images/event_gala_aniversario_1797927391190.jpg',
    iconName: 'star',
    emblemShape: 'octagon',
    animationPreset: 'jubilee_shimmer',
    animationClass: 'evt-anim-jubilee-shimmer',
    particleTone: 'gold',
    soundCue: 'crowd_huge',
    stingerDurationMs: 2500,
  },
  ppv: {
    key: 'ppv',
    name: 'Evento Especial PPV',
    shortLabel: 'PPV',
    kicker: 'Transmisión Estelar Mensual',
    tagline: 'Sin excusas. Todo se decide bajo las luces.',
    primaryHex: '#EF4444',
    secondaryHex: '#F59E0B',
    glowRgba: 'rgba(239, 68, 68, 0.4)',
    accentTextClass: 'text-rose-300',
    borderClass: 'border-rose-500/45',
    activeCardClass: 'bg-rose-500/14 border-rose-400',
    surfaceGradientClass: 'from-[#2A1014] via-[#141923] to-[#0B0E14]',
    logoImagePath: '/src/assets/images/event_ppv_arena_1797927393668.jpg',
    iconName: 'flame',
    emblemShape: 'shield',
    animationPreset: 'bolt_slam',
    animationClass: 'evt-anim-bolt-slam',
    particleTone: 'crimson',
    soundCue: 'crowd_big',
    stingerDurationMs: 2200,
  },
  gira_internacional: {
    key: 'gira_internacional',
    name: 'Gira Internacional',
    shortLabel: 'Gira Mundial',
    kicker: 'Conquista de Nuevas Arenas',
    tagline: 'Llevando la bandera de la promotora al mundo.',
    primaryHex: '#38BDF8',
    secondaryHex: '#E5A93C',
    glowRgba: 'rgba(56, 189, 248, 0.4)',
    accentTextClass: 'text-sky-300',
    borderClass: 'border-sky-400/45',
    activeCardClass: 'bg-sky-500/14 border-sky-400',
    surfaceGradientClass: 'from-[#0D1E30] via-[#141923] to-[#0B0E14]',
    logoImagePath: '/src/assets/images/event_gira_internacional_1797927395353.jpg',
    iconName: 'globe',
    emblemShape: 'circle',
    animationPreset: 'orbital_glide',
    animationClass: 'evt-anim-orbital-glide',
    particleTone: 'sky',
    soundCue: 'crowd_big',
    stingerDurationMs: 2400,
  },
  king_of_the_ring: {
    key: 'king_of_the_ring',
    name: 'Monarca del Ring',
    shortLabel: 'Monarca',
    kicker: 'Torneo Soberano de Eliminación',
    tagline: 'Solo un competidor ascenderá al trono.',
    primaryHex: '#E5A93C',
    secondaryHex: '#10B981',
    glowRgba: 'rgba(229, 169, 60, 0.42)',
    accentTextClass: 'text-[#E5A93C]',
    borderClass: 'border-[#E5A93C]/50',
    activeCardClass: 'bg-[#E5A93C]/14 border-[#E5A93C]',
    surfaceGradientClass: 'from-[#10231B] via-[#141923] to-[#0B0E14]',
    logoImagePath: '/src/assets/images/event_monarca_ring_1797927394269.jpg',
    iconName: 'crown',
    emblemShape: 'shield',
    animationPreset: 'royal_crown',
    animationClass: 'evt-anim-royal-crown',
    particleTone: 'emerald',
    soundCue: 'title_change',
    stingerDurationMs: 2500,
  },
  royal_rumble: {
    key: 'royal_rumble',
    name: 'Batalla Suprema',
    shortLabel: 'Batalla Suprema',
    kicker: 'Batalla de Supervivencia Estelar',
    tagline: 'Supera la tormenta y reclama tu lugar en la cima.',
    primaryHex: '#F97316',
    secondaryHex: '#DC2626',
    glowRgba: 'rgba(249, 115, 22, 0.44)',
    accentTextClass: 'text-orange-300',
    borderClass: 'border-rose-500/50',
    activeCardClass: 'bg-rose-500/14 border-orange-400',
    surfaceGradientClass: 'from-[#2D120D] via-[#141923] to-[#0B0E14]',
    logoImagePath: '/src/assets/images/event_batalla_suprema_1797927394084.jpg',
    iconName: 'flame',
    emblemShape: 'diamond',
    animationPreset: 'ember_surge',
    animationClass: 'evt-anim-ember-surge',
    particleTone: 'crimson',
    soundCue: 'crowd_huge',
    stingerDurationMs: 2600,
  },
  jaula_de_acero: {
    key: 'jaula_de_acero',
    name: 'Noche de Jaula de Acero',
    shortLabel: 'Jaula de Acero',
    kicker: 'Especial Temático Blindado',
    tagline: 'Sin escape. Solo hierro, honor y victoria.',
    primaryHex: '#F59E0B',
    secondaryHex: '#64748B',
    glowRgba: 'rgba(245, 158, 11, 0.35)',
    accentTextClass: 'text-amber-300',
    borderClass: 'border-amber-500/40',
    activeCardClass: 'bg-amber-500/12 border-amber-400',
    surfaceGradientClass: 'from-[#1F1C14] via-[#141923] to-[#0B0E14]',
    iconName: 'shield',
    emblemShape: 'octagon',
    animationPreset: 'cage_lock',
    animationClass: 'evt-anim-cage-lock',
    particleTone: 'amber',
    soundCue: 'main_event',
    stingerDurationMs: 2100,
  },
  choque_aereo: {
    key: 'choque_aereo',
    name: 'Choque Aéreo Internacional',
    shortLabel: 'Choque Aéreo',
    kicker: 'Especial Temático de Alto Vuelo',
    tagline: 'Velocidad extrema sin límites de gravedad.',
    primaryHex: '#38BDF8',
    secondaryHex: '#E0F2FE',
    glowRgba: 'rgba(56, 189, 248, 0.36)',
    accentTextClass: 'text-sky-300',
    borderClass: 'border-sky-400/40',
    activeCardClass: 'bg-sky-500/12 border-sky-400',
    surfaceGradientClass: 'from-[#0D1E2E] via-[#141923] to-[#0B0E14]',
    iconName: 'plane',
    emblemShape: 'diamond',
    animationPreset: 'aerial_sweep',
    animationClass: 'evt-anim-aerial-sweep',
    particleTone: 'sky',
    soundCue: 'crowd_big',
    stingerDurationMs: 2000,
  },
  noche_hardcore: {
    key: 'noche_hardcore',
    name: 'Noche Extrema Sin Reglas',
    shortLabel: 'Extrema',
    kicker: 'Especial Temático Sin Descalificación',
    tagline: 'Cuando se rompen las reglas, nace la leyenda.',
    primaryHex: '#EF4444',
    secondaryHex: '#7F1D1D',
    glowRgba: 'rgba(239, 68, 68, 0.38)',
    accentTextClass: 'text-red-300',
    borderClass: 'border-red-500/45',
    activeCardClass: 'bg-red-500/12 border-red-400',
    surfaceGradientClass: 'from-[#2A1012] via-[#141923] to-[#0B0E14]',
    iconName: 'swords',
    emblemShape: 'hexagon',
    animationPreset: 'shockwave',
    animationClass: 'evt-anim-shockwave',
    particleTone: 'crimson',
    soundCue: 'crowd_big',
    stingerDurationMs: 2100,
  },
  noche_de_campeones: {
    key: 'noche_de_campeones',
    name: 'Gala de Campeones',
    shortLabel: 'Campeones',
    kicker: 'Noche de Todo el Oro en Juego',
    tagline: 'Cada cinturón en la línea. Sin espacio para dudas.',
    primaryHex: '#E5A93C',
    secondaryHex: '#60A5FA',
    glowRgba: 'rgba(229, 169, 60, 0.38)',
    accentTextClass: 'text-[#E5A93C]',
    borderClass: 'border-[#E5A93C]/45',
    activeCardClass: 'bg-[#E5A93C]/12 border-[#E5A93C]',
    surfaceGradientClass: 'from-[#181D2B] via-[#141923] to-[#0B0E14]',
    iconName: 'award',
    emblemShape: 'shield',
    animationPreset: 'champion_glint',
    animationClass: 'evt-anim-champion-glint',
    particleTone: 'gold',
    soundCue: 'title_change',
    stingerDurationMs: 2200,
  },
  clasico_tecnico: {
    key: 'clasico_tecnico',
    name: 'Clásico de Lucha Técnica',
    shortLabel: 'Clásico Técnico',
    kicker: 'Homenaje al Llaveo y la Precisión',
    tagline: 'Maestría pura entre la lona y la estrategia.',
    primaryHex: '#10B981',
    secondaryHex: '#CBD5E1',
    glowRgba: 'rgba(16, 185, 129, 0.35)',
    accentTextClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/40',
    activeCardClass: 'bg-emerald-500/12 border-emerald-400',
    surfaceGradientClass: 'from-[#0E221B] via-[#141923] to-[#0B0E14]',
    iconName: 'compass',
    emblemShape: 'circle',
    animationPreset: 'precision_iris',
    animationClass: 'evt-anim-precision-iris',
    particleTone: 'emerald',
    soundCue: 'main_event',
    stingerDurationMs: 2100,
  },
  retorno_de_leyendas: {
    key: 'retorno_de_leyendas',
    name: 'Noche de Leyendas e Íconos',
    shortLabel: 'Leyendas',
    kicker: 'Gala de Honor y Nostalgia',
    tagline: 'Los gigantes del pasado iluminan el presente.',
    primaryHex: '#D97706',
    secondaryHex: '#FDE68A',
    glowRgba: 'rgba(217, 119, 6, 0.38)',
    accentTextClass: 'text-amber-200',
    borderClass: 'border-amber-500/40',
    activeCardClass: 'bg-amber-500/12 border-amber-300',
    surfaceGradientClass: 'from-[#241A10] via-[#141923] to-[#0B0E14]',
    iconName: 'sparkles',
    emblemShape: 'circle',
    animationPreset: 'spotlight_fade',
    animationClass: 'evt-anim-spotlight-fade',
    particleTone: 'gold',
    soundCue: 'crowd_big',
    stingerDurationMs: 2300,
  },
  tag_team: {
    key: 'tag_team',
    name: 'Torneo por Parejas',
    shortLabel: 'Copa Duplas',
    kicker: 'Certamen de Química y Relevos',
    tagline: 'Dos luchadores. Un solo destino dorado.',
    primaryHex: '#38BDF8',
    secondaryHex: '#E5A93C',
    glowRgba: 'rgba(56, 189, 248, 0.36)',
    accentTextClass: 'text-sky-300',
    borderClass: 'border-sky-400/40',
    activeCardClass: 'bg-sky-500/12 border-sky-400',
    surfaceGradientClass: 'from-[#101D2A] via-[#141923] to-[#0B0E14]',
    iconName: 'users',
    emblemShape: 'shield',
    animationPreset: 'precision_iris',
    animationClass: 'evt-anim-precision-iris',
    particleTone: 'sky',
    soundCue: 'main_event',
    stingerDurationMs: 2100,
  },
  eliminatoria: {
    key: 'eliminatoria',
    name: 'Torneo Eliminatorio',
    shortLabel: 'Eliminatoria',
    kicker: 'Llaves de Eliminación Directa',
    tagline: 'Un error termina el camino. Gana o queda fuera.',
    primaryHex: '#E5A93C',
    secondaryHex: '#94A3B8',
    glowRgba: 'rgba(229, 169, 60, 0.34)',
    accentTextClass: 'text-amber-300',
    borderClass: 'border-amber-400/40',
    activeCardClass: 'bg-amber-500/12 border-[#E5A93C]',
    surfaceGradientClass: 'from-[#1B1C22] via-[#141923] to-[#0B0E14]',
    iconName: 'trophy',
    emblemShape: 'hexagon',
    animationPreset: 'cage_lock',
    animationClass: 'evt-anim-cage-lock',
    particleTone: 'silver',
    soundCue: 'main_event',
    stingerDurationMs: 2000,
  },
  round_robin: {
    key: 'round_robin',
    name: 'Liga Todos contra Todos',
    shortLabel: 'Liga',
    kicker: 'Formato de Resistencia por Puntos',
    tagline: 'La constancia corona al campeón verdadero.',
    primaryHex: '#10B981',
    secondaryHex: '#38BDF8',
    glowRgba: 'rgba(16, 185, 129, 0.34)',
    accentTextClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/40',
    activeCardClass: 'bg-emerald-500/12 border-emerald-400',
    surfaceGradientClass: 'from-[#0E1F20] via-[#141923] to-[#0B0E14]',
    iconName: 'target',
    emblemShape: 'circle',
    animationPreset: 'orbital_glide',
    animationClass: 'evt-anim-orbital-glide',
    particleTone: 'emerald',
    soundCue: 'main_event',
    stingerDurationMs: 2000,
  },
  semanal: {
    key: 'semanal',
    name: 'Show Semanal en Vivo',
    shortLabel: 'Semanal',
    kicker: 'Emisión Televisiva Oficial',
    tagline: 'Cada semana construye la historia.',
    primaryHex: '#94A3B8',
    secondaryHex: '#E5A93C',
    glowRgba: 'rgba(148, 163, 184, 0.25)',
    accentTextClass: 'text-slate-300',
    borderClass: 'border-white/15',
    activeCardClass: 'bg-white/5 border-white/30',
    surfaceGradientClass: 'from-[#1B2230] via-[#141923] to-[#0B0E14]',
    iconName: 'tv',
    emblemShape: 'hexagon',
    animationPreset: 'spotlight_fade',
    animationClass: 'evt-anim-spotlight-fade',
    particleTone: 'silver',
    soundCue: 'main_event',
    stingerDurationMs: 1800,
  },
};

export function resolveEventBrandKey(params: {
  showType?: SpecialShowType;
  themeId?: ThemedShowId;
  tournamentFormat?: TournamentFormat;
}): EventBrandKey {
  if (params.tournamentFormat) {
    return params.tournamentFormat;
  }
  if (params.showType === 'magno_evento') return 'magno_evento';
  if (params.showType === 'aniversario') return 'aniversario';
  if (params.showType === 'gira_internacional') return 'gira_internacional';
  if (params.showType === 'tematico' && params.themeId) {
    return params.themeId;
  }
  if (params.themeId) {
    return params.themeId;
  }
  if (params.showType === 'ppv') return 'ppv';
  return 'semanal';
}

export function getEventBrand(key: EventBrandKey): EventBrandSpec {
  return EVENT_BRANDS[key] ?? EVENT_BRANDS.semanal;
}

export function getAllEventBrands(): EventBrandSpec[] {
  return Object.values(EVENT_BRANDS);
}

export function getCountryTourAccent(country?: CountryCode): CountryTourAccent | null {
  if (!country) return null;
  return COUNTRY_TOUR_ACCENTS[country] ?? null;
}

export const FLAGSHIP_BRAND_KEYS: EventBrandKey[] = [
  'magno_evento',
  'aniversario',
  'ppv',
  'king_of_the_ring',
  'royal_rumble',
  'gira_internacional',
];
