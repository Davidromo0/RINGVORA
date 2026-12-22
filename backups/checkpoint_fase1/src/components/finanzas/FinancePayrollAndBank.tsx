import React from 'react';
import { Check, Landmark, ShoppingBag, Wallet, Wrench } from '../ui/icons';
import { formatContractMonthsAndWeeks } from '../../data/wrestlerFactory';
import { FACILITY_META, getFacilityUpgradeCost } from '../../engine/scoutingSystem';
import { CareerState, PromotionFacilities, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { Badge } from '../ui';
import { AccordionSection } from './AccordionSection';
import { BatchRenewalsPanel } from './BatchRenewalsPanel';

interface FinancePayrollAndBankProps {
  state: CareerState;
  weeklyBasePayroll: number;
  weeklyLoanPayroll: number;
  totalWinBonusExposure: number;
  expiringSoonRoster: Wrestler[];
  facilities: PromotionFacilities;
  weeklyFacilityUpkeep: number;
  bankLoanDebt: number;
  bankLoanWeeklyPayment: number;
  maxCreditLimit: number;
  availableCredit: number;
  openNomina: boolean;
  openInstalaciones: boolean;
  onToggleNomina: () => void;
  onToggleInstalaciones: () => void;
  onUpgradeFacility: (key: keyof PromotionFacilities) => void;
  onTakeBankLoan: (amount: number) => void;
  onRepayBankLoan: (amount: number) => void;
  onBatchRenewContracts?: (wrestlerIds: string[], addedWeeks?: number) => void;
  onOpenProfile?: (wrestler: Wrestler, isOwned: boolean) => void;
}

export const FinancePayrollAndBank: React.FC<FinancePayrollAndBankProps> = ({
  state,
  weeklyBasePayroll,
  weeklyLoanPayroll,
  totalWinBonusExposure,
  expiringSoonRoster,
  facilities,
  weeklyFacilityUpkeep,
  bankLoanDebt,
  bankLoanWeeklyPayment,
  maxCreditLimit,
  availableCredit,
  openNomina,
  openInstalaciones,
  onToggleNomina,
  onToggleInstalaciones,
  onUpgradeFacility,
  onTakeBankLoan,
  onRepayBankLoan,
  onBatchRenewContracts,
  onOpenProfile,
}) => {
  return (
    <>
      <AccordionSection
        id="nomina"
        title="Nómina, Bonos y Vencimientos"
        subtitle={`Plantel activo: ${state.roster.length} · Nómina base -$${weeklyBasePayroll.toLocaleString('es-ES')}/sem`}
        icon={<Wallet className="w-5 h-5" />}
        badge={
          expiringSoonRoster.length > 0 ? (
            <Badge tone="amber">{expiringSoonRoster.length} por vencer</Badge>
          ) : (
            <Badge tone="emerald">Al día</Badge>
          )
        }
        isOpen={openNomina}
        onToggle={onToggleNomina}
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Nómina Base Semanal</div>
            <div className="font-mono-tabular text-lg font-bold text-white mt-0.5">
              -${weeklyBasePayroll.toLocaleString('es-ES')}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Proyección Mensual (4 sem.)</div>
            <div className="font-mono-tabular text-lg font-bold text-amber-300 mt-0.5">
              -${((weeklyBasePayroll + weeklyLoanPayroll) * 4).toLocaleString('es-ES')}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Cesiones / Préstamos Sem.</div>
            <div className="font-mono-tabular text-lg font-bold text-sky-400 mt-0.5">
              -${weeklyLoanPayroll.toLocaleString('es-ES')} ({(state.activeLoans ?? []).length})
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Exposición Bonos Victoria</div>
            <div className="font-mono-tabular text-lg font-bold text-slate-200 mt-0.5">
              ${totalWinBonusExposure.toLocaleString('es-ES')}
            </div>
          </div>
        </div>

        {onBatchRenewContracts ? (
          <BatchRenewalsPanel
            state={state}
            onBatchRenewContracts={onBatchRenewContracts}
            onOpenProfile={onOpenProfile}
          />
        ) : (
          expiringSoonRoster.length > 0 && (
            <div className="pt-2 border-t border-white/10">
              <div className="text-xs font-semibold text-amber-300 mb-2">
                Contratos próximos a vencer (&le;6 meses): {expiringSoonRoster.length}
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                {expiringSoonRoster.slice(0, 6).map((w) => (
                  <div
                    key={w.id}
                    className="min-h-[44px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10 flex items-center justify-between gap-2"
                  >
                    {onOpenProfile ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenProfile(w, true);
                        }}
                        className="text-white hover:text-[#E5A93C] hover:underline truncate text-left cursor-pointer"
                      >
                        {w.name}
                      </button>
                    ) : (
                      <span className="text-white truncate">{w.name}</span>
                    )}
                    <span
                      className={`font-mono-tabular shrink-0 ${
                        w.contractWeeks <= 12 ? 'text-red-400 font-semibold' : 'text-amber-300'
                      }`}
                    >
                      {formatContractMonthsAndWeeks(w.contractWeeks)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        )}
      </AccordionSection>

      <AccordionSection
        id="instalaciones_banco"
        title="Instalaciones, Merchandising y Banco"
        subtitle={`Mantenimiento $${weeklyFacilityUpkeep.toLocaleString('es-ES')}/sem · Deuda bancaria $${bankLoanDebt.toLocaleString('es-ES')}`}
        icon={<Wrench className="w-5 h-5 text-[#E5A93C]" />}
        badge={
          bankLoanDebt > 0 ? (
            <Badge tone="amber">Deuda ${Math.round(bankLoanDebt / 1000)}k</Badge>
          ) : (
            <Badge tone="sky">Sin deuda bancaria</Badge>
          )
        }
        isOpen={openInstalaciones}
        onToggle={onToggleInstalaciones}
      >
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-white">Complejo Operativo (Nivel 1 al 4)</span>
            <span className="text-slate-400 font-mono-tabular">
              Coste semanal actual: -${weeklyFacilityUpkeep.toLocaleString('es-ES')}/sem.
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {(Object.keys(FACILITY_META) as (keyof PromotionFacilities)[]).map((key) => {
              const meta = FACILITY_META[key];
              const lvl = facilities[key];
              const nextCost = getFacilityUpgradeCost(key, lvl);
              const canAfford = state.budget >= nextCost && lvl < 4;

              return (
                <div
                  key={key}
                  className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white truncate">{meta.label}</span>
                      <Badge tone={lvl >= 4 ? 'emerald' : lvl >= 2 ? 'gold' : 'neutral'}>
                        Nv. {lvl}/4
                      </Badge>
                    </div>
                    <div className="font-mono-tabular text-xl font-extrabold text-white">
                      -${((lvl - 1) * meta.weeklyUpkeepPerExtraLevel).toLocaleString('es-ES')}
                      <span className="text-xs font-normal text-slate-400 ml-1">/sem</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{meta.shortDesc}</p>
                  </div>

                  {lvl >= 4 ? (
                    <div className="min-h-[44px] px-3 py-2 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      Nivel Máximo
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        soundEngine.playSignContract();
                        onUpgradeFacility(key);
                      }}
                      className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Mejorar Nv.{lvl + 1} (${nextCost.toLocaleString('es-ES')})
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-4 pt-2 border-t border-white/10 text-xs">
          <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-semibold text-white flex items-center gap-1.5">
                <Landmark className="w-4 h-4 text-[#E5A93C]" />
                Línea de Crédito Bancario
              </div>
              <span className="font-mono-tabular text-xs text-slate-400">
                Cupo máx. ${maxCreditLimit.toLocaleString('es-ES')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center bg-[#141923] border border-white/10 rounded-lg p-2.5">
              <div>
                <div className="text-xs text-slate-400">Deuda Viva</div>
                <div
                  className={`font-mono-tabular font-bold ${
                    bankLoanDebt > 0 ? 'text-amber-300' : 'text-emerald-400'
                  }`}
                >
                  ${bankLoanDebt.toLocaleString('es-ES')}
                </div>
              </div>
              <div className="border-x border-white/10">
                <div className="text-xs text-slate-400">Cuota Sem.</div>
                <div className="font-mono-tabular font-bold text-white">
                  -${bankLoanWeeklyPayment.toLocaleString('es-ES')}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Disponible</div>
                <div className="font-mono-tabular font-bold text-sky-300">
                  ${availableCredit.toLocaleString('es-ES')}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[50000, 100000, 200000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={availableCredit < amt}
                  onClick={() => {
                    soundEngine.playSignContract();
                    onTakeBankLoan(amt);
                  }}
                  className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-[#E5A93C]/35 text-xs font-semibold text-[#E5A93C] disabled:opacity-35 cursor-pointer"
                >
                  Pedir ${Math.round(amt / 1000)}k
                </button>
              ))}
              {bankLoanDebt > 0 && (
                <>
                  <button
                    type="button"
                    disabled={state.budget < Math.min(25000, bankLoanDebt)}
                    onClick={() => {
                      soundEngine.playClick();
                      onRepayBankLoan(Math.min(25000, bankLoanDebt));
                    }}
                    className="min-h-[44px] px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-xs font-semibold text-emerald-300 disabled:opacity-40 cursor-pointer"
                  >
                    Amortizar ${Math.round(Math.min(25000, bankLoanDebt) / 1000)}k
                  </button>
                  <button
                    type="button"
                    disabled={state.budget < bankLoanDebt}
                    onClick={() => {
                      soundEngine.playSignContract();
                      onRepayBankLoan(bankLoanDebt);
                    }}
                    className="min-h-[44px] px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0B0E14] text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Liquidar Total
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="font-semibold text-white flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-emerald-400" />
                Top Ventas de Merchandising
              </div>
              <span className="text-xs text-slate-400">Tienda Nv. {facilities.merchLevel}</span>
            </div>
            {(state.merchTopSellers ?? []).length === 0 ? (
              <p className="text-slate-400 text-xs">
                Emite tu próximo show para registrar las estrellas y facciones líderes en ventas de mercancía.
              </p>
            ) : (
              <div className="space-y-1.5">
                {(state.merchTopSellers ?? []).slice(0, 4).map((item, idx) => (
                  <div
                    key={`${item.name}_${idx}`}
                    className="px-3 py-2 rounded-lg bg-[#141923] border border-white/10 flex items-center justify-between gap-2"
                  >
                    <span className="text-slate-200 truncate">
                      <span className="font-mono-tabular text-slate-500 mr-1.5">#{idx + 1}</span>
                      {item.name}
                    </span>
                    <span className="font-mono-tabular font-bold text-emerald-400 shrink-0">
                      +${item.amount.toLocaleString('es-ES')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </AccordionSection>
    </>
  );
};
