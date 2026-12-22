import React from 'react';
import {
  Award,
  BookOpen,
  Flame,
  Mic,
  Pencil,
  Star,
  Swords,
  TrendingUp,
  X,
} from '../ui/icons';
import { SPONSOR_BRANDS } from '../../data/brands';
import { evaluateFactionMatchImpact } from '../../engine/factionsSystem';
import { buildPreMatchPreview, SEGMENT_TYPES } from '../../engine/simulator';
import { BookingSlot, Championship, Rivalry, Wrestler } from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { soundEngine } from '../../utils/audio';
import { Badge } from '../ui';
import { SummaryFighterTile } from './FighterSlotTiles';

interface BookingSlotCollapsedProps {
  slot: BookingSlot;
  wA?: Wrestler;
  wB?: Wrestler;
  wC?: Wrestler;
  wD?: Wrestler;
  participants: Wrestler[];
  isMainEvent: boolean;
  isExtraSlot: boolean;
  isTagMatch: boolean;
  isTripleThreat: boolean;
  isFourWaySingles: boolean;
  needsTwo: boolean;
  hasInjured: boolean;
  lowStamina: boolean;
  recentRepeat: boolean;
  selectedTitle?: Championship;
  contenderTitle?: Championship;
  divisionTargetBelt?: Championship;
  ineligibleParticipants: Wrestler[];
  rivalry?: Rivalry;
  compat: { compatible: boolean; bonus: number; reason: string } | null;
  stipCost: number;
  matchPreview: ReturnType<typeof buildPreMatchPreview> | null;
  factionImpact: ReturnType<typeof evaluateFactionMatchImpact> | null;
  previewStars: number | null;
  matchingArcChips?: string[];
  isDropTarget: boolean;
  dragHandlers: React.HTMLAttributes<HTMLDivElement>;
  reorderControls: React.ReactNode;
  onEdit: () => void;
  onRemove: () => void;
  onOpenProfile: (wrestler: Wrestler) => void;
  onOpenChampionship?: (championshipId: string) => void;
}

