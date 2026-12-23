import React, { useEffect, useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, GripVertical, Plus, Trophy } from './ui/icons';
import { useI18n } from '../i18n';
import { getActiveShowEventContext } from '../engine/specialEvents';
import { evaluateFactionMatchImpact } from '../engine/factionsSystem';
import {
  areWrestlersCompatible,
  buildPreMatchPreview,
  estimateBookingCost,
  estimateExpectedRevenue,
  findRivalryBetween,
  getPairKey,
  getStipulationCost,
  isFourWayMatchType,
  isTagMatchType,
  isTripleMatchType,
  isWrestlerEligibleForChampionship,
  segmentNeedsTwoWrestlers,
} from '../engine/simulator';
import { findMainEventIndex } from '../engine/showPresentation';
import { getArcProgressChip, slotMatchesStoryArc } from '../engine/storyArcs';
import { BookingSlot, CareerState, SlotCategory, StoryArcTemplateId, Wrestler } from '../types/game';
import { soundEngine } from '../utils/audio';
import { GmOfficeTab } from './GmOfficeModal';
import { WrestlerPickerModal } from './WrestlerPickerModal';
import { BookingSlotCollapsed } from './cartelera/BookingSlotCollapsed';
import { BookingSlotExpanded } from './cartelera/BookingSlotExpanded';
import {
  estimateSlotRatingPreview,
  FighterRole,
  isSlotReady,
} from './cartelera/carteleraHelpers';
import { CarteleraHeaderAndForecast } from './cartelera/CarteleraHeaderAndForecast';
import { PreShowSummaryPanel } from './cartelera/PreShowSummaryPanel';
import { StoryArcAndPressPanel } from './cartelera/StoryArcAndPressPanel';

interface CarteleraViewProps {
  state: CareerState;
  onUpdateSlot: (slotIndex: number, patch: Partial<BookingSlot>) => void;
  onAddSlot: (category: SlotCategory) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onReorderSlots?: (fromIndex: number, toIndex: number) => void;
  onApplyBookedSlots?: (slots: BookingSlot[]) => void;
  onAutoBook: () => void;
  onClearBooking: () => void;
  onResolveDynamicEvent: (optionId: string) => void;
  onDismissAlert: (alertId: string) => void;
  onOpenProfile: (wrestler: Wrestler) => void;
  onOpenLeague?: (leagueId: string) => void;
  onOpenChampionship?: (championshipId: string) => void;
  onOpenGmOffice?: (tab?: GmOfficeTab) => void;
  onStartStoryArc?: (
    templateId: StoryArcTemplateId,
    wrestlerAId: string,
    wrestlerBId: string,
    factionId?: string | null
  ) => void;
  onCancelStoryArc?: (arcId: string) => void;
  onResolveStoryArcDecision?: (arcId: string, optionId: string) => void;
  onResolvePpvPressConference?: (optionId: string) => void;
  onResolvePpvPrepActivity?: (activityId: string, optionId: string) => void;
  onOpenSpecialEvents?: () => void;
  onOpenTournaments?: () => void;
}

