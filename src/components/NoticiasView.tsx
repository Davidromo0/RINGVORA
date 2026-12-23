import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Flame,
  Globe,
  Handshake,
  Newspaper,
  Sparkles,
  TrendingUp,
  UserCheck,
} from './ui/icons';
import { COUNTRIES } from '../data/brands';
import { CareerState, Championship, WorldNewsItem, Wrestler } from '../types/game';
import { soundEngine } from '../utils/audio';
import { assetUrl } from '../utils/assets';
import { WrestlerAvatar } from './WrestlerAvatar';
import { Badge, BadgeTone, Card, CardBody, CardHeader, EmptyState, SearchExpand, Tabs, VirtualList } from './ui';
import { classifyViralTag, scoreNewsVirality, VIRAL_NEWS_THRESHOLD } from '../engine/viralNews';
import { WorldWarRankCard } from './noticias/WorldWarRankCard';

interface NoticiasViewProps {
  state: CareerState;
  onOpenWrestlerByRef: (wrestlerId?: string, wrestlerName?: string) => void;
  onOpenWrestler: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenLeague?: (leagueId: string) => void;
}

const CATEGORY_META: Record<
  WorldNewsItem['category'],
  { label: string; tone: BadgeTone; accentBorder: string; icon: React.ReactNode }
> = {
  lesion: {
    label: 'Lesión / Parte Médico',
    tone: 'red',
    accentBorder: 'border-l-red-500',
    icon: <Activity className="w-3.5 h-3.5" />,
  },
  fichaje: {
    label: 'Fichaje / Traspaso',
    tone: 'emerald',
    accentBorder: 'border-l-emerald-500',
    icon: <UserCheck className="w-3.5 h-3.5" />,
  },
  oportunidad: {
    label: 'Oportunidad',
    tone: 'gold',
    accentBorder: 'border-l-[#E5A93C]',
    icon: <TrendingUp className="w-3.5 h-3.5" />,
  },
  historia_interna: {
    label: 'Historia / Rivalidad',
    tone: 'sky',
    accentBorder: 'border-l-sky-500',
    icon: <Flame className="w-3.5 h-3.5" />,
  },
  campeonato: {
    label: 'Campeonato',
    tone: 'gold',
    accentBorder: 'border-l-[#E5A93C]',
    icon: <Award className="w-3.5 h-3.5" />,
  },
  crisis: {
    label: 'Crisis / Vestidor',
    tone: 'red',
    accentBorder: 'border-l-rose-500',
    icon: <AlertTriangle className="w-3.5 h-3.5" />,
  },
  alianza: {
    label: 'Alianza / Parejas',
    tone: 'sky',
    accentBorder: 'border-l-sky-400',
    icon: <Handshake className="w-3.5 h-3.5" />,
  },
  faccion: {
    label: 'Facciones / Grupos',
    tone: 'amber',
    accentBorder: 'border-l-amber-500',
    icon: <Sparkles className="w-3.5 h-3.5" />,
  },
  historico: {
    label: 'Hito Histórico / HOF',
    tone: 'gold',
    accentBorder: 'border-l-[#E5A93C]',
    icon: <Award className="w-3.5 h-3.5" />,
  },
  economia: {
    label: 'Economía / TV',
    tone: 'sky',
    accentBorder: 'border-l-cyan-500',
    icon: <Globe className="w-3.5 h-3.5" />,
  },
};

const VIRAL_TAG_TONE: Record<NonNullable<WorldNewsItem['viralTag']>, BadgeTone> = {
  BOMBAZO: 'red',
  'ÚLTIMA HORA': 'red',
  EXCLUSIVA: 'emerald',
  VIRAL: 'gold',
};

type EnrichedNewsItem = WorldNewsItem & {
  virality: number;
  viralTag?: WorldNewsItem['viralTag'];
  resolvedScope: 'nacional' | 'internacional';
};

