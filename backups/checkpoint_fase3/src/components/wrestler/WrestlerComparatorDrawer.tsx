import React from 'react';
import { Scale, Trash2, X } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { formatContractMonthsAndWeeks } from '../../data/wrestlerFactory';
import { calculateMarketValue } from '../../engine/negotiations';
import { Wrestler } from '../../types/game';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { Badge, Drawer } from '../ui';
import { soundEngine } from '../../utils/audio';

interface WrestlerComparatorDrawerProps {
  wrestlers: Wrestler[];
  employerPrestige?: number;
  currentWeek?: number;
  onRemove: (id: string) => void;
  onClear: () => void;
  onOpenProfile: (w: Wrestler) => void;
  onClose: () => void;
}

export const WrestlerComparatorDrawer: React.FC<WrestlerComparatorDrawerProps> = ({
  wrestlers,
  employerPrestige = 60,
  currentWeek = 1,
  onRemove,
  onClear,
  onOpenProfile,
  onClose,
}) => {
  const numericRows: {
    label: string;
    getVal: (w: Wrestler) => number;
    format?: (n: number) => string;
    lowerIsBetter?: boolean;
  }[] = [
    {
      label: 'Global OVR',
      getVal: (w) => w.ovr ?? Math.round((w.skill + w.popularity) / 2),
    },
    {
      label: 'Potencial',
      getVal: (w) => w.potential ?? w.ovr ?? 70,
    },
    { label: 'Lucha en Ring', getVal: (w) => w.skill },
    { label: 'Micrófono', getVal: (w) => w.mic },
    { label: 'Carisma', getVal: (w) => w.charisma },
    { label: 'Popularidad', getVal: (w) => w.popularity },
    { label: 'Momentum', getVal: (w) => w.momentum, format: (n) => `${n}%` },
    { label: 'Energía', getVal: (w) => w.stamina, format: (n) => `${n}%` },
    {
      label: 'Moral / Satisfacción',
      getVal: (w) => w.psychology?.careerSatisfaction ?? w.morale,
      format: (n) => `${n}%`,
    },
    {
      label: 'Salario Semanal',
      getVal: (w) => w.salary,
      format: (n) => `$${n.toLocaleString('es-ES')}`,
      lowerIsBetter: true,
    },
    {
      label: 'Valor de Mercado',
      getVal: (w) => calculateMarketValue(w, employerPrestige, currentWeek),
      format: (n) => `$${Math.round(n / 1000)}k`,
    },
    { label: 'Victorias', getVal: (w) => w.wins },
  ];

  return (
    <Drawer
      onClose={onClose}
      size="xl"
      title={
        <span className="inline-flex items-center gap-2">
          <Scale className="w-5 h-5 text-[#E5A93C]" />
          Comparador de Luchadores ({wrestlers.length}/3)
        </span>
      }
      subtitle="Compara atributos, valor de mercado y perfil lado a lado"
      headerExtra={
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onClear();
            onClose();
          }}
          className="px-3 py-1.5 rounded-lg bg-[#1B2230] hover:bg-red-500/20 border border-white/10 text-xs text-slate-300 hover:text-red-300 inline-flex items-center gap-1 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Vaciar
        </button>
      }
    >
      {wrestlers.length < 2 ? (
        <div className="p-6 rounded-xl bg-[#0B0E14] border border-white/10 text-center text-sm text-slate-300">
          Selecciona al menos 2 luchadores (máximo 3) con la casilla <strong>Comparar</strong> para ver sus atributos lado a lado.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[460px]">
            <thead>
              <tr className="border-b border-white/10">
                <th className="py-3 pr-3 text-xs font-semibold text-slate-400 align-bottom w-36">
                  Métrica
                </th>
                {wrestlers.map((w) => (
                  <th key={w.id} className="py-3 px-2 align-top">
                    <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2 relative">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onRemove(w.id);
                        }}
                        aria-label={`Quitar a ${w.name}`}
                        className="absolute top-2 right-2 p-1 rounded-md text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <div className="flex items-center gap-2 pr-5">
                        <WrestlerAvatar wrestler={w} size="sm" />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenProfile(w)}
                            className="font-display text-base font-bold text-white hover:text-[#E5A93C] truncate block text-left cursor-pointer"
                          >
                            {w.name}
                          </button>
                          <div className="text-xs text-slate-400 truncate">
                            {w.style} · {w.age}a ({COUNTRIES[w.nationality]?.flagLabel})
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <Badge tone={w.alignment === 'Face' ? 'sky' : 'red'}>
                          {w.alignment}
                        </Badge>
                        <Badge tone="neutral">{w.cardPosition}</Badge>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs">
              {numericRows.map((row) => {
                const values = wrestlers.map((w) => row.getVal(w));
                const best = row.lowerIsBetter ? Math.min(...values) : Math.max(...values);
                const allEqual = values.every((v) => v === values[0]);

                return (
                  <tr key={row.label} className="hover:bg-[#1B2230]/40">
                    <td className="py-2.5 pr-3 font-medium text-slate-300">{row.label}</td>
                    {wrestlers.map((w, idx) => {
                      const val = values[idx];
                      const isBest = !allEqual && val === best;
                      const formatted = row.format ? row.format(val) : String(val);
                      return (
                        <td
                          key={w.id}
                          className={`py-2.5 px-3 font-mono-tabular ${
                            isBest
                              ? 'text-[#E5A93C] font-extrabold'
                              : 'text-slate-200 font-semibold'
                          }`}
                        >
                          {formatted}
                          {isBest && (
                            <span className="ml-1.5 text-xs text-emerald-400 font-sans">
                              ★
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              <tr>
                <td className="py-2.5 pr-3 font-medium text-slate-300">División</td>
                {wrestlers.map((w) => (
                  <td key={w.id} className="py-2.5 px-3 text-slate-300">
                    {w.division}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-medium text-slate-300">Motivación</td>
                {wrestlers.map((w) => (
                  <td key={w.id} className="py-2.5 px-3 text-slate-300">
                    {w.motivation}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-3 font-medium text-slate-300">Contrato</td>
                {wrestlers.map((w) => (
                  <td key={w.id} className="py-2.5 px-3 font-mono-tabular text-slate-300">
                    {w.retired ? 'Leyenda' : formatContractMonthsAndWeeks(w.contractWeeks)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </Drawer>
  );
};
