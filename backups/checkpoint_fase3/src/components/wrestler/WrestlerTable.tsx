import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Award, CheckSquare, ShieldAlert, Square, Star } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { formatContractMonthsAndWeeks } from '../../data/wrestlerFactory';
import { calculateMarketValue } from '../../engine/negotiations';
import { Championship, Wrestler } from '../../types/game';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { Badge, computeVirtualWindow } from '../ui';
import { soundEngine } from '../../utils/audio';

export type TableColumnPreset = 'basico' | 'combate' | 'contrato';

export type WrestlerSortField =
  | 'name'
  | 'ovr'
  | 'stamina'
  | 'morale'
  | 'popularity'
  | 'skill'
  | 'mic'
  | 'charisma'
  | 'momentum'
  | 'salary'
  | 'contractWeeks'
  | 'age'
  | 'marketValue';

export interface WrestlerTableProps {
  wrestlers: Wrestler[];
  preset: TableColumnPreset;
  sortField: WrestlerSortField;
  sortDir: 'asc' | 'desc';
  onSortChange: (field: WrestlerSortField) => void;
  championships?: Championship[];
  employerPrestige?: number;
  currentWeek?: number;
  shortlistIds: string[];
  onToggleShortlist: (id: string) => void;
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  onOpenProfile: (w: Wrestler) => void;
  renderRowAction?: (w: Wrestler) => React.ReactNode;
}

export function sortWrestlersList(
  list: Wrestler[],
  field: WrestlerSortField,
  dir: 'asc' | 'desc',
  employerPrestige = 55,
  currentWeek = 1
): Wrestler[] {
  const mult = dir === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    if (field === 'name') {
      return a.name.localeCompare(b.name, 'es') * mult;
    }
    const getVal = (w: Wrestler): number => {
      switch (field) {
        case 'ovr':
          return w.ovr ?? Math.round((w.skill + w.popularity) / 2);
        case 'stamina':
          return w.stamina;
        case 'morale':
          return w.psychology?.careerSatisfaction ?? w.morale;
        case 'popularity':
          return w.popularity;
        case 'skill':
          return w.skill;
        case 'mic':
          return w.mic;
        case 'charisma':
          return w.charisma;
        case 'momentum':
          return w.momentum;
        case 'salary':
          return w.salary;
        case 'contractWeeks':
          return w.contractWeeks;
        case 'age':
          return w.age;
        case 'marketValue':
          return calculateMarketValue(w, employerPrestige, currentWeek);
      }
    };
    return (getVal(a) - getVal(b)) * mult;
  });
}

