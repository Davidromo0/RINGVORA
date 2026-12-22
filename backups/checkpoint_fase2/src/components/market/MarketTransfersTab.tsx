import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Clock, Lock, Search } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { formatContractMonthsAndWeeks } from '../../data/wrestlerFactory';
import { getGmGameplayBonuses } from '../../engine/gmSystem';
import {
  calculateMarketValue,
  calculateVisaCost,
  evaluateCompanyCommercialAccess,
  evaluateCompanyTransferOffer,
  evaluateWrestlerNegotiation,
  getTransferDifficultyLabel,
  isWrestlerTransferListed,
} from '../../engine/negotiations';
import {
  CareerState,
  CompanyTransferDecision,
  Division,
  RivalPromotion,
  Wrestler,
  WrestlerNegotiationOffer,
} from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { CurrencyInput } from '../CurrencyInput';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { NegotiationDialogue } from '../wrestler/NegotiationDialogue';

interface MarketTransfersTabProps {
  state: CareerState;
  leaguesWithRoster: RivalPromotion[];
  selectedLeague: RivalPromotion;
  onSelectLeague: (leagueId: string) => void;
  requestedId: string;
  onSelectRequested: (id: string) => void;
  stage1Decision: CompanyTransferDecision | null;
  setStage1Decision: (d: CompanyTransferDecision | null) => void;
  stage2Open: boolean;
  setStage2Open: (open: boolean) => void;
  offeredIds: string[];
  setOfferedIds: React.Dispatch<React.SetStateAction<string[]>>;
  cashOffer: number;
  setCashOffer: (v: number) => void;
  onExecuteTrade: (params: {
    leagueId: string;
    requestedWrestlerId: string;
    offeredWrestlerIds: string[];
    cashOffer: number;
    wrestlerOffer?: WrestlerNegotiationOffer;
  }) => void;
  onLoanForeignStar: (
    leagueId: string,
    wrestlerId: string,
    durationWeeks?: number,
    feeOverride?: number,
    salarySharePct?: number
  ) => void;
  onOpenProfile: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenLeague?: (leagueId: string) => void;
}

