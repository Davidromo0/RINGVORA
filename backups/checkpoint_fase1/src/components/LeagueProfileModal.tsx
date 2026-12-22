import React, { useMemo, useState } from 'react';
import {
  Award,
  Users,
  TrendingUp,
  Search,
  ArrowRightLeft,
  History,
  Flame,
  Building2,
  Shield,
  ShieldAlert,
  Briefcase,
  Handshake,
} from './ui/icons';
import { COUNTRIES } from '../data/brands';
import { assetUrl } from '../utils/assets';
import {
  createPresetPlayerGm,
  GM_MANAGEMENT_STYLES,
  GM_ORIGINS,
  resolveRivalGm,
} from '../data/gms';
import {
  evaluateCompanySwitchEligibility,
  getGmLeagueRelationStatus,
} from '../engine/gmSystem';
import {
  CareerState,
  Division,
  RivalPromotion,
  Wrestler,
  WorkspaceTab,
} from '../types/game';
import { CompanyLogo } from './CompanyLogo';
import { GmOfficeTab } from './GmOfficeModal';
import { GmPortrait } from './GmPortrait';
import { WrestlerAvatar } from './WrestlerAvatar';
import { Drawer, type BreadcrumbItem } from './ui';
import { soundEngine } from '../utils/audio';

interface LeagueProfileModalProps {
  leagueId: string; // 'player' or RivalPromotion.id
  state: CareerState;
  onClose: () => void;
  onBack?: () => void;
  breadcrumbs?: BreadcrumbItem[];
  onOpenWrestler: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenChampionship: (championshipId: string) => void;
  onGoToTransfers?: (leagueId: string) => void;
  onNavigateTab?: (tab: WorkspaceTab) => void;
  onOpenGmOffice?: (tab?: GmOfficeTab) => void;
  onSwitchCompany?: (leagueId: string) => { ok: boolean; message: string };
}