export const NoticiasView: React.FC<NoticiasViewProps> = ({
  state,
  onOpenWrestlerByRef,
  onOpenWrestler,
  onOpenLeague,
}) => {
  const [scopeFilter, setScopeFilter] = useState<'todas' | 'nacional' | 'internacional'>('todas');
  const [categoryFilter, setCategoryFilter] = useState<'todas' | WorldNewsItem['category']>('todas');
  const [onlyViral, setOnlyViral] = useState<boolean>(true);
  const [query, setQuery] = useState('');

  const allNews = useMemo<EnrichedNewsItem[]>(() => {
    const raw = state.worldNews ?? [];
    return raw
      .map((item) => {
        const virality = scoreNewsVirality(item);
        const viralTag = classifyViralTag(virality, item);
        const resolvedScope: 'nacional' | 'internacional' =
          item.scope ??
          (item.country === state.brand.country || item.leagueId === 'player'
            ? 'nacional'
            : 'internacional');
        return { ...item, virality, viralTag, resolvedScope };
      })
      .sort((a, b) => {
        if (b.week !== a.week) return b.week - a.week;
        return b.virality - a.virality;
      });
  }, [state.worldNews, state.brand.country]);

  const viralTotalCount = useMemo(
    () => allNews.filter((n) => n.virality >= VIRAL_NEWS_THRESHOLD).length,
    [allNews]
  );

  const editionNews = useMemo(
    () => (onlyViral ? allNews.filter((n) => n.virality >= VIRAL_NEWS_THRESHOLD) : allNews),
    [allNews, onlyViral]
  );

  const nationalCount = editionNews.filter((n) => n.resolvedScope === 'nacional').length;
  const internationalCount = editionNews.length - nationalCount;

  const filteredNews = useMemo(() => {
    const q = query.trim().toLowerCase();
    return editionNews.filter((item) => {
      if (scopeFilter !== 'todas' && item.resolvedScope !== scopeFilter) return false;
      if (categoryFilter !== 'todas' && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.headline} ${item.detail} ${item.leagueName} ${item.wrestlerName ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [editionNews, scopeFilter, categoryFilter, query]);

  // Fast entity lookups to attach visual portraits or championship belt images to editorial cards
  const wrestlerIndex = useMemo(() => {
    const byId = new Map<string, { wrestler: Wrestler; isOwned: boolean }>();
    const byName = new Map<string, { wrestler: Wrestler; isOwned: boolean }>();
    for (const w of state.roster) {
      byId.set(w.id, { wrestler: w, isOwned: true });
      byName.set(w.name.toLowerCase(), { wrestler: w, isOwned: true });
    }
    for (const lig of state.leagues) {
      for (const w of lig.roster ?? []) {
        if (!byId.has(w.id)) byId.set(w.id, { wrestler: w, isOwned: false });
        if (!byName.has(w.name.toLowerCase())) byName.set(w.name.toLowerCase(), { wrestler: w, isOwned: false });
      }
    }
    for (const w of state.freeAgents) {
      if (!byId.has(w.id)) byId.set(w.id, { wrestler: w, isOwned: false });
      if (!byName.has(w.name.toLowerCase())) byName.set(w.name.toLowerCase(), { wrestler: w, isOwned: false });
    }
    return { byId, byName };
  }, [state.roster, state.leagues, state.freeAgents]);

  const resolveNewsMedia = (
    item: WorldNewsItem
  ):
    | { kind: 'wrestler'; wrestler: Wrestler; isOwned: boolean }
    | { kind: 'title'; championship: Championship }
    | { kind: 'league'; code: string; color: string; flag: string } => {
    if (item.wrestlerId && wrestlerIndex.byId.has(item.wrestlerId)) {
      const hit = wrestlerIndex.byId.get(item.wrestlerId)!;
      return { kind: 'wrestler', wrestler: hit.wrestler, isOwned: hit.isOwned };
    }
    if (item.wrestlerName && wrestlerIndex.byName.has(item.wrestlerName.toLowerCase())) {
      const hit = wrestlerIndex.byName.get(item.wrestlerName.toLowerCase())!;
      return { kind: 'wrestler', wrestler: hit.wrestler, isOwned: hit.isOwned };
    }
    if (item.category === 'campeonato') {
      const lig = state.leagues.find((l) => l.id === item.leagueId);
      const champ =
        lig?.championships[0] ??
        (item.leagueId === 'player' ? state.championships[0] : state.championships[0]);
      if (champ?.imageUrl) {
        return { kind: 'title', championship: champ };
      }
    }
    const lig = state.leagues.find((l) => l.id === item.leagueId);
    const code =
      item.leagueId === 'player'
        ? state.brand.shortCode
        : lig?.shortCode ?? (item.leagueName ? item.leagueName.slice(0, 3).toUpperCase() : 'WRD');
    const color =
      item.leagueId === 'player' ? state.brand.primaryColor : lig?.accentColor ?? '#E5A93C';
    const flag = item.country ? COUNTRIES[item.country]?.flagLabel ?? item.country : 'GLOBAL';
    return { kind: 'league', code, color, flag };
  };

  // Global injury wire for sidebar
  const injuredFeed = useMemo(() => {
    const list: { wrestler: Wrestler; leagueName: string; isOwned: boolean }[] = [];
    for (const w of state.roster) {
      if ((w.injuredWeeks ?? 0) > 0) {
        list.push({ wrestler: w, leagueName: state.brand.name, isOwned: true });
      }
    }
    for (const lig of state.leagues) {
      for (const w of lig.roster ?? []) {
        if ((w.injuredWeeks ?? 0) > 0) {
          list.push({ wrestler: w, leagueName: lig.shortCode, isOwned: false });
        }
      }
    }
    return list.slice(0, 8);
  }, [state.roster, state.leagues, state.brand.name]);

  // Hot contract / transfer watch
  const marketWatch = useMemo(() => {
    const list: { wrestler: Wrestler; leagueName: string; note: string }[] = [];
    for (const lig of state.leagues) {
      for (const w of lig.roster ?? []) {
        if ((w.ovr ?? 70) >= 75 && w.contractWeeks <= 10) {
          list.push({
            wrestler: w,
            leagueName: lig.shortCode,
            note: `Expira en ${w.contractWeeks} sem.`,
          });
        } else if ((w.ovr ?? 70) >= 76 && (w.psychology?.careerSatisfaction ?? 75) <= 48) {
          list.push({
            wrestler: w,
            leagueName: lig.shortCode,
            note: 'Descontento / Escucha ofertas',
          });
        }
      }
    }
    return list.slice(0, 6);
  }, [state.leagues]);

  const countryName = COUNTRIES[state.brand.country]?.name ?? state.brand.country;
  const leadStory = filteredNews[0] ?? null;
  const restNews = filteredNews.slice(1);

  return (
    <div className="space-y-5">
      {/* Newsroom Broadcast Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="text-xs font-medium text-[#E5A93C] mb-1 flex items-center gap-1.5">
            <Newspaper className="w-3.5 h-3.5" />
            Redacción RingVora Press · Edición Semana {state.week}
          </div>
          <h1 className="font-display font-bold text-3xl text-white tracking-tight">
            Noticias del Circuito Mundial
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Portadas virales de megaventos, crisis, despidos, estrellas revelación y la guerra por el #1 mundial.
          </p>
        </div>

        <Tabs
          items={[
            { id: 'todas' as const, label: 'Todas', badge: editionNews.length, badgeTone: 'neutral' },
            { id: 'nacional' as const, label: countryName, badge: nationalCount, badgeTone: 'gold' },
            {
              id: 'internacional' as const,
              label: 'Internacional',
              badge: internationalCount,
              badgeTone: 'neutral',
            },
          ]}
          value={scopeFilter}
          onChange={(val) => {
            soundEngine.playClick();
            setScopeFilter(val);
          }}
        />
      </div>

      {/* Editorial Edition Toggle: Viral Only vs Full Archive */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#141923] border border-white/10 p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setOnlyViral(true);
            }}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              onlyViral
                ? 'bg-[#E5A93C] text-[#0B0E14]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Solo Virales ({viralTotalCount})
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setOnlyViral(false);
            }}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              !onlyViral
                ? 'bg-[#1B2230] text-white border border-white/15'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Newspaper className="w-3.5 h-3.5" />
            Todo el archivo ({allNews.length})
          </button>
        </div>
        {onlyViral && allNews.length > viralTotalCount && (
          <span className="text-xs text-slate-400">
            Filtrando {allNews.length - viralTotalCount} notas menores de archivo.
          </span>
        )}
      </div>

      {/* Category Filter Strip & Search */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setCategoryFilter('todas');
            }}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              categoryFilter === 'todas'
                ? 'bg-[#E5A93C] text-[#0B0E14] border-[#E5A93C] font-bold'
                : 'bg-[#141923] border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            Todas
          </button>
          {(Object.keys(CATEGORY_META) as WorldNewsItem['category'][]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setCategoryFilter(cat);
                }}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#1B2230] border-[#E5A93C]/60 text-white font-semibold'
                    : 'bg-[#141923] border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                {meta.icon}
                {meta.label.split(' / ')[0]}
              </button>
            );
          })}
        </div>

        <SearchExpand
          value={query}
          onChange={setQuery}
          placeholder="Buscar luchador o empresa..."
          ariaLabel="Buscar noticias por luchador o empresa"
          expandedWidthClass="sm:w-72"
          className="lg:w-auto shrink-0"
          inputClassName="min-h-[44px]"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Editorial Feed */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {filteredNews.length === 0 ? (
            <EmptyState
              icon={<Newspaper className="w-8 h-8" />}
              title={onlyViral ? 'Sin bombazos virales en esta sección' : 'Sin noticias con este filtro'}
              description={
                onlyViral
                  ? 'Solo se destacan noticias de impacto real mundial. Puedes abrir el archivo completo o avanzar la semana.'
                  : 'Emite shows semanales para actualizar el boletín de prensa o limpia los filtros activos.'
              }
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {onlyViral && allNews.length > viralTotalCount && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setOnlyViral(false);
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B2230] border border-white/15 text-white text-xs font-semibold cursor-pointer"
                    >
                      Ver todo el archivo
                    </button>
                  )}
                  {(scopeFilter !== 'todas' || categoryFilter !== 'todas' || query) && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setScopeFilter('todas');
                        setCategoryFilter('todas');
                        setQuery('');
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#E5A93C] text-[#0B0E14] text-xs font-bold cursor-pointer"
                    >
                      Restablecer Filtros
                    </button>
                  )}
                </div>
              }
            />
          ) : (
            <>
              {/* Featured Lead Story ("PORTADA") */}
              {leadStory && (() => {
                const meta = CATEGORY_META[leadStory.category] ?? CATEGORY_META.historia_interna;
                const media = resolveNewsMedia(leadStory);
                const resolvedScope =
                  leadStory.scope ??
                  (leadStory.country === state.brand.country || leadStory.leagueId === 'player'
                    ? 'nacional'
                    : 'internacional');

                return (
                  <Card accent="gold" padding="none" className="overflow-hidden">
                    <div className="px-4 sm:px-5 py-2.5 bg-[#E5A93C]/12 border-b border-[#E5A93C]/25 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-display font-bold uppercase tracking-wider text-[#E5A93C] flex items-center gap-1.5 whitespace-nowrap">
                        <span className="w-2 h-2 rounded-full bg-[#DC2626] animate-pulse shrink-0" />
                        Portada · Semana {leadStory.week}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-tabular text-xs font-semibold text-[#E5A93C] whitespace-nowrap">
                          Impacto {leadStory.virality}
                        </span>
                        <Badge tone={resolvedScope === 'nacional' ? 'gold' : 'sky'}>
                          {resolvedScope === 'nacional' ? 'Nacional' : 'Internacional'} ·{' '}
                          {leadStory.country
                            ? COUNTRIES[leadStory.country]?.flagLabel ?? leadStory.country
                            : 'Global'}
                        </Badge>
                      </div>
                    </div>
                    <CardBody className="mt-0 p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start">
                      {/* Visual Lead Media */}
                      <div className="shrink-0">
                        {media.kind === 'wrestler' ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onOpenWrestler(media.wrestler, media.isOwned);
                            }}
                            className="cursor-pointer block"
                          >
                            <WrestlerAvatar wrestler={media.wrestler} size="lg" />
                          </button>
                        ) : media.kind === 'title' ? (
                          <img
                            src={assetUrl(media.championship.imageUrl)}
                            alt={media.championship.name}
                            className="w-20 h-20 rounded-2xl object-cover border border-[#E5A93C]/45 bg-[#0B0E14]"
                          />
                        ) : (
                          <div
                            className="w-20 h-20 rounded-2xl border border-white/15 bg-[#0B0E14] flex flex-col items-center justify-center text-center p-2"
                            style={{ borderTopColor: media.color, borderTopWidth: '3px' }}
                          >
                            <span className="font-display text-xl font-bold text-white leading-none">
                              {media.code}
                            </span>
                            <span className="text-xs text-slate-400 mt-1">{media.flag}</span>
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {leadStory.viralTag && (
                            <Badge tone={VIRAL_TAG_TONE[leadStory.viralTag]} icon={<Flame className="w-3 h-3" />}>
                              {leadStory.viralTag}
                            </Badge>
                          )}
                          <Badge tone={meta.tone} icon={meta.icon}>
                            {meta.label}
                          </Badge>
                          {leadStory.leagueId && onOpenLeague ? (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                onOpenLeague(leadStory.leagueId!);
                              }}
                              className="text-sky-300 hover:text-[#E5A93C] hover:underline font-semibold cursor-pointer"
                            >
                              {leadStory.leagueName}
                            </button>
                          ) : (
                            <span className="text-slate-400 font-medium">{leadStory.leagueName}</span>
                          )}
                        </div>

                        <h2 className="font-display text-2xl font-bold text-white leading-tight">
                          {leadStory.headline}
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {leadStory.detail}
                        </p>

                        {(leadStory.wrestlerId || leadStory.wrestlerName) && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                onOpenWrestlerByRef(leadStory.wrestlerId, leadStory.wrestlerName);
                              }}
                              className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5A93C] hover:underline cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              Abrir ficha de {leadStory.wrestlerName ?? 'luchador'}
                            </button>
                          </div>
                        )}
                      </div>
                    </CardBody>
                  </Card>
                );
              })()}

              {/* Rest of News Feed */}
              <VirtualList
                items={restNews}
                itemHeight={148}
                maxHeight={760}
                threshold={60}
                className="space-y-3"
                getKey={(item) => item.id}
                renderItem={(item) => {
                  const meta = CATEGORY_META[item.category] ?? CATEGORY_META.historia_interna;
                  const media = resolveNewsMedia(item);
                  const resolvedScope =
                    item.scope ??
                    (item.country === state.brand.country || item.leagueId === 'player'
                      ? 'nacional'
                      : 'internacional');

                  return (
                    <article
                      key={item.id}
                      className={`rounded-2xl bg-[#141923] border border-white/10 border-l-4 ${meta.accentBorder} p-4 hover:border-white/20 transition-colors min-w-0`}
                    >
                      <div className="flex items-start gap-3.5">
                        {/* Visual Thumbnail */}
                        <div className="shrink-0 mt-0.5">
                          {media.kind === 'wrestler' ? (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                onOpenWrestler(media.wrestler, media.isOwned);
                              }}
                              className="cursor-pointer block"
                            >
                              <WrestlerAvatar wrestler={media.wrestler} size="md" />
                            </button>
                          ) : media.kind === 'title' ? (
                            <img
                              src={assetUrl(media.championship.imageUrl)}
                              alt={media.championship.name}
                              loading="lazy"
                              className="w-12 h-12 rounded-xl object-cover border border-[#E5A93C]/40 bg-[#0B0E14]"
                            />
                          ) : (
                            <div
                              className="w-12 h-12 rounded-xl border border-white/10 bg-[#0B0E14] flex flex-col items-center justify-center text-center"
                              style={{ borderTopColor: media.color, borderTopWidth: '2px' }}
                            >
                              <span className="font-display text-sm font-bold text-white leading-none">
                                {media.code}
                              </span>
                              <span className="text-xs text-slate-400 mt-0.5">{media.flag}</span>
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs">
                              {item.viralTag && (
                                <Badge tone={VIRAL_TAG_TONE[item.viralTag]} icon={<Flame className="w-3 h-3" />}>
                                  {item.viralTag}
                                </Badge>
                              )}
                              <Badge tone={meta.tone} icon={meta.icon}>
                                {meta.label.split(' / ')[0]}
                              </Badge>
                              <Badge
                                tone={resolvedScope === 'nacional' ? 'gold' : 'sky'}
                                icon={<Globe className="w-3 h-3" />}
                              >
                                {resolvedScope === 'nacional' ? 'Nacional' : 'Internacional'} ·{' '}
                                {item.country ? COUNTRIES[item.country]?.flagLabel ?? item.country : 'Global'}
                              </Badge>
                              {item.leagueId && onOpenLeague ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playClick();
                                    onOpenLeague(item.leagueId!);
                                  }}
                                  className="text-sky-300 hover:text-[#E5A93C] hover:underline font-medium cursor-pointer"
                                >
                                  {item.leagueName}
                                </button>
                              ) : (
                                <span className="text-slate-400 font-medium">{item.leagueName}</span>
                              )}
                            </div>

                            <span className="font-mono-tabular text-xs text-slate-400 whitespace-nowrap">
                              {item.virality >= VIRAL_NEWS_THRESHOLD ? `${item.virality} · ` : ''}Sem. {item.week}
                            </span>
                          </div>

                          <h3 className="font-display text-xl font-bold text-white leading-snug">
                            {item.headline}
                          </h3>
                          <p className="text-xs text-slate-300 leading-relaxed">{item.detail}</p>

                          {(item.wrestlerId || item.wrestlerName) && (
                            <div className="pt-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick();
                                  onOpenWrestlerByRef(item.wrestlerId, item.wrestlerName);
                                }}
                                className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5A93C] hover:underline cursor-pointer"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                Abrir ficha de {item.wrestlerName ?? 'luchador'}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                }}
              />
            </>
          )}
        </div>

        {/* Right: World War Rank, Injury Wire & Radar */}
        <aside className="lg:col-span-4 space-y-4 min-w-0">
          <WorldWarRankCard state={state} onOpenLeague={onOpenLeague} />
          <Card>
            <CardHeader
              title="Parte Médico Activo"
              icon={<Activity className="w-4 h-4 text-red-400" />}
              action={<Badge tone={injuredFeed.length > 0 ? 'red' : 'neutral'}>{injuredFeed.length}</Badge>}
            />
            <CardBody>
              {injuredFeed.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Sin bajas médicas graves registradas esta semana en las ligas principales.
                </p>
              ) : (
                <div className="space-y-2">
                  {injuredFeed.map(({ wrestler, leagueName, isOwned }) => (
                    <button
                      key={wrestler.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onOpenWrestler(wrestler, isOwned);
                      }}
                      className="w-full min-h-[52px] p-2.5 rounded-xl bg-[#0B0E14] border border-white/10 hover:border-red-500/40 text-left flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <WrestlerAvatar wrestler={wrestler} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">
                            {wrestler.name}
                          </div>
                          <div className="text-xs text-slate-400 truncate">{leagueName}</div>
                        </div>
                      </div>
                      <Badge tone="red">{wrestler.injuredWeeks} sem.</Badge>
                    </button>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Radar de Oportunidades"
              icon={<TrendingUp className="w-4 h-4 text-[#E5A93C]" />}
              action={<Badge tone="gold">{marketWatch.length}</Badge>}
            />
            <CardBody>
              {marketWatch.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Ningún estelar entra en ventana de precontrato inmediato esta semana.
                </p>
              ) : (
                <div className="space-y-2">
                  {marketWatch.map(({ wrestler, leagueName, note }) => (
                    <button
                      key={wrestler.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onOpenWrestler(wrestler, false);
                      }}
                      className="w-full min-h-[52px] p-2.5 rounded-xl bg-[#0B0E14] border border-white/10 hover:border-[#E5A93C]/45 text-left flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <WrestlerAvatar wrestler={wrestler} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">
                            {wrestler.name}{' '}
                            <span className="text-[#E5A93C] font-mono-tabular">({wrestler.ovr})</span>
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            {leagueName} · {note}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
};
