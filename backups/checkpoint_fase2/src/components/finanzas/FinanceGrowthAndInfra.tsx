import React from 'react';
import { Building2, Check, Megaphone, TrendingUp, Tv } from '../ui/icons';
import {
  ARENA_TIERS,
  CITY_PROFILES,
  SPONSOR_BRANDS,
  TV_DEALS,
  DifficultyEconomyProfile,
} from '../../data/brands';
import { CareerState } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { Badge, Meter } from '../ui';
import { AccordionSection } from './AccordionSection';

interface FinanceGrowthAndInfraProps {
  state: CareerState;
  eco: DifficultyEconomyProfile;
  debtInterestPct: number;
  avgRating: number;
  fixedWeeklySponsors: number;
  currentArena: (typeof ARENA_TIERS)[number];
  currentTvDeal: (typeof TV_DEALS)[number];
  nextArena: (typeof ARENA_TIERS)[number] | null;
  nextTvDeal: (typeof TV_DEALS)[number] | null;
  tvWeeksRemaining: number;
  tvBreachWarnings: number;
  openHitos: boolean;
  openPatrocinadores: boolean;
  openInfraestructura: boolean;
  onToggleHitos: () => void;
  onTogglePatrocinadores: () => void;
  onToggleInfraestructura: () => void;
  onUpgradeArena: (tierIndex: number) => void;
  onSignTvDeal: (dealIndex: number) => void;
  onToggleSponsorContract: (sponsorId: string) => void;
}

