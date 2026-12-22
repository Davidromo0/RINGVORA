import React, { useMemo, useState } from 'react';
import { Search, Building2, ShieldAlert, Trophy } from './ui/icons';
import { COUNTRIES } from '../data/brands';
import { CareerState, Wrestler } from '../types/game';
import { WrestlerAvatar } from './WrestlerAvatar';
import { Drawer, type BreadcrumbItem } from './ui';
import { soundEngine } from '../utils/audio';

interface WrestlerSearchModalProps {
  state: CareerState;
  onSelectWrestler: (wrestler: Wrestler, isOwned: boolean) => void;
  onClose: () => void;
  onBack?: () => void;
  breadcrumbs?: BreadcrumbItem[];
}

interface SearchIndexEntry {
  wrestler: Wrestler;
  isOwned: boolean;
  bucket: 'player' | 'ligas' | 'agentes' | 'leyendas';
  companyLabel: string;
  statusLabel: string;
  statusCls: string;
}

export const WrestlerSearchModal: React.FC<WrestlerSearchModalProps> = ({
  state,
  onSelectWrestler,
  onClose,
  onBack,
  breadcrumbs,
}) => {
  const [query, setQuery] = useState('');
  const [bucketFilter, setBucketFilter] = useState<'todos' | 'player' | 'ligas' | 'agentes' | 'leyendas'>('todos');

  const indexedWrestlers = useMemo<SearchIndexEntry[]>(() => {
    const entries: SearchIndexEntry[] = [];
    const seen = new Set<string>();

    const getStatusInfo = (w: Wrestler, fallbackStatus: string, isOwned: boolean): { label: string; cls: string } => {
      if ((w.injuredWeeks ?? 0) > 0) {
        return {
          label: `Lesionado (${w.injuredWeeks} sem.)`,
          cls: 'text-red-300 border-red-500/35 bg-red-500/10',
        };
      }
      if (w.specialReturnWeeks !== undefined) {
        return {
          label: `Regreso Especial (${w.specialReturnWeeks} sem.)`,
          cls: 'text-amber-300 border-amber-500/35 bg-amber-500/10',
        };
      }
      if (w.loanWeeksRemaining !== undefined && isOwned) {
        return {
          label: `Cesión (${w.loanWeeksRemaining} sem.)`,
          cls: 'text-sky-300 border-sky-500/35 bg-sky-500/10',
        };
      }
      if (w.retired) {
        return {
          label: 'Leyenda Retirada',
          cls: 'text-slate-300 border-white/15 bg-[#141923]',
        };
      }
      if (fallbackStatus === 'Agente Libre') {
        return {
          label: 'Agente Libre',
          cls: 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10',
        };
      }
      return {
        label: 'Activo',
        cls: 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10',
      };
    };

    for (const w of state.roster) {
      seen.add(w.id);
      const st = getStatusInfo(w, 'Activo', true);
      entries.push({
        wrestler: w,
        isOwned: true,
        bucket: 'player',
        companyLabel: `${state.brand.name} (Tu Roster)`,
        statusLabel: st.label,
        statusCls: st.cls,
      });
    }

    for (const lig of state.leagues) {
      const pool = lig.roster?.length ? lig.roster : lig.topStars;
      for (const w of pool) {
        if (seen.has(w.id)) continue;
        seen.add(w.id);
        const st = getStatusInfo(w, 'Activo', false);
        entries.push({
          wrestler: w,
          isOwned: false,
          bucket: 'ligas',
          companyLabel: `${lig.name} (${lig.shortCode})`,
          statusLabel: st.label,
          statusCls: st.cls,
        });
      }
    }

    for (const w of state.freeAgents) {
      if (seen.has(w.id)) continue;
      seen.add(w.id);
      const st = getStatusInfo(w, 'Agente Libre', false);
      entries.push({
        wrestler: w,
        isOwned: false,
        bucket: 'agentes',
        companyLabel: 'Agencia Libre Mundial',
        statusLabel: st.label,
        statusCls: st.cls,
      });
    }

    for (const w of state.retiredLegends) {
      if (seen.has(w.id)) continue;
      seen.add(w.id);
      const st = getStatusInfo({ ...w, retired: true }, 'Leyenda Retirada', false);
      entries.push({
        wrestler: w,
        isOwned: false,
        bucket: 'leyendas',
        companyLabel: 'Salón de Leyendas',
        statusLabel: st.label,
        statusCls: st.cls,
      });
    }

    return entries.sort((a, b) => (b.wrestler.ovr ?? 70) - (a.wrestler.ovr ?? 70));
  }, [state.roster, state.leagues, state.freeAgents, state.retiredLegends, state.brand.name]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return indexedWrestlers
      .filter((entry) => {
        if (bucketFilter !== 'todos' && entry.bucket !== bucketFilter) return false;
        if (!q) return true;
        const w = entry.wrestler;
        const hay = `${w.name} ${w.alias} ${entry.companyLabel} ${w.style} ${w.division}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 40);
  }, [indexedWrestlers, bucketFilter, query]);

  return (
    <Drawer
      onClose={onClose}
      onBack={onBack}
      breadcrumbs={breadcrumbs}
      size="lg"
      title={
        <span className="flex items-center gap-2">
          <Search className="w-5 h-5 text-[#E5A93C]" />
          <span>Buscador Global ({indexedWrestlers.length})</span>
        </span>
      }
      subtitle="Explora luchadores de tu plantilla, rivales, agentes libres y leyendas"
    >
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Escribe el nombre o apodo (ej. Rey Relámpago, El Soberano, APEX)..."
            className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl bg-[#0B0E14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E5A93C]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'player', label: 'Tu Roster' },
              { id: 'ligas', label: 'Otras Ligas' },
              { id: 'agentes', label: 'Agentes Libres' },
              { id: 'leyendas', label: 'Leyendas' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setBucketFilter(tab.id);
              }}
              className={`px-3 py-1.5 min-h-[38px] rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                bucketFilter === tab.id
                  ? 'bg-[#E5A93C] border-[#E5A93C] text-[#0B0E14] font-bold'
                  : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="space-y-2 pt-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No se encontraron luchadores que coincidan con "{query}".
            </div>
          ) : (
            filtered.map(({ wrestler, isOwned, companyLabel, statusLabel, statusCls }) => {
              const lastMatch = wrestler.recentMatches?.[0];
              return (
                <button
                  key={`${wrestler.id}_${companyLabel}`}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onSelectWrestler(wrestler, isOwned);
                  }}
                  className="w-full p-3 rounded-xl bg-[#0B0E14] border border-white/10 hover:border-[#E5A93C]/55 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <WrestlerAvatar wrestler={wrestler} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-lg font-bold text-white truncate">
                          {wrestler.name}
                        </span>
                        <span className="text-xs text-[#E5A93C] truncate">{wrestler.alias}</span>
                      </div>
                      <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                        <span className="inline-flex items-center gap-1 text-slate-200 font-medium">
                          <Building2 className="w-3 h-3 text-sky-400" />
                          {companyLabel}
                        </span>
                        <span>·</span>
                        <span>
                          {wrestler.division} · {wrestler.style} · {COUNTRIES[wrestler.nationality]?.flagLabel}
                        </span>
                      </div>
                      {lastMatch && (
                        <div className="text-xs text-slate-400 mt-0.5 truncate flex items-center gap-1">
                          <Trophy className="w-3 h-3 text-[#E5A93C] shrink-0" />
                          Última (Sem. {lastMatch.week}): {lastMatch.won ? 'Victoria' : 'Derrota'} vs{' '}
                          {lastMatch.opponentNames.join(', ')} ({lastMatch.starRating.toFixed(1)}★)
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="font-mono-tabular text-xs font-bold text-[#E5A93C]">
                      OVR {wrestler.ovr ?? Math.round(wrestler.skill * 0.5 + wrestler.popularity * 0.5)}
                    </span>
                    <span className={`px-2 py-0.5 rounded border text-xs font-semibold inline-flex items-center gap-1 ${statusCls}`}>
                      {wrestler.injuredWeeks > 0 && <ShieldAlert className="w-3 h-3" />}
                      {statusLabel}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </Drawer>
  );
};