export const WrestlerTable: React.FC<WrestlerTableProps> = ({
  wrestlers,
  preset,
  sortField,
  sortDir,
  onSortChange,
  championships = [],
  employerPrestige = 55,
  currentWeek = 1,
  shortlistIds,
  onToggleShortlist,
  compareIds,
  onToggleCompare,
  onOpenProfile,
  renderRowAction,
}) => {
  const [scrollTop, setScrollTop] = useState(0);
  const rowHeight = 60;
  const maxViewport = 600;
  const win = useMemo(
    () =>
      computeVirtualWindow({
        totalCount: wrestlers.length,
        itemHeight: rowHeight,
        containerHeight: maxViewport,
        scrollTop,
        overscan: 6,
        threshold: 60,
      }),
    [wrestlers.length, scrollTop]
  );
  const visibleWrestlers = win.virtualized
    ? wrestlers.slice(win.startIndex, win.endIndex)
    : wrestlers;
  const colSpanCount = preset === 'contrato' ? 8 : preset === 'combate' ? 9 : 8;
  const topSpacer = win.virtualized ? win.offsetTop : 0;
  const bottomSpacer = win.virtualized
    ? Math.max(0, win.totalHeight - topSpacer - visibleWrestlers.length * rowHeight)
    : 0;

  const SortBtn: React.FC<{ field: WrestlerSortField; label: string; align?: 'left' | 'right' }> = ({
    field,
    label,
    align = 'right',
  }) => {
    const active = sortField === field;
    return (
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick();
          onSortChange(field);
        }}
        className={`inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors ${
          align === 'right' ? 'justify-end ml-auto' : 'justify-start'
        } ${active ? 'text-[#E5A93C]' : 'text-slate-400 hover:text-white'}`}
      >
        <span>{label}</span>
        {active ? (
          sortDir === 'asc' ? (
            <ArrowUp className="w-3 h-3" />
          ) : (
            <ArrowDown className="w-3 h-3" />
          )
        ) : (
          <ArrowUpDown className="w-3 h-3 opacity-45" />
        )}
      </button>
    );
  };

  return (
    <div className="rounded-2xl bg-[#141923] border border-white/10 overflow-hidden">
      <div
        className="overflow-x-auto"
        style={win.virtualized ? { maxHeight: maxViewport, overflowY: 'auto' } : undefined}
        onScroll={win.virtualized ? (e) => setScrollTop(e.currentTarget.scrollTop) : undefined}
        data-virtualized={win.virtualized ? 'true' : 'false'}
      >
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-white/10 bg-[#0B0E14]/85 text-slate-400">
              <th className="py-3 pl-3 pr-2 w-16 text-xs uppercase tracking-wider">Sel.</th>
              <th className="py-3 px-3">
                <SortBtn field="name" label="Luchador" align="left" />
              </th>
              <th className="py-3 px-2.5 text-right">
                <SortBtn field="ovr" label="OVR" />
              </th>

              {preset === 'basico' && (
                <>
                  <th className="py-3 px-2.5 text-right">
                    <SortBtn field="stamina" label="Energía" />
                  </th>
                  <th className="py-3 px-2.5 text-right">
                    <SortBtn field="morale" label="Moral" />
                  </th>
                  <th className="py-3 px-2.5 text-right">
                    <SortBtn field="popularity" label="Pop." />
                  </th>
                  <th className="py-3 px-2.5 text-left text-xs uppercase tracking-wider">Estado</th>
                </>
              )}

              {preset === 'combate' && (
                <>
                  <th className="py-3 px-2.5 text-right">
                    <SortBtn field="skill" label="Lucha" />
                  </th>
                  <th className="py-3 px-2.5 text-right">
                    <SortBtn field="mic" label="Mic" />
                  </th>
                  <th className="py-3 px-2.5 text-right">
                    <SortBtn field="charisma" label="Carisma" />
                  </th>
                  <th className="py-3 px-2.5 text-right">
                    <SortBtn field="momentum" label="Mom." />
                  </th>
                  <th className="py-3 px-2.5 text-left text-xs uppercase tracking-wider">Estilo</th>
                </>
              )}

              {preset === 'contrato' && (
                <>
                  <th className="py-3 px-2.5 text-right">
                    <SortBtn field="salary" label="Salario/s" />
                  </th>
                  <th className="py-3 px-2.5 text-right">
                    <SortBtn field="marketValue" label="Valor" />
                  </th>
                  <th className="py-3 px-2.5 text-right">
                    <SortBtn field="contractWeeks" label="Contrato" />
                  </th>
                  <th className="py-3 px-2.5 text-right">
                    <SortBtn field="age" label="Edad" />
                  </th>
                </>
              )}

              <th className="py-3 pl-2 pr-3 text-right text-xs uppercase tracking-wider">Acción</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-white/5 text-xs">
            {topSpacer > 0 && (
              <tr aria-hidden="true">
                <td colSpan={colSpanCount} style={{ height: topSpacer, padding: 0, border: 0 }} />
              </tr>
            )}
            {visibleWrestlers.map((w) => {
              const ovr = w.ovr ?? Math.round((w.skill + w.popularity) / 2);
              const sat = w.psychology?.careerSatisfaction ?? w.morale;
              const marketVal = calculateMarketValue(w, employerPrestige, currentWeek);
              const starred = shortlistIds.includes(w.id);
              const compared = compareIds.includes(w.id);
              const heldBelt = championships.find(
                (c) => c.holderId === w.id || c.holderPartnerId === w.id
              );

              return (
                <tr
                  key={w.id}
                  className={`hover:bg-[#1B2230]/60 transition-colors ${
                    compared ? 'bg-sky-500/5' : ''
                  }`}
                >
                  <td className="py-2.5 pl-3 pr-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onToggleShortlist(w.id);
                        }}
                        aria-label={starred ? `Quitar a ${w.name} de seguimiento` : `Seguir a ${w.name}`}
                        className={`p-1.5 rounded-md cursor-pointer ${
                          starred ? 'text-[#E5A93C]' : 'text-slate-500 hover:text-white'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${starred ? 'fill-[#E5A93C]' : ''}`} />
                      </button>
                      <button
                        type="button"
                        disabled={!compared && compareIds.length >= 3}
                        onClick={() => {
                          soundEngine.playClick();
                          onToggleCompare(w.id);
                        }}
                        aria-label={compared ? `Quitar a ${w.name} de comparación` : `Comparar a ${w.name}`}
                        className={`p-1.5 rounded-md cursor-pointer disabled:opacity-30 ${
                          compared ? 'text-sky-400' : 'text-slate-500 hover:text-white'
                        }`}
                      >
                        {compared ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </td>

                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2.5 min-w-[180px]">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenProfile(w);
                        }}
                        className="shrink-0 cursor-pointer"
                      >
                        <WrestlerAvatar wrestler={w} size="sm" />
                      </button>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenProfile(w);
                          }}
                          className="font-semibold text-white hover:text-[#E5A93C] truncate block max-w-[190px] text-left cursor-pointer"
                        >
                          {w.name}
                        </button>
                        <div className="text-xs text-slate-400 truncate">
                          <span className={w.alignment === 'Face' ? 'text-sky-400' : 'text-red-400'}>
                            {w.alignment}
                          </span>{' '}
                          · {w.cardPosition} · {COUNTRIES[w.nationality]?.flagLabel ?? w.nationality}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-2.5 px-2.5 text-right font-mono-tabular font-extrabold text-[#E5A93C]">
                    {ovr}
                  </td>

                  {preset === 'basico' && (
                    <>
                      <td
                        className={`py-2.5 px-2.5 text-right font-mono-tabular font-semibold ${
                          w.stamina < 45
                            ? 'text-red-400'
                            : w.stamina < 70
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                        }`}
                      >
                        {w.stamina}%
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right font-mono-tabular font-semibold ${
                          sat < 50 ? 'text-red-400' : sat < 70 ? 'text-amber-300' : 'text-emerald-400'
                        }`}
                      >
                        {sat}%
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono-tabular text-white">
                        {w.popularity}
                      </td>
                      <td className="py-2.5 px-2.5">
                        <div className="flex items-center gap-1 flex-wrap">
                          {heldBelt && (
                            <Badge tone="gold">
                              <Award className="w-3 h-3" />
                              Campeón
                            </Badge>
                          )}
                          {w.injuredWeeks > 0 ? (
                            <Badge tone="red">
                              <ShieldAlert className="w-3 h-3" />
                              {w.injuredWeeks}s
                            </Badge>
                          ) : !heldBelt ? (
                            <span className="text-xs text-slate-400">{w.division}</span>
                          ) : null}
                        </div>
                      </td>
                    </>
                  )}

                  {preset === 'combate' && (
                    <>
                      <td className="py-2.5 px-2.5 text-right font-mono-tabular text-white font-semibold">
                        {w.skill}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono-tabular text-slate-200">
                        {w.mic}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono-tabular text-slate-200">
                        {w.charisma}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono-tabular text-sky-400 font-semibold">
                        {w.momentum}%
                      </td>
                      <td className="py-2.5 px-2.5 text-slate-300">{w.style}</td>
                    </>
                  )}

                  {preset === 'contrato' && (
                    <>
                      <td className="py-2.5 px-2.5 text-right font-mono-tabular text-white font-semibold">
                        ${w.salary.toLocaleString('es-ES')}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono-tabular text-sky-300">
                        ${Math.round(marketVal / 1000)}k
                      </td>
                      <td
                        className={`py-2.5 px-2.5 text-right font-mono-tabular ${
                          w.contractWeeks <= 12
                            ? 'text-red-400 font-semibold'
                            : w.contractWeeks <= 24
                            ? 'text-amber-300'
                            : 'text-slate-300'
                        }`}
                      >
                        {w.retired ? 'Leyenda' : formatContractMonthsAndWeeks(w.contractWeeks)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono-tabular text-slate-300">
                        {w.age}a
                      </td>
                    </>
                  )}

                  <td className="py-2.5 pl-2 pr-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {renderRowAction?.(w)}
                    </div>
                  </td>
                </tr>
              );
            })}
            {bottomSpacer > 0 && (
              <tr aria-hidden="true">
                <td colSpan={colSpanCount} style={{ height: bottomSpacer, padding: 0, border: 0 }} />
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
