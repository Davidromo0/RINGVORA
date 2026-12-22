import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Building2,
  Dumbbell,
  History,
  Lock,
  Pencil,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trophy,
} from './ui/icons';
import { COUNTRIES } from '../data/brands';
import { assetUrl } from '../utils/assets';
import { hasFullBodyRender } from '../visual/assetManifest';
import { calculateOvrThresholdProgress } from '../data/wrestlerFactory';
import { getWrestlerChampionshipHistory } from '../engine/careerHistory';
import { GmWrestlerTalkAction } from '../engine/gmSystem';
import {
  calculateMarketValue,
  evaluateCompanyCommercialAccess,
} from '../engine/negotiations';
import { getWrestlerRivalInterest } from '../engine/rivalAI';
import {
  canRecoverWrestlerThisWeek,
  canTrainWrestlerThisWeek,
  getWrestlerRecoveryCost,
  getWrestlerTrainingCost,
} from '../engine/simulator';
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
} from '../types/game';
import { soundEngine } from '../utils/audio';
import { useLayoutClass } from '../utils/useLayoutClass';
import { WrestlerFigure } from './figure';
import { Drawer, Meter, Tabs, type BreadcrumbItem } from './ui';
import { ProfileTab, WrestlerProfileTabs } from './wrestler/WrestlerProfileTabs';

interface WrestlerProfileModalProps {
  wrestler: Wrestler;
  isOwned: boolean;
  companyName?: string;
  currentWeek?: number;
  difficulty?: DifficultyMode;
  playerPrestige?: number;
  playerBudget?: number;
  playerFans?: number;
  womensDivisionUnlocked?: boolean;
  championships: Championship[];
  rivalries: Rivalry[];
  roster: Wrestler[];
  tagTeams?: TagTeam[];
  leagues?: RivalPromotion[];
  onClose: () => void;
  onBack?: () => void;
  breadcrumbs?: BreadcrumbItem[];
  onEdit?: () => void;
  onTrain?: () => void;
  onRecover?: () => void;
  onTurn?: () => void;
  onNegotiateRenewal?: (offer: WrestlerNegotiationOffer) => WrestlerNegotiationDecision;
  onOpenWrestler?: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenLeague?: (leagueId: string) => void;
  onOpenChampionship?: (championshipId: string) => void;
  onGoToMarket?: (wrestler: Wrestler, matchedLeagueId?: string) => void;
  gmName?: string;
  gmWrestlerRelation?: GmWrestlerRelation;
  onWrestlerTalk?: (
    wrestlerId: string,
    action: GmWrestlerTalkAction
  ) => { ok: boolean; message: string };
}

