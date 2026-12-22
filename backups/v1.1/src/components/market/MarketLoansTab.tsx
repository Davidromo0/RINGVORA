import React, { useMemo, useState } from 'react';
import { Globe } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { evaluateCompanyCommercialAccess } from '../../engine/negotiations';
import { CareerState, CountryCode, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { WrestlerAvatar } from '../WrestlerAvatar';

interface MarketLoansTabProps {
  state: CareerState;
  onLoanForeignStar: (
    leagueId: string,
    wrestlerId: string,
    durationWeeks?: number,
    feeOverride?: number,
    salarySharePct?: number
  ) => void;
  onExtendLoan: (loanId: string, extraWeeks?: number) => void;
  onOpenProfile: (w: Wrestler, isOwned: boolean) => void;
  onOpenLeague?: (leagueId: string) => void;
}

export const MarketLoansTab: React.FC<MarketLoansTabProps> = ({
  state,
  onLoanForeignStar,
  onExtendLoan,
  onOpenProfile,
  onOpenLeague,
}) => {
  const [loanWeeks, setLoanWeeks] = useState<number>(6);
  const [loanSharePct, setLoanSharePct] = useState<number>(65);
  const [loanCountryFilter, setLoanCountryFilter] = useState<'Todos' | CountryCode>('Todos');
  const womensLocked = state.womensDivisionUnlocked === false;

  const foreignLeagues = useMemo(
    () =>
      state.leagues.filter(
        (l) =>
          l.country !== state.brand.country &&
          (loanCountryFilter === 'Todos' || l.country === loanCountryFilter)
      ),
    [state.leagues, state.brand.country, loanCountryFilter]
  );

  return (
    <div className="space-y-6">
      {(state.activeLoans ?? []).length > 0 && (
        <div className="rounded-2xl bg-[#141923] border border-sky-400/35 p-5 space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            Préstamos Activos en tu Plantilla ({state.activeLoans.length})
          </h2>
          <div className="grid md:grid-cols-2 gap-3">
            {state.activeLoans.map((loan) => {
              const borrowed = state.roster.find((w) => w.id === loan.wrestlerId);
              const extFee = Math.round((loan.fee * 0.65) / 500) * 500;
              return (
                <div
                  key={loan.id}
                  className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 flex flex-wrap items-center justify-between gap-3 min-w-0"
                >
                  <div className="min-w-0">
                    {borrowed ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenProfile(borrowed, true);
                        }}
                        className="text-sm font-semibold text-white hover:text-[#E5A93C] hover:underline truncate block text-left cursor-pointer"
                      >
                        {borrowed.name}
                      </button>
                    ) : (
                      <div className="text-sm font-semibold text-white truncate">
                        {loan.wrestlerId}
                      </div>
                    )}
                    <div className="text-xs text-sky-400 flex flex-wrap items-center gap-1">
                      <span>Desde</span>
                      {onOpenLeague ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenLeague(loan.fromLeagueId);
                          }}
                          className="font-semibold text-sky-300 hover:text-[#E5A93C] hover:underline cursor-pointer"
                        >
                          {loan.fromLeagueName}
                        </button>
                      ) : (
                        <span>{loan.fromLeagueName}</span>
                      )}
                      <span>
                        · Restan {loan.weeksRemaining} sem. · {loan.salarySharePct}% sueldo
                      </span>
                    </div>
                  </div>
                  {loan.canExtend && (
                    <button
                      type="button"
                      disabled={state.budget < extFee}
                      onClick={() => {
                        soundEngine.playSignContract();
                        onExtendLoan(loan.id, 4);
                      }}
                      className="px-3 min-h-[36px] rounded-lg bg-sky-500 hover:bg-sky-400 text-[#0B0E14] text-xs font-bold whitespace-nowrap disabled:opacity-40 cursor-pointer"
                    >
                      Extender +4s (${Math.round(extFee / 1000)}k)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="p-4 rounded-xl bg-[#141923] border border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="text-slate-300">
          Las cesiones aportan{' '}
          <strong className="text-sky-300">+0.25★ de atracción internacional</strong> y permiten
          extender duración si cumplen expectativas.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Duración de cesión"
            value={loanWeeks}
            onChange={(e) => setLoanWeeks(Number(e.target.value))}
            className="px-2.5 min-h-[38px] rounded-lg bg-[#0B0E14] border border-white/15 text-white"
          >
            <option value={4}>4 semanas</option>
            <option value={6}>6 semanas</option>
            <option value={8}>8 semanas</option>
            <option value={12}>12 semanas</option>
          </select>
          <select
            aria-label="Cobertura salarial en cesión"
            value={loanSharePct}
            onChange={(e) => setLoanSharePct(Number(e.target.value))}
            className="px-2.5 min-h-[38px] rounded-lg bg-[#0B0E14] border border-white/15 text-white"
          >
            <option value={50}>Cubrir 50% sueldo</option>
            <option value={65}>Cubrir 65% sueldo</option>
            <option value={80}>Cubrir 80% sueldo</option>
            <option value={100}>Cubrir 100% sueldo</option>
          </select>
          <select
            aria-label="País de cesión"
            value={loanCountryFilter}
            onChange={(e) => setLoanCountryFilter(e.target.value as 'Todos' | CountryCode)}
            className="px-2.5 min-h-[38px] rounded-lg bg-[#0B0E14] border border-white/15 text-white"
          >
            <option value="Todos">Todos los países</option>
            {(Object.keys(COUNTRIES) as CountryCode[]).map((cc) => (
              <option key={cc} value={cc}>
                {COUNTRIES[cc].name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {foreignLeagues.flatMap((lig) => {
          const access = evaluateCompanyCommercialAccess(
            lig,
            state.prestige,
            state.budget,
            state.fans
          );
          return lig.topStars.map((star) => {
            const loanCost = Math.round((star.signingBonus * 0.45 * (loanWeeks / 4)) / 500) * 500;
            const alreadyBorrowed = state.roster.some((w) => w.id === star.id);
            const blockedWomens = womensLocked && star.gender === 'F';
            const canBorrow =
              access.allowed && !blockedWomens && state.budget >= loanCost && !alreadyBorrowed;

            return (
              <div
                key={star.id}
                className="rounded-2xl bg-[#141923] border border-white/10 p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0"
              >
                <div className="flex items-start gap-3 sm:gap-4 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenProfile(star, false);
                    }}
                    className="shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                  >
                    <WrestlerAvatar wrestler={star} size="xl" />
                  </button>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-1 text-xs font-medium text-sky-400">
                      {onOpenLeague ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenLeague(lig.id);
                          }}
                          className="flex items-center gap-1 min-w-0 truncate hover:text-[#E5A93C] hover:underline text-left cursor-pointer"
                        >
                          <Globe className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {COUNTRIES[lig.country].flagLabel} · {lig.name}
                          </span>
                        </button>
                      ) : (
                        <span className="flex items-center gap-1 min-w-0 truncate">
                          <Globe className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {COUNTRIES[lig.country].flagLabel} · {lig.name}
                          </span>
                        </span>
                      )}
                      <span className="font-mono-tabular font-bold text-[#E5A93C] shrink-0">
                        OVR {star.ovr}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onOpenProfile(star, false);
                      }}
                      className="font-display text-xl sm:text-2xl font-bold text-white hover:text-[#E5A93C] truncate block w-full text-left transition-colors cursor-pointer"
                    >
                      {star.name}
                    </button>
                    <div className="text-xs text-[#E5A93C] truncate">
                      {star.division} · {star.personality}
                    </div>
                    <div className="text-xs text-slate-400">
                      {star.style} · {star.age}a · Lucha {star.skill} · Pop {star.popularity}
                    </div>
                    {!access.allowed && (
                      <div className="text-xs text-amber-300">
                        Bloqueado: {access.missingReasons.join(' · ')}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <div>
                    <div className="text-xs text-slate-400">
                      Cargo ({loanWeeks} sem. · {loanSharePct}% ficha)
                    </div>
                    <div className="font-mono-tabular text-xs font-bold text-white">
                      ${loanCost.toLocaleString('es-ES')}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canBorrow}
                    onClick={() => {
                      soundEngine.playSignContract();
                      onLoanForeignStar(lig.id, star.id, loanWeeks, loanCost, loanSharePct);
                    }}
                    className="px-3.5 min-h-[40px] rounded-lg bg-sky-500 hover:bg-sky-400 text-[#0B0E14] text-xs font-bold transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer"
                  >
                    {alreadyBorrowed
                      ? 'Ya en tu Roster'
                      : !access.allowed
                      ? 'Empresa Bloqueada'
                      : blockedWomens
                      ? 'Req. Div. Femenil'
                      : 'Solicitar Cesión'}
                  </button>
                </div>
              </div>
            );
          });
        })}
      </div>
    </div>
  );
};
