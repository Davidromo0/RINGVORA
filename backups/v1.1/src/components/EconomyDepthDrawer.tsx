import { useMemo, useState } from 'react';
import { Check, FileSignature, Megaphone, Tv } from './ui/icons';
import { SPONSOR_BRANDS, TV_DEALS } from '../data/brands';
import {
  ADVANCED_CLAUSES,
  ECONOMY_DEPTH_CAPS,
  TV_TERMS_PROFILES,
  computeBuyoutFee,
  syncSponsorObjectives,
} from '../engine/economyDepth';
import type { CareerState, ContractClause, TvContractTerms } from '../types/game';
import { useI18n, type TranslationKey } from '../i18n';
import { soundEngine } from '../utils/audio';
import { Badge, Card, Drawer, Meter, Tabs } from './ui';

type EconomyTab = 'clauses' | 'sponsors' | 'tv';

export interface EconomyDepthDrawerProps {
  career: CareerState;
  onClose: () => void;
  onAttachClause: (wrestlerId: string, clause: ContractClause) => void;
  onExerciseClubOption: (wrestlerId: string) => void;
  onSetTvTerms: (terms: TvContractTerms) => void;
  onRenewTvEarly: () => void;
}

const TV_TERM_IDS: TvContractTerms[] = ['conservador', 'estandar', 'ambicioso'];