export const CarteleraView: React.FC<CarteleraViewProps> = ({
  state,
  onUpdateSlot,
  onAddSlot,
  onRemoveSlot,
  onReorderSlots,
  onApplyBookedSlots,
  onAutoBook,
  onClearBooking,
  onResolveDynamicEvent,
  onDismissAlert,
  onOpenProfile,
  onOpenLeague,
  onOpenChampionship,
  onOpenGmOffice,
  onStartStoryArc,
  onCancelStoryArc,
  onResolveStoryArcDecision,
  onResolvePpvPressConference,
  onResolvePpvPrepActivity,
  onOpenSpecialEvents,
  onOpenTournaments,
}) => {
  const { t } = useI18n();
  const activeTournamentsCount = (state.tournaments ?? []).filter(
    (tr) => tr.status === 'activo'
  ).length;
  const specialAlertsCount =
    (state.activeTour?.active ? 1 : 0) +
    (state.pendingTitleShots ?? []).filter((s) => s.status === 'disponible').length +
    (state.specialEventsCalendar ?? []).filter((e) => e.status === 'programado' && e.week >= state.week).length;
  const [pickerTarget, setPickerTarget] = useState<{
    slotIndex: number;
    role: FighterRole;
  } | null>(null);
  const [showPreShowSummary, setShowPreShowSummary] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  useEffect(() => {
    setShowPreShowSummary(false);
  }, [state.week]);

  const isPPV = getActiveShowEventContext(state).isPPV;
  const baseSlotCount = isPPV ? 8 : 6;
  const maxSlotCount = isPPV ? 10 : 8;
  const injuredWrestlers = state.roster.filter((w) => w.injuredWeeks > 0);
  const estimatedCost = estimateBookingCost(state);
  const expectedRevenue = estimateExpectedRevenue(state);
  const expectedProfit = expectedRevenue - estimatedCost;

  const collabLeague = state.activeCollabLeagueId
    ? state.leagues.find((l) => l.id === state.activeCollabLeagueId)
    : undefined;

  const getWrestler = (id: string | null | undefined): Wrestler | undefined =>
    state.roster.find((w) => w.id === id);

  const bookedValidCount = state.booking.filter((s) => isSlotReady(s, getWrestler)).length;
  const savedCount = state.booking.filter((s) => Boolean(s.saved) && isSlotReady(s, getWrestler)).length;
  const hasUnsavedReady = state.booking.some((s) => !s.saved && isSlotReady(s, getWrestler));
  const hasAnySaved = savedCount > 0;
  const completionPct =
    state.booking.length > 0 ? Math.round((bookedValidCount / state.booking.length) * 100) : 0;

  const fundraisingCount = state.booking.filter(
    (s) => s.category === 'segmento' && s.promoType === 'Recaudar Fondos / Firmas VIP'
  ).length;
  const fundraisingSpamRisk =
    fundraisingCount > 1 || (fundraisingCount >= 1 && (state.consecutiveFundraisingWeeks ?? 0) >= 1);

  const mainTitle = state.championships[0];
  const mainChamp = mainTitle?.holderId ? getWrestler(mainTitle.holderId) : undefined;

  const matchBookedIds = new Set<string>();
  state.booking.forEach((s) => {
    if (s.category === 'combate') {
      if (s.wrestlerAId) matchBookedIds.add(s.wrestlerAId);
      if (s.wrestlerBId) matchBookedIds.add(s.wrestlerBId);
      if (s.wrestlerCId) matchBookedIds.add(s.wrestlerCId);
      if (s.wrestlerDId) matchBookedIds.add(s.wrestlerDId);
    }
  });

  let showStarsWeightedSum = 0;
  let showStarsWeight = 0;
  const bookedFatiguedNames: string[] = [];
  const bookedInjuredNames: string[] = [];
  let repeatedMatchCount = 0;

  const mainEventIdx = findMainEventIndex(state.booking);
  let sponsorActivationSeq = 0;
  const sponsorActivationOrderBySlot = new Map<number, number>();
  state.booking.forEach((s, idx) => {
    if (s.category === 'segmento' && s.promoType === 'Activación de Marca') {
      sponsorActivationSeq += 1;
      sponsorActivationOrderBySlot.set(s.slotIndex, sponsorActivationSeq);
    }
    const pts = [s.wrestlerAId, s.wrestlerBId, s.wrestlerCId, s.wrestlerDId]
      .map((id) => getWrestler(id))
      .filter((w): w is Wrestler => Boolean(w));
    pts.forEach((w) => {
      if (w.injuredWeeks > 0 && !bookedInjuredNames.includes(w.name)) {
        bookedInjuredNames.push(w.name);
      }
      if (s.category === 'combate' && w.stamina < 45 && !bookedFatiguedNames.includes(w.name)) {
        bookedFatiguedNames.push(w.name);
      }
    });
    if (s.category === 'combate' && pts[0] && pts[1]) {
      const pk = getPairKey(pts[0].id, pts[1].id);
      if ((state.recentPairWeeks?.[pk] ?? []).some((wk) => state.week - wk <= 2)) {
        repeatedMatchCount += 1;
      }
    }
    if (isSlotReady(s, getWrestler)) {
      const isME = idx === mainEventIdx;
      const pv = buildPreMatchPreview({ state, slot: s, participants: pts, isMainEvent: isME });
      const weight = isME ? 1.45 : s.category === 'combate' ? 1.0 : 0.65;
      showStarsWeightedSum += pv.estimatedStars * weight;
      showStarsWeight += weight;
    }
  });

  const liveEstimatedShowStars =
    showStarsWeight > 0 ? Number((showStarsWeightedSum / showStarsWeight).toFixed(2)) : 0;

  const bookedTitleIds = new Set(
    state.booking.map((s) => s.championshipId).filter((id): id is string => Boolean(id))
  );
  const undefendedTitles = state.championships.filter((c) => {
    if (bookedTitleIds.has(c.id)) return false;
    const holder = c.holderId ? getWrestler(c.holderId) : undefined;
    if (holder && holder.injuredWeeks > 0) return false;
    return isPPV || state.week - (c.lastDefendedWeek ?? c.wonWeek) >= 2;
  });

  const activePickerSlot =
    pickerTarget !== null
      ? state.booking.find((s) => s.slotIndex === pickerTarget.slotIndex)
      : undefined;

  const disabledForPicker = new Set<string>();
  if (activePickerSlot && pickerTarget) {
    (['wrestlerAId', 'wrestlerBId', 'wrestlerCId', 'wrestlerDId'] as const).forEach((k) => {
      if (activePickerSlot[k] && pickerTarget.role !== k) disabledForPicker.add(activePickerSlot[k]!);
    });
    if (activePickerSlot.category === 'combate') {
      matchBookedIds.forEach((id) => {
        if (activePickerSlot[pickerTarget.role] !== id) disabledForPicker.add(id);
      });
    }
  }

  const opponentForPicker =
    activePickerSlot && pickerTarget
      ? pickerTarget.role === 'wrestlerBId' || pickerTarget.role === 'wrestlerDId'
        ? getWrestler(activePickerSlot.wrestlerAId)
        : pickerTarget.role === 'wrestlerAId' || pickerTarget.role === 'wrestlerCId'
        ? getWrestler(activePickerSlot.wrestlerBId)
        : getWrestler(activePickerSlot.wrestlerAId)
      : undefined;

  const handlePickFighter = (slotIndex: number, role: FighterRole) => {
    setPickerTarget({ slotIndex, role });
  };

  return (
    <div className="rs-land-compact-stack space-y-6">
      <CarteleraHeaderAndForecast
        state={state}
        isPPV={isPPV}
        hasAnySaved={hasAnySaved}
        hasUnsavedReady={hasUnsavedReady}
        bookedValidCount={bookedValidCount}
        savedCount={savedCount}
        completionPct={completionPct}
        expectedRevenue={expectedRevenue}
        estimatedCost={estimatedCost}
        expectedProfit={expectedProfit}
        liveEstimatedShowStars={liveEstimatedShowStars}
        mainTitle={mainTitle}
        mainChamp={mainChamp}
        collabLeague={collabLeague}
        bookedInjuredNames={bookedInjuredNames}
        bookedFatiguedNames={bookedFatiguedNames}
        repeatedMatchCount={repeatedMatchCount}
        undefendedTitles={undefendedTitles}
        injuredWrestlers={injuredWrestlers}
        fundraisingSpamRisk={fundraisingSpamRisk}
        fundraisingCount={fundraisingCount}
        onExpandAll={() =>
          state.booking.forEach((s) => {
            if (s.saved) onUpdateSlot(s.slotIndex, { saved: false });
          })
        }
        onSaveReady={() =>
          state.booking.forEach((s) => {
            if (!s.saved && isSlotReady(s, getWrestler)) onUpdateSlot(s.slotIndex, { saved: true });
          })
        }
        onClearBooking={onClearBooking}
        onTriggerAutoBook={onAutoBook}
        onResolveDynamicEvent={onResolveDynamicEvent}
        onDismissAlert={onDismissAlert}
        onOpenProfile={onOpenProfile}
        onOpenLeague={onOpenLeague}
        onOpenChampionship={onOpenChampionship}
        onOpenGmOffice={onOpenGmOffice}
        onOpenSpecialEvents={onOpenSpecialEvents}
      />

      {(onOpenSpecialEvents || onOpenTournaments) && (
        <div className="flex flex-wrap items-center justify-end gap-2 -mt-1">
          {onOpenSpecialEvents && (
            <button
              type="button"
              data-testid="open-special-events-btn"
              onClick={() => {
                soundEngine.playClick();
                onOpenSpecialEvents();
              }}
              className="min-h-[36px] px-3 rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-white/15 hover:border-[#E5A93C]/45 text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span>Eventos y Giras</span>
              {specialAlertsCount > 0 && (
                <span className="font-mono-tabular text-[#E5A93C]">{specialAlertsCount}</span>
              )}
            </button>
          )}
          {onOpenTournaments && (
            <button
              type="button"
              data-testid="open-tournaments-btn"
              onClick={() => {
                soundEngine.playClick();
                onOpenTournaments();
              }}
              className="min-h-[36px] px-3 rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-[#E5A93C]/35 text-xs font-semibold text-[#E5A93C] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>{t('tournaments.openBtn')}</span>
              {activeTournamentsCount > 0 && (
                <span className="font-mono-tabular">{activeTournamentsCount}</span>
              )}
            </button>
          )}
        </div>
      )}

      {onStartStoryArc && onCancelStoryArc && onResolveStoryArcDecision && onResolvePpvPressConference && (
        <StoryArcAndPressPanel
          state={state}
          onStartStoryArc={onStartStoryArc}
          onCancelStoryArc={onCancelStoryArc}
          onResolveStoryArcDecision={onResolveStoryArcDecision}
          onResolvePpvPressConference={onResolvePpvPressConference}
          onResolvePpvPrepActivity={onResolvePpvPrepActivity}
        />
      )}

      {bookedValidCount > 0 && (
        <PreShowSummaryPanel
          state={state}
          getWrestler={getWrestler}
          isOpen={showPreShowSummary}
          onToggle={() => setShowPreShowSummary((v) => !v)}
          onOpenProfile={onOpenProfile}
          onOpenChampionship={onOpenChampionship}
        />
      )}

      <div className="space-y-4">
        {state.booking.map((slot, slotArrayIdx) => {
          const wA = getWrestler(slot.wrestlerAId);
          const wB = getWrestler(slot.wrestlerBId);
          const wC = getWrestler(slot.wrestlerCId);
          const wD = getWrestler(slot.wrestlerDId);
          const participants = [wA, wB, wC, wD].filter((w): w is Wrestler => Boolean(w));
          const isMainEvent = slotArrayIdx === mainEventIdx;
          const isExtraSlot = slot.slotIndex >= baseSlotCount;
          const isTagMatch = slot.category === 'combate' && isTagMatchType(slot.matchType);
          const isTripleThreat = slot.category === 'combate' && isTripleMatchType(slot.matchType);
          const isFourWaySingles = slot.category === 'combate' && isFourWayMatchType(slot.matchType);
          const needsTwo = slot.category === 'combate' || segmentNeedsTwoWrestlers(slot.promoType);
          const rivalry = wA && wB ? findRivalryBetween(state.rivalries, wA.id, wB.id) : undefined;
          const compat = wA && wB && needsTwo ? areWrestlersCompatible(wA, wB) : null;
          const encounters =
            wA && wB && needsTwo ? state.pairEncounters[getPairKey(wA.id, wB.id)] ?? 0 : 0;
          const lowStamina =
            slot.category === 'combate' && participants.some((w) => w.stamina < 45);
          const hasInjured = participants.some((w) => w.injuredWeeks > 0);
          const recentRepeat =
            slot.category === 'combate' &&
            Boolean(wA && wB) &&
            (state.recentPairWeeks?.[getPairKey(wA!.id, wB!.id)] ?? []).some(
              (wk) => state.week - wk <= 2
            );
          const stipCost = slot.category === 'combate' ? getStipulationCost(slot.matchType) : 0;
          const selectedTitle = slot.championshipId
            ? state.championships.find((c) => c.id === slot.championshipId)
            : undefined;
          const contenderTitle =
            slot.isContenderMatch && slot.contenderTitleId
              ? state.championships.find((c) => c.id === slot.contenderTitleId)
              : undefined;
          const divisionTargetBelt = selectedTitle ?? contenderTitle;
          const ineligibleParticipants = divisionTargetBelt
            ? participants.filter((w) => !isWrestlerEligibleForChampionship(w, divisionTargetBelt))
            : [];
          const ready = isSlotReady(slot, getWrestler);
          const isCollapsed = Boolean(slot.saved) && ready;
          const matchPreview = ready
            ? buildPreMatchPreview({ state, slot, participants, isMainEvent })
            : null;
          const factionImpact = ready
            ? evaluateFactionMatchImpact(participants, state.factions ?? [], slot)
            : null;
          const previewStars = matchPreview
            ? matchPreview.estimatedStars
            : ready
            ? estimateSlotRatingPreview(slot, participants, rivalry, compat, selectedTitle, isMainEvent)
            : null;
          const matchingArcChips = (state.storyArcs ?? [])
            .filter((arc) => slotMatchesStoryArc(arc, slot))
            .map((arc) => `${getArcProgressChip(arc)} · ${arc.title}`);

          const isDropTarget = dragOverIndex === slot.slotIndex && dragIndex !== slot.slotIndex;
          const dragHandlers: React.HTMLAttributes<HTMLDivElement> = onReorderSlots
            ? {
                draggable: true,
                onDragStart: (e) => {
                  setDragIndex(slot.slotIndex);
                  e.dataTransfer.effectAllowed = 'move';
                },
                onDragOver: (e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverIndex !== slot.slotIndex) setDragOverIndex(slot.slotIndex);
                },
                onDrop: (e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== slot.slotIndex) {
                    soundEngine.playClick();
                    onReorderSlots(dragIndex, slot.slotIndex);
                  }
                  setDragIndex(null);
                  setDragOverIndex(null);
                },
                onDragEnd: () => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                },
              }
            : {};

          const reorderControls = onReorderSlots ? (
            <div className="inline-flex items-center gap-1 shrink-0">
              <span
                title="Arrastrar para reordenar en escritorio"
                className="hidden md:inline-flex items-center justify-center w-7 h-9 text-slate-500 hover:text-[#E5A93C] cursor-grab active:cursor-grabbing"
              >
                <GripVertical className="w-4 h-4" />
              </span>
              <button
                type="button"
                disabled={slot.slotIndex === 0}
                onClick={() => {
                  soundEngine.playClick();
                  onReorderSlots(slot.slotIndex, slot.slotIndex - 1);
                }}
                aria-label={`Subir ${slot.slotLabel}`}
                title="Subir segmento"
                className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] rounded-lg bg-[#0B0E14] border border-white/10 text-slate-300 hover:text-[#E5A93C] hover:border-[#E5A93C]/50 inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={slot.slotIndex >= state.booking.length - 1}
                onClick={() => {
                  soundEngine.playClick();
                  onReorderSlots(slot.slotIndex, slot.slotIndex + 1);
                }}
                aria-label={`Bajar ${slot.slotLabel}`}
                title="Bajar segmento"
                className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] rounded-lg bg-[#0B0E14] border border-white/10 text-slate-300 hover:text-[#E5A93C] hover:border-[#E5A93C]/50 inline-flex items-center justify-center disabled:opacity-30 cursor-pointer"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          ) : null;

          if (isCollapsed) {
            return (
              <BookingSlotCollapsed
                key={slot.slotIndex}
                slot={slot}
                wA={wA}
                wB={wB}
                wC={wC}
                wD={wD}
                participants={participants}
                isMainEvent={isMainEvent}
                isExtraSlot={isExtraSlot}
                isTagMatch={isTagMatch}
                isTripleThreat={isTripleThreat}
                isFourWaySingles={isFourWaySingles}
                needsTwo={needsTwo}
                hasInjured={hasInjured}
                lowStamina={lowStamina}
                recentRepeat={recentRepeat}
                selectedTitle={selectedTitle}
                contenderTitle={contenderTitle}
                divisionTargetBelt={divisionTargetBelt}
                ineligibleParticipants={ineligibleParticipants}
                rivalry={rivalry}
                compat={compat}
                stipCost={stipCost}
                matchPreview={matchPreview}
                factionImpact={factionImpact}
                previewStars={previewStars}
                matchingArcChips={matchingArcChips}
                isDropTarget={isDropTarget}
                dragHandlers={dragHandlers}
                reorderControls={reorderControls}
                onEdit={() => onUpdateSlot(slot.slotIndex, { saved: false })}
                onRemove={() => onRemoveSlot(slot.slotIndex)}
                onOpenProfile={onOpenProfile}
                onOpenChampionship={onOpenChampionship}
              />
            );
          }

          return (
            <BookingSlotExpanded
              key={slot.slotIndex}
              state={state}
              slot={slot}
              wA={wA}
              wB={wB}
              wC={wC}
              wD={wD}
              participants={participants}
              matchBookedIds={matchBookedIds}
              getWrestler={getWrestler}
              isMainEvent={isMainEvent}
              isExtraSlot={isExtraSlot}
              isTagMatch={isTagMatch}
              isTripleThreat={isTripleThreat}
              isFourWaySingles={isFourWaySingles}
              needsTwo={needsTwo}
              ready={ready}
              hasInjured={hasInjured}
              lowStamina={lowStamina}
              recentRepeat={recentRepeat}
              selectedTitle={selectedTitle}
              contenderTitle={contenderTitle}
              divisionTargetBelt={divisionTargetBelt}
              ineligibleParticipants={ineligibleParticipants}
              rivalry={rivalry}
              compat={compat}
              encounters={encounters}
              stipCost={stipCost}
              matchPreview={matchPreview}
              factionImpact={factionImpact}
              previewStars={previewStars}
              matchingArcChips={matchingArcChips}
              isDropTarget={isDropTarget}
              dragHandlers={dragHandlers}
              reorderControls={reorderControls}
              onUpdateSlot={onUpdateSlot}
              onRemoveSlot={onRemoveSlot}
              onPickFighter={handlePickFighter}
              onOpenProfile={onOpenProfile}
              onOpenChampionship={onOpenChampionship}
              sponsorActivationOrder={sponsorActivationOrderBySlot.get(slot.slotIndex) ?? 0}
            />
          );
        })}
      </div>

      {state.booking.length < maxSlotCount && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onAddSlot('combate');
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-white/15 hover:border-[#E5A93C] text-xs font-semibold text-white flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#E5A93C]" />
            Agregar Combate Extra ({state.booking.length}/{maxSlotCount})
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onAddSlot('segmento');
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-white/15 hover:border-[#E5A93C] text-xs font-semibold text-white flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-sky-400" />
            Agregar Segmento Extra ({state.booking.length}/{maxSlotCount})
          </button>
        </div>
      )}

      {pickerTarget && activePickerSlot && (
        <WrestlerPickerModal
          title={`${activePickerSlot.slotLabel} · Seleccionar Superestrella`}
          roster={state.roster}
          rivalries={state.rivalries}
          championships={state.championships}
          factions={state.factions ?? []}
          selectedId={activePickerSlot[pickerTarget.role] ?? null}
          opponent={opponentForPicker}
          disabledIds={disabledForPicker}
          pairEncounters={state.pairEncounters}
          recentPairWeeks={state.recentPairWeeks}
          currentWeek={state.week}
          targetChampionship={
            activePickerSlot.championshipId
              ? state.championships.find((c) => c.id === activePickerSlot.championshipId)
              : activePickerSlot.isContenderMatch && activePickerSlot.contenderTitleId
              ? state.championships.find((c) => c.id === activePickerSlot.contenderTitleId)
              : undefined
          }
          onSelect={(id) => onUpdateSlot(pickerTarget.slotIndex, { [pickerTarget.role]: id })}
          onClose={() => setPickerTarget(null)}
        />
      )}
    </div>
  );
};
