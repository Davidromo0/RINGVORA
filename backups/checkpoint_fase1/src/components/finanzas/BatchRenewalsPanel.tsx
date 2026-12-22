import React, { useMemo, useState } from 'react';
import { CheckSquare, RefreshCw, Square } from '../ui/icons';
import { formatContractMonthsAndWeeks } from '../../data/wrestlerFactory';
import { formatGroupedInt } from '../../engine/showPresentation';
import { getBatchRenewalCandidates } from '../../engine/weeklyOps';
import { CareerState, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { Badge } from '../ui';

interface BatchRenewalsPanelProps {
  state: CareerState;
  onBatchRenewContracts: (wrestlerIds: string[], addedWeeks?: number) => void;
  onOpenProfile?: (wrestler: Wrestler, isOwned: boolean) => void;
}

export const BatchRenewalsPanel: React.FC<BatchRenewalsPanelProps> = ({
  state,
  onBatchRenewContracts,
  onOpenProfile,
}) => {
  const candidates = useMemo(() => getBatchRenewalCandidates(state, 24, 24), [state]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const validSelected = useMemo(() => {
    const allowed = new Set(candidates.map((c) => c.wrestler.id));
    return selectedIds.filter((id) => allowed.has(id));
  }, [candidates, selectedIds]);

  const totalCost = useMemo(() => {
    const map = new Map(candidates.map((c) => [c.wrestler.id, c.renewalCost]));
    return validSelected.reduce((sum, id) => sum + (map.get(id) ?? 0), 0);
  }, [candidates, validSelected]);

  const weeklyDelta = useMemo(() => {
    const map = new Map(candidates.map((c) => [c.wrestler.id, c.salaryDelta]));
    return validSelected.reduce((sum, id) => sum + (map.get(id) ?? 0), 0);
  }, [candidates, validSelected]);

  if (candidates.length === 0) return null;

  const canAfford = totalCost <= state.budget;

  const toggleId = (id: string) => {
    soundEngine.playClick();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectUrgent = () => {
    soundEngine.playClick();
    setSelectedIds(candidates.filter((c) => c.urgent).map((c) => c.wrestler.id));
  };

  const selectAllAffordable = () => {
    soundEngine.playClick();
    let rem = state.budget;
    const picked: string[] = [];
    for (const c of candidates) {
      if (rem >= c.renewalCost) {
        rem -= c.renewalCost;
        picked.push(c.wrestler.id);
      }
    }
    setSelectedIds(picked);
  };

  return (
    <div
      data-testid="batch-renewals-panel"
      className="pt-3 border-t border-white/10 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-amber-300">
          Renovación rápida por lotes (&le;6 meses): {candidates.length}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={selectUrgent}
            className="min-h-[44px] px-3 rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Solo urgentes
          </button>
          <button
            type="button"
            onClick={selectAllAffordable}
            className="min-h-[44px] px-3 rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Todos asumibles
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {candidates.map((c) => {
          const checked = validSelected.includes(c.wrestler.id);
          return (
            <div
              key={c.wrestler.id}
              className={`min-h-[52px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                checked
                  ? 'bg-[#E5A93C]/10 border-[#E5A93C]/50'
                  : 'bg-[#0B0E14] border-white/10'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleId(c.wrestler.id)}
                aria-label={`${checked ? 'Quitar' : 'Seleccionar'} renovación de ${c.wrestler.name}`}
                className="min-w-[44px] min-h-[44px] -ml-1.5 inline-flex items-center justify-center text-[#E5A93C] shrink-0 cursor-pointer"
              >
                {checked ? (
                  <CheckSquare className="w-4 h-4" />
                ) : (
                  <Square className="w-4 h-4 text-slate-500" />
                )}
              </button>

              <div className="min-w-0 flex-1">
                {onOpenProfile ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenProfile(c.wrestler, true);
                    }}
                    className="text-xs font-semibold text-white hover:text-[#E5A93C] hover:underline truncate block max-w-full text-left cursor-pointer"
                  >
                    {c.wrestler.name}
                  </button>
                ) : (
                  <div className="text-xs font-semibold text-white truncate">{c.wrestler.name}</div>
                )}
                <div className="text-xs text-slate-400 font-mono-tabular">
                  {formatContractMonthsAndWeeks(c.wrestler.contractWeeks)} · Prima $
                  {c.renewalCost.toLocaleString('es-ES')}
                </div>
              </div>

              <Badge tone={c.urgent ? 'red' : 'amber'}>
                {c.urgent ? 'Urgente' : `OVR ${c.wrestler.ovr}`}
              </Badge>
            </div>
          );
        })}
      </div>

      {validSelected.length > 0 && (
        <div className="rounded-xl bg-[#0B0E14] border border-[#E5A93C]/35 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs">
            <div className="text-white font-semibold">
              {validSelected.length} seleccionado{validSelected.length === 1 ? '' : 's'} · +6 meses (24 sem.)
            </div>
            <div className="font-mono-tabular text-slate-300">
              Coste total:{' '}
              <span className={canAfford ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                -${totalCost.toLocaleString('es-ES')}
              </span>{' '}
              · Nómina +${formatGroupedInt(weeklyDelta)}/sem.
            </div>
          </div>
          <button
            type="button"
            disabled={!canAfford}
            data-testid="batch-renew-submit"
            onClick={() => {
              soundEngine.playSignContract();
              onBatchRenewContracts(validSelected, 24);
              setSelectedIds([]);
            }}
            className="min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#eab654] disabled:opacity-40 disabled:cursor-not-allowed text-[#0B0E14] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
            Renovar lote (-${totalCost.toLocaleString('es-ES')})
          </button>
        </div>
      )}
    </div>
  );
};