export function EconomyDepthDrawer({
  career,
  onClose,
  onAttachClause,
  onExerciseClubOption,
  onSetTvTerms,
  onRenewTvEarly,
}: EconomyDepthDrawerProps) {
  const { t, formatNumber } = useI18n();
  const [tab, setTab] = useState<EconomyTab>('clauses');

  const ownedRoster = useMemo(
    () =>
      career.roster
        .filter((w) => !w.retired && !w.originLeagueName)
        .sort((a, b) => (b.ovr ?? 0) - (a.ovr ?? 0))
        .slice(0, 10),
    [career.roster]
  );

  const sponsorObjectives = useMemo(
    () => syncSponsorObjectives(career.activeSponsorIds, career.sponsorObjectives),
    [career.activeSponsorIds, career.sponsorObjectives]
  );

  const deal = TV_DEALS[career.tvDealIndex] ?? TV_DEALS[0];
  const tvTerms: TvContractTerms = career.tvContractTerms ?? 'estandar';
  const profile = TV_TERMS_PROFILES[tvTerms];
  const weeksLeft = career.tvContractWeeksRemaining ?? 24;
  const canRenewEarly = weeksLeft <= ECONOMY_DEPTH_CAPS.tvEarlyRenewWindowWeeks;
  const effectiveMinRating = Math.max(1.5, deal.minAvgRating + profile.ratingThresholdDelta);

  const formatMoney = (v: number) => `$${formatNumber(Math.round(v))}`;

  return (
    <Drawer
      open
      onClose={onClose}
      size="lg"
      title={t('economy.title')}
      subtitle={t('economy.subtitle')}
    >
      <div className="space-y-4">
        <Tabs<EconomyTab>
          value={tab}
          onChange={(next) => {
            soundEngine.playClick();
            setTab(next);
          }}
          items={[
            { id: 'clauses', label: t('economy.tab.clauses'), icon: <FileSignature className="w-4 h-4" /> },
            {
              id: 'sponsors',
              label: t('economy.tab.sponsors'),
              icon: <Megaphone className="w-4 h-4" />,
              badge: sponsorObjectives.length || undefined,
              badgeTone: 'gold',
            },
            { id: 'tv', label: t('economy.tab.tv'), icon: <Tv className="w-4 h-4" /> },
          ]}
        />

        {tab === 'clauses' && (
          <div className="space-y-3" data-testid="economy-tab-clauses">
            <p className="text-xs text-slate-400">{t('economy.clause.hint')}</p>
            {ownedRoster.length === 0 ? (
              <p className="text-xs text-slate-400">{t('economy.clause.empty')}</p>
            ) : (
              ownedRoster.map((w) => {
                const clauses = w.contract?.clauses ?? [];
                const hasClubOption = clauses.includes('Opción del Club (+1 año)');
                const buyout = computeBuyoutFee(w);
                return (
                  <Card key={w.id} className="p-3.5 bg-[#141923] border-white/10 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-white">{w.name}</div>
                        <div className="text-xs text-slate-400">
                          {formatMoney(w.salary)}/sem · {t('common.weeksCount', { count: w.contractWeeks })}
                        </div>
                      </div>
                      <Badge tone="neutral">
                        {t('economy.clause.buyoutLabel', { amount: formatMoney(buyout) })}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {ADVANCED_CLAUSES.map((meta) => {
                        const active = clauses.includes(meta.clause);
                        const disabled =
                          active || career.budget < ECONOMY_DEPTH_CAPS.clauseAttachFee;
                        return (
                          <button
                            key={meta.clause}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              soundEngine.playClick();
                              onAttachClause(w.id, meta.clause);
                            }}
                            title={t(meta.summaryKey)}
                            className={`min-h-[44px] px-2.5 py-2 rounded-lg border text-xs font-semibold flex flex-col items-start justify-center gap-0.5 text-left cursor-pointer disabled:cursor-not-allowed ${
                              active
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : 'bg-[#0B0E14]/70 border-white/15 text-slate-200 hover:bg-[#1B2230] disabled:opacity-50'
                            }`}
                          >
                            <span className="truncate w-full">{meta.clause}</span>
                            <span className="text-xs text-slate-400 font-normal">
                              {active
                                ? t('economy.clause.active')
                                : t('economy.clause.attachBtn', {
                                    cost: formatMoney(ECONOMY_DEPTH_CAPS.clauseAttachFee),
                                  })}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {hasClubOption && (
                      <button
                        type="button"
                        disabled={career.budget < ECONOMY_DEPTH_CAPS.clubOptionSigningFee}
                        onClick={() => {
                          soundEngine.playClick();
                          onExerciseClubOption(w.id);
                        }}
                        className="w-full min-h-[44px] px-3 rounded-lg bg-[#E5A93C] hover:bg-[#F5C663] disabled:opacity-50 text-[#0B0E14] text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                      >
                        {t('economy.clause.exerciseBtn', {
                          cost: formatMoney(ECONOMY_DEPTH_CAPS.clubOptionSigningFee),
                        })}
                      </button>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        )}

        {tab === 'sponsors' && (
          <div className="space-y-3" data-testid="economy-tab-sponsors">
            {sponsorObjectives.length === 0 ? (
              <Card className="p-4 bg-[#141923] border-white/10">
                <p className="text-xs text-slate-400">{t('economy.sponsors.empty')}</p>
              </Card>
            ) : (
              sponsorObjectives.map((obj) => {
                const brand = SPONSOR_BRANDS.find((b) => b.id === obj.sponsorId);
                const objKey = `economy.sponsors.objective.${obj.targetType}` as TranslationKey;
                return (
                  <Card key={obj.sponsorId} className="p-4 bg-[#141923] border-white/10 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-white">{brand?.name ?? obj.sponsorId}</div>
                        <div className="text-xs text-slate-300">
                          {t(objKey, { target: obj.targetValue })}
                        </div>
                      </div>
                      <Badge tone={obj.satisfied ? 'emerald' : 'amber'}>
                        {obj.satisfied ? t('economy.sponsors.met') : t('economy.sponsors.pending')}
                      </Badge>
                    </div>

                    <Meter
                      value={obj.currentValue}
                      max={Math.max(1, obj.targetValue)}
                      tone={obj.satisfied ? 'emerald' : 'gold'}
                      size="sm"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                      <span>{t('economy.sponsors.bonus', { amount: formatMoney(obj.bonusPayout) })}</span>
                      <span>{t('economy.sponsors.weeksLeft', { weeks: obj.weeksLeft })}</span>
                      <span>{t('economy.sponsors.streak', { count: obj.streak })}</span>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        )}

        {tab === 'tv' && (
          <div className="space-y-4" data-testid="economy-tab-tv">
            <Card className="p-4 bg-[#141923] border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-white">
                    {t('economy.tv.currentDeal', { name: deal.name })}
                  </div>
                  <div className="text-xs text-slate-300">
                    {t('economy.tv.threshold', { rating: effectiveMinRating.toFixed(2) })}
                  </div>
                </div>
                <Badge tone="sky">{t('economy.tv.weeksLeft', { weeks: weeksLeft })}</Badge>
              </div>

              <div className="text-xs font-bold uppercase tracking-wider text-slate-300 pt-1">
                {t('economy.tv.title')}
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {TV_TERM_IDS.map((termId) => {
                  const selected = tvTerms === termId;
                  return (
                    <button
                      key={termId}
                      type="button"
                      data-testid={`economy-tv-term-${termId}`}
                      onClick={() => {
                        soundEngine.playClick();
                        onSetTvTerms(termId);
                      }}
                      className={`min-h-[52px] p-3 rounded-xl border text-left transition cursor-pointer ${
                        selected
                          ? 'bg-[#E5A93C]/15 border-[#E5A93C] text-white'
                          : 'bg-[#0B0E14]/60 border-white/10 text-slate-200 hover:bg-[#1B2230]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">
                          {t(`economy.tv.${termId}` as TranslationKey)}
                        </span>
                        {selected && <Check className="w-4 h-4 text-[#E5A93C]" />}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {t(`economy.tv.${termId}Desc` as TranslationKey)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </Card>

            <Card className="p-4 bg-[#141923] border-white/10 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-200">
                {t('economy.tv.renewTitle')}
              </div>
              <p className="text-xs text-slate-400">{t('economy.tv.renewDesc')}</p>
              <button
                type="button"
                disabled={!canRenewEarly}
                onClick={() => {
                  soundEngine.playClick();
                  onRenewTvEarly();
                }}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#F5C663] disabled:bg-white/10 disabled:text-slate-400 text-[#0B0E14] font-bold text-xs cursor-pointer disabled:cursor-not-allowed"
              >
                {canRenewEarly
                  ? t('economy.tv.renewBtn')
                  : t('economy.tv.renewLocked', { weeks: weeksLeft })}
              </button>
            </Card>
          </div>
        )}
      </div>
    </Drawer>
  );
}
