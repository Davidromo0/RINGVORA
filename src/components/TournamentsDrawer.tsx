import { useState } from 'react';
import {
  Dices,
  FastForward,
  Flame,
  Play,
  Plus,
  Trash2,
  Trophy,
} from './ui/icons';
import {
  type EventBrandKey,
  getEventBrand,
  resolveEventBrandKey,
} from '../data/eventBranding';
import { TOURNAMENT_CAPS } from '../engine/tournaments';
import type { CareerState, TournamentFormat, TournamentState } from '../types/game';
import { useI18n, type TranslationKey } from '../i18n';
import { soundEngine } from '../utils/audio';
import { EventLogo, EventStingerOverlay } from './events';
import { Drawer, Tabs } from './ui';

type TournamentsTab = 'active' | 'create';
type PresetId = 'kotr8' | 'rumble12' | 'rumble20' | 'tag4' | 'tag8' | 'ko4' | 'ko8' | 'rr4';

const PRESET_CONFIG: Record<
  PresetId,
  { format: TournamentFormat; size: 4 | 8 | 12 | 20; hint: string }
> = {
  kotr8: {
    format: 'king_of_the_ring',
    size: 8,
    hint: '8 luchadores · Corona Monarca del Ring + oportunidad titular mundial + $42k',
  },
  rumble12: {
    format: 'royal_rumble',
    size: 12,
    hint: '12 entradas · Eliminaciones, resistencia + oportunidad titular + $38k',
  },
  rumble20: {
    format: 'royal_rumble',
    size: 20,
    hint: '20 entradas · Final 4, sorpresas/leyendas + estelar titular + $55k',
  },
  tag4: {
    format: 'tag_team',
    size: 4,
    hint: '4 parejas · +12 química, prestigio de equipo + oportunidad titular',
  },
  tag8: {
    format: 'tag_team',
    size: 8,
    hint: '8 parejas · Gran copa de duplas + oportunidad titular + $32k',
  },
  ko4: {
    format: 'eliminatoria',
    size: 4,
    hint: '4 luchadores · Semis y final · +$16k, +1.4k fans',
  },
  ko8: {
    format: 'eliminatoria',
    size: 8,
    hint: '8 luchadores · Cuartos, semis y final · +$28k, +2.4k fans',
  },
  rr4: {
    format: 'round_robin',
    size: 4,
    hint: '4 luchadores · Liga todos contra todos · +$22k, +2k fans',
  },
};

export interface TournamentsDrawerProps {
  career: CareerState;
  onClose: () => void;
  onCreateTournament: (params: {
    name?: string;
    format: TournamentFormat;
    size: 4 | 8 | 12 | 20;
  }) => void;
  onResolveMatch: (tournamentId: string, matchId: string, winnerId?: string) => void;
  onAutoResolveTournament?: (tournamentId: string) => void;
  onSimulateRoyalRumble?: (tournamentId: string) => void;
  onAbandonTournament: (tournamentId: string) => void;
}

