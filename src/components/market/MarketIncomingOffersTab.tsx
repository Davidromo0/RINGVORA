import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  Clock,
  DollarSign,
  Handshake,
  MessageSquarePlus,
  X,
} from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { calculateWrestlerOvr } from '../../data/wrestlerFactory';
import {
  estimateCounterAcceptance,
  getIncomingOfferCounterCeiling,
} from '../../engine/incomingOffers';
import {
  CareerState,
  IncomingTransferOffer,
  Wrestler,
} from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { CurrencyInput } from '../CurrencyInput';
import { Badge, Card, CardBody, EmptyState } from '../ui';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { useI18n } from '../../i18n';

interface MarketIncomingOffersTabProps {
  state: CareerState;
  onResolveIncomingOffer: (offerId: string, decision: 'accept' | 'reject') => void;
  onCounterIncomingOffer: (
    offerId: string,
    requestedCash: number
  ) => { ok: boolean; accepted: boolean; walkedAway?: boolean; message: string };
  onOpenProfile: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenLeague?: (leagueId: string) => void;
}

const OFFER_TYPE_META: Record<
  IncomingTransferOffer['type'],
  { label: string; tone: 'gold' | 'sky' | 'emerald' }
> = {
  traspaso: { label: 'Compra Definitiva', tone: 'gold' },
  cesion: { label: 'Solicitud de Cesión', tone: 'sky' },
  intercambio: { label: 'Intercambio + Efectivo', tone: 'emerald' },
};

