import {
  BookingSlot,
  Championship,
  MatchType,
  Rivalry,
  Wrestler,
} from '../../types/game';
import {
  isFourWayMatchType,
  isTagMatchType,
  isTripleMatchType,
  MatchModeGroup,
  segmentNeedsTwoWrestlers,
} from '../../engine/simulator';

export type { MatchModeGroup };

export const MATCH_TYPES_BY_MODE: Record<MatchModeGroup, MatchType[]> = {
  '1v1': [
    'Normal 1v1',
    'Sin Descalificación',
    'Lucha de Rendición',
    'Lucha Relámpago (10 Min)',
    'Iron Man (30 Min)',
    'Último Hombre en Pie',
    'Jaula de Acero',
    'Mesas y Escaleras',
    'Lucha de Apuestas',
    'I Quit (Me Rindo)',
    '2 de 3 Caídas',
    'Lucha de Leñadores',
    'Lucha de Ambulancia',
  ],
  '2v2': [
    'Combate en Parejas',
    'Tornado en Parejas',
    'Parejas con Mesas y Escaleras',
    'Parejas en Jaula',
  ],
  '3way': [
    'Triple Amenaza',
    'Triple Amenaza sin Descalificación',
    'Triple Amenaza con Escaleras',
    'Triple Amenaza de Eliminación',
    'Triple Amenaza en Jaula',
  ],
  '4way': [
    'Fatal 4-Way',
    'Fatal 4-Way sin Descalificación',
    'Fatal 4-Way de Eliminación',
    'Fatal 4-Way con Mesas y Escaleras',
    'Fatal 4-Way en Jaula',
  ],
};

export const MATCH_MODE_GROUPS: {
  id: MatchModeGroup;
  label: string;
  shortLabel: string;
  participants: number;
}[] = [
  { id: '1v1', label: '1 vs 1', shortLabel: '1v1', participants: 2 },
  { id: '2v2', label: '2 vs 2', shortLabel: '2v2', participants: 4 },
  { id: '3way', label: 'Triple Amenaza', shortLabel: '3 Luch.', participants: 3 },
  { id: '4way', label: 'Fatal 4-Way', shortLabel: '4 Luch.', participants: 4 },
];

export const MATCH_TYPES: MatchType[] = [
  ...MATCH_TYPES_BY_MODE['1v1'],
  ...MATCH_TYPES_BY_MODE['2v2'],
  ...MATCH_TYPES_BY_MODE['3way'],
  ...MATCH_TYPES_BY_MODE['4way'],
];

export type FighterRole = 'wrestlerAId' | 'wrestlerBId' | 'wrestlerCId' | 'wrestlerDId';

export function getOvrCrestStyle(ovr: number): {
  boxClass: string;
  numClass: string;
  tierLabel: string;
} {
  if (ovr >= 88) {
    return {
      boxClass:
        'bg-gradient-to-br from-[#E5A93C]/25 via-[#1C2230] to-[#0B0E14] border-[#E5A93C]/70 shadow-[0_0_20px_-6px_rgba(229,169,60,0.45)]',
      numClass: 'text-[#FCD34D]',
      tierLabel: 'Élite',
    };
  }
  if (ovr >= 80) {
    return {
      boxClass:
        'bg-gradient-to-br from-[#E5A93C]/15 via-[#171D29] to-[#0B0E14] border-[#E5A93C]/45',
      numClass: 'text-[#E5A93C]',
      tierLabel: 'Estelar',
    };
  }
  if (ovr >= 72) {
    return {
      boxClass:
        'bg-gradient-to-br from-sky-500/15 via-[#171D29] to-[#0B0E14] border-sky-400/40',
      numClass: 'text-sky-300',
      tierLabel: 'Sólido',
    };
  }
  return {
    boxClass: 'bg-gradient-to-br from-white/5 via-[#151A24] to-[#0B0E14] border-white/20',
    numClass: 'text-slate-100',
    tierLabel: 'Base',
  };
}

