import React, { useState } from 'react';
import {
  Award,
  Compass,
  FileSearch,
  GraduationCap,
  PlaneTakeoff,
  Radar,
  UserPlus,
  Users,
} from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import {
  SCOUT_SPECIALISTS_CATALOG,
  getPublicAcademyProspect,
  searchPublicScoutingReports,
} from '../../engine/scoutingSystem';
import {
  CareerState,
  CountryCode,
  ScoutingMissionFocus,
  WrestlingStyle,
} from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { Badge, Card, CardBody, CardHeader, EmptyState, HoldToConfirmButton, Meter } from '../ui';
import { WrestlerAvatar } from '../WrestlerAvatar';

interface MarketScoutingAcademyTabProps {
  state: CareerState;
  onHireScout: (scoutId: string) => void;
  onFireScout: (scoutId: string) => void;
  onLaunchMission: (params: {
    scoutId: string;
    targetRegion: CountryCode | 'ALL';
    targetStyle: WrestlingStyle | 'Todos';
    focus: ScoutingMissionFocus;
  }) => void;
  onAssignMentor: (prospectId: string, mentorId: string | null) => void;
  onPromoteProspect: (prospectId: string) => void;
  onLoanProspect: (prospectId: string, leagueId: string) => void;
}

export const MarketScoutingAcademyTab: React.FC<MarketScoutingAcademyTabProps> = ({
  state,
  onHireScout,
  onFireScout,
  onLaunchMission,
  onAssignMentor,
  onPromoteProspect,
  onLoanProspect,
}) => {
  const hiredScouts = state.scouts ?? [];
  const activeMissions = (state.activeScoutingMissions ?? []).filter((m) => !m.completed);
  const rawReports = state.scoutingReports ?? [];
  const rawProspects = state.academyProspects ?? [];
  const academyLevel = state.facilities?.academyLevel ?? 1;

  const [selectedScoutId, setSelectedScoutId] = useState<string>(hiredScouts[0]?.id ?? '');
  const [targetRegion, setTargetRegion] = useState<CountryCode | 'ALL'>('ALL');
  const [targetStyle, setTargetStyle] = useState<WrestlingStyle | 'Todos'>('Todos');
  const [missionFocus, setMissionFocus] = useState<ScoutingMissionFocus>('juveniles');
  const [loanLeagueByProspect, setLoanLeagueByProspect] = useState<Record<string, string>>({});
  const [reportQuery, setReportQuery] = useState<string>('');

  const reports = searchPublicScoutingReports(rawReports, reportQuery);
  const prospects = rawProspects.map(getPublicAcademyProspect);

  const effectiveScoutId = hiredScouts.some((s) => s.id === selectedScoutId)
    ? selectedScoutId
    : hiredScouts[0]?.id ?? '';
  const missionCost = targetRegion === 'ALL' ? 11000 : 7500;
  const mentorsPool = [...state.roster]
    .filter((w) => !w.originLeagueName)
    .sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70));

  return (
    <div className="space-y-6">
      {/* SECTION 1: SCOUTS & MISSIONS */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4">
          <Card>
            <CardHeader
              title="Departamento de Scouting"
              subtitle={`Ojeadores activos: ${hiredScouts.length}/3 · Precisión de informes en tiempo real`}
              icon={<Radar className="w-5 h-5 text-[#E5A93C]" />}
              action={<Badge tone="gold">{activeMissions.length} en curso</Badge>}
            />
            <CardBody className="space-y-4">
              {hiredScouts.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 text-xs text-slate-300">
                  Aún no has contratado ojeadores especializados. Contrata uno del catálogo derecho
                  para lanzar búsquedas internacionales y detectar joyas juveniles.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    {hiredScouts.map((sc) => {
                      const busy = activeMissions.find((m) => m.scoutId === sc.id);
                      return (
                        <div
                          key={sc.id}
                          className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold text-white truncate">{sc.name}</div>
                              <div className="text-xs text-[#E5A93C]">
                                {sc.specialty} ·{' '}
                                {sc.focusCountry === 'ALL'
                                  ? 'Mundial'
                                  : COUNTRIES[sc.focusCountry].name}
                              </div>
                            </div>
                            <Badge tone={busy ? 'amber' : 'emerald'}>
                              {busy ? `${busy.weeksRemaining} sem.` : 'Disponible'}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-400 font-mono-tabular">
                            <span>
                              Prec. {sc.accuracy}% · Eval {sc.evaluation ?? sc.accuracy} · Exp {sc.experience ?? 40} · Rep {sc.reputation ?? 60}
                            </span>
                            <span>-${sc.weeklyCost.toLocaleString('es-ES')}/sem</span>
                          </div>
                          {sc.regionalKnowledge && Object.keys(sc.regionalKnowledge).length > 0 && (
                            <div className="text-xs text-slate-500">
                              Red:{' '}
                              {Object.entries(sc.regionalKnowledge)
                                .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
                                .slice(0, 3)
                                .map(([cc, val]) => `${cc} ${val}%`)
                                .join(' · ')}
                            </div>
                          )}
                          {!busy && (
                            <HoldToConfirmButton
                              variant="text"
                              tone="danger"
                              holdMs={620}
                              holdLabel="Mantén para despedir..."
                              ariaLabel={`Finalizar contrato de ${sc.name}`}
                              onConfirm={() => {
                                soundEngine.playClick();
                                onFireScout(sc.id);
                              }}
                              className="px-2 py-1 rounded-md text-xs text-slate-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
                            >
                              Finalizar contrato
                            </HoldToConfirmButton>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Launch Mission Bar */}
                  <div className="p-4 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/35 space-y-3">
                    <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5">
                      <Compass className="w-4 h-4" />
                      Enviar Misión de Ojeo (${missionCost.toLocaleString('es-ES')})
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                      <select
                        aria-label="Ojeador asignado"
                        value={effectiveScoutId}
                        onChange={(e) => setSelectedScoutId(e.target.value)}
                        className="px-3 min-h-[40px] rounded-lg bg-[#141923] border border-white/15 text-white"
                      >
                        {hiredScouts.map((sc) => (
                          <option key={sc.id} value={sc.id}>
                            {sc.name} ({sc.accuracy}%)
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Objetivo de búsqueda"
                        value={missionFocus}
                        onChange={(e) =>
                          setMissionFocus(e.target.value as ScoutingMissionFocus)
                        }
                        className="px-3 min-h-[40px] rounded-lg bg-[#141923] border border-white/15 text-white"
                      >
                        <option value="juveniles">Reclutar Promesa Juvenil (Academia)</option>
                        <option value="agentes">Informes de Agentes Libres</option>
                        <option value="rivales">Informes de Estrellas Rivales</option>
                        <option value="expirando">Contratos por Expirar (Rivales)</option>
                        <option value="indies">Circuito Independiente y Regional</option>
                        <option value="academias">Academias y Escuelas Externas</option>
                      </select>

                      <select
                        aria-label="Región objetivo"
                        value={targetRegion}
                        onChange={(e) => setTargetRegion(e.target.value as CountryCode | 'ALL')}
                        className="px-3 min-h-[40px] rounded-lg bg-[#141923] border border-white/15 text-white"
                      >
                        <option value="ALL">Todas las regiones (3 sem. · $11k)</option>
                        {(Object.keys(COUNTRIES) as CountryCode[]).map((cc) => (
                          <option key={cc} value={cc}>
                            {COUNTRIES[cc].flagLabel} · {COUNTRIES[cc].name} (2 sem. · $7.5k)
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Estilo buscado"
                        value={targetStyle}
                        onChange={(e) => setTargetStyle(e.target.value as WrestlingStyle | 'Todos')}
                        className="px-3 min-h-[40px] rounded-lg bg-[#141923] border border-white/15 text-white"
                      >
                        <option value="Todos">Cualquier estilo</option>
                        <option value="Aéreo">Aéreo</option>
                        <option value="Técnico">Técnico</option>
                        <option value="Powerhouse">Powerhouse</option>
                        <option value="Brawler">Brawler</option>
                        <option value="Showman">Showman</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      disabled={
                        !effectiveScoutId ||
                        state.budget < missionCost ||
                        activeMissions.some((m) => m.scoutId === effectiveScoutId)
                      }
                      onClick={() => {
                        soundEngine.playClick();
                        onLaunchMission({
                          scoutId: effectiveScoutId,
                          targetRegion,
                          targetStyle,
                          focus: missionFocus,
                        });
                      }}
                      className="w-full min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold disabled:opacity-45 cursor-pointer"
                    >
                      {activeMissions.some((m) => m.scoutId === effectiveScoutId)
                        ? 'Este ojeador ya está en misión'
                        : `Desplegar Ojeador (-$${missionCost.toLocaleString('es-ES')})`}
                    </button>
                  </div>
                </div>
              )}

              {/* Active Scouting Reports */}
              <div className="space-y-2.5 pt-2 border-t border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <FileSearch className="w-4 h-4 text-sky-400" />
                    Informes de Talento Recientes ({reports.length})
                  </div>
                  <input
                    type="search"
                    aria-label="Buscar informes de scouting"
                    value={reportQuery}
                    onChange={(e) => setReportQuery(e.target.value)}
                    placeholder="Filtrar nombre, región, precisión"
                    className="px-2.5 min-h-[36px] rounded-lg bg-[#141923] border border-white/15 text-xs text-white placeholder:text-slate-500 w-full sm:w-64"
                  />
                </div>
                {reports.length === 0 ? (
                  <div className="text-xs text-slate-400">
                    Cuando concluya una misión aparecerán aquí los informes detallados de OVR y
                    rangos de potencial según precisión del ojeador.
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {reports.slice(0, 6).map((rep) => (
                      <div
                        key={rep.id}
                        className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white truncate">{rep.wrestlerName}</span>
                          <Badge tone={rep.potentialDiscovered ? 'emerald' : rep.source === 'juvenil' ? 'gold' : 'sky'}>
                            OVR {rep.ovr} · POT{' '}
                            {rep.potentialDiscovered && rep.confirmedPotential !== undefined
                              ? `${rep.confirmedPotential}`
                              : `${rep.potentialMin}-${rep.potentialMax}`}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                          <span className="truncate">
                            {rep.promotionName} · {COUNTRIES[rep.nationality].flagLabel}
                            {rep.age ? ` · ${rep.age}a` : ''}
                            {rep.style ? ` · ${rep.style}` : ''}
                          </span>
                          <span className="shrink-0 text-sky-300 capitalize">
                            {rep.precisionLevel} ({rep.discoveryPct}%)
                          </span>
                        </div>
                        {(rep.interestLevel || rep.contractWeeksLeft !== undefined) && (
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                            {rep.interestLevel && (
                              <span>Interés: <strong className="text-white capitalize">{rep.interestLevel}</strong></span>
                            )}
                            {rep.contractWeeksLeft !== undefined && (
                              <span className="font-mono-tabular">
                                {rep.contractWeeksLeft === 0 ? 'Agente libre' : `Contrato: ${rep.contractWeeksLeft} sem.`}
                              </span>
                            )}
                          </div>
                        )}
                        {rep.strengths && rep.strengths.length > 0 && (
                          <div className="text-xs text-emerald-300/90">
                            + {rep.strengths.slice(0, 2).join(' · ')}
                          </div>
                        )}
                        {rep.weaknesses && rep.weaknesses.length > 0 && (
                          <div className="text-xs text-amber-300/90">
                            - {rep.weaknesses.slice(0, 1).join(' · ')}
                          </div>
                        )}
                        <p className="text-xs text-[#E5A93C]">{rep.verdict}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Scout Hiring Catalog */}
        <div className="lg:col-span-5">
          <Card>
            <CardHeader
              title="Catálogo de Ojeadores Especialistas"
              subtitle="Cada especialista domina una región y estilo"
              icon={<Users className="w-5 h-5 text-sky-400" />}
            />
            <CardBody className="space-y-3">
              {SCOUT_SPECIALISTS_CATALOG.map((spec) => {
                const alreadyHired = hiredScouts.some((s) => s.id === spec.id);
                const full = hiredScouts.length >= 3;
                return (
                  <div
                    key={spec.id}
                    className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-white">{spec.name}</div>
                        <div className="text-xs text-sky-300">
                          Especialidad: {spec.specialty} ·{' '}
                          {spec.focusCountry === 'ALL'
                            ? 'Red Mundial'
                            : COUNTRIES[spec.focusCountry].name}
                        </div>
                      </div>
                      <Badge tone="gold">Precisión {spec.accuracy}%</Badge>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{spec.bio}</p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs font-mono-tabular text-slate-300">
                        Firma ${spec.hireCost.toLocaleString('es-ES')} · $
                        {spec.weeklyCost.toLocaleString('es-ES')}/sem
                      </span>
                      <button
                        type="button"
                        disabled={alreadyHired || full || state.budget < spec.hireCost}
                        onClick={() => {
                          soundEngine.playSignContract();
                          onHireScout(spec.id);
                        }}
                        className="px-3 min-h-[38px] rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] font-bold text-xs disabled:opacity-40 cursor-pointer"
                      >
                        {alreadyHired ? 'Contratado' : full ? 'Cupo 3/3' : 'Contratar'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </CardBody>
          </Card>
        </div>
      </div>

      {/* SECTION 2: ACADEMY & YOUTH DEVELOPMENT */}
      <Card>
        <CardHeader
          title="Academia Juvenil y Excursiones"
          subtitle={`Dojo Nivel ${academyLevel}/4 · Asigna mentores veteranos o envía prospectos a foguearse en ligas aliadas`}
          icon={<GraduationCap className="w-5 h-5 text-emerald-400" />}
          action={<Badge tone="emerald">{prospects.length} prospectos</Badge>}
        />
        <CardBody>
          {prospects.length === 0 ? (
            <EmptyState
              compact
              icon={<GraduationCap className="w-5 h-5" />}
              title="Academia sin prospectos activos"
              description="Envía un ojeador con enfoque en Promesas Juveniles para nutrir tu cantera."
            />
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {prospects.map((p) => {
                const selectedLoanLeague =
                  loanLeagueByProspect[p.id] ?? state.leagues[0]?.id ?? '';
                const onLoan = Boolean(p.loanWeeksRemaining && p.loanWeeksRemaining > 0);
                return (
                  <div
                    key={p.id}
                    className="p-4 rounded-2xl bg-[#0B0E14] border border-white/10 space-y-3 text-xs flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <WrestlerAvatar
                            wrestler={{
                              id: p.id,
                              name: p.name,
                              age: p.age,
                              gender: p.gender,
                              personality: p.personality,
                              style: p.style,
                              alignment: 'Face',
                              portraitUrl: p.portraitUrl,
                              avatar: p.avatar,
                              accentColor: '#E5A93C',
                              titleHeld: null,
                            }}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-white truncate">{p.name}</div>
                            <div className="text-xs text-slate-400">
                              {p.age} años · {COUNTRIES[p.nationality].flagLabel} · {p.style}
                            </div>
                          </div>
                        </div>
                        <Badge tone={p.readyForPromotion ? 'emerald' : onLoan ? 'sky' : 'gold'}>
                          {onLoan
                            ? `Excursión (${p.loanWeeksRemaining}s)`
                            : p.readyForPromotion
                            ? 'Listo'
                            : `OVR ${p.currentOvr}`}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center p-2 rounded-xl bg-[#141923] border border-white/10">
                        <div>
                          <div className="text-xs text-slate-400">OVR</div>
                          <div className="font-mono-tabular font-bold text-white">{p.currentOvr}</div>
                        </div>
                        <div className="border-x border-white/10">
                          <div className="text-xs text-slate-400">
                            POT ({p.precisionLevel})
                          </div>
                          <div className="font-mono-tabular font-bold text-[#E5A93C]">
                            {p.potentialDiscovered && p.confirmedPotential !== undefined
                              ? p.confirmedPotential
                              : `${p.potentialMin}-${p.potentialMax}`}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-400">Lucha</div>
                          <div className="font-mono-tabular font-bold text-emerald-400">{p.skill}</div>
                        </div>
                      </div>

                      <div className="text-xs text-slate-400 flex flex-wrap items-center justify-between gap-1.5">
                        <span>Motiv.: {p.motivations.join(' / ')}</span>
                        <span>Pref.: {p.preferredBusinessPersonalities[0] ?? 'Juvenil'}</span>
                      </div>

                      {p.competingOffers.length > 0 && (
                        <div className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200">
                          Pujas rivales:{' '}
                          {p.competingOffers
                            .map((o) => `${o.promotionName} ($${o.offeredSalary.toLocaleString('es-ES')})`)
                            .join(', ')}
                        </div>
                      )}

                      <Meter
                        label="Preparación para Debut"
                        value={p.progressPct}
                        suffix="%"
                        tone={p.readyForPromotion ? 'emerald' : 'gold'}
                        size="sm"
                      />

                      <div className="space-y-2">
                        <label className="block text-xs text-slate-400">
                          Mentor en el Dojo (+velocidad de mejora)
                        </label>
                        <select
                          value={p.mentorWrestlerId ?? ''}
                          onChange={(e) => onAssignMentor(p.id, e.target.value || null)}
                          className="w-full px-2.5 min-h-[38px] rounded-lg bg-[#141923] border border-white/15 text-xs text-white"
                        >
                          <option value="">Sin mentor asignado</option>
                          {mentorsPool.slice(0, 12).map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} (OVR {m.ovr} · {m.age}a)
                            </option>
                          ))}
                        </select>
                      </div>

                      {!onLoan && state.leagues.length > 0 && (
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Liga de excursión para ${p.name}`}
                            value={selectedLoanLeague}
                            onChange={(e) =>
                              setLoanLeagueByProspect((prev) => ({
                                ...prev,
                                [p.id]: e.target.value,
                              }))
                            }
                            className="flex-1 px-2.5 min-h-[38px] rounded-lg bg-[#141923] border border-white/15 text-xs text-white"
                          >
                            {state.leagues.map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.shortCode} ({COUNTRIES[l.country].flagLabel})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={state.budget < 3500}
                            onClick={() => {
                              soundEngine.playClick();
                              onLoanProspect(p.id, selectedLoanLeague);
                            }}
                            title="Enviar 6 semanas de excursión ($3,500)"
                            className="px-2.5 min-h-[38px] rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-sky-500/40 text-sky-300 font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer shrink-0"
                          >
                            <PlaneTakeoff className="w-3.5 h-3.5" />
                            Excursión ($3.5k)
                          </button>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={onLoan}
                      onClick={() => {
                        soundEngine.playSignContract();
                        onPromoteProspect(p.id);
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-[#0B0E14] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {p.readyForPromotion ? (
                        <Award className="w-4 h-4" />
                      ) : (
                        <UserPlus className="w-4 h-4" />
                      )}
                      {onLoan
                        ? `En excursión (${p.loanedToLeagueName})`
                        : p.readyForPromotion
                        ? 'Graduar al Roster Principal'
                        : 'Ascender Anticipadamente'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      {(state.academyHistory ?? []).length > 0 && (
        <Card>
          <CardHeader
            title="Historial de Cantera y Movimientos Rivales"
            subtitle="Graduaciones recientes y juveniles captados por empresas rivales"
            icon={<Award className="w-5 h-5 text-[#E5A93C]" />}
          />
          <CardBody>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {(state.academyHistory ?? []).slice(0, 9).map((h, idx) => (
                <div
                  key={`${h.week}_${h.prospectName}_${idx}`}
                  className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white truncate">{h.prospectName}</span>
                    <Badge tone={h.outcome === 'graduado' ? 'emerald' : 'red'}>
                      {h.outcome === 'graduado' ? 'Graduado' : 'Rival'}
                    </Badge>
                  </div>
                  <div className="text-xs text-slate-400">
                    T{h.season} · Sem. {h.week} · {h.style}
                  </div>
                  <p className="text-xs text-slate-300">{h.detail}</p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
};
