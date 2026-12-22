import { useMemo, useState } from 'react';
import { Activity, BriefcaseMedical, Check, ShieldAlert, Sparkles, Users } from './ui/icons';
import type {
  BodyZoneKey,
  CareerState,
  CreativeDirective,
  LockerRoomStatus,
  RecoveryPlan,
  StaffRole,
  WrestlerLoadManagement,
} from '../types/game';
import type { RulesComplexity } from '../utils/preferences';
import {
  BODY_ZONE_KEYS,
  MANAGEMENT_DEPTH_CAPS,
  STAFF_CATALOG,
  createDefaultStaffRoster,
  evaluateLockerRoom,
  getDeepFatiguePenalty,
  getPeakFatigueZone,
  getStaffWeeklyPayroll,
  getWrestlerConditioning,
  normalizeLocalizedFatigue,
} from '../engine/managementDepth';
import { useI18n, type TranslationKey } from '../i18n';
import { soundEngine } from '../utils/audio';
import { Badge, Card, Drawer, Meter, Tabs } from './ui';

type DepthTab = 'locker' | 'health' | 'staff';

export interface ManagementDepthPanelProps {
  career: CareerState;
  rulesComplexity: RulesComplexity;
  onClose: () => void;
  onHoldMeeting: () => void;
  onSetRecoveryPlan: (wrestlerId: string, plan: RecoveryPlan) => void;
  onSetLoadManagement?: (wrestlerId: string, mode: WrestlerLoadManagement) => void;
  onUpgradeStaff: (role: StaffRole) => void;
  onSetDirective: (directive: CreativeDirective) => void;
}

const MOOD_TONE: Record<LockerRoomStatus, 'emerald' | 'neutral' | 'amber' | 'red'> = {
  euforico: 'emerald',
  estable: 'neutral',
  tenso: 'amber',
  fracturado: 'red',
};

const MOOD_KEY: Record<LockerRoomStatus, TranslationKey> = {
  euforico: 'depth.mood.euforico',
  estable: 'depth.mood.estable',
  tenso: 'depth.mood.tenso',
  fracturado: 'depth.mood.fracturado',
};

const ZONE_KEY: Record<BodyZoneKey, TranslationKey> = {
  neck: 'depth.zone.neck',
  back: 'depth.zone.back',
  knees: 'depth.zone.knees',
  shoulder: 'depth.zone.shoulder',
};

const ROLE_KEY: Record<StaffRole, TranslationKey> = {
  creative_director: 'depth.staff.role.creative_director',
  head_medic: 'depth.staff.role.head_medic',
  head_trainer: 'depth.staff.role.head_trainer',
};

const DIRECTIVES: {
  id: CreativeDirective;
  labelKey: TranslationKey;
  descKey: TranslationKey;
}[] = [
  { id: 'equilibrada', labelKey: 'depth.directive.equilibrada', descKey: 'depth.directive.equilibradaDesc' },
  { id: 'lucha_pura', labelKey: 'depth.directive.lucha_pura', descKey: 'depth.directive.lucha_puraDesc' },
  { id: 'drama_tv', labelKey: 'depth.directive.drama_tv', descKey: 'depth.directive.drama_tvDesc' },
  { id: 'proteger_cuerpo', labelKey: 'depth.directive.proteger_cuerpo', descKey: 'depth.directive.proteger_cuerpoDesc' },
];