export const LeagueProfileModal: React.FC<LeagueProfileModalProps> = ({
  leagueId,
  state,
  onClose,
  onBack,
  breadcrumbs,
  onOpenWrestler,
  onOpenChampionship,
  onGoToTransfers,
  onNavigateTab,
  onOpenGmOffice,
  onSwitchCompany,
}) => {
  const [search, setSearch] = useState('');
  const [divFilter, setDivFilter] = useState<'Todas' | Division>('Todas');
  const [switchMessage, setSwitchMessage] = useState<string | null>(null);

  const isPlayer = leagueId === 'player' || leagueId === state.brand.managedCompanyId;
  const rival: RivalPromotion | undefined = isPlayer
    ? undefined
    : state.leagues.find((l) => l.id === leagueId);

  if (!isPlayer && !rival) {
    return null;
  }

  const companyName = isPlayer ? state.brand.name : rival!.name;
  const shortCode = isPlayer ? state.brand.shortCode : rival!.shortCode;
  const country = isPlayer ? state.brand.country : rival!.country;
  const city = isPlayer ? state.brand.city : rival!.city;
  const accentColor = isPlayer ? state.brand.primaryColor : rival!.accentColor;
  const prestige = isPlayer ? state.prestige : rival!.prestige;
  const fans = isPlayer ? state.fans : rival!.fans;
  const budget = isPlayer ? state.budget : rival!.budget;
  const roster = isPlayer
    ? state.roster
    : rival!.roster?.length
    ? rival!.roster
    : rival!.topStars;
  const championships = isPlayer ? state.championships : rival!.championships;
  const tagTeams = isPlayer ? state.tagTeams ?? [] : rival!.tagTeams ?? [];
  const philosophyLabel = isPlayer
    ? state.brand.focus === 'tecnica'
      ? 'Técnica y Prestigio'
      : state.brand.focus === 'caos'
      ? 'Caos e Intensidad'
      : 'Espectáculo Total'
    : rival!.philosophy;
  const lore = isPlayer
    ? `${state.brand.name} compite desde ${state.brand.city} (${COUNTRIES[state.brand.country].name}) bajo tu dirección general.`
    : rival!.lore;

  const avgRosterPower =
    state.roster.length > 0
      ? state.roster.reduce((s, w) => s + w.skill * 0.55 + w.popularity * 0.45, 0) /
        state.roster.length
      : 70;
  const playerPower = Math.round(avgRosterPower * 0.5 + state.prestige * 0.4 + 9);
  const globalRank = useMemo(() => {
    const entries = [
      { id: 'player', score: playerPower * 0.6 + state.prestige * 0.4 },
      ...state.leagues.map((l) => ({
        id: l.id,
        score: l.powerRating * 0.6 + l.prestige * 0.4,
      })),
    ].sort((a, b) => b.score - a.score);
    const targetId = isPlayer ? 'player' : rival!.id;
    return Math.max(1, entries.findIndex((e) => e.id === targetId) + 1);
  }, [isPlayer, playerPower, rival, state.leagues, state.prestige]);

  const lockerMood = isPlayer
    ? roster.reduce((s, w) => s + w.morale, 0) / Math.max(1, roster.length) >= 75
      ? 'euforico'
      : roster.reduce((s, w) => s + w.morale, 0) / Math.max(1, roster.length) < 52
      ? 'tenso'
      : 'estable'
    : rival!.lockerRoomMood ?? 'estable';

  const moodMeta: Record<string, { label: string; cls: string }> = {
    euforico: {
      label: 'Vestidor Eufórico',
      cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    },
    estable: {
      label: 'Vestidor Estable',
      cls: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    },
    tenso: {
      label: 'Vestidor Tenso',
      cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    },
    austero: {
      label: 'Régimen Austero',
      cls: 'bg-red-500/15 text-red-300 border-red-500/35',
    },
  };

  const filteredRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...roster]
      .filter((w) => {
        if (divFilter === 'Femenina' && w.gender !== 'F') return false;
        if ((divFilter === 'Masculina' || divFilter === 'Crucero') && w.gender !== 'M') return false;
        if (!q) return true;
        return (
          w.name.toLowerCase().includes(q) ||
          w.alias.toLowerCase().includes(q) ||
          w.style.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70));
  }, [roster, search, divFilter]);

  const lastShow = isPlayer ? state.lastShowOutcome : rival!.lastShowSummary;

  return (
    <Drawer
      onClose={onClose}
      onBack={onBack}
      breadcrumbs={breadcrumbs}
      size="xl"
      title={companyName}
      subtitle={`${shortCode} · ${COUNTRIES[country]?.flagLabel ?? country} · ${city} · #${globalRank} Mundial`}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-400">
            Haz clic en cualquier luchador o campeonato para abrir su ficha completa.
          </div>

          <div className="flex items-center gap-2">
            {!isPlayer && onGoToTransfers && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onGoToTransfers(rival!.id);
                }}
                className="px-4 py-2 min-h-[40px] rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                Ir a Traspasos ({shortCode})
              </button>
            )}
            {isPlayer && onNavigateTab && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                  onNavigateTab('roster');
                }}
                className="px-4 py-2 min-h-[40px] rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold cursor-pointer"
              >
                Gestionar Plantilla y Títulos
              </button>
            )}
          </div>
        </div>
      }
    >
      {/* Company Summary Strip */}
      <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 flex flex-col sm:flex-row gap-4 items-start">
        <div
          className="p-1.5 rounded-xl bg-[#141923] border shrink-0"
          style={{ borderColor: `${accentColor}66` }}
        >
          <CompanyLogo
            companyId={isPlayer ? state.brand.managedCompanyId : rival!.id}
            shortCode={shortCode}
            accentColor={accentColor}
            name={companyName}
            focus={isPlayer ? state.brand.focus : 'tecnica'}
            size="lg"
          />
        </div>

        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded border border-sky-500/35 bg-sky-500/15 text-sky-300 font-semibold font-mono-tabular">
              #{globalRank} Mundial
            </span>
            <span
              className={`px-2 py-0.5 rounded border text-xs font-semibold ${
                moodMeta[lockerMood]?.cls ?? moodMeta.estable.cls
              }`}
            >
              {moodMeta[lockerMood]?.label ?? 'Estable'}
            </span>
            {!isPlayer && rival?.financialStrategy && (
              <span className="px-2 py-0.5 rounded border border-emerald-500/35 bg-emerald-500/15 text-emerald-300 text-xs font-semibold">
                Estrategia:{' '}
                {rival.financialStrategy === 'expansion'
                  ? 'Expansión'
                  : rival.financialStrategy === 'austeridad'
                  ? 'Austeridad'
                  : 'Equilibrio'}
              </span>
            )}
            <span className="px-2 py-0.5 rounded border border-white/15 bg-[#141923] text-slate-300 text-xs">
              {isPlayer
                ? `Acad. Nv.${state.facilities?.academyLevel ?? 1} · Prod. Nv.${state.facilities?.productionLevel ?? 1}`
                : `Acad. Nv.${rival?.academyLevel ?? 1} · Prod. Nv.${rival?.productionLevel ?? 1}`}
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {lore} · Estilo: <strong className="text-white">{philosophyLabel}</strong>
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="space-y-5">
          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-slate-400">Prestigio</div>
              <div className="font-mono-tabular text-xl font-extrabold text-[#E5A93C] mt-0.5">
                {prestige}/100
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-slate-400">Afición Global</div>
              <div className="font-mono-tabular text-xl font-extrabold text-white mt-0.5">
                {fans.toLocaleString('es-ES')}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-slate-400">Presupuesto</div>
              <div
                className={`font-mono-tabular text-xl font-extrabold mt-0.5 ${
                  budget >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                ${budget.toLocaleString('es-ES')}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-slate-400">Elenco Activo</div>
              <div className="font-mono-tabular text-xl font-extrabold text-sky-400 mt-0.5">
                {roster.length} luchadores
              </div>
            </div>
          </div>

          {/* General Manager Executive Card */}
          {(() => {
            const playerGm =
              state.gm ??
              createPresetPlayerGm({
                nationality: state.brand.country,
                accentColor: state.brand.primaryColor,
              });
            const gmData = isPlayer ? playerGm : resolveRivalGm(rival!);
            const originLabel =
              GM_ORIGINS.find((o) => o.id === gmData.origin)?.label ?? gmData.origin;
            const styleLabel =
              GM_MANAGEMENT_STYLES.find((s) => s.id === gmData.managementStyle)?.label ??
              gmData.managementStyle;
            const relScore = !isPlayer
              ? (state.gmLeagueRelations ?? {})[rival!.id]?.score ?? 0
              : null;
            const relStatus =
              relScore !== null ? getGmLeagueRelationStatus(relScore) : null;
            const switchEval = !isPlayer
              ? evaluateCompanySwitchEligibility(state, rival!)
              : null;

            return (
              <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-14 h-16 rounded-xl overflow-hidden border border-white/15 bg-[#141923] shrink-0">
                    <GmPortrait
                      portraitUrl={gmData.portraitUrl}
                      avatar={gmData.avatar}
                      accentColor={gmData.accentColor}
                      name={gmData.name}
                      age={gmData.age}
                      gender={gmData.gender}
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5 text-[#E5A93C]" />
                        {isPlayer ? 'Tu General Manager' : 'General Manager Rival'}
                      </span>
                      {relScore !== null && relStatus && (
                        <span
                          className={`px-2 py-0.5 rounded border text-xs font-semibold ${
                            relScore >= 20
                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                              : relScore <= -20
                              ? 'bg-red-500/15 border-red-500/35 text-red-300'
                              : 'bg-sky-500/15 border-sky-500/35 text-sky-300'
                          }`}
                        >
                          Relación {relScore >= 0 ? `+${relScore}` : relScore} · {relStatus}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-bold text-white">
                      {gmData.name}{' '}
                      <span className="text-[#E5A93C] font-normal">"{gmData.alias}"</span>
                    </div>
                    <div className="text-xs text-slate-300">
                      {originLabel} · {styleLabel} ·{' '}
                      {COUNTRIES[gmData.nationality]?.flagLabel ?? gmData.nationality}
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2 max-w-xl">
                      {gmData.bio}
                    </p>
                    {switchMessage && (
                      <div className="text-xs text-amber-300 pt-0.5">{switchMessage}</div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-col items-stretch gap-2 shrink-0 w-full sm:w-auto">
                  {onOpenGmOffice && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onClose();
                        onOpenGmOffice(isPlayer ? 'perfil' : 'gms');
                      }}
                      className="px-3 py-2 rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-white/15 hover:border-[#E5A93C]/50 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Handshake className="w-3.5 h-3.5 text-[#E5A93C]" />
                      {isPlayer ? 'Oficina GM' : 'Diplomacia con GM'}
                    </button>
                  )}
                  {!isPlayer && onSwitchCompany && switchEval && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        const res = onSwitchCompany(rival!.id);
                        if (!res.ok) {
                          setSwitchMessage(res.message);
                        }
                      }}
                      className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        switchEval.allowed
                          ? 'bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14]'
                          : 'bg-[#141923] border border-white/10 text-slate-300 hover:border-amber-400/40'
                      }`}
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      {switchEval.allowed
                        ? 'Asumir Dirección'
                        : `Req. Rep. ${switchEval.minReputation}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Latest Show + Internal Stories */}
          <div className="grid lg:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2">
              <div className="font-semibold text-white flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#E5A93C]" />
                Último Evento Emitido
              </div>
              {lastShow ? (
                isPlayer ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#E5A93C]">
                        {(lastShow as NonNullable<CareerState['lastShowOutcome']>).showTitle}
                      </span>
                      <span className="font-mono-tabular font-bold text-white">
                        {(lastShow as NonNullable<CareerState['lastShowOutcome']>).overallRating.toFixed(2)}★
                      </span>
                    </div>
                    <div className="text-slate-400">
                      Asistencia:{' '}
                      {(lastShow as NonNullable<CareerState['lastShowOutcome']>).financials.attendance.toLocaleString('es-ES')}{' '}
                      espectadores
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#E5A93C]">
                        {(lastShow as NonNullable<RivalPromotion['lastShowSummary']>).showName}
                      </span>
                      <span className="font-mono-tabular font-bold text-white">
                        {(lastShow as NonNullable<RivalPromotion['lastShowSummary']>).rating.toFixed(2)}★
                      </span>
                    </div>
                    <div className="text-slate-200">
                      Estelar: {(lastShow as NonNullable<RivalPromotion['lastShowSummary']>).mainEvent}
                    </div>
                    {(lastShow as NonNullable<RivalPromotion['lastShowSummary']>).matchHighlights?.length > 0 && (
                      <ul className="space-y-1 text-xs text-slate-400 pt-1">
                        {(lastShow as NonNullable<RivalPromotion['lastShowSummary']>).matchHighlights
                          .slice(0, 3)
                          .map((h, i) => (
                            <li key={i}>• {h}</li>
                          ))}
                      </ul>
                    )}
                  </>
                )
              ) : (
                <div className="text-slate-400">
                  {rival?.lastHeadline ?? 'Aún no hay registro de show en esta temporada.'}
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2">
              <div className="font-semibold text-white flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[#DC2626]" />
                {isPlayer ? 'Rivalidades Activas' : 'Historias Internas'}
              </div>
              {isPlayer ? (
                state.rivalries.filter((r) => !r.resolved).length === 0 ? (
                  <div className="text-slate-400">No hay feudos activos actualmente.</div>
                ) : (
                  <div className="space-y-1.5">
                    {state.rivalries
                      .filter((r) => !r.resolved)
                      .slice(0, 3)
                      .map((r) => {
                        const wA = state.roster.find((w) => w.id === r.wrestlerAId);
                        const wB = state.roster.find((w) => w.id === r.wrestlerBId);
                        return (
                          <div
                            key={r.id}
                            className="p-2 rounded-lg bg-[#141923] border border-white/10 flex items-center justify-between gap-2"
                          >
                            <div className="flex flex-wrap items-center gap-1 min-w-0">
                              {wA && (
                                <button
                                  type="button"
                                  onClick={() => onOpenWrestler(wA, true)}
                                  className="font-semibold text-white hover:text-[#E5A93C] hover:underline cursor-pointer"
                                >
                                  {wA.name}
                                </button>
                              )}
                              <span className="text-slate-400">vs</span>
                              {wB && (
                                <button
                                  type="button"
                                  onClick={() => onOpenWrestler(wB, true)}
                                  className="font-semibold text-white hover:text-[#E5A93C] hover:underline cursor-pointer"
                                >
                                  {wB.name}
                                </button>
                              )}
                            </div>
                            <span className="font-mono-tabular text-[#E5A93C] font-bold shrink-0">
                              {r.heat}%
                            </span>
                          </div>
                        );
                      })}
                  </div>
                )
              ) : (rival!.internalStories ?? []).length === 0 ? (
                <div className="text-slate-400">Sin tramas activas registradas esta semana.</div>
              ) : (
                <div className="space-y-1.5">
                  {(rival!.internalStories ?? []).slice(0, 3).map((st) => (
                    <div
                      key={st.id}
                      className="p-2 rounded-lg bg-[#141923] border border-white/10 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">{st.title}</span>
                        <span className="font-mono-tabular text-[#E5A93C]">{st.intensity}%</span>
                      </div>
                      <div className="text-xs text-slate-400">{st.summary}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Championships */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#E5A93C]" />
              Campeonatos Oficiales ({championships.length})
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {championships.map((ch) => {
                const holder = ch.holderId ? roster.find((w) => w.id === ch.holderId) : undefined;
                const partner = ch.holderPartnerId
                  ? roster.find((w) => w.id === ch.holderPartnerId)
                  : undefined;
                return (
                  <div
                    key={ch.id}
                    className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 flex items-center gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onOpenChampionship(ch.id);
                      }}
                      className="shrink-0 cursor-pointer"
                      aria-label={`Ver detalles de ${ch.name}`}
                    >
                      <img
                        src={assetUrl(ch.imageUrl)}
                        alt={ch.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover border border-[#E5A93C]/40 hover:border-[#E5A93C]"
                      />
                    </button>
                    <div className="min-w-0 flex-1 text-xs space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenChampionship(ch.id);
                        }}
                        className="font-semibold text-white hover:text-[#E5A93C] hover:underline truncate block text-left w-full cursor-pointer"
                      >
                        {ch.name}
                      </button>
                      <div className="text-xs text-slate-400">
                        Div. {ch.division} · Prestigio {ch.prestige}
                      </div>
                      <div className="text-xs truncate">
                        Campeón:{' '}
                        {holder ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onOpenWrestler(holder, isPlayer)}
                              className="text-[#E5A93C] font-semibold hover:underline cursor-pointer"
                            >
                              {holder.name}
                            </button>
                            {partner && (
                              <>
                                {' & '}
                                <button
                                  type="button"
                                  onClick={() => onOpenWrestler(partner, isPlayer)}
                                  className="text-[#E5A93C] font-semibold hover:underline cursor-pointer"
                                >
                                  {partner.name}
                                </button>
                              </>
                            )}
                          </>
                        ) : (
                          <span className="text-slate-400">Vacante</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Factions if any */}
          {((isPlayer ? state.factions : rival!.factions) ?? []).filter((f) => f.active).length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-[#E5A93C]" />
                Facciones Activas ({((isPlayer ? state.factions : rival!.factions) ?? []).filter((f) => f.active).length})
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                {((isPlayer ? state.factions : rival!.factions) ?? [])
                  .filter((f) => f.active)
                  .map((fac) => {
                    const leader = roster.find((w) => w.id === fac.leaderId);
                    return (
                      <div
                        key={fac.id}
                        className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#E5A93C] truncate">{fac.name}</span>
                          <span className="text-xs text-slate-300 shrink-0">
                            {fac.alignment}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300 truncate">
                          Líder:{' '}
                          {leader ? (
                            <button
                              type="button"
                              onClick={() => onOpenWrestler(leader, isPlayer)}
                              className="text-white font-medium hover:text-[#E5A93C] hover:underline cursor-pointer"
                            >
                              {leader.name}
                            </button>
                          ) : (
                            'Vacante'
                          )}{' '}
                          · {fac.memberIds.length} miembros
                        </div>
                        <div className="text-xs text-slate-400 font-mono-tabular">
                          Cohesión {fac.cohesion}% · Dominio {fac.dominance}%
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Tag Teams if any */}
          {tagTeams.filter((t) => t.active !== false).length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-sky-400" />
                Equipos Oficiales ({tagTeams.filter((t) => t.active !== false).length})
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                {tagTeams
                  .filter((t) => t.active !== false)
                  .map((team) => {
                    const mA = roster.find((w) => w.id === team.memberIds[0]);
                    const mB = roster.find((w) => w.id === team.memberIds[1]);
                    return (
                      <div
                        key={team.id}
                        className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1"
                      >
                        <div className="font-semibold text-[#E5A93C]">{team.name}</div>
                        <div className="text-slate-200 flex flex-wrap items-center gap-1">
                          {mA ? (
                            <button
                              type="button"
                              onClick={() => onOpenWrestler(mA, isPlayer)}
                              className="hover:text-[#E5A93C] hover:underline cursor-pointer"
                            >
                              {mA.name}
                            </button>
                          ) : (
                            <span>Socio</span>
                          )}
                          <span className="text-slate-500">&amp;</span>
                          {mB ? (
                            <button
                              type="button"
                              onClick={() => onOpenWrestler(mB, isPlayer)}
                              className="hover:text-[#E5A93C] hover:underline cursor-pointer"
                            >
                              {mB.name}
                            </button>
                          ) : (
                            <span>Socio</span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 font-mono-tabular">
                          Química {team.chemistry}% · {team.wins}V-{team.losses}D
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Full Filterable Roster */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                Roster Completo ({filteredRoster.length})
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filtrar talento..."
                    className="pl-8 pr-3 py-1.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
                  />
                </div>
                {(['Todas', 'Masculina', 'Femenina'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDivFilter(d)}
                    className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                      divFilter === d
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C] font-semibold'
                        : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredRoster.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenWrestler(w, isPlayer);
                  }}
                  className="p-2.5 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/10 hover:border-[#E5A93C]/45 flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <WrestlerAvatar wrestler={w} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-white truncate">{w.name}</span>
                      <span className="font-mono-tabular text-xs font-extrabold text-[#E5A93C] shrink-0">
                        {w.ovr ?? 74}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {w.division} · {w.cardPosition} ·{' '}
                      <span className={w.alignment === 'Face' ? 'text-sky-400' : 'text-red-400'}>
                        {w.alignment}
                      </span>
                    </div>
                    {(w.injuredWeeks ?? 0) > 0 && (
                      <div className="text-xs text-red-400 flex items-center gap-1 mt-0.5">
                        <ShieldAlert className="w-3 h-3" />
                        Baja {w.injuredWeeks} sem.
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
    </Drawer>
  );
};
