import React from 'react';
import { LayoutGrid, Scale, Search, Star, Table2, UserPlus } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { Alignment, CountryCode, Division, RosterTier, WrestlingStyle } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { TableColumnPreset } from '../wrestler/WrestlerTable';

interface RosterFiltersBarProps {
  search: string;
  onSearchChange: (v: string) => void;
  alignFilter: 'Todos' | Alignment;
  onAlignChange: (v: 'Todos' | Alignment) => void;
  divisionFilter: 'Todas' | Division;
  onDivisionChange: (v: 'Todas' | Division) => void;
  tierFilter: 'Todos' | RosterTier;
  onTierChange: (v: 'Todos' | RosterTier) => void;
  nationalityFilter: 'Todas' | CountryCode;
  onNationalityChange: (v: 'Todas' | CountryCode) => void;
  styleFilter: 'Todos' | WrestlingStyle;
  onStyleChange: (v: 'Todos' | WrestlingStyle) => void;
  ageFilter: 'Todas' | 'joven' | 'prime' | 'veterano';
  onAgeChange: (v: 'Todas' | 'joven' | 'prime' | 'veterano') => void;
  popFilter: number;
  onPopChange: (v: number) => void;
  contractFilter: 'Todos' | '6m' | '3m' | 'descontento';
  onContractChange: (v: 'Todos' | '6m' | '3m' | 'descontento') => void;
  onlyShortlist: boolean;
  onToggleOnlyShortlist: () => void;
  shortlistCount: number;
  viewMode: 'cards' | 'table';
  onViewModeChange: (m: 'cards' | 'table') => void;
  tablePreset: TableColumnPreset;
  onTablePresetChange: (p: TableColumnPreset) => void;
  compareCount: number;
  onOpenCompare: () => void;
  canCreateWrestler: boolean;
  onCreateWrestler: () => void;
  shownCount: number;
  totalCount: number;
}

