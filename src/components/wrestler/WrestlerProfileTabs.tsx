import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Brain,
  Briefcase,
  Building2,
  Crown,
  FileText,
  Flame,
  History,
  Milestone,
  Target,
  Users,
} from '../ui/icons';
import { PERSONALITY_EFFECTS } from '../../data/brands';
import { formatContractMonthsAndWeeks, getContractAlertLevel } from '../../data/wrestlerFactory';
import { getWrestlerChampionshipHistory } from '../../engine/careerHistory';
import { getGmWrestlerRelationStatus, GmWrestlerTalkAction } from '../../engine/gmSystem';
import { useI18n } from '../../i18n';
import { syncBioCurrentAge } from '../../utils/ageConsistency';
import {
  Championship,
  DifficultyMode,
  GmWrestlerRelation,
  RivalPromotion,
  Rivalry,
  TagTeam,
  Wrestler,
  WrestlerNegotiationDecision,
  WrestlerNegotiationOffer,
} from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { soundEngine } from '../../utils/audio';
import { Badge, Meter } from '../ui';
import { NegotiationDialogue } from './NegotiationDialogue';

export type ProfileTab = 'resumen' | 'atributos' | 'historia' | 'contrato' | 'relaciones';

interface WrestlerProfileTabsProps {
  activeTab: ProfileTab;
  wrestler: Wrestler;
  isOwned: boolean;
  companyName?: string;
  resolvedCompanyLabel: string;
  companyLinkLeagueId: string | null;
  currentWeek: number;
  difficulty: DifficultyMode;
  playerPrestige: number;
  playerBudget: number;
  ovrVal: number;
  potVal: number;
  ovrBase: number;
  ovrDeltaTotal: number;
  ovrDeltaRecent: number;
  momBase: number;
  momDeltaTotal: number;
  momDeltaRecent: number;
  trajectoryBadge: { label: string; cls: string };
  weeksRemaining: number;
  heldBelts: Championship[];
  allChampionships?: Championship[];
  beltPromotionLookup?: Record<string, string>;
  activeRivalries: Rivalry[];
  tagTeam?: TagTeam;
  partner?: Wrestler;
  effectiveRoster: Wrestler[];
  roster: Wrestler[];
  leagues: RivalPromotion[];
  rivalInterest: { leagueId: string; leagueName: string; shortCode: string; reason: string; urgency: string }[];
  gmName?: string;
  gmWrestlerRelation?: GmWrestlerRelation;
  onWrestlerTalk?: (
    wrestlerId: string,
    action: GmWrestlerTalkAction
  ) => { ok: boolean; message: string };
  onNegotiateRenewal?: (offer: WrestlerNegotiationOffer) => WrestlerNegotiationDecision;
  onOpenWrestler?: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenLeague?: (leagueId: string) => void;
  onOpenChampionship?: (championshipId: string) => void;
}