export const WrestlerProfileModal: React.FC<WrestlerProfileModalProps> = ({
  wrestler,
  isOwned,
  companyName,
  currentWeek = 1,
  difficulty = 'normal',
  playerPrestige = 65,
  playerBudget = 120000,
  playerFans = 50000,
  womensDivisionUnlocked = true,
  championships,
  rivalries,
  roster,
  tagTeams = [],
  leagues = [],
  onClose,
  onBack,
  breadcrumbs,
  onEdit,
  onTrain,
  onRecover,
  onTurn,
  onNegotiateRenewal,
  onOpenWrestler,
  onOpenLeague,
  onOpenChampionship,
  onGoToMarket,
  gmName,
  gmWrestlerRelation,
  onWrestlerTalk,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileTab>('resumen');
  const isPhoneLandscape = useLayoutClass() === 'phone-landscape';

  const matchedLeague = leagues.find(
    (l) =>
      l.id === wrestler.currentPromotionId ||
      (l.roster ?? []).some((rw) => rw.id === wrestler.id) ||
      l.topStars.some((rw) => rw.id === wrestler.id)
  );

  const mergedBeltsMap = new Map<string, Championship>();
  const beltPromotionLookup: Record<string, string> = {};
  const playerLabel = companyName ?? 'Tu Promoción';
  for (const b of championships) {
    mergedBeltsMap.set(b.id, b);
    beltPromotionLookup[b.id] = playerLabel;
  }
  for (const l of leagues) {
    for (const b of l.championships) {
      if (!mergedBeltsMap.has(b.id)) {
        mergedBeltsMap.set(b.id, b);
      }
      if (!beltPromotionLookup[b.id]) {
        beltPromotionLookup[b.id] = l.name;
      }
    }
  }
  const allChampionshipsList = Array.from(mergedBeltsMap.values());
  const heldBelts = allChampionshipsList.filter(
    (c) => c.holderId === wrestler.id || c.holderPartnerId === wrestler.id
  );
  const champPedigree = getWrestlerChampionshipHistory(
    wrestler.id,
    allChampionshipsList,
    currentWeek,
    beltPromotionLookup
  );

  const ovrVal =
    wrestler.ovr ??
    Math.min(
      96,
      Math.max(
        60,
        Math.round(
          wrestler.skill * 0.48 +
            wrestler.popularity * 0.27 +
            wrestler.mic * 0.15 +
            wrestler.momentum * 0.1
        )
      )
    );
  const potVal =
    wrestler.potential ?? Math.max(ovrVal, Math.min(96, ovrVal + (wrestler.age <= 25 ? 8 : 2)));
  const trajectoryBadge =
    wrestler.age <= 25
      ? { label: 'En Ascenso', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' }
      : wrestler.age >= 35
      ? { label: 'Declive Natural', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35' }
      : { label: 'Plenitud', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/35' };
  const drawTier =
    wrestler.popularity >= 84
      ? 'Imán de Taquilla'
      : wrestler.popularity >= 70
      ? 'Estrella Consolidada'
      : 'Talento Emergente';

  const activeRivalries = rivalries.filter(
    (r) => !r.resolved && (r.wrestlerAId === wrestler.id || r.wrestlerBId === wrestler.id)
  );
  const effectiveTagTeams = isOwned ? tagTeams : matchedLeague?.tagTeams ?? tagTeams;
  const effectiveRoster = isOwned
    ? roster
    : matchedLeague?.roster?.length
    ? matchedLeague.roster
    : matchedLeague?.topStars ?? roster;
  const tagTeam = effectiveTagTeams.find((t) => t.active && t.memberIds.includes(wrestler.id));
  const partnerId = tagTeam?.memberIds.find((id) => id !== wrestler.id);
  const partner = partnerId ? effectiveRoster.find((w) => w.id === partnerId) : undefined;

  const weeksRemaining = Math.max(
    0,
    wrestler.contract ? wrestler.contract.expiryWeek - currentWeek : wrestler.contractWeeks
  );
  const marketVal = calculateMarketValue(wrestler, matchedLeague?.prestige ?? 65, currentWeek);
  const ovrBase = wrestler.initialOvr ?? ovrVal;
  const ovrDeltaTotal = ovrVal - ovrBase;
  const ovrDeltaRecent = ovrVal - (wrestler.prevOvr ?? ovrVal);
  const momBase = wrestler.initialMomentum ?? wrestler.momentum;
  const momDeltaTotal = wrestler.momentum - momBase;
  const momDeltaRecent = wrestler.momentum - (wrestler.prevMomentum ?? wrestler.momentum);
  const ovrThreshold = calculateOvrThresholdProgress({
    skill: wrestler.skill,
    mic: wrestler.mic,
    popularity: wrestler.popularity,
    momentum: wrestler.momentum,
  });
  const rivalInterest = getWrestlerRivalInterest(wrestler, leagues, currentWeek);

  const resolvedCompanyLabel = isOwned
    ? companyName ?? 'Tu Promoción'
    : matchedLeague
    ? `${matchedLeague.name} (${matchedLeague.shortCode})`
    : wrestler.retired
    ? 'Salón de Leyendas'
    : 'Agente Libre Mundial';

  const companyLinkLeagueId = isOwned ? 'player' : matchedLeague?.id ?? null;
  const blockedByWomens = womensDivisionUnlocked === false && wrestler.gender === 'F';
  const leagueAccess = matchedLeague
    ? evaluateCompanyCommercialAccess(matchedLeague, playerPrestige, playerBudget, playerFans)
    : null;
  const canGoToMarket =
    !isOwned &&
    Boolean(onGoToMarket) &&
    !blockedByWomens &&
    (!matchedLeague || Boolean(leagueAccess?.allowed));

  const resolvedStatus =
    (wrestler.injuredWeeks ?? 0) > 0
      ? {
          label: `Lesionado (${wrestler.injuredWeeks} sem.)`,
          cls: 'bg-red-500/15 text-red-300 border-red-500/35',
        }
      : wrestler.specialReturnWeeks !== undefined
      ? {
          label: `Regreso Especial (${wrestler.specialReturnWeeks} sem.)`,
          cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
        }
      : wrestler.loanWeeksRemaining !== undefined && isOwned
      ? {
          label: `Cedido (${wrestler.loanWeeksRemaining} sem.)`,
          cls: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
        }
      : wrestler.retired
      ? {
          label: 'Leyenda Retirada',
          cls: 'bg-[#141923] text-slate-300 border-white/15',
        }
      : !isOwned && !matchedLeague
      ? {
          label: 'Agente Libre',
          cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
        }
      : {
          label: 'Activo en Cartelera',
          cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
        };
  const recentMatches = wrestler.recentMatches ?? [];

  const profileTabs: { id: ProfileTab; label: string; count?: number }[] = [
    { id: 'resumen', label: 'Resumen' },
    { id: 'atributos', label: 'Atributos' },
    { id: 'historia', label: 'Historia', count: recentMatches.length },
    { id: 'contrato', label: 'Contrato' },
    { id: 'relaciones', label: 'Relaciones', count: activeRivalries.length },
  ];

  const hasFullRender = hasFullBodyRender(wrestler.id);

  return (
    <Drawer
      onClose={onClose}
      onBack={onBack}
      breadcrumbs={breadcrumbs}
      size="xl"
      flushBody={isPhoneLandscape}
      title={wrestler.name}
      subtitle={`${wrestler.alias ? `"${wrestler.alias}" · ` : ''}${wrestler.division} · ${wrestler.style} · ${resolvedCompanyLabel}`}
      footer={
        isOwned ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onEdit();
                }}
                className="px-3.5 min-h-[44px] rounded-xl bg-[#1B2230] hover:bg-[#263044] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5 text-[#E5A93C]" />
                Personalizar
              </button>
            )}
            {onTurn && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onTurn();
                }}
                className="px-3.5 min-h-[44px] rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
                Cambiar Bando ($5k)
              </button>
            )}
            {(() => {
              const trainCost = getWrestlerTrainingCost(wrestler);
              const trainedThisWeek = wrestler.lastTrainedWeek === currentWeek;
              const canTrain = canTrainWrestlerThisWeek(wrestler, currentWeek);
              const recCost = getWrestlerRecoveryCost(wrestler);
              const recoveredThisWeek = wrestler.lastRecoveredWeek === currentWeek;
              const canRecover = canRecoverWrestlerThisWeek(wrestler, currentWeek);
              return (
                <>
                  {onRecover && (
                    <button
                      type="button"
                      disabled={!canRecover || playerBudget < recCost}
                      onClick={() => {
                        soundEngine.playClick();
                        onRecover();
                      }}
                      title={`Tope semanal: 1/sem. · Sesiones previas: ${wrestler.careerRecoveries ?? 0}`}
                      className="px-3.5 min-h-[44px] rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-emerald-500/35 text-xs text-emerald-300 font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                    >
                      {recoveredThisWeek
                        ? 'Terapia (1/sem.)'
                        : `Terapia ($${(recCost / 1000).toFixed(1).replace('.0', '')}k)`}
                    </button>
                  )}
                  {onTrain && (
                    <button
                      type="button"
                      disabled={!canTrain || playerBudget < trainCost}
                      onClick={() => {
                        soundEngine.playClick();
                        onTrain();
                      }}
                      title={`Tope semanal: 1/sem. · Sesiones previas: ${wrestler.careerTrainings ?? 0}`}
                      className="px-4 min-h-[44px] rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                    >
                      <Dumbbell className="w-3.5 h-3.5" />
                      {trainedThisWeek
                        ? 'Entrenó (1/sem.)'
                        : `Entrenar ($${(trainCost / 1000).toFixed(1).replace('.0', '')}k)`}
                    </button>
                  )}
                </>
              );
            })()}
          </div>
        ) : onGoToMarket ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-300 min-w-0 flex items-center gap-2">
              {blockedByWomens ? (
                <>
                  <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Desbloquea primero la División Femenil.</span>
                </>
              ) : matchedLeague && leagueAccess && !leagueAccess.allowed ? (
                <>
                  <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="truncate">
                    Bloqueado ({leagueAccess.missingReasons.join(' · ')})
                  </span>
                </>
              ) : matchedLeague ? (
                <span>Disponible vía traspaso o cesión con {matchedLeague.shortCode}.</span>
              ) : (
                <span>Disponible en el Mercado.</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {matchedLeague && onOpenLeague && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenLeague(matchedLeague.id);
                  }}
                  className="px-3 min-h-[44px] rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5 text-sky-400" />
                  Ver {matchedLeague.shortCode}
                </button>
              )}
              {canGoToMarket && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onGoToMarket(wrestler, matchedLeague?.id);
                  }}
                  className="px-4 min-h-[44px] rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  {matchedLeague
                    ? `Ir a Traspasos (${matchedLeague.shortCode})`
                    : wrestler.retired
                    ? 'Ir al Salón de Leyendas'
                    : 'Fichar en Mercado'}
                </button>
              )}
            </div>
          </div>
        ) : undefined
      }
    >
      {isPhoneLandscape ? (
        <div className="flex flex-1 min-h-0 w-full overflow-hidden">
          {/* Left Sticky Showcase Column */}
          <aside className="w-[216px] shrink-0 border-r border-white/10 bg-[#0B0E14]/90 p-2.5 flex flex-col items-center gap-2 overflow-y-auto rs-no-scrollbar">
            <div
              className={`relative rounded-xl overflow-hidden border-2 bg-[#141923] shrink-0 ${
                hasFullRender ? 'w-[120px] h-[176px]' : 'w-[112px] h-[134px]'
              }`}
              style={{
                borderColor: wrestler.accentColor,
                background: hasFullRender
                  ? `radial-gradient(ellipse 80% 55% at 50% 85%, ${wrestler.accentColor}28 0%, #111622 58%, #090C12 100%)`
                  : '#141923',
              }}
            >
              <WrestlerFigure
                wrestler={wrestler}
                mode={hasFullRender ? 'full' : 'card'}
                priority
                className="w-full h-full"
              />
            </div>

            <div className="w-full grid grid-cols-2 gap-1.5">
              <div className="px-2 py-1 rounded-lg bg-[#141923] border border-[#E5A93C]/50 text-center">
                <div className="text-xs font-semibold text-[#E5A93C] leading-none">OVR</div>
                <div className="font-mono-tabular text-xl font-extrabold text-white leading-tight">
                  {ovrVal}
                </div>
              </div>
              <div className="px-2 py-1 rounded-lg bg-[#141923] border border-white/10 text-center">
                <div className="text-xs font-semibold text-slate-400 leading-none">POT</div>
                <div className="font-mono-tabular text-xl font-extrabold text-emerald-400 leading-tight">
                  {potVal}
                </div>
              </div>
            </div>

            <div className="w-full space-y-1.5 p-2 rounded-lg bg-[#141923] border border-white/10">
              <Meter
                label="Energía"
                value={wrestler.stamina}
                tone={wrestler.stamina < 45 ? 'red' : wrestler.stamina < 70 ? 'amber' : 'emerald'}
                size="sm"
              />
              <Meter
                label="Moral"
                value={wrestler.psychology.careerSatisfaction}
                tone={wrestler.psychology.careerSatisfaction < 48 ? 'red' : 'emerald'}
                size="sm"
              />
              <Meter label="Momentum" value={wrestler.momentum} tone="sky" size="sm" />
            </div>

            <div className="w-full flex flex-wrap justify-center gap-1 text-xs">
              <span
                className={`px-2 py-0.5 rounded border font-semibold ${
                  wrestler.alignment === 'Face'
                    ? 'bg-sky-500/15 border-sky-500/35 text-sky-300'
                    : 'bg-red-500/15 border-red-500/35 text-red-300'
                }`}
              >
                {wrestler.alignment}
              </span>
              <span className={`px-2 py-0.5 rounded border font-semibold ${resolvedStatus.cls}`}>
                {resolvedStatus.label}
              </span>
              <span className="px-2 py-0.5 rounded border border-white/10 bg-[#141923] text-slate-200 font-mono-tabular">
                {wrestler.age}a · ${Math.round(marketVal / 1000)}k
              </span>
            </div>

            {heldBelts.length > 0 && (
              <div className="w-full flex flex-col gap-1">
                {heldBelts.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    disabled={!onOpenChampionship}
                    onClick={() => {
                      if (!onOpenChampionship) return;
                      soundEngine.playClick();
                      onOpenChampionship(b.id);
                    }}
                    className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#141923] border border-[#E5A93C]/45 w-full text-left cursor-pointer"
                  >
                    <img
                      src={assetUrl(b.imageUrl)}
                      alt={b.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded object-cover shrink-0"
                    />
                    <span className="text-xs font-semibold text-[#E5A93C] truncate">{b.name}</span>
                  </button>
                ))}
              </div>
            )}
          </aside>

          {/* Right Scrollable Tabs + Details Column */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            <div className="shrink-0 px-3 pt-1.5 border-b border-white/10 bg-[#0E131D]/90 overflow-x-auto rs-no-scrollbar">
              <Tabs
                variant="underline"
                items={profileTabs.map((t) => ({ id: t.id, label: t.label, badge: t.count }))}
                value={activeTab}
                onChange={(next) => {
                  soundEngine.playClick();
                  setActiveTab(next);
                }}
              />
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span className="text-[#E5A93C] font-semibold">{wrestler.division}</span>
                <span>·</span>
                <span>{wrestler.cardPosition}</span>
                <span>·</span>
                <span>{COUNTRIES[wrestler.nationality]?.name ?? wrestler.nationality}</span>
                {wrestler.finisher && (
                  <>
                    <span>·</span>
                    <span className="text-slate-200">Remate: {wrestler.finisher}</span>
                  </>
                )}
              </div>
              <WrestlerProfileTabs
                activeTab={activeTab}
                wrestler={wrestler}
                isOwned={isOwned}
                companyName={companyName}
                resolvedCompanyLabel={resolvedCompanyLabel}
                companyLinkLeagueId={companyLinkLeagueId}
                currentWeek={currentWeek}
                difficulty={difficulty}
                playerPrestige={playerPrestige}
                playerBudget={playerBudget}
                ovrVal={ovrVal}
                potVal={potVal}
                ovrBase={ovrBase}
                ovrDeltaTotal={ovrDeltaTotal}
                ovrDeltaRecent={ovrDeltaRecent}
                momBase={momBase}
                momDeltaTotal={momDeltaTotal}
                momDeltaRecent={momDeltaRecent}
                trajectoryBadge={trajectoryBadge}
                weeksRemaining={weeksRemaining}
                heldBelts={heldBelts}
                allChampionships={allChampionshipsList}
                beltPromotionLookup={beltPromotionLookup}
                activeRivalries={activeRivalries}
                tagTeam={tagTeam}
                partner={partner}
                effectiveRoster={effectiveRoster}
                roster={roster}
                leagues={leagues}
                rivalInterest={rivalInterest}
                gmName={gmName}
                gmWrestlerRelation={gmWrestlerRelation}
                onWrestlerTalk={onWrestlerTalk}
                onNegotiateRenewal={onNegotiateRenewal}
                onOpenWrestler={onOpenWrestler}
                onOpenLeague={onOpenLeague}
                onOpenChampionship={onOpenChampionship}
              />
            </div>
          </div>
        </div>
      ) : (
      <>
      {/* Hero Header Card */}
      <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 flex flex-col sm:flex-row gap-4 items-start">
        <div className="flex flex-col gap-2 shrink-0">
          <div
            className={`relative rounded-xl overflow-hidden border-2 bg-[#141923] ${
              hasFullRender
                ? 'w-40 h-60 sm:w-44 sm:h-[264px]'
                : 'w-32 h-40 sm:w-36 sm:h-44'
            }`}
            style={{
              borderColor: wrestler.accentColor,
              background: hasFullRender
                ? `radial-gradient(ellipse 80% 55% at 50% 85%, ${wrestler.accentColor}28 0%, #111622 58%, #090C12 100%)`
                : '#141923',
            }}
          >
            <WrestlerFigure
              wrestler={wrestler}
              mode={hasFullRender ? 'full' : 'card'}
              priority
              className="w-full h-full"
            />
          </div>

          {heldBelts.length > 0 && (
            <div
              className={`flex flex-col gap-1.5 ${
                hasFullRender ? 'w-40 sm:w-44' : 'w-32 sm:w-36'
              }`}
            >
              {heldBelts.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  disabled={!onOpenChampionship}
                  onClick={() => {
                    if (!onOpenChampionship) return;
                    soundEngine.playClick();
                    onOpenChampionship(b.id);
                  }}
                  title={`Ver campeonato: ${b.name}`}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded-lg bg-[#141923] border border-[#E5A93C]/45 w-full text-left ${
                    onOpenChampionship ? 'hover:border-[#E5A93C] cursor-pointer' : ''
                  }`}
                >
                  <img
                    src={assetUrl(b.imageUrl)}
                    alt={b.name}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded object-cover shrink-0 border border-[#E5A93C]/40"
                  />
                  <span className="text-xs font-semibold text-[#E5A93C] leading-tight line-clamp-2 hover:underline">
                    {b.name}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                <span className="text-[#E5A93C] font-semibold">{wrestler.division}</span>
                <span>·</span>
                <span>{wrestler.cardPosition}</span>
                <span>·</span>
                <span>{wrestler.style}</span>
                <span>·</span>
                <span
                  className={
                    wrestler.alignment === 'Face'
                      ? 'text-sky-400 font-semibold'
                      : 'text-red-400 font-semibold'
                  }
                >
                  {wrestler.alignment}
                </span>
                <span>·</span>
                <span>{COUNTRIES[wrestler.nationality]?.name ?? wrestler.nationality}</span>
              </div>
              <h2 className="font-display font-extrabold text-3xl text-white leading-tight mt-0.5">
                {wrestler.name}
              </h2>
              <div className="text-sm text-[#E5A93C] font-medium">
                {wrestler.alias} · Remate: {wrestler.finisher}
              </div>
              <div className="text-xs text-slate-300 mt-1.5 flex flex-wrap items-center gap-2 font-mono-tabular">
                <span>
                  Edad: <strong className="text-white">{wrestler.age}a</strong> (Retiro ~
                  {wrestler.retirementAge})
                </span>
                <span className={`px-2 py-0.5 rounded border text-xs font-sans font-semibold ${trajectoryBadge.cls}`}>
                  {trajectoryBadge.label}
                </span>
                <span className="px-2 py-0.5 rounded border border-white/10 bg-[#141923] text-xs font-sans text-slate-200">
                  {drawTier}
                </span>
                {champPedigree.totalReigns > 0 && (
                  <span
                    data-testid="profile-pedigree-badge"
                    className="px-2 py-0.5 rounded border border-[#E5A93C]/45 bg-[#E5A93C]/10 text-xs font-sans font-semibold text-[#E5A93C] inline-flex items-center gap-1"
                  >
                    <Trophy className="w-3 h-3 shrink-0" />
                    {champPedigree.totalReigns}× Campeón
                  </span>
                )}
                <span>
                  Valor:{' '}
                  <strong className="text-emerald-400">
                    ${marketVal.toLocaleString('es-ES')}
                  </strong>
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                {companyLinkLeagueId && onOpenLeague ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenLeague(companyLinkLeagueId);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141923] border border-white/15 hover:border-[#E5A93C]/60 text-slate-200 hover:text-[#E5A93C] font-medium cursor-pointer transition-colors"
                  >
                    <Building2 className="w-3.5 h-3.5 text-[#E5A93C]" />
                    <span className="underline decoration-dotted underline-offset-2">
                      {resolvedCompanyLabel}
                    </span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141923] border border-white/15 text-slate-200 font-medium">
                    <Building2 className="w-3.5 h-3.5 text-[#E5A93C]" />
                    {resolvedCompanyLabel}
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold ${resolvedStatus.cls}`}
                >
                  {(wrestler.injuredWeeks ?? 0) > 0 && <ShieldAlert className="w-3.5 h-3.5" />}
                  {resolvedStatus.label}
                </span>
                {recentMatches[0] && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141923] border border-white/10 text-slate-300">
                    <Trophy className="w-3.5 h-3.5 text-[#E5A93C]" />
                    Últ. (Sem. {recentMatches[0].week}): {recentMatches[0].won ? 'G' : 'P'} vs{' '}
                    {recentMatches[0].opponentNames[0]} ({recentMatches[0].starRating.toFixed(1)}★)
                  </span>
                )}
              </div>
            </div>

            <div className="px-3.5 py-2 rounded-xl bg-gradient-to-b from-[#1B2230] to-[#0B0E14] border border-[#E5A93C]/60 text-center min-w-[82px] shrink-0">
              <div className="text-xs uppercase tracking-wider font-semibold text-[#E5A93C]">
                OVR
              </div>
              <div className="font-mono-tabular text-3xl font-extrabold text-white leading-none mt-0.5">
                {ovrVal}
                {ovrDeltaTotal !== 0 && (
                  <span
                    className={`ml-1 text-xs align-middle ${
                      ovrDeltaTotal > 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {ovrDeltaTotal > 0 ? `+${ovrDeltaTotal}` : ovrDeltaTotal}
                  </span>
                )}
              </div>
              <div className="text-xs font-mono-tabular text-slate-400 mt-1">
                POT <strong className="text-emerald-400">{potVal}</strong>
              </div>
              <div
                className="text-xs font-mono-tabular text-slate-400 mt-0.5"
                title={`Falta ${ovrThreshold.pctToRiseOvr}% para subir · Margen ${ovrThreshold.pctToDropOvr}%`}
              >
                ↑{ovrThreshold.pctToRiseOvr}% · ↓{ovrThreshold.pctToDropOvr}%
              </div>
            </div>
          </div>

          {wrestler.specialReturnWeeks !== undefined && (
            <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
              <History className="w-3.5 h-3.5" />
              Regreso Especial Activo ({wrestler.specialReturnWeeks} sem. restantes · +0.40★)
            </div>
          )}

          {/* 3 Compact Meters in Hero */}
          <div className="grid grid-cols-3 gap-3 p-2.5 rounded-xl bg-[#141923] border border-white/10">
            <Meter
              label="Energía"
              value={wrestler.stamina}
              tone={wrestler.stamina < 45 ? 'red' : wrestler.stamina < 70 ? 'amber' : 'emerald'}
            />
            <Meter
              label="Moral"
              value={wrestler.psychology.careerSatisfaction}
              tone={wrestler.psychology.careerSatisfaction < 48 ? 'red' : 'emerald'}
            />
            <Meter label="Momentum" value={wrestler.momentum} tone="sky" />
          </div>

          {rivalInterest.length > 0 && (
            <div className="text-xs text-amber-200 flex items-start gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#E5A93C] shrink-0 mt-0.5" />
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
                <span>Interés rival:</span>
                {rivalInterest.map((r, idx) => (
                  <React.Fragment key={r.leagueId}>
                    {onOpenLeague ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenLeague(r.leagueId);
                        }}
                        className="font-bold text-white hover:text-[#E5A93C] underline decoration-dotted underline-offset-2 cursor-pointer"
                      >
                        {r.leagueName} ({r.shortCode})
                      </button>
                    ) : (
                      <strong className="text-white">{r.shortCode}</strong>
                    )}
                    {idx < rivalInterest.length - 1 && <span>,</span>}
                  </React.Fragment>
                ))}
                <span>· {rivalInterest[0].reason}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 5 Consolidated Profile Tabs */}
      <Tabs
        variant="underline"
        items={profileTabs.map((t) => ({ id: t.id, label: t.label, badge: t.count }))}
        value={activeTab}
        onChange={(next) => {
          soundEngine.playClick();
          setActiveTab(next);
        }}
      />

      <WrestlerProfileTabs
        activeTab={activeTab}
        wrestler={wrestler}
        isOwned={isOwned}
        companyName={companyName}
        resolvedCompanyLabel={resolvedCompanyLabel}
        companyLinkLeagueId={companyLinkLeagueId}
        currentWeek={currentWeek}
        difficulty={difficulty}
        playerPrestige={playerPrestige}
        playerBudget={playerBudget}
        ovrVal={ovrVal}
        potVal={potVal}
        ovrBase={ovrBase}
        ovrDeltaTotal={ovrDeltaTotal}
        ovrDeltaRecent={ovrDeltaRecent}
        momBase={momBase}
        momDeltaTotal={momDeltaTotal}
        momDeltaRecent={momDeltaRecent}
        trajectoryBadge={trajectoryBadge}
        weeksRemaining={weeksRemaining}
        heldBelts={heldBelts}
        allChampionships={allChampionshipsList}
        beltPromotionLookup={beltPromotionLookup}
        activeRivalries={activeRivalries}
        tagTeam={tagTeam}
        partner={partner}
        effectiveRoster={effectiveRoster}
        roster={roster}
        leagues={leagues}
        rivalInterest={rivalInterest}
        gmName={gmName}
        gmWrestlerRelation={gmWrestlerRelation}
        onWrestlerTalk={onWrestlerTalk}
        onNegotiateRenewal={onNegotiateRenewal}
        onOpenWrestler={onOpenWrestler}
        onOpenLeague={onOpenLeague}
        onOpenChampionship={onOpenChampionship}
      />
      </>
      )}
    </Drawer>
  );
};
