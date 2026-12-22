import React, { useState } from 'react';
import { LayoutGrid, Scale, Sliders, Star, Table2, UserPlus } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { Alignment, CountryCode, Division, RosterTier, WrestlingStyle } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { useLayoutClass } from '../../utils/useLayoutClass';
import { MagneticButton, SearchExpand, ToggleSquash } from '../ui';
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
  const isPhoneLandscape = useLayoutClass() === 'phone-landscape';
  const [moreOpen, setMoreOpen] = useState(false);
  const secondaryActiveCount =
    (nationalityFilter !== 'Todas' ? 1 : 0) +
    (styleFilter !== 'Todos' ? 1 : 0) +
    (ageFilter !== 'Todas' ? 1 : 0) +
    (popFilter > 0 ? 1 : 0) +
    (contractFilter !== 'Todos' ? 1 : 0) +
    (isPhoneLandscape && divisionFilter !== 'Todas' ? 1 : 0) +
    (isPhoneLandscape && tierFilter !== 'Todos' ? 1 : 0);

  return (
    <div className={isPhoneLandscape ? 'space-y-1.5' : 'space-y-2.5'}>
      {/* Row 1: Search, Primary Filters, View Toggle, Compare, Create */}
      <div className={`flex items-center justify-between gap-2 ${isPhoneLandscape ? 'overflow-x-auto rs-no-scrollbar pb-0.5' : 'flex-wrap'}`}>
        <div className={`flex items-center gap-1.5 sm:gap-2 ${isPhoneLandscape ? 'shrink-0' : 'flex-wrap w-full lg:w-auto'}`}>
          <SearchExpand
            value={search}
            onChange={onSearchChange}
            placeholder="Buscar luchador..."
            ariaLabel="Buscar luchador por nombre o estilo"
            expandedWidthClass="sm:w-64"
          />

          <ToggleSquash
            size="sm"
            tone="neutral"
            layoutId="roster-align-squash"
            ariaLabel="Filtrar por bando"
            value={alignFilter}
            onChange={(val) => {
              soundEngine.playClick();
              onAlignChange(val);
            }}
            items={[
              { id: 'Todos', label: 'Todos' },
              { id: 'Face', label: 'Face' },
              { id: 'Heel', label: 'Heel' },
            ]}
          />

          {!isPhoneLandscape && (
            <>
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
            </>
          )}

          {isPhoneLandscape && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setMoreOpen((v) => !v);
              }}
              className={`px-2.5 min-h-[36px] rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap ${
                moreOpen || secondaryActiveCount > 0
                  ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                  : 'bg-[#141923] border-white/15 text-slate-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Filtros{secondaryActiveCount > 0 ? ` (${secondaryActiveCount})` : ''}</span>
            </button>
          )}
        </div>

        <div className={`flex items-center gap-1.5 sm:gap-2 ml-auto ${isPhoneLandscape ? 'shrink-0' : 'flex-wrap'}`}>
          {/* Shortlist Toggle */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleOnlyShortlist();
            }}
            className={`${isPhoneLandscape ? 'px-2 min-h-[36px]' : 'px-3 min-h-[40px]'} rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              onlyShortlist
                ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                : 'bg-[#141923] border-white/15 text-slate-300 hover:text-white'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${onlyShortlist ? 'fill-[#E5A93C]' : ''}`} />
            <span>{isPhoneLandscape ? `${shortlistCount}` : `Shortlist (${shortlistCount})`}</span>
          </button>

          {/* Compare CTA */}
          {compareCount > 0 && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenCompare();
              }}
              className={`${isPhoneLandscape ? 'px-2 min-h-[36px]' : 'px-3 min-h-[40px]'} rounded-lg bg-sky-500/20 border border-sky-400/60 text-sky-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>{isPhoneLandscape ? `${compareCount}/3` : `Comparar (${compareCount}/3)`}</span>
            </button>
          )}

          {/* Cards / Table Toggle */}
          <ToggleSquash
            size="sm"
            tone="gold"
            layoutId="roster-view-squash"
            ariaLabel="Cambiar modo de vista"
            value={viewMode}
            onChange={(val) => {
              soundEngine.playClick();
              onViewModeChange(val);
            }}
            items={[
              {
                id: 'cards',
                ariaLabel: 'Vista en tarjetas',
                label: (
                  <>
                    <LayoutGrid className="w-3.5 h-3.5" />
                    {!isPhoneLandscape && <span className="hidden sm:inline">Tarjetas</span>}
                  </>
                ),
              },
              {
                id: 'table',
                ariaLabel: 'Vista en tabla',
                label: (
                  <>
                    <Table2 className="w-3.5 h-3.5" />
                    {!isPhoneLandscape && <span className="hidden sm:inline">Tabla</span>}
                  </>
                ),
              },
            ]}
          />

          <MagneticButton
            type="button"
            strength={4}
            disabled={!canCreateWrestler}
            title="Crear luchador ($18k)"
            onClick={() => {
              soundEngine.playClick();
              onCreateWrestler();
            }}
            innerClassName="gap-1.5"
            className={`${isPhoneLandscape ? 'px-2.5 min-h-[36px]' : 'px-3.5 min-h-[40px]'} rounded-lg bg-gradient-to-b from-[#F0BA54] to-[#DCA034] hover:from-[#F6C86C] hover:to-[#E5A93C] text-[#0B0E14] text-xs font-bold inline-flex items-center transition-colors disabled:opacity-40 whitespace-nowrap cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            {isPhoneLandscape ? 'Crear' : 'Crear ($18k)'}
          </MagneticButton>
        </div>
      </div>

      {/* Row 2: Secondary Filters + Table Column Presets (collapsible on phone-landscape) */}
      {(!isPhoneLandscape || moreOpen) && (
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {isPhoneLandscape && (
          <>
            <select
              aria-label="Filtrar por división"
              value={divisionFilter === 'Crucero' ? 'Masculina' : divisionFilter}
              onChange={(e) => onDivisionChange(e.target.value as 'Todas' | Division)}
              className="px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-[#E5A93C]"
            >
              <option value="Todas">Todas las divisiones</option>
              <option value="Masculina">Masculina</option>
              <option value="Femenina">Femenina</option>
            </select>
            <select
              aria-label="Filtrar por nivel"
              value={tierFilter}
              onChange={(e) => onTierChange(e.target.value as 'Todos' | RosterTier)}
              className="px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-[#E5A93C]"
            >
              <option value="Todos">Todos los niveles</option>
              <option value="Estelar">Estelar</option>
              <option value="Media Cartelera">Media Cartelera</option>
              <option value="Promesa">Promesa</option>
            </select>
          </>
        )}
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
      )}
    </div>
  );
};
