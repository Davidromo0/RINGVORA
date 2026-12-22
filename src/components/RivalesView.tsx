import React, { useMemo, useState } from 'react';
import { Briefcase, Building2, Flame, Globe, Megaphone, Sparkles, Trophy } from './ui/icons';
import { COUNTRIES } from '../data/brands';
import { useI18n } from '../i18n';
import { CareerState, RivalPromotion, SubBrandRole, Wrestler } from '../types/game';
import { soundEngine } from '../utils/audio';
import { GmOfficeTab } from './GmOfficeModal';
import { UniverseHistoryPanel } from './universe/UniverseHistoryPanel';
import { Stat, Tabs } from './ui';
import { RivalCompanyDrawer } from './rivales/RivalCompanyDrawer';
import {
  RivalesBoletinSection,
  RivalesCrucesSection,
} from './rivales/RivalesBoletinAndCruces';
import { RivalesFeudosSection } from './rivales/RivalesFeudosSection';
import { RivalesGlobalSection } from './rivales/RivalesGlobalSection';
import { RivalesNationalSection } from './rivales/RivalesNationalSection';

interface RivalesViewProps {
  state: CareerState;
  onCreateRivalry: (wrestlerAId: string, wrestlerBId: string) => void;
  onResolveRivalry: (rivalryId: string) => void;
  onLaunchMarketing: () => void;
  onCounterProgram: () => void;
  onStartInternationalCollab: (leagueId: string) => void;
  onOpenProfile: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenWrestlerByRef?: (wrestlerId?: string, wrestlerName?: string) => void;
  onOpenLeague?: (leagueId: string) => void;
  onOpenChampionship?: (championshipId: string) => void;
  onOpenGmOffice?: (tab?: GmOfficeTab) => void;
  onOpenLivingUniverse?: () => void;
  onAcquireRival?: (leagueId: string, mode: 'absorber' | 'submarca', subBrandRole?: SubBrandRole) => void;
  onSetSubBrandRole?: (leagueId: string, role: SubBrandRole) => void;
  onTransferSubBrandWrestler?: (leagueId: string, wrestlerId: string, direction: 'call_up' | 'send_down') => void;
}