export const RosterFiltersBar: React.FC<RosterFiltersBarProps> = ({
  search,
  onSearchChange,
  alignFilter,
  onAlignChange,
  divisionFilter,
  onDivisionChange,
  tierFilter,
  onTierChange,
  nationalityFilter,
  onNationalityChange,
  styleFilter,
  onStyleChange,
  ageFilter,
  onAgeChange,
  popFilter,
  onPopChange,
  contractFilter,
  onContractChange,
  onlyShortlist,
  onToggleOnlyShortlist,
  shortlistCount,
  viewMode,
  onViewModeChange,
  tablePreset,
  onTablePresetChange,
  compareCount,
  onOpenCompare,
  canCreateWrestler,
  onCreateWrestler,
  shownCount,
  totalCount,
}) => {
  return (
    <div className="space-y-2.5">
      {/* Row 1: Search, Primary Filters, View Toggle, Compare, Create */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="relative w-full sm:w-48">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar por nombre o estilo..."
              className="pl-9 pr-3 min-h-[40px] rounded-lg bg-[#141923] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#E5A93C] w-full"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#141923] border border-white/10">
            {(['Todos', 'Face', 'Heel'] as const).map((al) => (
              <button
                key={al}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onAlignChange(al);
                }}
                className={`min-h-[40px] min-w-[40px] px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  alignFilter === al
                    ? 'bg-[#1B2230] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {al}
              </button>
            ))}
          </div>

          <select
            aria-label="Filtrar por división"
            value={divisionFilter === 'Crucero' ? 'Masculina' : divisionFilter}
            onChange={(e) => onDivisionChange(e.target.value as 'Todas' | Division)}
            className="px-2.5 min-h-[40px] rounded-lg bg-[#141923] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
          >
            <option value="Todas">Todas las divisiones</option>
            <option value="Masculina">Masculina</option>
            <option value="Femenina">Femenina</option>
          </select>

          <select
            aria-label="Filtrar por nivel"
            value={tierFilter}
            onChange={(e) => onTierChange(e.target.value as 'Todos' | RosterTier)}
            className="px-2.5 min-h-[40px] rounded-lg bg-[#141923] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
          >
            <option value="Todos">Todos los niveles</option>
            <option value="Estelar">Estelar</option>
            <option value="Media Cartelera">Media Cartelera</option>
            <option value="Promesa">Promesa</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          {/* Shortlist Toggle */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleOnlyShortlist();
            }}
            className={`px-3 min-h-[40px] rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              onlyShortlist
                ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                : 'bg-[#141923] border-white/15 text-slate-300 hover:text-white'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${onlyShortlist ? 'fill-[#E5A93C]' : ''}`} />
            <span>Shortlist ({shortlistCount})</span>
          </button>

          {/* Compare CTA */}
          {compareCount > 0 && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenCompare();
              }}
              className="px-3 min-h-[40px] rounded-lg bg-sky-500/20 border border-sky-400/60 text-sky-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Comparar ({compareCount}/3)</span>
            </button>
          )}

          {/* Cards / Table Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#141923] border border-white/10">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onViewModeChange('cards');
              }}
              aria-label="Vista en tarjetas"
              className={`min-h-[40px] min-w-[40px] px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer ${
                viewMode === 'cards' ? 'bg-[#1B2230] text-[#E5A93C]' : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tarjetas</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onViewModeChange('table');
              }}
              aria-label="Vista en tabla"
              className={`min-h-[40px] min-w-[40px] px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer ${
                viewMode === 'table' ? 'bg-[#1B2230] text-[#E5A93C]' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tabla</span>
            </button>
          </div>

          <button
            type="button"
            disabled={!canCreateWrestler}
            onClick={() => {
              soundEngine.playClick();
              onCreateWrestler();
            }}
            className="px-3.5 min-h-[40px] rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Crear ($18k)
          </button>
        </div>
      </div>

      {/* Row 2: Secondary Filters + Table Column Presets */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <select
          aria-label="Filtrar por país"
          value={nationalityFilter}
          onChange={(e) => onNationalityChange(e.target.value as 'Todas' | CountryCode)}
          className="px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-[#E5A93C]"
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
          onChange={(e) => onStyleChange(e.target.value as 'Todos' | WrestlingStyle)}
          className="px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-[#E5A93C]"
        >
          <option value="Todos">Todos los estilos</option>
          <option value="Powerhouse">Powerhouse</option>
          <option value="Aéreo">Aéreo</option>
          <option value="Técnico">Técnico</option>
          <option value="Brawler">Brawler</option>
          <option value="Showman">Showman</option>
        </select>

        <select
          aria-label="Filtrar por edad"
          value={ageFilter}
          onChange={(e) => onAgeChange(e.target.value as 'Todas' | 'joven' | 'prime' | 'veterano')}
          className="px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-[#E5A93C]"
        >
          <option value="Todas">Cualquier edad</option>
          <option value="joven">Jóvenes (&le;25 años)</option>
          <option value="prime">En plenitud (26-34)</option>
          <option value="veterano">Veteranos (35+)</option>
        </select>

        <select
          aria-label="Filtrar por popularidad"
          value={popFilter}
          onChange={(e) => onPopChange(Number(e.target.value))}
          className="px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-[#E5A93C]"
        >
          <option value={0}>Cualquier pop.</option>
          <option value={70}>Pop. 70+</option>
          <option value={80}>Estrellas Pop. 80+</option>
        </select>

        <select
          aria-label="Filtrar por contrato"
          value={contractFilter}
          onChange={(e) =>
            onContractChange(e.target.value as 'Todos' | '6m' | '3m' | 'descontento')
          }
          className="px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-[#E5A93C]"
        >
          <option value="Todos">Todos los contratos</option>
          <option value="6m">Vencen &le;6 meses</option>
          <option value="3m">Urgentes (&le;3 meses)</option>
          <option value="descontento">Insatisfechos (&lt;55%)</option>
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
                  onTablePresetChange(p);
                }}
                className={`px-2 py-1 rounded text-xs font-medium capitalize cursor-pointer ${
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
          {shownCount}/{totalCount} luchadores
        </span>
      </div>
    </div>
  );
};
