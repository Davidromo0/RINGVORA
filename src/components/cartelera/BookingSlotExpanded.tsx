import React from 'react';
import {
  Award,
  BookOpen,
  Check,
  Flame,
  Mic,
  Sparkles,
  Swords,
  TrendingUp,
  Users,
  X,
} from '../ui/icons';
import { SPONSOR_BRANDS } from '../../data/brands';
import { getSmartOpponentRecommendations } from '../../engine/bookingAdvisor';
import { SPONSOR_ACTIVATION_RULES } from '../../engine/economyDepth';
import { evaluateFactionMatchImpact } from '../../engine/factionsSystem';
import {
  buildPreMatchPreview,
  getMatchModeGroup,
  getStipulationCost,
  isChampionshipBookableForParticipants,
  isFourWayMatchType,
  isTagMatchType,
  isTripleMatchType,
  SEGMENT_TYPES,
  segmentNeedsTwoWrestlers,
  STORYLINE_LABELS,
} from '../../engine/simulator';
import {
  BookingSlot,
  CareerState,
  Championship,
  FinishPreference,
  MatchType,
  PromoType,
  Rivalry,
  StorylineType,
  Wrestler,
} from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { Badge } from '../ui';
import {
  FighterRole,
  MATCH_MODE_GROUPS,
  MATCH_TYPES_BY_MODE,
  MatchModeGroup,
} from './carteleraHelpers';
import { FighterSlotCard } from './FighterSlotTiles';

interface BookingSlotExpandedProps {
  state: CareerState;
  slot: BookingSlot;
  wA?: Wrestler;
  wB?: Wrestler;
  wC?: Wrestler;
  wD?: Wrestler;
  participants: Wrestler[];
  matchBookedIds: Set<string>;
  getWrestler: (id: string | null | undefined) => Wrestler | undefined;
  isMainEvent: boolean;
  isExtraSlot: boolean;
  isTagMatch: boolean;
  isTripleThreat: boolean;
  isFourWaySingles: boolean;
  needsTwo: boolean;
  ready: boolean;
  hasInjured: boolean;
  lowStamina: boolean;
  recentRepeat: boolean;
  selectedTitle?: Championship;
  contenderTitle?: Championship;
  divisionTargetBelt?: Championship;
  ineligibleParticipants: Wrestler[];
  rivalry?: Rivalry;
  compat: { compatible: boolean; bonus: number; reason: string } | null;
  encounters: number;
  stipCost: number;
  matchPreview: ReturnType<typeof buildPreMatchPreview> | null;
  factionImpact: ReturnType<typeof evaluateFactionMatchImpact> | null;
  previewStars: number | null;
  matchingArcChips?: string[];
  isDropTarget: boolean;
  dragHandlers: React.HTMLAttributes<HTMLDivElement>;
  reorderControls: React.ReactNode;
  onUpdateSlot: (slotIndex: number, patch: Partial<BookingSlot>) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onPickFighter: (slotIndex: number, role: FighterRole) => void;
  onOpenProfile: (wrestler: Wrestler) => void;
  onOpenChampionship?: (championshipId: string) => void;
  sponsorActivationOrder?: number;
}