export const RivalesView: React.FC<RivalesViewProps> = ({
  state,
  onCreateRivalry,
  onResolveRivalry,
  onLaunchMarketing,
  onCounterProgram,
  onStartInternationalCollab,
  onOpenProfile,
  onOpenWrestlerByRef,
  onOpenLeague,
  onOpenChampionship,
  onOpenGmOffice,
  onOpenLivingUniverse,
  onAcquireRival,
  onSetSubBrandRole,
  onTransferSubBrandWrestler,
}) => {
  const { t } = useI18n();
  const pendingEmergentCount = (state.emergentStories ?? []).filter(
    (e) => e.status === 'pendiente'
  ).length;
  const [viewMode, setViewMode] = useState<
    'nacional' | 'mundial' | 'boletin' | 'internacional' | 'feudos' | 'universo'
  >('nacional');
  const [inspectCompany, setInspectCompany] = useState<RivalPromotion | null>(null);

  const worldNews = state.worldNews ?? [];
  const allLeagueStories = state.leagues.flatMap((l) =>
    (l.internalStories ?? [])
      .filter((s) => !s.resolved)
      .map((s) => ({ league: l, story: s }))
  );

  const activeRivalries = state.rivalries.filter((r) => !r.resolved);
  const historicRivalries = state.rivalries.filter(
    (r) => r.resolved && (r.isHistoric || r.stage === 'historica')
  );
  const domesticLeagues = state.leagues.filter((l) => l.country === state.brand.country);
  const foreignLeagues = state.leagues.filter((l) => l.country !== state.brand.country);

  const mainTitle = state.championships[0];
  const playerMainChampion = mainTitle?.holderId
    ? state.roster.find((w) => w.id === mainTitle.holderId)?.name ?? 'Vacante'
    : 'Vacante';

  const avgPlayerPower =
    state.roster.length > 0
      ? state.roster.reduce((s, w) => s + w.skill * 0.55 + w.popularity * 0.45, 0) /
        state.roster.length
      : 70;
  const playerPowerRating = Math.round(avgPlayerPower * 0.5 + state.prestige * 0.4 + 9);

  const domesticRankDeltas = useMemo(() => {
    const deltas: Record<string, number> = {};
    if (state.history.length < 2) return deltas;
    const latest = state.history[0];
    const prev = state.history[1];
    const buildRankMap = (show: typeof latest) => {
      const list = [
        { id: 'player', pts: show.tvRatingPoints },
        ...show.rivalResults.map((r) => ({ id: r.id, pts: r.tvPoints })),
      ].sort((a, b) => b.pts - a.pts);
      const map: Record<string, number> = {};
      list.forEach((entry, idx) => {
        map[entry.id] = idx + 1;
      });
      return map;
    };
    const currMap = buildRankMap(latest);
    const prevMap = buildRankMap(prev);
    for (const id of Object.keys(currMap)) {
      if (prevMap[id] !== undefined) deltas[id] = prevMap[id] - currMap[id];
    }
    return deltas;
  }, [state.history]);

  const standings = useMemo(
    () =>
      [
        {
          id: 'player',
          name: state.brand.name,
          shortCode: state.brand.shortCode,
          country: state.brand.country,
          city: state.brand.city || COUNTRIES[state.brand.country].cities[0],
          fans: state.fans,
          prestige: state.prestige,
          powerRating: playerPowerRating,
          weeklyRating: state.lastShowOutcome?.overallRating ?? 3.0,
          championName: playerMainChampion,
          lastHeadline:
            state.lastShowOutcome?.summaryHeadline ?? 'Listo para el próximo show semanal.',
          isPlayer: true,
          leagueRef: null as RivalPromotion | null,
        },
        ...domesticLeagues.map((r) => ({ ...r, isPlayer: false, leagueRef: r })),
      ].sort((a, b) => b.fans - a.fans),
    [
      state.brand,
      state.fans,
      state.prestige,
      state.lastShowOutcome,
      playerPowerRating,
      playerMainChampion,
      domesticLeagues,
    ]
  );

  const globalStandings = useMemo(
    () =>
      [
        {
          id: 'player',
          name: state.brand.name,
          shortCode: state.brand.shortCode,
          country: state.brand.country,
          city: state.brand.city || COUNTRIES[state.brand.country].cities[0],
          philosophy: 'Tu Proyecto',
          fans: state.fans,
          prestige: state.prestige,
          powerRating: playerPowerRating,
          rosterCount: state.roster.length,
          weeklyRating: state.lastShowOutcome?.overallRating ?? 3.0,
          championName: playerMainChampion,
          isPlayer: true,
          leagueRef: null as RivalPromotion | null,
        },
        ...state.leagues.map((r) => ({
          id: r.id,
          name: r.name,
          shortCode: r.shortCode,
          country: r.country,
          city: r.city,
          philosophy: r.philosophy,
          fans: r.fans,
          prestige: r.prestige,
          powerRating: r.powerRating,
          rosterCount: (r.roster?.length ? r.roster : r.topStars).length,
          weeklyRating: r.weeklyRating,
          championName: r.championName,
          isPlayer: false,
          leagueRef: r,
        })),
      ].sort(
        (a, b) =>
          b.powerRating * 0.6 + b.prestige * 0.4 - (a.powerRating * 0.6 + a.prestige * 0.4)
      ),
    [
      state.brand,
      state.fans,
      state.prestige,
      state.roster.length,
      state.lastShowOutcome,
      playerPowerRating,
      playerMainChampion,
      state.leagues,
    ]
  );

  const globalRankDeltas = useMemo(() => {
    const deltas: Record<string, number> = {};
    if (state.history.length === 0) return deltas;
    const latest = state.history[0];
    const prevShow = state.history[1];
    const playerPrevScore =
      playerPowerRating * 0.6 + (state.prestige - (latest?.prestigeDelta ?? 0)) * 0.4;
    const prevOrder = [...globalStandings]
      .map((row) => {
        if (row.isPlayer) return { id: row.id, score: playerPrevScore };
        const latestRival = latest?.rivalResults.find((r) => r.id === row.id);
        const prevRival = prevShow?.rivalResults.find((r) => r.id === row.id);
        const ratingShift =
          latestRival && prevRival ? (latestRival.rating - prevRival.rating) * 1.4 : 0;
        return { id: row.id, score: row.powerRating * 0.6 + row.prestige * 0.4 - ratingShift };
      })
      .sort((a, b) => b.score - a.score);

    const prevIndexMap: Record<string, number> = {};
    prevOrder.forEach((item, i) => {
      prevIndexMap[item.id] = i + 1;
    });
    globalStandings.forEach((item, i) => {
      const currRank = i + 1;
      deltas[item.id] = (prevIndexMap[item.id] ?? currRank) - currRank;
    });
    return deltas;
  }, [globalStandings, state.history, playerPowerRating, state.prestige]);

  const playerDomesticIdx = standings.findIndex((s) => s.isPlayer) + 1;
  const playerGlobalIdx = globalStandings.findIndex((s) => s.isPlayer) + 1;

  const tabItems = [
    { id: 'nacional' as const, label: `Nacional (${COUNTRIES[state.brand.country].flagLabel})` },
    { id: 'mundial' as const, label: 'Mundial', badge: 11, badgeTone: 'gold' as const },
    { id: 'boletin' as const, label: 'Boletín', badge: worldNews.length, badgeTone: 'neutral' as const },
    { id: 'internacional' as const, label: 'Cruces', icon: <Globe className="w-3.5 h-3.5" /> },
    {
      id: 'feudos' as const,
      label: 'Rivalidades',
      icon: <Flame className="w-3.5 h-3.5" />,
      badge: activeRivalries.length,
      badgeTone: activeRivalries.length > 0 ? ('red' as const) : ('neutral' as const),
    },
    {
      id: 'universo' as const,
      label: 'Universo',
      icon: <Trophy className="w-3.5 h-3.5" />,
      badge: (state.universeHistory?.length ?? 0) > 0 ? state.universeHistory!.length : undefined,
      badgeTone: 'gold' as const,
    },
  ];

  return (
    <div className="rs-land-compact-stack space-y-5">
      <div className="rs-land-header-pad flex flex-col gap-2.5 pb-4 border-b border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#E5A93C] mb-0.5">
              {t('rivales.eyebrow', { country: COUNTRIES[state.brand.country].name })}
            </div>
            <h1 className="rs-land-title font-display font-bold text-3xl text-white tracking-tight truncate">
              {t('rivales.title')}
            </h1>
            <p className="rs-land-hide text-xs sm:text-sm text-slate-400 mt-1">
              {t('rivales.subtitle')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {onOpenGmOffice && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenGmOffice('gms');
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-[#E5A93C]/35 text-xs font-semibold text-[#E5A93C] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Briefcase className="w-3.5 h-3.5" />
                {t('rivales.btn.diplomacy')}
              </button>
            )}
            {onOpenLivingUniverse && (
              <button
                type="button"
                data-testid="open-living-universe-btn"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenLivingUniverse();
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E5A93C]" />
                <span>{t('universe.openBtn')}</span>
                {pendingEmergentCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-500/40 text-xs font-bold tabular-nums leading-none">
                    {pendingEmergentCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="w-full overflow-x-auto rs-no-scrollbar">
          <Tabs
            items={tabItems}
            value={viewMode}
            onChange={(val) => {
              soundEngine.playClick();
              setViewMode(val);
            }}
          />
        </div>
      </div>

      <div className="rs-kpi-row-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat
          label={`Puesto en ${COUNTRIES[state.brand.country].flagLabel}`}
          value={`#${playerDomesticIdx} / ${standings.length}`}
          delta={
            domesticRankDeltas.player
              ? domesticRankDeltas.player > 0
                ? `+${domesticRankDeltas.player} puesto`
                : `${domesticRankDeltas.player} puesto`
              : 'Estable'
          }
          deltaTone={
            (domesticRankDeltas.player ?? 0) > 0
              ? 'positive'
              : (domesticRankDeltas.player ?? 0) < 0
              ? 'negative'
              : 'neutral'
          }
          tone={playerDomesticIdx === 1 ? 'gold' : 'default'}
          icon={<Trophy className="w-4 h-4" />}
        />
        <Stat
          label="Ranking Mundial"
          value={`#${playerGlobalIdx} / 11`}
          delta={`Poder ${playerPowerRating}`}
          deltaTone={
            (globalRankDeltas.player ?? 0) > 0
              ? 'positive'
              : (globalRankDeltas.player ?? 0) < 0
              ? 'negative'
              : 'neutral'
          }
          tone={playerGlobalIdx <= 3 ? 'gold' : 'sky'}
          icon={<Building2 className="w-4 h-4" />}
        />
        <Stat
          label="Rivalidades Activas"
          value={activeRivalries.length}
          delta={`${historicRivalries.length} históricas`}
          deltaTone="neutral"
          tone={activeRivalries.length > 0 ? 'amber' : 'default'}
          icon={<Flame className="w-4 h-4" />}
        />
        <Stat
          label="Campaña y Cruces"
          value={
            state.activeCollabLeagueId
              ? 'Cruce Listo'
              : state.marketingBoostWeeks > 0
              ? `Promo ${state.marketingBoostWeeks}s`
              : 'Sin boosts'
          }
          delta={state.counterProgramActive ? 'Contra-Prog.' : 'Disponible'}
          deltaTone={
            state.activeCollabLeagueId || state.marketingBoostWeeks > 0 ? 'positive' : 'neutral'
          }
          tone={state.activeCollabLeagueId || state.marketingBoostWeeks > 0 ? 'emerald' : 'default'}
          icon={<Megaphone className="w-4 h-4" />}
        />
      </div>

      {viewMode === 'nacional' && (
        <RivalesNationalSection
          state={state}
          standings={standings}
          domesticLeagues={domesticLeagues}
          domesticRankDeltas={domesticRankDeltas}
          globalRankDeltas={globalRankDeltas}
          onLaunchMarketing={onLaunchMarketing}
          onCounterProgram={onCounterProgram}
          onInspectCompany={setInspectCompany}
          onOpenProfile={onOpenProfile}
          onOpenWrestlerByRef={onOpenWrestlerByRef}
          onOpenLeague={onOpenLeague}
        />
      )}

      {viewMode === 'mundial' && (
        <RivalesGlobalSection
          state={state}
          globalStandings={globalStandings}
          globalRankDeltas={globalRankDeltas}
          onInspectCompany={setInspectCompany}
          onOpenWrestlerByRef={onOpenWrestlerByRef}
          onOpenLeague={onOpenLeague}
        />
      )}

      {viewMode === 'boletin' && (
        <RivalesBoletinSection
          worldNews={worldNews}
          allLeagueStories={allLeagueStories}
          onInspectCompany={setInspectCompany}
          onOpenWrestlerByRef={onOpenWrestlerByRef}
          onOpenLeague={onOpenLeague}
        />
      )}

      {viewMode === 'internacional' && (
        <RivalesCrucesSection
          state={state}
          foreignLeagues={foreignLeagues}
          onStartInternationalCollab={onStartInternationalCollab}
          onInspectCompany={setInspectCompany}
          onOpenProfile={onOpenProfile}
          onOpenLeague={onOpenLeague}
        />
      )}

      {viewMode === 'feudos' && (
        <RivalesFeudosSection
          state={state}
          activeRivalries={activeRivalries}
          historicRivalries={historicRivalries}
          onCreateRivalry={onCreateRivalry}
          onResolveRivalry={onResolveRivalry}
          onOpenProfile={onOpenProfile}
        />
      )}

      {viewMode === 'universo' && (
        <UniverseHistoryPanel
          state={state}
          onOpenProfile={onOpenProfile}
          onOpenWrestlerByRef={onOpenWrestlerByRef}
          onOpenLeague={onOpenLeague}
        />
      )}

      <RivalCompanyDrawer
        company={inspectCompany ? state.leagues.find((l) => l.id === inspectCompany.id) ?? null : null}
        state={state}
        onClose={() => setInspectCompany(null)}
        onOpenProfile={onOpenProfile}
        onOpenChampionship={onOpenChampionship}
        onAcquireRival={onAcquireRival}
        onSetSubBrandRole={onSetSubBrandRole}
        onTransferSubBrandWrestler={onTransferSubBrandWrestler}
      />
    </div>
  );
};
