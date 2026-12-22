import { useState } from 'react';
import { Dices, Plus, Trash2, Trophy } from './ui/icons';
import { TOURNAMENT_CAPS } from '../engine/tournaments';
import type { CareerState, TournamentFormat } from '../types/game';
import { useI18n, type TranslationKey } from '../i18n';
import { soundEngine } from '../utils/audio';
import { Badge, Card, Drawer, Tabs } from './ui';

type TournamentsTab = 'active' | 'create';
type PresetId = 'ko4' | 'ko8' | 'rr4';

export interface TournamentsDrawerProps {
  career: CareerState;
  onClose: () => void;
  onCreateTournament: (params: { name?: string; format: TournamentFormat; size: 4 | 8 }) => void;
  onResolveMatch: (tournamentId: string, matchId: string, winnerId?: string) => void;
  onAbandonTournament: (tournamentId: string) => void;
}

export function TournamentsDrawer({
  career,
  onClose,
  onCreateTournament,
  onResolveMatch,
  onAbandonTournament,
}: TournamentsDrawerProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<TournamentsTab>('active');
  const [name, setName] = useState('');
  const [preset, setPreset] = useState<PresetId>('ko4');

  const list = career.tournaments ?? [];
  const activeCount = list.filter((tr) => tr.status === 'activo').length;
  const atLimit = activeCount >= TOURNAMENT_CAPS.maxActiveTournaments;

  const handleCreate = () => {
    const format: TournamentFormat = preset === 'rr4' ? 'round_robin' : 'eliminatoria';
    const size: 4 | 8 = preset === 'ko8' ? 8 : 4;
    onCreateTournament({ name: name.trim() || undefined, format, size });
    setName('');
    setTab('active');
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
              <Card className="p-4 bg-[#141923] border-white/10">
                <p className="text-xs text-slate-400">{t('tournaments.empty')}</p>
              </Card>
            ) : (
              list.map((tr) => (
                <Card key={tr.id} className="p-4 bg-[#141923] border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-sm font-bold text-white truncate">{tr.name}</div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="sky">
                          {t(`tournaments.format.${tr.format}` as TranslationKey)} · {tr.size}
                        </Badge>
                        <Badge tone={tr.status === 'completado' ? 'emerald' : 'gold'}>
                          {t(`tournaments.status.${tr.status}` as TranslationKey)}
                        </Badge>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={t('tournaments.btn.cancel')}
                      onClick={() => {
                        soundEngine.playClick();
                        onAbandonTournament(tr.id);
                      }}
                      className="min-h-[44px] px-3 rounded-xl bg-[#1B2230] hover:bg-rose-500/20 border border-white/10 text-xs text-slate-300 hover:text-rose-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>{t('tournaments.btn.cancel')}</span>
                    </button>
                  </div>

                  {tr.championName && (
                    <div className="px-3 py-2 rounded-xl bg-[#E5A93C]/15 border border-[#E5A93C]/40 text-xs font-bold text-[#E5A93C] flex items-center gap-2">
                      <Trophy className="w-4 h-4 shrink-0" />
                      <span>{t('tournaments.championLabel', { name: tr.championName })}</span>
                    </div>
                  )}

                  {tr.format === 'round_robin' && tr.standings && (
                    <div className="rounded-xl bg-[#10151E] border border-white/5 overflow-hidden">
                      <div className="px-3 py-2 border-b border-white/5 text-xs font-semibold text-slate-300">
                        {t('tournaments.standings.title')}
                      </div>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-slate-400 border-b border-white/5">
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

                  <div className="space-y-2">
                    {tr.matches.map((m) => {
                      const ready = Boolean(m.aId && m.bId) && !m.completed;
                      return (
                        <div
                          key={m.id}
                          className="p-2.5 rounded-xl bg-[#10151E] border border-white/5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-slate-400 font-medium">
                              {t('tournaments.roundLabel', { round: m.round })}
                            </span>
                            {m.completed && m.rating !== undefined && (
                              <Badge tone="gold">{m.rating.toFixed(2)}★</Badge>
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
                                className="min-h-[44px] px-3 rounded-lg bg-[#1B2230] hover:bg-[#253044] border border-white/10 text-xs font-semibold text-white cursor-pointer"
                              >
                                {m.aName}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick();
                                  onResolveMatch(tr.id, m.id, m.bId!);
                                }}
                                className="min-h-[44px] px-3 rounded-lg bg-[#1B2230] hover:bg-[#253044] border border-white/10 text-xs font-semibold text-white cursor-pointer"
                              >
                                {m.bName}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick();
                                  onResolveMatch(tr.id, m.id);
                                }}
                                className="min-h-[44px] px-3 rounded-lg bg-[#E5A93C] hover:bg-[#f0b84e] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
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
                </Card>
              ))
            )}
          </div>
        )}

        {tab === 'create' && (
          <Card className="p-4 bg-[#141923] border-white/10 space-y-4" data-testid="tournaments-tab-create">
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['ko4', 'ko8', 'rr4'] as PresetId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    data-testid={`trn-preset-${id}`}
                    onClick={() => {
                      soundEngine.playClick();
                      setPreset(id);
                    }}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                      preset === id
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#1B2230] border-white/10 text-slate-200 hover:text-white'
                    }`}
                  >
                    {t(`tournaments.create.${id}` as TranslationKey)}
                  </button>
                ))}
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
              className="min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#f0b84e] disabled:opacity-40 disabled:cursor-not-allowed text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              {t('tournaments.btn.create')}
            </button>
          </Card>
        )}
      </div>
    </Drawer>
  );
}
