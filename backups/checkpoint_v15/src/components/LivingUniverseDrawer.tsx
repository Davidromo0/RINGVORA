import { useMemo, useState } from 'react';
import { Activity, Check, Flame, Sparkles, X } from './ui/icons';
import { computeUniversePulseSummary } from '../engine/livingUniverse';
import type { CareerState, EmergentStoryKind } from '../types/game';
import { useI18n, type TranslationKey } from '../i18n';
import { soundEngine } from '../utils/audio';
import { Badge, Card, Drawer, Meter, Tabs } from './ui';

type UniverseTab = 'emergent' | 'pulse';

export interface LivingUniverseDrawerProps {
  career: CareerState;
  onClose: () => void;
  onResolveEvent: (eventId: string, choice: 'capitalizar' | 'ignorar') => void;
}

const KIND_TONE: Record<EmergentStoryKind, 'red' | 'amber' | 'emerald' | 'gold' | 'sky'> = {
  invasion_threat: 'red',
  locker_feud: 'amber',
  rising_prospect: 'emerald',
  legend_challenge: 'gold',
  media_scoop: 'sky',
};

const TENSION_TONE: Record<'calmado' | 'movido' | 'caliente', 'emerald' | 'amber' | 'red'> = {
  calmado: 'emerald',
  movido: 'amber',
  caliente: 'red',
};

