import React, { useEffect, useMemo, useState } from 'react';
import { FileSignature, LayoutGrid, Radar, Scale, Sliders, Sparkles, Star, Table2 } from './ui/icons';
import { COUNTRIES } from '../data/brands';
import { useI18n } from '../i18n';
import { getGmGameplayBonuses } from '../engine/gmSystem';
import { calculateMarketValue, calculateVisaCost } from '../engine/negotiations';
import { getFreeAgentCompetingInterest } from '../engine/rivalAI';
import {
  CareerState,
  CompanyTransferDecision,
  CountryCode,
  Division,
  MarketRedirectIntent,
  Wrestler,
  WrestlerNegotiationDecision,
  WrestlerNegotiationOffer,
  WrestlingStyle,
} from '../types/game';
import { soundEngine } from '../utils/audio';
import { useLayoutClass } from '../utils/useLayoutClass';
import { useShortlist } from '../utils/shortlist';
import { MarketIncomingOffersTab } from './market/MarketIncomingOffersTab';
import { MarketLegendsTab } from './market/MarketLegendsTab';
import { MarketLoansTab } from './market/MarketLoansTab';
import { MarketOpportunitiesTab } from './market/MarketOpportunitiesTab';
import { MarketScoutingAcademyTab } from './market/MarketScoutingAcademyTab';
import { MarketTransfersTab } from './market/MarketTransfersTab';
import { EmptyState, SearchExpand, Tabs, ToggleSquash } from './ui';
import { NegotiationDrawer } from './wrestler/NegotiationDialogue';
import { WrestlerCard } from './wrestler/WrestlerCard';
import { WrestlerComparatorDrawer } from './wrestler/WrestlerComparatorDrawer';
import {
  sortWrestlersList,
  TableColumnPreset,
  WrestlerSortField,
  WrestlerTable,
} from './wrestler/WrestlerTable';

interface MercadoViewProps {
  state: CareerState;
  marketIntent?: MarketRedirectIntent | null;
  onSignFreeAgentWithOffer: (
    agentId: string,
    offer: WrestlerNegotiationOffer
  ) => WrestlerNegotiationDecision;
  onNegotiatePreContract: (
    leagueId: string,
    wrestlerId: string,
    offer: WrestlerNegotiationOffer
  ) => WrestlerNegotiationDecision;
  onScoutMarket: () => void;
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
  onExtendLoan: (loanId: string, extraWeeks?: number) => void;
  onInviteRetiredLegend: (legendId: string) => void;
  onResolveIncomingOffer: (offerId: string, decision: 'accept' | 'reject') => void;
  onCounterIncomingOffer: (
    offerId: string,
    requestedCash: number
  ) => { ok: boolean; accepted: boolean; walkedAway?: boolean; message: string };
  onHireScout: (scoutId: string) => void;
  onFireScout: (scoutId: string) => void;
  onLaunchScoutingMission: (params: {
    scoutId: string;
    targetRegion: CountryCode | 'ALL';
    targetStyle: WrestlingStyle | 'Todos';
    focus: 'agentes' | 'rivales' | 'juveniles' | 'expirando' | 'indies' | 'academias';
  }) => void;
  onAssignAcademyMentor: (prospectId: string, mentorId: string | null) => void;
  onPromoteAcademyProspect: (prospectId: string) => void;
  onLoanOutAcademyProspect: (prospectId: string, leagueId: string) => void;
  onOpenProfile: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenLeague?: (leagueId: string) => void;
  onOpenCareerEvents?: () => void;
}

type MarketSubTab =
  | 'agentes'
  | 'entrantes'
  | 'scouting'
  | 'intercambios'
  | 'oportunidades'
  | 'prestamos'
  | 'leyendas';