export const MarketTransfersTab: React.FC<MarketTransfersTabProps> = ({
  state,
  leaguesWithRoster,
  selectedLeague,
  onSelectLeague,
  requestedId,
  onSelectRequested,
  stage1Decision,
  setStage1Decision,
  stage2Open,
  setStage2Open,
  offeredIds,
  setOfferedIds,
  cashOffer,
  setCashOffer,
  onExecuteTrade,
  onLoanForeignStar,
  onOpenProfile,
  onOpenLeague,
}) => {
  const [tradeDivFilter, setTradeDivFilter] = useState<'Todas' | Division>('Todas');
  const [tradeSearch, setTradeSearch] = useState('');
  const [onlyTransferListed, setOnlyTransferListed] = useState(false);

  const womensLocked = state.womensDivisionUnlocked === false;

  const selectedLeagueRoster = useMemo(
    () =>
      selectedLeague.roster?.length ? selectedLeague.roster : selectedLeague.topStars,
    [selectedLeague]
  );

  const filteredLeagueStars = useMemo(() => {
    const q = tradeSearch.toLowerCase();
    return selectedLeagueRoster.filter((w) => {
      const matchDiv =
        tradeDivFilter === 'Todas' ||
        (tradeDivFilter === 'Femenina' ? w.gender === 'F' : w.gender === 'M');
      const matchSearch =
        !q || w.name.toLowerCase().includes(q) || w.style.toLowerCase().includes(q);
      const matchListed =
        !onlyTransferListed || isWrestlerTransferListed(w, selectedLeague, state.week).listed;
      return matchDiv && matchSearch && matchListed;
    });
  }, [selectedLeagueRoster, tradeDivFilter, tradeSearch, onlyTransferListed, selectedLeague, state.week]);

  const selectedLeagueAccess = useMemo(
    () => evaluateCompanyCommercialAccess(selectedLeague, state.prestige, state.budget, state.fans),
    [selectedLeague, state.prestige, state.budget, state.fans]
  );

  const requestedStar =
    selectedLeagueRoster.find((s) => s.id === requestedId) ?? filteredLeagueStars[0];
  const offeredWrestlers = useMemo(
    () => state.roster.filter((w) => offeredIds.includes(w.id)),
    [state.roster, offeredIds]
  );

  const resetTransferFlow = () => {
    setStage1Decision(null);
    setStage2Open(false);
  };

  const toggleOffered = (id: string) => {
    soundEngine.playClick();
    resetTransferFlow();
    setOfferedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 2
        ? [prev[1], id]
        : [...prev, id]
    );
  };

  const handleEvaluateStage1 = (preferLoan = false) => {
    if (!requestedStar) return;
    soundEngine.playClick();
    const gmBonuses = getGmGameplayBonuses(state.gm);
    const res = evaluateCompanyTransferOffer(
      requestedStar,
      selectedLeague,
      {
        cashOffer,
        playerWrestlerIds: offeredIds,
        preferLoan,
        loanWeeks: 6,
        loanSalarySharePct: 65,
      },
      state.roster,
      state.prestige,
      state.week,
      {
        gmNegotiationBonus: gmBonuses.negotiationScoreBonus,
        gmLeagueRelationScore: (state.gmLeagueRelations ?? {})[selectedLeague.id]?.score ?? 0,
      }
    );
    setStage1Decision(res);
    setStage2Open(res.status === 'accepted');
  };

  const handleStage2Submit = (offer: WrestlerNegotiationOffer) => {
    if (!requestedStar) {
      return { status: 'rejected' as const, headline: 'Sin objetivo', reason: 'Selecciona un talento.' };
    }
    const avgSkill =
      state.roster.reduce((s, w) => s + w.skill, 0) / Math.max(1, state.roster.length);
    const gmBonuses = getGmGameplayBonuses(state.gm);
    const dec = evaluateWrestlerNegotiation(requestedStar, offer, {
      targetCompanyName: state.brand.name,
      targetCountry: state.brand.country,
      targetPrestige: state.prestige,
      targetRosterAvgSkill: avgSkill,
      difficulty: state.brand.difficulty,
      isRenewal: false,
      isFreeAgent: false,
      currentEmployerPrestige: selectedLeague.prestige,
      gmNegotiationBonus: gmBonuses.negotiationScoreBonus,
      gmWrestlerRelationScore: (state.gmWrestlerRelations ?? {})[requestedStar.id]?.score ?? 0,
    });
    if (dec.status === 'accepted') {
      soundEngine.playSignContract();
      onExecuteTrade({
        leagueId: selectedLeague.id,
        requestedWrestlerId: requestedStar.id,
        offeredWrestlerIds: offeredIds,
        cashOffer,
        wrestlerOffer: offer,
      });
      setOfferedIds([]);
      resetTransferFlow();
    } else {
      soundEngine.playClick();
    }
    return dec;
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Left: Rival Company Roster */}
      <div className="lg:col-span-6 rounded-2xl bg-[#141923] border border-white/10 p-4 sm:p-5 space-y-4 min-w-0">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Fase 1 · Elige Empresa y Objetivo
          </h2>
          <p className="text-xs text-slate-400">
            Explora la plantilla de las 10 empresas rivales y presenta una propuesta club a club.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          <select
            aria-label="Seleccionar empresa rival"
            value={selectedLeague.id}
            onChange={(e) => {
              const lig = leaguesWithRoster.find((l) => l.id === e.target.value);
              const nextPool = lig?.roster?.length ? lig.roster : lig?.topStars ?? [];
              onSelectLeague(e.target.value);
              onSelectRequested(nextPool[0]?.id ?? '');
              resetTransferFlow();
            }}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
          >
            {leaguesWithRoster.map((l) => (
              <option key={l.id} value={l.id}>
                #{l.globalRank} {l.name} ({COUNTRIES[l.country].flagLabel})
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar división rival"
            value={tradeDivFilter}
            onChange={(e) => setTradeDivFilter(e.target.value as 'Todas' | Division)}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none"
          >
            <option value="Todas">Todas las divisiones</option>
            <option value="Masculina">Masculina</option>
            <option value="Femenina">Femenina</option>
          </select>
        </div>

        <div
          className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
            selectedLeagueAccess.allowed
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
          }`}
        >
          <div className="flex items-start gap-2 min-w-0 flex-1">
            {!selectedLeagueAccess.allowed && <Lock className="w-4 h-4 shrink-0 mt-0.5" />}
            <div>
              <span className="font-semibold">{selectedLeagueAccess.tierLabel}:</span>{' '}
              {selectedLeagueAccess.summary}
            </div>
          </div>
          {onOpenLeague && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenLeague(selectedLeague.id);
              }}
              className="text-xs font-semibold text-[#E5A93C] hover:underline shrink-0 cursor-pointer"
            >
              Ver ficha de {selectedLeague.shortCode}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={tradeSearch}
              onChange={(e) => setTradeSearch(e.target.value)}
              placeholder="Filtrar plantilla rival..."
              className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#E5A93C]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setOnlyTransferListed((v) => !v);
            }}
            className={`px-3 min-h-[40px] rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
              onlyTransferListed
                ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                : 'bg-[#0B0E14] border-white/15 text-slate-300 hover:text-white'
            }`}
          >
            {onlyTransferListed ? '✓ Transferibles' : 'Solo Transferibles'}
          </button>
        </div>

        <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
          {filteredLeagueStars.map((star) => {
            const active = requestedStar?.id === star.id;
            const diff = getTransferDifficultyLabel(star, selectedLeague, state.week);
            const marketVal = calculateMarketValue(star, selectedLeague.prestige, state.week);
            const sat = star.psychology?.careerSatisfaction ?? star.morale;
            const listed = isWrestlerTransferListed(star, selectedLeague, state.week);
            const visaCost = calculateVisaCost(star, state.brand.country);

            return (
              <div
                key={star.id}
                className={`w-full text-left p-3.5 rounded-xl border flex items-center gap-3 sm:gap-4 transition-colors min-w-0 ${
                  active
                    ? 'bg-[#1B2230] border-[#E5A93C]'
                    : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onSelectRequested(star.id);
                    resetTransferFlow();
                  }}
                  aria-label={`Seleccionar a ${star.name}`}
                  className="shrink-0 cursor-pointer hover:opacity-90"
                >
                  <WrestlerAvatar wrestler={star} size="lg" />
                </button>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400 truncate">
                      {star.division} · {star.cardPosition} · {star.age}a · OVR {star.ovr}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {listed.listed && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-xs font-semibold text-emerald-300">
                          Transferible
                        </span>
                      )}
                      <span className={`font-semibold ${diff.color}`}>{diff.label}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenProfile(star, false);
                    }}
                    className="font-display text-xl font-bold text-white hover:text-[#E5A93C] hover:underline truncate block w-full text-left transition-colors cursor-pointer"
                  >
                    {star.name}
                  </button>
                  <div className="text-xs text-slate-400 font-mono-tabular">
                    Valor ${Math.round(marketVal / 1000)}k · {formatContractMonthsAndWeeks(star.contractWeeks)} · Moral {sat}%
                    {visaCost > 0 ? ` · Visa $${(visaCost / 1000).toFixed(1)}k` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onSelectRequested(star.id);
                    resetTransferFlow();
                  }}
                  className={`px-3 min-h-[38px] rounded-lg text-xs font-bold shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E5A93C] text-[#0B0E14]'
                      : 'bg-[#141923] border border-white/15 text-slate-200 hover:border-[#E5A93C] hover:text-[#E5A93C]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                  {active ? 'Elegido' : 'Elegir'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Offer Package + Stage 2 Agent Dialogue */}
      <div className="lg:col-span-6 rounded-2xl bg-[#141923] border border-white/10 p-4 sm:p-5 space-y-4 min-w-0">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            {stage2Open ? 'Fase 2 · Diálogo Contractual' : '2. Tu Paquete de Traspaso'}
          </h2>
          <p className="text-xs text-slate-400">
            {stage2Open
              ? `Acuerdo cerrado con ${selectedLeague.name}. Negocia ahora con el agente de ${requestedStar?.name}.`
              : 'Combina efectivo y hasta 2 luchadores propios para convencer a la empresa vendedora.'}
          </p>
        </div>

        {!stage2Open ? (
          <>
            <div className="max-h-[240px] overflow-y-auto grid sm:grid-cols-2 gap-2.5 pr-1">
              {state.roster
                .filter((w) => !w.originLeagueName)
                .map((w) => {
                  const selected = offeredIds.includes(w.id);
                  const val = calculateMarketValue(w, state.prestige, state.week);
                  return (
                    <div
                      key={w.id}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-colors min-w-0 ${
                        selected
                          ? 'bg-[#1B2230] border-[#E5A93C]'
                          : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleOffered(w.id)}
                        aria-label={`${selected ? 'Quitar' : 'Incluir'} a ${w.name}`}
                        className="shrink-0 cursor-pointer hover:opacity-90"
                      >
                        <WrestlerAvatar wrestler={w} size="md" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenProfile(w, true);
                          }}
                          className="text-xs font-semibold text-white hover:text-[#E5A93C] hover:underline truncate block w-full text-left cursor-pointer"
                        >
                          {w.name}
                        </button>
                        <div className="text-xs text-slate-400 font-mono-tabular">
                          {w.division} · Val ${Math.round(val / 1000)}k
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleOffered(w.id)}
                        className={`px-2.5 min-h-[32px] rounded-md text-xs font-bold shrink-0 cursor-pointer ${
                          selected
                            ? 'bg-[#E5A93C] text-[#0B0E14]'
                            : 'bg-[#141923] border border-white/15 text-slate-300 hover:border-[#E5A93C]'
                        }`}
                      >
                        {selected ? 'Incluido' : '+'}
                      </button>
                    </div>
                  );
                })}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                <label htmlFor="trade-cash-input">Efectivo incluido en traspaso ($)</label>
                <span className="text-xs text-slate-400 font-mono-tabular">
                  Tope caja: ${Math.max(0, state.budget).toLocaleString('es-ES')}
                </span>
              </div>
              <CurrencyInput
                id="trade-cash-input"
                value={cashOffer}
                min={0}
                max={Math.max(0, state.budget)}
                step={5000}
                showStepButtons
                ariaLabel="Efectivo incluido en traspaso"
                onChange={(val) => {
                  setCashOffer(val);
                  resetTransferFlow();
                }}
              />
              <input
                type="range"
                aria-label="Deslizador de efectivo incluido"
                min={0}
                max={Math.max(0, state.budget)}
                step={5000}
                value={Math.min(cashOffer, Math.max(0, state.budget))}
                onChange={(e) => {
                  setCashOffer(Number(e.target.value));
                  resetTransferFlow();
                }}
                className="w-full accent-[#E5A93C]"
              />
            </div>

            {stage1Decision && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                  stage1Decision.status === 'accepted' || stage1Decision.status === 'loan_only'
                    ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                    : stage1Decision.status === 'counter' || stage1Decision.status === 'wait_expiry'
                    ? 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                    : 'bg-red-500/10 border-red-500/35 text-red-200'
                }`}
              >
                <div className="font-semibold">{stage1Decision.headline}</div>
                <p>{stage1Decision.reason}</p>
                <div className="flex flex-wrap gap-2">
                  {stage1Decision.demandedCash !== undefined &&
                    state.budget >= stage1Decision.demandedCash && (
                      <button
                        type="button"
                        onClick={() => setCashOffer(stage1Decision.demandedCash!)}
                        className="px-2.5 py-1.5 rounded bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer"
                      >
                        Ajustar a ${stage1Decision.demandedCash.toLocaleString('es-ES')}
                      </button>
                    )}
                  {stage1Decision.suggestedLoanFee !== undefined &&
                    requestedStar &&
                    state.budget >= stage1Decision.suggestedLoanFee && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playSignContract();
                          onLoanForeignStar(
                            selectedLeague.id,
                            requestedStar.id,
                            stage1Decision.suggestedLoanWeeks ?? 6,
                            stage1Decision.suggestedLoanFee,
                            stage1Decision.suggestedSalarySharePct ?? 70
                          );
                          resetTransferFlow();
                        }}
                        className="px-2.5 py-1.5 rounded bg-sky-500 text-[#0B0E14] font-bold cursor-pointer"
                      >
                        Aceptar Préstamo (${stage1Decision.suggestedLoanFee.toLocaleString('es-ES')})
                      </button>
                    )}
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={
                  !requestedStar ||
                  !selectedLeagueAccess.allowed ||
                  Boolean(womensLocked && requestedStar.gender === 'F') ||
                  state.budget < cashOffer ||
                  state.roster.length - offeredWrestlers.length < 3
                }
                onClick={() => handleEvaluateStage1(false)}
                className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" />
                {!selectedLeagueAccess.allowed
                  ? 'Empresa Bloqueada'
                  : womensLocked && requestedStar?.gender === 'F'
                  ? 'Req. Div. Femenil'
                  : 'Enviar Oferta de Traspaso'}
              </button>
              <button
                type="button"
                disabled={
                  !requestedStar ||
                  !selectedLeagueAccess.allowed ||
                  Boolean(womensLocked && requestedStar.gender === 'F') ||
                  state.budget < cashOffer
                }
                onClick={() => handleEvaluateStage1(true)}
                className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-sky-400/40 text-sky-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Clock className="w-4 h-4" />
                Solicitar Cesión (6 sem.)
              </button>
            </div>
          </>
        ) : (
          requestedStar && (
            <NegotiationDialogue
              wrestler={requestedStar}
              mode="transfer_stage2"
              targetPrestige={state.prestige}
              targetCountry={state.brand.country}
              difficulty={state.brand.difficulty}
              playerBudget={state.budget}
              visaCost={calculateVisaCost(requestedStar, state.brand.country)}
              employerPrestige={selectedLeague.prestige}
              gmNegotiationBonus={getGmGameplayBonuses(state.gm).negotiationScoreBonus}
              gmWrestlerRelationScore={(state.gmWrestlerRelations ?? {})[requestedStar.id]?.score ?? 0}
              cancelLabel="Volver a Fase 1"
              onCancel={resetTransferFlow}
              onSubmitOffer={handleStage2Submit}
              contextBanner={
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-xs text-emerald-200">
                  <strong>Acuerdo con {selectedLeague.name} aprobado.</strong> Presenta ahora los términos contractuales a{' '}
                  <span className="text-white font-semibold">{requestedStar.name}</span>.
                </div>
              }
            />
          )
        )}
      </div>
    </div>
  );
};
