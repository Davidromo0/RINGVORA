import React, { useMemo, useState } from 'react';
import { Clock } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { formatContractMonthsAndWeeks } from '../../data/wrestlerFactory';
import {
  calculateMarketValue,
  calculateVisaCost,
  evaluateCompanyCommercialAccess,
} from '../../engine/negotiations';
import { CareerState, Division, RivalPromotion, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { EmptyState } from '../ui';

interface MarketOpportunitiesTabProps {
  state: CareerState;
  opportunities: { league: RivalPromotion; wrestler: Wrestler }[];
  divisionFilter: 'Todas' | Division;
  onDivisionFilterChange: (d: 'Todas' | Division) => void;
  onOpenProfile: (w: Wrestler, isOwned: boolean) => void;
  onOpenLeague?: (leagueId: string) => void;
  onOpenPreContract: (w: Wrestler, leagueId: string, leagueName: string) => void;
  onGoToTransfer: (leagueId: string, wrestlerId: string) => void;
}

export const MarketOpportunitiesTab: React.FC<MarketOpportunitiesTabProps> = ({
  state,
  opportunities,
  divisionFilter,
  onDivisionFilterChange,
  onOpenProfile,
  onOpenLeague,
  onOpenPreContract,
  onGoToTransfer,
}) => {
  const [reasonFilter, setReasonFilter] = useState<'Todos' | 'vencer' | 'descontento'>('Todos');
  const womensLocked = state.womensDivisionUnlocked === false;

  const filtered = useMemo(
    () =>
      opportunities.filter(({ wrestler: w }) => {
        const expiringSoon = w.contractWeeks <= 24;
        const unhappy = (w.psychology?.careerSatisfaction ?? w.morale) < 52;
        if (reasonFilter === 'vencer' && !expiringSoon) return false;
        if (reasonFilter === 'descontento' && !unhappy) return false;
        if (divisionFilter === 'Femenina' && w.gender !== 'F') return false;
        if ((divisionFilter === 'Masculina' || divisionFilter === 'Crucero') && w.gender !== 'M') return false;
        return true;
      }),
    [opportunities, reasonFilter, divisionFilter]
  );

  return (
    <div className="space-y-4">
      {(state.preContracts ?? []).length > 0 && (
        <div className="rounded-2xl bg-[#141923] border border-emerald-500/35 p-4 space-y-2.5">
          <div className="text-xs font-semibold text-emerald-300">
            Precontratos Firmados (Llegadas Gratuitas: {(state.preContracts ?? []).length})
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {(state.preContracts ?? []).map((pc) => {
              const targetWrestler = state.leagues
                .flatMap((l) => (l.roster?.length ? l.roster : l.topStars))
                .find((w) => w.id === pc.wrestlerId);
              return (
                <div
                  key={pc.id}
                  className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 flex items-center justify-between gap-2 min-w-0"
                >
                  <div className="min-w-0">
                    {targetWrestler ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenProfile(targetWrestler, false);
                        }}
                        className="font-bold text-white hover:text-[#E5A93C] truncate block text-left cursor-pointer"
                      >
                        {pc.wrestlerName}
                      </button>
                    ) : (
                      <div className="font-bold text-white truncate">{pc.wrestlerName}</div>
                    )}
                    <div className="text-xs text-slate-400 truncate">
                      Desde{' '}
                      {onOpenLeague ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenLeague(pc.fromLeagueId);
                          }}
                          className="text-sky-400 hover:text-[#E5A93C] hover:underline cursor-pointer"
                        >
                          {pc.fromLeagueName}
                        </button>
                      ) : (
                        pc.fromLeagueName
                      )}{' '}
                      · ${pc.offer.weeklySalary.toLocaleString('es-ES')}/sem
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono-tabular text-xs shrink-0">
                    Sem. {pc.effectiveWeek}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          Talentos por vencer: negocia un{' '}
          <strong className="text-emerald-300">Precontrato Gratis</strong> cuando resten &le;12 semanas.
        </p>
        <div className="flex items-center gap-2">
          <select
            aria-label="Filtrar motivo de oportunidad"
            value={reasonFilter}
            onChange={(e) =>
              setReasonFilter(e.target.value as 'Todos' | 'vencer' | 'descontento')
            }
            className="px-3 min-h-[38px] rounded-lg bg-[#141923] border border-white/15 text-xs text-white focus:outline-none"
          >
            <option value="Todos">Todos los motivos</option>
            <option value="vencer">Por vencer (&le;6m)</option>
            <option value="descontento">Insatisfechos (&lt;52%)</option>
          </select>
          <select
            aria-label="Filtrar división de oportunidad"
            value={divisionFilter === 'Crucero' ? 'Masculina' : divisionFilter}
            onChange={(e) => onDivisionFilterChange(e.target.value as 'Todas' | Division)}
            className="px-3 min-h-[38px] rounded-lg bg-[#141923] border border-white/15 text-xs text-white focus:outline-none"
          >
            <option value="Todas">Todas las divisiones</option>
            <option value="Masculina">Masculina</option>
            <option value="Femenina">Femenina</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Clock className="w-5 h-5" />}
          title="Sin oportunidades con estos filtros"
          description="Revisa otras divisiones o cambia el filtro de motivo para ver contratos próximos a vencer."
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.slice(0, 24).map(({ league, wrestler: w }) => {
            const sat = w.psychology?.careerSatisfaction ?? w.morale;
            const val = calculateMarketValue(w, league.prestige, state.week);
            const visaCost = calculateVisaCost(w, state.brand.country);
            const canPreContract = w.contractWeeks <= 12;
            const alreadyPre = (state.preContracts ?? []).some((p) => p.wrestlerId === w.id);
            const access = evaluateCompanyCommercialAccess(
              league,
              state.prestige,
              state.budget,
              state.fans
            );
            const blockedWomens = womensLocked && w.gender === 'F';

            return (
              <div
                key={`${league.id}_${w.id}`}
                className="rounded-2xl bg-[#141923] border border-white/10 p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(w, false)}
                    className="shrink-0 cursor-pointer"
                  >
                    <WrestlerAvatar wrestler={w} size="lg" />
                  </button>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-1 text-xs text-sky-400">
                      {onOpenLeague ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenLeague(league.id);
                          }}
                          className="truncate hover:text-[#E5A93C] hover:underline text-left cursor-pointer"
                        >
                          {COUNTRIES[league.country].flagLabel} · {league.name}
                        </button>
                      ) : (
                        <span className="truncate">
                          {COUNTRIES[league.country].flagLabel} · {league.name}
                        </span>
                      )}
                      <span className="font-mono-tabular font-bold text-[#E5A93C] shrink-0">
                        OVR {w.ovr}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenProfile(w, false)}
                      className="font-display text-xl font-bold text-white hover:text-[#E5A93C] truncate block w-full text-left cursor-pointer"
                    >
                      {w.name}
                    </button>
                    <div className="text-xs text-slate-400">
                      {w.division} · Pop {w.popularity}{' '}
                      {visaCost > 0 ? `· Visa $${(visaCost / 1000).toFixed(1)}k` : ''}
                    </div>
                    <div className="text-xs font-mono-tabular text-amber-300">
                      Contrato: {formatContractMonthsAndWeeks(w.contractWeeks)} · Moral {sat}%
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
                  <span className="text-xs font-mono-tabular text-slate-300">
                    Tasación: ${Math.round(val / 1000)}k
                  </span>
                  <div className="flex items-center gap-1.5">
                    {canPreContract && (
                      <button
                        type="button"
                        disabled={alreadyPre || blockedWomens || !access.allowed}
                        title={
                          alreadyPre
                            ? 'Ya tienes un precontrato firmado'
                            : blockedWomens
                            ? 'Debes desbloquear la División Femenil'
                            : !access.allowed
                            ? access.summary
                            : 'Negociar incorporación gratuita'
                        }
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenPreContract(w, league.id, league.name);
                        }}
                        className="px-2.5 min-h-[36px] rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0B0E14] text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {alreadyPre
                          ? 'Precontrato ✓'
                          : blockedWomens
                          ? 'Req. Div. Femenil'
                          : !access.allowed
                          ? 'Req. Prestigio'
                          : 'Precontrato Gratis'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onGoToTransfer(league.id, w.id);
                      }}
                      className="px-2.5 min-h-[36px] rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold cursor-pointer"
                    >
                      Traspaso
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
