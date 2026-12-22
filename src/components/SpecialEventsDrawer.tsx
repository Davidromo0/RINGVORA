import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Crown,
  Flame,
  Globe,
  PlaneTakeoff,
  Play,
  Sparkles,
  Trash2,
  Trophy,
} from './ui/icons';
import { COUNTRIES } from '../data/brands';
import {
  type EventBrandKey,
  getEventBrand,
  resolveEventBrandKey,
} from '../data/eventBranding';
import {
  THEMED_SHOWS,
  TOUR_DESTINATIONS,
  buildSpecialEventsCalendarPreview,
  canScheduleAnniversary,
  getActiveShowEventContext,
  getRoadToMagnoEvento,
} from '../engine/specialEvents';
import type { CareerState, CountryCode, ThemedShowId } from '../types/game';
import { soundEngine } from '../utils/audio';
import { EventLogo, EventStingerOverlay } from './events';
import { CumbreEternaPanel } from './special-events/CumbreEternaPanel';
import { Drawer, Tabs } from './ui';

type EventsTab = 'finale' | 'calendar' | 'themed' | 'tours' | 'anniversary' | 'history';

export interface SpecialEventsDrawerProps {
  career: CareerState;
  onClose: () => void;
  onScheduleEvent: (params: {
    type: 'tematico' | 'aniversario';
    week: number;
    themeId?: ThemedShowId;
    customName?: string;
  }) => void;
  onCancelEvent: (eventId: string) => void;
  onStartTour: (params: {
    country: CountryCode;
    city?: string;
    totalWeeks: 2 | 3 | 4;
    customName?: string;
  }) => void;
  onCancelTour: () => void;
  onApplyTitleShot: (shotId: string) => void;
  onDismissTitleShot: (shotId: string) => void;
  onOpenTournaments?: () => void;
}

