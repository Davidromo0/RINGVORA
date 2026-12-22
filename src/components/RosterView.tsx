import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Dumbbell,
  FileSignature,
  HeartPulse,
  Pencil,
  RefreshCw,
  Sparkles,
  UserMinus,
  Users,
  X,
} from './ui/icons';
import { WOMENS_DIVISION_MIN_PRESTIGE, WOMENS_DIVISION_UNLOCK_COST } from '../data/brands';
import { formatContractMonthsAndWeeks } from '../data/wrestlerFactory';
import {
  canRecoverWrestlerThisWeek,
  canTrainWrestlerThisWeek,
  getPhotoUsageMap,
  getWrestlerRecoveryCost,
  getWrestlerTrainingCost,
} from '../engine/simulator';
import {
  Alignment,
  CardPosition,
  CareerState,
  ChampionshipDivision,
  CountryCode,
  Division,
  FactionAlignment,
  FactionStyle,
  Gender,
  RosterTier,
  Wrestler,
  WrestlerNegotiationDecision,
  WrestlerNegotiationOffer,
  WrestlerPersonality,
  WrestlingStyle,
} from '../types/game';
import { soundEngine } from '../utils/audio';
import { useShortlist } from '../utils/shortlist';
import { ChampionshipsPanel } from './ChampionshipsPanel';
import { EditWrestlerModal } from './CustomizeModals';
import { RosterFactionsTab } from './roster/RosterFactionsTab';
import { RosterFiltersBar } from './roster/RosterFiltersBar';
import { RosterTagTeamsTab } from './roster/RosterTagTeamsTab';
import { EmptyState, HoldToConfirmButton, Tabs } from './ui';
import { NegotiationDrawer } from './wrestler/NegotiationDialogue';
import { WrestlerCard } from './wrestler/WrestlerCard';
import { WrestlerComparatorDrawer } from './wrestler/WrestlerComparatorDrawer';
import {
  sortWrestlersList,
  TableColumnPreset,
  WrestlerSortField,
  WrestlerTable,
} from './wrestler/WrestlerTable';

interface RosterViewProps {
  state: CareerState;
  onTurnAlignment: (wrestlerId: string) => void;
  onTrainWrestler: (wrestlerId: string) => void;
  onRecoverWrestler: (wrestlerId: string) => void;
  onRenewContract: (wrestlerId: string) => void;
  onNegotiateRenewal: (
    wrestlerId: string,
    offer: WrestlerNegotiationOffer
  ) => WrestlerNegotiationDecision;
  onReleaseWrestler: (wrestlerId: string) => void;
  onCreateChampionship: (params: {
    name: string;
    tier: 'principal' | 'secundario' | 'especial';
    division: ChampionshipDivision;
    prestigeBonus: number;
    cost: number;
    holderId: string | null;
    holderPartnerId?: string | null;
    imageUrl?: string;
  }) => void;
  onUpdateChampionshipDesign: (championshipId: string, imageUrl: string) => void;
  onSetChampionshipHolder: (
    championshipId: string,
    holderId: string | null,
    partnerId?: string | null
  ) => void;
  onRetireChampionship: (championshipId: string) => void;
  onUnlockWomensDivision: () => void;
  onCreateTagTeam: (
    name: string,
    memberAId: string,
    memberBId: string,
    finisher: string
  ) => void;
  onDissolveTagTeam: (teamId: string) => void;
  onRenameTagTeam?: (teamId: string, nextName: string, nextFinisher: string) => void;
  onSwapTagTeamMember?: (teamId: string, replaceIndex: 0 | 1, newMemberId: string) => void;
  onCreateFaction: (params: {
    name: string;
    leaderId: string;
    memberIds: string[];
    alignment: FactionAlignment;
    style: FactionStyle;
  }) => void;
  onAddFactionMember: (factionId: string, wrestlerId: string) => void;
  onRemoveFactionMember: (factionId: string, wrestlerId: string) => void;
  onSetFactionLeader: (factionId: string, leaderId: string) => void;
  onDissolveFaction: (factionId: string) => void;
  onSetFactionRelation: (
    factionId: string,
    targetFactionId: string | null,
    relation: 'rival' | 'aliada'
  ) => void;
  onDismissAlert: (alertId: string) => void;
  onSaveWrestlerCustom: (data: {
    id?: string;
    name: string;
    alias: string;
    bio: string;
    age: number;
    gender: Gender;
    division: Division;
    cardPosition: CardPosition;
    nationality: CountryCode;
    personality: WrestlerPersonality;
    finisher: string;
    alignment: Alignment;
    style: WrestlingStyle;
    portraitUrl: string;
    accentColor: string;
  }) => void;
  onOpenProfile: (wrestler: Wrestler) => void;
  onOpenLeague?: (leagueId: string) => void;
  onOpenChampionship?: (championshipId: string) => void;
  subTabIntent?: { tab: 'plantilla' | 'equipos' | 'facciones' | 'campeonatos'; nonce: number } | null;
}