export function TournamentsDrawer({
  career,
  onClose,
  onCreateTournament,
  onResolveMatch,
  onAutoResolveTournament,
  onSimulateRoyalRumble,
  onAbandonTournament,
}: TournamentsDrawerProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<TournamentsTab>('active');
  const [name, setName] = useState('');
  const [preset, setPreset] = useState<PresetId>('kotr8');
  const [stinger, setStinger] = useState<{
    brandKey: EventBrandKey;
    title: string;
    subtitle?: string;
  } | null>(null);

  const list = career.tournaments ?? [];
  const activeCount = list.filter((tr) => tr.status === 'activo').length;
  const atLimit = activeCount >= TOURNAMENT_CAPS.maxActiveTournaments;

  const handleCreate = () => {
    const cfg = PRESET_CONFIG[preset];
    onCreateTournament({
      name: name.trim() || undefined,
      format: cfg.format,
      size: cfg.size,
    });
    setName('');
    setTab('active');
  };

  const renderRumbleDetails = (tr: TournamentState) => {
    if (tr.status === 'activo') {
      return (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-400/30 space-y-2.5">
          <p className="text-xs text-slate-200 leading-relaxed">
            {tr.size} luchadores entrarán en orden aleatorio. El ganador recibe momentum masivo, fama, premios económicos y una <strong>oportunidad titular estelar garantizada</strong>. Puede haber sorpresas y leyendas invitadas.
          </p>
          {onSimulateRoyalRumble && (
            <button
              type="button"
              data-testid={`run-rumble-btn-${tr.id}`}
              onClick={() => {
                soundEngine.playClick();
                onSimulateRoyalRumble(tr.id);
              }}
              className="min-h-[44px] px-4 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              {t('tournaments.btn.runRumble')}
            </button>
          )}
        </div>
      );
    }

    const rs = tr.rumbleStats;
    if (!rs) return null;
    return (
      <div className="space-y-2.5 pt-1" data-testid="royal-rumble-report">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <div className="p-2.5 rounded-lg bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Más Eliminaciones</div>
            <div className="text-white font-bold mt-0.5">
              {rs.mostEliminationsName} ({rs.mostEliminationsCount})
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Más Resistencia</div>
            <div className="text-white font-bold mt-0.5">{rs.ironManName}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#0B0E14] border border-white/10">
            <div className="text-slate-400">Final 4</div>
            <div className="text-white font-semibold mt-0.5 leading-snug">
              {rs.finalFour.join(' · ')}
            </div>
          </div>
        </div>
        {rs.surpriseEntrants.length > 0 && (
          <div className="text-xs text-amber-300">
            Entradas sorpresa: {rs.surpriseEntrants.join(' · ')}
          </div>
        )}
        <div className="rounded-lg bg-[#0B0E14] border border-white/10 max-h-48 overflow-y-auto divide-y divide-white/5">
          {rs.eliminations.slice().reverse().map((el) => (
            <div
              key={el.order}
              className="px-3 py-1.5 text-xs flex items-center justify-between gap-2"
            >
              <span className="text-slate-300 min-w-0 truncate">
                <strong className="font-mono-tabular text-slate-400">#{el.order}</strong>{' '}
                <span className="text-white">{el.eliminatedName}</span> eliminado por{' '}
                <span className="text-[#E5A93C] font-semibold">{el.eliminatedByName}</span>
              </span>
              <span className="font-mono-tabular text-slate-500 shrink-0">
                Ent. #{el.entryNumber}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <Drawer
      open
      onClose={onClose}
      size="lg"
      title={t('tournaments.title')}
      subtitle={t('tournaments.subtitle')}
    >
      <div className="space-y-4">
        {stinger && (
          <EventStingerOverlay
            brandKey={stinger.brandKey}
            title={stinger.title}
            subtitle={stinger.subtitle}
            onClose={() => setStinger(null)}
          />
        )}
        <Tabs<TournamentsTab>
          value={tab}
          onChange={(next) => {
            soundEngine.playClick();
            setTab(next);
          }}
          items={[
            {
              id: 'active',
              label: t('tournaments.tab.active'),
              icon: <Trophy className="w-4 h-4" />,
              badge: activeCount > 0 ? activeCount : undefined,
              badgeTone: 'gold',
            },
            {
              id: 'create',
              label: t('tournaments.tab.create'),
              icon: <Plus className="w-4 h-4" />,
            },
          ]}
        />

        {tab === 'active' && (
          <div className="space-y-3" data-testid="tournaments-tab-active">
            {list.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#10151E] border border-white/10">
                <p className="text-xs text-slate-400">{t('tournaments.empty')}</p>
              </div>
            ) : (
              list.map((tr) => {
                const trBrandKey = resolveEventBrandKey({ tournamentFormat: tr.format });
                const trBrand = getEventBrand(trBrandKey);
                return (
                <div
                  key={tr.id}
                  className={`p-4 rounded-xl bg-gradient-to-br ${trBrand.surfaceGradientClass} border ${trBrand.borderClass} space-y-3`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <EventLogo brandKey={trBrandKey} size="md" showAura={tr.status === 'activo'} />
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-sm font-bold text-white truncate">
                          {tr.name}
                        </div>
                        <div className="text-xs text-slate-400 font-mono-tabular">
                          {t(`tournaments.format.${tr.format}` as TranslationKey)} · {tr.size} ·{' '}
                          <span
                            className={
                              tr.status === 'completado' ? 'text-emerald-400 font-semibold' : 'text-[#E5A93C] font-semibold'
                            }
                          >
                            {t(`tournaments.status.${tr.status}` as TranslationKey)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setStinger({
                            brandKey: trBrandKey,
                            title: tr.name,
                            subtitle: `${trBrand.kicker} · ${tr.size} participantes`,
                          });
                        }}
                        className="min-h-[40px] px-3 rounded-lg bg-[#0B0E14]/80 hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 text-[#E5A93C]" />
                        <span>Intro</span>
                      </button>
                      {tr.status === 'activo' &&
                        tr.format !== 'royal_rumble' &&
                        onAutoResolveTournament && (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onAutoResolveTournament(tr.id);
                            }}
                            className="min-h-[40px] px-3 rounded-lg bg-[#E5A93C]/15 hover:bg-[#E5A93C]/25 border border-[#E5A93C]/40 text-xs font-semibold text-[#E5A93C] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            <FastForward className="w-3.5 h-3.5" />
                            <span>{t('tournaments.btn.autoResolve')}</span>
                          </button>
                        )}
                      <button
                        type="button"
                        aria-label={t('tournaments.btn.cancel')}
                        onClick={() => {
                          soundEngine.playClick();
                          onAbandonTournament(tr.id);
                        }}
                        className="min-h-[40px] px-3 rounded-lg bg-[#1B2230] hover:bg-rose-500/20 border border-white/10 text-xs text-slate-300 hover:text-rose-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t('tournaments.btn.cancel')}</span>
                      </button>
                    </div>
                  </div>

                  {tr.championName && (
                    <div className="px-3 py-2.5 rounded-xl bg-[#E5A93C]/12 border border-[#E5A93C]/40 text-xs font-bold text-[#E5A93C] space-y-1">
                      <div className="flex items-center gap-2">
                        <Trophy className="w-4 h-4 shrink-0" />
                        <span>{t('tournaments.championLabel', { name: tr.championName })}</span>
                      </div>
                      {tr.consequencesSummary && tr.consequencesSummary.length > 0 && (
                        <div className="text-xs font-normal text-slate-200">
                          {tr.consequencesSummary.join(' · ')}
                        </div>
                      )}
                    </div>
                  )}

                  {tr.format === 'royal_rumble' && renderRumbleDetails(tr)}

                  {tr.format === 'tag_team' && tr.tagEntries && tr.tagEntries.length > 0 && (
                    <div className="text-xs text-slate-400">
                      Equipos:{' '}
                      {tr.tagEntries.map((te) => `${te.teamName} (${te.memberNames.join(' & ')})`).join(' · ')}
                    </div>
                  )}

                  {tr.format === 'round_robin' && tr.standings && (
                    <div className="rounded-xl bg-[#0B0E14] border border-white/10 overflow-hidden">
                      <div className="px-3 py-2 border-b border-white/10 text-xs font-semibold text-slate-300">
                        {t('tournaments.standings.title')}
                      </div>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-slate-400 border-b border-white/10">
                            <th className="text-left px-3 py-1.5 font-medium">
                              {t('tournaments.standings.name')}
                            </th>
                            <th className="text-right px-2 py-1.5 font-medium">
                              {t('tournaments.standings.wl')}
                            </th>
                            <th className="text-right px-3 py-1.5 font-medium">
                              {t('tournaments.standings.pts')}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {tr.standings.map((row) => (
                            <tr key={row.wrestlerId} className="border-b border-white/5 last:border-0">
                              <td className="px-3 py-1.5 text-slate-100 font-medium">
                                {row.wrestlerName}
                              </td>
                              <td className="px-2 py-1.5 text-right text-slate-300 tabular-nums">
                                {row.wins}-{row.losses}
                              </td>
                              <td className="px-3 py-1.5 text-right text-[#E5A93C] font-bold tabular-nums">
                                {row.points}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {tr.matches.length > 0 && (
                    <div className="divide-y divide-white/10 rounded-xl bg-[#0B0E14] border border-white/10 overflow-hidden">
                      {tr.matches.map((m) => {
                        const ready = Boolean(m.aId && m.bId) && !m.completed;
                        return (
                          <div key={m.id} className="p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="text-slate-400 font-medium">
                                {t('tournaments.roundLabel', { round: m.round })}
                              </span>
                              {m.completed && m.rating !== undefined && (
                                <span className="font-mono-tabular font-bold text-[#E5A93C]">
                                  {m.rating.toFixed(2)}★
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-semibold text-white">
                              {m.aId ? m.aName : t('tournaments.tbd')}{' '}
                              <span className="text-slate-500">vs</span>{' '}
                              {m.bId ? m.bName : t('tournaments.tbd')}
                            </div>
                            {m.completed && m.winnerName ? (
                              <div className="text-xs text-emerald-300 font-semibold">
                                ✓ {m.winnerName}
                              </div>
                            ) : ready ? (
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playClick();
                                    onResolveMatch(tr.id, m.id, m.aId!);
                                  }}
                                  className="min-h-[40px] px-3 rounded-lg bg-[#1B2230] hover:bg-[#253044] border border-white/10 text-xs font-semibold text-white cursor-pointer"
                                >
                                  {m.aName}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playClick();
                                    onResolveMatch(tr.id, m.id, m.bId!);
                                  }}
                                  className="min-h-[40px] px-3 rounded-lg bg-[#1B2230] hover:bg-[#253044] border border-white/10 text-xs font-semibold text-white cursor-pointer"
                                >
                                  {m.bName}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playClick();
                                    onResolveMatch(tr.id, m.id);
                                  }}
                                  className="min-h-[40px] px-3 rounded-lg bg-[#E5A93C] hover:bg-[#f0b84e] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                                >
                                  <Dices className="w-3.5 h-3.5" />
                                  {t('tournaments.btn.simMatch')}
                                </button>
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'create' && (
          <div
            className="p-4 rounded-xl bg-[#10151E] border border-white/10 space-y-4"
            data-testid="tournaments-tab-create"
          >
            <div className="space-y-1.5">
              <label htmlFor="trn-name" className="text-xs font-semibold text-slate-300">
                {t('tournaments.create.nameLabel')}
              </label>
              <input
                id="trn-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('tournaments.create.namePlaceholder')}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#0B0E14] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#E5A93C]"
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">
                {t('tournaments.create.formatLabel')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(['kotr8', 'rumble12', 'rumble20', 'tag4', 'tag8', 'ko4', 'ko8', 'rr4'] as PresetId[]).map(
                  (id) => {
                    const fmt = PRESET_CONFIG[id].format;
                    const pBrandKey = resolveEventBrandKey({ tournamentFormat: fmt });
                    const pBrand = getEventBrand(pBrandKey);
                    const selected = preset === id;
                    return (
                    <div
                      key={id}
                      className={`p-3 rounded-xl border space-y-2 transition-colors ${
                        selected
                          ? `${pBrand.activeCardClass} text-white`
                          : 'bg-[#1B2230] border-white/10 text-slate-200 hover:border-white/25'
                      }`}
                    >
                      <button
                        type="button"
                        data-testid={`trn-preset-${id}`}
                        onClick={() => {
                          soundEngine.playClick();
                          setPreset(id);
                        }}
                        className="w-full text-left cursor-pointer flex items-start gap-2.5"
                      >
                        <EventLogo brandKey={pBrandKey} size="sm" animated={selected} />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-xs font-bold text-white truncate">
                            {t(`tournaments.create.${id}` as TranslationKey)}
                          </div>
                          <div className="text-xs text-slate-400 leading-snug">{PRESET_CONFIG[id].hint}</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setStinger({
                            brandKey: pBrandKey,
                            title: t(`tournaments.create.${id}` as TranslationKey),
                            subtitle: pBrand.kicker,
                          });
                        }}
                        className="min-h-[32px] px-2.5 rounded-lg bg-[#0B0E14]/80 hover:bg-[#141923] border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        Ver intro
                      </button>
                    </div>
                    );
                  }
                )}
              </div>
            </div>

            <p className="text-xs text-slate-400">
              {atLimit ? t('tournaments.limitHint') : t('tournaments.create.hint')}
            </p>

            <button
              type="button"
              data-testid="create-tournament-submit-btn"
              disabled={atLimit}
              onClick={() => {
                soundEngine.playClick();
                handleCreate();
              }}
              className="min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#f0b84e] disabled:opacity-40 disabled:cursor-not-allowed text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              {t('tournaments.btn.create')}
            </button>
          </div>
        )}
      </div>
    </Drawer>
  );
}