export const SpecialEventsDrawer: React.FC<SpecialEventsDrawerProps> = ({
  career,
  onClose,
  onScheduleEvent,
  onCancelEvent,
  onStartTour,
  onCancelTour,
  onApplyTitleShot,
  onDismissTitleShot,
  onOpenTournaments,
}) => {
  const [tab, setTab] = useState<EventsTab>('calendar');
  const [selectedThemeId, setSelectedThemeId] = useState<ThemedShowId>('jaula_de_acero');
  const [themeWeek, setThemeWeek] = useState<number>(career.week);
  const [themeCustomName, setThemeCustomName] = useState('');

  const availableTourCountries = TOUR_DESTINATIONS.filter(
    (d) => d.country !== career.brand.country
  );
  const [tourCountry, setTourCountry] = useState<CountryCode>(
    availableTourCountries[0]?.country ?? 'JP'
  );
  const [tourWeeks, setTourWeeks] = useState<2 | 3 | 4>(2);
  const [tourCustomName, setTourCustomName] = useState('');

  const [annivWeek, setAnnivWeek] = useState<number>(Math.max(career.week, 12));
  const [annivName, setAnnivName] = useState('');
  const [stinger, setStinger] = useState<{
    brandKey: EventBrandKey;
    title?: string;
    subtitle?: string;
    countryCode?: CountryCode;
  } | null>(null);

  const activeCtx = getActiveShowEventContext(career);
  const activeBrandKey = resolveEventBrandKey({
    showType: activeCtx.showType,
    themeId: activeCtx.theme?.id,
  });
  const activeBrand = getEventBrand(activeBrandKey);
  const roadInfo = getRoadToMagnoEvento(career);
  const calendarRows = buildSpecialEventsCalendarPreview(career, 8);
  const scheduledEvents = (career.specialEventsCalendar ?? []).filter(
    (e) => e.status === 'programado'
  );
  const pendingShots = (career.pendingTitleShots ?? []).filter(
    (s) => s.status === 'disponible'
  );
  const completedRecords = career.completedSpecialEvents ?? [];
  const annivEligibility = canScheduleAnniversary(career);
  const selectedDest =
    availableTourCountries.find((d) => d.country === tourCountry) ??
    availableTourCountries[0];
  const tourCost = selectedDest ? selectedDest.baseTravelCostPerWeek * tourWeeks : 0;

  return (
    <Drawer
      open
      onClose={onClose}
      size="lg"
      title="Eventos Especiales, Giras y Aniversarios"
      subtitle="Cumbre Eterna, shows temáticos, giras, aniversarios y oportunidades titulares"
    >
      <div className="space-y-4" data-testid="special-events-drawer">
        {stinger && (
          <EventStingerOverlay
            brandKey={stinger.brandKey}
            title={stinger.title}
            subtitle={stinger.subtitle}
            countryCode={stinger.countryCode}
            onClose={() => setStinger(null)}
          />
        )}

        {/* Current week importance summary */}
        <div
          className={`p-3.5 rounded-xl bg-gradient-to-r ${activeBrand.surfaceGradientClass} border ${activeBrand.borderClass} space-y-2.5`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <EventLogo
              brandKey={activeBrandKey}
              size="md"
              countryCode={activeCtx.activeTour?.country}
              showAura={activeCtx.showType !== 'semanal'}
            />
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className={`text-xs font-mono-tabular ${activeBrand.accentTextClass}`}>
                Semana {career.week} · {activeCtx.shortTag} · {activeCtx.countryLabel}{' '}
                <span className="whitespace-nowrap">· Meta {activeCtx.expectedMinRating.toFixed(2)}★</span>
              </div>
              <div className="text-sm font-bold text-white leading-snug">{activeCtx.eventTitle}</div>
              <p className="text-xs text-slate-300 leading-snug">{activeCtx.stakesSummary}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setStinger({
                  brandKey: activeBrandKey,
                  title: activeCtx.eventTitle,
                  subtitle: `Semana ${career.week} · ${activeCtx.city}, ${activeCtx.countryLabel}`,
                  countryCode: activeCtx.activeTour?.country,
                });
              }}
              className="min-h-[38px] px-3 rounded-xl bg-[#0B0E14]/80 hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-100 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-[#E5A93C]" />
              Ver intro
            </button>
            {onOpenTournaments && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                  onOpenTournaments();
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#E5A93C] hover:bg-[#f0b84e] text-[#0B0E14] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Trophy className="w-4 h-4" />
                Torneos y Batallas
              </button>
            )}
          </div>
        </div>

        <Tabs<EventsTab>
          value={tab}
          onChange={(next) => {
            soundEngine.playClick();
            setTab(next);
          }}
          items={[
            {
              id: 'calendar',
              label: 'Calendario',
              icon: <Calendar className="w-4 h-4" />,
              badge: scheduledEvents.length > 0 ? scheduledEvents.length : undefined,
              badgeTone: 'gold',
            },
            {
              id: 'finale',
              label: 'Cumbre',
              icon: <Crown className="w-4 h-4" />,
              badge: roadInfo.isThisWeek ? '!' : roadInfo.isRoadActive ? `${roadInfo.weeksRemaining}s` : undefined,
              badgeTone: 'gold',
            },
            {
              id: 'themed',
              label: 'Temáticos',
              icon: <Flame className="w-4 h-4" />,
            },
            {
              id: 'tours',
              label: 'Giras',
              icon: <PlaneTakeoff className="w-4 h-4" />,
              badge: career.activeTour?.active ? 1 : undefined,
              badgeTone: 'emerald',
            },
            {
              id: 'anniversary',
              label: 'Aniversario',
              icon: <Trophy className="w-4 h-4" />,
            },
            {
              id: 'history',
              label: 'Historial',
              icon: <Sparkles className="w-4 h-4" />,
              badge: pendingShots.length > 0 ? pendingShots.length : undefined,
              badgeTone: 'emerald',
            },
          ]}
        />

        {tab === 'finale' && (
          <CumbreEternaPanel career={career} onCloseAndBook={onClose} />
        )}

        {tab === 'calendar' && (
          <div className="space-y-4" data-testid="events-tab-calendar">
            {pendingShots.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-emerald-300 uppercase tracking-wider">
                  Oportunidades Titulares Disponibles
                </div>
                <div className="divide-y divide-white/10 rounded-xl bg-[#10151E] border border-emerald-500/30 overflow-hidden">
                  {pendingShots.map((shot) => (
                    <div
                      key={shot.id}
                      className="p-3 flex flex-wrap items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">
                          {shot.wrestlerName}
                          {shot.partnerName ? ` & ${shot.partnerName}` : ''}
                        </div>
                        <div className="text-xs text-slate-400">
                          {shot.sourceName} · {shot.targetChampionshipName ?? shot.division} · Expira S{shot.expiresWeek}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onApplyTitleShot(shot.id);
                          }}
                          className="min-h-[40px] px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-xs font-semibold text-emerald-200 whitespace-nowrap cursor-pointer"
                        >
                          Programar Estelar
                        </button>
                        <button
                          type="button"
                          aria-label="Archivar oportunidad"
                          onClick={() => {
                            soundEngine.playClick();
                            onDismissTitleShot(shot.id);
                          }}
                          className="min-h-[40px] min-w-[40px] rounded-lg bg-[#1B2230] hover:bg-rose-500/20 text-slate-400 hover:text-rose-200 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl bg-[#10151E] border border-white/10 overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Próximas 8 semanas</span>
                <span className="text-xs text-slate-400 font-mono-tabular">
                  {scheduledEvents.length} programado(s)
                </span>
              </div>
              <div className="divide-y divide-white/10">
                {calendarRows.map((row) => {
                  const rowBrandKey = resolveEventBrandKey({
                    showType: row.type,
                    themeId: row.themeId,
                  });
                  return (
                  <div
                    key={row.week}
                    className={`px-3.5 py-3 flex items-center justify-between gap-3 ${
                      row.isCurrent ? 'bg-[#E5A93C]/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <EventLogo brandKey={rowBrandKey} size="xs" countryCode={row.country} />
                      <div className="min-w-0">
                        <div className="text-xs font-mono-tabular text-slate-400">
                          Semana {row.week}
                          {row.isCurrent ? ' · Actual' : ''}
                          {' · '}
                          <span
                            className={
                              row.type === 'magno_evento'
                                ? 'text-[#E5A93C] font-extrabold'
                                : row.type === 'aniversario'
                                ? 'text-amber-200 font-bold'
                                : row.type === 'tematico'
                                ? 'text-amber-300 font-semibold'
                                : row.type === 'gira_internacional'
                                ? 'text-sky-300 font-semibold'
                                : row.type === 'ppv'
                                ? 'text-rose-300 font-semibold'
                                : 'text-slate-400'
                            }
                          >
                            {row.label}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300 mt-0.5 truncate">{row.detail}</div>
                      </div>
                    </div>
                    {row.scheduledEventId && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onCancelEvent(row.scheduledEventId!);
                        }}
                        className="min-h-[38px] px-2.5 rounded-lg bg-[#1B2230] hover:bg-rose-500/20 text-xs text-slate-300 hover:text-rose-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Cancelar
                      </button>
                    )}
                  </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'themed' && (
          <div className="space-y-4" data-testid="events-tab-themed">
            <div className="grid sm:grid-cols-2 gap-2.5">
              {THEMED_SHOWS.map((th) => {
                const selected = selectedThemeId === th.id;
                const thBrand = getEventBrand(th.id);
                return (
                  <div
                    key={th.id}
                    className={`p-3 rounded-xl border transition-colors space-y-2 ${
                      selected
                        ? thBrand.activeCardClass
                        : 'bg-[#10151E] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <button
                      type="button"
                      data-testid={`theme-option-${th.id}`}
                      onClick={() => {
                        soundEngine.playClick();
                        setSelectedThemeId(th.id);
                      }}
                      className="w-full text-left cursor-pointer space-y-1.5"
                    >
                      <div className="flex items-start gap-2.5">
                        <EventLogo brandKey={th.id} size="md" animated={selected} />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-sm font-bold text-white leading-snug">{th.name}</div>
                          <div className={`text-xs font-mono-tabular font-semibold ${thBrand.accentTextClass}`}>
                            Costo extra: ${th.cost.toLocaleString('es-ES')}
                          </div>
                          <p className="text-xs italic text-slate-400 leading-snug">&ldquo;{thBrand.tagline}&rdquo;</p>
                        </div>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{th.description}</p>
                      <div className="text-xs font-mono-tabular text-slate-400">
                        Taquilla ×{th.ticketMult.toFixed(2)} · Merch ×{th.merchMult.toFixed(2)} · +{th.fansBonus.toLocaleString('es-ES')} fans · +{th.prestigeBonus} prest.
                      </div>
                      <div className="text-xs font-mono-tabular text-amber-300">
                        Bono identidad +{th.matchBonus.toFixed(2)}★ · Fatiga ×{th.staminaDrainMult.toFixed(2)} · Riesgo lesión ×{th.injuryRiskMult.toFixed(2)}
                      </div>
                    </button>
                    <button
                      type="button"
                      data-testid={`theme-intro-btn-${th.id}`}
                      onClick={() => {
                        soundEngine.playClick();
                        setStinger({
                          brandKey: th.id,
                          title: th.name,
                          subtitle: `Especial temático · Bono +${th.matchBonus.toFixed(2)}★`,
                        });
                      }}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#0B0E14]/80 hover:bg-[#1B2230] border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      Ver intro
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded-xl bg-[#10151E] border border-white/10 space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="theme-week" className="text-xs font-semibold text-slate-300">
                    Semana del evento
                  </label>
                  <select
                    id="theme-week"
                    value={themeWeek}
                    onChange={(e) => setThemeWeek(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
                  >
                    {Array.from({ length: 8 }, (_, idx) => career.week + idx).map((wk) => (
                      <option key={wk} value={wk}>
                        Semana {wk}
                        {wk === career.week ? ' (Esta semana)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="theme-name" className="text-xs font-semibold text-slate-300">
                    Nombre personalizado (opcional)
                  </label>
                  <input
                    id="theme-name"
                    type="text"
                    value={themeCustomName}
                    onChange={(e) => setThemeCustomName(e.target.value)}
                    placeholder="Ej. Infierno en la Jaula"
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0E14] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#E5A93C]"
                  />
                </div>
              </div>
              <button
                type="button"
                data-testid="schedule-themed-show-btn"
                onClick={() => {
                  soundEngine.playClick();
                  onScheduleEvent({
                    type: 'tematico',
                    week: themeWeek,
                    themeId: selectedThemeId,
                    customName: themeCustomName.trim() || undefined,
                  });
                  setThemeCustomName('');
                  setTab('calendar');
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#f0b84e] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Flame className="w-4 h-4" />
                Programar Show Temático
              </button>
            </div>
          </div>
        )}

        {tab === 'tours' && (
          <div className="space-y-4" data-testid="events-tab-tours">
            {career.activeTour?.active ? (
              <div className="p-4 rounded-xl bg-gradient-to-br from-[#0D1E30] via-[#141923] to-[#0B0E14] border border-sky-400/45 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <EventLogo
                      brandKey="gira_internacional"
                      size="lg"
                      countryCode={career.activeTour.country}
                      animated
                      showAura
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-mono-tabular text-sky-300">
                        Gira Internacional Activa · {COUNTRIES[career.activeTour.country].name} ({career.activeTour.city})
                      </div>
                      <div className="text-base font-bold text-white mt-0.5 truncate">
                        {career.activeTour.name}
                      </div>
                      <div className="text-xs text-slate-300 mt-1 font-mono-tabular">
                        Parada {career.activeTour.currentStop} de {career.activeTour.totalWeeks} · Meta {career.activeTour.expectedMinRating.toFixed(2)}★ · Taquilla ×{career.activeTour.ticketMult.toFixed(2)} · Merch ×{career.activeTour.merchMult.toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setStinger({
                          brandKey: 'gira_internacional',
                          title: career.activeTour!.name,
                          subtitle: `${career.activeTour!.city} · Parada ${career.activeTour!.currentStop}/${career.activeTour!.totalWeeks}`,
                          countryCode: career.activeTour!.country,
                        });
                      }}
                      className="min-h-[42px] px-3 rounded-xl bg-[#0B0E14]/80 hover:bg-[#1B2230] border border-sky-400/40 text-xs font-semibold text-sky-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Ver intro
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onCancelTour();
                      }}
                      className="min-h-[42px] px-3 rounded-xl bg-[#1B2230] hover:bg-rose-500/20 border border-white/10 text-xs font-semibold text-rose-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      Cancelar gira
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-300">
                  Cada show de la gira suma fans internacionales, mejora la diplomacia con las ligas del país anfitrión y eleva el desgaste físico por viajes.
                </p>
              </div>
            ) : (
              <>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {availableTourCountries.map((dest) => {
                    const selected = tourCountry === dest.country;
                    return (
                      <div
                        key={dest.country}
                        className={`p-3.5 rounded-xl border transition-colors space-y-2 ${
                          selected
                            ? 'bg-sky-500/15 border-sky-400'
                            : 'bg-[#10151E] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <button
                          type="button"
                          data-testid={`tour-country-${dest.country}`}
                          onClick={() => {
                            soundEngine.playClick();
                            setTourCountry(dest.country);
                          }}
                          className="w-full text-left cursor-pointer space-y-1.5"
                        >
                          <div className="flex items-start gap-2.5">
                            <EventLogo
                              brandKey="gira_internacional"
                              size="md"
                              countryCode={dest.country}
                              animated={selected}
                            />
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="text-sm font-bold text-white flex items-center gap-1.5 leading-snug">
                                <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                                <span>{COUNTRIES[dest.country].name}</span>
                              </div>
                              <div className="text-xs font-mono-tabular font-semibold text-sky-300">
                                ${dest.baseTravelCostPerWeek.toLocaleString('es-ES')}/sem
                              </div>
                              <p className="text-xs text-slate-300 leading-snug">{dest.flavor}</p>
                            </div>
                          </div>
                          <div className="text-xs font-mono-tabular text-slate-400">
                            +{dest.fansPerStop.toLocaleString('es-ES')} fans/parada · +{dest.diplomacyBoost} diplomacia · Fatiga ×{dest.staminaDrainMult.toFixed(2)}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setStinger({
                              brandKey: 'gira_internacional',
                              title: dest.name,
                              subtitle: `${dest.defaultCity}, ${COUNTRIES[dest.country].name}`,
                              countryCode: dest.country,
                            });
                          }}
                          className="min-h-[34px] px-2.5 rounded-lg bg-[#0B0E14]/80 hover:bg-[#1B2230] border border-white/10 text-xs font-semibold text-sky-200 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          Ver intro
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="p-4 rounded-xl bg-[#10151E] border border-white/10 space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="tour-duration" className="text-xs font-semibold text-slate-300">
                        Duración de la gira
                      </label>
                      <select
                        id="tour-duration"
                        value={tourWeeks}
                        onChange={(e) => setTourWeeks(Number(e.target.value) as 2 | 3 | 4)}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-sky-400"
                      >
                        <option value={2}>2 semanas (gira relámpago)</option>
                        <option value={3}>3 semanas (gira estándar)</option>
                        <option value={4}>4 semanas (gira épica)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="tour-name" className="text-xs font-semibold text-slate-300">
                        Nombre de la gira (opcional)
                      </label>
                      <input
                        id="tour-name"
                        type="text"
                        value={tourCustomName}
                        onChange={(e) => setTourCustomName(e.target.value)}
                        placeholder={selectedDest?.name ?? 'Gira Mundial'}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0E14] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
                    <span className="text-slate-300">
                      Costo total de logística: <strong className="text-white">${tourCost.toLocaleString('es-ES')}</strong>
                    </span>
                    <span className={career.budget >= tourCost ? 'text-emerald-400' : 'text-red-400'}>
                      Caja disponible: ${career.budget.toLocaleString('es-ES')}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="start-tour-btn"
                    disabled={career.budget < tourCost}
                    onClick={() => {
                      soundEngine.playClick();
                      onStartTour({
                        country: tourCountry,
                        totalWeeks: tourWeeks,
                        customName: tourCustomName.trim() || undefined,
                      });
                      setTourCustomName('');
                    }}
                    className="min-h-[44px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <PlaneTakeoff className="w-4 h-4" />
                    Lanzar Gira Internacional
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'anniversary' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#2A1118] via-[#141923] to-[#0B0E14] border border-amber-400/45 space-y-3" data-testid="events-tab-anniversary">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <EventLogo brandKey="aniversario" size="lg" animated showAura />
                <div className="min-w-0">
                  <div className="text-xs font-mono-tabular text-amber-300">
                    Edición Histórica Conmemorativa
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white">Gala de Aniversario</h3>
                  <p className="text-xs italic text-amber-200/85">
                    &ldquo;{getEventBrand('aniversario').tagline}&rdquo;
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="anniversary-intro-btn"
                onClick={() => {
                  soundEngine.playClick();
                  setStinger({
                    brandKey: 'aniversario',
                    title: annivName.trim() || `Gala de Aniversario ${career.brand.shortCode}`,
                    subtitle: `Semana ${annivWeek} · ${career.brand.name}`,
                  });
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#0B0E14]/85 hover:bg-[#1B2230] border border-amber-400/45 text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                Ver intro
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Una gala histórica adicional que puedes programar una vez por temporada fuera del cierre anual (Cumbre Eterna). Multiplica la taquilla, el merchandising y los fans (+4.500 fans y +4 prestigio al superar la meta), pero una decepción golpea la moral y el prestigio (-3 prestigio, -2.600 fans).
            </p>
            <div className="text-xs font-mono-tabular text-slate-400">
              Costo producción: $28.000 · Taquilla ×1.35 · Merch ×1.38 · Asistencia ×1.42
            </div>

            {!annivEligibility.allowed ? (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{annivEligibility.reason}</span>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="anniv-week" className="text-xs font-semibold text-slate-300">
                      Semana objetivo
                    </label>
                    <select
                      id="anniv-week"
                      value={annivWeek}
                      onChange={(e) => setAnnivWeek(Number(e.target.value))}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
                    >
                      {Array.from({ length: 8 }, (_, idx) => career.week + idx).map((wk) => (
                        <option key={wk} value={wk}>
                          Semana {wk}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="anniv-name" className="text-xs font-semibold text-slate-300">
                      Título de la gala (opcional)
                    </label>
                    <input
                      id="anniv-name"
                      type="text"
                      value={annivName}
                      onChange={(e) => setAnnivName(e.target.value)}
                      placeholder={`Aniversario ${career.brand.shortCode}`}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0E14] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="schedule-anniversary-btn"
                  onClick={() => {
                    soundEngine.playClick();
                    onScheduleEvent({
                      type: 'aniversario',
                      week: annivWeek,
                      customName: annivName.trim() || undefined,
                    });
                    setAnnivName('');
                    setTab('calendar');
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#f0b84e] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Crown className="w-4 h-4" />
                  Programar Gala de Aniversario
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'history' && (
          <div className="space-y-4" data-testid="events-tab-history">
            {completedRecords.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#10151E] border border-white/10 text-xs text-slate-400">
                Aún no hay eventos especiales finalizados. Cuando emitas un PPV, show temático, parada de gira o aniversario, aquí quedará su veredicto e impacto.
              </div>
            ) : (
              <div className="divide-y divide-white/10 rounded-xl bg-[#10151E] border border-white/10 overflow-hidden">
                {completedRecords.map((rec) => {
                  const recBrandKey = resolveEventBrandKey({
                    showType: rec.type,
                    themeId: rec.themeId,
                  });
                  return (
                  <div key={rec.id} className="p-3.5 flex items-start gap-3">
                    <EventLogo brandKey={recBrandKey} size="sm" countryCode={rec.country} />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-bold text-white flex items-center gap-1.5">
                          {rec.verdict === 'decepcion' ? (
                            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                          ) : (
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 ${
                                rec.verdict === 'superado' ? 'text-[#E5A93C]' : 'text-emerald-400'
                              }`}
                            />
                          )}
                          <span>{rec.name}</span>
                        </div>
                        <span
                          className={`text-xs font-mono-tabular font-bold ${
                            rec.verdict === 'superado'
                              ? 'text-[#E5A93C]'
                              : rec.verdict === 'cumplido'
                              ? 'text-emerald-400'
                              : 'text-red-400'
                          }`}
                        >
                          {rec.rating.toFixed(2)}★ / meta {rec.expectedMinRating.toFixed(2)}★
                        </span>
                      </div>
                      <div className="text-xs font-mono-tabular text-slate-400">
                        Semana {rec.week} · {rec.type.replace('_', ' ')} · Fans {rec.fansDelta >= 0 ? '+' : ''}{rec.fansDelta.toLocaleString('es-ES')} · Prestigio {rec.prestigeDelta >= 0 ? '+' : ''}{rec.prestigeDelta} · Balance {rec.netProfit >= 0 ? '+' : '-'}${Math.abs(rec.netProfit).toLocaleString('es-ES')}
                      </div>
                      {rec.consequences.length > 0 && (
                        <div className="text-xs text-slate-300">{rec.consequences.join(' · ')}</div>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </Drawer>
  );
};
