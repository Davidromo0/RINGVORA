import React, { useMemo } from 'react';
import { Award, Check, Flame, Mic, Sparkles, Star, Swords } from '../ui/icons';
import {
  buildPreMatchPreview,
  estimateBookingCost,
  estimateExpectedRevenue,
  findRivalryBetween,
  isTagMatchType,
  segmentNeedsTwoWrestlers,
} from '../../engine/simulator';
import { BookingSlot, CareerState, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { Badge, Drawer, Meter } from '../ui';
import { WrestlerAvatar } from '../WrestlerAvatar';

interface AutoBookPreviewDrawerProps {
  state: CareerState;
  previewSlots: BookingSlot[];
  onApply: () => void;
  onClose: () => void;
}

export const AutoBookPreviewDrawer: React.FC<AutoBookPreviewDrawerProps> = ({
  state,
  previewSlots,
  onApply,
  onClose,
}) => {
  const previewState: CareerState = useMemo(
    () => ({
      ...state,
      booking: previewSlots,
    }),
    [state, previewSlots]
  );

  const estimatedCost = useMemo(() => estimateBookingCost(previewState), [previewState]);
  const expectedRevenue = useMemo(() => estimateExpectedRevenue(previewState), [previewState]);
  const expectedProfit = expectedRevenue - estimatedCost;

  const slotItems = useMemo(() => {
    const getW = (id: string | null | undefined): Wrestler | undefined =>
      state.roster.find((w) => w.id === id);

    return previewSlots.map((slot) => {
      const participants = [slot.wrestlerAId, slot.wrestlerBId, slot.wrestlerCId, slot.wrestlerDId]
        .map((id) => getW(id))
        .filter((w): w is Wrestler => Boolean(w));
      const isME = slot.slotIndex === previewSlots.length - 1;
      const ready =
        slot.category === 'segmento'
          ? segmentNeedsTwoWrestlers(slot.promoType)
            ? participants.length >= 2
            : participants.length >= 1
          : isTagMatchType(slot.matchType) || slot.matchType === 'Fatal 4-Way'
          ? participants.length >= 4
          : slot.matchType === 'Triple Amenaza'
          ? participants.length >= 3
          : participants.length >= 2;
      const preview = ready
        ? buildPreMatchPreview({ state: previewState, slot, participants, isMainEvent: isME })
        : null;
      const belt = slot.championshipId
        ? state.championships.find((c) => c.id === slot.championshipId)
        : undefined;
      const rivalry =
        participants[0] && participants[1]
          ? findRivalryBetween(state.rivalries, participants[0].id, participants[1].id)
          : undefined;
      return { slot, participants, isME, ready, preview, belt, rivalry };
    });
  }, [previewSlots, previewState, state.championships, state.rivalries, state.roster]);

  const estimatedShowStars = useMemo(() => {
    let weightedSum = 0;
    let totalWeight = 0;
    for (const item of slotItems) {
      if (!item.preview) continue;
      const weight = item.isME ? 1.45 : item.slot.category === 'combate' ? 1.0 : 0.65;
      weightedSum += item.preview.estimatedStars * weight;
      totalWeight += weight;
    }
    if (totalWeight === 0) return 0;
    return Number((weightedSum / totalWeight).toFixed(2));
  }, [slotItems]);

  const readyCount = slotItems.filter((s) => s.ready).length;

  return (
    <Drawer
      onClose={onClose}
      size="lg"
      title="Vista previa · Auto-reservar cartelera"
      subtitle={`Propuesta automática optimizada para la Semana ${state.week} · ${readyCount} de ${previewSlots.length} espacios`}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-400">
            Podrás editar, mover o cambiar cualquier luchador después de aplicarla.
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="px-4 min-h-[44px] rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playSignContract();
                onApply();
              }}
              className="px-5 min-h-[44px] rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Aplicar cartelera
            </button>
          </div>
        </div>
      }
    >
      {/* Estimated Scoreboard Summary */}
      <div className="rounded-2xl bg-[#0B0E14] border border-[#E5A93C]/40 p-4 space-y-3">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 items-start">
          <div className="min-w-0">
            <div className="text-xs text-slate-400">Calidad Estimada</div>
            <div className="font-mono-tabular text-2xl font-extrabold text-[#E5A93C] flex items-center gap-1.5 mt-0.5">
              <Star className="w-5 h-5 fill-[#E5A93C] text-[#E5A93C] shrink-0" />
              {estimatedShowStars.toFixed(2)}★
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-400">Espacios Listos</div>
            <div className="font-mono-tabular text-xl font-bold text-white mt-0.5">
              {readyCount} / {previewSlots.length}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-400">Ingreso / Costo</div>
            <div className="font-mono-tabular text-xs sm:text-sm font-bold mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="text-emerald-400">+${expectedRevenue.toLocaleString('es-ES')}</span>
              <span className="text-slate-500">/</span>
              <span className="text-slate-200">-${estimatedCost.toLocaleString('es-ES')}</span>
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-400">Balance Esperado</div>
            <div
              className={`font-mono-tabular text-lg font-bold mt-0.5 ${
                expectedProfit >= 0 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {expectedProfit >= 0 ? '+' : '-'}${Math.abs(expectedProfit).toLocaleString('es-ES')}
            </div>
          </div>
        </div>
        <Meter
          label="Potencial del Show"
          value={Math.min(100, Math.round((estimatedShowStars / 5) * 100))}
          tone={estimatedShowStars >= 3.8 ? 'emerald' : estimatedShowStars >= 3.0 ? 'gold' : 'sky'}
          size="sm"
        />
      </div>

      {/* Previewed Slots List */}
      <div className="space-y-2.5">
        {slotItems.map(({ slot, participants, isME, preview, belt, rivalry }) => (
          <div
            key={slot.slotIndex}
            className={`p-3.5 rounded-xl border ${
              isME ? 'bg-[#1B2230]/80 border-[#E5A93C]/50' : 'bg-[#0B0E14]/90 border-white/10'
            } space-y-2`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="font-mono-tabular text-xs font-bold text-[#E5A93C]">
                  {String(slot.slotIndex + 1).padStart(2, '0')}
                </span>
                <span className="font-display text-lg font-bold text-white truncate">
                  {slot.slotLabel}
                </span>
                <Badge tone={slot.category === 'combate' ? 'gold' : 'sky'}>
                  {slot.category === 'combate' ? (
                    <Swords className="w-3 h-3" />
                  ) : (
                    <Mic className="w-3 h-3" />
                  )}
                  {slot.category === 'combate' ? slot.matchType : slot.promoType}
                </Badge>
                {belt && (
                  <Badge tone="gold">
                    <Award className="w-3 h-3" />
                    {belt.name}
                  </Badge>
                )}
                {rivalry && (
                  <Badge tone="red">
                    <Flame className="w-3 h-3" />
                    Rivalidad {rivalry.heat}%
                  </Badge>
                )}
              </div>

              {preview && (
                <div className="flex items-center gap-2 font-mono-tabular text-xs font-bold text-[#E5A93C] shrink-0">
                  <span>~{preview.estimatedStars.toFixed(1)}★</span>
                  <span className="text-slate-400 font-normal">({preview.crowdInterest}%)</span>
                </div>
              )}
            </div>

            {participants.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {participants.map((p, idx) => (
                  <React.Fragment key={p.id}>
                    {idx > 0 && (
                      <span className="text-xs font-bold text-slate-500">
                        {slot.category === 'combate' ? 'vs.' : '&'}
                      </span>
                    )}
                    <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#141923] border border-white/10">
                      <WrestlerAvatar wrestler={p} size="sm" />
                      <span className="text-xs font-semibold text-white">{p.name}</span>
                      <span className="font-mono-tabular text-xs text-[#E5A93C]">
                        {p.ovr}
                      </span>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Espacio libre disponible para ajuste manual
              </div>
            )}
          </div>
        ))}
      </div>
    </Drawer>
  );
};