export function ManagementDepthPanel({
  career,
  rulesComplexity,
  onClose,
  onHoldMeeting,
  onSetRecoveryPlan,
  onSetLoadManagement,
  onUpgradeStaff,
  onSetDirective,
}: ManagementDepthPanelProps) {
  const { t, formatNumber } = useI18n();
  const [tab, setTab] = useState<DepthTab>('locker');

  const staffRoster = useMemo(
    () => (career.staffRoster?.length ? career.staffRoster : createDefaultStaffRoster(career.week)),
    [career.staffRoster, career.week]
  );

  const lockerRoom = useMemo(
    () =>
      career.lockerRoom ??
      evaluateLockerRoom(career.roster, staffRoster, undefined),
    [career.lockerRoom, career.roster, staffRoster]
  );

  const injuredWrestlers = useMemo(
    () => career.roster.filter((w) => !w.retired && w.injuredWeeks > 0),
    [career.roster]
  );

  const wornWrestlers = useMemo(() => {
    return career.roster
      .filter((w) => !w.retired)
      .map((w) => ({
        wrestler: w,
        fatigue: normalizeLocalizedFatigue(w.localizedFatigue),
        peak: getPeakFatigueZone(w.localizedFatigue),
        deep: getDeepFatiguePenalty(w),
        conditioning: getWrestlerConditioning(w),
      }))
      .sort((a, b) => (b.deep.fatigueLoad + b.peak.value) - (a.deep.fatigueLoad + a.peak.value))
      .slice(0, 10);
  }, [career.roster]);

  const weeklyPayroll = getStaffWeeklyPayroll(staffRoster);
  const lastMeeting = lockerRoom.lastMeetingWeek;
  const cooldownLeft =
    lastMeeting !== undefined
      ? Math.max(0, MANAGEMENT_DEPTH_CAPS.meetingCooldownWeeks - (career.week - lastMeeting))
      : 0;
  const canAffordMeeting = career.budget >= MANAGEMENT_DEPTH_CAPS.meetingCost;
  const directive = career.creativeDirective ?? 'equilibrada';

  const formatMoney = (value: number) => `$${formatNumber(Math.round(value))}`;

  return (
    <Drawer
      open
      onClose={onClose}
      size="lg"
      title={t('depth.title')}
      subtitle={t('depth.subtitle')}
    >
      <div className="space-y-4">
        <Tabs<DepthTab>
          value={tab}
          onChange={(next) => {
            soundEngine.playClick();
            setTab(next);
          }}
          items={[
            { id: 'locker', label: t('depth.tab.locker'), icon: <Users className="w-4 h-4" /> },
            {
              id: 'health',
              label: t('depth.tab.health'),
              icon: <BriefcaseMedical className="w-4 h-4" />,
              badge: injuredWrestlers.length || undefined,
              badgeTone: injuredWrestlers.length > 0 ? 'red' : 'neutral',
            },
            { id: 'staff', label: t('depth.tab.staff'), icon: <Sparkles className="w-4 h-4" /> },
          ]}
        />

        {tab === 'locker' && (
          <div className="space-y-4" data-testid="depth-tab-locker">
            <Card className="p-4 space-y-4 bg-[#141923] border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Badge tone={MOOD_TONE[lockerRoom.mood]}>
                    {t(MOOD_KEY[lockerRoom.mood])}
                  </Badge>
                  <span className="text-xs text-slate-300">
                    {t('depth.egoClashes')}: <strong className="text-white">{lockerRoom.egosClashCount}</strong>
                  </span>
                </div>
                <span className="text-xs text-slate-400">
                  {t('common.week', { week: career.week })}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Meter label={t('depth.chemistry')} value={lockerRoom.chemistry} suffix="/100" size="md" />
                <Meter label={t('depth.cohesion')} value={lockerRoom.cohesion} suffix="/100" size="md" />
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{lockerRoom.summary}</p>
            </Card>

            <Card className="p-4 space-y-3 bg-[#141923] border-white/10">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                {t('depth.cliques')}
              </h3>
              {lockerRoom.cliques.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {lockerRoom.cliques.map((c) => (
                    <Badge key={c} tone="gold">
                      {c}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">{t('depth.cliquesNone')}</p>
              )}
            </Card>

            <Card className="p-4 space-y-3 bg-[#141923] border-white/10">
              <p className="text-xs text-slate-300">{t('depth.meetingHint')}</p>
              <button
                type="button"
                data-testid="depth-hold-meeting-btn"
                disabled={cooldownLeft > 0 || !canAffordMeeting}
                onClick={() => {
                  soundEngine.playClick();
                  onHoldMeeting();
                }}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#F5C663] disabled:bg-white/10 disabled:text-slate-400 text-[#0B0E14] font-bold text-sm transition cursor-pointer disabled:cursor-not-allowed"
              >
                {cooldownLeft > 0
                  ? t('depth.meetingCooldown', { weeks: cooldownLeft })
                  : t('depth.meetingBtn', { cost: formatMoney(MANAGEMENT_DEPTH_CAPS.meetingCost) })}
              </button>
              <p className="text-xs text-slate-400">{t('depth.ratingImpactHint')}</p>
            </Card>
          </div>
        )}

        {tab === 'health' && (
          <div className="space-y-4" data-testid="depth-tab-health">
            <Card className="p-4 space-y-3 bg-[#141923] border-white/10">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  {t('depth.health.injuredTitle')}
                </h3>
              </div>

              {injuredWrestlers.length === 0 ? (
                <p className="text-xs text-slate-400">{t('depth.health.injuredEmpty')}</p>
              ) : (
                <div className="space-y-3">
                  {injuredWrestlers.map((w) => {
                    const detail = w.activeInjuryDetail;
                    const activePlan: RecoveryPlan = detail?.recoveryPlan ?? 'reposo';
                    return (
                      <div
                        key={w.id}
                        className="rounded-xl border border-white/10 bg-[#0B0E14]/60 p-3 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-white">{w.name}</div>
                            <div className="text-xs text-slate-300">
                              {detail
                                ? `${detail.label} · ${t(ZONE_KEY[detail.zone])} · ${t(
                                    `depth.severity.${detail.severity}` as TranslationKey
                                  )}`
                                : t('depth.health.weeksLeft', { weeks: w.injuredWeeks })}
                            </div>
                          </div>
                          <Badge tone="red">
                            {t('depth.health.weeksLeft', { weeks: w.injuredWeeks })}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {(['reposo', 'terapia', 'acelerado'] as RecoveryPlan[]).map((plan) => {
                            const selected = activePlan === plan;
                            const disabled =
                              plan === 'terapia' &&
                              career.budget < MANAGEMENT_DEPTH_CAPS.therapyWeeklyFee;
                            const label =
                              plan === 'terapia'
                                ? t('depth.plan.terapia', {
                                    cost: formatMoney(MANAGEMENT_DEPTH_CAPS.therapyWeeklyFee),
                                  })
                                : plan === 'acelerado'
                                ? t('depth.plan.acelerado')
                                : t('depth.plan.reposo');
                            return (
                              <button
                                key={plan}
                                type="button"
                                disabled={disabled}
                                onClick={() => {
                                  soundEngine.playClick();
                                  onSetRecoveryPlan(w.id, plan);
                                }}
                                className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                  selected
                                    ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#F5C663]'
                                    : 'bg-[#141923] border-white/15 text-slate-200 hover:bg-[#1B2230]'
                                }`}
                              >
                                {selected && <Check className="w-3.5 h-3.5" />}
                                <span>{label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card className="p-4 space-y-3 bg-[#141923] border-white/10">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  {t('depth.health.wornTitle')}
                </h3>
              </div>

              {wornWrestlers.length === 0 ? (
                <p className="text-xs text-slate-400">{t('depth.health.wornEmpty')}</p>
              ) : (
                <div className="space-y-3">
                  {wornWrestlers.map(({ wrestler, fatigue, peak, deep, conditioning }) => (
                    <div
                      key={wrestler.id}
                      className="rounded-xl border border-white/10 bg-[#0B0E14]/60 p-3 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-semibold text-white">{wrestler.name}</span>
                          <span className="ml-2 text-xs text-slate-400">
                            {wrestler.age}a · Cond. {conditioning}% · Racha {wrestler.consecutiveBookedWeeks ?? 0} sem.
                          </span>
                        </div>
                        <Badge
                          tone={
                            deep.isExhausted || peak.value >= MANAGEMENT_DEPTH_CAPS.peakZonePenaltyThreshold
                              ? 'red'
                              : deep.fatigueLoad >= 40 || peak.value >= 55
                              ? 'amber'
                              : 'emerald'
                          }
                        >
                          {t('depth.health.peak', {
                            zone: t(ZONE_KEY[peak.zone]),
                            value: peak.value,
                          })}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <Meter label="Energía" value={wrestler.stamina} max={100} size="xs" tone={wrestler.stamina < 40 ? 'red' : wrestler.stamina < 65 ? 'amber' : 'emerald'} suffix="%" />
                        <Meter label="Fatiga acum." value={wrestler.accumulatedFatigue ?? 0} max={100} size="xs" tone={(wrestler.accumulatedFatigue ?? 0) >= 65 ? 'red' : (wrestler.accumulatedFatigue ?? 0) >= 40 ? 'amber' : 'emerald'} suffix="%" />
                        <Meter label="Gira/Viajes" value={wrestler.travelFatigue ?? 0} max={100} size="xs" tone={(wrestler.travelFatigue ?? 0) >= 50 ? 'red' : 'amber'} suffix="%" />
                      </div>
                      {onSetLoadManagement && (
                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          {([
                            { id: 'normal', label: 'Normal' },
                            { id: 'ligero', label: 'Ligero' },
                            { id: 'descanso', label: 'Descanso' },
                          ] as Array<{ id: WrestlerLoadManagement; label: string }>).map((opt) => {
                            const active = (wrestler.loadManagement ?? 'normal') === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick();
                                  onSetLoadManagement(wrestler.id, opt.id);
                                }}
                                className={`min-h-[34px] px-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                                  active
                                    ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#F5C663]'
                                    : 'bg-[#141923] border-white/10 text-slate-300 hover:bg-[#1B2230]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-2.5">
                        {BODY_ZONE_KEYS.map((zone) => (
                          <Meter
                            key={zone}
                            label={t(ZONE_KEY[zone])}
                            value={fatigue[zone]}
                            max={100}
                            size="xs"
                            tone={
                              fatigue[zone] >= 80
                                ? 'red'
                                : fatigue[zone] >= 60
                                ? 'amber'
                                : 'emerald'
                            }
                            suffix="%"
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}

        {tab === 'staff' && (
          <div className="space-y-4" data-testid="depth-tab-staff">
            <Card className="p-4 space-y-3 bg-[#141923] border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  {t('depth.staff.title')}
                </h3>
                <Badge tone="gold">
                  {t('depth.staff.payroll', { cost: formatMoney(weeklyPayroll) })}
                </Badge>
              </div>

              <div className="space-y-3">
                {staffRoster.map((member) => {
                  const nextTier = STAFF_CATALOG[member.role][member.level];
                  const canAfford = nextTier ? career.budget >= nextTier.hireCost : false;
                  return (
                    <div
                      key={member.id}
                      className="rounded-xl border border-white/10 bg-[#0B0E14]/60 p-3 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-[#E5A93C] uppercase tracking-wider">
                            {t(ROLE_KEY[member.role])}
                          </div>
                          <div className="text-sm font-bold text-white">{member.name}</div>
                          <div className="text-xs text-slate-300">{member.bonusHint}</div>
                        </div>
                        <div className="text-right space-y-1">
                          <Badge tone="neutral">{t('depth.staff.level', { level: member.level })}</Badge>
                          <div className="text-xs text-slate-400">
                            {t('depth.staff.salary', { cost: formatMoney(member.weeklySalary) })}
                          </div>
                        </div>
                      </div>

                      {nextTier ? (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => {
                            soundEngine.playClick();
                            onUpgradeStaff(member.role);
                          }}
                          className="w-full min-h-[44px] px-3 rounded-lg bg-[#1B2230] hover:bg-[#252F42] disabled:opacity-50 border border-white/15 text-xs font-semibold text-white cursor-pointer disabled:cursor-not-allowed"
                        >
                          {t('depth.staff.upgradeBtn', {
                            level: nextTier.level,
                            cost: formatMoney(nextTier.hireCost),
                          })}
                        </button>
                      ) : (
                        <div className="text-xs font-semibold text-emerald-400">
                          {t('depth.staff.maxLevel')}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-4 space-y-3 bg-[#141923] border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  {t('depth.directive.title')}
                </h3>
                {rulesComplexity === 'expert' && (
                  <Badge tone="gold">{t('settings.rules.expert')}</Badge>
                )}
              </div>
              <p className="text-xs text-slate-400">{t('depth.directive.expertOnly')}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DIRECTIVES.map((item) => {
                  const selected = directive === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onSetDirective(item.id);
                      }}
                      className={`min-h-[56px] p-3 rounded-xl border text-left transition cursor-pointer ${
                        selected
                          ? 'bg-[#E5A93C]/15 border-[#E5A93C] text-white'
                          : 'bg-[#0B0E14]/60 border-white/10 text-slate-200 hover:bg-[#1B2230]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{t(item.labelKey)}</span>
                        {selected && <Check className="w-4 h-4 text-[#E5A93C]" />}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{t(item.descKey)}</p>
                    </button>
                  );
                })}
              </div>
            </Card>
          </div>
        )}
      </div>
    </Drawer>
  );
}