export const WrestlerProfileTabs: React.FC<WrestlerProfileTabsProps> = ({
  activeTab,
  wrestler,
  isOwned,
  companyName,
  resolvedCompanyLabel,
  companyLinkLeagueId,
  currentWeek,
  difficulty,
  playerPrestige,
  playerBudget,
  ovrVal,
  potVal,
  ovrBase,
  ovrDeltaTotal,
  ovrDeltaRecent,
  momBase,
  momDeltaTotal,
  momDeltaRecent,
  trajectoryBadge,
  weeksRemaining,
  heldBelts,
  allChampionships = [],
  beltPromotionLookup,
  activeRivalries,
  tagTeam,
  partner,
  effectiveRoster,
  roster,
  leagues,
  rivalInterest,
  gmName,
  gmWrestlerRelation,
  onWrestlerTalk,
  onNegotiateRenewal,
  onOpenWrestler,
  onOpenLeague,
  onOpenChampionship,
}) => {
  const { t } = useI18n();
  const [showRenewalDialogue, setShowRenewalDialogue] = useState(false);
  const [talkFeedback, setTalkFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const renewalCloseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (renewalCloseTimerRef.current !== null) {
        window.clearTimeout(renewalCloseTimerRef.current);
        renewalCloseTimerRef.current = null;
      }
    };
  }, []);

  const recentMatches = wrestler.recentMatches ?? [];
  const contractAlert = getContractAlertLevel(weeksRemaining);

  const psychMetrics = [
    { label: 'Lealtad', value: wrestler.psychology.loyalty },
    { label: 'Ambición', value: wrestler.psychology.ambition },
    { label: 'Profesionalismo', value: wrestler.psychology.professionalism },
    { label: 'Paciencia', value: wrestler.psychology.patience },
    { label: 'Ego', value: wrestler.psychology.ego },
    { label: 'Competitividad', value: wrestler.psychology.competitiveness },
    { label: 'Interés Económico', value: wrestler.psychology.financialGreed },
    { label: 'Ambición de Fama', value: wrestler.psychology.fameDrive },
    { label: 'Confianza Directiva', value: wrestler.psychology.boardTrust },
    { label: 'Satisfacción Carrera', value: wrestler.psychology.careerSatisfaction },
  ];

  const findUniverseWrestlerByName = (name: string): { w: Wrestler; owned: boolean } | null => {
    const clean = name.trim().toLowerCase();
    const ownHit = roster.find((w) => w.name.toLowerCase() === clean);
    if (ownHit) return { w: ownHit, owned: true };
    for (const lig of leagues) {
      const pool = lig.roster?.length ? lig.roster : lig.topStars;
      const hit = pool.find((w) => w.name.toLowerCase() === clean);
      if (hit) return { w: hit, owned: false };
    }
    return null;
  };

  const findLeagueIdByName = (promoName?: string): string | null => {
    if (!promoName) return null;
    const clean = promoName.trim().toLowerCase();
    if (companyName && companyName.toLowerCase() === clean) return 'player';
    const hit = leagues.find(
      (l) => l.name.toLowerCase() === clean || l.shortCode.toLowerCase() === clean
    );
    return hit ? hit.id : null;
  };

  if (activeTab === 'resumen') {
    return (
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10">
          <div className="text-xs font-semibold text-[#E5A93C] mb-1.5">Biografía e Historia</div>
          <p className="text-sm text-slate-200 leading-relaxed">
            {syncBioCurrentAge(wrestler.bio, wrestler.age)}
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Personalidad</div>
            <div className="text-white font-semibold mt-0.5">{wrestler.personality}</div>
            <div className="text-xs text-slate-400 mt-1">
              {PERSONALITY_EFFECTS[wrestler.personality]}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Motivación Principal</div>
            <div className="text-[#E5A93C] font-semibold mt-0.5">{wrestler.motivation}</div>
            <div className="text-xs text-slate-400 mt-1">
              Define qué prioriza en negociaciones y su lealtad hacia la empresa.
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Situación Actual</div>
            <div className="text-white font-semibold mt-0.5">
              {wrestler.originLeagueName
                ? `Contrato / Préstamo (${wrestler.originLeagueName})`
                : isOwned
                ? 'Activo en tu Plantilla'
                : 'Agente Libre / Otra Empresa'}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Contrato restante: {formatContractMonthsAndWeeks(weeksRemaining)}
            </div>
          </div>
        </div>

        {/* Aspirations */}
        {(wrestler.aspirations ?? []).length > 0 && (
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Target className="w-4 h-4 text-[#E5A93C]" />
              Aspiraciones de Carrera ({wrestler.aspirations.length})
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
              {wrestler.aspirations.map((asp) => (
                <div
                  key={asp.id}
                  className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{asp.label}</span>
                    <Badge
                      tone={
                        asp.status === 'cumplida'
                          ? 'emerald'
                          : asp.status === 'fallida'
                          ? 'red'
                          : 'gold'
                      }
                    >
                      {asp.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-400">{asp.targetNote}</p>
                  <Meter
                    value={asp.progress}
                    tone={asp.status === 'cumplida' ? 'emerald' : 'gold'}
                    size="sm"
                    suffix="%"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'atributos') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 p-4 rounded-xl bg-[#0B0E14] border border-white/10 text-center">
          <div>
            <div className="text-xs text-[#E5A93C]">OVR</div>
            <div className="font-mono-tabular text-xl font-extrabold text-[#E5A93C]">{ovrVal}</div>
          </div>
          <div>
            <div className="text-xs text-emerald-400">POT</div>
            <div className="font-mono-tabular text-xl font-bold text-emerald-400">{potVal}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Lucha</div>
            <div className="font-mono-tabular text-xl font-bold text-white">{wrestler.skill}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Micrófono</div>
            <div className="font-mono-tabular text-xl font-bold text-white">{wrestler.mic}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Carisma</div>
            <div className="font-mono-tabular text-xl font-bold text-white">{wrestler.charisma}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Popularidad</div>
            <div className="font-mono-tabular text-xl font-bold text-[#E5A93C]">
              {wrestler.popularity}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Energía</div>
            <div
              className={`font-mono-tabular text-xl font-bold ${
                wrestler.stamina < 45 ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {wrestler.stamina}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Moral</div>
            <div className="font-mono-tabular text-xl font-bold text-slate-200">
              {wrestler.morale}%
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1.5">
            <div className="text-slate-400">Rango en Cartelera</div>
            <div className="text-sm font-semibold text-white">
              {wrestler.cardPosition} ({wrestler.tier})
            </div>
            <div className="text-slate-400">
              División: <span className="text-white">{wrestler.division}</span> · Proyección:{' '}
              <span className="text-[#E5A93C]">{trajectoryBadge.label}</span>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1.5">
            <div className="text-slate-400">Estado Físico</div>
            <div className="text-sm font-semibold text-white">
              {wrestler.injuredWeeks > 0
                ? `Lesionado (${wrestler.injuredWeeks} semanas restantes)`
                : 'Apto para competir'}
            </div>
            <div className="text-slate-400">
              Semanas sin programar: {wrestler.satisfactionLog?.weeksWithoutBooking ?? 0}
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2">
            <div className="text-slate-400 font-medium">Progreso de Global y Momentum</div>
            <div className="flex items-center justify-between font-mono-tabular">
              <span className="text-slate-300 font-sans">Global OVR</span>
              <span className="text-white">
                {ovrBase} → <strong>{ovrVal}</strong>{' '}
                <span
                  className={
                    ovrDeltaTotal > 0
                      ? 'text-emerald-400'
                      : ovrDeltaTotal < 0
                      ? 'text-red-400'
                      : 'text-slate-400'
                  }
                >
                  ({ovrDeltaTotal > 0 ? `+${ovrDeltaTotal}` : ovrDeltaTotal})
                </span>
                {ovrDeltaRecent !== 0 && (
                  <span className="text-slate-400 ml-1">
                    · últ. sem {ovrDeltaRecent > 0 ? `+${ovrDeltaRecent}` : ovrDeltaRecent}
                  </span>
                )}
              </span>
            </div>
            <div className="flex items-center justify-between font-mono-tabular">
              <span className="text-slate-300 font-sans">Momentum</span>
              <span className="text-white">
                {momBase}% → <strong>{wrestler.momentum}%</strong>{' '}
                <span
                  className={
                    momDeltaTotal > 0
                      ? 'text-emerald-400'
                      : momDeltaTotal < 0
                      ? 'text-red-400'
                      : 'text-slate-400'
                  }
                >
                  ({momDeltaTotal > 0 ? `+${momDeltaTotal}%` : `${momDeltaTotal}%`})
                </span>
                {momDeltaRecent !== 0 && (
                  <span className="text-slate-400 ml-1">
                    · últ. sem {momDeltaRecent > 0 ? `+${momDeltaRecent}%` : `${momDeltaRecent}%`}
                  </span>
                )}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2">
            <div className="text-slate-400 font-medium">
              Empresas Interesadas ({rivalInterest.length})
            </div>
            {rivalInterest.length === 0 ? (
              <div className="text-slate-500">
                Ninguna promotora rival ha mostrado interés activo esta semana.
              </div>
            ) : (
              <div className="space-y-1.5">
                {rivalInterest.map((ri) => (
                  <div key={ri.leagueId} className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {onOpenLeague ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenLeague(ri.leagueId);
                          }}
                          className="font-semibold text-white hover:text-[#E5A93C] underline decoration-dotted underline-offset-2 cursor-pointer text-left"
                        >
                          {ri.leagueName} ({ri.shortCode})
                        </button>
                      ) : (
                        <span className="font-semibold text-white">
                          {ri.leagueName} ({ri.shortCode})
                        </span>
                      )}
                      <span className="text-slate-400"> · {ri.reason}</span>
                    </div>
                    <span
                      className={`text-xs font-medium shrink-0 ${
                        ri.urgency === 'alta' ? 'text-amber-300' : 'text-sky-300'
                      }`}
                    >
                      {ri.urgency === 'alta' ? 'Prioridad alta' : 'Seguimiento'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Psychology Bars */}
        <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Brain className="w-4 h-4 text-[#E5A93C]" />
              Perfil Psicológico ({wrestler.personality})
            </div>
            <span className="text-xs text-slate-400">
              {PERSONALITY_EFFECTS[wrestler.personality]}
            </span>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {psychMetrics.map((m) => (
              <Meter key={m.label} label={m.label} value={m.value} tone="gold" size="sm" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'historia') {
    const cs = wrestler.careerStats;
    const stints = wrestler.companyStints ?? [];
    const milestones = wrestler.careerMilestones ?? [];
    const hof = wrestler.hallOfFame;

    return (
      <div className="space-y-4 text-xs">
        {hof && (
          <div className="p-4 rounded-xl bg-gradient-to-r from-[#E5A93C]/20 via-[#141923] to-[#E5A93C]/10 border border-[#E5A93C]/55 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#E5A93C] text-[#0B0E14] flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold uppercase tracking-wider text-[#FCD34D]">
                  Salón de la Fama · Temporada {hof.season} (Sem. {hof.inductedWeek})
                </div>
                <div className="text-sm font-bold text-white truncate">
                  {hof.headline}
                </div>
                <div className="text-xs text-slate-300">
                  {hof.classLabel}
                </div>
              </div>
            </div>
            <Badge tone="gold">Legado {hof.score}/100</Badge>
          </div>
        )}

        {/* Career Totals Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Récord Histórico</div>
            <div className="font-mono-tabular text-lg font-bold text-white mt-0.5">
              {cs?.wins ?? wrestler.wins}V - {cs?.losses ?? wrestler.losses}D
            </div>
            <div className="text-xs text-slate-500 font-mono-tabular">
              {cs?.matches ?? wrestler.wins + wrestler.losses} combates totales
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Estelares / PPVs</div>
            <div className="font-mono-tabular text-lg font-bold text-sky-300 mt-0.5">
              {cs?.mainEvents ?? 0} ME · {cs?.ppvAppearances ?? 0} PPV
            </div>
            <div className="text-xs text-slate-500 font-mono-tabular">
              Pico OVR {cs?.peakOvr ?? wrestler.ovr}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Títulos y Defensas</div>
            <div className="font-mono-tabular text-lg font-bold text-[#E5A93C] mt-0.5">
              {cs?.titleReigns ?? heldBelts.length} reinados
            </div>
            <div className="text-xs text-slate-500 font-mono-tabular">
              {cs?.titleDefenses ?? 0} def. · {cs?.daysAsChampionWeeks ?? 0} sem. campeón
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Calidad Histórica</div>
            <div className="font-mono-tabular text-lg font-bold text-emerald-400 mt-0.5">
              {cs?.bestStarRating ? `${cs.bestStarRating.toFixed(2)}★ máx` : 'N/D'}
            </div>
            <div className="text-xs text-slate-500 font-mono-tabular truncate">
              Media {cs?.avgStarRating ? `${cs.avgStarRating.toFixed(2)}★` : '—'}
              {cs?.bestMatchTitle ? ` · ${cs.bestMatchTitle}` : ''}
            </div>
          </div>
        </div>

        {/* Company Stints Timeline */}
        {stints.length > 0 && (
          <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2.5">
            <div className="font-semibold text-white flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-sky-400" />
              Trayectoria por Empresas ({stints.length})
            </div>
            <div className="space-y-2">
              {stints.map((st, idx) => (
                <div
                  key={`${st.promotionId}_${st.startWeek}_${idx}`}
                  className="p-2.5 rounded-lg bg-[#141923] border border-white/10 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white flex items-center gap-2">
                      <span>{st.promotionName}</span>
                      {st.endWeek === undefined && <Badge tone="emerald">Actual</Badge>}
                    </div>
                    {st.exitReason && (
                      <div className="text-xs text-slate-400">{st.exitReason}</div>
                    )}
                  </div>
                  <div className="text-right font-mono-tabular text-xs text-slate-300 shrink-0">
                    <div>
                      Sem. {st.startWeek} – {st.endWeek ?? 'Hoy'}
                    </div>
                    <div className="text-slate-400">
                      {st.wins}V / {st.matches} luchas · {st.titlesWon} tít.
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Career Milestones */}
        {milestones.length > 0 && (
          <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2.5">
            <div className="font-semibold text-white flex items-center gap-1.5">
              <Milestone className="w-4 h-4 text-[#E5A93C]" />
              Hitos de Carrera ({milestones.length})
            </div>
            <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
              {milestones.slice(0, 12).map((ms) => (
                <div
                  key={ms.id}
                  className="p-2.5 rounded-lg bg-[#141923] border border-white/10 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white">{ms.title}</div>
                    <div className="text-xs text-slate-400">{ms.detail}</div>
                  </div>
                  <div className="text-right font-mono-tabular text-xs text-[#E5A93C] shrink-0">
                    T{ms.season} · S{ms.week}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(() => {
          const champPool = allChampionships.length > 0 ? allChampionships : heldBelts;
          const champHist = getWrestlerChampionshipHistory(
            wrestler.id,
            champPool,
            currentWeek,
            beltPromotionLookup
          );
          return (
            <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#E5A93C]" />
                  {t('profile.champHistory.title')}
                </div>
                {champHist.totalReigns > 0 && (
                  <span className="text-xs font-mono-tabular text-[#E5A93C]">
                    {t('profile.champHistory.reignsCount', { count: champHist.totalReigns })} ·{' '}
                    {t('profile.champHistory.defenses', { count: champHist.totalDefenses })}
                  </span>
                )}
              </div>
              {champHist.reigns.length === 0 ? (
                <div className="text-slate-400">{t('profile.champHistory.empty')}</div>
              ) : (
                <div className="space-y-2">
                  {champHist.reigns.map((r, idx) => (
                    <div
                      key={`${r.championshipId}_${r.wonWeek}_${idx}`}
                      className="p-2.5 rounded-lg bg-[#141923] border border-white/10 flex items-start gap-3"
                    >
                      <img
                        src={assetUrl(r.imageUrl)}
                        alt={r.championshipName}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-lg object-cover border border-[#E5A93C]/40 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            {onOpenChampionship ? (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick();
                                  onOpenChampionship(r.championshipId);
                                }}
                                className="text-xs font-bold text-[#E5A93C] hover:underline text-left cursor-pointer"
                              >
                                {r.championshipName} #{r.reignNumber}
                              </button>
                            ) : (
                              <span className="text-xs font-bold text-[#E5A93C]">
                                {r.championshipName} #{r.reignNumber}
                              </span>
                            )}
                            {r.promotionName && (
                              <div className="text-xs text-slate-400 truncate">
                                {r.promotionName}
                              </div>
                            )}
                          </div>
                          <Badge tone={r.isCurrent ? 'emerald' : 'neutral'}>
                            {r.isCurrent
                              ? t('profile.champHistory.current')
                              : t('profile.champHistory.former')}
                          </Badge>
                        </div>
                        <div className="text-xs font-mono-tabular text-slate-300 flex flex-wrap gap-x-2 gap-y-0.5">
                          <span>
                            {t('profile.champHistory.wonAt', { week: r.wonWeek })} (T{r.wonSeason})
                          </span>
                          {r.lostWeek !== undefined && (
                            <span>
                              · {t('profile.champHistory.lostAt', { week: r.lostWeek })}
                              {r.lostSeason !== undefined ? ` (T${r.lostSeason})` : ''}
                            </span>
                          )}
                          <span>
                            · {t('profile.champHistory.durationWeeks', { weeks: r.durationWeeks })}
                          </span>
                          <span>
                            · {t('profile.champHistory.defenses', { count: r.defenses })}
                          </span>
                        </div>
                        {(r.partnerName || r.defeatedName || r.lostToName) && (
                          <div className="text-xs text-slate-400 flex flex-wrap gap-x-2 gap-y-0.5">
                            {r.partnerName && (
                              <span>{t('profile.champHistory.partner', { name: r.partnerName })}</span>
                            )}
                            {r.defeatedName && (
                              <span>{t('profile.champHistory.defeated', { name: r.defeatedName })}</span>
                            )}
                            {r.lostToName && (
                              <span>{t('profile.champHistory.lostTo', { name: r.lostToName })}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2.5">
          <div className="font-semibold text-white flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <History className="w-4 h-4 text-sky-400" />
              Últimas Peleas ({recentMatches.length})
            </span>
            {companyLinkLeagueId && onOpenLeague ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenLeague(companyLinkLeagueId);
                }}
                className="text-xs font-normal text-sky-300 hover:text-[#E5A93C] underline decoration-dotted cursor-pointer"
              >
                {resolvedCompanyLabel}
              </button>
            ) : (
              <span className="text-xs font-normal text-slate-400">{resolvedCompanyLabel}</span>
            )}
          </div>
          {recentMatches.length === 0 ? (
            <div className="text-slate-400">
              Aún no registra combates emitidos en esta temporada.
            </div>
          ) : (
            <div className="space-y-2">
              {recentMatches.map((m, idx) => {
                const promoId = findLeagueIdByName(m.promotionName);
                return (
                  <div
                    key={`${m.week}_${idx}`}
                    className="p-3 rounded-lg bg-[#141923] border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={m.won ? 'emerald' : 'red'}>
                          {m.won ? 'Victoria' : 'Derrota'}
                        </Badge>
                        <span className="font-semibold text-white flex flex-wrap items-center gap-1">
                          <span>vs</span>
                          {m.opponentNames.map((oppName, oIdx) => {
                            const resolved = findUniverseWrestlerByName(oppName);
                            return (
                              <React.Fragment key={`${oppName}_${oIdx}`}>
                                {resolved && onOpenWrestler ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      soundEngine.playClick();
                                      onOpenWrestler(resolved.w, resolved.owned);
                                    }}
                                    className="hover:text-[#E5A93C] underline decoration-dotted underline-offset-2 cursor-pointer"
                                  >
                                    {oppName}
                                  </button>
                                ) : (
                                  <span>{oppName}</span>
                                )}
                                {oIdx < m.opponentNames.length - 1 && <span>,</span>}
                              </React.Fragment>
                            );
                          })}
                        </span>
                        {m.titleChanged && <Badge tone="gold">¡Título!</Badge>}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 truncate">
                        Sem. {m.week} ·{' '}
                        {promoId && onOpenLeague ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onOpenLeague(promoId);
                            }}
                            className="text-sky-300 hover:text-[#E5A93C] underline decoration-dotted cursor-pointer"
                          >
                            {m.promotionName}
                          </button>
                        ) : (
                          m.promotionName
                        )}{' '}
                        · {m.matchType}
                        {m.showName ? ` (${m.showName})` : ''}
                      </div>
                    </div>
                    <div className="font-mono-tabular text-sm font-bold text-[#E5A93C] shrink-0">
                      {m.starRating.toFixed(1)}★
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'contrato') {
    return (
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Salario Semanal</div>
            <div className="font-mono-tabular text-base font-bold text-white mt-0.5">
              ${wrestler.salary.toLocaleString('es-ES')}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Bono por Victoria</div>
            <div className="font-mono-tabular text-base font-bold text-emerald-400 mt-0.5">
              ${(wrestler.contract?.winBonus ?? 0).toLocaleString('es-ES')}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Tiempo Restante</div>
            <div
              className={`font-mono-tabular text-base font-bold mt-0.5 ${
                contractAlert === '1m' || contractAlert === 'vencido'
                  ? 'text-red-400'
                  : contractAlert === '3m' || contractAlert === '6m'
                  ? 'text-amber-400'
                  : 'text-white'
              }`}
            >
              {formatContractMonthsAndWeeks(weeksRemaining)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Rol Prometido</div>
            <div className="text-sm font-bold text-[#E5A93C] mt-0.5">
              {wrestler.contract?.promisedPosition ?? wrestler.cardPosition}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2">
          <div className="font-semibold text-white flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#E5A93C]" />
            Cláusulas y Compromisos Activos
          </div>
          <div className="flex flex-wrap gap-2">
            {(wrestler.contract?.clauses ?? []).length === 0 ? (
              <span className="text-slate-400">Contrato estándar sin cláusulas especiales.</span>
            ) : (
              wrestler.contract.clauses.map((cl) => (
                <Badge key={cl} tone="neutral">
                  {cl}
                </Badge>
              ))
            )}
          </div>
          {wrestler.contract?.promisedTitleShot && (
            <div className="text-amber-300 pt-1">
              Promesa vigente: oportunidad titular antes de la semana{' '}
              {wrestler.contract.promiseDeadlineWeek ?? currentWeek + 12}.
            </div>
          )}
        </div>

        {isOwned && onNegotiateRenewal && (
          <div className="space-y-3">
            {!showRenewalDialogue ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setShowRenewalDialogue(true);
                }}
                className="px-4 min-h-[44px] rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] font-bold cursor-pointer"
              >
                Abrir Mesa de Renovación con Agente
              </button>
            ) : (
              <NegotiationDialogue
                wrestler={wrestler}
                mode="renewal"
                targetPrestige={playerPrestige}
                targetCountry={wrestler.nationality}
                difficulty={difficulty}
                playerBudget={playerBudget}
                gmWrestlerRelationScore={gmWrestlerRelation?.score ?? 0}
                submitLabel="Presentar Oferta de Renovación"
                cancelLabel="Cerrar mesa"
                onCancel={() => setShowRenewalDialogue(false)}
                onSubmitOffer={(offer) => {
                  const res = onNegotiateRenewal(offer);
                  if (res.status === 'accepted') {
                    if (renewalCloseTimerRef.current !== null) {
                      window.clearTimeout(renewalCloseTimerRef.current);
                    }
                    renewalCloseTimerRef.current = window.setTimeout(() => {
                      renewalCloseTimerRef.current = null;
                      setShowRenewalDialogue(false);
                    }, 900);
                  }
                  return res;
                }}
              />
            )}
          </div>
        )}
      </div>
    );
  }

  // activeTab === 'relaciones'
  const relScore = gmWrestlerRelation?.score ?? (isOwned ? 15 : 0);
  const relStatus = gmWrestlerRelation?.status ?? getGmWrestlerRelationStatus(relScore);
  const talkedThisWeek = gmWrestlerRelation?.lastTalkWeek === currentWeek;
  const actions: { id: GmWrestlerTalkAction; label: string; hint: string }[] = isOwned
    ? [
        { id: 'motivacion', label: 'Charla Motivacional', hint: '+Moral y afinidad' },
        { id: 'promesa_empuje', label: 'Promesa Titular', hint: '+Momentum y empuje' },
        { id: 'elogio_publico', label: 'Elogio Público', hint: '+Confianza' },
        { id: 'consejo_tactico', label: 'Consejo Táctico', hint: '+Lucha / Mic' },
        { id: 'disciplina', label: 'Llamado de Foco', hint: '+Momentum / disciplina' },
      ]
    : !wrestler.retired
    ? [
        { id: 'elogio_publico', label: 'Elogiar en Prensa', hint: '+Afinidad gratis' },
        { id: 'sondeo_externo', label: 'Sondear Fichaje ($3,500)', hint: '+Interés alto' },
      ]
    : [];

  return (
    <div className="space-y-4 text-xs">
      <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold text-white flex items-center gap-1.5">
            <Briefcase className="w-4 h-4 text-[#E5A93C]" />
            Relación con {gmName ?? 'General Manager'}
          </div>
          <Badge tone={relScore >= 28 ? 'emerald' : relScore < -10 ? 'red' : 'sky'}>
            {relScore >= 0 ? `+${relScore}` : relScore} · {relStatus}
          </Badge>
        </div>
        {gmWrestlerRelation?.note && <div className="text-slate-300">{gmWrestlerRelation.note}</div>}
        {talkFeedback && (
          <div
            className={`px-3 py-2 rounded-lg border text-xs ${
              talkFeedback.ok
                ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/35 text-amber-300'
            }`}
          >
            {talkFeedback.message}
          </div>
        )}
        {onWrestlerTalk && actions.length > 0 && (
          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap gap-2">
              {actions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  disabled={talkedThisWeek}
                  onClick={() => {
                    soundEngine.playClick();
                    const res = onWrestlerTalk(wrestler.id, act.id);
                    setTalkFeedback(res);
                  }}
                  title={act.hint}
                  className="px-3 min-h-[38px] rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-white/15 hover:border-[#E5A93C]/55 disabled:opacity-45 text-white font-medium transition-colors cursor-pointer"
                >
                  {act.label}
                </button>
              ))}
            </div>
            {talkedThisWeek && (
              <div className="text-xs text-amber-300">
                Ya mantuviste una conversación ejecutiva esta semana.
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2.5">
          <div className="font-semibold text-white flex items-center gap-1.5">
            <Users className="w-4 h-4 text-sky-400" />
            Equipo Oficial y Linaje
          </div>
          {tagTeam && partner ? (
            <div className="p-3 rounded-lg bg-[#141923] border border-white/10 space-y-1">
              <div className="text-[#E5A93C] font-semibold">{tagTeam.name}</div>
              <div className="text-white">
                Compañero:{' '}
                {onOpenWrestler ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenWrestler(partner, roster.some((x) => x.id === partner.id));
                    }}
                    className="font-bold text-white hover:text-[#E5A93C] underline decoration-dotted underline-offset-2 cursor-pointer"
                  >
                    {partner.name}
                  </button>
                ) : (
                  <strong>{partner.name}</strong>
                )}
              </div>
              <div className="text-slate-400 font-mono-tabular">
                Química {tagTeam.chemistry}% · Récord {tagTeam.wins}V - {tagTeam.losses}D
              </div>
            </div>
          ) : (
            <div className="text-slate-400">Sin equipo oficial registrado actualmente.</div>
          )}

          {wrestler.lineage && (
            <div className="p-3 rounded-lg bg-[#141923] border border-white/10">
              <div className="text-slate-400">Dinastía / Familia</div>
              <div className="text-amber-300 font-medium mt-0.5">{wrestler.lineage}</div>
            </div>
          )}
        </div>

        <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2.5">
          <div className="font-semibold text-white flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-[#DC2626]" />
            Rivalidades Activas ({activeRivalries.length})
          </div>
          {activeRivalries.length === 0 ? (
            <div className="text-slate-400">No tiene feudos abiertos en este momento.</div>
          ) : (
            <div className="space-y-2">
              {activeRivalries.map((r) => {
                const oppId = r.wrestlerAId === wrestler.id ? r.wrestlerBId : r.wrestlerAId;
                const opp = effectiveRoster.find((w) => w.id === oppId);
                return (
                  <div key={r.id} className="p-2.5 rounded-lg bg-[#141923] border border-white/10">
                    <div className="text-slate-200">
                      vs.{' '}
                      {opp && onOpenWrestler ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenWrestler(opp, roster.some((x) => x.id === opp.id));
                          }}
                          className="font-bold text-white hover:text-[#E5A93C] underline decoration-dotted underline-offset-2 cursor-pointer"
                        >
                          {opp.name}
                        </button>
                      ) : (
                        <strong className="text-white">{opp?.name ?? 'Rival'}</strong>
                      )}{' '}
                      · Calor <span className="text-[#E5A93C] font-mono-tabular">{r.heat}%</span>
                    </div>
                    {r.originNote && (
                      <div className="text-xs text-slate-400 mt-0.5">{r.originNote}</div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