export const RosterView: React.FC<RosterViewProps> = ({
  state,
  onTurnAlignment,
  onTrainWrestler,
  onRecoverWrestler,
  onRenewContract,
  onNegotiateRenewal,
  onReleaseWrestler,
  onCreateChampionship,
  onUpdateChampionshipDesign,
  onSetChampionshipHolder,
  onRetireChampionship,
  onUnlockWomensDivision,
  onCreateTagTeam,
  onDissolveTagTeam,
  onRenameTagTeam,
  onSwapTagTeamMember,
  onCreateFaction,
  onAddFactionMember,
  onRemoveFactionMember,
  onSetFactionLeader,
  onDissolveFaction,
  onSetFactionRelation,
  onDismissAlert,
  onSaveWrestlerCustom,
  onOpenProfile,
  onOpenLeague,
  onOpenChampionship,
  subTabIntent,
}) => {
  const [subTab, setSubTab] = useState<'plantilla' | 'equipos' | 'facciones' | 'campeonatos'>(
    subTabIntent?.tab ?? 'plantilla'
  );
  useEffect(() => {
    if (subTabIntent?.tab) setSubTab(subTabIntent.tab);
  }, [subTabIntent?.nonce, subTabIntent?.tab]);

  const [search, setSearch] = useState('');
  const [alignFilter, setAlignFilter] = useState<'Todos' | Alignment>('Todos');
  const [tierFilter, setTierFilter] = useState<'Todos' | RosterTier>('Todos');
  const [divisionFilter, setDivisionFilter] = useState<'Todas' | Division>('Todas');
  const [nationalityFilter, setNationalityFilter] = useState<'Todas' | CountryCode>('Todas');
  const [ageFilter, setAgeFilter] = useState<'Todas' | 'joven' | 'prime' | 'veterano'>('Todas');
  const [popFilter, setPopFilter] = useState<number>(0);
  const [contractFilter, setContractFilter] = useState<'Todos' | '6m' | '3m' | 'descontento'>('Todos');
  const [styleFilter, setStyleFilter] = useState<'Todos' | WrestlingStyle>('Todos');

  const [onlyShortlist, setOnlyShortlist] = useState(false);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [tablePreset, setTablePreset] = useState<TableColumnPreset>('basico');
  const [sortField, setSortField] = useState<WrestlerSortField>('ovr');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const { shortlistIds, toggleShortlist, isShortlisted } = useShortlist();
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const [editingWrestler, setEditingWrestler] = useState<Wrestler | null | undefined>(undefined);
  const [negotiateTarget, setNegotiateTarget] = useState<Wrestler | null>(null);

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

  const totalPayroll = useMemo(
    () => state.roster.reduce((sum, w) => sum + w.salary, 0),
    [state.roster]
  );
  const activeAlerts = useMemo(
    () => (state.satisfactionAlerts ?? []).filter((a) => !a.resolved),
    [state.satisfactionAlerts]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const list = state.roster.filter((w) => {
      const matchText =
        !q ||
        w.name.toLowerCase().includes(q) ||
        w.alias.toLowerCase().includes(q) ||
        w.style.toLowerCase().includes(q) ||
        w.personality.toLowerCase().includes(q);
      const matchAlign = alignFilter === 'Todos' || w.alignment === alignFilter;
      const matchTier = tierFilter === 'Todos' || w.tier === tierFilter;
      const matchDiv =
        divisionFilter === 'Todas' ||
        (divisionFilter === 'Femenina' ? w.gender === 'F' : w.gender === 'M');
      const matchNat = nationalityFilter === 'Todas' || w.nationality === nationalityFilter;
      const matchStyle = styleFilter === 'Todos' || w.style === styleFilter;
      const matchPop = w.popularity >= popFilter;
      const matchAge =
        ageFilter === 'Todas' ||
        (ageFilter === 'joven' && w.age <= 25) ||
        (ageFilter === 'prime' && w.age >= 26 && w.age <= 34) ||
        (ageFilter === 'veterano' && w.age >= 35);
      const matchContract =
        contractFilter === 'Todos' ||
        (contractFilter === '6m' && w.contractWeeks <= 24) ||
        (contractFilter === '3m' && w.contractWeeks <= 12) ||
        (contractFilter === 'descontento' && w.psychology.careerSatisfaction < 55);
      const matchShortlist = !onlyShortlist || shortlistIds.includes(w.id);

      return (
        matchText &&
        matchAlign &&
        matchTier &&
        matchDiv &&
        matchNat &&
        matchStyle &&
        matchPop &&
        matchAge &&
        matchContract &&
        matchShortlist
      );
    });
    return sortWrestlersList(list, sortField, sortDir, state.prestige, state.week);
  }, [
    state.roster,
    state.prestige,
    state.week,
    search,
    alignFilter,
    tierFilter,
    divisionFilter,
    nationalityFilter,
    styleFilter,
    popFilter,
    ageFilter,
    contractFilter,
    onlyShortlist,
    shortlistIds,
    sortField,
    sortDir,
  ]);

  const compareWrestlers = useMemo(
    () => state.roster.filter((w) => compareIds.includes(w.id)),
    [state.roster, compareIds]
  );

  const renderWrestlerActions = (w: Wrestler, compact = false) => {
    const trainCost = getWrestlerTrainingCost(w);
    const canTrain = canTrainWrestlerThisWeek(w, state.week);
    const recCost = getWrestlerRecoveryCost(w);
    const canRecover = canRecoverWrestlerThisWeek(w, state.week);

    return (
      <>
        <button
          type="button"
          disabled={state.budget < trainCost || !canTrain}
          title={
            w.lastTrainedWeek === state.week
              ? 'Ya entrenó esta semana'
              : `Entrenar ($${(trainCost / 1000).toFixed(1).replace('.0', '')}k)`
          }
          onClick={() => {
            soundEngine.playClick();
            onTrainWrestler(w.id);
          }}
          aria-label={`Entrenar a ${w.name}`}
          className="px-2 min-h-[36px] rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/10 text-xs text-slate-200 inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
        >
          <Dumbbell className="w-3.5 h-3.5 text-[#E5A93C]" />
          {!compact && (
            <span>
              {w.lastTrainedWeek === state.week
                ? '1/sem'
                : `$${(trainCost / 1000).toFixed(1).replace('.0', '')}k`}
            </span>
          )}
        </button>

        <button
          type="button"
          disabled={state.budget < recCost || !canRecover}
          title={
            w.lastRecoveredWeek === state.week
              ? 'Terapia ya aplicada esta semana'
              : `Terapia ($${(recCost / 1000).toFixed(1).replace('.0', '')}k)`
          }
          onClick={() => {
            soundEngine.playClick();
            onRecoverWrestler(w.id);
          }}
          aria-label={`Terapia para ${w.name}`}
          className="px-2 min-h-[36px] rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/10 text-xs text-slate-200 inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
        >
          <HeartPulse className="w-3.5 h-3.5 text-emerald-400" />
          {!compact && (
            <span>
              {w.lastRecoveredWeek === state.week
                ? '1/sem'
                : `$${(recCost / 1000).toFixed(1).replace('.0', '')}k`}
            </span>
          )}
        </button>

        {!compact && (
          <button
            type="button"
            disabled={state.budget < 5000}
            title="Cambiar bando Face/Heel ($5,000)"
            onClick={() => {
              soundEngine.playClick();
              onTurnAlignment(w.id);
            }}
            aria-label={`Cambiar bando de ${w.name}`}
            className="min-w-[36px] min-h-[36px] rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/10 text-sky-400 inline-flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        )}

        {!w.originLeagueName && w.specialReturnWeeks === undefined && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setNegotiateTarget(w);
            }}
            className={`px-2.5 min-h-[36px] rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
              w.contractWeeks <= 12
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-200 hover:bg-amber-500/30'
                : 'bg-[#0B0E14] border-white/15 text-slate-200 hover:border-[#E5A93C]'
            }`}
          >
            <FileSignature className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span>Negociar</span>
          </button>
        )}

        {w.contractWeeks <= 8 && !w.originLeagueName && (
          <button
            type="button"
            disabled={state.budget < w.signingBonus}
            onClick={() => {
              soundEngine.playSignContract();
              onRenewContract(w.id);
            }}
            className="px-2.5 min-h-[36px] rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-40 cursor-pointer"
          >
            Renovar
          </button>
        )}

        {!compact && (
          <button
            type="button"
            title="Personalizar luchador"
            aria-label={`Personalizar a ${w.name}`}
            onClick={() => {
              soundEngine.playClick();
              setEditingWrestler(w);
            }}
            className="min-w-[36px] min-h-[36px] rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/10 text-[#E5A93C] inline-flex items-center justify-center cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}

        {!compact && state.roster.length > 4 && (
          <HoldToConfirmButton
            variant="icon"
            tone="danger"
            holdMs={680}
            onConfirm={() => {
              soundEngine.playClick();
              onReleaseWrestler(w.id);
            }}
            title="Despedir luchador del roster"
            ariaLabel={`Despedir a ${w.name}`}
            className="min-w-[36px] min-h-[36px] w-9 h-9 rounded-lg bg-[#0B0E14] hover:bg-red-500/15 border border-white/10 hover:border-red-500/35 text-slate-400 hover:text-red-400 inline-flex items-center justify-center cursor-pointer"
          >
            <UserMinus className="w-3.5 h-3.5" />
          </HoldToConfirmButton>
        )}
      </>
    );
  };

  return (
    <div className="rs-land-compact-stack space-y-5">
      {/* Header + Sub-tabs */}
      <div className="rs-land-header-pad flex flex-col xl:flex-row xl:items-end justify-between gap-2.5 sm:gap-4 pb-4 border-b border-white/10">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#E5A93C] mb-0.5">
            Plantilla Activa · {state.roster.length} Superestrellas
            <span className="text-slate-400 font-normal">
              {' · '}Nómina{' '}
              <span className="font-mono-tabular text-white font-semibold">
                ${totalPayroll.toLocaleString('es-ES')}
              </span>
            </span>
          </div>
          <h1 className="rs-land-title font-display font-bold text-3xl text-white tracking-tight truncate">
            Roster, Parejas y Campeonatos
          </h1>
          <p className="rs-land-hide text-xs sm:text-sm text-slate-400 mt-1">
            Nómina semanal:{' '}
            <span className="font-mono-tabular text-white font-semibold">
              ${totalPayroll.toLocaleString('es-ES')}
            </span>
            {' · '}Toca cualquier luchador para abrir su ficha completa por pestañas.
          </p>
        </div>

        <div className="w-full xl:w-auto overflow-x-auto rs-no-scrollbar">
          <Tabs<'plantilla' | 'equipos' | 'facciones' | 'campeonatos'>
            variant="segmented"
            value={subTab}
            onChange={(next) => {
              soundEngine.playClick();
              setSubTab(next);
            }}
            items={[
              { id: 'plantilla', label: 'Plantilla', badge: state.roster.length },
              { id: 'equipos', label: 'Equipos', badge: (state.tagTeams ?? []).length },
              {
                id: 'facciones',
                label: 'Facciones',
                badge: (state.factions ?? []).filter((f) => f.active).length,
              },
              { id: 'campeonatos', label: 'Campeonatos', badge: state.championships.length },
            ]}
          />
        </div>
      </div>

      {/* Locker Room Alerts */}
      {activeAlerts.length > 0 && (
        <div className="rounded-xl bg-[#141923] border border-amber-500/35 p-4 space-y-2.5">
          <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            Seguimiento de Vestidor y Contratos ({activeAlerts.length})
          </div>
          <div className="grid md:grid-cols-2 gap-2.5">
            {activeAlerts.slice(0, 4).map((al) => {
              const target = state.roster.find((w) => w.id === al.wrestlerId);
              return (
                <div
                  key={al.id}
                  className="p-3 rounded-lg bg-[#0B0E14] border border-white/10 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-semibold ${
                        al.urgent ? 'text-amber-300' : 'text-white'
                      }`}
                    >
                      {al.title}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{al.detail}</p>
                    {target && (
                      <div className="flex items-center gap-3 mt-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setNegotiateTarget(target);
                          }}
                          className="text-xs font-semibold text-[#E5A93C] hover:underline cursor-pointer"
                        >
                          Negociar Contrato
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenProfile(target);
                          }}
                          className="text-xs text-sky-400 hover:underline cursor-pointer"
                        >
                          Ver Ficha
                        </button>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Descartar aviso"
                    onClick={() => onDismissAlert(al.id)}
                    className="p-1 text-slate-500 hover:text-white cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Women's Division Expansion Banner */}
      {state.womensDivisionUnlocked === false && (
        <div className="rounded-2xl bg-[#141923] border border-[#E5A93C]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Expansión de Empresa · División Femenil Bloqueada
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Requiere{' '}
              <strong className="text-white">{WOMENS_DIVISION_MIN_PRESTIGE} de Prestigio</strong>{' '}
              (actual: <span className="font-mono-tabular">{state.prestige}</span>) e inversión de{' '}
              <strong className="font-mono-tabular text-[#E5A93C]">
                ${WOMENS_DIVISION_UNLOCK_COST.toLocaleString('es-ES')}
              </strong>
              .
            </p>
          </div>
          <button
            type="button"
            disabled={
              state.prestige < WOMENS_DIVISION_MIN_PRESTIGE ||
              state.budget < WOMENS_DIVISION_UNLOCK_COST
            }
            onClick={() => {
              soundEngine.playSignContract();
              onUnlockWomensDivision();
            }}
            className="px-4 min-h-[44px] rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold whitespace-nowrap disabled:opacity-40 cursor-pointer shrink-0"
          >
            Inaugurar División Femenil ($55k)
          </button>
        </div>
      )}

      {subTab === 'campeonatos' ? (
        <ChampionshipsPanel
          state={state}
          onCreateChampionship={onCreateChampionship}
          onUpdateChampionshipDesign={onUpdateChampionshipDesign}
          onSetChampionshipHolder={onSetChampionshipHolder}
          onRetireChampionship={onRetireChampionship}
          onOpenWrestlerProfile={onOpenProfile}
          onOpenLeague={onOpenLeague}
          onOpenChampionshipProfile={onOpenChampionship}
        />
      ) : subTab === 'equipos' ? (
        <RosterTagTeamsTab
          state={state}
          onCreateTagTeam={onCreateTagTeam}
          onDissolveTagTeam={onDissolveTagTeam}
          onRenameTagTeam={onRenameTagTeam}
          onSwapTagTeamMember={onSwapTagTeamMember}
          onOpenProfile={onOpenProfile}
        />
      ) : subTab === 'facciones' ? (
        <RosterFactionsTab
          state={state}
          onCreateFaction={onCreateFaction}
          onAddMember={onAddFactionMember}
          onRemoveMember={onRemoveFactionMember}
          onSetLeader={onSetFactionLeader}
          onDissolveFaction={onDissolveFaction}
          onSetRelation={onSetFactionRelation}
          onOpenProfile={onOpenProfile}
        />
      ) : (
        <div className="space-y-4">
          <RosterFiltersBar
            search={search}
            onSearchChange={setSearch}
            alignFilter={alignFilter}
            onAlignChange={setAlignFilter}
            divisionFilter={divisionFilter}
            onDivisionChange={setDivisionFilter}
            tierFilter={tierFilter}
            onTierChange={setTierFilter}
            nationalityFilter={nationalityFilter}
            onNationalityChange={setNationalityFilter}
            styleFilter={styleFilter}
            onStyleChange={setStyleFilter}
            ageFilter={ageFilter}
            onAgeChange={setAgeFilter}
            popFilter={popFilter}
            onPopChange={setPopFilter}
            contractFilter={contractFilter}
            onContractChange={setContractFilter}
            onlyShortlist={onlyShortlist}
            onToggleOnlyShortlist={() => setOnlyShortlist((v) => !v)}
            shortlistCount={shortlistIds.filter((id) => state.roster.some((w) => w.id === id)).length}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            tablePreset={tablePreset}
            onTablePresetChange={setTablePreset}
            compareCount={compareWrestlers.length}
            onOpenCompare={() => setCompareOpen(true)}
            canCreateWrestler={state.budget >= 18000}
            onCreateWrestler={() => setEditingWrestler(null)}
            shownCount={filtered.length}
            totalCount={state.roster.length}
          />

          {filtered.length === 0 ? (
            <EmptyState
              icon={<Users className="w-5 h-5" />}
              title="Sin luchadores con estos filtros"
              description="Prueba limpiando el buscador o cambiando los filtros de división, estilo o shortlist."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setAlignFilter('Todos');
                    setDivisionFilter('Todas');
                    setTierFilter('Todos');
                    setNationalityFilter('Todas');
                    setStyleFilter('Todos');
                    setAgeFilter('Todas');
                    setPopFilter(0);
                    setContractFilter('Todos');
                    setOnlyShortlist(false);
                  }}
                  className="px-4 min-h-[44px] rounded-xl bg-[#1B2230] hover:bg-[#252E42] border border-white/15 text-xs font-semibold text-white cursor-pointer"
                >
                  Restablecer filtros
                </button>
              }
            />
          ) : viewMode === 'table' ? (
            <WrestlerTable
              wrestlers={filtered}
              preset={tablePreset}
              sortField={sortField}
              sortDir={sortDir}
              onSortChange={handleSortChange}
              championships={state.championships}
              employerPrestige={state.prestige}
              currentWeek={state.week}
              shortlistIds={shortlistIds}
              onToggleShortlist={toggleShortlist}
              compareIds={compareIds}
              onToggleCompare={toggleCompare}
              onOpenProfile={onOpenProfile}
              renderRowAction={(w) => renderWrestlerActions(w, true)}
            />
          ) : (
            <div className="rs-card-grid-3 grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((w) => {
                const heldBelts = state.championships.filter(
                  (c) => c.holderId === w.id || c.holderPartnerId === w.id
                );
                const team = w.tagTeamId
                  ? (state.tagTeams ?? []).find((t) => t.id === w.tagTeamId)
                  : undefined;

                return (
                  <WrestlerCard
                    key={w.id}
                    wrestler={w}
                    heldBelts={heldBelts}
                    subtitleExtra={team ? `Dupla: ${team.name}` : undefined}
                    secondaryNote={
                      w.originLeagueName
                        ? `Préstamo de ${w.originLeagueName}`
                        : `${w.wins}V-${w.losses}D · ${formatContractMonthsAndWeeks(w.contractWeeks)}`
                    }
                    shortlisted={isShortlisted(w.id)}
                    onToggleShortlist={() => toggleShortlist(w.id)}
                    compared={compareIds.includes(w.id)}
                    compareDisabled={compareIds.length >= 3}
                    onToggleCompare={() => toggleCompare(w.id)}
                    onOpenProfile={() => onOpenProfile(w)}
                    actions={renderWrestlerActions(w, false)}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Edit / Create Custom Wrestler Modal */}
      {editingWrestler !== undefined && (
        <EditWrestlerModal
          wrestler={editingWrestler}
          photoUsage={getPhotoUsageMap(state, editingWrestler?.id)}
          defaultNationality={state.brand.country}
          womensDivisionUnlocked={state.womensDivisionUnlocked}
          onSave={onSaveWrestlerCustom}
          onClose={() => setEditingWrestler(undefined)}
        />
      )}

      {/* Agent Dialogue Renewal Drawer */}
      {negotiateTarget && (
        <NegotiationDrawer
          onClose={() => setNegotiateTarget(null)}
          title={`Renovación · ${negotiateTarget.name}`}
          subtitle={`Actual: $${negotiateTarget.salary.toLocaleString('es-ES')}/sem · Resta ${formatContractMonthsAndWeeks(negotiateTarget.contractWeeks)}`}
          wrestler={negotiateTarget}
          mode="renewal"
          targetPrestige={state.prestige}
          targetCountry={state.brand.country}
          difficulty={state.brand.difficulty}
          playerBudget={state.budget}
          gmWrestlerRelationScore={(state.gmWrestlerRelations ?? {})[negotiateTarget.id]?.score ?? 0}
          onSubmitOffer={(offer) => onNegotiateRenewal(negotiateTarget.id, offer)}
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
            onOpenProfile(w);
          }}
          onClose={() => setCompareOpen(false)}
        />
      )}
    </div>
  );
};