export const FinanceGrowthAndInfra: React.FC<FinanceGrowthAndInfraProps> = ({
  state,
  eco,
  debtInterestPct,
  avgRating,
  fixedWeeklySponsors,
  currentArena,
  currentTvDeal,
  nextArena,
  nextTvDeal,
  tvWeeksRemaining,
  tvBreachWarnings,
  openHitos,
  openPatrocinadores,
  openInfraestructura,
  onToggleHitos,
  onTogglePatrocinadores,
  onToggleInfraestructura,
  onUpgradeArena,
  onSignTvDeal,
  onToggleSponsorContract,
}) => {
  return (
    <>
      <AccordionSection
        id="hitos"
        title="Curva de Crecimiento y Próximos Hitos"
        subtitle={`${eco.label}: Ingresos ×${eco.revenueMult.toFixed(2)} · Gastos ×${eco.expenseMult.toFixed(2)} · Interés ${debtInterestPct}%`}
        icon={<TrendingUp className="w-5 h-5 text-emerald-400" />}
        badge={<Badge tone="sky">{nextArena ? nextArena.name : 'Recinto Máx.'}</Badge>}
        isOpen={openHitos}
        onToggle={onToggleHitos}
      >
        <div className="grid md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#E5A93C]">Próximo Recinto</span>
              <span className="font-mono-tabular text-slate-300 truncate">
                {nextArena ? nextArena.name : 'Nivel Máximo Alcanzado'}
              </span>
            </div>
            {nextArena ? (
              <>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Prestigio requerido</span>
                    <span className="font-mono-tabular text-white font-semibold">
                      {state.prestige} / {nextArena.minPrestige}
                    </span>
                  </div>
                  <Meter
                    value={state.prestige}
                    max={Math.max(1, nextArena.minPrestige)}
                    tone="gold"
                    showValue={false}
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Caja de ampliación</span>
                    <span className="font-mono-tabular text-white font-semibold">
                      ${Math.max(0, state.budget).toLocaleString('es-ES')} / $
                      {nextArena.upgradeCost.toLocaleString('es-ES')}
                    </span>
                  </div>
                  <Meter
                    value={Math.max(0, state.budget)}
                    max={Math.max(1, nextArena.upgradeCost)}
                    tone="emerald"
                    showValue={false}
                  />
                </div>
              </>
            ) : (
              <p className="text-slate-400">
                Ya operas en el recinto de máxima capacidad del circuito.
              </p>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sky-400">Próximo Contrato de TV</span>
              <span className="font-mono-tabular text-slate-300 truncate">
                {nextTvDeal ? nextTvDeal.name : 'Tope Televisivo Alcanzado'}
              </span>
            </div>
            {nextTvDeal ? (
              <>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Prestigio requerido</span>
                    <span className="font-mono-tabular text-white font-semibold">
                      {state.prestige} / {nextTvDeal.minPrestige}
                    </span>
                  </div>
                  <Meter
                    value={state.prestige}
                    max={Math.max(1, nextTvDeal.minPrestige)}
                    tone="sky"
                    showValue={false}
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Rating medio reciente</span>
                    <span className="font-mono-tabular text-white font-semibold">
                      {avgRating.toFixed(2)}★ / {nextTvDeal.minAvgRating.toFixed(1)}★
                    </span>
                  </div>
                  <Meter
                    value={avgRating}
                    max={Math.max(0.5, nextTvDeal.minAvgRating)}
                    tone="emerald"
                    showValue={false}
                  />
                </div>
              </>
            ) : (
              <p className="text-slate-400">
                Cuentas con el mayor acuerdo televisivo disponible.
              </p>
            )}
          </div>
        </div>
      </AccordionSection>

      <AccordionSection
        id="patrocinadores"
        title="Patrocinadores Oficiales"
        subtitle={`Activos: ${state.activeSponsorIds.length}/2 · Bono fijo semanal +$${fixedWeeklySponsors.toLocaleString('es-ES')}`}
        icon={<Megaphone className="w-5 h-5" />}
        badge={<Badge tone="gold">{state.activeSponsorIds.length}/2 activos</Badge>}
        isOpen={openPatrocinadores}
        onToggle={onTogglePatrocinadores}
      >
        <p className="text-xs text-slate-400">
          Máximo 2 contratos fijos simultáneos. También puedes hacer activaciones en vivo desde la Cartelera.
        </p>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {SPONSOR_BRANDS.map((sp) => {
            const isActive = state.activeSponsorIds.includes(sp.id);
            const meetsPrestige = state.prestige >= sp.minPrestige;
            const atCap = state.activeSponsorIds.length >= 2 && !isActive;

            return (
              <div
                key={sp.id}
                className={`rounded-2xl p-4 border flex flex-col justify-between gap-4 ${
                  isActive ? 'bg-[#1B2230] border-[#E5A93C]' : 'bg-[#0B0E14] border-white/10'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-400 truncate">{sp.sector}</span>
                    {isActive ? (
                      <Badge tone="gold">Activo</Badge>
                    ) : (
                      <Badge tone={meetsPrestige ? 'neutral' : 'amber'}>
                        P{sp.minPrestige}+
                      </Badge>
                    )}
                  </div>
                  <h3 className="font-display text-xl font-bold text-white leading-tight">
                    {sp.name}
                  </h3>
                  <div className="font-mono-tabular text-2xl font-extrabold text-emerald-400">
                    +${sp.weeklyContractBonus.toLocaleString('es-ES')}
                    <span className="text-xs font-normal text-slate-400 ml-1">/sem</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                    {sp.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!isActive && (!meetsPrestige || atCap)}
                  onClick={() => {
                    soundEngine.playSignContract();
                    onToggleSponsorContract(sp.id);
                  }}
                  className={`w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#E5A93C]/20 text-[#E5A93C] border border-[#E5A93C]/40 hover:bg-[#E5A93C]/30'
                      : 'bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] disabled:opacity-40'
                  }`}
                >
                  {isActive
                    ? 'Contrato Activo (Terminar)'
                    : !meetsPrestige
                    ? `Requiere ${sp.minPrestige} Prestigio`
                    : atCap
                    ? 'Límite de 2 marcas'
                    : 'Firmar Patrocinio'}
                </button>
              </div>
            );
          })}
        </div>
      </AccordionSection>

      <AccordionSection
        id="infraestructura"
        title={`Recinto Sede y Contratos de TV (${state.brand.city})`}
        subtitle={`${currentArena.name} (${currentArena.capacity.toLocaleString('es-ES')} cap.) · ${currentTvDeal.name}`}
        icon={<Tv className="w-5 h-5 text-sky-400" />}
        badge={<Badge tone="gold">${currentTvDeal.weeklyPayout.toLocaleString('es-ES')}/s TV</Badge>}
        isOpen={openInfraestructura}
        onToggle={onToggleInfraestructura}
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#E5A93C]" />
              <h3 className="font-display text-xl font-bold text-white">
                Recintos · {state.brand.city}
              </h3>
            </div>
            {CITY_PROFILES[state.brand.city] && (
              <span className="text-xs text-slate-400">
                {CITY_PROFILES[state.brand.city].localArena} (Mercado ×
                {CITY_PROFILES[state.brand.city].marketMult.toFixed(2)})
              </span>
            )}
          </div>
          {CITY_PROFILES[state.brand.city] && (
            <p className="text-xs text-slate-400">{CITY_PROFILES[state.brand.city].flavor}</p>
          )}

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {ARENA_TIERS.map((arena, idx) => {
              const isCurrent = state.arenaTierIndex === idx;
              const isUnlocked = idx < state.arenaTierIndex;
              const meetsPrestige = state.prestige >= arena.minPrestige;
              const canBuy =
                idx === state.arenaTierIndex + 1 &&
                meetsPrestige &&
                state.budget >= arena.upgradeCost;

              return (
                <div
                  key={arena.id}
                  className={`rounded-2xl p-4 border flex flex-col justify-between gap-4 ${
                    isCurrent ? 'bg-[#1B2230] border-[#E5A93C]' : 'bg-[#0B0E14] border-white/10'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-400">
                        Prestigio {arena.minPrestige}+
                      </span>
                      {isCurrent && <Badge tone="gold">Actual</Badge>}
                      {isUnlocked && <Badge tone="neutral">Superado</Badge>}
                    </div>
                    <h4 className="font-display text-lg font-bold text-white leading-tight">
                      {arena.name}
                    </h4>
                    <div className="font-mono-tabular text-2xl font-extrabold text-white">
                      {arena.capacity.toLocaleString('es-ES')}
                      <span className="text-xs font-normal text-slate-400 ml-1">asientos</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                      {arena.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10 space-y-2.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Alquiler semanal</span>
                      <span className="font-mono-tabular text-white font-semibold">
                        ${arena.weeklyRent.toLocaleString('es-ES')}
                      </span>
                    </div>

                    {isCurrent ? (
                      <div className="min-h-[44px] py-2 px-3 rounded-xl bg-[#E5A93C]/15 text-[#E5A93C] text-xs font-semibold flex items-center justify-center gap-1.5">
                        <Check className="w-3.5 h-3.5" />
                        Recinto Actual
                      </div>
                    ) : isUnlocked ? (
                      <div className="min-h-[44px] py-2 px-3 rounded-xl bg-white/5 text-slate-400 text-xs flex items-center justify-center">
                        Superado
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => {
                          soundEngine.playSignContract();
                          onUpgradeArena(idx);
                        }}
                        className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold transition-colors disabled:opacity-40 cursor-pointer"
                      >
                        {!meetsPrestige
                          ? `Requiere ${arena.minPrestige} Prestigio`
                          : idx > state.arenaTierIndex + 1
                          ? 'Mejora el nivel anterior'
                          : `Ampliar ($${arena.upgradeCost.toLocaleString('es-ES')})`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-3 pt-4 border-t border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 text-sky-400" />
              <h3 className="font-display text-xl font-bold text-white">
                Contratos de Televisión
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span>
                Vigencia:{' '}
                <strong className="font-mono-tabular text-white">{tvWeeksRemaining} sem.</strong>
              </span>
              <span>
                Cláusula mín.:{' '}
                <strong className="font-mono-tabular text-sky-300">
                  {currentTvDeal.minAvgRating.toFixed(1)}★
                </strong>
              </span>
              {tvBreachWarnings > 0 && (
                <Badge tone="red">Advertencias TV: {tvBreachWarnings}</Badge>
              )}
              <span>
                Media reciente:{' '}
                <span className="font-mono-tabular text-white font-semibold">
                  {avgRating > 0 ? `${avgRating.toFixed(2)}★` : 'Sin shows aún'}
                </span>
              </span>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {TV_DEALS.map((deal, idx) => {
              const isCurrent = state.tvDealIndex === idx;
              const isLower = idx < state.tvDealIndex;
              const meetsRequirements =
                state.prestige >= deal.minPrestige && avgRating >= deal.minAvgRating;

              return (
                <div
                  key={deal.id}
                  className={`rounded-2xl p-4 border flex flex-col justify-between gap-4 ${
                    isCurrent
                      ? 'bg-[#1B2230] border-sky-400/70'
                      : 'bg-[#0B0E14] border-white/10'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-400">
                        P{deal.minPrestige}+ · {deal.minAvgRating.toFixed(1)}★+
                      </span>
                      {isCurrent && <Badge tone="sky">Vigente</Badge>}
                    </div>
                    <h4 className="font-display text-lg font-bold text-white leading-tight">
                      {deal.name}
                    </h4>
                    <div className="font-mono-tabular text-2xl font-extrabold text-emerald-400">
                      +${deal.weeklyPayout.toLocaleString('es-ES')}
                      <span className="text-xs font-normal text-slate-400 ml-1">/sem</span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                      {deal.description}
                    </p>
                  </div>

                  {isCurrent ? (
                    <div className="min-h-[44px] py-2 px-3 rounded-xl bg-sky-500/15 text-sky-300 text-xs font-semibold flex items-center justify-center gap-1.5">
                      <Check className="w-3.5 h-3.5" />
                      Contrato Vigente
                    </div>
                  ) : isLower ? (
                    <div className="min-h-[44px] py-2 px-3 rounded-xl bg-white/5 text-slate-400 text-xs flex items-center justify-center">
                      Nivel Inferior
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!meetsRequirements}
                      onClick={() => {
                        soundEngine.playSignContract();
                        onSignTvDeal(idx);
                      }}
                      className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-[#0B0E14] text-xs font-bold transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      {meetsRequirements ? 'Firmar Acuerdo' : 'Requisitos Pendientes'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </AccordionSection>
    </>
  );
};
