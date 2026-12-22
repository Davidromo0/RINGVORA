import React from 'react';
import { DollarSign, Star, Trophy, Users } from '../ui/icons';
import { ArenaTier, ShowOutcome, WorkspaceTab } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { AnimatedCounter, Stat } from '../ui';

interface HubKpiStripProps {
  budget: number;
  expectedNet: number;
  expectedShowRating: number | null;
  lastShow: ShowOutcome | null | undefined;
  bookedCount: number;
  totalSlots: number;
  bookingComplete: boolean;
  fans: number;
  arena: ArenaTier;
  playerGlobalRank: number;
  domesticRank: number;
  prestige: number;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

export const HubKpiStrip: React.FC<HubKpiStripProps> = ({
  budget,
  expectedNet,
  expectedShowRating,
  lastShow,
  bookedCount,
  totalSlots,
  bookingComplete,
  fans,
  arena,
  playerGlobalRank,
  domesticRank,
  prestige,
  onNavigateTab,
}) => (
  <div className="rs-kpi-row-4 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
    <Stat
      label="Caja y Liquidez"
      value={<AnimatedCounter value={budget} formatter={(v) => `$${Math.round(v).toLocaleString('es-ES')}`} />}
      tone={budget < 0 ? 'red' : 'emerald'}
      icon={<DollarSign className="w-4 h-4 text-[#E5A93C]" />}
      delta={`${expectedNet >= 0 ? '+' : '-'}$${Math.abs(expectedNet).toLocaleString('es-ES')} proy.`}
      deltaTone={expectedNet >= 0 ? 'positive' : 'negative'}
      onClick={() => {
        soundEngine.playClick();
        onNavigateTab('finanzas');
      }}
    />
    <Stat
      label="Rating Esperado"
      value={
        expectedShowRating !== null
          ? `${expectedShowRating.toFixed(2)}★`
          : lastShow
          ? `${lastShow.overallRating.toFixed(2)}★`
          : 'Sin card'
      }
      tone="gold"
      icon={<Star className="w-4 h-4 text-[#E5A93C]" />}
      delta={`${bookedCount}/${totalSlots} seg.`}
      deltaTone={bookingComplete ? 'positive' : 'neutral'}
      onClick={() => {
        soundEngine.playClick();
        onNavigateTab('cartelera');
      }}
    />
    <Stat
      label="Fans Totales"
      value={<AnimatedCounter value={fans} formatter={(v) => Math.round(v).toLocaleString('es-ES')} />}
      icon={<Users className="w-4 h-4 text-sky-400" />}
      delta={
        lastShow
          ? `${lastShow.fansDelta >= 0 ? '+' : ''}${lastShow.fansDelta.toLocaleString('es-ES')}`
          : arena.name
      }
      deltaTone={!lastShow ? 'neutral' : lastShow.fansDelta >= 0 ? 'positive' : 'negative'}
    />
    <Stat
      label="Ranking vs Rivales"
      value={`#${playerGlobalRank} / 11`}
      tone="sky"
      icon={<Trophy className="w-4 h-4 text-[#E5A93C]" />}
      delta={`#${domesticRank} nac. · P${prestige}`}
      deltaTone="neutral"
      onClick={() => {
        soundEngine.playClick();
        onNavigateTab('rivales');
      }}
    />
  </div>
);
