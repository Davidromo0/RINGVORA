import React from 'react';
import { BookOpen, ChevronDown, ChevronUp, TrendingUp } from '../ui/icons';
import { findMainEventIndex } from '../../engine/showPresentation';
import { buildPreMatchPreview } from '../../engine/simulator';
import { CareerState, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { isSlotReady } from './carteleraHelpers';

interface PreShowSummaryPanelProps {
  state: CareerState;
  getWrestler: (id: string | null | undefined) => Wrestler | undefined;
  isOpen: boolean;
  onToggle: () => void;
  onOpenProfile: (wrestler: Wrestler) => void;
  onOpenChampionship?: (championshipId: string) => void;
}

export const PreShowSummaryPanel: React.FC<PreShowSummaryPanelProps> = ({
  state,
  getWrestler,
  isOpen,
  onToggle,
  onOpenProfile,
  onOpenChampionship,
}) => {
  const mainEventIdx = findMainEventIndex(state.booking);
  const readySummaries = state.booking
    .map((s, idx) => {
      const pts = [s.wrestlerAId, s.wrestlerBId, s.wrestlerCId, s.wrestlerDId]
        .map((id) => getWrestler(id))
        .filter((w): w is Wrestler => Boolean(w));
      if (!isSlotReady(s, getWrestler)) return null;
      const isME = idx === mainEventIdx;
      const preview = buildPreMatchPreview({
        state,
        slot: s,
        participants: pts,
        isMainEvent: isME,
      });
      const belt = s.championshipId
        ? state.championships.find((c) => c.id === s.championshipId)
        : undefined;
      return { slot: s, pts, preview, belt, isME };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  if (readySummaries.length === 0) return null;

  const avgInterest = Math.round(
    readySummaries.reduce((acc, item) => acc + item.preview.crowdInterest, 0) /
      readySummaries.length
  );

  return (
    <div className="rounded-2xl bg-[#141923] border border-[#E5A93C]/30 overflow-hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => {
          soundEngine.playClick();
          onToggle();
        }}
        className="w-full min-h-[56px] px-5 py-3.5 bg-[#0B0E14]/55 flex flex-wrap items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#0B0E14]/80 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <TrendingUp className="w-4 h-4 text-[#E5A93C] shrink-0" />
          <div className="min-w-0">
            <div className="text-sm font-bold text-white">
              Resumen Pre-Show · Interés del Público y Storytelling
            </div>
            <div className="text-xs text-slate-400">
              Vista previa antes de emitir · {readySummaries.length} espacios confirmados
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <div className="text-xs text-slate-400">Interés Promedio Arena</div>
            <div
              className={`font-mono-tabular text-base font-extrabold ${
                avgInterest >= 75
                  ? 'text-emerald-400'
                  : avgInterest >= 58
                  ? 'text-[#E5A93C]'
                  : 'text-slate-300'
              }`}
            >
              {avgInterest}%
            </div>
          </div>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </div>
      </button>

      {isOpen && (
        <div className="p-4 sm:p-5 grid md:grid-cols-2 gap-3 border-t border-white/10">
          {readySummaries.map(({ slot: s, pts, preview, belt, isME }) => (
            <div
              key={s.slotIndex}
              className={`p-3.5 rounded-xl bg-[#0B0E14]/80 border space-y-2 ${
                isME ? 'border-[#E5A93C]/45' : 'border-white/10'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#E5A93C] flex flex-wrap items-center gap-1">
                    <span>{s.slotLabel}</span>
                    {belt && (
                      <>
                        <span>·</span>
                        {onOpenChampionship ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onOpenChampionship(belt.id);
                            }}
                            className="hover:underline cursor-pointer text-left"
                          >
                            {belt.name}
                          </button>
                        ) : (
                          <span>{belt.name}</span>
                        )}
                      </>
                    )}
                  </div>
                  <div className="text-xs font-bold text-white mt-0.5 flex flex-wrap items-center gap-1">
                    {s.category === 'segmento' && (
                      <span className="text-sky-300">{s.promoType}:</span>
                    )}
                    {pts.map((p, idx) => (
                      <React.Fragment key={p.id}>
                        {idx > 0 && (
                          <span className="text-slate-400">
                            {s.category === 'segmento' ? '&' : 'vs.'}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenProfile(p);
                          }}
                          className="hover:text-[#E5A93C] hover:underline cursor-pointer text-left"
                        >
                          {p.name}
                        </button>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono-tabular text-xs font-extrabold text-[#E5A93C]">
                    {preview.crowdInterest}% · {preview.estimatedStars.toFixed(1)}★
                  </div>
                  <div className="text-xs text-slate-400">{preview.interestLabel}</div>
                </div>
              </div>

              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    preview.crowdInterest >= 80
                      ? 'bg-emerald-400'
                      : preview.crowdInterest >= 60
                      ? 'bg-[#E5A93C]'
                      : 'bg-sky-400'
                  }`}
                  style={{ width: `${preview.crowdInterest}%` }}
                />
              </div>

              <p className="text-xs text-slate-300 leading-relaxed flex items-start gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                <span>{preview.storytellingComment}</span>
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
