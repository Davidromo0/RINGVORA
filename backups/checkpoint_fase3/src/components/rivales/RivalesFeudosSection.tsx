import React, { useState } from 'react';
import { Flame, Plus, Trophy } from '../ui/icons';
import { areWrestlersCompatible, deriveRivalryStage, getPairKey } from '../../engine/simulator';
import { CareerState, Rivalry, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { Badge, Card, CardBody, CardHeader, EmptyState, Meter } from '../ui';
import { CATEGORY_LABELS, STAGE_META } from './rivalesMeta';

interface RivalesFeudosSectionProps {
  state: CareerState;
  activeRivalries: Rivalry[];
  historicRivalries: Rivalry[];
  onCreateRivalry: (wrestlerAId: string, wrestlerBId: string) => void;
  onResolveRivalry: (rivalryId: string) => void;
  onOpenProfile: (wrestler: Wrestler, isOwned: boolean) => void;
}

export const RivalesFeudosSection: React.FC<RivalesFeudosSectionProps> = ({
  state,
  activeRivalries,
  historicRivalries,
  onCreateRivalry,
  onResolveRivalry,
  onOpenProfile,
}) => {
  const [wA, setWA] = useState<string>(state.roster[0]?.id ?? '');
  const [wB, setWB] = useState<string>(state.roster[1]?.id ?? '');

  const selectedA = state.roster.find((w) => w.id === wA);
  const selectedB = state.roster.find((w) => w.id === wB);
  const pairCompat =
    selectedA && selectedB && selectedA.id !== selectedB.id
      ? areWrestlersCompatible(selectedA, selectedB)
      : null;

  const handleAddRivalry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wA || !wB || wA === wB) return;
    soundEngine.playClick();
    onCreateRivalry(wA, wB);
  };

  return (
    <Card>
      <CardHeader
        title={`Rivalidades Activas (${activeRivalries.length})`}
        subtitle="Las rivalidades nacen automáticamente cuando dos luchadores compatibles se enfrentan 2 o más veces."
        icon={<Flame className="w-5 h-5 text-[#DC2626]" />}
      />
      <CardBody className="space-y-5">
        <form
          onSubmit={handleAddRivalry}
          className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 grid sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-5">
            <label className="block text-xs text-slate-400 mb-1">Luchador A</label>
            <select
              value={wA}
              onChange={(e) => setWA(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#141923] border border-white/15 text-xs text-white focus:outline-none"
            >
              {state.roster.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.alignment} · {w.division})
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-5">
            <label className="block text-xs text-slate-400 mb-1">Luchador B</label>
            <select
              value={wB}
              onChange={(e) => setWB(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#141923] border border-white/15 text-xs text-white focus:outline-none"
            >
              {state.roster.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.alignment} · {w.division})
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={!wA || !wB || wA === wB}
              className="w-full min-h-[44px] py-2 px-3 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-xs font-bold text-[#0B0E14] flex items-center justify-center gap-1 transition-colors disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Iniciar
            </button>
          </div>
          {pairCompat && (
            <div className="sm:col-span-12 text-xs">
              <span className={pairCompat.compatible ? 'text-emerald-400' : 'text-slate-400'}>
                Compatibilidad: {pairCompat.reason} · Enfrentamientos previos:{' '}
                {state.pairEncounters[getPairKey(wA, wB)] ?? 0}
              </span>
            </div>
          )}
        </form>

        {activeRivalries.length === 0 ? (
          <EmptyState
            icon={<Flame className="w-7 h-7" />}
            title="No hay rivalidades activas"
            description="Inicia una arriba o programa enfrentamientos compatibles repetidos en tu cartelera."
          />
        ) : (
          <div className="space-y-3">
            {activeRivalries.map((r) => {
              const a = state.roster.find((w) => w.id === r.wrestlerAId);
              const b = state.roster.find((w) => w.id === r.wrestlerBId);
              if (!a || !b) return null;
              const stage = deriveRivalryStage(r);
              const stageMeta = STAGE_META[stage];
              const catLabel = CATEGORY_LABELS[r.category ?? 'personal'];
              const readyForHistoric = r.heat >= 90 && r.weeksActive >= 6;

              return (
                <div
                  key={r.id}
                  className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="flex items-center -space-x-2 shrink-0">
                      <WrestlerAvatar wrestler={a} size="md" />
                      <WrestlerAvatar wrestler={b} size="md" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={stageMeta.tone}>{stageMeta.label}</Badge>
                        <Badge tone="neutral">{catLabel}</Badge>
                        {r.titleInvolved && <Badge tone="gold">Oro en Juego</Badge>}
                      </div>
                      <div className="text-base font-semibold text-white flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenProfile(a, true);
                          }}
                          className="hover:text-[#E5A93C] transition-colors cursor-pointer"
                        >
                          {a.name}
                        </button>
                        <span className="text-slate-500 text-xs">vs.</span>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenProfile(b, true);
                          }}
                          className="hover:text-[#E5A93C] transition-colors cursor-pointer"
                        >
                          {b.name}
                        </button>
                      </div>
                      <Meter
                        label={`${r.weeksActive}/6 sem. · ${
                          readyForHistoric
                            ? '¡Lista para gran cierre Histórico en PPV!'
                            : 'Meta Histórica: 90% calor + 6 sem.'
                        }`}
                        value={r.heat}
                        max={100}
                        tone={r.heat >= 85 ? 'red' : r.heat >= 55 ? 'gold' : 'sky'}
                        showValue
                        suffix="/100"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onResolveRivalry(r.id);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-white/15 text-xs font-semibold text-slate-200 hover:text-white hover:border-white/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Cerrar Rivalidad
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {historicRivalries.length > 0 && (
          <div className="pt-4 border-t border-white/10 space-y-2.5">
            <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5">
              <Trophy className="w-4 h-4" />
              Salón de Rivalidades Históricas ({historicRivalries.length})
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {historicRivalries.map((hr) => {
                const a = state.roster.find((w) => w.id === hr.wrestlerAId);
                const b = state.roster.find((w) => w.id === hr.wrestlerBId);
                return (
                  <div
                    key={hr.id}
                    className="p-3 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/40 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white flex flex-wrap items-center gap-1">
                        {a ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onOpenProfile(a, true);
                            }}
                            className="hover:text-[#E5A93C] hover:underline cursor-pointer"
                          >
                            {a.name}
                          </button>
                        ) : (
                          <span>{hr.wrestlerAId}</span>
                        )}
                        <span className="text-slate-400">vs.</span>
                        {b ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onOpenProfile(b, true);
                            }}
                            className="hover:text-[#E5A93C] hover:underline cursor-pointer"
                          >
                            {b.name}
                          </button>
                        ) : (
                          <span>{hr.wrestlerBId}</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400">
                        {CATEGORY_LABELS[hr.category ?? 'personal']} · {hr.weeksActive} sem. · Calor pico {hr.heat}%
                      </div>
                    </div>
                    <Badge tone="gold">Histórica</Badge>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
};
