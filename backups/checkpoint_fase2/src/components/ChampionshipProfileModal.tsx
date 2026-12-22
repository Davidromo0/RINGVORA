import React from 'react';
import { Award, Building2, History, Users, Shield, Trophy } from './ui/icons';
import { CareerState, Championship, Wrestler, WorkspaceTab } from '../types/game';
import { WrestlerAvatar } from './WrestlerAvatar';
import { Drawer, type BreadcrumbItem } from './ui';
import { soundEngine } from '../utils/audio';
import { assetUrl } from '../utils/assets';

interface ChampionshipProfileModalProps {
  championship: Championship;
  state: CareerState;
  onClose: () => void;
  onBack?: () => void;
  breadcrumbs?: BreadcrumbItem[];
  onOpenWrestler: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenWrestlerByRef: (wrestlerId?: string, wrestlerName?: string) => void;
  onOpenLeague: (leagueId: string) => void;
  onNavigateTab?: (tab: WorkspaceTab) => void;
}

export const ChampionshipProfileModal: React.FC<ChampionshipProfileModalProps> = ({
  championship,
  state,
  onClose,
  onBack,
  breadcrumbs,
  onOpenWrestler,
  onOpenWrestlerByRef,
  onOpenLeague,
  onNavigateTab,
}) => {
  const isPlayerBelt =
    championship.leagueId === 'player' ||
    state.championships.some((c) => c.id === championship.id);

  const ownerLeague = isPlayerBelt
    ? undefined
    : state.leagues.find((l) => l.id === championship.leagueId);

  const ownerRoster = isPlayerBelt
    ? state.roster
    : ownerLeague?.roster?.length
    ? ownerLeague.roster
    : ownerLeague?.topStars ?? [];

  const ownerLabel = isPlayerBelt
    ? state.brand.name
    : ownerLeague
    ? `${ownerLeague.name} (${ownerLeague.shortCode})`
    : 'Circuito Mundial';

  const holder = championship.holderId
    ? ownerRoster.find((w) => w.id === championship.holderId)
    : undefined;
  const holderPartner = championship.holderPartnerId
    ? ownerRoster.find((w) => w.id === championship.holderPartnerId)
    : undefined;

  const contenders = (championship.contenderIds ?? [])
    .map((id) => ownerRoster.find((w) => w.id === id))
    .filter((w): w is Wrestler => Boolean(w));

  const tierLabel =
    championship.tier === 'principal'
      ? 'Campeonato Mundial / Principal'
      : championship.tier === 'secundario'
      ? 'Campeonato Secundario / Divisional'
      : 'Campeonato Especial';

  const reignLengthWeeks = holder
    ? Math.max(1, state.week - (championship.wonWeek ?? state.week) + 1)
    : 0;

  return (
    <Drawer
      onClose={onClose}
      onBack={onBack}
      breadcrumbs={breadcrumbs}
      size="lg"
      title={championship.name}
      subtitle={`División ${championship.division} · ${tierLabel}`}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-[#E5A93C]" />
            Haz clic en cualquier campeón o contendiente para abrir su perfil.
          </div>

          {isPlayerBelt && onNavigateTab && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
                onNavigateTab('roster');
              }}
              className="px-4 py-2 min-h-[40px] rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold cursor-pointer"
            >
              Gestionar en Campeonatos
            </button>
          )}
        </div>
      }
    >
      {/* Belt Hero Banner */}
      <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 flex items-center gap-4">
        <img
          src={assetUrl(championship.imageUrl)}
          alt={championship.name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-20 h-20 rounded-xl object-cover border-2 border-[#E5A93C]/60 bg-[#141923] shrink-0"
        />
        <div className="min-w-0 space-y-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenLeague(isPlayerBelt ? 'player' : ownerLeague?.id ?? 'player');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-white/15 hover:border-[#E5A93C]/50 text-slate-200 hover:text-[#E5A93C] font-medium cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5 text-[#E5A93C]" />
              {ownerLabel}
            </button>
            <span className="font-mono-tabular text-slate-300">
              Prestigio: <strong className="text-[#E5A93C]">{championship.prestige ?? 70}/100</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="space-y-5 text-xs">
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-slate-400">Defensas Actuales</div>
              <div className="font-mono-tabular text-xl font-extrabold text-white mt-0.5">
                {championship.defenses}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-slate-400">Reinados Históricos</div>
              <div className="font-mono-tabular text-xl font-extrabold text-[#E5A93C] mt-0.5">
                {championship.stats?.totalReigns ?? championship.reignHistory?.length ?? 0}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-slate-400">Reinado Más Largo</div>
              <div className="font-mono-tabular text-xl font-extrabold text-emerald-400 mt-0.5">
                {championship.stats?.longestReignWeeks ?? 0} sem.
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-slate-400">Mejor Defensa</div>
              <div className="font-mono-tabular text-xl font-extrabold text-sky-400 mt-0.5">
                {(championship.stats?.bestDefenseRating ?? 0) > 0
                  ? `${championship.stats.bestDefenseRating.toFixed(1)}★`
                  : 'N/A'}
              </div>
            </div>
          </div>

          {/* Current Champion(s) */}
          <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-3">
            <div className="font-semibold text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-[#E5A93C]" />
              Monarca Actual
            </div>
            {holder ? (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenWrestler(holder, isPlayerBelt);
                  }}
                  className="flex-1 min-w-[220px] p-3 rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-[#E5A93C]/40 flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <WrestlerAvatar wrestler={holder} size="sm" />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#E5A93C] truncate">{holder.name}</div>
                    <div className="text-xs text-slate-300">
                      OVR {holder.ovr ?? 75} · Campeón desde Sem. {championship.wonWeek} ({reignLengthWeeks} sem.)
                    </div>
                  </div>
                </button>
                {holderPartner && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenWrestler(holderPartner, isPlayerBelt);
                    }}
                    className="flex-1 min-w-[220px] p-3 rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-[#E5A93C]/40 flex items-center gap-3 text-left transition-colors cursor-pointer"
                  >
                    <WrestlerAvatar wrestler={holderPartner} size="sm" />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#E5A93C] truncate">
                        {holderPartner.name}
                      </div>
                      <div className="text-xs text-slate-300">
                        OVR {holderPartner.ovr ?? 75} · Co-Campeón de Parejas
                      </div>
                    </div>
                  </button>
                )}
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-[#141923] border border-white/10 text-slate-300 flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-400" />
                Título Vacante actualmente — listo para coronar nuevo monarca.
              </div>
            )}
          </div>

          {/* Top Contenders */}
          {contenders.length > 0 && (
            <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2.5">
              <div className="font-semibold text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-sky-400" />
                Principales Contendientes de la División
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {contenders.slice(0, 4).map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenWrestler(c, isPlayerBelt);
                    }}
                    className="p-2.5 rounded-lg bg-[#141923] hover:bg-[#1B2230] border border-white/10 hover:border-[#E5A93C]/40 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-tabular font-bold text-[#E5A93C] w-5">
                        #{idx + 1}
                      </span>
                      <WrestlerAvatar wrestler={c} size="sm" />
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">{c.name}</div>
                        <div className="text-xs text-slate-400 truncate">
                          {c.style} · Pop {c.popularity}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono-tabular font-bold text-[#E5A93C] shrink-0">
                      {c.ovr ?? 74}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Reign History */}
          <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2.5">
            <div className="font-semibold text-white flex items-center gap-1.5">
              <History className="w-4 h-4 text-amber-400" />
              Historial de Reinados
            </div>
            {(championship.reignHistory ?? []).length > 0 ? (
              <div className="space-y-2">
                {championship.reignHistory.map((r, idx) => (
                  <div
                    key={`${r.championName}_${r.wonWeek}_${idx}`}
                    className="p-2.5 rounded-lg bg-[#141923] border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenWrestlerByRef(r.championId ?? undefined, r.championName)}
                        className="font-semibold text-white hover:text-[#E5A93C] hover:underline cursor-pointer text-left"
                      >
                        {r.championName}
                      </button>
                      {r.partnerName && (
                        <>
                          {' & '}
                          <button
                            type="button"
                            onClick={() => onOpenWrestlerByRef(undefined, r.partnerName)}
                            className="font-semibold text-white hover:text-[#E5A93C] hover:underline cursor-pointer text-left"
                          >
                            {r.partnerName}
                          </button>
                        </>
                      )}
                      <div className="text-xs text-slate-400 font-mono-tabular">
                        Sem. {r.wonWeek} {r.lostWeek ? `→ Sem. ${r.lostWeek}` : '→ Actualidad'}
                      </div>
                    </div>
                    <span className="font-mono-tabular text-[#E5A93C] font-semibold shrink-0">
                      {r.defenses} def.
                    </span>
                  </div>
                ))}
              </div>
            ) : championship.history?.length > 0 ? (
              <ul className="space-y-1 text-slate-300">
                {championship.history.map((h, idx) => (
                  <li key={idx} className="p-2 rounded bg-[#141923] border border-white/10">
                    {h}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-slate-400">Sin defensas ni reinados históricos aún.</div>
            )}
          </div>
        </div>
    </Drawer>
  );
};
