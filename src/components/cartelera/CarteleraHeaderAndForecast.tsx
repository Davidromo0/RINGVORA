import React from 'react';
import {
  AlertTriangle,
  Award,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Crown,
  Globe,
  PlaneTakeoff,
  Play,
  Sparkles,
  Star,
  Trash2,
  X,
} from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { getEventBrand, resolveEventBrandKey } from '../../data/eventBranding';
import { getActiveShowEventContext, getRoadToMagnoEvento } from '../../engine/specialEvents';
import { CareerState, Championship, RivalPromotion, Wrestler } from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { soundEngine } from '../../utils/audio';
import { DynamicEventCard } from '../DynamicEventCard';
import { EventLogo, EventStingerOverlay } from '../events';
import { GmOfficeTab } from '../GmOfficeModal';
import { Badge, Meter } from '../ui';

interface CarteleraHeaderAndForecastProps {
  state: CareerState;
  isPPV: boolean;
  hasAnySaved: boolean;
  hasUnsavedReady: boolean;
  bookedValidCount: number;
  savedCount: number;
  completionPct: number;
  expectedRevenue: number;
  estimatedCost: number;
  expectedProfit: number;
  liveEstimatedShowStars: number;
  mainTitle: Championship | undefined;
  mainChamp: Wrestler | undefined;
  collabLeague: RivalPromotion | undefined;
  bookedInjuredNames: string[];
  bookedFatiguedNames: string[];
  repeatedMatchCount: number;
  undefendedTitles: Championship[];
  injuredWrestlers: Wrestler[];
  fundraisingSpamRisk: boolean;
  fundraisingCount: number;
  onExpandAll: () => void;
  onSaveReady: () => void;
  onClearBooking: () => void;
  onTriggerAutoBook: () => void;
  onResolveDynamicEvent: (optionId: string) => void;
  onDismissAlert: (alertId: string) => void;
  onOpenProfile: (wrestler: Wrestler) => void;
  onOpenLeague?: (leagueId: string) => void;
  onOpenChampionship?: (championshipId: string) => void;
  onOpenGmOffice?: (tab?: GmOfficeTab) => void;
  onOpenSpecialEvents?: () => void;
}