export const MercadoView: React.FC<MercadoViewProps> = ({
  state,
  marketIntent,
  onSignFreeAgentWithOffer,
  onNegotiatePreContract,
  onScoutMarket,
  onExecuteTrade,
  onLoanForeignStar,
  onExtendLoan,
  onInviteRetiredLegend,
  onResolveIncomingOffer,
  onCounterIncomingOffer,
  onHireScout,
  onFireScout,
  onLaunchScoutingMission,
  onAssignAcademyMentor,
  onPromoteAcademyProspect,
  onLoanOutAcademyProspect,
  onOpenProfile,
  onOpenLeague,
  onOpenCareerEvents,
}) => {
  const { t } = useI18n();
  const [subTab, setSubTab] = useState<MarketSubTab>('agentes');

  // Free Agent Filters + Table / Shortlist / Compare state
  const [search, setSearch] = useState('');
  const [styleFilter, setStyleFilter] = useState<'Todos' | WrestlingStyle>('Todos');
  const [divisionFilter, setDivisionFilter] = useState<'Todas' | Division>('Todas');
  const [nationalityFilter, setNationalityFilter] = useState<'Todas' | CountryCode>('Todas');
  const [ageFilter, setAgeFilter] = useState<'Todas' | 'joven' | 'prime' | 'veterano'>('Todas');
  const [minPopFilter, setMinPopFilter] = useState<number>(0);
  const [onlyShortlist, setOnlyShortlist] = useState(false);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const isPhoneLandscape = useLayoutClass() === 'phone-landscape';

  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [tablePreset, setTablePreset] = useState<TableColumnPreset>('basico');
  const [sortField, setSortField] = useState<WrestlerSortField>('ovr');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const { shortlistIds, toggleShortlist, isShortlisted } = useShortlist();
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  // Free Agent & Pre-Contract Drawers
  const [faTarget, setFaTarget] = useState<Wrestler | null>(null);
  const [preTarget, setPreTarget] = useState<{
    wrestler: Wrestler;
    leagueId: string;
    leagueName: string;
  } | null>(null);

  // Transfers State
  const leaguesWithRoster = useMemo(
    () => state.leagues.filter((l) => (l.roster?.length ? l.roster : l.topStars).length > 0),
    [state.leagues]
  );
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>(leaguesWithRoster[0]?.id ?? '');
  const selectedLeague = useMemo(
    () => leaguesWithRoster.find((l) => l.id === selectedLeagueId) ?? leaguesWithRoster[0],
    [leaguesWithRoster, selectedLeagueId]
  );
  const [requestedId, setRequestedId] = useState<string>(
    selectedLeague?.roster?.[0]?.id ?? selectedLeague?.topStars?.[0]?.id ?? ''
  );
  const [offeredIds, setOfferedIds] = useState<string[]>([]);
  const [cashOffer, setCashOffer] = useState<number>(20000);
  const [stage1Decision, setStage1Decision] = useState<CompanyTransferDecision | null>(null);
  const [stage2Open, setStage2Open] = useState(false);

  const womensLocked = state.womensDivisionUnlocked === false;

  useEffect(() => {
    if (!marketIntent) return;
    if (marketIntent.subTab === 'traspasos') {
      setSubTab('intercambios');
      if (marketIntent.leagueId) setSelectedLeagueId(marketIntent.leagueId);
      if (marketIntent.wrestlerId) setRequestedId(marketIntent.wrestlerId);
      setStage1Decision(null);
      setStage2Open(false);
    } else if (marketIntent.subTab === 'agentes') {
      setSubTab('agentes');
      setDivisionFilter('Todas');
      setStyleFilter('Todos');
      setNationalityFilter('Todas');
      setAgeFilter('Todas');
      setMinPopFilter(0);
      setOnlyShortlist(false);
      setSearch(marketIntent.searchQuery ?? '');
      if (marketIntent.wrestlerId) {
        const targetFa = state.freeAgents.find((w) => w.id === marketIntent.wrestlerId);
        if (targetFa && !(womensLocked && targetFa.gender === 'F')) {
          setFaTarget(targetFa);
        }
      }
    } else if (marketIntent.subTab === 'leyendas') {
      setSubTab('leyendas');
    } else if (marketIntent.subTab === 'prestamos') {
      setSubTab('prestamos');
    } else if (marketIntent.subTab === 'entrantes') {
      setSubTab('entrantes');
    } else if (marketIntent.subTab === 'scouting') {
      setSubTab('scouting');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marketIntent?.nonce]);

  const opportunities = useMemo(
    () =>
      state.leagues.flatMap((lig) =>
        (lig.roster?.length ? lig.roster : lig.topStars)
          .filter((w) => w.contractWeeks <= 24 || (w.psychology?.careerSatisfaction ?? w.morale) < 52)
          .map((w) => ({ league: lig, wrestler: w }))
      ),
    [state.leagues]
  );

  const filteredAgents = useMemo(() => {
    const q = search.toLowerCase();
    const list = state.freeAgents.filter((w) => {
      const matchText =
        !q ||
        w.name.toLowerCase().includes(q) ||
        w.alias.toLowerCase().includes(q) ||
        w.personality.toLowerCase().includes(q) ||
        w.style.toLowerCase().includes(q);
      const matchStyle = styleFilter === 'Todos' || w.style === styleFilter;
      const matchDiv =
        divisionFilter === 'Todas' ||
        (divisionFilter === 'Femenina' ? w.gender === 'F' : w.gender === 'M');
      const matchNat = nationalityFilter === 'Todas' || w.nationality === nationalityFilter;
      const matchPop = w.popularity >= minPopFilter;
      const matchAge =
        ageFilter === 'Todas' ||
        (ageFilter === 'joven' && w.age <= 25) ||
        (ageFilter === 'prime' && w.age >= 26 && w.age <= 34) ||
        (ageFilter === 'veterano' && w.age >= 35);
      const matchShortlist = !onlyShortlist || shortlistIds.includes(w.id);
      return (
        matchText &&
        matchStyle &&
        matchDiv &&
        matchNat &&
        matchPop &&
        matchAge &&
        matchShortlist
      );
    });
    return sortWrestlersList(list, sortField, sortDir, state.prestige, state.week);
  }, [
    state.freeAgents,
    state.prestige,
    state.week,
    search,
    styleFilter,
    divisionFilter,
    nationalityFilter,
    minPopFilter,
    ageFilter,
    onlyShortlist,
    shortlistIds,
    sortField,
    sortDir,
  ]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const handleSortChange = (field: WrestlerSortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'name' ? 'asc' : 'desc');
    }
  };

  const compareWrestlers = useMemo(
    () =>
      [...state.freeAgents, ...state.roster].filter((w) => compareIds.includes(w.id)),
    [state.freeAgents, state.roster, compareIds]
  );

  const gmBonuses = getGmGameplayBonuses(state.gm);
  const pendingIncomingCount = (state.incomingOffers ?? []).filter(
    (o) => o.status === 'pendiente'
  ).length;
  const readyProspectsCount = (state.academyProspects ?? []).filter(
    (p) => p.readyForPromotion
  ).length;

  const marketSecondaryActiveCount =
    (styleFilter !== 'Todos' ? 1 : 0) +
    (nationalityFilter !== 'Todas' ? 1 : 0) +
    (ageFilter !== 'Todas' ? 1 : 0) +
    (minPopFilter > 0 ? 1 : 0) +
    (isPhoneLandscape && divisionFilter !== 'Todas' ? 1 : 0);

  return (
    <div className="rs-land-compact-stack space-y-5">
      {/* Header & Sub-tabs */}
      <div className="rs-land-header-pad flex flex-col gap-2.5 sm:gap-4 pb-4 border-b border-white/10">
        <div className="flex flex-wrap items-center sm:items-end justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#E5A93C] mb-0.5">
              {t('mercado.eyebrow')}
            </div>
            <h1 className="rs-land-title font-display font-bold text-3xl text-white tracking-tight truncate">
              {t('mercado.title')}
            </h1>
            <p className="rs-land-hide text-xs sm:text-sm text-slate-400 mt-1">
              {t('mercado.subtitle')}
            </p>
          </div>
          {onOpenCareerEvents && (
            <button
              type="button"
              data-testid="open-career-events-btn"
              onClick={() => {
                soundEngine.playClick();
                onOpenCareerEvents();
              }}
              className="min-h-[38px] sm:min-h-[44px] px-3 sm:px-4 rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-[#E5A93C]/35 text-xs font-semibold text-[#E5A93C] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{t('events.openBtn')}</span>
              {state.draftState?.active && state.draftState.picksRemaining > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#E5A93C]/20 text-[#E5A93C] border border-[#E5A93C]/40 text-xs font-bold tabular-nums leading-none">
                  {state.draftState.picksRemaining}
                </span>
              )}
            </button>
          )}
        </div>

        <div className="w-full overflow-x-auto rs-no-scrollbar">
          <Tabs<MarketSubTab>
            variant="segmented"
            value={subTab}
            onChange={(next) => {
              soundEngine.playClick();
              setSubTab(next);
            }}
            items={[
              { id: 'agentes', label: 'Agentes', badge: state.freeAgents.length },
              {
                id: 'entrantes',
                label: 'Ofertas Recibidas',
                badge: pendingIncomingCount > 0 ? pendingIncomingCount : undefined,
                badgeTone: pendingIncomingCount > 0 ? 'red' : undefined,
              },
              {
                id: 'scouting',
                label: 'Scouting y Academia',
                badge: readyProspectsCount > 0 ? readyProspectsCount : undefined,
                badgeTone: readyProspectsCount > 0 ? 'emerald' : undefined,
              },
              { id: 'intercambios', label: 'Traspasos' },
              { id: 'oportunidades', label: 'Por Vencer', badge: opportunities.length },
              { id: 'prestamos', label: 'Préstamos', badge: (state.activeLoans ?? []).length },
              { id: 'leyendas', label: 'Leyendas', badge: state.retiredLegends.length },
            ]}
          />
        </div>
      </div>

      {/* TAB 1: AGENTES LIBRES */}
      {subTab === 'agentes' && (
        <div className={isPhoneLandscape ? 'space-y-2' : 'space-y-4'}>
          {/* Primary Toolbar */}
          <div className={`flex items-center justify-between gap-2 ${isPhoneLandscape ? 'overflow-x-auto rs-no-scrollbar pb-0.5' : 'flex-wrap'}`}>
            <div className={`flex items-center gap-1.5 sm:gap-2 ${isPhoneLandscape ? 'shrink-0' : 'flex-wrap w-full lg:w-auto'}`}>
              <SearchExpand
                value={search}
                onChange={setSearch}
                placeholder="Buscar agente..."
                ariaLabel="Buscar agente libre"
                expandedWidthClass="sm:w-60"
              />

              {!isPhoneLandscape && (
                <>
                  <select
                    aria-label="Filtrar división"
                    value={divisionFilter === 'Crucero' ? 'Masculina' : divisionFilter}
                    onChange={(e) => setDivisionFilter(e.target.value as 'Todas' | Division)}
                    className="px-2.5 min-h-[40px] rounded-lg bg-[#141923] border border-white/15 text-xs text-white focus:outline-none"
                  >
                    <option value="Todas">Todas las divisiones</option>
                    <option value="Masculina">Masculina</option>
                    <option value="Femenina">Femenina</option>
                  </select>

                  <select
                    aria-label="Filtrar país"
                    value={nationalityFilter}
                    onChange={(e) => setNationalityFilter(e.target.value as 'Todas' | CountryCode)}
                    className="px-2.5 min-h-[40px] rounded-lg bg-[#141923] border border-white/15 text-xs text-white focus:outline-none"
                  >
                    <option value="Todas">Todos los países</option>
                    {(Object.keys(COUNTRIES) as CountryCode[]).map((cc) => (
                      <option key={cc} value={cc}>
                        {COUNTRIES[cc].flagLabel} · {COUNTRIES[cc].name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filtrar por estilo"
                    value={styleFilter}
                    onChange={(e) => setStyleFilter(e.target.value as 'Todos' | WrestlingStyle)}
                    className="px-2.5 min-h-[40px] rounded-lg bg-[#141923] border border-white/15 text-xs text-white focus:outline-none"
                  >
                    <option value="Todos">Todos los estilos</option>
                    <option value="Powerhouse">Powerhouse</option>
                    <option value="Aéreo">Aéreo</option>
                    <option value="Técnico">Técnico</option>
                    <option value="Brawler">Brawler</option>
                    <option value="Showman">Showman</option>
                  </select>
                </>
              )}

              {isPhoneLandscape && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setMoreFiltersOpen((v) => !v);
                  }}
                  className={`px-2.5 min-h-[36px] rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap ${
                    moreFiltersOpen || marketSecondaryActiveCount > 0
                      ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                      : 'bg-[#141923] border-white/15 text-slate-200'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>
                    Filtros{marketSecondaryActiveCount > 0 ? ` (${marketSecondaryActiveCount})` : ''}
                  </span>
                </button>
              )}
            </div>

            <div className={`flex items-center gap-1.5 sm:gap-2 ml-auto ${isPhoneLandscape ? 'shrink-0' : 'flex-wrap'}`}>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setOnlyShortlist((v) => !v);
                }}
                className={`px-3 min-h-[40px] rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  onlyShortlist
                    ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                    : 'bg-[#141923] border-white/15 text-slate-300 hover:text-white'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${onlyShortlist ? 'fill-[#E5A93C]' : ''}`} />
                <span>
                  Shortlist (
                  {shortlistIds.filter((id) => state.freeAgents.some((w) => w.id === id)).length})
                </span>
              </button>

              {compareWrestlers.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setCompareOpen(true);
                  }}
                  className="px-3 min-h-[40px] rounded-lg bg-sky-500/20 border border-sky-400/60 text-sky-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>Comparar ({compareWrestlers.length}/3)</span>
                </button>
              )}

              <ToggleSquash
                size="sm"
                tone="gold"
                layoutId="market-view-squash"
                ariaLabel="Cambiar modo de vista en mercado"
                value={viewMode}
                onChange={(val) => {
                  soundEngine.playClick();
                  setViewMode(val);
                }}
                items={[
                  {
                    id: 'cards',
                    ariaLabel: 'Vista en tarjetas',
                    label: (
                      <>
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Tarjetas</span>
                      </>
                    ),
                  },
                  {
                    id: 'table',
                    ariaLabel: 'Vista en tabla',
                    label: (
                      <>
                        <Table2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Tabla</span>
                      </>
                    ),
                  },
                ]}
              />

              <button
                type="button"
                disabled={state.budget < 15000 || state.scoutCooldown > 0}
                onClick={() => {
                  soundEngine.playClick();
                  onScoutMarket();
                }}
                className="px-3.5 min-h-[40px] rounded-lg bg-[#1B2230] hover:bg-[#252f42] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                <Radar className="w-3.5 h-3.5 text-[#E5A93C]" />
                {state.scoutCooldown > 0
                  ? `Ojeadores (${state.scoutCooldown}s)`
                  : 'Ojeadores ($15k)'}
              </button>
            </div>
          </div>

          {/* Secondary Filter + Presets Row (collapsible on phone-landscape) */}
          {(!isPhoneLandscape || moreFiltersOpen) && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {isPhoneLandscape && (
              <>
                <select
                  aria-label="Filtrar división"
                  value={divisionFilter === 'Crucero' ? 'Masculina' : divisionFilter}
                  onChange={(e) => setDivisionFilter(e.target.value as 'Todas' | Division)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="Todas">Todas las divisiones</option>
                  <option value="Masculina">Masculina</option>
                  <option value="Femenina">Femenina</option>
                </select>
                <select
                  aria-label="Filtrar país"
                  value={nationalityFilter}
                  onChange={(e) => setNationalityFilter(e.target.value as 'Todas' | CountryCode)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="Todas">Todos los países</option>
                  {(Object.keys(COUNTRIES) as CountryCode[]).map((cc) => (
                    <option key={cc} value={cc}>
                      {COUNTRIES[cc].flagLabel} · {COUNTRIES[cc].name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filtrar por estilo"
                  value={styleFilter}
                  onChange={(e) => setStyleFilter(e.target.value as 'Todos' | WrestlingStyle)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="Todos">Todos los estilos</option>
                  <option value="Powerhouse">Powerhouse</option>
                  <option value="Aéreo">Aéreo</option>
                  <option value="Técnico">Técnico</option>
                  <option value="Brawler">Brawler</option>
                  <option value="Showman">Showman</option>
                </select>
              </>
            )}
            <select
              aria-label="Filtrar edad"
              value={ageFilter}
              onChange={(e) =>
                setAgeFilter(e.target.value as 'Todas' | 'joven' | 'prime' | 'veterano')
              }
              className="px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-200 focus:outline-none"
            >
              <option value="Todas">Cualquier edad</option>
              <option value="joven">&le;25 años</option>
              <option value="prime">26-34 años</option>
              <option value="veterano">35+ años</option>
            </select>

            <select
              aria-label="Popularidad mínima"
              value={minPopFilter}
              onChange={(e) => setMinPopFilter(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-200 focus:outline-none"
            >
              <option value={0}>Pop: Todas</option>
              <option value={70}>Pop 70+</option>
              <option value={80}>Pop 80+</option>
            </select>

            {viewMode === 'table' && (
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#141923] border border-white/10">
                <span className="text-xs text-slate-400 px-1.5">Columnas:</span>
                {(['basico', 'combate', 'contrato'] as TableColumnPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setTablePreset(p);
                    }}
                    className={`px-2 py-1 rounded text-xs font-medium cursor-pointer ${
                      tablePreset === p
                        ? 'bg-[#1B2230] text-[#E5A93C]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {p === 'basico' ? 'Básico' : p === 'combate' ? 'Combate' : 'Contrato'}
                  </button>
                ))}
              </div>
            )}

            <span className="text-xs text-slate-400 ml-auto font-mono-tabular">
              {filteredAgents.length}/{state.freeAgents.length} agentes
            </span>
          </div>
          )}

          {filteredAgents.length === 0 ? (
            <EmptyState
              icon={<Radar className="w-5 h-5" />}
              title="Sin agentes libres con estos filtros"
              description="Ajusta los filtros de búsqueda o envía ojeadores para descubrir nuevo talento en el mercado."
            />
          ) : viewMode === 'table' ? (
            <WrestlerTable
              wrestlers={filteredAgents}
              preset={tablePreset}
              sortField={sortField}
              sortDir={sortDir}
              onSortChange={handleSortChange}
              employerPrestige={state.prestige}
              currentWeek={state.week}
              shortlistIds={shortlistIds}
              onToggleShortlist={toggleShortlist}
              compareIds={compareIds}
              onToggleCompare={toggleCompare}
              onOpenProfile={(w) => onOpenProfile(w, false)}
              renderRowAction={(w) => {
                const visaCost = calculateVisaCost(w, state.brand.country);
                const totalUpfront = w.signingBonus + visaCost;
                const blockedByWomens = womensLocked && w.gender === 'F';
                const canAfford = state.budget >= totalUpfront && !blockedByWomens;
                return (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => {
                      soundEngine.playClick();
                      setFaTarget(w);
                    }}
                    className="px-2.5 min-h-[36px] rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    <FileSignature className="w-3.5 h-3.5" />
                    {blockedByWomens ? 'Div. Femenil' : 'Negociar'}
                  </button>
                );
              }}
            />
          ) : (
            <div className="rs-card-grid-3 grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredAgents.map((w) => {
                const visaCost = calculateVisaCost(w, state.brand.country);
                const totalUpfront = w.signingBonus + visaCost;
                const blockedByWomens = womensLocked && w.gender === 'F';
                const canAfford = state.budget >= totalUpfront && !blockedByWomens;
                const marketVal = calculateMarketValue(w, state.prestige, state.week);
                const interest = getFreeAgentCompetingInterest(w, state.leagues);

                const noteParts: string[] = [`Valor $${Math.round(marketVal / 1000)}k`];
                if (interest.length > 0) {
                  noteParts.push(`Interés: ${interest.map((i) => i.leagueName).join(', ')}`);
                }
                if (state.prestige < 56 && (w.tier === 'Estelar' || (w.ovr ?? 70) >= 75)) {
                  noteParts.push('Exige prima alta');
                }

                return (
                  <WrestlerCard
                    key={w.id}
                    wrestler={w}
                    subtitleExtra={w.motivation}
                    secondaryNote={noteParts.join(' · ')}
                    priceLabel={visaCost > 0 ? `Prima + Visa ($${(visaCost / 1000).toFixed(1)}k)` : 'Prima + Salario/s'}
                    priceValue={`$${totalUpfront.toLocaleString('es-ES')} · $${w.salary.toLocaleString('es-ES')}/s`}
                    shortlisted={isShortlisted(w.id)}
                    onToggleShortlist={() => toggleShortlist(w.id)}
                    compared={compareIds.includes(w.id)}
                    compareDisabled={compareIds.length >= 3}
                    onToggleCompare={() => toggleCompare(w.id)}
                    onOpenProfile={() => onOpenProfile(w, false)}
                    actions={
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          soundEngine.playClick();
                          setFaTarget(w);
                        }}
                        className="px-3 min-h-[38px] rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap cursor-pointer"
                      >
                        <FileSignature className="w-3.5 h-3.5" />
                        {blockedByWomens ? 'Req. Div. Femenil' : 'Negociar'}
                      </button>
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TRASPASOS EN 2 FASES */}
      {subTab === 'intercambios' && selectedLeague && (
        <MarketTransfersTab
          state={state}
          leaguesWithRoster={leaguesWithRoster}
          selectedLeague={selectedLeague}
          onSelectLeague={setSelectedLeagueId}
          requestedId={requestedId}
          onSelectRequested={setRequestedId}
          stage1Decision={stage1Decision}
          setStage1Decision={setStage1Decision}
          stage2Open={stage2Open}
          setStage2Open={setStage2Open}
          offeredIds={offeredIds}
          setOfferedIds={setOfferedIds}
          cashOffer={cashOffer}
          setCashOffer={setCashOffer}
          onExecuteTrade={onExecuteTrade}
          onLoanForeignStar={onLoanForeignStar}
          onOpenProfile={onOpenProfile}
          onOpenLeague={onOpenLeague}
        />
      )}

      {/* TAB 3: CONTRATOS POR VENCER / PRECONTRATOS */}
      {subTab === 'oportunidades' && (
        <MarketOpportunitiesTab
          state={state}
          opportunities={opportunities}
          divisionFilter={divisionFilter}
          onDivisionFilterChange={setDivisionFilter}
          onOpenProfile={onOpenProfile}
          onOpenLeague={onOpenLeague}
          onOpenPreContract={(wrestler, leagueId, leagueName) =>
            setPreTarget({ wrestler, leagueId, leagueName })
          }
          onGoToTransfer={(leagueId, wrestlerId) => {
            setSelectedLeagueId(leagueId);
            setRequestedId(wrestlerId);
            setStage1Decision(null);
            setStage2Open(false);
            setSubTab('intercambios');
          }}
        />
      )}

      {/* TAB 4: PRÉSTAMOS INTERNACIONALES */}
      {subTab === 'prestamos' && (
        <MarketLoansTab
          state={state}
          onLoanForeignStar={onLoanForeignStar}
          onExtendLoan={onExtendLoan}
          onOpenProfile={onOpenProfile}
          onOpenLeague={onOpenLeague}
        />
      )}

      {/* TAB 5: LEYENDAS RETIRADAS */}
      {subTab === 'leyendas' && (
        <MarketLegendsTab
          state={state}
          onInviteRetiredLegend={onInviteRetiredLegend}
          onOpenProfile={onOpenProfile}
        />
      )}

      {/* TAB 6: OFERTAS ENTRANTES DE CLUBES RIVALES */}
      {subTab === 'entrantes' && (
        <MarketIncomingOffersTab
          state={state}
          onResolveIncomingOffer={onResolveIncomingOffer}
          onCounterIncomingOffer={onCounterIncomingOffer}
          onOpenProfile={onOpenProfile}
          onOpenLeague={onOpenLeague}
        />
      )}

      {/* TAB 7: SCOUTING AVANZADO Y ACADEMIA */}
      {subTab === 'scouting' && (
        <MarketScoutingAcademyTab
          state={state}
          onHireScout={onHireScout}
          onFireScout={onFireScout}
          onLaunchMission={onLaunchScoutingMission}
          onAssignMentor={onAssignAcademyMentor}
          onPromoteProspect={onPromoteAcademyProspect}
          onLoanProspect={onLoanOutAcademyProspect}
        />
      )}

      {/* Free Agent Agent-Dialogue Negotiation Drawer */}
      {faTarget && (
        <NegotiationDrawer
          onClose={() => setFaTarget(null)}
          title={`Negociación · ${faTarget.name}`}
          subtitle={`${faTarget.division} · ${faTarget.style} · Agente Libre`}
          wrestler={faTarget}
          mode="free_agent"
          targetPrestige={state.prestige}
          targetCountry={state.brand.country}
          difficulty={state.brand.difficulty}
          playerBudget={state.budget}
          visaCost={calculateVisaCost(faTarget, state.brand.country)}
          competingOffers={getFreeAgentCompetingInterest(faTarget, state.leagues)}
          gmNegotiationBonus={gmBonuses.negotiationScoreBonus}
          gmWrestlerRelationScore={(state.gmWrestlerRelations ?? {})[faTarget.id]?.score ?? 0}
          onSubmitOffer={(offer) => onSignFreeAgentWithOffer(faTarget.id, offer)}
        />
      )}

      {/* Pre-Contract Negotiation Drawer */}
      {preTarget && (
        <NegotiationDrawer
          onClose={() => setPreTarget(null)}
          title={`Precontrato Gratis · ${preTarget.wrestler.name}`}
          subtitle={`${preTarget.leagueName} · Llega libre en ${preTarget.wrestler.contractWeeks} sem.`}
          wrestler={preTarget.wrestler}
          mode="pre_contract"
          targetPrestige={state.prestige}
          targetCountry={state.brand.country}
          difficulty={state.brand.difficulty}
          playerBudget={state.budget}
          visaCost={calculateVisaCost(preTarget.wrestler, state.brand.country)}
          gmNegotiationBonus={gmBonuses.negotiationScoreBonus}
          gmWrestlerRelationScore={
            (state.gmWrestlerRelations ?? {})[preTarget.wrestler.id]?.score ?? 0
          }
          onSubmitOffer={(offer) =>
            onNegotiatePreContract(preTarget.leagueId, preTarget.wrestler.id, offer)
          }
        />
      )}

      {/* Comparator Drawer */}
      {compareOpen && (
        <WrestlerComparatorDrawer
          wrestlers={compareWrestlers}
          employerPrestige={state.prestige}
          currentWeek={state.week}
          onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
          onClear={() => setCompareIds([])}
          onOpenProfile={(w) => {
            setCompareOpen(false);
            onOpenProfile(w, state.roster.some((r) => r.id === w.id));
          }}
          onClose={() => setCompareOpen(false)}
        />
      )}
    </div>
  );
};
