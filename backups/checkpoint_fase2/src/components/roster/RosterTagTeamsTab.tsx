import React, { useEffect, useState } from 'react';
import { Award, Check, Pencil, Plus, RefreshCw, ShieldAlert, Users, X } from '../ui/icons';
import { hydrateTagTeamStats } from '../../engine/tagTeamSystem';
import { CareerState, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { Badge, EmptyState, Meter } from '../ui';

interface RosterTagTeamsTabProps {
  state: CareerState;
  onCreateTagTeam: (name: string, memberAId: string, memberBId: string, finisher: string) => void;
  onDissolveTagTeam: (teamId: string) => void;
  onRenameTagTeam?: (teamId: string, nextName: string, nextFinisher: string) => void;
  onSwapTagTeamMember?: (teamId: string, replaceIndex: 0 | 1, newMemberId: string) => void;
  onOpenProfile: (wrestler: Wrestler) => void;
}

export const RosterTagTeamsTab: React.FC<RosterTagTeamsTabProps> = ({
  state,
  onCreateTagTeam,
  onDissolveTagTeam,
  onRenameTagTeam,
  onSwapTagTeamMember,
  onOpenProfile,
}) => {
  const [teamName, setTeamName] = useState('');
  const [teamAId, setTeamAId] = useState(state.roster[0]?.id ?? '');
  const [teamBId, setTeamBId] = useState(
    state.roster.find((w) => w.id !== state.roster[0]?.id && w.gender === state.roster[0]?.gender)?.id ??
      state.roster[1]?.id ??
      ''
  );
  const [teamFinisher, setTeamFinisher] = useState('');
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editFinisher, setEditFinisher] = useState('');
  const [swapState, setSwapState] = useState<{ teamId: string; index: 0 | 1; memberId: string } | null>(
    null
  );

  useEffect(() => {
    const validA = state.roster.find((w) => w.id === teamAId) ?? state.roster[0];
    if (!validA) return;
    if (validA.id !== teamAId) setTeamAId(validA.id);
    const validB = state.roster.find(
      (w) => w.id === teamBId && w.id !== validA.id && w.gender === validA.gender
    );
    if (!validB) {
      const nextB = state.roster.find((w) => w.id !== validA.id && w.gender === validA.gender);
      setTeamBId(nextB?.id ?? '');
    }
  }, [state.roster, teamAId, teamBId]);

  const handleSubmitTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamAId || !teamBId || teamAId === teamBId) return;
    soundEngine.playSignContract();
    onCreateTagTeam(teamName, teamAId, teamBId, teamFinisher);
    setTeamName('');
    setTeamFinisher('');
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmitTeam}
        className="rounded-2xl bg-[#141923] border border-white/10 p-4 sm:p-5 grid sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-3">
          <label className="block text-xs text-slate-400 mb-1">Nombre de la Dupla</label>
          <input
            type="text"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            placeholder="Ej. Hermanos del Relámpago"
            className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block text-xs text-slate-400 mb-1">Integrante 1</label>
          <select
            value={teamAId}
            onChange={(e) => {
              const nextAId = e.target.value;
              setTeamAId(nextAId);
              const nextA = state.roster.find((w) => w.id === nextAId);
              if (
                nextA &&
                (nextAId === teamBId ||
                  state.roster.find((w) => w.id === teamBId)?.gender !== nextA.gender)
              ) {
                const altB = state.roster.find((w) => w.id !== nextAId && w.gender === nextA.gender);
                setTeamBId(altB?.id ?? '');
              }
            }}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none"
          >
            {state.roster.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.gender === 'F' ? 'Femenina' : 'Masculina'}){w.tagTeamId ? ' · En equipo' : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-3">
          <label className="block text-xs text-slate-400 mb-1">Integrante 2</label>
          <select
            value={teamBId}
            onChange={(e) => setTeamBId(e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none"
          >
            {state.roster
              .filter((w) => {
                const mA = state.roster.find((x) => x.id === teamAId);
                return w.id !== teamAId && (!mA || w.gender === mA.gender);
              })
              .map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.gender === 'F' ? 'Femenina' : 'Masculina'}){w.tagTeamId ? ' · En equipo' : ''}
                </option>
              ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">Remate Combinado</label>
          <input
            type="text"
            value={teamFinisher}
            onChange={(e) => setTeamFinisher(e.target.value)}
            placeholder="Doble Impacto"
            className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none"
          />
        </div>
        <div className="sm:col-span-1">
          <button
            type="submit"
            aria-label="Crear equipo tag"
            disabled={!teamAId || !teamBId || teamAId === teamBId}
            className="w-full min-h-[42px] py-2 px-3 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-xs font-bold text-[#0B0E14] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </form>

      {(state.tagTeams ?? []).length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="Sin equipos registrados"
          description="Forma parejas arriba o haz que dos luchadores brillen juntos en Cartelera para crear alianzas orgánicas."
        />
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {(state.tagTeams ?? []).map((team) => {
            const mA = state.roster.find((w) => w.id === team.memberIds[0]);
            const mB = state.roster.find((w) => w.id === team.memberIds[1]);
            const meta = hydrateTagTeamStats(team, mA, mB);
            const isEditing = editingTeamId === team.id;
            const isSwapping = swapState?.teamId === team.id;
            const rivalTeams = meta.rivalTeamIds
              .map((rid) => (state.tagTeams ?? []).find((t) => t.id === rid)?.name)
              .filter((n): n is string => Boolean(n));

            return (
              <div
                key={team.id}
                className="rounded-2xl bg-[#141923] border border-white/10 p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        tone={
                          meta.status === 'en_crisis'
                            ? 'red'
                            : meta.status === 'reconciliada'
                            ? 'emerald'
                            : 'sky'
                        }
                      >
                        {meta.status === 'en_crisis'
                          ? 'En crisis'
                          : meta.status === 'reconciliada'
                          ? 'Reconciliada'
                          : meta.styleLabel}
                      </Badge>
                      <Badge tone="gold">
                        Prestigio {meta.prestige}
                      </Badge>
                      {meta.titlesWon > 0 && (
                        <Badge tone="emerald">
                          <Award className="w-3 h-3 inline mr-0.5" />
                          {meta.titlesWon} {meta.titlesWon === 1 ? 'título' : 'títulos'}
                        </Badge>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="mt-2 space-y-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Nuevo nombre"
                          className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-[#E5A93C]/50 text-xs text-white focus:outline-none"
                        />
                        <input
                          type="text"
                          value={editFinisher}
                          onChange={(e) => setEditFinisher(e.target.value)}
                          placeholder="Nuevo remate combinado"
                          className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onRenameTagTeam?.(team.id, editName, editFinisher);
                              setEditingTeamId(null);
                            }}
                            className="px-3 min-h-[34px] rounded-lg bg-[#E5A93C] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" /> Guardar
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTeamId(null)}
                            className="px-3 min-h-[34px] rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" /> Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h3 className="font-display text-2xl font-bold text-white mt-1.5 truncate">
                          {team.name}
                        </h3>
                        <div className="text-xs text-slate-400 mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5">
                          <span>
                            Récord:{' '}
                            <strong className="text-white font-mono-tabular">
                              {team.wins}V - {team.losses}D
                            </strong>
                          </span>
                          <span>·</span>
                          <span>
                            Remate: <span className="text-[#E5A93C]">{team.finisher}</span>
                          </span>
                          <span>·</span>
                          <span>Pop. {meta.popularity}</span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {onRenameTagTeam && !isEditing && (
                      <button
                        type="button"
                        aria-label={`Editar ${team.name}`}
                        onClick={() => {
                          soundEngine.playClick();
                          setEditingTeamId(team.id);
                          setEditName(team.name);
                          setEditFinisher(team.finisher);
                        }}
                        className="p-2 min-h-[36px] min-w-[36px] rounded-lg bg-[#0B0E14] border border-white/10 hover:border-[#E5A93C]/50 text-slate-300 hover:text-[#E5A93C] flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onDissolveTagTeam(team.id);
                      }}
                      className="px-3 min-h-[36px] rounded-lg bg-[#0B0E14] border border-white/10 hover:border-red-500/40 text-xs text-slate-400 hover:text-red-400 cursor-pointer shrink-0"
                    >
                      Disolver
                    </button>
                  </div>
                </div>

                {/* Organic Progression Meters */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-white/10">
                  <Meter
                    label="Química"
                    value={team.chemistry}
                    tone={team.chemistry >= 80 ? 'emerald' : 'sky'}
                    suffix="%"
                  />
                  <Meter
                    label="Confianza"
                    value={meta.trust}
                    tone={meta.trust >= 70 ? 'emerald' : 'amber'}
                    suffix="%"
                  />
                  <Meter
                    label="Tensión"
                    value={meta.tension}
                    tone={meta.tension >= 60 ? 'red' : meta.tension >= 30 ? 'amber' : 'emerald'}
                    suffix="%"
                  />
                </div>

                {meta.status === 'en_crisis' && (
                  <div className="px-2.5 py-1.5 rounded-lg bg-red-500/10 border border-red-500/35 text-xs text-red-200 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    Tensión alta en la dupla: una victoria puede reconciliarlos o una derrota provocar una ruptura.
                  </div>
                )}

                {/* Members */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
                  {([mA, mB] as const).map((member, idx) =>
                    member ? (
                      <div
                        key={member.id}
                        className="p-2.5 rounded-xl bg-[#0B0E14] border border-white/10 flex items-center gap-3 min-w-0"
                      >
                        <WrestlerAvatar wrestler={member} size="md" />
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onOpenProfile(member);
                            }}
                            className="text-xs font-semibold text-white hover:text-[#E5A93C] truncate block w-full text-left cursor-pointer"
                          >
                            {member.name}
                          </button>
                          <div className="text-xs text-slate-400 truncate">
                            {member.style} · Lucha {member.skill}
                          </div>
                          {onSwapTagTeamMember && (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                const otherId = team.memberIds[idx === 0 ? 1 : 0];
                                const candidate = state.roster.find(
                                  (w) =>
                                    w.id !== otherId &&
                                    w.id !== member.id &&
                                    w.gender === member.gender
                                );
                                setSwapState({
                                  teamId: team.id,
                                  index: idx as 0 | 1,
                                  memberId: candidate?.id ?? '',
                                });
                              }}
                              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-[#E5A93C] cursor-pointer"
                            >
                              <RefreshCw className="w-2.5 h-2.5" /> Reemplazar
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-[#0B0E14] border border-white/10 text-xs text-slate-500"
                      >
                        Socio no disponible
                      </div>
                    )
                  )}
                </div>

                {/* Partner Swap Editor */}
                {isSwapping && swapState && (
                  <div className="p-3 rounded-xl bg-[#0B0E14] border border-sky-500/35 space-y-2">
                    <div className="text-xs font-semibold text-sky-300">
                      Elegir nuevo integrante para reemplazar al socio #{swapState.index + 1}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <select
                        value={swapState.memberId}
                        onChange={(e) =>
                          setSwapState({ ...swapState, memberId: e.target.value })
                        }
                        className="flex-1 min-w-[160px] min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/15 text-xs text-white focus:outline-none"
                      >
                        {state.roster
                          .filter((w) => {
                            const refMember = swapState.index === 0 ? mB : mA;
                            return (
                              w.id !== team.memberIds[0] &&
                              w.id !== team.memberIds[1] &&
                              (!refMember || w.gender === refMember.gender)
                            );
                          })
                          .map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.name} ({w.style} · OVR {w.ovr})
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        disabled={!swapState.memberId}
                        onClick={() => {
                          if (!swapState.memberId) return;
                          onSwapTagTeamMember?.(team.id, swapState.index, swapState.memberId);
                          setSwapState(null);
                        }}
                        className="px-3 min-h-[38px] rounded-lg bg-sky-500 text-[#0B0E14] text-xs font-bold disabled:opacity-40 cursor-pointer"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => setSwapState(null)}
                        className="px-3 min-h-[38px] rounded-lg bg-[#141923] border border-white/15 text-xs text-slate-300 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                {/* Team Metadata & History */}
                <div className="space-y-1.5 text-xs text-slate-400 pt-1 border-t border-white/5">
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    <span>
                      Combates juntos:{' '}
                      <strong className="text-slate-200 font-mono-tabular">
                        {meta.sharedMatches}
                      </strong>
                    </span>
                    {team.originNote && <span className="text-slate-400">· {team.originNote}</span>}
                    {rivalTeams.length > 0 && (
                      <span className="text-amber-300">
                        · Rivales: {rivalTeams.join(', ')}
                      </span>
                    )}
                  </div>
                  {meta.titleHistory.length > 0 && (
                    <div className="text-emerald-300">{meta.titleHistory[0]}</div>
                  )}
                  {meta.history.length > 0 && (
                    <div className="text-slate-400 italic truncate" title={meta.history[0]}>
                      {meta.history[0]}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
