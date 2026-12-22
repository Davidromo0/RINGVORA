import React from 'react';
import { HeartHandshake, History } from '../ui/icons';
import { CareerState } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { Badge, EmptyState } from '../ui';
import { AccordionSection } from './AccordionSection';

interface FinanceMedicalHistoryProps {
  state: CareerState;
  trainingUpgradeCost: number;
  isOpen: boolean;
  onToggle: () => void;
  onUpgradeTraining: () => void;
}

export const FinanceMedicalHistory: React.FC<FinanceMedicalHistoryProps> = ({
  state,
  trainingUpgradeCost,
  isOpen,
  onToggle,
  onUpgradeTraining,
}) => {
  return (
    <AccordionSection
      id="medico_historial"
      title="Centro Médico, Récords e Historial"
      subtitle={`Nivel Médico ${state.trainingLevel}/3 · ${state.history.length} shows emitidos`}
      icon={<HeartHandshake className="w-5 h-5 text-emerald-400" />}
      badge={<Badge tone="neutral">{state.history.length} shows</Badge>}
      isOpen={isOpen}
      onToggle={onToggle}
    >
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl bg-[#0B0E14] border border-white/10 p-4 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <HeartHandshake className="w-4 h-4 text-emerald-400" />
                <h3 className="font-display text-lg font-bold text-white">
                  Centro Médico y Rendimiento
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Nivel actual:{' '}
                <span className="text-white font-semibold">Nivel {state.trainingLevel} de 3</span>.
                Cada mejora añade +8% de recuperación semanal automática de energía para luchadores que descansen.
              </p>
            </div>

            {state.trainingLevel >= 3 ? (
              <div className="min-h-[44px] py-2 px-4 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-semibold flex items-center justify-center">
                Instalaciones al Nivel Máximo
              </div>
            ) : (
              <button
                type="button"
                disabled={state.budget < trainingUpgradeCost}
                onClick={() => {
                  soundEngine.playSignContract();
                  onUpgradeTraining();
                }}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B0E14] text-xs font-bold transition-colors disabled:opacity-40 cursor-pointer"
              >
                Mejorar a Nivel {state.trainingLevel + 1} ($
                {trainingUpgradeCost.toLocaleString('es-ES')})
              </button>
            )}
          </div>

          <div className="rounded-xl bg-[#0B0E14] border border-white/10 p-4 space-y-3">
            <h3 className="font-display text-lg font-bold text-white">
              Récords e Hitos de la Liga
            </h3>
            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-lg bg-[#141923] border border-white/10">
                <div className="text-slate-400">Mejor Combate Histórico</div>
                {state.bestMatchEver ? (
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="font-semibold text-white truncate">
                      {state.bestMatchEver.title}
                    </span>
                    <span className="font-mono-tabular font-bold text-[#E5A93C] shrink-0">
                      {state.bestMatchEver.rating.toFixed(2)}★ (Sem. {state.bestMatchEver.week})
                    </span>
                  </div>
                ) : (
                  <div className="text-slate-500 mt-1">
                    Aún no se ha registrado un combate estelar.
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-lg bg-[#141923] border border-white/10">
                  <div className="text-xs text-slate-400">Shows</div>
                  <div className="font-mono-tabular text-sm font-bold text-white">
                    {state.history.length}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#141923] border border-white/10">
                  <div className="text-xs text-slate-400">Títulos</div>
                  <div className="font-mono-tabular text-sm font-bold text-[#E5A93C]">
                    {state.championships.length}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#141923] border border-white/10">
                  <div className="text-xs text-slate-400">Defensas</div>
                  <div className="font-mono-tabular text-sm font-bold text-emerald-400">
                    {state.championships.reduce((sum, c) => sum + c.defenses, 0)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl bg-[#0B0E14] border border-white/10 p-4">
          <div className="flex items-center gap-2 mb-3">
            <History className="w-4 h-4 text-[#E5A93C]" />
            <h3 className="font-display text-lg font-bold text-white">
              Historial de Emisiones
            </h3>
          </div>
          {state.history.length === 0 ? (
            <EmptyState
              icon={<History className="w-6 h-6" />}
              title="Sin emisiones todavía"
              description="Reserva tu primera cartelera y pulsa «Emitir Show»."
            />
          ) : (
            <>
              <div className="sm:hidden space-y-2">
                {state.history.slice(0, 8).map((h) => (
                  <div
                    key={h.week}
                    className="p-3 rounded-lg bg-[#141923] border border-white/10 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">
                        <span className="font-mono-tabular text-slate-400 mr-1.5">#{h.week}</span>
                        {h.isPPV ? 'PPV · ' : ''}
                        {h.showTitle}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Rating{' '}
                        <span className="text-[#E5A93C] font-semibold">
                          {h.overallRating.toFixed(2)}★
                        </span>{' '}
                        · Puesto #{h.weeklyRank}
                      </div>
                    </div>
                    <span
                      className={`font-mono-tabular font-bold shrink-0 ${
                        h.financials.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {h.financials.netProfit >= 0 ? '+' : '-'}$
                      {Math.abs(h.financials.netProfit).toLocaleString('es-ES')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400">
                      <th className="py-2 pr-3 font-medium">Sem.</th>
                      <th className="py-2 px-3 font-medium">Evento</th>
                      <th className="py-2 px-3 font-medium text-right">Rating</th>
                      <th className="py-2 px-3 font-medium text-right">Puesto</th>
                      <th className="py-2 pl-3 font-medium text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {state.history.slice(0, 8).map((h) => (
                      <tr key={h.week}>
                        <td className="py-2.5 pr-3 font-mono-tabular text-slate-400">#{h.week}</td>
                        <td className="py-2.5 px-3 text-white font-medium truncate max-w-[180px]">
                          {h.isPPV ? 'PPV · ' : ''}
                          {h.showTitle}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-[#E5A93C] font-semibold">
                          {h.overallRating.toFixed(2)}★
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-300">
                          #{h.weeklyRank}
                        </td>
                        <td
                          className={`py-2.5 pl-3 text-right font-mono-tabular font-semibold ${
                            h.financials.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {h.financials.netProfit >= 0 ? '+' : '-'}$
                          {Math.abs(h.financials.netProfit).toLocaleString('es-ES')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </AccordionSection>
  );
};
