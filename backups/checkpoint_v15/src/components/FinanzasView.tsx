import React, { useState } from 'react';
import { AlertTriangle, Building2, Clock, FileSignature, TrendingUp, Wallet } from './ui/icons';
import {
  ARENA_TIERS,
  SPONSOR_BRANDS,
  TV_DEALS,
  getDifficultyEconomyProfile,
} from '../data/brands';
import { DEFAULT_FACILITIES, getFacilitiesWeeklyUpkeep } from '../engine/scoutingSystem';
import { CareerState, PromotionFacilities, Wrestler } from '../types/game';
import { useI18n } from '../i18n';
import { Stat } from './ui';
import { FinanceCashflowCard } from './finanzas/FinanceCashflowCard';
import { FinanceGrowthAndInfra } from './finanzas/FinanceGrowthAndInfra';
import { FinanceMedicalHistory } from './finanzas/FinanceMedicalHistory';
import { FinancePayrollAndBank } from './finanzas/FinancePayrollAndBank';

interface FinanzasViewProps {
  state: CareerState;
  onUpgradeArena: (tierIndex: number) => void;
  onSignTvDeal: (dealIndex: number) => void;
  onUpgradeTraining: () => void;
  onUpgradeFacility: (key: keyof PromotionFacilities) => void;
  onTakeBankLoan: (amount: number) => void;
  onRepayBankLoan: (amount: number) => void;
  onToggleSponsorContract: (sponsorId: string) => void;
  onBatchRenewContracts?: (wrestlerIds: string[], addedWeeks?: number) => void;
  onOpenProfile?: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenEconomyDepth?: () => void;
}

