import React, { useMemo, useState } from 'react';
import { Award, Calendar, Crown, Flame, Medal, Star, Trophy } from '../ui/icons';
import { CareerState, Wrestler } from '../../types/game';
import { getSeasonAndCalendar, SEASON_LENGTH_WEEKS } from '../../engine/careerHistory';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { soundEngine } from '../../utils/audio';
import { Badge, Card, CardBody, CardHeader, EmptyState } from '../ui';

interface UniverseHistoryPanelProps {
  state: CareerState;
  onOpenProfile: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenWrestlerByRef?: (wrestlerId?: string, wrestlerName?: string) => void;
  onOpenLeague?: (leagueId: string) => void;
}

export const UniverseHistoryPanel: React.FC<UniverseHistoryPanelProps> = ({
  state,
  onOpenProfile,
  onOpenWrestlerByRef,
  onOpenLeague,
}) => {
  const cal = getSeasonAndCalendar(state.week);
  const seasons = useMemo(
    () => [...(state.universeHistory ?? [])].sort((a, b) => b.season - a.season),
    [state.universeHistory]
  );
  const [selectedSeason, setSelectedSeason] = useState<number | null>(
    seasons[0]?.season ?? null
  );

  const activeSeasonRecord =
    seasons.find((s) => s.season === selectedSeason) ?? seasons[0] ?? null;

  const hofInductees = useMemo(() => {
    const map = new Map<string, { wrestler: Wrestler; isOwned: boolean; promoName: string }>();
    for (const w of state.retiredLegends ?? []) {
      if (w.hallOfFame) {
        map.set(w.id, {
          wrestler: w,
          isOwned: false,
          promoName: w.originLeagueName ?? state.brand.name,
        });
      }
    }
    for (const w of state.roster) {
      if (w.hallOfFame) {
        map.set(w.id, { wrestler: w, isOwned: true, promoName: state.brand.name });
      }
    }
    for (const lig of state.leagues) {
      for (const w of lig.roster) {
        if (w.hallOfFame && !map.has(w.id)) {
          map.set(w.id, { wrestler: w, isOwned: false, promoName: lig.name });
        }
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => (b.wrestler.hallOfFame?.inductedWeek ?? 0) - (a.wrestler.hallOfFame?.inductedWeek ?? 0)
    );
  }, [state.retiredLegends, state.roster, state.leagues, state.brand.name]);

  const records = state.universeRecords ?? {};

  return (
    <div className="space-y-6">
      {/* Calendar & Universe Era Header */}
      <Card accent="gold">
        <CardBody className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone="gold">Temporada {cal.season}</Badge>
              <Badge tone="sky">
                Semana {cal.seasonWeek}/{SEASON_LENGTH_WEEKS} · {cal.monthName}
              </Badge>
              {cal.isSeasonFinale && <Badge tone="red">Magno Evento Anual</Badge>}
            </div>
            <h2 className="font-display text-2xl font-bold text-white">
              Crónica Histórica del Circuito (10–20 Temporadas)
            </h2>
            <p className="text-xs text-slate-300">{cal.nextMilestoneText}</p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center bg-[#0B0E14] border border-white/10 rounded-xl p-3 shrink-0">
            <div>
              <div className="text-xs text-slate-400">Temporadas</div>
              <div className="font-mono-tabular text-base font-bold text-[#E5A93C]">
                {seasons.length}
              </div>
            </div>
            <div className="border-x border-white/10 px-2">
              <div className="text-xs text-slate-400">Salón Fama</div>
              <div className="font-mono-tabular text-base font-bold text-white">
                {hofInductees.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Semana Global</div>
              <div className="font-mono-tabular text-base font-bold text-sky-300">
                {state.week}
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* All-Time Universe Records */}
      <Card>
        <CardHeader
          title="Récords Históricos de Todos los Tiempos"
          subtitle="Hitos permanentes registrados entre tu empresa y las 10 ligas rivales."
          icon={<Trophy className="w-5 h-5 text-[#E5A93C]" />}
        />
        <CardBody>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-[#E5A93C]" />
                Mejor Combate
              </div>
              {records.bestMatchEver ? (
                <>
                  <div className="font-mono-tabular text-lg font-extrabold text-[#E5A93C]">
                    {records.bestMatchEver.rating.toFixed(2)}★
                  </div>
                  <div className="font-semibold text-white line-clamp-1">
                    {records.bestMatchEver.title}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {records.bestMatchEver.promotionName} · Sem. {records.bestMatchEver.week}
                  </div>
                </>
              ) : (
                <div className="text-slate-400 pt-1">Sin registro todavía</div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-sky-400" />
                Mejor Show Emitido
              </div>
              {records.highestRatedShow ? (
                <>
                  <div className="font-mono-tabular text-lg font-extrabold text-sky-300">
                    {records.highestRatedShow.rating.toFixed(2)}★
                  </div>
                  <div className="font-semibold text-white line-clamp-1">
                    {records.highestRatedShow.showTitle}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {records.highestRatedShow.promotionName} · Sem. {records.highestRatedShow.week}
                  </div>
                </>
              ) : (
                <div className="text-slate-400 pt-1">Sin registro todavía</div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <Medal className="w-3.5 h-3.5 text-emerald-400" />
                Más Victorias
              </div>
              {records.winningestWrestler ? (
                <>
                  <div className="font-mono-tabular text-lg font-extrabold text-emerald-400">
                    {records.winningestWrestler.wins} V
                  </div>
                  {onOpenWrestlerByRef ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onOpenWrestlerByRef(undefined, records.winningestWrestler!.name);
                      }}
                      className="font-semibold text-white hover:text-[#E5A93C] hover:underline truncate block text-left cursor-pointer"
                    >
                      {records.winningestWrestler.name}
                    </button>
                  ) : (
                    <div className="font-semibold text-white truncate">
                      {records.winningestWrestler.name}
                    </div>
                  )}
                  <div className="text-xs text-slate-400 truncate">
                    {records.winningestWrestler.promotionName}
                  </div>
                </>
              ) : (
                <div className="text-slate-400 pt-1">Sin registro todavía</div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5 text-[#E5A93C]" />
                Reinado Más Largo
              </div>
              {records.longestTitleReign ? (
                <>
                  <div className="font-mono-tabular text-lg font-extrabold text-[#E5A93C]">
                    {records.longestTitleReign.weeks} sem.
                  </div>
                  <div className="font-semibold text-white truncate">
                    {records.longestTitleReign.wrestlerName}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {records.longestTitleReign.titleName} ({records.longestTitleReign.promotionName})
                  </div>
                </>
              ) : (
                <div className="text-slate-400 pt-1">Sin registro todavía</div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                Más Defensas
              </div>
              {records.mostTitleDefenses ? (
                <>
                  <div className="font-mono-tabular text-lg font-extrabold text-amber-300">
                    {records.mostTitleDefenses.defenses} def.
                  </div>
                  <div className="font-semibold text-white truncate">
                    {records.mostTitleDefenses.wrestlerName}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {records.mostTitleDefenses.titleName} ({records.mostTitleDefenses.promotionName})
                  </div>
                </>
              ) : (
                <div className="text-slate-400 pt-1">Sin registro todavía</div>
              )}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Hall of Fame */}
      <Card>
        <CardHeader
          title={`Salón de la Fama (${hofInductees.length})`}
          subtitle="Leyendas retiradas cuyo legado histórico fue inmortalizado al colgar las botas."
          icon={<Crown className="w-5 h-5 text-[#E5A93C]" />}
        />
        <CardBody>
          {hofInductees.length === 0 ? (
            <EmptyState
              icon={<Crown className="w-7 h-7" />}
              title="Salón de la Fama aún vacío"
              description="Cuando estrellas veteranas con gran palmarés se retiren, ingresarán automáticamente al Salón de la Fama con su clase de temporada."
            />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {hofInductees.map(({ wrestler, isOwned, promoName }) => (
                <button
                  key={wrestler.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenProfile(wrestler, isOwned);
                  }}
                  className="p-3.5 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/35 hover:border-[#E5A93C] text-left flex items-start gap-3 transition-colors cursor-pointer"
                >
                  <WrestlerAvatar wrestler={wrestler} size="md" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-white truncate">
                        {wrestler.name}
                      </span>
                      <Badge tone="gold">
                        {wrestler.hallOfFame?.score ?? 80}/100
                      </Badge>
                    </div>
                    <div className="text-xs text-[#E5A93C]">
                      {wrestler.hallOfFame?.classLabel} · {promoName}
                    </div>
                    <div className="text-xs text-slate-400 font-mono-tabular">
                      {wrestler.careerStats?.wins ?? wrestler.wins}V ·{' '}
                      {wrestler.careerStats?.titleReigns ?? 0} títulos ·{' '}
                      {(wrestler.careerStats?.bestStarRating ?? 4).toFixed(2)}★
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Season-by-Season History (10-20 seasons) */}
      <Card>
        <CardHeader
          title={`Archivo por Temporada (${seasons.length})`}
          subtitle={`Cierre anual automático cada ${SEASON_LENGTH_WEEKS} semanas con premios, Salón de la Fama y tabla global.`}
          icon={<Flame className="w-5 h-5 text-sky-400" />}
        />
        <CardBody className="space-y-4">
          {seasons.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 text-xs text-slate-300 space-y-1.5">
              <div className="font-semibold text-white">
                Temporada 1 en curso (Semana {cal.seasonWeek}/{SEASON_LENGTH_WEEKS})
              </div>
              <p className="text-slate-400">
                Al completar la Semana {SEASON_LENGTH_WEEKS} con el{' '}
                <strong className="text-[#E5A93C]">Magno Evento Anual</strong>, se archivará la
                primera fotografía oficial del universo con Luchador del Año, Combate del Año,
                Empresa Líder y exaltaciones al Salón de la Fama.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {seasons.map((s) => (
                  <button
                    key={s.season}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedSeason(s.season);
                    }}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                      activeSeasonRecord?.season === s.season
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    Temporada {s.season} (Sem. {s.startWeek}–{s.endWeek})
                  </button>
                ))}
              </div>

              {activeSeasonRecord && (
                <div className="space-y-4 pt-2 border-t border-white/10">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/30 space-y-1">
                      <div className="text-xs text-[#E5A93C] font-semibold">
                        Luchador del Año
                      </div>
                      <div className="text-sm font-bold text-white truncate">
                        {activeSeasonRecord.wrestlerOfTheYear.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        {activeSeasonRecord.wrestlerOfTheYear.promotionName} · OVR{' '}
                        {activeSeasonRecord.wrestlerOfTheYear.ovr} ·{' '}
                        {activeSeasonRecord.wrestlerOfTheYear.wins}V
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-pink-400/25 space-y-1">
                      <div className="text-xs text-pink-300 font-semibold">
                        Luchadora del Año
                      </div>
                      {activeSeasonRecord.femaleWrestlerOfTheYear ? (
                        <>
                          <div className="text-sm font-bold text-white truncate">
                            {activeSeasonRecord.femaleWrestlerOfTheYear.name}
                          </div>
                          <div className="text-xs text-slate-400">
                            {activeSeasonRecord.femaleWrestlerOfTheYear.promotionName} · OVR{' '}
                            {activeSeasonRecord.femaleWrestlerOfTheYear.ovr} ·{' '}
                            {activeSeasonRecord.femaleWrestlerOfTheYear.wins}V
                          </div>
                        </>
                      ) : (
                        <div className="text-xs text-slate-400 pt-1">No registrado</div>
                      )}
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
                      <div className="text-xs text-sky-400 font-semibold">Combate del Año</div>
                      <div className="text-sm font-bold text-white line-clamp-1">
                        {activeSeasonRecord.matchOfTheYear.title}
                      </div>
                      <div className="text-xs text-slate-400">
                        {activeSeasonRecord.matchOfTheYear.rating.toFixed(2)}★ ·{' '}
                        {activeSeasonRecord.matchOfTheYear.promotionName} (Sem.{' '}
                        {activeSeasonRecord.matchOfTheYear.week})
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
                      <div className="text-xs text-emerald-400 font-semibold">
                        Promoción del Año
                      </div>
                      <div className="text-sm font-bold text-white truncate">
                        {activeSeasonRecord.promotionOfTheYear.name}
                      </div>
                      <div className="text-xs text-slate-400">
                        Prestigio {activeSeasonRecord.promotionOfTheYear.prestige}/100 ·{' '}
                        {activeSeasonRecord.promotionOfTheYear.fans.toLocaleString('es-ES')} fans
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
                      <div className="text-xs text-cyan-300 font-semibold">
                        Pareja del Año
                      </div>
                      {activeSeasonRecord.tagTeamOfTheYear ? (
                        <>
                          <div className="text-sm font-bold text-white truncate">
                            {activeSeasonRecord.tagTeamOfTheYear.name}
                          </div>
                          <div className="text-xs text-slate-400">
                            {activeSeasonRecord.tagTeamOfTheYear.promotionName} ·{' '}
                            {activeSeasonRecord.tagTeamOfTheYear.wins}V · Quím.{' '}
                            {activeSeasonRecord.tagTeamOfTheYear.chemistry}%
                          </div>
                        </>
                      ) : (
                        <div className="text-xs text-slate-400 pt-1">No registrado</div>
                      )}
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
                      <div className="text-xs text-violet-300 font-semibold">
                        Revelación del Año
                      </div>
                      {activeSeasonRecord.breakoutOfTheYear ? (
                        <>
                          <div className="text-sm font-bold text-white truncate">
                            {activeSeasonRecord.breakoutOfTheYear.name}
                          </div>
                          <div className="text-xs text-slate-400">
                            {activeSeasonRecord.breakoutOfTheYear.promotionName} ·{' '}
                            {activeSeasonRecord.breakoutOfTheYear.age} años · OVR{' '}
                            {activeSeasonRecord.breakoutOfTheYear.ovr}
                          </div>
                        </>
                      ) : (
                        <div className="text-xs text-slate-400 pt-1">No registrado</div>
                      )}
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
                      <div className="text-xs text-orange-300 font-semibold">
                        GM del Año
                      </div>
                      {activeSeasonRecord.gmOfTheYear ? (
                        <>
                          <div className="text-sm font-bold text-white truncate">
                            {activeSeasonRecord.gmOfTheYear.name}
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            {activeSeasonRecord.gmOfTheYear.promotionName} · Prest.{' '}
                            {activeSeasonRecord.gmOfTheYear.prestige}/100
                          </div>
                        </>
                      ) : (
                        <div className="text-xs text-slate-400 pt-1">No registrado</div>
                      )}
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
                      <div className="text-xs text-amber-300 font-semibold">
                        Rivalidad / HOF T{activeSeasonRecord.season}
                      </div>
                      <div className="text-xs font-semibold text-white line-clamp-2">
                        {activeSeasonRecord.rivalryOfTheYear ?? 'Sin feudo destacado'}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        HOF:{' '}
                        {activeSeasonRecord.hofInductees.length > 0
                          ? activeSeasonRecord.hofInductees.join(', ')
                          : 'Sin exaltaciones'}
                      </div>
                    </div>
                  </div>

                  {/* Top Standings Snapshot */}
                  <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2">
                    <div className="text-xs font-semibold text-slate-200">
                      Podio Global al Cierre de Temporada {activeSeasonRecord.season}
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                      {activeSeasonRecord.topStandings.map((row, idx) => (
                        <div
                          key={`${activeSeasonRecord.season}_${row.shortCode}_${idx}`}
                          className="p-2.5 rounded-lg bg-[#141923] border border-white/10 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">
                              #{idx + 1}{' '}
                              {onOpenLeague ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playClick();
                                    const match = state.leagues.find(
                                      (l) => l.shortCode === row.shortCode || l.name === row.name
                                    );
                                    onOpenLeague(match ? match.id : 'player');
                                  }}
                                  className="hover:text-[#E5A93C] hover:underline cursor-pointer"
                                >
                                  {row.name}
                                </button>
                              ) : (
                                row.name
                              )}
                            </div>
                            <div className="text-xs text-slate-400">
                              Poder {row.powerRating} · {row.fans.toLocaleString('es-ES')} fans
                            </div>
                          </div>
                          <Badge tone={idx === 0 ? 'gold' : 'neutral'}>
                            Prest. {row.prestige}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Enriched Season Archive: Champions, Tag Teams & Movement */}
                  {(activeSeasonRecord.championsSnapshot?.length ||
                    activeSeasonRecord.topTagTeams?.length ||
                    activeSeasonRecord.transfersCount !== undefined) && (
                    <div className="grid md:grid-cols-2 gap-3 text-xs">
                      {activeSeasonRecord.championsSnapshot &&
                        activeSeasonRecord.championsSnapshot.length > 0 && (
                          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2">
                            <div className="text-xs font-semibold text-[#E5A93C]">
                              Campeones al cierre T{activeSeasonRecord.season}
                            </div>
                            <div className="space-y-1">
                              {activeSeasonRecord.championsSnapshot.slice(0, 6).map((c, idx) => (
                                <div
                                  key={`${activeSeasonRecord.season}_champ_${idx}`}
                                  className="flex items-center justify-between gap-2 text-xs text-slate-300"
                                >
                                  <span className="truncate">
                                    {c.promotionName} · {c.titleName}
                                  </span>
                                  <span className="font-semibold text-white shrink-0">
                                    {c.holderName} ({c.defenses} def.)
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                      <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2">
                        <div className="text-xs font-semibold text-sky-300">
                          Parejas y Movimiento Anual
                        </div>
                        <div className="text-xs text-slate-300 flex flex-wrap gap-3">
                          <span>Fichajes/Traspasos: {activeSeasonRecord.transfersCount ?? 0}</span>
                          <span>Retiros: {activeSeasonRecord.retirementsCount ?? 0}</span>
                        </div>
                        {activeSeasonRecord.topTagTeams && activeSeasonRecord.topTagTeams.length > 0 && (
                          <div className="space-y-1 pt-1 border-t border-white/10">
                            {activeSeasonRecord.topTagTeams.slice(0, 4).map((t, idx) => (
                              <div
                                key={`${activeSeasonRecord.season}_tag_${idx}`}
                                className="flex items-center justify-between gap-2 text-xs text-slate-300"
                              >
                                <span className="truncate">
                                  {t.name} ({t.promotionName})
                                </span>
                                <span className="font-mono-tabular text-emerald-300 shrink-0">
                                  {t.wins}V · {t.chemistry}%
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  {activeSeasonRecord.corporateEvents && activeSeasonRecord.corporateEvents.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/25 space-y-1.5 text-xs">
                      <div className="text-xs font-semibold text-[#E5A93C]">
                        Transformaciones del Mercado (T{activeSeasonRecord.season})
                      </div>
                      {activeSeasonRecord.corporateEvents.map((ev, idx) => (
                        <div key={`${activeSeasonRecord.season}_corp_${idx}`} className="text-slate-300">
                          · {ev}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </CardBody>
      </Card>

      {/* End Game: Corporate History & Defunct Promotions */}
      <Card>
        <CardHeader
          title="Transformación Corporativa y Linaje del Mercado"
          subtitle="Fusiones, adquisiciones, submarcas, nuevas promociones y cierres desde la Temporada 3."
          icon={<Flame className="w-5 h-5 text-[#E5A93C]" />}
        />
        <CardBody className="space-y-4">
          {(state.corporateHistory ?? []).length === 0 ? (
            <EmptyState
              compact
              icon={<Flame className="w-5 h-5" />}
              title="Mercado corporativo estable"
              description="A partir de la Temporada 3 (Semana 97) pueden surgir fusiones, adquisiciones, submarcas, nuevas empresas independientes y crisis financieras de forma orgánica."
            />
          ) : (
            <div className="grid md:grid-cols-2 gap-3 text-xs">
              {(state.corporateHistory ?? []).slice(0, 12).map((ev) => (
                <div
                  key={ev.id}
                  className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      tone={
                        ev.kind === 'fusion' || ev.kind === 'adquisicion'
                          ? 'gold'
                          : ev.kind === 'submarca' || ev.kind === 'nueva_empresa'
                          ? 'emerald'
                          : ev.kind === 'cierre'
                          ? 'red'
                          : 'amber'
                      }
                    >
                      {ev.kind.replace('_', ' ')}
                    </Badge>
                    <span className="font-mono-tabular text-slate-400">
                      T{ev.season} · Sem. {ev.week}
                    </span>
                  </div>
                  <div className="font-semibold text-white">{ev.headline}</div>
                  <p className="text-slate-300 leading-relaxed">{ev.detail}</p>
                </div>
              ))}
            </div>
          )}

          {(state.defunctLeagues ?? []).length > 0 && (
            <div className="pt-3 border-t border-white/10 space-y-2">
              <div className="text-xs font-semibold text-slate-300">
                Promociones Históricas Cerradas o Absorbidas ({(state.defunctLeagues ?? []).length})
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                {(state.defunctLeagues ?? []).map((dl) => (
                  <Badge key={dl.id} tone="neutral">
                    {dl.shortCode} · {dl.name} ({dl.status === 'fusionada' ? 'Absorbida/Fusionada' : 'Cerrada'} Sem. {dl.defunctWeek ?? '?'})
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
};