export const CarteleraHeaderAndForecast: React.FC<CarteleraHeaderAndForecastProps> = ({
  state,
  isPPV,
  hasAnySaved,
  hasUnsavedReady,
  bookedValidCount,
  savedCount,
  completionPct,
  expectedRevenue,
  estimatedCost,
  expectedProfit,
  liveEstimatedShowStars,
  mainTitle,
  mainChamp,
  collabLeague,
  bookedInjuredNames,
  bookedFatiguedNames,
  repeatedMatchCount,
  undefendedTitles,
  injuredWrestlers,
  fundraisingSpamRisk,
  fundraisingCount,
  onExpandAll,
  onSaveReady,
  onClearBooking,
  onTriggerAutoBook,
  onResolveDynamicEvent,
  onDismissAlert,
  onOpenProfile,
  onOpenLeague,
  onOpenChampionship,
  onOpenGmOffice,
  onOpenSpecialEvents,
}) => {
  const [stingerOpen, setStingerOpen] = React.useState(false);
  const urgentAlerts = (state.satisfactionAlerts ?? []).filter((a) => !a.resolved && a.urgent);
  const projectedPostShowCash = state.budget + expectedProfit;
  const marginPct = expectedRevenue > 0 ? Math.round((expectedProfit / expectedRevenue) * 100) : 0;
  const isPreDebut = state.history.length === 0;
  const eventCtx = getActiveShowEventContext(state);
  const isEffectivePPV = Boolean(isPPV || eventCtx.isPPV || eventCtx.showType !== 'semanal');
  const eventBrandKey = resolveEventBrandKey({
    showType: eventCtx.showType,
    themeId: eventCtx.theme?.id,
  });
  const eventBrand = getEventBrand(eventBrandKey);
  const roadInfo = getRoadToMagnoEvento(state);
  const magnoAchievedCount = roadInfo.cardPreview.pillars.filter((p) => p.achieved).length;
  const availableTitleShotsCount = (state.pendingTitleShots ?? []).filter(
    (s) => s.status === 'disponible'
  ).length;
  const ppvSessionKey = `ringvora_ppv_stinger_seen_${state.brand.shortCode}_${state.week}_${eventCtx.showType}_${eventCtx.eventTitle}`;
  const ppvEditionNum = eventCtx.isSeasonFinale
    ? `Edición #${Math.max(1, (state.magnoEventoEditions ?? 0) + 1)}`
    : isEffectivePPV
    ? `PPV #${Math.max(1, Math.ceil(state.week / 4))}`
    : undefined;
  const ppvImportanceLabel = eventCtx.isSeasonFinale
    ? 'Evento Cumbre de Temporada'
    : eventCtx.showType === 'aniversario'
    ? 'Gala Histórica de Aniversario'
    : eventCtx.showType === 'gira_internacional'
    ? 'Cierre de Gira Internacional'
    : eventCtx.showType === 'tematico'
    ? 'Especial Temático de Pago por Ver'
    : isEffectivePPV
    ? 'Evento Especial de Pago por Ver'
    : undefined;

  const autoTriggeredKeyRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!isEffectivePPV) {
      autoTriggeredKeyRef.current = null;
      return;
    }
    if (autoTriggeredKeyRef.current === ppvSessionKey) return;
    let alreadySeen = false;
    try {
      alreadySeen = typeof window !== 'undefined' && window.sessionStorage.getItem(ppvSessionKey) === '1';
    } catch {
      alreadySeen = false;
    }
    autoTriggeredKeyRef.current = ppvSessionKey;
    if (!alreadySeen) {
      setStingerOpen(true);
    }
  }, [isEffectivePPV, ppvSessionKey]);

  const handleCloseStinger = () => {
    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(ppvSessionKey, '1');
      }
    } catch {
      // ignore storage errors
    }
    setStingerOpen(false);
  };

  return (
    <>
      {stingerOpen && (
        <EventStingerOverlay
          brandKey={eventBrandKey}
          title={eventCtx.showType !== 'semanal' ? eventCtx.eventTitle : `${state.brand.shortCode} · PPV Semana ${state.week}`}
          subtitle={`Semana ${state.week} · ${eventCtx.city}, ${eventCtx.countryLabel}`}
          editionLabel={ppvEditionNum}
          importanceLabel={ppvImportanceLabel}
          countryCode={eventCtx.activeTour?.country}
          onClose={handleCloseStinger}
        />
      )}

      <div className={`relative rounded-2xl overflow-hidden border bg-[#141923] ${eventCtx.showType !== 'semanal' ? eventBrand.borderClass : 'border-white/10'}`}>
        <img
          src={assetUrl('/src/assets/images/arena_hero_banner_1797350210202.webp')}
          alt="Arena del evento"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div
          className={`rs-land-tight-pad relative p-5 sm:p-6 bg-gradient-to-r from-[#0B0E14]/95 via-[#0B0E14]/80 to-[#0B0E14]/65 flex flex-col md:flex-row md:items-center lg:items-end justify-between gap-3 lg:gap-4`}
          style={
            eventCtx.showType !== 'semanal'
              ? { boxShadow: `inset 0 0 90px -28px ${eventBrand.glowRgba}` }
              : undefined
          }
        >
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            {eventCtx.showType !== 'semanal' && (
              <EventLogo
                brandKey={eventBrandKey}
                size="lg"
                countryCode={eventCtx.activeTour?.country}
                animated
                showAura
              />
            )}
            <div className="min-w-0">
              <div className={`text-xs font-medium mb-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 ${eventCtx.showType !== 'semanal' ? eventBrand.accentTextClass : 'text-[#E5A93C]'}`}>
                <span>
                  {eventCtx.showType !== 'semanal'
                    ? eventCtx.shortTag
                    : isPPV
                    ? 'Evento Especial PPV'
                    : 'Show Semanal en Vivo'}
                  {' · '}Semana {state.week}
                  {' · '}
                  {eventCtx.city}, {eventCtx.countryLabel}
                </span>
                {eventCtx.showType !== 'semanal' && (
                  <span className="font-mono-tabular text-amber-200">
                    Meta {eventCtx.expectedMinRating.toFixed(2)}★
                  </span>
                )}
                {ppvEditionNum && (
                  <span className="font-mono-tabular text-white/90 font-semibold">
                    · {ppvEditionNum}
                  </span>
                )}
              </div>
              <h1 className="rs-land-title font-display font-bold text-3xl sm:text-4xl text-white tracking-tight truncate">
                {eventCtx.showType !== 'semanal' ? eventCtx.eventTitle : isEffectivePPV ? `PPV · ${state.brand.name}` : 'Cartelera de la Semana'}
              </h1>
              <p className="rs-land-hide text-sm text-slate-300 mt-1">
                {eventCtx.showType !== 'semanal'
                  ? eventCtx.stakesSummary
                  : isEffectivePPV
                  ? `Noche de pago por ver en ${eventCtx.city}: cada combate, rivalidad y defensa define el prestigio de la temporada.`
                  : 'Arma tus luchas, guarda cada combate para ver el resumen de la función y ajusta cualquier detalle cuando quieras.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasAnySaved && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onExpandAll();
                }}
                className="min-h-[44px] px-3 py-2 rounded-lg bg-[#0B0E14]/85 border border-white/15 text-xs font-medium text-slate-300 hover:text-white hover:border-white/30 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                Expandir Todos
              </button>
            )}
            {hasUnsavedReady && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onSaveReady();
                }}
                className="min-h-[44px] px-3 py-2 rounded-lg bg-[#0B0E14]/85 border border-emerald-500/35 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/10 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                Guardar Listos
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClearBooking();
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#0B0E14]/85 border border-white/15 text-xs font-medium text-slate-300 hover:text-white hover:border-white/30 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpiar
            </button>
            {isEffectivePPV && eventCtx.showType === 'semanal' && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setStingerOpen(true);
                }}
                className="min-h-[44px] px-3 py-2 rounded-lg bg-[#0B0E14]/85 border border-[#E5A93C]/45 text-xs font-semibold text-[#E5A93C] hover:bg-[#E5A93C]/10 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Intro PPV
              </button>
            )}
            {onOpenGmOffice && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenGmOffice('perfil');
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#0B0E14]/85 border border-white/15 text-xs font-medium text-slate-200 hover:text-white hover:border-[#E5A93C]/50 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Briefcase className="w-3.5 h-3.5 text-[#E5A93C]" />
                Oficina GM
              </button>
            )}
            <button
              type="button"
              data-tour="auto-book"
              onClick={() => {
                soundEngine.playClick();
                onTriggerAutoBook();
              }}
              className="px-4 min-h-[44px] py-2 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-xs font-bold text-[#0B0E14] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Auto-reservar
            </button>
          </div>
        </div>
      </div>

      {urgentAlerts.length > 0 && (
        <div className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/35 space-y-2">
          {urgentAlerts.slice(0, 2).map((al) => (
            <div key={al.id} className="flex items-start justify-between gap-3 text-xs">
              <div className="text-amber-200">
                <strong className="text-white">{al.title}:</strong> {al.detail}
              </div>
              <button
                type="button"
                aria-label="Cerrar alerta"
                onClick={() => onDismissAlert(al.id)}
                className="text-amber-300 hover:text-white shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {state.pendingEvent && (
        <DynamicEventCard
          event={state.pendingEvent}
          involvedWrestler={
            state.roster.find((w) => w.id === state.pendingEvent?.involvedWrestlerId) ??
            state.retiredLegends.find((w) => w.id === state.pendingEvent?.involvedWrestlerId)
          }
          secondaryWrestler={
            state.roster.find((w) => w.id === state.pendingEvent?.secondaryWrestlerId) ??
            state.retiredLegends.find((w) => w.id === state.pendingEvent?.secondaryWrestlerId)
          }
          leagues={state.leagues}
          onOpenWrestler={onOpenProfile}
          onOpenLeague={onOpenLeague}
          onChoose={onResolveDynamicEvent}
        />
      )}

      {roadInfo.isRoadActive && !roadInfo.isThisWeek && (
        <div
          data-testid="road-to-cumbre-banner"
          className="px-4 py-3 rounded-xl bg-gradient-to-r from-[#E5A93C]/18 via-[#141923] to-[#141923] border border-[#E5A93C]/45 flex flex-wrap items-center justify-between gap-2.5 text-xs"
        >
          <div className="flex items-center gap-3 min-w-0 text-amber-100">
            <EventLogo brandKey="magno_evento" size="sm" showAura />
            <div className="min-w-0">
              <strong className="text-white">Camino a {roadInfo.editionLabel}</strong>
              <span className="text-amber-200">
                {' '}· Faltan {roadInfo.weeksRemaining} semana(s) (S{roadInfo.finaleWeek}) · Hype {roadInfo.hypeScore}/100 · {roadInfo.hotRivalriesCount} feudo(s) ardiente(s)
              </span>
            </div>
          </div>
          {onOpenSpecialEvents && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenSpecialEvents();
              }}
              className="min-h-[34px] px-3 rounded-lg bg-[#E5A93C]/20 hover:bg-[#E5A93C]/30 border border-[#E5A93C]/45 font-semibold text-amber-100 whitespace-nowrap cursor-pointer"
            >
              Ver preparativos
            </button>
          )}
        </div>
      )}

      {eventCtx.showType !== 'semanal' && (
        <div
          data-testid="active-special-event-banner"
          className={`px-4 py-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs bg-gradient-to-r ${eventBrand.surfaceGradientClass} ${eventBrand.borderClass}`}
        >
          <div className="flex items-center gap-3 min-w-0 text-amber-100">
            <EventLogo brandKey={eventBrandKey} size="sm" countryCode={eventCtx.activeTour?.country} showAura />
            <div className="min-w-0">
              <strong className="text-white">{eventCtx.eventTitle}</strong>
              {eventCtx.isSeasonFinale && (
                <span className="text-amber-200">
                  {' '}· Estadio ×{eventCtx.crowdMult.toFixed(2)} · Taquilla ×{eventCtx.ticketMult.toFixed(2)} · Merch ×{eventCtx.merchMult.toFixed(2)} · {magnoAchievedCount}/4 pilares ({roadInfo.cardPreview.ratingDelta >= 0 ? '+' : ''}{roadInfo.cardPreview.ratingDelta.toFixed(2)}★)
                </span>
              )}
              {eventCtx.activeTour && eventCtx.tourStop && eventCtx.tourTotalStops && (
                <span className="text-amber-200">
                  {' '}· Parada {eventCtx.tourStop}/{eventCtx.tourTotalStops} ({eventCtx.city},{' '}
                  {eventCtx.countryLabel})
                </span>
              )}
              {eventCtx.theme && (
                <span className="text-amber-200">
                  {' '}· Tema: {eventCtx.theme.name} (+{eventCtx.theme.matchBonus.toFixed(2)}★ afines)
                </span>
              )}
              {availableTitleShotsCount > 0 && (
                onOpenSpecialEvents ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenSpecialEvents();
                    }}
                    className="ml-1 font-semibold text-emerald-300 hover:text-emerald-200 underline cursor-pointer"
                  >
                    · Canjear {availableTitleShotsCount} oportunidad(es) titular(es)
                  </button>
                ) : (
                  <span className="text-emerald-300">
                    {' '}· {availableTitleShotsCount} oportunidad(es) titular(es) por canjear
                  </span>
                )
              )}
            </div>
          </div>
          <div className="flex items-center gap-2.5 font-mono-tabular shrink-0 text-amber-200">
            <span>Meta {eventCtx.expectedMinRating.toFixed(2)}★</span>
            {eventCtx.extraProductionCost > 0 && (
              <span className="text-slate-300">
                Prod. +${eventCtx.extraProductionCost.toLocaleString('es-ES')}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setStingerOpen(true);
              }}
              className="min-h-[34px] px-2.5 rounded-lg bg-[#0B0E14]/80 hover:bg-[#1B2230] border border-white/15 font-sans font-semibold text-white inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3 h-3 text-[#E5A93C]" />
              Intro
            </button>
          </div>
        </div>
      )}

      {eventCtx.showType === 'semanal' && availableTitleShotsCount > 0 && onOpenSpecialEvents && (
        <div
          data-testid="pending-title-shots-banner"
          className="px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Crown className="w-4 h-4 text-[#E5A93C] shrink-0" />
            <span>
              Tienes <strong className="text-white">{availableTitleShotsCount}</strong> oportunidad(es) titular(es) lista(s) para el evento estelar.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenSpecialEvents();
            }}
            className="min-h-[34px] px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 font-semibold text-emerald-100 whitespace-nowrap cursor-pointer"
          >
            Canjear ahora
          </button>
        </div>
      )}

      {collabLeague && (
        <div className="px-4 py-3 rounded-xl bg-sky-500/10 border border-sky-400/35 flex items-center gap-3 text-xs text-sky-200">
          <Globe className="w-4 h-4 text-sky-400 shrink-0" />
          <span>
            Evento Conjunto activo con{' '}
            {onOpenLeague ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenLeague(collabLeague.id);
                }}
                className="font-bold text-white hover:text-[#E5A93C] hover:underline cursor-pointer"
              >
                {collabLeague.name}
              </button>
            ) : (
              <strong className="text-white">{collabLeague.name}</strong>
            )}{' '}
            ({COUNTRIES[collabLeague.country].name}): +0.25★ de calidad, +28% taquilla y +3,800 fans
            internacionales al emitir este show.
          </span>
        </div>
      )}

      <div className="rs-land-tight-pad rounded-xl bg-[#141923] border border-white/10 p-4 sm:px-5 space-y-2.5">
        <div className="rs-kpi-row-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          <div className="min-w-0">
            <div className="text-xs text-slate-400">Cartelera Lista</div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="font-mono-tabular text-xl font-bold text-white">
                {bookedValidCount} / {state.booking.length}
              </span>
              {savedCount > 0 && (
                <span className="text-xs font-medium text-emerald-400 font-mono-tabular">
                  {savedCount} guardados
                </span>
              )}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-400">Ingresos / Costo Est.</div>
            <div className="font-mono-tabular text-sm sm:text-[15px] font-bold mt-1 whitespace-nowrap">
              <span className="text-emerald-400">+${expectedRevenue.toLocaleString('es-ES')}</span>
              <span className="text-slate-500 mx-1">/</span>
              <span className="text-slate-200">-${estimatedCost.toLocaleString('es-ES')}</span>
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-400">Balance Proyectado</div>
            <div
              className={`font-mono-tabular text-xl font-bold mt-0.5 flex items-baseline gap-1.5 ${
                expectedProfit >= 0 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              <span>
                {expectedProfit >= 0 ? '+' : '-'}${Math.abs(expectedProfit).toLocaleString('es-ES')}
              </span>
              <span className="text-xs font-semibold text-slate-400">
                ({marginPct >= 0 ? '+' : ''}
                {marginPct}%)
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 min-w-0">
            {mainTitle && (
              <button
                type="button"
                disabled={!onOpenChampionship}
                onClick={() => {
                  if (!onOpenChampionship) return;
                  soundEngine.playClick();
                  onOpenChampionship(mainTitle.id);
                }}
                aria-label={`Ver detalles de ${mainTitle.name}`}
                className={`shrink-0 ${onOpenChampionship ? 'cursor-pointer hover:opacity-90' : ''}`}
              >
                <img
                  src={assetUrl(mainTitle.imageUrl)}
                  alt={mainTitle.name}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-cover border border-[#E5A93C]/40 bg-[#0B0E14]"
                />
              </button>
            )}
            <div className="min-w-0 flex-1">
              {mainTitle && onOpenChampionship ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenChampionship(mainTitle.id);
                  }}
                  className="text-xs text-slate-400 hover:text-[#E5A93C] hover:underline truncate block w-full text-left cursor-pointer"
                >
                  {mainTitle.name}
                </button>
              ) : (
                <div className="text-xs text-slate-400 truncate">
                  {mainTitle ? mainTitle.name : 'Campeón Principal'}
                </div>
              )}
              {mainChamp ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenProfile(mainChamp);
                  }}
                  className="text-xs sm:text-sm font-semibold text-[#E5A93C] hover:underline mt-0.5 truncate block w-full text-left cursor-pointer"
                >
                  {mainChamp.name} · OVR {mainChamp.ovr}
                </button>
              ) : (
                <div className="text-sm font-semibold text-slate-400 mt-0.5">Título Vacante</div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4 items-center pt-0.5">
          <div className="p-2.5 sm:p-3 rounded-xl bg-[#0B0E14]/90 border border-[#E5A93C]/35 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-400">Calidad Estimada</div>
              <div className="font-mono-tabular text-xl sm:text-2xl font-extrabold text-[#E5A93C] flex items-center gap-1.5 mt-0.5">
                <Star className="w-5 h-5 fill-[#E5A93C] text-[#E5A93C]" />
                {liveEstimatedShowStars > 0 ? `${liveEstimatedShowStars.toFixed(2)}★` : '—'}
              </div>
            </div>
            <div className="w-32 sm:w-44">
              <Meter
                label="Rating est."
                value={Math.min(100, Math.round((liveEstimatedShowStars / 5) * 100))}
                tone={
                  liveEstimatedShowStars >= 3.8
                    ? 'emerald'
                    : liveEstimatedShowStars >= 3.0
                    ? 'gold'
                    : 'sky'
                }
                size="sm"
              />
            </div>
          </div>

          <div className="px-3.5 py-2.5 rounded-xl bg-[#0B0E14]/80 border border-white/10 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-300 font-medium">
                {isPreDebut ? 'Proyección antes del debut:' : 'Proyección tras el show:'}
              </span>
              <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
                <span className="text-slate-400">${state.budget.toLocaleString('es-ES')}</span>
                <span className="text-slate-500">→</span>
                <span
                  className={`font-bold ${
                    projectedPostShowCash >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  ${projectedPostShowCash.toLocaleString('es-ES')}
                </span>
              </div>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#E5A93C] to-emerald-400 transition-all duration-200"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        </div>

        {(bookedFatiguedNames.length > 0 ||
          bookedInjuredNames.length > 0 ||
          repeatedMatchCount > 0 ||
          undefendedTitles.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {bookedInjuredNames.length > 0 && (
              <Badge tone="red">
                <AlertTriangle className="w-3 h-3" />
                Lesionado en cartelera: {bookedInjuredNames.join(', ')}
              </Badge>
            )}
            {bookedFatiguedNames.length > 0 && (
              <Badge tone="amber">
                <AlertTriangle className="w-3 h-3" />
                Fatiga (&lt;45%): {bookedFatiguedNames.join(', ')}
              </Badge>
            )}
            {repeatedMatchCount > 0 && (
              <Badge tone="amber">
                <AlertTriangle className="w-3 h-3" />
                {repeatedMatchCount}{' '}
                {repeatedMatchCount === 1
                  ? 'enfrentamiento repetido reciente'
                  : 'enfrentamientos repetidos recientes'}
              </Badge>
            )}
            {undefendedTitles.map((belt) => (
              <Badge key={belt.id} tone="sky">
                <Award className="w-3 h-3" />
                Sin defensa: {belt.name}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {injuredWrestlers.length > 0 && (
        <div className="px-4 py-3 rounded-lg bg-amber-500/10 border border-amber-500/25 flex items-center gap-3 text-xs text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            En enfermería:{' '}
            {injuredWrestlers.map((w, idx) => (
              <React.Fragment key={w.id}>
                {idx > 0 ? ', ' : ''}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenProfile(w);
                  }}
                  className="font-semibold text-white hover:text-[#E5A93C] hover:underline cursor-pointer"
                >
                  {w.name}
                </button>{' '}
                <span>({w.injuredWeeks} sem.)</span>
              </React.Fragment>
            ))}
            . Descansarán automáticamente esta semana.
          </span>
        </div>
      )}

      {fundraisingSpamRisk && (
        <div className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/35 flex items-center gap-3 text-xs text-red-200">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <span>
            {fundraisingCount > 1
              ? 'Penalización por exceso comercial: programar más de 1 segmento de Recaudar Fondos en el mismo show reduce la calificación y fatiga al público.'
              : 'Alerta de repetición: ya realizaste Recaudación de Fondos la semana pasada; repetirlo reducirá el ingreso y la reacción de la arena.'}
          </span>
        </div>
      )}
    </>
  );
};
