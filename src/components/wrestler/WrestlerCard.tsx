import React from 'react';
import { Award, CheckSquare, ShieldAlert, Square, Star } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { formatContractMonthsAndWeeks } from '../../data/wrestlerFactory';
import { Championship, Wrestler } from '../../types/game';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { Badge, Card, Meter, TiltCard } from '../ui';
import { soundEngine } from '../../utils/audio';

export interface WrestlerCardProps {
  wrestler: Wrestler;
  heldBelts?: Championship[];
  subtitleExtra?: string;
  secondaryNote?: string;
  priceLabel?: string;
  priceValue?: string;
  shortlisted?: boolean;
  onToggleShortlist?: () => void;
  compared?: boolean;
  compareDisabled?: boolean;
  onToggleCompare?: () => void;
  onOpenProfile: () => void;
  actions?: React.ReactNode;
}

export const WrestlerCard: React.FC<WrestlerCardProps> = React.memo(({
  wrestler,
  heldBelts = [],
  subtitleExtra,
  secondaryNote,
  priceLabel,
  priceValue,
  shortlisted = false,
  onToggleShortlist,
  compared = false,
  compareDisabled = false,
  onToggleCompare,
  onOpenProfile,
  actions,
}) => {
  const ovr =
    wrestler.ovr ??
    Math.round(wrestler.skill * 0.48 + wrestler.popularity * 0.27 + wrestler.mic * 0.15 + wrestler.momentum * 0.1);
  const sat = wrestler.psychology?.careerSatisfaction ?? wrestler.morale;
  const ovrDelta = ovr - (wrestler.initialOvr ?? ovr);
  const countryFlag = COUNTRIES[wrestler.nationality]?.flagLabel ?? wrestler.nationality;

  return (
    <TiltCard>
      <Card
        className={`flex flex-col justify-between gap-3 p-4 transition-colors min-w-0 overflow-hidden ${
          compared ? 'border-[#E5A93C]/70 bg-[#1B2230]/80' : ''
        }`}
      >
      {/* Top Compact Row: Portrait + Identity + 1 Hero Figure (OVR) */}
      <div className="flex items-start gap-3 min-w-0">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onOpenProfile();
          }}
          aria-label={`Ver ficha de ${wrestler.name}`}
          className="shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
        >
          <WrestlerAvatar wrestler={wrestler} size="lg" />
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Badge tone={wrestler.alignment === 'Face' ? 'sky' : 'red'}>
                  {wrestler.alignment}
                </Badge>
                <span className="text-xs text-slate-400 truncate">
                  {countryFlag} · {wrestler.age}a
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenProfile();
                }}
                className="font-display text-lg font-bold text-white hover:text-[#E5A93C] truncate block max-w-full text-left transition-colors cursor-pointer leading-tight mt-0.5"
              >
                {wrestler.name}
              </button>
              <div className="text-xs text-slate-400 truncate">
                {wrestler.style} · {wrestler.cardPosition}
                {subtitleExtra ? ` · ${subtitleExtra}` : ''}
              </div>
            </div>

            {/* Single Protagonist Figure: OVR */}
            <div
              className="flex flex-col items-end px-2.5 py-1 rounded-lg bg-[#0B0E14] border border-[#E5A93C]/45 shrink-0"
              title={`OVR ${ovr} · POT ${wrestler.potential ?? ovr}`}
            >
              <span className="font-mono-tabular text-lg font-extrabold leading-none text-[#E5A93C]">
                {ovr}
              </span>
              <span className="text-xs text-slate-400 leading-tight mt-0.5">
                OVR
                {ovrDelta !== 0 && (
                  <span
                    className={`ml-1 font-mono-tabular font-bold ${
                      ovrDelta > 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {ovrDelta > 0 ? `+${ovrDelta}` : ovrDelta}
                  </span>
                )}
              </span>
            </div>
          </div>

          {/* Status Badges: Champion, Injury, Contract */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 min-w-0 max-w-full">
            {heldBelts.map((b) => (
              <Badge key={b.id} tone="gold" className="max-w-full min-w-0 overflow-hidden">
                <Award className="w-3 h-3 shrink-0" />
                <span className="truncate min-w-0">{b.name}</span>
              </Badge>
            ))}
            {wrestler.injuredWeeks > 0 && (
              <Badge tone="red">
                <ShieldAlert className="w-3 h-3" />
                Lesión {wrestler.injuredWeeks}s
              </Badge>
            )}
            {!wrestler.retired && wrestler.contractWeeks <= 12 && wrestler.contractWeeks > 0 && (
              <Badge tone="red">Contrato {formatContractMonthsAndWeeks(wrestler.contractWeeks)}</Badge>
            )}
            {!wrestler.retired && wrestler.contractWeeks > 12 && wrestler.contractWeeks <= 24 && (
              <Badge tone="amber">Contrato {formatContractMonthsAndWeeks(wrestler.contractWeeks)}</Badge>
            )}
            {wrestler.loanWeeksRemaining !== undefined && (
              <Badge tone="sky">Cesión {wrestler.loanWeeksRemaining}s</Badge>
            )}
            {wrestler.specialReturnWeeks !== undefined && (
              <Badge tone="gold">Leyenda {wrestler.specialReturnWeeks}s</Badge>
            )}
          </div>
        </div>
      </div>

      {/* 3 Secondary Meters: Energía, Moral, Popularidad */}
      <div className="grid grid-cols-3 gap-2.5 pt-2.5 border-t border-white/10">
        <Meter
          label="Energía"
          value={wrestler.stamina}
          tone={wrestler.stamina < 45 ? 'red' : wrestler.stamina < 70 ? 'amber' : 'emerald'}
          suffix="%"
        />
        <Meter
          label="Moral"
          value={sat}
          tone={sat < 50 ? 'red' : sat < 70 ? 'amber' : 'emerald'}
          suffix="%"
        />
        <Meter label="Pop." value={wrestler.popularity} tone="gold" />
      </div>

      {secondaryNote && (
        <div className="text-xs text-slate-400 truncate">{secondaryNote}</div>
      )}

      {/* Footer: Salary/Price + Shortlist + Compare + Primary Actions */}
      <div className="mt-auto flex flex-col gap-2 pt-2.5 border-t border-white/10">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            {onToggleShortlist && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onToggleShortlist();
                }}
                aria-label={shortlisted ? `Quitar a ${wrestler.name} de seguimiento` : `Seguir a ${wrestler.name}`}
                title={shortlisted ? 'En lista de seguimiento' : 'Añadir a lista de seguimiento'}
                className={`min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer shrink-0 ${
                  shortlisted
                    ? 'bg-[#E5A93C]/20 border-[#E5A93C]/60 text-[#E5A93C]'
                    : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <Star className={`w-4 h-4 ${shortlisted ? 'fill-[#E5A93C]' : ''}`} />
              </button>
            )}
            {onToggleCompare && (
              <button
                type="button"
                disabled={!compared && compareDisabled}
                onClick={() => {
                  soundEngine.playClick();
                  onToggleCompare();
                }}
                aria-label={compared ? `Quitar a ${wrestler.name} de comparación` : `Comparar a ${wrestler.name}`}
                title={compared ? 'Seleccionado para comparar' : 'Comparar luchadores (máx. 3)'}
                className={`min-h-[44px] px-2.5 inline-flex items-center gap-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-35 shrink-0 ${
                  compared
                    ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                    : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {compared ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">Comparar</span>
              </button>
            )}
          </div>
          <div className="min-w-0 text-right">
            <div className="text-xs text-slate-400 truncate">
              {priceLabel ?? 'Salario/sem.'}
            </div>
            <div className="font-mono-tabular text-xs font-bold text-white truncate">
              {priceValue ?? `$${wrestler.salary.toLocaleString('es-ES')}`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap justify-between">
          {actions}
        </div>
      </div>
      </Card>
    </TiltCard>
  );
});
WrestlerCard.displayName = 'WrestlerCard';