export const BookingSlotCollapsed: React.FC<BookingSlotCollapsedProps> = ({
  slot,
  wA,
  wB,
  wC,
  wD,
  participants,
  isMainEvent,
  isExtraSlot,
  isTagMatch,
  isTripleThreat,
  isFourWaySingles,
  needsTwo,
  hasInjured,
  lowStamina,
  recentRepeat,
  selectedTitle,
  contenderTitle,
  divisionTargetBelt,
  ineligibleParticipants,
  rivalry,
  compat,
  stipCost,
  matchPreview,
  factionImpact,
  previewStars,
  matchingArcChips = [],
  isDropTarget,
  dragHandlers,
  reorderControls,
  onEdit,
  onRemove,
  onOpenProfile,
  onOpenChampionship,
}) => {
  const segInfo = SEGMENT_TYPES.find((s) => s.type === slot.promoType);
  const eventTypeLabel = slot.category === 'combate' ? slot.matchType : slot.promoType;

  return (
    <div
      {...dragHandlers}
      className={`rounded-2xl bg-[#141923] border transition-all duration-150 p-4 sm:p-5 ${
        isDropTarget
          ? 'border-[#E5A93C] ring-2 ring-[#E5A93C]/40'
          : isMainEvent
          ? 'border-[#E5A93C]/55 bg-gradient-to-br from-[#191E2A] via-[#141923] to-[#11151E]'
          : 'border-white/10 hover:border-[#E5A93C]/40'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
          {reorderControls}
          <span className="font-mono-tabular text-xs font-bold text-[#E5A93C]">
            {String(slot.slotIndex + 1).padStart(2, '0')}
          </span>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
            {slot.slotLabel}
          </h3>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
            {slot.category === 'combate' ? (
              <Swords className="w-3.5 h-3.5 text-[#E5A93C]" />
            ) : (
              <Mic className="w-3.5 h-3.5 text-sky-400" />
            )}
            {eventTypeLabel}
          </span>
          {hasInjured && <Badge tone="red">Lesionado</Badge>}
          {lowStamina && <Badge tone="amber">Fatiga</Badge>}
          {recentRepeat && <Badge tone="amber">Repetido</Badge>}
          {matchingArcChips.map((chip) => (
            <Badge key={chip} tone="gold" icon={<BookOpen className="w-3 h-3" />}>
              {chip}
            </Badge>
          ))}
          {selectedTitle &&
            (onOpenChampionship ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenChampionship(selectedTitle.id);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5A93C] hover:underline cursor-pointer"
              >
                <img
                  src={assetUrl(selectedTitle.imageUrl)}
                  alt={selectedTitle.name}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 rounded object-cover border border-[#E5A93C]/40"
                />
                {selectedTitle.name}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5A93C]">
                <img
                  src={assetUrl(selectedTitle.imageUrl)}
                  alt={selectedTitle.name}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 rounded object-cover border border-[#E5A93C]/40"
                />
                {selectedTitle.name}
              </span>
            ))}
          {contenderTitle &&
            (onOpenChampionship ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenChampionship(contenderTitle.id);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-[#E5A93C] hover:underline cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                Aspirante #1 · {contenderTitle.name}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300">
                <Award className="w-3.5 h-3.5" />
                Aspirante #1 · {contenderTitle.name}
              </span>
            ))}
          {rivalry && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
              <Flame className="w-3.5 h-3.5 text-[#DC2626]" />
              Rivalidad {rivalry.heat}%
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {previewStars !== null && (
            <span
              title="Calidad estimada del combate/segmento"
              className="inline-flex items-center gap-1 text-xs font-mono-tabular font-bold text-[#E5A93C] mr-1"
            >
              <Star className="w-3.5 h-3.5 fill-[#E5A93C] text-[#E5A93C]" />
              ~{previewStars.toFixed(1)}★
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onEdit();
            }}
            className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 hover:border-[#E5A93C]/60 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 text-[#E5A93C]" />
            Editar
          </button>
          {isExtraSlot && (
            <button
              type="button"
              title="Quitar espacio extra"
              onClick={() => {
                soundEngine.playClick();
                onRemove();
              }}
              className="min-w-[44px] min-h-[44px] p-2 rounded-lg bg-[#0B0E14] border border-white/10 text-slate-400 hover:text-red-400 hover:border-red-500/30 inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {slot.category === 'combate' && isTagMatch && wA && wB && wC && wD ? (
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <SummaryFighterTile wrestler={wA} compact onOpenProfile={onOpenProfile} />
            <SummaryFighterTile wrestler={wC} compact onOpenProfile={onOpenProfile} />
          </div>
          <div className="flex items-center justify-center">
            <span className="font-display text-lg font-black text-[#E5A93C] tracking-wider px-2">
              VS
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <SummaryFighterTile wrestler={wB} compact onOpenProfile={onOpenProfile} />
            <SummaryFighterTile wrestler={wD} compact onOpenProfile={onOpenProfile} />
          </div>
        </div>
      ) : slot.category === 'combate' && (isTripleThreat || isFourWaySingles) ? (
        <div
          className={`grid gap-2.5 ${
            isFourWaySingles
              ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
              : 'grid-cols-1 md:grid-cols-3'
          }`}
        >
          {participants.map((p) => (
            <SummaryFighterTile
              key={p.id}
              wrestler={p}
              compact={isFourWaySingles}
              onOpenProfile={onOpenProfile}
            />
          ))}
        </div>
      ) : needsTwo && wA && wB ? (
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-3">
          <SummaryFighterTile wrestler={wA} onOpenProfile={onOpenProfile} />
          <div className="flex flex-col items-center justify-center px-2">
            <span className="font-display text-xl font-black text-[#E5A93C] tracking-wider">
              VS
            </span>
          </div>
          <SummaryFighterTile wrestler={wB} onOpenProfile={onOpenProfile} />
        </div>
      ) : wA ? (
        <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-3">
          <SummaryFighterTile wrestler={wA} onOpenProfile={onOpenProfile} />
          <div className="p-3 rounded-xl bg-[#0B0E14]/70 border border-white/10 text-xs text-slate-300 leading-relaxed">
            <div className="font-semibold text-[#E5A93C] mb-0.5">{slot.promoType}</div>
            {slot.promoType === 'Activación de Marca'
              ? (
                  SPONSOR_BRANDS.find((sp) => sp.id === slot.sponsorId) ?? SPONSOR_BRANDS[0]
                ).description
              : segInfo?.hint}
          </div>
        </div>
      ) : null}

      {matchPreview && (
        <div className="mt-3 pt-2.5 border-t border-white/10 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <TrendingUp className="w-3.5 h-3.5 text-[#E5A93C]" />
              Interés del Público:{' '}
              <span className="font-mono-tabular text-[#E5A93C]">
                {matchPreview.crowdInterest}%
              </span>
              <span className="text-slate-400 font-normal">· {matchPreview.interestLabel}</span>
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed flex items-start gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
            <span>{matchPreview.storytellingComment}</span>
          </p>
          {factionImpact?.factionNote && (
            <div className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 font-medium">
              {factionImpact.factionNote}
            </div>
          )}
        </div>
      )}

      {(ineligibleParticipants.length > 0 || lowStamina || compat?.compatible || stipCost > 0) && (
        <div className="mt-2.5 pt-2 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
          {compat?.compatible && (
            <span className="text-emerald-400">Química: {compat.reason}</span>
          )}
          {ineligibleParticipants.length > 0 && divisionTargetBelt && (
            <span className="text-red-400 font-semibold">
              División incompatible con {divisionTargetBelt.name}:{' '}
              {ineligibleParticipants.map((w) => w.name).join(', ')}
            </span>
          )}
          {lowStamina && (
            <span className="text-red-400">Energía baja (&lt;45%): riesgo de lesión</span>
          )}
          {stipCost > 0 && (
            <span className="font-mono-tabular">
              Costo estipulación: -${stipCost.toLocaleString('es-ES')}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