export const BookingSlotExpanded: React.FC<BookingSlotExpandedProps> = ({
  state,
  slot,
  wA,
  wB,
  wC,
  wD,
  participants,
  matchBookedIds,
  getWrestler,
  isMainEvent,
  isExtraSlot,
  isTagMatch,
  isTripleThreat,
  isFourWaySingles,
  needsTwo,
  ready,
  hasInjured,
  lowStamina,
  recentRepeat,
  selectedTitle,
  contenderTitle,
  divisionTargetBelt,
  ineligibleParticipants,
  rivalry,
  compat,
  encounters,
  stipCost,
  matchPreview,
  factionImpact,
  previewStars,
  matchingArcChips = [],
  isDropTarget,
  dragHandlers,
  reorderControls,
  onUpdateSlot,
  onRemoveSlot,
  onPickFighter,
  onOpenProfile,
  onOpenChampionship,
  sponsorActivationOrder = 0,
}) => {
  const segInfo = SEGMENT_TYPES.find((s) => s.type === slot.promoType);
  const activeTeams = (state.tagTeams ?? []).filter((t) => t.active !== false);

  return (
    <div
      {...dragHandlers}
      className={`rounded-2xl bg-[#141923] border transition-colors p-4 sm:p-5 ${
        isDropTarget
          ? 'border-[#E5A93C] ring-2 ring-[#E5A93C]/40'
          : isMainEvent
          ? 'border-[#E5A93C]/55'
          : 'border-white/10'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-2.5">
          {reorderControls}
          <span className="font-mono-tabular text-xs font-bold text-[#E5A93C]">
            {String(slot.slotIndex + 1).padStart(2, '0')}
          </span>
          <h3 className="font-display text-2xl font-bold text-white">{slot.slotLabel}</h3>
          {isMainEvent && (
            <span className="text-xs font-medium text-[#E5A93C]">· Peso 1.45× en rating</span>
          )}
          {previewStars !== null && (
            <span className="inline-flex items-center gap-1 text-xs font-mono-tabular font-bold text-emerald-300">
              · ~{previewStars.toFixed(1)}★ est.
            </span>
          )}
          {hasInjured && <Badge tone="red">Lesionado</Badge>}
          {lowStamina && <Badge tone="amber">Fatiga</Badge>}
          {recentRepeat && <Badge tone="amber">Repetido</Badge>}
          {matchingArcChips.map((chip) => (
            <Badge key={chip} tone="gold" icon={<BookOpen className="w-3 h-3" />}>
              {chip}
            </Badge>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0E14] border border-white/10">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onUpdateSlot(slot.slotIndex, {
                  category: 'combate',
                  wrestlerCId: null,
                  wrestlerDId: null,
                  saved: false,
                });
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                slot.category === 'combate'
                  ? 'bg-[#1B2230] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              Combate
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onUpdateSlot(slot.slotIndex, {
                  category: 'segmento',
                  championshipId: null,
                  wrestlerCId: null,
                  wrestlerDId: null,
                  finishPreference: 'auto',
                  saved: false,
                });
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                slot.category === 'segmento'
                  ? 'bg-[#1B2230] text-[#E5A93C]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              Segmento Extra
            </button>
          </div>

          {isExtraSlot && (
            <button
              type="button"
              title="Quitar espacio extra"
              onClick={() => {
                soundEngine.playClick();
                onRemoveSlot(slot.slotIndex);
              }}
              className="min-w-[44px] min-h-[44px] p-2 rounded-lg bg-[#0B0E14] border border-white/10 text-slate-400 hover:text-red-400 hover:border-red-500/30 inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-4 space-y-3">
          {slot.category === 'combate' ? (
            <>
              {(() => {
                const activeMode: MatchModeGroup = getMatchModeGroup(slot.matchType);
                const modeMatches = MATCH_TYPES_BY_MODE[activeMode];
                const applyMatchType = (nextType: MatchType) => {
                  const isNextTag = isTagMatchType(nextType);
                  const needs3 =
                    isTripleMatchType(nextType) ||
                    isNextTag ||
                    isFourWayMatchType(nextType);
                  const needs4 = isNextTag || isFourWayMatchType(nextType);
                  onUpdateSlot(slot.slotIndex, {
                    matchType: nextType,
                    wrestlerCId: needs3 ? slot.wrestlerCId : null,
                    wrestlerDId: needs4 ? slot.wrestlerDId ?? null : null,
                  });
                };
                return (
                  <div className="space-y-2">
                    <div>
                      <span className="block text-xs text-slate-400 mb-1.5">
                        Modo / Participantes
                      </span>
                      <div
                        className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#0B0E14] border border-white/10"
                        role="tablist"
                        aria-label="Modo de combate"
                      >
                        {MATCH_MODE_GROUPS.map((group) => {
                          const isActive = activeMode === group.id;
                          const count = MATCH_TYPES_BY_MODE[group.id].length;
                          return (
                            <button
                              key={group.id}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              title={group.label}
                              onClick={() => {
                                if (isActive) return;
                                soundEngine.playClick();
                                applyMatchType(MATCH_TYPES_BY_MODE[group.id][0]);
                              }}
                              className={`min-h-[40px] px-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex flex-col items-center justify-center leading-tight ${
                                isActive
                                  ? 'bg-[#E5A93C] text-[#0B0E14] shadow-sm'
                                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
                              }`}
                            >
                              <span className="whitespace-nowrap">{group.shortLabel}</span>
                              <span
                                className={`text-xs font-normal ${
                                  isActive ? 'text-[#0B0E14]/75' : 'text-slate-500'
                                }`}
                              >
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        Estipulación ({MATCH_MODE_GROUPS.find((g) => g.id === activeMode)?.label})
                      </label>
                      <select
                        aria-label="Tipo de Combate"
                        value={modeMatches.includes(slot.matchType) ? slot.matchType : modeMatches[0]}
                        onChange={(e) => applyMatchType(e.target.value as MatchType)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
                      >
                        {modeMatches.map((mt) => (
                          <option key={mt} value={mt}>
                            {mt}
                            {getStipulationCost(mt) > 0
                              ? ` (+$${getStipulationCost(mt).toLocaleString('es-ES')})`
                              : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })()}

              {isTagMatch && activeTeams.length > 0 && (() => {
                const matchTeamId = (id1?: string | null, id2?: string | null) => {
                  if (!id1 || !id2) return '';
                  return (
                    activeTeams.find(
                      (t) =>
                        (t.memberIds[0] === id1 && t.memberIds[1] === id2) ||
                        (t.memberIds[1] === id1 && t.memberIds[0] === id2)
                    )?.id ?? ''
                  );
                };
                return (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-sky-400 mb-1">Equipo 1 (Parejas)</label>
                      <select
                        value={matchTeamId(slot.wrestlerAId, slot.wrestlerCId)}
                        onChange={(e) => {
                          const team = activeTeams.find((t) => t.id === e.target.value);
                          if (team) {
                            onUpdateSlot(slot.slotIndex, {
                              wrestlerAId: team.memberIds[0],
                              wrestlerCId: team.memberIds[1],
                            });
                          }
                        }}
                        className="w-full min-h-[40px] px-2 py-1.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none"
                      >
                        <option value="">Elegir equipo...</option>
                        {activeTeams.map((t) => {
                          const hasInj = t.memberIds.some(
                            (id) => (getWrestler(id)?.injuredWeeks ?? 0) > 0
                          );
                          return (
                            <option key={t.id} value={t.id} disabled={hasInj}>
                              {t.name}
                              {hasInj ? ' (Lesionado)' : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-amber-300 mb-1">Equipo 2 (Parejas)</label>
                      <select
                        value={matchTeamId(slot.wrestlerBId, slot.wrestlerDId)}
                        onChange={(e) => {
                          const team = activeTeams.find((t) => t.id === e.target.value);
                          if (team) {
                            onUpdateSlot(slot.slotIndex, {
                              wrestlerBId: team.memberIds[0],
                              wrestlerDId: team.memberIds[1],
                            });
                          }
                        }}
                        className="w-full min-h-[40px] px-2 py-1.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none"
                      >
                        <option value="">Elegir equipo...</option>
                        {activeTeams.map((t) => {
                          const hasInj = t.memberIds.some(
                            (id) => (getWrestler(id)?.injuredWeeks ?? 0) > 0
                          );
                          return (
                            <option key={t.id} value={t.id} disabled={hasInj}>
                              {t.name}
                              {hasInj ? ' (Lesionado)' : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>
                );
              })()}

              <div>
                <label className="block text-xs text-slate-400 mb-1">Historia del Combate</label>
                <select
                  value={slot.storyline}
                  onChange={(e) =>
                    onUpdateSlot(slot.slotIndex, { storyline: e.target.value as StorylineType })
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
                >
                  {(Object.keys(STORYLINE_LABELS) as StorylineType[]).map((sk) => (
                    <option key={sk} value={sk}>
                      {STORYLINE_LABELS[sk]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Campeonato</label>
                  <select
                    value={slot.championshipId ?? ''}
                    onChange={(e) => {
                      const nextChampId = e.target.value || null;
                      if (!nextChampId) {
                        onUpdateSlot(slot.slotIndex, { championshipId: null });
                        return;
                      }
                      const champ = state.championships.find((c) => c.id === nextChampId);
                      if (champ && participants.length === 0 && champ.holderId) {
                        onUpdateSlot(slot.slotIndex, {
                          championshipId: nextChampId,
                          wrestlerAId: champ.holderId,
                          wrestlerCId:
                            champ.division === 'Parejas' && champ.holderPartnerId
                              ? champ.holderPartnerId
                              : slot.wrestlerCId,
                          isContenderMatch: false,
                          contenderTitleId: null,
                        });
                        return;
                      }
                      onUpdateSlot(slot.slotIndex, {
                        championshipId: nextChampId,
                        isContenderMatch: false,
                        contenderTitleId: null,
                      });
                    }}
                    className="w-full min-h-[44px] px-2.5 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
                  >
                    <option value="">Sin título</option>
                    {state.championships.map((c) => {
                      const holder = c.holderId ? getWrestler(c.holderId) : undefined;
                      const holderBusyElsewhere = Boolean(
                        c.holderId &&
                          matchBookedIds.has(c.holderId) &&
                          !participants.some((p) => p.id === c.holderId)
                      );
                      const holderInjured = Boolean(holder && holder.injuredWeeks > 0);
                      const check =
                        participants.length > 0
                          ? isChampionshipBookableForParticipants(
                              c,
                              participants,
                              isTagMatch,
                              state.roster
                            )
                          : c.division === 'Parejas' && !isTagMatch
                          ? { valid: false, reason: 'Requiere Combate en Parejas' }
                          : holderBusyElsewhere
                          ? { valid: false, reason: 'Campeón en otra lucha' }
                          : holderInjured
                          ? { valid: false, reason: 'Campeón lesionado' }
                          : { valid: true };
                      const statusNote = !c.holderId
                        ? 'Vacante'
                        : !check.valid
                        ? check.reason
                        : `Camp: ${holder?.name ?? 'Titular'}`;
                      return (
                        <option
                          key={c.id}
                          value={c.id}
                          disabled={!check.valid && slot.championshipId !== c.id}
                        >
                          {c.name} ({c.division === 'Crucero' ? 'Masculina' : c.division} ·{' '}
                          {statusNote})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Ganador</label>
                  <select
                    value={slot.finishPreference}
                    onChange={(e) =>
                      onUpdateSlot(slot.slotIndex, {
                        finishPreference: e.target.value as FinishPreference,
                      })
                    }
                    className="w-full min-h-[44px] px-2.5 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
                  >
                    <option value="auto">Automático</option>
                    {isTagMatch ? (
                      <>
                        {wA && (
                          <option value="wrestlerA">
                            Eq. 1 ({wA.name.split(' ')[0]}
                            {wC ? ` & ${wC.name.split(' ')[0]}` : ''})
                          </option>
                        )}
                        {wB && (
                          <option value="wrestlerB">
                            Eq. 2 ({wB.name.split(' ')[0]}
                            {wD ? ` & ${wD.name.split(' ')[0]}` : ''})
                          </option>
                        )}
                      </>
                    ) : (
                      <>
                        {wA && <option value="wrestlerA">{wA.name}</option>}
                        {wB && <option value="wrestlerB">{wB.name}</option>}
                        {wC && (isTripleMatchType(slot.matchType) || isFourWaySingles) && (
                          <option value="wrestlerC">{wC.name}</option>
                        )}
                        {wD && isFourWaySingles && <option value="wrestlerD">{wD.name}</option>}
                      </>
                    )}
                  </select>
                </div>
              </div>

              {!slot.championshipId && (
                <div className="p-2.5 rounded-lg bg-[#0B0E14] border border-white/10 space-y-2">
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(slot.isContenderMatch)}
                      onChange={(e) =>
                        onUpdateSlot(slot.slotIndex, {
                          isContenderMatch: e.target.checked,
                          contenderTitleId: e.target.checked
                            ? slot.contenderTitleId ?? state.championships[0]?.id ?? null
                            : null,
                        })
                      }
                      className="accent-[#E5A93C]"
                    />
                    Lucha de Aspirante (#1 Contender)
                  </label>
                  {slot.isContenderMatch && (
                    <select
                      aria-label="Título para aspirante"
                      value={slot.contenderTitleId ?? state.championships[0]?.id ?? ''}
                      onChange={(e) =>
                        onUpdateSlot(slot.slotIndex, { contenderTitleId: e.target.value || null })
                      }
                      className="w-full min-h-[40px] px-2.5 py-1.5 rounded-md bg-[#141923] border border-white/15 text-xs text-[#E5A93C] focus:outline-none"
                    >
                      {state.championships.map((c) => (
                        <option key={c.id} value={c.id}>
                          Oportunidad por: {c.name} (
                          {c.division === 'Crucero' ? 'Masculina' : c.division})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Formato de Segmento</label>
                <select
                  value={slot.promoType}
                  onChange={(e) => {
                    const nextType = e.target.value as PromoType;
                    onUpdateSlot(slot.slotIndex, {
                      promoType: nextType,
                      wrestlerBId: segmentNeedsTwoWrestlers(nextType) ? slot.wrestlerBId : null,
                    });
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
                >
                  {SEGMENT_TYPES.map((st) => (
                    <option key={st.type} value={st.type}>
                      {st.type}
                    </option>
                  ))}
                </select>
                {segInfo && (
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">{segInfo.hint}</p>
                )}
              </div>

              {slot.promoType === 'Activación de Marca' && (
                <div className="space-y-2">
                  <label className="block text-xs text-slate-400 mb-1">Marca Patrocinadora</label>
                  <select
                    value={slot.sponsorId}
                    onChange={(e) => onUpdateSlot(slot.slotIndex, { sponsorId: e.target.value })}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
                  >
                    {SPONSOR_BRANDS.map((sp) => {
                      const isSigned = state.activeSponsorIds.includes(sp.id);
                      const guestEst = Math.min(
                        SPONSOR_ACTIVATION_RULES.unsignedWeeklyCap,
                        Math.round(sp.activationPayout * SPONSOR_ACTIVATION_RULES.unsignedMultiplier)
                      );
                      return (
                        <option key={sp.id} value={sp.id}>
                          {sp.name}{' '}
                          {isSigned
                            ? `(Activo · ~+$${sp.activationPayout.toLocaleString('es-ES')})`
                            : `(Invitado · tope $${guestEst.toLocaleString('es-ES')})`}
                        </option>
                      );
                    })}
                  </select>
                  {sponsorActivationOrder > SPONSOR_ACTIVATION_RULES.maxPaidPerShow ? (
                    <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-2.5 py-2 leading-snug">
                      Tope alcanzado: máximo {SPONSOR_ACTIVATION_RULES.maxPaidPerShow} activación pagada por show. Esta pagará $0 y el público abucheará.
                    </p>
                  ) : !state.activeSponsorIds.includes(slot.sponsorId) ? (
                    <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-2.5 py-2 leading-snug">
                      Patrocinador invitado: tarifa reducida (tope ${SPONSOR_ACTIVATION_RULES.unsignedWeeklyCap.toLocaleString('es-ES')}). Firma el contrato en Finanzas para cobrar completo.
                    </p>
                  ) : (
                    <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-2.5 py-2 leading-snug">
                      Patrocinador activo: pago completo ({SPONSOR_ACTIVATION_RULES.maxPaidPerShow}/show).
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <div className="md:col-span-8 space-y-3">
          {isTagMatch ? (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              <div className="space-y-2 min-w-0">
                <div className="text-xs font-semibold text-sky-400 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  Equipo 1
                </div>
                <FighterSlotCard slot={slot} role="wrestlerAId" wrestler={wA} emptyLabel="Elegir Integrante 1A" onPick={onPickFighter} onOpenProfile={onOpenProfile} />
                <FighterSlotCard slot={slot} role="wrestlerCId" wrestler={wC} emptyLabel="Elegir Compañero 1B" onPick={onPickFighter} onOpenProfile={onOpenProfile} />
              </div>
              <div className="space-y-2 min-w-0">
                <div className="text-xs font-semibold text-amber-300 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  Equipo 2
                </div>
                <FighterSlotCard slot={slot} role="wrestlerBId" wrestler={wB} emptyLabel="Elegir Integrante 2A" onPick={onPickFighter} onOpenProfile={onOpenProfile} />
                <FighterSlotCard slot={slot} role="wrestlerDId" wrestler={wD} emptyLabel="Elegir Compañero 2B" onPick={onPickFighter} onOpenProfile={onOpenProfile} />
              </div>
            </div>
          ) : needsTwo ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                <FighterSlotCard slot={slot} role="wrestlerAId" wrestler={wA} emptyLabel="Elegir Luchador A (Ver Fotos)" onPick={onPickFighter} onOpenProfile={onOpenProfile} />
                <FighterSlotCard slot={slot} role="wrestlerBId" wrestler={wB} emptyLabel="Elegir Rival B (Ver Fotos)" onPick={onPickFighter} onOpenProfile={onOpenProfile} />
              </div>
              {isTripleThreat && (
                <FighterSlotCard slot={slot} role="wrestlerCId" wrestler={wC} emptyLabel="Elegir Tercer Luchador (Ver Fotos)" onPick={onPickFighter} onOpenProfile={onOpenProfile} />
              )}
              {isFourWaySingles && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <FighterSlotCard slot={slot} role="wrestlerCId" wrestler={wC} emptyLabel="Elegir Tercer Luchador (Ver Fotos)" onPick={onPickFighter} onOpenProfile={onOpenProfile} />
                  <FighterSlotCard slot={slot} role="wrestlerDId" wrestler={wD} emptyLabel="Elegir Cuarto Luchador (Ver Fotos)" onPick={onPickFighter} onOpenProfile={onOpenProfile} />
                </div>
              )}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              <FighterSlotCard slot={slot} role="wrestlerAId" wrestler={wA} emptyLabel="Elegir Protagonista (Ver Fotos)" onPick={onPickFighter} onOpenProfile={onOpenProfile} />
              <div className="p-4 rounded-xl bg-[#0B0E14]/55 border border-white/10 flex flex-col justify-center gap-1.5">
                <div className="text-xs font-semibold text-[#E5A93C]">{slot.promoType}</div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {slot.promoType === 'Activación de Marca'
                    ? (SPONSOR_BRANDS.find((sp) => sp.id === slot.sponsorId) ?? SPONSOR_BRANDS[0])
                        .description
                    : segInfo?.hint}
                </p>
                <div className="text-xs text-slate-500">
                  Sin desgaste físico para el participante.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {slot.category === 'combate' &&
        !isTagMatch &&
        ((wA && !wB) || (!wA && wB)) &&
        (() => {
          const anchor = wA ?? wB!;
          const targetRole = wA ? 'wrestlerBId' : 'wrestlerAId';
          const slotChamp = slot.championshipId
            ? state.championships.find((c) => c.id === slot.championshipId)
            : slot.isContenderMatch && slot.contenderTitleId
            ? state.championships.find((c) => c.id === slot.contenderTitleId)
            : null;
          const busyIds = new Set<string>();
          state.booking.forEach((s) => {
            if (s.slotIndex === slot.slotIndex) return;
            if (s.wrestlerAId) busyIds.add(s.wrestlerAId);
            if (s.wrestlerBId) busyIds.add(s.wrestlerBId);
            if (s.wrestlerCId) busyIds.add(s.wrestlerCId);
            if (s.wrestlerDId) busyIds.add(s.wrestlerDId);
          });
          const recs = getSmartOpponentRecommendations({
            anchor,
            candidates: state.roster,
            rivalries: state.rivalries,
            championships: state.championships,
            targetChampionship: slotChamp,
            factions: state.factions ?? [],
            pairEncounters: state.pairEncounters,
            recentPairWeeks: state.recentPairWeeks,
            currentWeek: state.week,
            disabledIds: busyIds,
          }).slice(0, 3);
          if (recs.length === 0) return null;
          return (
            <div className="mt-4 p-3 rounded-xl bg-[#0B0E14]/90 border border-[#E5A93C]/30 space-y-2.5">
              <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Rivales recomendados para {anchor.name}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {recs.map((rec) => (
                  <button
                    key={rec.wrestler.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onUpdateSlot(slot.slotIndex, { [targetRole]: rec.wrestler.id });
                    }}
                    className="p-2.5 rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-white/10 hover:border-[#E5A93C]/60 text-left flex items-center gap-2.5 min-h-[56px] min-w-0 overflow-hidden cursor-pointer transition-colors"
                  >
                    <WrestlerAvatar wrestler={rec.wrestler} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">
                        {rec.wrestler.name}
                      </div>
                      <div className="text-xs font-semibold text-[#E5A93C] truncate">
                        {rec.badge}
                      </div>
                      <div className="text-xs text-slate-400 truncate">{rec.explanation}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

      {matchPreview && (
        <div className="mt-4 p-3 rounded-xl bg-[#0B0E14]/75 border border-white/10 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <TrendingUp className="w-3.5 h-3.5 text-[#E5A93C]" />
              Interés del Público:{' '}
              <span className="font-mono-tabular text-[#E5A93C]">
                {matchPreview.crowdInterest}%
              </span>
              <span className="text-slate-400 font-normal">· {matchPreview.interestLabel}</span>
            </span>
            <span className="font-mono-tabular text-xs font-bold text-emerald-300">
              Calidad est. ~{matchPreview.estimatedStars.toFixed(1)}★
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

      <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-400">
          {compat && (
            <span className={compat.compatible ? 'text-emerald-400' : 'text-amber-400'}>
              {compat.compatible ? `Química: ${compat.reason}` : compat.reason}
            </span>
          )}
          {encounters > 0 && (
            <span>
              Historial previo: {encounters}{' '}
              {encounters === 1 ? 'enfrentamiento' : 'enfrentamientos'}
              {!rivalry && compat?.compatible && encounters === 1
                ? ' (1 más enciende rivalidad)'
                : ''}
            </span>
          )}
          {rivalry && (
            <span className="text-[#E5A93C] flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[#DC2626]" />
              Rivalidad activa · Calor {rivalry.heat}%
            </span>
          )}
          {selectedTitle &&
            (onOpenChampionship ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenChampionship(selectedTitle.id);
                }}
                className="text-[#E5A93C] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                {selectedTitle.name} (Prest. {selectedTitle.prestige ?? 65}/100 · +
                {selectedTitle.prestigeBonus.toFixed(2)}★)
              </button>
            ) : (
              <span className="text-[#E5A93C] flex items-center gap-1">
                <Award className="w-3.5 h-3.5" />
                {selectedTitle.name} (Prest. {selectedTitle.prestige ?? 65}/100 · +
                {selectedTitle.prestigeBonus.toFixed(2)}★)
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
                className="text-sky-300 hover:text-[#E5A93C] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                Aspirante #1 al {contenderTitle.name}
              </button>
            ) : (
              <span className="text-sky-300 flex items-center gap-1">
                <Award className="w-3.5 h-3.5" />
                Aspirante #1 al {contenderTitle.name}
              </span>
            ))}
          {ineligibleParticipants.length > 0 && divisionTargetBelt && (
            <span className="text-red-400 font-semibold">
              División incompatible con {divisionTargetBelt.name} (
              {divisionTargetBelt.division === 'Crucero'
                ? 'Masculina'
                : divisionTargetBelt.division}
              ): {ineligibleParticipants.map((w) => w.name).join(', ')}
            </span>
          )}
          {lowStamina && (
            <span className="text-red-400">Energía baja (&lt;45%): riesgo de lesión</span>
          )}
          {stipCost > 0 && (
            <span className="font-mono-tabular">
              Estipulación: -${stipCost.toLocaleString('es-ES')}
            </span>
          )}
          {!ready && (
            <span className="text-slate-500">
              Completa los participantes para guardar este espacio.
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!ready}
          onClick={() => {
            soundEngine.playSignContract();
            onUpdateSlot(slot.slotIndex, { saved: true });
          }}
          title={
            ready
              ? 'Guardar y contraer resumen'
              : 'Selecciona todos los participantes requeridos'
          }
          className="min-h-[44px] px-4 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold flex items-center gap-1.5 transition-all duration-150 disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          {slot.category === 'combate' ? 'Guardar Combate' : 'Guardar Segmento'}
        </button>
      </div>
    </div>
  );
};
