import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flag,
  Mic,
  Plus,
  Sparkles,
  Trash2,
} from '../ui/icons';
import {
  getArcProgressChip,
  getCurrentArcChapter,
  getStoryArcTemplate,
  STORY_ARC_PAYOFF_CAP,
  STORY_ARC_TEMPLATES,
} from '../../engine/storyArcs';
import { ensurePpvPrepActivities } from '../../engine/ppvPrep';
import { getActiveShowEventContext } from '../../engine/specialEvents';
import { CareerState, StoryArcTemplateId } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { Badge } from '../ui';

interface StoryArcAndPressPanelProps {
  state: CareerState;
  onStartStoryArc: (
    templateId: StoryArcTemplateId,
    wrestlerAId: string,
    wrestlerBId: string,
    factionId?: string | null
  ) => void;
  onCancelStoryArc: (arcId: string) => void;
  onResolveStoryArcDecision: (arcId: string, optionId: string) => void;
  onResolvePpvPressConference: (optionId: string) => void;
  onResolvePpvPrepActivity?: (activityId: string, optionId: string) => void;
}

export const StoryArcAndPressPanel: React.FC<StoryArcAndPressPanelProps> = ({
  state,
  onStartStoryArc,
  onCancelStoryArc,
  onResolveStoryArcDecision,
  onResolvePpvPressConference,
  onResolvePpvPrepActivity,
}) => {
  const activeArcs = (state.storyArcs ?? []).filter((a) => a.status === 'activa');
  const completedArcs = (state.storyArcs ?? []).filter((a) => a.status === 'completada');
  const eventCtx = getActiveShowEventContext(state);
  const isPPV = Boolean(state.week % 4 === 0 || eventCtx.isPPV || eventCtx.showType !== 'semanal');
  const pressConf = isPPV ? state.activePressConference ?? null : null;
  const ppvPrepActivities = isPPV ? ensurePpvPrepActivities(state) : [];
  const pendingPrepCount = ppvPrepActivities.filter((a) => !a.completed).length;
  const hasPendingAction =
    activeArcs.some((a) => a.awaitingDecision) ||
    Boolean(pressConf && !pressConf.chosenOptionId) ||
    pendingPrepCount > 0;

  const [expanded, setExpanded] = useState(hasPendingAction || activeArcs.length > 0 || isPPV);
  const [creating, setCreating] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<StoryArcTemplateId>('traicion');
  const [wrestlerAId, setWrestlerAId] = useState<string>(state.roster[0]?.id ?? '');
  const [wrestlerBId, setWrestlerBId] = useState<string>(state.roster[1]?.id ?? '');
  const [factionId, setFactionId] = useState<string>('');

  const getWrestlerName = (id: string) =>
    state.roster.find((w) => w.id === id)?.name ?? 'Luchador';

  const getFactionName = (id?: string | null) =>
    id ? (state.factions ?? []).find((f) => f.id === id)?.name ?? null : null;

  const canCreateArc = activeArcs.length < 2 && state.roster.length >= 2;
  const playerFactions = state.factions ?? [];

  const handleSubmitArc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wrestlerAId || !wrestlerBId || wrestlerAId === wrestlerBId) return;
    soundEngine.playSignContract();
    onStartStoryArc(selectedTemplate, wrestlerAId, wrestlerBId, factionId || null);
    setCreating(false);
    setExpanded(true);
  };

  return (
    <section
      data-testid="story-arc-press-panel"
      className="rounded-2xl bg-[#141923] border border-white/10 overflow-hidden"
    >
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-[#10151F]/80 border-b border-white/10">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setExpanded((v) => !v);
          }}
          className="flex flex-wrap items-center gap-2 text-left min-h-[40px] cursor-pointer"
        >
          <BookOpen className="w-4 h-4 text-[#E5A93C] shrink-0" />
          <span className="font-display text-lg font-bold text-white">
            {isPPV ? 'Preparación del PPV, Historias y Prensa' : 'Historias con Arco y Prensa'}
          </span>
          <Badge tone={activeArcs.length > 0 ? 'gold' : 'neutral'}>
            {activeArcs.length}/2 activas
          </Badge>
          {pendingPrepCount > 0 && (
            <Badge tone="amber">{pendingPrepCount} actividad(es) PPV</Badge>
          )}
          {pressConf && !pressConf.chosenOptionId && (
            <Badge tone="amber">Conferencia PPV pendiente</Badge>
          )}
          {activeArcs.some((a) => a.awaitingDecision) && (
            <Badge tone="red">Decisión lista</Badge>
          )}
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {canCreateArc && (
          <button
            type="button"
            data-testid="story-arc-new-btn"
            onClick={() => {
              soundEngine.playClick();
              setExpanded(true);
              setCreating((v) => !v);
              if (!wrestlerAId && state.roster[0]) setWrestlerAId(state.roster[0].id);
              if (!wrestlerBId && state.roster[1]) setWrestlerBId(state.roster[1].id);
            }}
            className="min-h-[40px] px-3 rounded-lg bg-[#E5A93C]/15 hover:bg-[#E5A93C]/25 border border-[#E5A93C]/45 text-xs font-bold text-[#F5C663] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {creating ? 'Cerrar formulario' : 'Iniciar arco'}
          </button>
        )}
      </div>

      {expanded && (
        <div className="p-4 space-y-4">
          {pressConf && (
            <div
              data-testid="ppv-press-conference-card"
              className={`rounded-xl border p-4 space-y-3 ${
                pressConf.chosenOptionId
                  ? 'bg-[#0B0E14]/70 border-emerald-500/35'
                  : 'bg-gradient-to-br from-[#1C1A16] via-[#121620] to-[#0B0E14] border-[#E5A93C]/50'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Mic className="w-4 h-4 text-[#E5A93C] shrink-0" />
                    <h4 className="font-display text-lg font-bold text-white">
                      {pressConf.title}
                    </h4>
                    <Badge tone="gold">Semana PPV {pressConf.week}</Badge>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{pressConf.subtitle}</p>
                </div>
                {pressConf.chosenOptionId && (
                  <Badge tone="emerald" icon={<CheckCircle2 className="w-3 h-3" />}>
                    Respondida
                  </Badge>
                )}
              </div>

              {pressConf.chosenOptionId ? (
                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-100 space-y-1">
                  <div className="font-semibold">
                    {pressConf.options.find((o) => o.id === pressConf.chosenOptionId)?.quote}
                  </div>
                  <div className="text-emerald-200/90">{pressConf.summaryText}</div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {pressConf.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`press-opt-${opt.tone}`}
                      onClick={() => {
                        soundEngine.playClick();
                        onResolvePpvPressConference(opt.id);
                      }}
                      className="min-h-[76px] p-3 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 hover:border-[#E5A93C]/60 text-left space-y-1.5 transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-bold text-white flex items-center justify-between gap-2">
                        <span>{opt.label}</span>
                        <span className="text-xs uppercase text-[#E5A93C] font-semibold">
                          {opt.tone}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 italic leading-snug">{opt.quote}</div>
                      <div className="text-xs text-emerald-300 font-mono-tabular">
                        +{opt.fansDelta.toLocaleString('es-ES')} fans ·{' '}
                        <span
                          className={
                            opt.rivalRelationDelta >= 0 ? 'text-sky-300' : 'text-red-300'
                          }
                        >
                          {opt.rivalRelationDelta >= 0 ? '+' : ''}
                          {opt.rivalRelationDelta} rel.
                        </span>{' '}
                        · +{opt.rivalryHeatDelta}% calor
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {isPPV && ppvPrepActivities.length > 0 && onResolvePpvPrepActivity && (
            <div data-testid="ppv-prep-activities" className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[#E5A93C] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Actividades Especiales de {eventCtx.eventTitle}
                </div>
                <span className="text-xs text-slate-400">
                  {ppvPrepActivities.filter((a) => a.completed).length}/{ppvPrepActivities.length} completadas
                </span>
              </div>
              <div className="space-y-2.5">
                {ppvPrepActivities.map((act) => (
                  <div
                    key={act.id}
                    data-testid={`ppv-prep-card-${act.kind}`}
                    className={`rounded-xl border p-3.5 space-y-2.5 ${
                      act.completed
                        ? 'bg-[#0B0E14]/65 border-emerald-500/30'
                        : 'bg-[#0B0E14]/95 border-[#E5A93C]/35'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white">{act.title}</div>
                        <p className="text-xs text-slate-400 mt-0.5">{act.subtitle}</p>
                      </div>
                      {act.completed && (
                        <Badge tone="emerald" icon={<CheckCircle2 className="w-3 h-3" />}>
                          Hecha
                        </Badge>
                      )}
                    </div>
                    {act.completed ? (
                      <div className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/25 rounded-lg p-2.5">
                        {act.summaryText}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        {act.options.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onResolvePpvPrepActivity(act.id, opt.id);
                            }}
                            className="p-2.5 rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-white/10 hover:border-[#E5A93C]/55 text-left space-y-1 transition-colors cursor-pointer"
                          >
                            <div className="text-xs font-bold text-white">{opt.label}</div>
                            <div className="text-xs text-slate-400 italic line-clamp-2">{opt.quote}</div>
                            <div className="text-xs font-mono-tabular text-emerald-300 flex flex-wrap gap-x-2">
                              {opt.fansDelta !== 0 && <span>+{opt.fansDelta.toLocaleString('es-ES')} fans</span>}
                              {opt.cashDelta !== 0 && (
                                <span className={opt.cashDelta > 0 ? 'text-[#E5A93C]' : 'text-amber-300'}>
                                  {opt.cashDelta > 0 ? `+$${(opt.cashDelta / 1000).toFixed(1)}k` : `-$${(Math.abs(opt.cashDelta) / 1000).toFixed(1)}k`}
                                </span>
                              )}
                              {opt.rivalryHeatDelta > 0 && <span className="text-red-300">+{opt.rivalryHeatDelta}% calor</span>}
                              {opt.ratingModDelta > 0 && <span className="text-sky-300">+{opt.ratingModDelta.toFixed(2)}★</span>}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {creating && canCreateArc && (
            <form
              onSubmit={handleSubmitArc}
              className="rounded-xl bg-[#0B0E14] border border-[#E5A93C]/40 p-4 space-y-3"
            >
              <div className="text-xs font-bold text-[#E5A93C] uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Nueva historia con arco (bono final tope +{STORY_ARC_PAYOFF_CAP.toFixed(2)}★)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {STORY_ARC_TEMPLATES.map((tpl) => {
                  const active = selectedTemplate === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      data-testid={`arc-tpl-${tpl.id}`}
                      onClick={() => setSelectedTemplate(tpl.id)}
                      className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E5A93C]/15 border-[#E5A93C] text-white'
                          : 'bg-[#141923] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span>{tpl.shortLabel}</span>
                        <span className="font-mono-tabular text-[#E5A93C]">
                          {tpl.chapters.length} cap.
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">{tpl.summary}</p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Protagonista A</label>
                  <select
                    value={wrestlerAId}
                    onChange={(e) => setWrestlerAId(e.target.value)}
                    className="w-full min-h-[42px] px-2.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-white"
                  >
                    {state.roster.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.alignment})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Rival / Socio B</label>
                  <select
                    value={wrestlerBId}
                    onChange={(e) => setWrestlerBId(e.target.value)}
                    className="w-full min-h-[42px] px-2.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-white"
                  >
                    {state.roster.map((w) => (
                      <option key={w.id} value={w.id} disabled={w.id === wrestlerAId}>
                        {w.name} ({w.alignment})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Facción vinculada (opcional)
                  </label>
                  <select
                    value={factionId}
                    onChange={(e) => setFactionId(e.target.value)}
                    className="w-full min-h-[42px] px-2.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-white"
                  >
                    <option value="">Sin facción específica</option>
                    {playerFactions.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.alignment})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="min-h-[42px] px-3.5 rounded-lg bg-[#141923] border border-white/15 text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  data-testid="arc-create-submit"
                  disabled={!wrestlerAId || !wrestlerBId || wrestlerAId === wrestlerBId}
                  className="min-h-[42px] px-4 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  Comenzar arco
                </button>
              </div>
            </form>
          )}

          {activeArcs.length === 0 && !creating ? (
            <div className="rounded-xl bg-[#0B0E14]/65 border border-dashed border-white/15 p-4 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-3">
              <span>
                Aún no tienes arcos activos. Elige entre 6 plantillas (Traición, Regreso, Redención,
                Invasión, Alianza rota o Duelo titular) para enlazar capítulos en tu Cartelera.
              </span>
              {completedArcs.length > 0 && (
                <Badge tone="emerald">{completedArcs.length} completada(s)</Badge>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {activeArcs.map((arc) => {
                const chapter = getCurrentArcChapter(arc);
                const tpl = getStoryArcTemplate(arc.templateId);
                const factionName = getFactionName(arc.factionId);
                const riv = state.rivalries.find((r) => r.id === arc.rivalryId);
                return (
                  <div
                    key={arc.id}
                    data-testid={`active-arc-${arc.templateId}`}
                    className="rounded-xl bg-[#0B0E14] border border-white/10 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={tpl.accentColor}>{getArcProgressChip(arc)}</Badge>
                          <span className="font-display text-base font-bold text-white">
                            {arc.title}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300">
                          {getWrestlerName(arc.wrestlerAId)} vs {getWrestlerName(arc.wrestlerBId)}
                          {riv ? ` · Calor ${riv.heat}%` : ''}
                          {factionName ? ` · Facción: ${factionName}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onCancelStoryArc(arc.id);
                        }}
                        title="Cancelar historia"
                        className="min-w-[36px] min-h-[36px] rounded-lg bg-[#141923] border border-white/10 text-slate-400 hover:text-red-400 inline-flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {chapter && (
                      <div className="p-2.5 rounded-lg bg-[#141923] border border-white/10 text-xs space-y-1.5">
                        <div className="flex items-center gap-1.5 font-semibold text-[#E5A93C]">
                          <Flag className="w-3.5 h-3.5 shrink-0" />
                          <span>{chapter.title}</span>
                        </div>
                        <p className="text-slate-300">{chapter.prompt}</p>
                        <div className="text-slate-400 font-mono-tabular">
                          Bono acumulado: +{arc.payoffBonusApplied.toFixed(2)}★ / +
                          {STORY_ARC_PAYOFF_CAP.toFixed(2)}★ máx.
                        </div>
                      </div>
                    )}

                    {arc.awaitingDecision && chapter && (
                      <div className="space-y-2 pt-1">
                        <div className="text-xs font-bold text-amber-300">
                          {chapter.decisionTitle}
                        </div>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {chapter.options.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                onResolveStoryArcDecision(arc.id, opt.id);
                              }}
                              className="min-h-[48px] p-2.5 rounded-lg bg-[#E5A93C]/10 hover:bg-[#E5A93C]/20 border border-[#E5A93C]/45 text-left cursor-pointer"
                            >
                              <div className="text-xs font-bold text-white">{opt.label}</div>
                              <div className="text-xs text-[#F5C663]">{opt.effectSummary}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
