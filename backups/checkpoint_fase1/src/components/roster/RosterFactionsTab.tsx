import React, { useState } from 'react';
import { Crown, Flame, Plus, Shield, Trash2, UserPlus, Users } from '../ui/icons';
import {
  CareerState,
  FactionAlignment,
  FactionStyle,
  Wrestler,
} from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { Badge, Card, CardBody, CardHeader, EmptyState, Meter } from '../ui';
import { WrestlerAvatar } from '../WrestlerAvatar';

interface RosterFactionsTabProps {
  state: CareerState;
  onCreateFaction: (params: {
    name: string;
    leaderId: string;
    memberIds: string[];
    alignment: FactionAlignment;
    style: FactionStyle;
  }) => void;
  onAddMember: (factionId: string, wrestlerId: string) => void;
  onRemoveMember: (factionId: string, wrestlerId: string) => void;
  onSetLeader: (factionId: string, leaderId: string) => void;
  onDissolveFaction: (factionId: string) => void;
  onSetRelation: (
    factionId: string,
    targetFactionId: string | null,
    relation: 'rival' | 'aliada'
  ) => void;
  onOpenProfile: (wrestler: Wrestler) => void;
}

const FACTION_STYLES: FactionStyle[] = [
  'Dominio Titular',
  'Caos Callejero',
  'Élite Técnica',
  'Hermandad Aérea',
  'Imperio Corporativo',
];

