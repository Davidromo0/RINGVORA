import React from 'react';
import { Sparkles } from '../ui/icons';
import { CareerState, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { EmptyState } from '../ui';
import { WrestlerCard } from '../wrestler/WrestlerCard';

interface MarketLegendsTabProps {
  state: CareerState;
  onInviteRetiredLegend: (legendId: string) => void;
  onOpenProfile: (w: Wrestler, isOwned: boolean) => void;
}

export const MarketLegendsTab: React.FC<MarketLegendsTabProps> = ({
  state,
  onInviteRetiredLegend,
  onOpenProfile,
}) => {
  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-[#141923] border border-[#E5A93C]/30 text-xs text-slate-300 flex items-center gap-3">
        <Sparkles className="w-5 h-5 text-[#E5A93C] shrink-0" />
        <span>
          Invita a <strong className="text-white">Leyendas Retiradas</strong> para regresos especiales
          de 2 semanas (+0.40★ por nostalgia y +2,500 fans).
        </span>
      </div>

      {state.retiredLegends.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-5 h-5" />}
          title="Sin leyendas disponibles"
          description="Todas las leyendas se encuentran actualmente activas en algún evento especial."
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.retiredLegends.map((leg) => {
            const fee = Math.round(leg.signingBonus * 0.65);
            const canInvite = state.budget >= fee;

            return (
              <WrestlerCard
                key={leg.id}
                wrestler={leg}
                subtitleExtra={`Retirado a los ${leg.retirementAge}a`}
                priceLabel="Aparición (2 sem.)"
                priceValue={`$${fee.toLocaleString('es-ES')}`}
                onOpenProfile={() => onOpenProfile(leg, false)}
                actions={
                  <button
                    type="button"
                    disabled={!canInvite}
                    onClick={() => {
                      soundEngine.playSignContract();
                      onInviteRetiredLegend(leg.id);
                    }}
                    className="px-3.5 min-h-[38px] rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Invitar Regreso
                  </button>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
