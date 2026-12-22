import React from 'react';
import { Wallet } from '../ui/icons';
import { CareerState } from '../../types/game';
import { Badge, Card, CardBody, CardHeader } from '../ui';

interface FinanceCashflowCardProps {
  state: CareerState;
  lastTotalIncome: number;
  lastTotalExpense: number;
  weeklyNetFlow: number;
  incomeSharePct: number;
}

export const FinanceCashflowCard: React.FC<FinanceCashflowCardProps> = ({
  state,
  lastTotalIncome,
  lastTotalExpense,
  weeklyNetFlow,
  incomeSharePct,
}) => {
  const latestFin = state.history[0]?.financials ?? null;

  return (
    <Card>
      <CardHeader
        title={
          latestFin
            ? `Ingresos vs Gastos — Semana #${state.history[0].week}`
            : 'Estructura Base: Ingresos Garantizados vs Costes Fijos'
        }
        subtitle={
          latestFin
            ? 'Comparativa real del último show emitido'
            : 'TV + Patrocinadores garantizados frente a Nómina + Recinto (sin contar taquilla)'
        }
        icon={<Wallet className="w-5 h-5" />}
        action={
          <Badge tone={weeklyNetFlow >= 0 ? 'emerald' : 'red'}>
            {weeklyNetFlow >= 0 ? 'Superávit' : 'Déficit'}
          </Badge>
        }
      />
      <CardBody className="space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-emerald-300 font-semibold font-mono-tabular">
              Ingresos: +${lastTotalIncome.toLocaleString('es-ES')} ({incomeSharePct}%)
            </span>
            <span className="text-red-300 font-semibold font-mono-tabular">
              Gastos: -${lastTotalExpense.toLocaleString('es-ES')} ({100 - incomeSharePct}%)
            </span>
          </div>
          <div className="h-3.5 w-full rounded-full bg-[#0B0E14] border border-white/10 overflow-hidden flex">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${incomeSharePct}%` }}
            />
            <div
              className="h-full bg-red-500/85 transition-all duration-300"
              style={{ width: `${100 - incomeSharePct}%` }}
            />
          </div>
        </div>

        {latestFin ? (
          <div className="grid sm:grid-cols-2 gap-3 text-xs pt-1">
            <div className="p-3 rounded-xl bg-[#0B0E14] border border-emerald-500/20 space-y-1.5">
              <div className="font-semibold text-emerald-300">Desglose de Ingresos</div>
              <div className="flex justify-between text-slate-300">
                <span>Taquilla ({latestFin.attendance.toLocaleString('es-ES')} fans)</span>
                <span className="font-mono-tabular text-white">
                  +${latestFin.ticketRevenue.toLocaleString('es-ES')}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Derechos de TV</span>
                <span className="font-mono-tabular text-white">
                  +${latestFin.tvRevenue.toLocaleString('es-ES')}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Merchandising</span>
                <span className="font-mono-tabular text-white">
                  +${latestFin.merchRevenue.toLocaleString('es-ES')}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Patrocinadores</span>
                <span className="font-mono-tabular text-white">
                  +${latestFin.sponsorRevenue.toLocaleString('es-ES')}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#0B0E14] border border-red-500/20 space-y-1.5">
              <div className="font-semibold text-red-300">Desglose de Gastos</div>
              <div className="flex justify-between text-slate-300">
                <span>Nómina + Bonos + Cesiones</span>
                <span className="font-mono-tabular text-white">
                  -$
                  {(
                    latestFin.payrollExpense +
                    (latestFin.winBonusExpense ?? 0) +
                    (latestFin.loanPayrollExpense ?? 0)
                  ).toLocaleString('es-ES')}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Alquiler de Recinto</span>
                <span className="font-mono-tabular text-white">
                  -${latestFin.arenaRent.toLocaleString('es-ES')}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Producción y Equipo Médico</span>
                <span className="font-mono-tabular text-white">
                  -$
                  {(
                    latestFin.productionExpense + (latestFin.medicalAndCrewExpense ?? 0)
                  ).toLocaleString('es-ES')}
                </span>
              </div>
              {(latestFin.facilityUpkeepExpense ?? 0) > 0 && (
                <div className="flex justify-between text-slate-300">
                  <span>Mantenimiento de Instalaciones</span>
                  <span className="font-mono-tabular text-white">
                    -${(latestFin.facilityUpkeepExpense ?? 0).toLocaleString('es-ES')}
                  </span>
                </div>
              )}
              {(latestFin.bankLoanPaymentExpense ?? 0) > 0 && (
                <div className="flex justify-between text-amber-300">
                  <span>Cuota Préstamo Bancario</span>
                  <span className="font-mono-tabular">
                    -${(latestFin.bankLoanPaymentExpense ?? 0).toLocaleString('es-ES')}
                  </span>
                </div>
              )}
              {((latestFin.debtInterestExpense ?? 0) > 0 || (latestFin.visaExpense ?? 0) > 0) && (
                <div className="flex justify-between text-red-300">
                  <span>Intereses / Visas</span>
                  <span className="font-mono-tabular">
                    -$
                    {(
                      (latestFin.debtInterestExpense ?? 0) + (latestFin.visaExpense ?? 0)
                    ).toLocaleString('es-ES')}
                  </span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3 text-xs pt-1">
            <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 flex justify-between gap-2">
              <span className="text-slate-400">TV + Patrocinadores garantizados</span>
              <span className="font-mono-tabular text-emerald-400 font-bold shrink-0">
                +${lastTotalIncome.toLocaleString('es-ES')}/sem.
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 flex justify-between gap-2">
              <span className="text-slate-400">Nómina + Cesiones + Recinto</span>
              <span className="font-mono-tabular text-red-300 font-bold shrink-0">
                -${lastTotalExpense.toLocaleString('es-ES')}/sem.
              </span>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
};
