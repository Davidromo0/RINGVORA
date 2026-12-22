import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  CalendarClock,
  DollarSign,
  FolderOpen,
  LayoutDashboard,
  Newspaper,
  Play,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from './ui/icons';
import { useI18n } from '../i18n';
import { CareerState, WorkspaceTab, Wrestler } from '../types/game';
import { soundEngine } from '../utils/audio';
import { Drawer, VirtualList } from './ui';

export interface CommandPaletteModalProps {
  open: boolean;
  state: CareerState;
  onClose: () => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onBroadcastShow: () => void;
  onOpenAutoBook: () => void;
  onOpenSettings: () => void;
  onOpenSaves: () => void;
  onOpenSimWeeks: () => void;
  onOpenDetailedSearch: () => void;
  onOpenDepthPanel?: () => void;
  onOpenEconomyPanel?: () => void;
  onOpenLivingUniverse?: () => void;
  onOpenCareerEvents?: () => void;
  onOpenTournaments?: () => void;
  onOpenSpecialEvents?: () => void;
  onSelectWrestler: (wrestler: Wrestler, isOwned: boolean) => void;
  onSelectChampionship: (championshipId: string) => void;
  onSelectLeague: (leagueId: string) => void;
}

type PaletteItemKind = 'action' | 'wrestler' | 'title' | 'league' | 'news';

