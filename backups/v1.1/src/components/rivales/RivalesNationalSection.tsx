import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Megaphone, ShieldAlert, Trophy } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { resolveRivalGm } from '../../data/gms';
import { getGmLeagueRelationStatus } from '../../engine/gmSystem';
import { evaluateCompanyCommercialAccess } from '../../engine/negotiations';
import { CareerState, RivalPromotion, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { Badge, Card, CardBody, CardHeader } from '../ui';
import {
  DomesticStandingRow,
  MOOD_META,
  RankDeltaBadge,
  STRATEGY_META,
} from './rivalesMeta';

interface RivalesNationalSectionProps {
  state: CareerState;
  standings: DomesticStandingRow[];
  domesticLeagues: RivalPromotion[];
  domesticRankDeltas: Record<string, number>;
  globalRankDeltas: Record<string, number>;
  onLaunchMarketing: () => void;
  onCounterProgram: () => void;
  onInspectCompany: (league: RivalPromotion) => void;
  onOpenProfile: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenWrestlerByRef?: (wrestlerId?: string, wrestlerName?: string) => void;
  onOpenLeague?: (leagueId: string) => void;
}

export const RivalesNationalSection: React.FC<RivalesNationalSectionProps> = ({
  state,
  standings,
  domesticLeagues,
  domesticRankDeltas,
  globalRankDeltas,
  onLaunchMarketing,
  onCounterProgram,
  onInspectCompany,
  onOpenProfile,
  onOpenWrestlerByRef,
  onOpenLeague,
}) => {
  const [expandedLeagueIds, setExpandedLeagueIds] = useState<Record<string, boolean>>({});
  const toggleLeagueExpand = (id: string) =>
    setExpandedLeagueIds((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title={`Clasificación Nacional — ${COUNTRIES[state.brand.country].name}`}
          subtitle={
            domesticLeagues.length > 0
              ? 'Comparativa semanal por fans, rating de TV y flechas de movimiento'
              : 'Única promoción activa en tu país'
          }
          icon={<Trophy className="w-5 h-5" />}
        />

        <div className="md:hidden divide-y divide-white/10">
          {standings.map((row, idx) => {
            const delta = domesticRankDeltas[row.id] ?? 0;
            return (
              <div
                key={row.id}
                className={`p-4 space-y-2.5 ${row.isPlayer ? 'bg-[#E5A93C]/8' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-tabular text-sm font-bold text-[#E5A93C] shrink-0">
                      #{idx + 1}
                    </span>
                    <RankDeltaBadge delta={delta} />
                    {onOpenLeague ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenLeague(row.isPlayer ? 'player' : row.id);
                        }}
                        className="font-semibold text-sm text-white hover:text-[#E5A93C] truncate text-left cursor-pointer"
                      >
                        {row.name}
                      </button>
                    ) : (
                      <span className="font-semibold text-sm text-white truncate">{row.name}</span>
                    )}
                    {row.isPlayer && <Badge tone="gold">Tú</Badge>}
                  </div>
                  <span className="font-mono-tabular text-sm font-bold text-[#E5A93C] shrink-0">
                    {row.weeklyRating.toFixed(2)}★
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-300 truncate">
                    Campeón: <strong className="text-white">{row.championName}</strong>
                  </span>
                  <span className="font-mono-tabular text-slate-300">
                    P{row.prestige} · {row.fans.toLocaleString('es-ES')} fans
                  </span>
                </div>

                {row.leagueRef && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onInspectCompany(row.leagueRef!);
                    }}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 hover:border-[#E5A93C] text-xs font-semibold text-sky-300 hover:text-[#E5A93C] cursor-pointer"
                  >
                    Inspeccionar Plantel y Títulos
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs text-slate-400 bg-[#0B0E14]/50">
                <th className="py-3 px-4 font-medium">#</th>
                <th className="py-3 px-4 font-medium">Mov.</th>
                <th className="py-3 px-4 font-medium">Promoción</th>
                <th className="py-3 px-4 font-medium">Campeón Principal</th>
                <th className="py-3 px-4 font-medium text-right">Último Rating</th>
                <th className="py-3 px-4 font-medium text-right">Prestigio</th>
                <th className="py-3 px-4 font-medium text-right">Fans Totales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-sm">
              {standings.map((row, idx) => (
                <tr
                  key={row.id}
                  className={
                    row.isPlayer ? 'bg-[#E5A93C]/8' : 'hover:bg-white/[0.03] transition-colors'
                  }
                >
                  <td className="py-3.5 px-4 font-mono-tabular font-bold text-slate-300">
                    {idx + 1}
                  </td>
                  <td className="py-3.5 px-4">
                    <RankDeltaBadge delta={domesticRankDeltas[row.id] ?? 0} />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-white flex flex-wrap items-center gap-2">
                      {onOpenLeague ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenLeague(row.isPlayer ? 'player' : row.id);
                          }}
                          className="hover:text-[#E5A93C] hover:underline text-left cursor-pointer"
                        >
                          {row.name}
                        </button>
                      ) : (
                        <span>{row.name}</span>
                      )}
                      {row.isPlayer && <Badge tone="gold">Tú</Badge>}
                      <span className="text-xs font-normal text-slate-400">· {row.city}</span>
                      {row.leagueRef && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onInspectCompany(row.leagueRef!);
                          }}
                          className="px-2 py-0.5 rounded bg-[#0B0E14] border border-white/15 hover:border-[#E5A93C] text-xs font-medium text-sky-300 hover:text-[#E5A93C] cursor-pointer"
                        >
                          Plantel
                        </button>
                      )}
                    </div>
                    <div className="text-xs text-slate-400">{row.lastHeadline}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-300 text-xs">
                    {row.championName !== 'Vacante' && onOpenWrestlerByRef ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenWrestlerByRef(undefined, row.championName);
                        }}
                        className="hover:text-[#E5A93C] hover:underline text-left cursor-pointer"
                      >
                        {row.championName}
                      </button>
                    ) : (
                      row.championName
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold text-[#E5A93C]">
                    {row.weeklyRating.toFixed(2)}★
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular text-slate-200">
                    {row.prestige}/100
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular font-bold text-white">
                    {row.fans.toLocaleString('es-ES')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardBody className="flex flex-col justify-between gap-4 h-full">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-white flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#E5A93C]" />
                  Campaña Publicitaria Nacional
                </div>
                <Badge tone={state.marketingBoostWeeks > 0 ? 'emerald' : 'gold'}>
                  {state.marketingBoostWeeks > 0 ? `${state.marketingBoostWeeks} sem.` : '$25,000'}
                </Badge>
              </div>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                +22% asistencia en arena y +2,200 fans extra por semana durante 2 semanas.
              </p>
            </div>
            <button
              type="button"
              disabled={state.budget < 25000 || state.marketingBoostWeeks > 0}
              onClick={() => {
                soundEngine.playSignContract();
                onLaunchMarketing();
              }}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold transition-colors disabled:opacity-45 cursor-pointer"
            >
              {state.marketingBoostWeeks > 0
                ? `Campaña Activa (${state.marketingBoostWeeks} sem. restantes)`
                : 'Lanzar Campaña ($25,000)'}
            </button>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex flex-col justify-between gap-4 h-full">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#DC2626]" />
                  Contra-Programar Rivales Locales
                </div>
                <Badge tone={state.counterProgramActive ? 'red' : 'neutral'}>
                  {state.counterProgramActive ? 'Activa' : '$18,000'}
                </Badge>
              </div>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Emite en horario directo contra las ligas de {COUNTRIES[state.brand.country].name}, reduciendo su rating esta semana (-0.35★).
              </p>
            </div>
            <button
              type="button"
              disabled={state.budget < 18000 || state.counterProgramActive}
              onClick={() => {
                soundEngine.playClick();
                onCounterProgram();
              }}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#DC2626] hover:bg-[#b91c1c] text-white text-xs font-semibold transition-colors disabled:opacity-45 cursor-pointer"
            >
              {state.counterProgramActive
                ? 'Contra-Programación Lista'
                : 'Activar Contra-Programación ($18,000)'}
            </button>
          </CardBody>
        </Card>
      </div>

      {/* League cards: 1 hero figure (Power Rating), 2–3 secondary facts, badges, expandable detail */}
      {domesticLeagues.length > 0 && (
        <div className="space-y-3">
          <div>
            <h3 className="font-display text-2xl font-bold text-white">
              Promociones Rivales en {COUNTRIES[state.brand.country].name}
            </h3>
            <p className="text-xs text-slate-400">
              Resumen esencial a la vista; expande para revisar su historia interna, estrellas y roster completo.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {domesticLeagues.map((lig) => {
              const access = evaluateCompanyCommercialAccess(
                lig,
                state.prestige,
                state.budget,
                state.fans
              );
              const rivalGm = resolveRivalGm(lig);
              const relScore = (state.gmLeagueRelations ?? {})[lig.id]?.score ?? 0;
              const activeStory = (lig.internalStories ?? []).filter((s) => !s.resolved)[0];
              const isExpanded = Boolean(expandedLeagueIds[lig.id]);
              const mood = lig.lockerRoomMood ? MOOD_META[lig.lockerRoomMood] : null;
              const globalDelta = globalRankDeltas[lig.id] ?? 0;

              return (
                <Card key={lig.id} className="flex flex-col justify-between">
                  <CardBody className="flex flex-col justify-between gap-3.5 h-full">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs text-slate-400 truncate">
                            {lig.city} · Est. {lig.foundedYear}
                          </div>
                          {onOpenLeague ? (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                onOpenLeague(lig.id);
                              }}
                              className="font-display text-2xl font-bold text-white hover:text-[#E5A93C] hover:underline text-left cursor-pointer block leading-tight"
                            >
                              {lig.name}
                            </button>
                          ) : (
                            <h4 className="font-display text-2xl font-bold text-white leading-tight">
                              {lig.name}
                            </h4>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono-tabular text-2xl font-extrabold text-[#E5A93C] leading-none">
                            {lig.powerRating}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">PWR</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="neutral">#{lig.globalRank} Mundial</Badge>
                        <RankDeltaBadge delta={globalDelta} />
                        <Badge tone="sky">{lig.philosophy}</Badge>
                        <Badge tone={access.allowed ? 'emerald' : 'amber'}>
                          {access.allowed ? 'Traspasos' : access.tierLabel}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2">
                        <span>Prestigio {lig.prestige}</span>
                        <span>Show {lig.weeklyRating.toFixed(1)}★</span>
                        <span
                          className={`font-mono-tabular font-semibold ${
                            relScore >= 20
                              ? 'text-emerald-400'
                              : relScore <= -20
                              ? 'text-red-400'
                              : 'text-sky-300'
                          }`}
                        >
                          GM {relScore >= 0 ? `+${relScore}` : relScore}
                        </span>
                      </div>

                      {isExpanded && (
                        <div className="space-y-2.5 pt-2 border-t border-white/10">
                          <div className="flex flex-wrap gap-1.5">
                            {lig.financialStrategy && (
                              <Badge tone={STRATEGY_META[lig.financialStrategy].tone}>
                                {STRATEGY_META[lig.financialStrategy].label}
                              </Badge>
                            )}
                            {lig.academyLevel && lig.academyLevel > 1 && (
                              <Badge tone="neutral">Acad. Nv.{lig.academyLevel}</Badge>
                            )}
                            {(lig.factions?.filter((f) => f.active).length ?? 0) > 0 && (
                              <Badge tone="gold">
                                {lig.factions!.filter((f) => f.active).length} Facc.
                              </Badge>
                            )}
                            {mood && <Badge tone={mood.tone}>{mood.label}</Badge>}
                          </div>
                          <div className="text-xs text-slate-300">
                            GM <strong className="text-white">{rivalGm.name}</strong> ·{' '}
                            {getGmLeagueRelationStatus(relScore)}
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">{lig.lore}</p>
                          <div
                            className={`text-xs px-2.5 py-1.5 rounded-lg border ${
                              access.allowed
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                            }`}
                          >
                            {access.tierLabel}:{' '}
                            {access.allowed
                              ? 'Relación comercial abierta'
                              : access.missingReasons.join(' · ')}
                          </div>
                          {activeStory && (
                            <div className="p-2.5 rounded-xl bg-[#0B0E14] border border-sky-500/25 space-y-1 text-xs">
                              <div className="flex items-center justify-between gap-2 text-sky-300 font-semibold">
                                <span className="truncate">{activeStory.title}</span>
                                <span className="font-mono-tabular shrink-0">
                                  {activeStory.intensity}%
                                </span>
                              </div>
                              <p className="text-slate-400">{activeStory.summary}</p>
                            </div>
                          )}
                          {lig.lastShowSummary && (
                            <div className="p-2.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1 text-xs">
                              <div className="flex items-center justify-between gap-2 text-[#E5A93C] font-semibold">
                                <span className="truncate">{lig.lastShowSummary.showName}</span>
                                <span className="font-mono-tabular shrink-0">
                                  {lig.lastShowSummary.rating.toFixed(2)}★
                                </span>
                              </div>
                              <div className="text-slate-300">{lig.lastShowSummary.mainEvent}</div>
                            </div>
                          )}
                          <div className="space-y-1.5">
                            {lig.topStars.slice(0, 3).map((star) => (
                              <button
                                key={star.id}
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick();
                                  onOpenProfile(star, false);
                                }}
                                className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-[#0B0E14] border border-white/10 hover:border-[#E5A93C]/50 text-left cursor-pointer"
                              >
                                <WrestlerAvatar wrestler={star} size="sm" />
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-semibold text-white truncate">
                                    {star.name}
                                  </div>
                                  <div className="text-xs text-slate-400 truncate">
                                    {star.division} · OVR {star.ovr} · Pop {star.popularity}
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          toggleLeagueExpand(lig.id);
                        }}
                        className="min-h-[44px] px-3 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="w-3.5 h-3.5" /> Menos
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-3.5 h-3.5" /> Ver más
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onInspectCompany(lig);
                        }}
                        className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#1B2230] hover:bg-[#242D40] border border-[#E5A93C]/30 text-xs font-semibold text-[#E5A93C] cursor-pointer"
                      >
                        Plantel ({lig.roster.length}) y Títulos
                      </button>
                    </div>
                  </CardBody>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
