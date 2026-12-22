import React, { useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Flame,
  Play,
  Sparkles,
  Trophy,
} from '../ui/icons';
import { getEventBrand } from '../../data/eventBranding';
import {
  MAGNO_EVENTO_CONFIG,
  MAGNO_EVENTO_NAME,
  getRoadToMagnoEvento,
} from '../../engine/specialEvents';
import type { CareerState } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { EventLogo, EventStingerOverlay } from '../events';

interface CumbreEternaPanelProps {
  career: CareerState;
  onCloseAndBook?: () => void;
}

export const CumbreEternaPanel: React.FC<CumbreEternaPanelProps> = ({
  career,
  onCloseAndBook,
}) => {
  const [stingerOpen, setStingerOpen] = useState(false);
  const road = getRoadToMagnoEvento(career);
  const brand = getEventBrand('magno_evento');
  const streaks = [...(career.magnoEventoStreaks ?? [])]
    .sort((a, b) => b.currentStreak - a.currentStreak || b.bestStreak - a.bestStreak || b.wins - a.wins)
    .slice(0, 8);
  const pastEditions = (career.completedSpecialEvents ?? []).filter(
    (r) => r.type === 'magno_evento'
  );
  const achievedCount = road.cardPreview.pillars.filter((p) => p.achieved).length;

  return (
    <div className="space-y-4" data-testid="events-tab-finale">
      {stingerOpen && (
        <EventStingerOverlay
          brandKey="magno_evento"
          title={road.editionLabel}
          subtitle={`Semana ${road.finaleWeek} · Estadio ×${MAGNO_EVENTO_CONFIG.crowdMult.toFixed(2)} · Hype ${road.hypeScore}/100`}
          onClose={() => setStingerOpen(false)}
        />
      )}

      {/* Hero Banner */}
      <div className={`relative overflow-hidden p-4 sm:p-5 rounded-2xl bg-gradient-to-br ${brand.surfaceGradientClass} border ${brand.borderClass} space-y-3`}>
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
            <EventLogo brandKey="magno_evento" size="xl" animated showAura />
            <div className="space-y-1 min-w-0">
              <div className="text-xs font-mono-tabular font-semibold text-[#E5A93C] flex items-center gap-1.5">
                <Crown className="w-4 h-4 shrink-0" />
                <span>
                  {road.isThisWeek
                    ? `¡HOY · Semana ${road.finaleWeek}!`
                    : road.isRoadActive
                    ? `Camino a ${road.editionLabel} · Faltan ${road.weeksRemaining} sem.`
                    : `Cierre de Temporada · Semana ${road.finaleWeek} (faltan ${road.weeksRemaining} sem.)`}
                </span>
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {road.editionLabel}
              </h3>
              <p className="text-xs italic text-amber-200/90">
                &ldquo;{brand.tagline}&rdquo;
              </p>
              <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
                El espectáculo más grande del año: estadio lleno, producción monumental, premios de temporada y 4 dinámicas exclusivas.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
            <button
              type="button"
              data-testid="play-cumbre-intro-btn"
              onClick={() => {
                soundEngine.playClick();
                setStingerOpen(true);
              }}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#0B0E14]/85 hover:bg-[#1B2230] border border-[#E5A93C]/50 text-[#E5A93C] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Ver intro
            </button>
            {onCloseAndBook && road.isThisWeek && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onCloseAndBook();
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#f0b84e] text-[#0B0E14] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Armar Cartelera
              </button>
            )}
          </div>
        </div>

        {/* Multipliers row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-white/10">
          <div className="p-2.5 rounded-xl bg-[#0B0E14]/70 border border-white/10">
            <div className="text-xs text-slate-400">Estadio / Público</div>
            <div className="font-mono-tabular text-sm font-bold text-[#E5A93C]">
              ×{MAGNO_EVENTO_CONFIG.crowdMult.toFixed(2)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0B0E14]/70 border border-white/10">
            <div className="text-xs text-slate-400">Taquilla / Merch</div>
            <div className="font-mono-tabular text-sm font-bold text-emerald-300">
              ×{MAGNO_EVENTO_CONFIG.ticketMult.toFixed(2)} / ×{MAGNO_EVENTO_CONFIG.merchMult.toFixed(2)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0B0E14]/70 border border-white/10">
            <div className="text-xs text-slate-400">Producción Extra</div>
            <div className="font-mono-tabular text-sm font-bold text-white">
              ${MAGNO_EVENTO_CONFIG.productionCost.toLocaleString('es-ES')}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#0B0E14]/70 border border-white/10">
            <div className="text-xs text-slate-400">Hype Anual</div>
            <div className="font-mono-tabular text-sm font-bold text-sky-300">
              {road.hypeScore} / 100
            </div>
          </div>
        </div>
      </div>

      {/* 4 Pillars Checklist */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
            Los 4 Pilares de {MAGNO_EVENTO_NAME}
          </span>
          <span className="text-xs font-mono-tabular text-[#E5A93C] whitespace-nowrap">
            {road.isThisWeek
              ? `${achievedCount}/4 activos · Impacto ${road.cardPreview.ratingDelta >= 0 ? '+' : ''}${road.cardPreview.ratingDelta.toFixed(2)}★`
              : `Bono máx. +0.93★ y +$${(MAGNO_EVENTO_CONFIG.redeemedShotCashBonus).toLocaleString('es-ES')}`}
          </span>
        </div>
        <div className="grid sm:grid-cols-2 gap-2.5">
          {road.cardPreview.pillars.map((pillar) => (
            <div
              key={pillar.id}
              data-testid={`magno-pillar-${pillar.id}`}
              className={`p-3 rounded-xl border space-y-1 ${
                pillar.achieved
                  ? 'bg-emerald-500/10 border-emerald-400/35'
                  : 'bg-[#10151E] border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  {pillar.achieved ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Flame className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                  {pillar.label}
                </span>
                <span
                  className={`text-xs font-mono-tabular font-bold shrink-0 ${
                    pillar.ratingDelta > 0
                      ? 'text-emerald-300'
                      : pillar.ratingDelta < 0 && road.isThisWeek
                      ? 'text-red-300'
                      : 'text-slate-400'
                  }`}
                >
                  {pillar.ratingDelta > 0 ? '+' : ''}
                  {pillar.ratingDelta.toFixed(2)}★
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-snug">{pillar.detail}</p>
            </div>
          ))}
        </div>
        <div className="text-xs text-slate-400 font-mono-tabular space-y-0.5 leading-relaxed">
          <div>
            <span className="text-emerald-300 font-semibold">Superar meta:</span>{' '}
            +7.500 fans · +{MAGNO_EVENTO_CONFIG.prestigeReward} prest. · +$45.000 · +{MAGNO_EVENTO_CONFIG.moraleSuperado} moral
          </div>
          <div>
            <span className="text-red-300 font-semibold">Decepción:</span>{' '}
            -4.000 fans · -{MAGNO_EVENTO_CONFIG.penaltyPrestige} prest. · {MAGNO_EVENTO_CONFIG.moraleDecepcion} moral
          </div>
        </div>
      </div>

      {/* Streaks Leaderboard */}
      <div className="rounded-xl bg-[#10151E] border border-white/10 overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-white flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-[#E5A93C]" />
            Rachas Históricas de {MAGNO_EVENTO_NAME}
          </span>
          <span className="text-xs text-slate-400 font-mono-tabular">
            {career.magnoEventoEditions ?? 0} edición(es)
          </span>
        </div>
        {streaks.length === 0 ? (
          <div className="p-3.5 text-xs text-slate-400">
            Aún no se ha celebrado la primera edición. Al ganar combates en {MAGNO_EVENTO_NAME}, las estrellas construyen rachas invictas (3+ otorga +2 prestigio global; romper una racha de 2+ genera impacto viral y +${MAGNO_EVENTO_CONFIG.streakBreakCashBonus.toLocaleString('es-ES')}).
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {streaks.map((rec, idx) => (
              <div
                key={rec.wrestlerId}
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span className="font-mono-tabular text-slate-400 w-5 shrink-0">#{idx + 1}</span>
                  <span className="font-bold text-white truncate">{rec.wrestlerName}</span>
                </div>
                <div className="flex items-center gap-3 font-mono-tabular shrink-0">
                  <span className="text-slate-300">
                    {rec.wins}-{rec.losses}
                  </span>
                  <span
                    className={
                      rec.currentStreak >= 3
                        ? 'text-[#E5A93C] font-bold'
                        : rec.currentStreak >= 2
                        ? 'text-emerald-300 font-semibold'
                        : 'text-slate-400'
                    }
                  >
                    Racha {rec.currentStreak} (máx {rec.bestStreak})
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Past Editions */}
      {pastEditions.length > 0 && (
        <div className="rounded-xl bg-[#10151E] border border-white/10 overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-white/10 text-xs font-semibold text-slate-200">
            Ediciones Celebradas
          </div>
          <div className="divide-y divide-white/10">
            {pastEditions.map((ed) => (
              <div key={ed.id} className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-white">{ed.name}</div>
                  <div className="text-slate-400 font-mono-tabular">
                    Semana {ed.week} · Fans {ed.fansDelta >= 0 ? '+' : ''}
                    {ed.fansDelta.toLocaleString('es-ES')} · Prest. {ed.prestigeDelta >= 0 ? '+' : ''}
                    {ed.prestigeDelta}
                  </div>
                </div>
                <span
                  className={`font-mono-tabular font-bold ${
                    ed.verdict === 'superado'
                      ? 'text-[#E5A93C]'
                      : ed.verdict === 'cumplido'
                      ? 'text-emerald-300'
                      : 'text-red-300'
                  }`}
                >
                  {ed.rating.toFixed(2)}★
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