export function LivingUniverseDrawer({
  career,
  onClose,
  onResolveEvent,
}: LivingUniverseDrawerProps) {
  const { t, formatNumber } = useI18n();
  const [tab, setTab] = useState<UniverseTab>('emergent');

  const stories = career.emergentStories ?? [];
  const pending = useMemo(() => stories.filter((e) => e.status === 'pendiente'), [stories]);
  const resolved = useMemo(() => stories.filter((e) => e.status !== 'pendiente'), [stories]);
  const pulse = useMemo(() => computeUniversePulseSummary(career), [career]);

  return (
    <Drawer
      open
      onClose={onClose}
      size="lg"
      title={t('universe.title')}
      subtitle={t('universe.subtitle')}
    >
      <div className="space-y-4">
        <Tabs<UniverseTab>
          value={tab}
          onChange={(next) => {
            soundEngine.playClick();
            setTab(next);
          }}
          items={[
            {
              id: 'emergent',
              label: t('universe.tab.emergent'),
              icon: <Sparkles className="w-4 h-4" />,
              badge: pending.length > 0 ? pending.length : undefined,
              badgeTone: 'red',
            },
            {
              id: 'pulse',
              label: t('universe.tab.pulse'),
              icon: <Activity className="w-4 h-4" />,
            },
          ]}
        />

        {tab === 'emergent' && (
          <div className="space-y-4" data-testid="universe-tab-emergent">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-300">
                {t('universe.pendingHeading', { count: pending.length })}
              </div>

              {pending.length === 0 ? (
                <Card className="p-4 bg-[#141923] border-white/10">
                  <p className="text-xs text-slate-400">{t('universe.emptyPending')}</p>
                </Card>
              ) : (
                pending.map((ev) => (
                  <Card
                    key={ev.id}
                    className="p-4 bg-[#141923] border-white/10 space-y-3"
                    data-testid={`emergent-card-${ev.id}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge tone={KIND_TONE[ev.kind]}>
                          {t(`universe.kind.${ev.kind}` as TranslationKey)}
                        </Badge>
                        <span className="text-xs text-slate-400">
                          {t('common.week', { week: ev.week })}
                        </span>
                      </div>
                      <Badge tone="amber">{t('universe.status.pendiente')}</Badge>
                    </div>

                    <div className="space-y-1">
                      <div className="text-sm font-bold text-white">{ev.title}</div>
                      <p className="text-xs text-slate-300 leading-relaxed">{ev.summary}</p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {ev.fansDelta > 0 && (
                        <Badge tone="emerald">
                          {t('universe.effect.fans', { count: formatNumber(ev.fansDelta) })}
                        </Badge>
                      )}
                      {ev.prestigeDelta > 0 && (
                        <Badge tone="gold">
                          {t('universe.effect.prestige', { count: ev.prestigeDelta })}
                        </Badge>
                      )}
                      {ev.rivalryHeatDelta > 0 && (
                        <Badge tone="red">
                          {t('universe.effect.heat', { count: ev.rivalryHeatDelta })}
                        </Badge>
                      )}
                      {ev.relationDelta !== 0 && (
                        <Badge tone="neutral">
                          {t('universe.effect.relation', { count: ev.relationDelta })}
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onResolveEvent(ev.id, 'capitalizar');
                        }}
                        className="min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#f0b84e] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        {t('universe.btn.capitalize')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onResolveEvent(ev.id, 'ignorar');
                        }}
                        className="min-h-[44px] px-4 rounded-xl bg-[#1B2230] hover:bg-[#232C3D] border border-white/10 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        {t('universe.btn.ignore')}
                      </button>
                    </div>
                  </Card>
                ))
              )}
            </div>

            {resolved.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="text-xs font-semibold text-slate-400">
                  {t('universe.historyHeading')}
                </div>
                {resolved.slice(0, 6).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#10151E] border border-white/5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-200 truncate">
                        {ev.title}
                      </div>
                      {ev.resolutionNote && (
                        <div className="text-xs text-slate-400">{ev.resolutionNote}</div>
                      )}
                    </div>
                    <Badge tone={ev.status === 'capitalizada' ? 'emerald' : 'neutral'}>
                      {t(`universe.status.${ev.status}` as TranslationKey)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'pulse' && (
          <div className="space-y-3" data-testid="universe-tab-pulse">
            <Card className="p-4 bg-[#141923] border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Flame className="w-4 h-4 text-[#E5A93C]" />
                  {t('universe.pulse.tension')}
                </div>
                <Badge tone={TENSION_TONE[pulse.tension]}>
                  {t(`universe.pulse.tension.${pulse.tension}` as TranslationKey)}
                </Badge>
              </div>
              <Meter
                value={
                  pulse.tension === 'caliente'
                    ? 90
                    : pulse.tension === 'movido'
                    ? 55
                    : 25
                }
                max={100}
                tone={
                  pulse.tension === 'caliente'
                    ? 'red'
                    : pulse.tension === 'movido'
                    ? 'amber'
                    : 'emerald'
                }
              />
              <p className="text-xs text-slate-400">{t('universe.pulse.capsHint')}</p>
            </Card>

            <div className="grid grid-cols-2 gap-3">
              <Card className="p-3.5 bg-[#141923] border-white/10">
                <div className="text-xs text-slate-400">{t('universe.pulse.activeRivalries')}</div>
                <div className="text-xl font-bold text-white mt-1 tabular-nums">
                  {pulse.activeRivalries}
                </div>
              </Card>
              <Card className="p-3.5 bg-[#141923] border-white/10">
                <div className="text-xs text-slate-400">{t('universe.pulse.hotRivalries')}</div>
                <div className="text-xl font-bold text-amber-300 mt-1 tabular-nums">
                  {pulse.hotRivalries}
                </div>
              </Card>
              <Card className="p-3.5 bg-[#141923] border-white/10">
                <div className="text-xs text-slate-400">{t('universe.pulse.pendingCount')}</div>
                <div className="text-xl font-bold text-white mt-1 tabular-nums">
                  {pulse.pendingEmergent}
                </div>
              </Card>
              <Card className="p-3.5 bg-[#141923] border-white/10">
                <div className="text-xs text-slate-400">{t('universe.pulse.avgPrestige')}</div>
                <div className="text-xl font-bold text-[#E5A93C] mt-1 tabular-nums">
                  {pulse.avgWorldPrestige}
                </div>
              </Card>
            </div>

            <Card className="p-4 bg-[#141923] border-white/10 space-y-1">
              <div className="text-xs text-slate-400">{t('universe.pulse.hottestLeague')}</div>
              {pulse.hottestLeague ? (
                <>
                  <div className="text-sm font-bold text-white">
                    {pulse.hottestLeague.name} ({pulse.hottestLeague.shortCode})
                  </div>
                  <div className="text-xs text-slate-300">
                    {t('universe.pulse.powerLabel', {
                      power: pulse.hottestLeague.powerRating,
                      prestige: pulse.hottestLeague.prestige,
                    })}
                  </div>
                </>
              ) : (
                <div className="text-xs text-slate-400">{t('universe.pulse.noLeague')}</div>
              )}
            </Card>
          </div>
        )}
      </div>
    </Drawer>
  );
}
