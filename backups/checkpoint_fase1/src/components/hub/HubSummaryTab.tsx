import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDot,
  FileWarning,
  HeartPulse,
  Newspaper,
  Sparkles,
  Trophy,
} from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { CareerState, IncomingTransferOffer, WorkspaceTab, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { Badge, Card, CardHeader, Meter } from '../ui';

interface HubSummaryTabProps {
  state: CareerState;
  playerGlobalRank: number;
  playerPower: number;
  bookedCount: number;
  bookingComplete: boolean;
  pendingIncomingOffers: IncomingTransferOffer[];
  expiringContracts: Wrestler[];
  injuredList: Wrestler[];
  fatiguedList: Wrestler[];
  showRankingsDrawer: boolean;
  onToggleRankings: () => void;
  onAutoBook: () => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onOpenIncomingOffers?: () => void;
  onOpenProfile: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenLeague?: (leagueId: string) => void;
}

export const HubSummaryTab: React.FC<HubSummaryTabProps> = ({
  state,
  playerGlobalRank,
  playerPower,
  bookedCount,
  bookingComplete,
  pendingIncomingOffers,
  expiringContracts,
  injuredList,
  fatiguedList,
  showRankingsDrawer,
  onToggleRankings,
  onAutoBook,
  onNavigateTab,
  onOpenIncomingOffers,
  onOpenProfile,
  onOpenLeague,
}) => {
  const promotionRankings = [
    {
      id: 'player',
      name: state.brand.name,
      country: state.brand.country,
      prestige: state.prestige,
      power: playerPower,
      fans: state.fans,
      isPlayer: true,
    },
    ...state.leagues.map((l) => ({
      id: l.id,
      name: l.name,
      country: l.country,
      prestige: l.prestige,
      power: l.powerRating,
      fans: l.fans,
      isPlayer: false,
    })),
  ]
    .sort((a, b) => b.power * 0.6 + b.prestige * 0.4 - (a.power * 0.6 + a.prestige * 0.4))
    .slice(0, 6);

  const worldWrestlers = [
    ...state.roster.map((w) => ({
      wrestler: w,
      promotion: state.brand.shortCode,
      leagueId: 'player',
      isOwned: true,
    })),
    ...state.leagues.flatMap((l) =>
      (l.roster?.length ? l.roster : l.topStars).map((w) => ({
        wrestler: w,
        promotion: l.shortCode,
        leagueId: l.id,
        isOwned: false,
      }))
    ),
  ]
    .filter((entry) => !entry.wrestler.retired)
    .sort(
      (a, b) =>
        (b.wrestler.ovr ?? 70) - (a.wrestler.ovr ?? 70) ||
        b.wrestler.popularity - a.wrestler.popularity
    )
    .slice(0, 6);

  return (
    <div className="space-y-5">
      <div data-tour="next-step">
        <Card padding="md" accent="emerald">
          <CardHeader
            title="Hoja de ruta semanal"
            subtitle={`Semana ${state.week} · Prioridades antes de emitir`}
            icon={<CheckCircle2 className="w-5 h-5 text-emerald-400" />}
            action={
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onAutoBook();
                  onNavigateTab('cartelera');
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#E5A93C]" />
                Auto-Armar Show
              </button>
            }
          />
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {state.pendingEvent ? (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">
                    {state.pendingEvent ? 'Evento por resolver' : 'Sin incidentes pendientes'}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {state.pendingEvent ? state.pendingEvent.title : 'Vestidor controlado'}
                  </div>
                </div>
              </div>
              {state.pendingEvent && <Badge tone="amber">Urgente</Badge>}
            </div>

            {pendingIncomingOffers.length > 0 && (
              <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/45 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ArrowRightLeft className="w-4 h-4 text-[#E5A93C] shrink-0" />
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">
                      {pendingIncomingOffers.length} oferta(s) por tus luchadores
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {pendingIncomingOffers[0].fromLeagueShortCode} · +$
                      {pendingIncomingOffers[0].cashOffer.toLocaleString('es-ES')}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    if (onOpenIncomingOffers) onOpenIncomingOffers();
                    else onNavigateTab('mercado');
                  }}
                  className="px-3 py-2 min-h-[44px] rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-xs font-bold text-[#0B0E14] shrink-0 cursor-pointer"
                >
                  Negociar
                </button>
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {expiringContracts.length > 0 ? (
                  <FileWarning className="w-4 h-4 text-amber-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">
                    {expiringContracts.length > 0
                      ? `${expiringContracts.length} contrato(s) por vencer`
                      : 'Contratos asegurados'}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {expiringContracts[0]
                      ? `${expiringContracts[0].name} (${expiringContracts[0].contractWeeks} sem.)`
                      : 'Todos > 12 semanas'}
                  </div>
                </div>
              </div>
              {expiringContracts[0] && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenProfile(expiringContracts[0], true);
                  }}
                  className="px-3 py-2 min-h-[44px] rounded-lg bg-[#141923] border border-white/15 hover:border-[#E5A93C] text-xs font-semibold text-[#E5A93C] shrink-0 cursor-pointer"
                >
                  Renovar
                </button>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {injuredList.length > 0 || fatiguedList.length > 0 ? (
                  <HeartPulse className="w-4 h-4 text-red-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">
                    {injuredList.length > 0
                      ? `${injuredList.length} baja(s) médica(s)`
                      : fatiguedList.length > 0
                      ? `${fatiguedList.length} con fatiga alta`
                      : 'Plantilla al 100%'}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {injuredList[0]
                      ? `${injuredList[0].name} (${injuredList[0].injuredWeeks} sem.)`
                      : fatiguedList[0]
                      ? `${fatiguedList[0].name} (${fatiguedList[0].stamina}% energía)`
                      : 'Listos para competir'}
                  </div>
                </div>
              </div>
              {(injuredList.length > 0 || fatiguedList.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onNavigateTab('roster');
                  }}
                  className="px-3 py-2 min-h-[44px] rounded-lg bg-[#141923] border border-white/15 hover:border-[#E5A93C] text-xs font-semibold text-slate-200 shrink-0 cursor-pointer"
                >
                  Plantilla
                </button>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/30 space-y-2.5 md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {bookingComplete ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <CircleDot className="w-4 h-4 text-[#E5A93C] shrink-0" />
                  )}
                  <span className="font-semibold text-white truncate">
                    Reservar cartelera del show
                  </span>
                </div>
                <span className="font-mono-tabular font-bold text-[#E5A93C] shrink-0">
                  {bookedCount}/{state.booking.length}
                </span>
              </div>
              <Meter
                value={bookedCount}
                max={Math.max(1, state.booking.length)}
                tone={bookingComplete ? 'emerald' : 'gold'}
                showValue={false}
                size="xs"
              />
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onNavigateTab('cartelera');
                }}
                className="w-full sm:w-auto min-h-[44px] px-4 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {bookingComplete ? 'Revisar y Emitir Show' : 'Ir a Armar Cartelera'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </Card>
      </div>

      {/* Collapsible Power Rankings & World Top P4P */}
      <Card padding="md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Trophy className="w-5 h-5 text-[#E5A93C] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display font-bold text-lg text-white truncate">
                Panorama Mundial · Rankings y Top P4P
              </h3>
              <p className="text-xs text-slate-400 truncate">
                Comparativa de empresas (#{playerGlobalRank} global) y estrellas OVR del circuito
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleRankings();
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <span>{showRankingsDrawer ? 'Ocultar detalle' : 'Ver más'}</span>
            {showRankingsDrawer ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>

        {showRankingsDrawer && (
          <div className="mt-5 pt-5 border-t border-white/10 grid lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-lg font-bold text-white flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#E5A93C]" />
                  Power Rankings · Empresas
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onNavigateTab('rivales');
                  }}
                  className="text-xs font-medium text-[#E5A93C] hover:underline cursor-pointer"
                >
                  Ver 11 ligas
                </button>
              </div>
              <div className="divide-y divide-white/10">
                {promotionRankings.map((promo, idx) => (
                  <button
                    key={promo.id}
                    type="button"
                    disabled={!onOpenLeague}
                    onClick={() => {
                      if (!onOpenLeague) return;
                      soundEngine.playClick();
                      onOpenLeague(promo.isPlayer ? 'player' : promo.id);
                    }}
                    className={`w-full py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left rounded-lg px-1 transition-colors ${
                      onOpenLeague ? 'hover:bg-white/5 cursor-pointer' : ''
                    } ${promo.isPlayer ? 'text-[#E5A93C]' : 'text-slate-200'}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-tabular text-xs font-bold w-5 text-slate-400">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {promo.name} {promo.isPlayer ? '(Tú)' : ''}
                        </div>
                        <div className="text-xs text-slate-400">
                          {COUNTRIES[promo.country].flagLabel} · {(promo.fans / 1000).toFixed(1)}k fans
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono-tabular shrink-0">
                      <div className="text-xs font-bold">{promo.power} PWR</div>
                      <div className="text-xs text-slate-400">Prestigio {promo.prestige}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-lg font-bold text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-sky-400" />
                  Top Mundial P4P (OVR)
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onNavigateTab('noticias');
                  }}
                  className="text-xs font-medium text-[#E5A93C] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Newspaper className="w-3.5 h-3.5" />
                  Redacción
                </button>
              </div>
              <div className="divide-y divide-white/10">
                {worldWrestlers.map(({ wrestler, promotion, leagueId, isOwned }, idx) => (
                  <div
                    key={wrestler.id}
                    className="w-full py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left rounded-lg px-1"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="font-mono-tabular text-xs font-bold w-4 text-slate-400 shrink-0">
                        {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenProfile(wrestler, isOwned);
                        }}
                        aria-label={`Ver perfil de ${wrestler.name}`}
                        className="shrink-0 cursor-pointer hover:opacity-90"
                      >
                        <WrestlerAvatar wrestler={wrestler} size="sm" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenProfile(wrestler, isOwned);
                          }}
                          className="text-xs font-semibold text-white hover:text-[#E5A93C] hover:underline truncate block max-w-full text-left cursor-pointer"
                        >
                          {wrestler.name}
                        </button>
                        <div className="text-xs text-slate-400 truncate flex items-center gap-1">
                          {onOpenLeague ? (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                onOpenLeague(leagueId);
                              }}
                              className="text-sky-400 hover:text-[#E5A93C] hover:underline font-medium cursor-pointer shrink-0"
                            >
                              {promotion}
                            </button>
                          ) : (
                            <span>{promotion}</span>
                          )}
                          <span className="truncate">
                            · {wrestler.division} · {wrestler.style}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono-tabular text-base font-extrabold text-[#E5A93C]">
                        {wrestler.ovr}
                      </div>
                      <div className="text-xs text-slate-400">OVR</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
