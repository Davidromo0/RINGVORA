import React from 'react';
import {
  AlertTriangle,
  Award,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Globe,
  Sparkles,
  Star,
  Trash2,
  X,
} from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { CareerState, Championship, RivalPromotion, Wrestler } from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { soundEngine } from '../../utils/audio';
import { DynamicEventCard } from '../DynamicEventCard';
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
}) => {
  const urgentAlerts = (state.satisfactionAlerts ?? []).filter((a) => !a.resolved && a.urgent);
  const projectedPostShowCash = state.budget + expectedProfit;
  const marginPct = expectedRevenue > 0 ? Math.round((expectedProfit / expectedRevenue) * 100) : 0;
  const isPreDebut = state.history.length === 0;

  return (
    <>
      <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#141923]">
        <img
          src={assetUrl('/src/assets/images/arena_hero_banner_1797350210202.webp')}
          alt="Arena del evento"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="rs-land-tight-pad relative p-5 sm:p-6 bg-gradient-to-r from-[#0B0E14]/95 via-[#0B0E14]/80 to-[#0B0E14]/65 flex flex-col md:flex-row md:items-center lg:items-end justify-between gap-3 lg:gap-4">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#E5A93C] mb-0.5">
              {isPPV
                ? `Evento Especial PPV · Semana ${state.week}`
                : `Show Semanal en Vivo · Semana ${state.week}`}
              {' · '}
              {COUNTRIES[state.brand.country].name}
            </div>
            <h1 className="rs-land-title font-display font-bold text-3xl sm:text-4xl text-white tracking-tight truncate">
              Cartelera de la Semana
            </h1>
            <p className="rs-land-hide text-sm text-slate-300 mt-1">
              Arma tus luchas, guarda cada combate para ver el resumen de la función y ajusta cualquier detalle cuando quieras.
            </p>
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