export const RosterFactionsTab: React.FC<RosterFactionsTabProps> = ({
  state,
  onCreateFaction,
  onAddMember,
  onRemoveMember,
  onSetLeader,
  onDissolveFaction,
  onSetRelation,
  onOpenProfile,
}) => {
  const activeFactions = (state.factions ?? []).filter((f) => f.active);
  const unassigned = state.roster.filter((w) => !w.factionId);

  const [newName, setNewName] = useState('');
  const [newAlignment, setNewAlignment] = useState<FactionAlignment>('Heel');
  const [newStyle, setNewStyle] = useState<FactionStyle>('Imperio Corporativo');
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    unassigned.slice(0, 3).map((w) => w.id)
  );
  const [leaderId, setLeaderId] = useState<string>(() => unassigned[0]?.id ?? '');
  const [addMemberChoice, setAddMemberChoice] = useState<Record<string, string>>({});

  const toggleMember = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((x) => x !== id);
        if (leaderId === id) setLeaderId(next[0] ?? '');
        return next;
      }
      if (prev.length >= 5) return prev;
      const next = [...prev, id];
      if (!leaderId) setLeaderId(id);
      return next;
    });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length < 2) return;
    soundEngine.playSignContract();
    const resolvedLeader = selectedIds.includes(leaderId) ? leaderId : selectedIds[0];
    onCreateFaction({
      name: newName,
      leaderId: resolvedLeader,
      memberIds: selectedIds,
      alignment: newAlignment,
      style: newStyle,
    });
    setNewName('');
    setSelectedIds([]);
  };

  return (
    <div className="space-y-6">
      {/* Active Factions */}
      {activeFactions.length === 0 ? (
        <EmptyState
          icon={<Shield className="w-6 h-6" />}
          title="Sin facciones activas en tu elenco"
          description="Forma grupos de 2 a 5 superestrellas para generar bonos de rating en guerras de facciones, historias de traición orgánica y ventas extra de mercancía."
        />
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {activeFactions.map((fac) => {
            const members = fac.memberIds
              .map((id) => state.roster.find((w) => w.id === id))
              .filter((w): w is Wrestler => Boolean(w));
            const otherFactions = activeFactions.filter((o) => o.id !== fac.id);
            const candidateToAdd = addMemberChoice[fac.id] ?? unassigned[0]?.id ?? '';

            return (
              <Card key={fac.id} accent={fac.alignment === 'Heel' ? 'red' : 'gold'}>
                <CardBody className="space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={
                            fac.alignment === 'Heel'
                              ? 'red'
                              : fac.alignment === 'Face'
                              ? 'sky'
                              : 'gold'
                          }
                        >
                          {fac.alignment}
                        </Badge>
                        <Badge tone="neutral">{fac.style}</Badge>
                        <Badge tone="emerald">+{fac.merchBoostPct}% Merch</Badge>
                      </div>
                      <h3 className="font-display text-2xl font-bold text-white mt-1.5">
                        {fac.name}
                      </h3>
                      <div className="text-xs text-slate-400">
                        Fundada en Semana {fac.formedWeek} · {members.length}/5 integrantes
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onDissolveFaction(fac.id);
                      }}
                      title="Disolver facción"
                      className="min-w-[38px] min-h-[38px] rounded-lg bg-[#0B0E14] border border-white/10 hover:border-red-500/45 text-slate-400 hover:text-red-400 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Faction Meters */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <Meter label="Cohesión" value={fac.cohesion} suffix="%" tone="emerald" size="xs" />
                    <Meter label="Dominio" value={fac.dominance} suffix="%" tone="gold" size="xs" />
                    <Meter
                      label="Tensión Interna"
                      value={fac.tension}
                      suffix="%"
                      tone={fac.tension >= 65 ? 'red' : 'amber'}
                      size="xs"
                    />
                    <Meter label="Calor del Público" value={fac.heat} suffix="%" tone="sky" size="xs" />
                  </div>

                  {fac.tension >= 65 && (
                    <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/35 text-xs text-red-200 flex items-center gap-2">
                      <Flame className="w-4 h-4 text-red-400 shrink-0" />
                      Alta tensión interna: riesgo real de traición o ruptura si no mejora la cohesión.
                    </div>
                  )}

                  {/* Members List */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-white">Integrantes</div>
                    <div className="space-y-1.5">
                      {members.map((m) => {
                        const isLeader = m.id === fac.leaderId;
                        return (
                          <div
                            key={m.id}
                            className="p-2.5 rounded-xl bg-[#0B0E14] border border-white/10 flex items-center justify-between gap-2"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                onOpenProfile(m);
                              }}
                              className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
                            >
                              <WrestlerAvatar wrestler={m} size="sm" />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-white group-hover:text-[#E5A93C] truncate flex items-center gap-1.5">
                                  {m.name}
                                  {isLeader && (
                                    <Crown className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
                                  )}
                                </div>
                                <div className="text-xs text-slate-400 font-mono-tabular">
                                  OVR {m.ovr} · Moral {m.morale}%
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {!isLeader && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playClick();
                                    onSetLeader(fac.id, m.id);
                                  }}
                                  className="px-2 min-h-[32px] rounded-lg bg-[#141923] border border-white/10 hover:border-[#E5A93C]/50 text-xs text-[#E5A93C] cursor-pointer"
                                >
                                  Líder
                                </button>
                              )}
                              {members.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playClick();
                                    onRemoveMember(fac.id, m.id);
                                  }}
                                  className="px-2 min-h-[32px] rounded-lg bg-[#141923] border border-white/10 hover:border-red-500/40 text-xs text-slate-400 hover:text-red-300 cursor-pointer"
                                >
                                  Sacar
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add member if room */}
                    {members.length < 5 && unassigned.length > 0 && (
                      <div className="flex items-center gap-2 pt-1">
                        <select
                          value={candidateToAdd}
                          onChange={(e) =>
                            setAddMemberChoice((prev) => ({ ...prev, [fac.id]: e.target.value }))
                          }
                          className="flex-1 px-2.5 min-h-[38px] rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white"
                        >
                          {unassigned.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} (OVR {u.ovr} · {u.alignment})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={!candidateToAdd}
                          onClick={() => {
                            soundEngine.playClick();
                            if (candidateToAdd) onAddMember(fac.id, candidateToAdd);
                          }}
                          className="px-3 min-h-[38px] rounded-lg bg-[#1B2230] hover:bg-[#252E42] border border-[#E5A93C]/40 text-xs font-semibold text-[#E5A93C] inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Añadir
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Faction Rivalries / Alliances */}
                  {otherFactions.length > 0 && (
                    <div className="grid sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/10 text-xs">
                      <div>
                        <label className="block text-xs text-red-300 mb-1">
                          Facción Rival Declarada (+★ en cruces)
                        </label>
                        <select
                          value={fac.rivalFactionId ?? ''}
                          onChange={(e) =>
                            onSetRelation(fac.id, e.target.value || null, 'rival')
                          }
                          className="w-full px-2.5 min-h-[38px] rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white"
                        >
                          <option value="">Sin rival directo</option>
                          {otherFactions.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-emerald-300 mb-1">
                          Facción Aliada
                        </label>
                        <select
                          value={fac.alliedFactionId ?? ''}
                          onChange={(e) =>
                            onSetRelation(fac.id, e.target.value || null, 'aliada')
                          }
                          className="w-full px-2.5 min-h-[38px] rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white"
                        >
                          <option value="">Sin alianza</option>
                          {otherFactions.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Faction Chronicle */}
                  {fac.history.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-[#0B0E14]/70 border border-white/5 text-xs text-slate-400 space-y-1">
                      {fac.history.slice(0, 3).map((h, i) => (
                        <div key={i}>• {h}</div>
                      ))}
                    </div>
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Faction Form */}
      <Card>
        <CardHeader
          title="Fundar Nueva Facción"
          subtitle="Selecciona entre 2 y 5 superestrellas libres de facción y designa a su líder"
          icon={<Users className="w-5 h-5 text-[#E5A93C]" />}
        />
        <CardBody>
          {unassigned.length < 2 ? (
            <div className="text-xs text-slate-400">
              Necesitas al menos 2 luchadores sin facción en tu roster para fundar un nuevo grupo.
            </div>
          ) : (
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid sm:grid-cols-4 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block text-slate-400 mb-1">Nombre de la Facción</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ej: La Nueva Dinastía"
                    className="w-full px-3 min-h-[42px] rounded-xl bg-[#0B0E14] border border-white/15 text-white focus:outline-none focus:border-[#E5A93C]"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Alineación</label>
                  <select
                    value={newAlignment}
                    onChange={(e) => setNewAlignment(e.target.value as FactionAlignment)}
                    className="w-full px-3 min-h-[42px] rounded-xl bg-[#0B0E14] border border-white/15 text-white"
                  >
                    <option value="Heel">Heel (Rudos)</option>
                    <option value="Face">Face (Técnicos)</option>
                    <option value="Mixta">Mixta / Rebelde</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Identidad</label>
                  <select
                    value={newStyle}
                    onChange={(e) => setNewStyle(e.target.value as FactionStyle)}
                    className="w-full px-3 min-h-[42px] rounded-xl bg-[#0B0E14] border border-white/15 text-white"
                  >
                    {FACTION_STYLES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-300 font-medium">
                    Miembros elegidos ({selectedIds.length}/5 · mín. 2)
                  </span>
                  {selectedIds.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">Líder:</span>
                      <select
                        value={selectedIds.includes(leaderId) ? leaderId : selectedIds[0]}
                        onChange={(e) => setLeaderId(e.target.value)}
                        className="px-2.5 py-1 rounded-lg bg-[#0B0E14] border border-[#E5A93C]/50 text-[#E5A93C] text-xs font-semibold"
                      >
                        {selectedIds.map((id) => {
                          const w = state.roster.find((x) => x.id === id);
                          return (
                            <option key={id} value={id}>
                              {w?.name ?? id}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-[220px] overflow-y-auto pr-1">
                  {unassigned.map((w) => {
                    const checked = selectedIds.includes(w.id);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => toggleMember(w.id)}
                        className={`p-2 rounded-xl border text-left text-xs transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#E5A93C]/15 border-[#E5A93C] text-white'
                            : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="font-semibold truncate">{w.name}</div>
                        <div className="text-xs text-slate-400 font-mono-tabular">
                          OVR {w.ovr} · {w.alignment}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={newName.trim().length < 3 || selectedIds.length < 2}
                className="min-h-[44px] px-5 rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Oficializar Facción ({selectedIds.length} miembros)
              </button>
            </form>
          )}
        </CardBody>
      </Card>
    </div>
  );
};
