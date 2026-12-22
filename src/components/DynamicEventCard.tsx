import React from 'react';
import { Zap, Globe, History, Building2, User } from './ui/icons';
import { DynamicEvent, RivalPromotion, Wrestler } from '../types/game';
import { WrestlerAvatar } from './WrestlerAvatar';
import { soundEngine } from '../utils/audio';
import { assetUrl } from '../utils/assets';

interface DynamicEventCardProps {
  event: DynamicEvent;
  involvedWrestler?: Wrestler;
  secondaryWrestler?: Wrestler;
  leagues?: RivalPromotion[];
  onOpenWrestler?: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenLeague?: (leagueId: string) => void;
  onChoose: (optionId: string) => void;
}

export const DynamicEventCard: React.FC<DynamicEventCardProps> = ({
  event,
  involvedWrestler,
  secondaryWrestler,
  leagues = [],
  onOpenWrestler,
  onOpenLeague,
  onChoose,
}) => {
  const isUsaOffer = event.category === 'usa_offer';
  const isLegend = event.category === 'leyenda';
  const isIntercompany = event.category === 'interempresa';
  const matchedLeague = leagues.find(
    (l) =>
      event.title.includes(l.name) ||
      event.description.includes(l.name) ||
      event.title.includes(l.shortCode)
  );

  return (
    <div
      className={`rounded-xl bg-[#1B2230] border overflow-hidden grid md:grid-cols-12 items-stretch ${
        isUsaOffer || isIntercompany
          ? 'border-sky-400/60'
          : isLegend
          ? 'border-[#E5A93C]/70'
          : 'border-[#E5A93C]/45'
      }`}
    >
      <div className="md:col-span-3 relative min-h-[160px] bg-[#141923]">
        {event.imageUrl ? (
          <img
            src={assetUrl(event.imageUrl)}
            alt={event.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top"
          />
        ) : involvedWrestler ? (
          involvedWrestler.portraitUrl ? (
            <img
              src={assetUrl(involvedWrestler.portraitUrl)}
              alt={involvedWrestler.name}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <div className="w-full h-full">
              <WrestlerAvatar wrestler={involvedWrestler} size="card" />
            </div>
          )
        ) : (
          <img
            src={assetUrl('/src/assets/images/arena_hero_banner_1797350210202.webp')}
            alt={event.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-[#1B2230] via-transparent to-transparent" />
      </div>

      <div className="md:col-span-9 p-5 flex flex-col justify-between gap-4">
        <div>
          <div
            className={`flex items-center gap-2 text-xs font-semibold mb-1 ${
              isUsaOffer || isIntercompany ? 'text-sky-400' : 'text-[#E5A93C]'
            }`}
          >
            {isUsaOffer || isIntercompany ? (
              <Globe className="w-3.5 h-3.5" />
            ) : isLegend ? (
              <History className="w-3.5 h-3.5" />
            ) : (
              <Zap className="w-3.5 h-3.5" />
            )}
            <span>
              {isUsaOffer
                ? 'Oferta de Fichaje Internacional (EE. UU.)'
                : isIntercompany
                ? 'Evento Inter-Empresa del Circuito'
                : isLegend
                ? 'Regreso Especial de Leyenda Retirada'
                : event.category === 'contrato'
                ? 'Reunión Contractual Urgente'
                : 'Evento Dinámico de la Semana'}
            </span>
          </div>
          <h3 className="font-display text-2xl font-bold text-white leading-tight">
            {event.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
            {event.description}
          </p>
          {((involvedWrestler && onOpenWrestler) ||
            (secondaryWrestler && onOpenWrestler) ||
            (matchedLeague && onOpenLeague)) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
              {involvedWrestler && onOpenWrestler && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenWrestler(involvedWrestler, !involvedWrestler.retired);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B0E14] border border-white/15 hover:border-[#E5A93C] text-slate-200 hover:text-[#E5A93C] font-medium cursor-pointer"
                >
                  <User className="w-3 h-3 text-[#E5A93C]" />
                  Perfil de {involvedWrestler.name}
                </button>
              )}
              {secondaryWrestler && onOpenWrestler && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenWrestler(secondaryWrestler, !secondaryWrestler.retired);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B0E14] border border-white/15 hover:border-[#E5A93C] text-slate-200 hover:text-[#E5A93C] font-medium cursor-pointer"
                >
                  <User className="w-3 h-3 text-sky-400" />
                  Perfil de {secondaryWrestler.name}
                </button>
              )}
              {matchedLeague && onOpenLeague && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenLeague(matchedLeague.id);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B0E14] border border-white/15 hover:border-sky-400 text-sky-300 hover:text-[#E5A93C] font-medium cursor-pointer"
                >
                  <Building2 className="w-3 h-3" />
                  Ver {matchedLeague.name}
                </button>
              )}
            </div>
          )}
        </div>

        <div
          className={`grid gap-3 ${
            event.options.length === 4
              ? 'sm:grid-cols-2'
              : event.options.length >= 3
              ? 'sm:grid-cols-3'
              : 'sm:grid-cols-2'
          }`}
        >
          {event.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onChoose(opt.id);
              }}
              className="text-left p-3 rounded-lg bg-[#0B0E14] hover:bg-[#141923] border border-white/15 hover:border-[#E5A93C] transition-colors cursor-pointer"
            >
              <div className="text-xs font-semibold text-white">{opt.label}</div>
              <div className="text-xs text-[#E5A93C] mt-0.5">{opt.effectHint}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