export const FinanzasView: React.FC<FinanzasViewProps> = ({
  state,
  onUpgradeArena,
  onSignTvDeal,
  onUpgradeTraining,
  onUpgradeFacility,
  onTakeBankLoan,
  onRepayBankLoan,
  onToggleSponsorContract,
  onBatchRenewContracts,
  onOpenProfile,
  onOpenEconomyDepth,
}) => {
  const { t } = useI18n();
  const avgRating =
    state.history.length > 0
      ? state.history.slice(0, 4).reduce((s, h) => s + h.overallRating, 0) /
        Math.min(4, state.history.length)
      : 0;

  const trainingUpgradeCost = state.trainingLevel === 1 ? 55000 : 120000;
  const weeklyBasePayroll = state.roster
    .filter((w) => !w.originLeagueName)
    .reduce((s, w) => s + w.salary, 0);
  const weeklyLoanPayroll = (state.activeLoans ?? []).reduce((s, loan) => {
    const borrowed = state.roster.find((w) => w.id === loan.wrestlerId);
    return s + (borrowed ? Math.round((borrowed.salary * loan.salarySharePct) / 100) : 0);
  }, 0);
  const totalWinBonusExposure = state.roster.reduce(
    (s, w) => s + (w.contract?.winBonus ?? 0),
    0
  );
  const expiringSoonRoster = state.roster
    .filter((w) => !w.originLeagueName && w.contractWeeks <= 24)
    .sort((a, b) => a.contractWeeks - b.contractWeeks);

  const eco = getDifficultyEconomyProfile(state.brand.difficulty);
  const currentArena = ARENA_TIERS[state.arenaTierIndex] ?? ARENA_TIERS[0];
  const currentTvDeal = TV_DEALS[state.tvDealIndex] ?? TV_DEALS[0];
  const nextArena = ARENA_TIERS[state.arenaTierIndex + 1] ?? null;
  const nextTvDeal = TV_DEALS[state.tvDealIndex + 1] ?? null;
  const debtInterestPct = Number((eco.debtInterestRate * 100).toFixed(1));

  const latestFin = state.history[0]?.financials ?? null;
  const fixedWeeklySponsors = SPONSOR_BRANDS.filter((s) =>
    state.activeSponsorIds.includes(s.id)
  ).reduce((acc, s) => acc + s.weeklyContractBonus, 0);

  const lastTotalIncome = latestFin
    ? latestFin.ticketRevenue +
      latestFin.tvRevenue +
      latestFin.merchRevenue +
      latestFin.sponsorRevenue
    : currentTvDeal.weeklyPayout + fixedWeeklySponsors;

  const facilities = state.facilities ?? DEFAULT_FACILITIES;
  const weeklyFacilityUpkeep = getFacilitiesWeeklyUpkeep(facilities);
  const bankLoanDebt = state.bankLoanDebt ?? 0;
  const bankLoanWeeklyPayment = state.bankLoanWeeklyPayment ?? 0;
  const maxCreditLimit =
    Math.round(
      (80000 + state.prestige * 2500 + Math.sqrt(Math.max(0, state.fans)) * 180) / 5000
    ) * 5000;
  const availableCredit = Math.max(0, maxCreditLimit - bankLoanDebt);
  const tvWeeksRemaining = state.tvContractWeeksRemaining ?? 24;
  const tvBreachWarnings = state.tvContractBreachWarnings ?? 0;

  const lastTotalExpense = latestFin
    ? latestFin.payrollExpense +
      (latestFin.winBonusExpense ?? 0) +
      (latestFin.loanPayrollExpense ?? 0) +
      latestFin.arenaRent +
      latestFin.productionExpense +
      (latestFin.medicalAndCrewExpense ?? 0) +
      (latestFin.facilityUpkeepExpense ?? 0) +
      (latestFin.bankLoanPaymentExpense ?? 0) +
      (latestFin.debtInterestExpense ?? 0) +
      (latestFin.visaExpense ?? 0)
    : weeklyBasePayroll +
      weeklyLoanPayroll +
      currentArena.weeklyRent +
      weeklyFacilityUpkeep +
      bankLoanWeeklyPayment;

  const weeklyNetFlow = latestFin ? latestFin.netProfit : lastTotalIncome - lastTotalExpense;
  const totalFixedWeeklyCost =
    weeklyBasePayroll +
    weeklyLoanPayroll +
    currentArena.weeklyRent +
    weeklyFacilityUpkeep +
    bankLoanWeeklyPayment;

  const runwayText = (() => {
    if (weeklyNetFlow >= 0) return latestFin ? t('finanzas.stat.positiveFlow') : t('finanzas.stat.baseForecast');
    const burn = Math.abs(weeklyNetFlow);
    const marginToBankruptcy = Math.max(0, state.budget - eco.bankruptcyLimit);
    const weeksLeft = Math.max(0, Math.floor(marginToBankruptcy / Math.max(1, burn)));
    return `~${weeksLeft} sem.`;
  })();

  const incomeSharePct =
    lastTotalIncome + lastTotalExpense > 0
      ? Math.round((lastTotalIncome / (lastTotalIncome + lastTotalExpense)) * 100)
      : 50;

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    nomina: expiringSoonRoster.length > 0,
    instalaciones_banco: bankLoanDebt > 0,
    hitos: false,
    patrocinadores: false,
    infraestructura: false,
    medico_historial: false,
  });

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="rs-land-compact-stack space-y-5">
      <div className="rs-land-header-pad pb-4 border-b border-white/10 flex flex-wrap items-center sm:items-end justify-between gap-2.5">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#E5A93C] mb-0.5">
            {t('finanzas.eyebrow', { difficulty: eco.label })}
          </div>
          <h1 className="rs-land-title font-display font-bold text-3xl text-white tracking-tight truncate">
            {t('finanzas.title')}
          </h1>
          <p className="rs-land-hide text-xs sm:text-sm text-slate-400 mt-1">
            {t('finanzas.subtitle')}
          </p>
        </div>
        {onOpenEconomyDepth && (
          <button
            type="button"
            data-testid="finanzas-economy-depth-btn"
            onClick={onOpenEconomyDepth}
            className="min-h-[44px] px-4 rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-[#E5A93C]/50 text-[#F5C663] text-xs font-bold flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <FileSignature className="w-4 h-4" />
            <span>{t('economy.openBtn')}</span>
          </button>
        )}
      </div>

      {state.budget < 0 && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/40 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div className="text-xs text-red-200 space-y-1">
            <div className="font-bold text-red-300">
              Alerta Financiera · Números Rojos ({state.consecutiveDebtWeeks ?? 1} sem. en deuda)
            </div>
            <p>
              En dificultad <strong>{eco.label}</strong>, operar en negativo genera un{' '}
              <strong>{debtInterestPct}% de interés semanal</strong> sobre tu saldo negativo y reduce prestigio y moral. Si la deuda supera{' '}
              <strong>-${Math.abs(eco.bankruptcyLimit).toLocaleString('es-ES')}</strong> la empresa entrará en bancarrota.
            </p>
          </div>
        </div>
      )}

      <div className="rs-kpi-row-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat
          label={t('finanzas.stat.cash')}
          value={`$${state.budget.toLocaleString('es-ES')}`}
          delta={`Quiebra -$${Math.round(Math.abs(eco.bankruptcyLimit) / 1000)}k`}
          deltaTone={state.budget >= 0 ? 'neutral' : 'negative'}
          tone={state.budget >= 50000 ? 'emerald' : state.budget >= 0 ? 'amber' : 'red'}
          icon={<Wallet className="w-4 h-4" />}
        />
        <Stat
          label={latestFin ? t('finanzas.stat.lastBalance') : t('finanzas.stat.baseBalance')}
          value={`${weeklyNetFlow >= 0 ? '+' : '-'}$${Math.abs(weeklyNetFlow).toLocaleString('es-ES')}`}
          delta={latestFin ? `${latestFin.attendance.toLocaleString('es-ES')} ${t('common.fans')}` : t('finanzas.stat.noGate')}
          deltaTone={weeklyNetFlow >= 0 ? 'positive' : 'negative'}
          tone={weeklyNetFlow >= 0 ? 'emerald' : 'red'}
          icon={<TrendingUp className="w-4 h-4" />}
        />
        <Stat
          label={t('finanzas.stat.fixedCost')}
          value={`-$${totalFixedWeeklyCost.toLocaleString('es-ES')}`}
          delta={`Arena $${Math.round(currentArena.weeklyRent / 1000)}k`}
          deltaTone="neutral"
          tone="amber"
          icon={<Building2 className="w-4 h-4" />}
        />
        <Stat
          label={t('finanzas.stat.runway')}
          value={runwayText}
          delta={`4 sem: -$${Math.round((totalFixedWeeklyCost * 4) / 1000)}k`}
          deltaTone={weeklyNetFlow >= 0 ? 'positive' : 'negative'}
          tone={weeklyNetFlow >= 0 ? 'sky' : 'amber'}
          icon={<Clock className="w-4 h-4" />}
        />
      </div>

      <FinanceCashflowCard
        state={state}
        lastTotalIncome={lastTotalIncome}
        lastTotalExpense={lastTotalExpense}
        weeklyNetFlow={weeklyNetFlow}
        incomeSharePct={incomeSharePct}
      />

      <div className="space-y-3">
        <FinancePayrollAndBank
          state={state}
          weeklyBasePayroll={weeklyBasePayroll}
          weeklyLoanPayroll={weeklyLoanPayroll}
          totalWinBonusExposure={totalWinBonusExposure}
          expiringSoonRoster={expiringSoonRoster}
          facilities={facilities}
          weeklyFacilityUpkeep={weeklyFacilityUpkeep}
          bankLoanDebt={bankLoanDebt}
          bankLoanWeeklyPayment={bankLoanWeeklyPayment}
          maxCreditLimit={maxCreditLimit}
          availableCredit={availableCredit}
          openNomina={Boolean(openSections.nomina)}
          openInstalaciones={Boolean(openSections.instalaciones_banco)}
          onToggleNomina={() => toggleSection('nomina')}
          onToggleInstalaciones={() => toggleSection('instalaciones_banco')}
          onUpgradeFacility={onUpgradeFacility}
          onTakeBankLoan={onTakeBankLoan}
          onRepayBankLoan={onRepayBankLoan}
          onBatchRenewContracts={onBatchRenewContracts}
          onOpenProfile={onOpenProfile}
        />

        <FinanceGrowthAndInfra
          state={state}
          eco={eco}
          debtInterestPct={debtInterestPct}
          avgRating={avgRating}
          fixedWeeklySponsors={fixedWeeklySponsors}
          currentArena={currentArena}
          currentTvDeal={currentTvDeal}
          nextArena={nextArena}
          nextTvDeal={nextTvDeal}
          tvWeeksRemaining={tvWeeksRemaining}
          tvBreachWarnings={tvBreachWarnings}
          openHitos={Boolean(openSections.hitos)}
          openPatrocinadores={Boolean(openSections.patrocinadores)}
          openInfraestructura={Boolean(openSections.infraestructura)}
          onToggleHitos={() => toggleSection('hitos')}
          onTogglePatrocinadores={() => toggleSection('patrocinadores')}
          onToggleInfraestructura={() => toggleSection('infraestructura')}
          onUpgradeArena={onUpgradeArena}
          onSignTvDeal={onSignTvDeal}
          onToggleSponsorContract={onToggleSponsorContract}
        />

        <FinanceMedicalHistory
          state={state}
          trainingUpgradeCost={trainingUpgradeCost}
          isOpen={Boolean(openSections.medico_historial)}
          onToggle={() => toggleSection('medico_historial')}
          onUpgradeTraining={onUpgradeTraining}
        />
      </div>
    </div>
  );
};
