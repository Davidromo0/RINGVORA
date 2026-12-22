import React from 'react';
import { ArrowDown, ArrowUp, Minus } from '../ui/icons';
import {
  CountryCode,
  RivalryCategory,
  RivalryStage,
  RivalPromotion,
  RivalStoryline,
  WorldNewsItem,
} from '../../types/game';
import { BadgeTone } from '../ui';

export const CATEGORY_LABELS: Record<RivalryCategory, string> = {
  personal: 'Personal',
  titular: 'Por el Oro',
  legado: 'Legado',
  faccion: 'Facción / Guerra',
  estilo: 'Choque de Estilos',
};

export const MOOD_META: Record<
  NonNullable<RivalPromotion['lockerRoomMood']>,
  { label: string; tone: BadgeTone }
> = {
  euforico: { label: 'Vestidor Eufórico', tone: 'emerald' },
  estable: { label: 'Vestidor Estable', tone: 'sky' },
  tenso: { label: 'Vestidor Tenso', tone: 'amber' },
  austero: { label: 'Régimen Austero', tone: 'red' },
};

export const STRATEGY_META: Record<
  NonNullable<RivalPromotion['financialStrategy']>,
  { label: string; tone: BadgeTone }
> = {
  expansion: { label: 'Expansión', tone: 'emerald' },
  equilibrio: { label: 'Equilibrio', tone: 'sky' },
  austeridad: { label: 'Austeridad', tone: 'amber' },
};

export const RIVAL_STORY_LABELS: Record<RivalStoryline['category'], string> = {
  feudo_estelar: 'Feudo Estelar',
  ascenso: 'Ascenso',
  traicion: 'Fractura Interna',
  crisis_presupuesto: 'Crisis Económica',
};

export const NEWS_CATEGORY_META: Record<WorldNewsItem['category'], { label: string; tone: BadgeTone }> = {
  campeonato: { label: 'Campeonato', tone: 'gold' },
  fichaje: { label: 'Fichaje', tone: 'emerald' },
  historia_interna: { label: 'Historia Interna', tone: 'sky' },
  crisis: { label: 'Crisis', tone: 'red' },
  alianza: { label: 'Cruce / Alianza', tone: 'sky' },
  lesion: { label: 'Parte Médico', tone: 'red' },
  oportunidad: { label: 'Oportunidad', tone: 'gold' },
  faccion: { label: 'Facción', tone: 'amber' },
  historico: { label: 'Hito Histórico', tone: 'gold' },
  economia: { label: 'Economía / TV', tone: 'sky' },
};

export const STAGE_META: Record<RivalryStage, { label: string; tone: BadgeTone }> = {
  chispa: { label: 'Chispa Inicial', tone: 'neutral' },
  escalada: { label: 'En Escalada', tone: 'sky' },
  critica: { label: 'Tensión Crítica', tone: 'amber' },
  climax: { label: 'Clímax Listo PPV', tone: 'red' },
  historica: { label: 'Rivalidad Histórica', tone: 'gold' },
};

export interface DomesticStandingRow {
  id: string;
  name: string;
  shortCode: string;
  country: CountryCode;
  city: string;
  fans: number;
  prestige: number;
  powerRating: number;
  weeklyRating: number;
  championName: string;
  lastHeadline: string;
  isPlayer: boolean;
  leagueRef: RivalPromotion | null;
}

export interface GlobalStandingRow {
  id: string;
  name: string;
  shortCode: string;
  country: CountryCode;
  city: string;
  philosophy: string;
  fans: number;
  prestige: number;
  powerRating: number;
  rosterCount: number;
  weeklyRating: number;
  championName: string;
  isPlayer: boolean;
  leagueRef: RivalPromotion | null;
}

export const RankDeltaBadge: React.FC<{ delta: number }> = ({ delta }) => {
  if (delta > 0) {
    return (
      <span
        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-mono-tabular font-bold"
        title={`Subió ${delta} ${delta === 1 ? 'puesto' : 'puestos'} respecto a la semana previa`}
      >
        <ArrowUp className="w-3 h-3" />
        {delta}
      </span>
    );
  }
  if (delta < 0) {
    const abs = Math.abs(delta);
    return (
      <span
        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-500/15 border border-red-500/35 text-red-300 text-xs font-mono-tabular font-bold"
        title={`Bajó ${abs} ${abs === 1 ? 'puesto' : 'puestos'} respecto a la semana previa`}
      >
        <ArrowDown className="w-3 h-3" />
        {abs}
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400 text-xs font-mono-tabular"
      title="Sin cambios de posición"
    >
      <Minus className="w-3 h-3" />
    </span>
  );
};