export const MarketIncomingOffersTab: React.FC<MarketIncomingOffersTabProps> = ({
  state,
  onResolveIncomingOffer,
  onCounterIncomingOffer,
  onOpenProfile,
  onOpenLeague,
}) => {
  const { t } = useI18n();
  const pendingOffers = (state.incomingOffers ?? []).filter((o) => o.status === 'pendiente');
  const [counterDrafts, setCounterDrafts] = useState<Record<string, number>>({});
  const [openCounterId, setOpenCounterId] = useState<string | null>(null);
  const [counterFeedback, setCounterFeedback] = useState<
    Record<string, { ok: boolean; text: string }>
  >({});

  if (pendingOffers.length === 0) {
    return (
      <EmptyState
        icon={<Handshake className="w-6 h-6" />}
        title="Sin ofertas entrantes esta semana"
        description="Las 11 promotoras monitorean semanalmente a tus luchadores con alto momentum, contratos cortos o descontento para enviarte ofertas de traspaso, trueque o cesión."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#141923] border border-[#E5A93C]/30 p-3.5 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
        <span>
          Tienes <strong className="text-[#E5A93C]">{pendingOffers.length}</strong>{' '}
          {pendingOffers.length === 1 ? 'propuesta formal' : 'propuestas formales'} de clubes
          rivales esperando respuesta en oficina.
        </span>
        <span className="text-slate-400">
          Cada oferta expira al llegar su semana límite si no respondes.
        </span>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {pendingOffers.map((offer) => {
          const target = state.roster.find((w) => w.id === offer.targetWrestlerId);
          const buyerLeague = state.leagues.find((l) => l.id === offer.fromLeagueId);
          const swapWrestler =
            offer.type === 'intercambio' && offer.offeredRivalWrestlerId && buyerLeague
              ? buyerLeague.roster.find((rw) => rw.id === offer.offeredRivalWrestlerId)
              : undefined;

          const typeMeta = OFFER_TYPE_META[offer.type];
          const weeksLeft = Math.max(0, offer.expiresWeek - state.week);
          const ceiling = getIncomingOfferCounterCeiling(state, offer);
          const defaultCounter = Math.min(
            Math.max(offer.cashOffer + 4000, Math.round((offer.cashOffer * 1.18) / 500) * 500),
            Math.max(offer.cashOffer + 5000, Math.round((ceiling * 1.05) / 500) * 500)
          );
          const draftCash = counterDrafts[offer.id] ?? defaultCounter;
          const est = estimateCounterAcceptance(state, offer, draftCash);
          const isCounterOpen = openCounterId === offer.id;
          const feedback = counterFeedback[offer.id];
          const blockedByRosterFloor =
            offer.type !== 'intercambio' && state.roster.length - 1 < 7;

          return (
            <Card key={offer.id} padding="md" className="border-white/15">
              <CardBody className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={typeMeta.tone}>{typeMeta.label}</Badge>
                      <Badge tone="neutral">
                        {COUNTRIES[offer.fromLeagueCountry]?.flagLabel ?? offer.fromLeagueCountry} ·{' '}
                        {offer.fromLeagueShortCode}
                      </Badge>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                      {onOpenLeague ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenLeague(offer.fromLeagueId);
                          }}
                          className="font-display text-xl font-bold text-white hover:text-[#E5A93C] hover:underline text-left cursor-pointer"
                        >
                          {offer.fromLeagueName}
                        </button>
                      ) : (
                        <h3 className="font-display text-xl font-bold text-white">
                          {offer.fromLeagueName}
                        </h3>
                      )}
                    </div>
                    <div className="text-xs text-slate-400">
                      GM {offer.fromGmName} · Prestigio {offer.fromLeaguePrestige}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="inline-flex items-center gap-1 text-xs text-amber-300 font-mono-tabular">
                      <Clock className="w-3.5 h-3.5" />
                      {weeksLeft === 0 ? 'Última sem.' : `${weeksLeft} sem.`}
                    </div>
                    <div className="font-mono-tabular text-xl font-extrabold text-emerald-400 mt-0.5">
                      +${offer.cashOffer.toLocaleString('es-ES')}
                    </div>
                  </div>
                </div>

                {/* Target Player Wrestler */}
                {target && (
                  <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onOpenProfile(target, true);
                      }}
                      className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
                    >
                      <WrestlerAvatar wrestler={target} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs uppercase tracking-wider text-slate-400">
                          Tu Luchador Solicitado
                        </div>
                        <div className="text-sm font-bold text-white group-hover:text-[#E5A93C] truncate">
                          {target.name}
                        </div>
                        <div className="text-xs text-slate-400 font-mono-tabular">
                          OVR {target.ovr ?? calculateWrestlerOvr(target)} · $
                          {target.salary.toLocaleString('es-ES')}/s · {target.contractWeeks} sem.
                        </div>
                      </div>
                    </button>
                    <div className="text-right shrink-0 text-xs">
                      <div className="text-slate-400">Moral</div>
                      <div
                        className={`font-mono-tabular font-bold ${
                          target.morale < 55 ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        {target.morale}%
                      </div>
                    </div>
                  </div>
                )}

                {/* Swap Rival Wrestler if applicable */}
                {offer.type === 'intercambio' && offer.offeredRivalWrestlerName && (
                  <div className="p-3 rounded-xl bg-[#0B0E14] border border-emerald-500/30 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {swapWrestler ? (
                        <WrestlerAvatar wrestler={swapWrestler} size="sm" />
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-emerald-500/15 flex items-center justify-center shrink-0">
                          <ArrowRightLeft className="w-4 h-4 text-emerald-400" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
                          Luchador Incluido en el Trueque
                        </div>
                        {swapWrestler ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onOpenProfile(swapWrestler, false);
                            }}
                            className="text-sm font-bold text-white hover:text-[#E5A93C] hover:underline truncate block text-left cursor-pointer"
                          >
                            {swapWrestler.name}
                          </button>
                        ) : (
                          <div className="text-sm font-bold text-white truncate">
                            {offer.offeredRivalWrestlerName}
                          </div>
                        )}
                        <div className="text-xs text-slate-400 font-mono-tabular">
                          OVR {offer.offeredRivalWrestlerOvr ?? swapWrestler?.ovr ?? 72}
                          {swapWrestler ? ` · ${swapWrestler.style} · ${swapWrestler.age} años` : ''}
                        </div>
                      </div>
                    </div>
                    <Badge tone="emerald">Llega a tu roster</Badge>
                  </div>
                )}

                {offer.type === 'cesion' && (
                  <div className="p-3 rounded-xl bg-[#0B0E14] border border-sky-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-sky-300 font-medium">
                      Duración de cesión: <strong>{offer.loanWeeks ?? 6} semanas</strong>
                    </span>
                    <span className="text-slate-300 font-mono-tabular">
                      Salario cubierto: {offer.loanSalarySharePct ?? 90}%
                    </span>
                  </div>
                )}

                <div className="space-y-2 bg-[#0B0E14]/70 p-3 rounded-xl border border-white/5 text-xs">
                  <p className="text-slate-300 leading-relaxed">{offer.reason}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 font-mono-tabular pt-1 border-t border-white/5">
                    {offer.marketValuation !== undefined && (
                      <span>
                        {t('market.incoming.valuation')}:{' '}
                        <strong className="text-white">
                          ${offer.marketValuation.toLocaleString('es-ES')}
                        </strong>
                      </span>
                    )}
                    {offer.acceptanceProbabilityPct !== undefined && (
                      <span>
                        {t('market.incoming.acceptProb')}:{' '}
                        <strong className="text-[#E5A93C]">
                          {offer.acceptanceProbabilityPct}%
                        </strong>
                      </span>
                    )}
                    <span>
                      {t('market.incoming.deadline', { week: offer.expiresWeek })}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/5">
                    {offer.proposedRole && (
                      <Badge tone="sky">Rol ofrecido: {offer.proposedRole}</Badge>
                    )}
                    {offer.buyerImportance && (
                      <Badge tone="gold">Prioridad: {offer.buyerImportance}</Badge>
                    )}
                    {offer.wrestlerInterest && (
                      <Badge
                        tone={
                          offer.wrestlerInterest === 'quiere_salir'
                            ? 'red'
                            : offer.wrestlerInterest === 'quiere_quedarse'
                            ? 'emerald'
                            : 'amber'
                        }
                      >
                        {offer.wrestlerInterest === 'quiere_salir'
                          ? `Quiere salir (${offer.wrestlerAcceptancePct ?? 70}%)`
                          : offer.wrestlerInterest === 'quiere_quedarse'
                          ? `Prefiere quedarse (${offer.wrestlerAcceptancePct ?? 25}%)`
                          : `Indeciso (${offer.wrestlerAcceptancePct ?? 50}%)`}
                      </Badge>
                    )}
                    {offer.interestBreakdown && (
                      <Badge tone="neutral">
                        {t('market.incoming.interestTitle')}: {offer.interestBreakdown.interest}/100
                      </Badge>
                    )}
                  </div>
                  {offer.wrestlerOpinion && (
                    <p className="text-xs text-slate-400 italic">
                      {target?.name ?? offer.targetWrestlerName}: "{offer.wrestlerOpinion}"
                    </p>
                  )}
                </div>

                {feedback && (
                  <div
                    className={`p-2.5 rounded-xl border text-xs ${
                      feedback.ok
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                        : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                {/* Counter-Offer Editor */}
                {isCounterOpen && !offer.counterUsed && (
                  <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/40 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#E5A93C] flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5" />
                        Pedir Compensación Económica
                      </span>
                      <Badge tone={est.tone}>{est.label}</Badge>
                    </div>
                    <div className="space-y-2">
                      <input
                        type="range"
                        min={offer.cashOffer + 1000}
                        max={Math.max(offer.cashOffer + 10000, Math.round((ceiling * 1.45) / 500) * 500)}
                        step={500}
                        value={draftCash}
                        onChange={(e) =>
                          setCounterDrafts((prev) => ({
                            ...prev,
                            [offer.id]: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-[#E5A93C] cursor-pointer"
                      />
                      <CurrencyInput
                        value={draftCash}
                        min={offer.cashOffer + 500}
                        max={Math.max(offer.cashOffer + 50000, Math.round((ceiling * 1.8) / 500) * 500)}
                        step={500}
                        showStepButtons
                        ariaLabel={`Contraoferta económica por ${offer.targetWrestlerName}`}
                        onChange={(val) =>
                          setCounterDrafts((prev) => ({
                            ...prev,
                            [offer.id]: val,
                          }))
                        }
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setOpenCounterId(null)}
                        className="px-3 min-h-[38px] rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-300 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          const res = onCounterIncomingOffer(offer.id, draftCash);
                          setCounterFeedback((prev) => ({
                            ...prev,
                            [offer.id]: { ok: res.accepted, text: res.message },
                          }));
                          setOpenCounterId(null);
                        }}
                        className="px-3.5 min-h-[38px] rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold cursor-pointer"
                      >
                        Enviar Contraoferta
                      </button>
                    </div>
                  </div>
                )}

                {blockedByRosterFloor && (
                  <div className="text-xs text-amber-300">
                    Mínimo operativo requerido: necesitas al menos 7 luchadores en plantilla para
                    aceptar salidas sin intercambio.
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={blockedByRosterFloor}
                    onClick={() => {
                      soundEngine.playSignContract();
                      onResolveIncomingOffer(offer.id, 'accept');
                    }}
                    className="flex-1 min-h-[44px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-[#0B0E14] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Aceptar (+${offer.cashOffer.toLocaleString('es-ES')})
                  </button>

                  {!offer.counterUsed && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setOpenCounterId(isCounterOpen ? null : offer.id);
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-[#E5A93C]/45 text-xs font-semibold text-[#E5A93C] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquarePlus className="w-4 h-4" />
                      Contraofertar
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onResolveIncomingOffer(offer.id, 'reject');
                    }}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#0B0E14] hover:bg-red-500/15 border border-white/15 hover:border-red-500/40 text-xs font-semibold text-slate-300 hover:text-red-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    Rechazar
                  </button>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