interface PaletteItem {
  id: string;
  kind: PaletteItemKind;
  label: string;
  subtitle: string;
  searchText: string;
  badge?: string;
  run: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  state,
  onClose,
  onNavigateTab,
  onBroadcastShow,
  onOpenAutoBook,
  onOpenSettings,
  onOpenSaves,
  onOpenSimWeeks,
  onOpenDetailedSearch,
  onOpenDepthPanel,
  onOpenEconomyPanel,
  onOpenLivingUniverse,
  onOpenCareerEvents,
  onOpenTournaments,
  onOpenSpecialEvents,
  onSelectWrestler,
  onSelectChampionship,
  onSelectLeague,
}) => {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = [
      {
        id: 'act_broadcast',
        kind: 'action',
        label: t('cmd.action.broadcast'),
        subtitle: t('cmd.action.broadcastDesc'),
        searchText: 'emitir show broadcast play avanzar semana',
        run: () => {
          onClose();
          onBroadcastShow();
        },
      },
      {
        id: 'act_autobook',
        kind: 'action',
        label: t('cmd.action.autoBook'),
        subtitle: t('cmd.action.autoBookDesc'),
        searchText: 'auto reservar book cartelera',
        run: () => {
          onClose();
          onNavigateTab('cartelera');
          onOpenAutoBook();
        },
      },
      {
        id: 'act_hub',
        kind: 'action',
        label: t('cmd.action.hub'),
        subtitle: 'Hub',
        searchText: 'hub inicio bandeja',
        run: () => {
          onClose();
          onNavigateTab('hub');
        },
      },
      {
        id: 'act_cartelera',
        kind: 'action',
        label: t('cmd.action.cartelera'),
        subtitle: 'Cartelera / Booking',
        searchText: 'cartelera show combates booking',
        run: () => {
          onClose();
          onNavigateTab('cartelera');
        },
      },
      {
        id: 'act_roster',
        kind: 'action',
        label: t('cmd.action.roster'),
        subtitle: `${state.roster.length}`,
        searchText: 'plantilla roster luchadores equipos facciones',
        run: () => {
          onClose();
          onNavigateTab('roster');
        },
      },
      {
        id: 'act_mercado',
        kind: 'action',
        label: t('cmd.action.mercado'),
        subtitle: `${state.freeAgents.length}`,
        searchText: 'mercado fichajes agentes libres traspasos',
        run: () => {
          onClose();
          onNavigateTab('mercado');
        },
      },
      {
        id: 'act_rivales',
        kind: 'action',
        label: t('cmd.action.rivales'),
        subtitle: `${state.leagues.length}`,
        searchText: 'rivales ligas prensa rankings',
        run: () => {
          onClose();
          onNavigateTab('rivales');
        },
      },
      {
        id: 'act_finanzas',
        kind: 'action',
        label: t('cmd.action.finanzas'),
        subtitle: `$${state.budget.toLocaleString()}`,
        searchText: 'finanzas caja presupuesto dinero arena tv',
        run: () => {
          onClose();
          onNavigateTab('finanzas');
        },
      },
      {
        id: 'act_simweeks',
        kind: 'action',
        label: t('cmd.action.simWeeks'),
        subtitle: 'Web Worker',
        searchText: 'simular semanas rapido avance',
        run: () => {
          onClose();
          onOpenSimWeeks();
        },
      },
      {
        id: 'act_saves',
        kind: 'action',
        label: t('cmd.action.saves'),
        subtitle: 'IndexedDB',
        searchText: 'partidas guardadas copias backups',
        run: () => {
          onClose();
          onOpenSaves();
        },
      },
      {
        id: 'act_settings',
        kind: 'action',
        label: t('cmd.action.settings'),
        subtitle: 'i18n / Audio',
        searchText: 'ajustes preferencias idioma reglas audio',
        run: () => {
          onClose();
          onOpenSettings();
        },
      },
      {
        id: 'act_search_full',
        kind: 'action',
        label: t('cmd.action.searchWrestlers'),
        subtitle: t('cmd.group.wrestlers'),
        searchText: 'buscador luchadores filtros',
        run: () => {
          onClose();
          onOpenDetailedSearch();
        },
      },
      ...(onOpenDepthPanel
        ? [
            {
              id: 'act_depth_panel',
              kind: 'action' as const,
              label: t('cmd.action.depthPanel'),
              subtitle: t('depth.openBtn'),
              searchText: 'vestuario salud fatiga staff creativo moral',
              run: () => {
                onClose();
                onOpenDepthPanel();
              },
            },
          ]
        : []),
      ...(onOpenEconomyPanel
        ? [
            {
              id: 'act_economy_panel',
              kind: 'action' as const,
              label: t('cmd.action.economyPanel'),
              subtitle: t('economy.openBtn'),
              searchText: 'clausulas tv contratos patrocinios objetivos rescision',
              run: () => {
                onClose();
                onOpenEconomyPanel();
              },
            },
          ]
        : []),
      ...(onOpenLivingUniverse
        ? [
            {
              id: 'act_universe_panel',
              kind: 'action' as const,
              label: t('cmd.action.universePanel'),
              subtitle: t('universe.openBtn'),
              searchText: 'universo vivo historias emergentes pulso rivalidades',
              run: () => {
                onClose();
                onOpenLivingUniverse();
              },
            },
          ]
        : []),
      ...(onOpenCareerEvents
        ? [
            {
              id: 'act_career_events',
              kind: 'action' as const,
              label: t('cmd.action.careerEvents'),
              subtitle: t('events.openBtn'),
              searchText: 'draft prospectos estrellas invitadas temporada',
              run: () => {
                onClose();
                onOpenCareerEvents();
              },
            },
          ]
        : []),
      ...(onOpenSpecialEvents
        ? [
            {
              id: 'act_special_events',
              kind: 'action' as const,
              label: t('cmd.action.specialEvents'),
              subtitle: 'Cumbre Eterna · Giras · Temáticos · Aniversario',
              searchText: 'cumbre eterna magno evento final temporada eventos especiales giras internacionales tematicos aniversario oportunidades titulares',
              run: () => {
                onClose();
                onOpenSpecialEvents();
              },
            },
          ]
        : []),
      ...(onOpenTournaments
        ? [
            {
              id: 'act_tournaments',
              kind: 'action' as const,
              label: t('cmd.action.tournaments'),
              subtitle: t('tournaments.openBtn'),
              searchText: 'torneo copa liga eliminatoria round robin bracket monarca del ring batalla suprema parejas',
              run: () => {
                onClose();
                onOpenTournaments();
              },
            },
          ]
        : []),
    ];

    const seen = new Set<string>();
    const wrestlerNameById = new Map<string, string>();
    const pushWrestler = (w: Wrestler, isOwned: boolean, org: string) => {
      wrestlerNameById.set(w.id, w.name);
      if (seen.has(w.id)) return;
      seen.add(w.id);
      list.push({
        id: `wr_${w.id}`,
        kind: 'wrestler',
        label: w.name,
        subtitle: `${w.alias || w.style} · ${org}`,
        searchText: `${w.name} ${w.alias} ${w.style} ${w.division} ${org}`,
        badge: `OVR ${w.ovr}`,
        run: () => {
          onClose();
          onSelectWrestler(w, isOwned);
        },
      });
    };

    for (const w of state.roster) pushWrestler(w, true, state.brand.shortCode);
    for (const l of state.leagues) {
      const pool = l.roster?.length ? l.roster : l.topStars;
      for (const w of pool) pushWrestler(w, false, l.shortCode);
    }
    for (const w of state.freeAgents) pushWrestler(w, false, t('cmd.group.wrestlers'));

    for (const c of state.championships) {
      const champName = c.holderId ? wrestlerNameById.get(c.holderId) ?? '' : '';
      list.push({
        id: `ch_${c.id}`,
        kind: 'title',
        label: c.name,
        subtitle: `${state.brand.shortCode} · ${champName || t('cmd.vacant')}`,
        searchText: `${c.name} ${champName} ${c.division} ${state.brand.name}`,
        badge: `${c.prestige}`,
        run: () => {
          onClose();
          onSelectChampionship(c.id);
        },
      });
    }

    for (const l of state.leagues) {
      list.push({
        id: `lg_${l.id}`,
        kind: 'league',
        label: `${l.name} (${l.shortCode})`,
        subtitle: `${l.country} · ${l.prestige}/100`,
        searchText: `${l.name} ${l.shortCode} ${l.country}`,
        badge: `${l.prestige}`,
        run: () => {
          onClose();
          onSelectLeague(l.id);
        },
      });
      for (const c of l.championships ?? []) {
        const champName = c.holderId ? wrestlerNameById.get(c.holderId) ?? '' : '';
        list.push({
          id: `ch_${c.id}`,
          kind: 'title',
          label: c.name,
          subtitle: `${l.shortCode} · ${champName || t('cmd.vacant')}`,
          searchText: `${c.name} ${champName} ${l.name} ${l.shortCode}`,
          badge: `${c.prestige}`,
          run: () => {
            onClose();
            onSelectChampionship(c.id);
          },
        });
      }
    }

    for (const n of (state.worldNews ?? []).slice(0, 20)) {
      list.push({
        id: `nw_${n.id}`,
        kind: 'news',
        label: n.headline,
        subtitle: `${t('common.week', { week: n.week })} · ${n.category}`,
        searchText: `${n.headline} ${n.detail} ${n.category}`,
        run: () => {
          onClose();
          onNavigateTab('noticias');
        },
      });
    }

    return list;
  }, [
    state,
    t,
    onClose,
    onNavigateTab,
    onBroadcastShow,
    onOpenAutoBook,
    onOpenSettings,
    onOpenSaves,
    onOpenSimWeeks,
    onOpenDetailedSearch,
    onOpenDepthPanel,
    onOpenEconomyPanel,
    onOpenLivingUniverse,
    onOpenCareerEvents,
    onOpenTournaments,
    onOpenSpecialEvents,
    onSelectWrestler,
    onSelectChampionship,
    onSelectLeague,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 48);
    return allItems.filter((item) => {
      const hay = `${item.label} ${item.subtitle} ${item.searchText}`.toLowerCase();
      return hay.includes(q);
    });
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(Math.max(0, filtered.length - 1), i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filtered[activeIndex];
      if (target) {
        soundEngine.playClick();
        target.run();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const renderIcon = (item: PaletteItem) => {
    if (item.kind === 'wrestler') return <Users className="w-4 h-4 text-sky-400 shrink-0" />;
    if (item.kind === 'title') return <Trophy className="w-4 h-4 text-[#E5A93C] shrink-0" />;
    if (item.kind === 'league') return <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />;
    if (item.kind === 'news') return <Newspaper className="w-4 h-4 text-slate-300 shrink-0" />;
    if (item.id === 'act_broadcast') return <Play className="w-4 h-4 text-[#E5A93C] shrink-0" />;
    if (item.id === 'act_autobook') return <Sparkles className="w-4 h-4 text-[#E5A93C] shrink-0" />;
    if (item.id === 'act_finanzas') return <DollarSign className="w-4 h-4 text-emerald-400 shrink-0" />;
    if (item.id === 'act_settings') return <Settings className="w-4 h-4 text-slate-300 shrink-0" />;
    if (item.id === 'act_saves') return <FolderOpen className="w-4 h-4 text-sky-400 shrink-0" />;
    if (item.id === 'act_simweeks') return <CalendarClock className="w-4 h-4 text-[#E5A93C] shrink-0" />;
    if (item.id === 'act_special_events') return <CalendarClock className="w-4 h-4 text-[#E5A93C] shrink-0" />;
    if (item.id === 'act_tournaments') return <Trophy className="w-4 h-4 text-[#E5A93C] shrink-0" />;
    if (item.id === 'act_mercado') return <ShoppingBag className="w-4 h-4 text-emerald-300 shrink-0" />;
    if (item.id === 'act_cartelera') return <Swords className="w-4 h-4 text-[#E5A93C] shrink-0" />;
    return <LayoutDashboard className="w-4 h-4 text-slate-300 shrink-0" />;
  };

  const groupLabel = (kind: PaletteItemKind) => {
    if (kind === 'action') return t('cmd.group.actions');
    if (kind === 'wrestler') return t('cmd.group.wrestlers');
    if (kind === 'title') return t('cmd.group.titles');
    if (kind === 'league') return t('cmd.group.leagues');
    return t('cmd.group.news');
  };

  return (
    <Drawer
      onClose={onClose}
      size="lg"
      zIndexClass="z-[80]"
      title={t('cmd.title')}
      subtitle={t('cmd.subtitle')}
    >
      <div className="space-y-3" onKeyDown={handleKeyDown} data-testid="command-palette">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('cmd.placeholder')}
            data-testid="command-palette-input"
            aria-label={t('cmd.title')}
            className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl bg-[#0B0E14] border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#E5A93C]"
          />
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <span>{t('cmd.hint')}</span>
          <span className="font-mono-tabular">{t('cmd.resultCount', { count: filtered.length })}</span>
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">
            {t('cmd.empty', { query })}
          </div>
        ) : (
          <VirtualList
            items={filtered}
            itemHeight={58}
            maxHeight={420}
            className="space-y-1"
            getKey={(item) => item.id}
            renderItem={(item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    soundEngine.playClick();
                    item.run();
                  }}
                  className={`w-full h-[54px] px-3 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#1B2230] border-[#E5A93C]/65'
                      : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {renderIcon(item)}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        {item.label}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {groupLabel(item.kind)} · {item.subtitle}
                      </div>
                    </div>
                  </div>
                  {item.badge && (
                    <span className="font-mono-tabular text-xs font-bold text-[#E5A93C] shrink-0">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            }}
          />
        )}
      </div>
    </Drawer>
  );
};