export function isSlotReady(
  slot: BookingSlot,
  getWrestler: (id: string | null | undefined) => Wrestler | undefined
): boolean {
  const wA = getWrestler(slot.wrestlerAId);
  const wB = getWrestler(slot.wrestlerBId);
  const wC = getWrestler(slot.wrestlerCId);
  const wD = getWrestler(slot.wrestlerDId);
  if (slot.category === 'segmento') {
    return segmentNeedsTwoWrestlers(slot.promoType) ? Boolean(wA && wB) : Boolean(wA);
  }
  if (isTagMatchType(slot.matchType) || isFourWayMatchType(slot.matchType)) {
    return Boolean(wA && wB && wC && wD);
  }
  if (isTripleMatchType(slot.matchType)) {
    return Boolean(wA && wB && wC);
  }
  return Boolean(wA && wB);
}

export function estimateSlotRatingPreview(
  slot: BookingSlot,
  participants: Wrestler[],
  rivalry: Rivalry | undefined,
  compat: { compatible: boolean; bonus: number } | null,
  selectedTitle: Championship | undefined,
  isMainEvent: boolean
): number | null {
  if (participants.length === 0) return null;
  const avgOvr = participants.reduce((acc, w) => acc + w.ovr, 0) / participants.length;
  const avgStamina = participants.reduce((acc, w) => acc + w.stamina, 0) / participants.length;
  let score = 1.45 + (avgOvr - 60) * 0.062;
  if (slot.category === 'combate') {
    if (slot.matchType === 'Triple Amenaza') score += 0.22;
    else if (slot.matchType === 'Triple Amenaza sin Descalificación') score += 0.3;
    else if (slot.matchType === 'Triple Amenaza de Eliminación') score += 0.28;
    else if (slot.matchType === 'Triple Amenaza en Jaula') score += 0.38;
    else if (slot.matchType === 'Triple Amenaza con Escaleras') score += 0.44;
    else if (slot.matchType === 'Fatal 4-Way') score += 0.28;
    else if (slot.matchType === 'Fatal 4-Way sin Descalificación') score += 0.34;
    else if (slot.matchType === 'Fatal 4-Way de Eliminación') score += 0.32;
    else if (slot.matchType === 'Fatal 4-Way en Jaula') score += 0.42;
    else if (slot.matchType === 'Fatal 4-Way con Mesas y Escaleras') score += 0.48;
    else if (slot.matchType === 'Sin Descalificación') score += 0.22;
    else if (slot.matchType === 'Jaula de Acero') score += 0.34;
    else if (slot.matchType === 'Mesas y Escaleras') score += 0.38;
    else if (slot.matchType === 'Lucha de Apuestas') score += 0.32;
    else if (slot.matchType === 'Combate en Parejas') score += 0.16;
    else if (slot.matchType === 'Tornado en Parejas') score += 0.26;
    else if (slot.matchType === 'Parejas en Jaula') score += 0.38;
    else if (slot.matchType === 'Parejas con Mesas y Escaleras') score += 0.44;
    else if (slot.matchType === 'Lucha de Rendición') score += 0.2;
    else if (slot.matchType === 'Lucha Relámpago (10 Min)') score += 0.18;
    else if (slot.matchType === 'Iron Man (30 Min)') score += 0.34;
    else if (slot.matchType === 'Último Hombre en Pie') score += 0.32;
    else if (slot.matchType === 'I Quit (Me Rindo)') score += 0.3;
    else if (slot.matchType === '2 de 3 Caídas') score += 0.24;
    else if (slot.matchType === 'Lucha de Leñadores') score += 0.2;
    else if (slot.matchType === 'Lucha de Ambulancia') score += 0.32;

    if (compat?.compatible) score += Math.min(0.45, compat.bonus * 0.65);
    if (rivalry) score += 0.2 + (rivalry.heat / 100) * 0.32;
    if (selectedTitle) score += selectedTitle.prestigeBonus * 0.7;
    if (slot.isContenderMatch) score += 0.15;
    if (avgStamina < 50) score -= 0.35;
    if (isMainEvent) score += 0.12;
  } else {
    const avgMic = participants.reduce((acc, w) => acc + w.mic, 0) / participants.length;
    score = 1.55 + (avgMic - 60) * 0.055 + (rivalry ? 0.25 : 0);
  }
  return Math.max(1.5, Math.min(5.0, Math.round(score * 10) / 10));
}
