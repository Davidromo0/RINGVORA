import { useState } from 'react';
import { Check, RefreshCw, Sparkles, UserPlus } from './ui/icons';
import type { CareerState } from '../types/game';
import { useI18n, type TranslationKey } from '../i18n';
import { soundEngine } from '../utils/audio';
import { Badge, Card, Drawer, Tabs } from './ui';

type EventsTab = 'draft' | 'guests';

export interface CareerEventsDrawerProps {
  career: CareerState;
  onClose: () => void;
  onOpenDraftWindow: () => void;
  onDraftProspect: (prospectId: string) => void;
  onRefreshGuests: () => void;
  onBookGuestStar: (offerId: string) => void;
}

export function CareerEventsDrawer({
  career,
  onClose,
  onOpenDraftWindow,
  onDraftProspect,
  onRefreshGuests,
  onBookGuestStar,
}: CareerEventsDrawerProps) {
  const { t, formatNumber } = useI18n();
  const [tab, setTab] = useState<EventsTab>('draft');

  const draft = career.draftState;
  const guests = career.guestStars ?? [];
  const availableGuests = guests.filter((g) => g.status === 'disponible').length;
  const formatMoney = (v: number) => `$${formatNumber(Math.round(v))}`;

  return (
    <Drawer
      open
      onClose={onClose}
      size="lg"
      title={t('events.title')}
      subtitle={t('events.subtitle')}
    >
      <div className="space-y-4">
        <Tabs<EventsTab>
          value={tab}
          onChange={(next) => {
            soundEngine.playClick();
            setTab(next);
          }}
          items={[
            {
              id: 'draft',
              label: t('events.tab.draft'),
              icon: <UserPlus className="w-4 h-4" />,
              badge: draft?.active ? draft.picksRemaining : undefined,
              badgeTone: 'gold',
            },
            {
              id: 'guests',
              label: t('events.tab.guests'),
              icon: <Sparkles className="w-4 h-4" />,
              badge: availableGuests > 0 ? availableGuests : undefined,
              badgeTone: 'emerald',
            },
          ]}
        />

        {tab === 'draft' && (
          <div className="space-y-3" data-testid="events-tab-draft">
            {!draft || (!draft.active && draft.prospects.every((p) => !p.drafted)) ? (
              <Card className="p-4 bg-[#141923] border-white/10 space-y-3">
                <div className="text-sm font-bold text-white">{t('events.draft.closedTitle')}</div>
                <p className="text-xs text-slate-400">{t('events.draft.closedDesc')}</p>
                <button
                  type="button"
                  data-testid="open-draft-window-btn"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenDraftWindow();
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#f0b84e] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  {t('events.draft.openBtn')}
                </button>
              </Card>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="gold">
                    {t('events.draft.seasonBadge', {
                      season: draft.season,
                      week: draft.openWeek,
                    })}
                  </Badge>
                  <div className="flex items-center gap-2">
                    <Badge tone={draft.picksRemaining > 0 ? 'emerald' : 'neutral'}>
                      {t('events.draft.picksLeft', { count: draft.picksRemaining })}
                    </Badge>
                    {!draft.active && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenDraftWindow();
                        }}
                        className="min-h-[44px] px-3 rounded-xl bg-[#1B2230] hover:bg-[#232C3D] border border-white/10 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        {t('events.draft.openBtn')}
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {draft.prospects.map((p) => {
                    const canDraft =
                      draft.active &&
                      draft.picksRemaining > 0 &&
                      !p.drafted &&
                      career.budget >= p.fee;
                    return (
                      <Card
                        key={p.id}
                        className="p-3.5 bg-[#141923] border-white/10 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white truncate">{p.name}</div>
                              <div className="text-xs text-slate-400">
                                {t('events.draft.meta', {
                                  age: p.age,
                                  nat: p.nationality,
                                  style: p.style,
                                })}
                              </div>
                            </div>
                            <Badge tone={p.drafted ? 'emerald' : 'gold'}>
                              {p.drafted
                                ? t('events.draft.pickedBadge')
                                : t('events.draft.stats', { ovr: p.ovr, pot: p.potential })}
                            </Badge>
                          </div>
                        </div>

                        {p.drafted ? (
                          <div className="min-h-[44px] px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5">
                            <Check className="w-4 h-4" />
                            {t('events.draft.pickedBadge')}
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canDraft}
                            onClick={() => {
                              soundEngine.playClick();
                              onDraftProspect(p.id);
                            }}
                            className="min-h-[44px] px-3 rounded-xl bg-[#E5A93C] hover:bg-[#f0b84e] disabled:opacity-40 disabled:cursor-not-allowed text-[#0B0E14] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <UserPlus className="w-4 h-4" />
                            {t('events.draft.pickBtn', { fee: formatMoney(p.fee) })}
                          </button>
                        )}
                      </Card>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'guests' && (
          <div className="space-y-3" data-testid="events-tab-guests">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-400">{t('events.guests.capsHint')}</p>
              <button
                type="button"
                data-testid="refresh-guests-btn"
                onClick={() => {
                  soundEngine.playClick();
                  onRefreshGuests();
                }}
                className="min-h-[44px] px-3 rounded-xl bg-[#1B2230] hover:bg-[#232C3D] border border-white/10 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {t('events.guests.refreshBtn')}
              </button>
            </div>

            {guests.length === 0 ? (
              <Card className="p-4 bg-[#141923] border-white/10">
                <p className="text-xs text-slate-400">{t('events.guests.empty')}</p>
              </Card>
            ) : (
              <div className="space-y-2.5">
                {guests.map((g) => {
                  const canBook =
                    g.status === 'disponible' &&
                    career.week <= g.weekExpires &&
                    career.budget >= g.fee;
                  return (
                    <Card
                      key={g.id}
                      className="p-4 bg-[#141923] border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="text-sm font-bold text-white">{g.name}</div>
                          <Badge
                            tone={
                              g.status === 'contratada'
                                ? 'emerald'
                                : g.status === 'expirada'
                                ? 'neutral'
                                : 'sky'
                            }
                          >
                            {t(`events.guests.status.${g.status}` as TranslationKey)}
                          </Badge>
                        </div>
                        <div className="text-xs text-slate-400">
                          {g.alias} · {g.style} · {g.nationality} ·{' '}
                          {t('events.guests.expires', { week: g.weekExpires })}
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          <Badge tone="gold">
                            {t('events.guests.bonusRating', { bonus: g.ratingBonus.toFixed(2) })}
                          </Badge>
                          <Badge tone="emerald">
                            {t('events.guests.bonusFans', { count: formatNumber(g.fansBonus) })}
                          </Badge>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canBook}
                        onClick={() => {
                          soundEngine.playClick();
                          onBookGuestStar(g.id);
                        }}
                        className="min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#f0b84e] disabled:opacity-40 disabled:cursor-not-allowed text-[#0B0E14] text-xs font-bold shrink-0 cursor-pointer"
                      >
                        {t('events.guests.bookBtn', { fee: formatMoney(g.fee) })}
                      </button>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </Drawer>
  );
}
