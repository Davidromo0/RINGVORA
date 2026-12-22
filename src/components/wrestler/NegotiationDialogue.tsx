import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, MessageSquareQuote, Sparkles, TrendingUp, XCircle } from '../ui/icons';
import { buildNegotiationProfile } from '../../engine/negotiations';
import {
  CardPosition,
  ContractClause,
  CountryCode,
  DifficultyMode,
  Wrestler,
  WrestlerNegotiationDecision,
  WrestlerNegotiationOffer,
} from '../../types/game';
import { computeNegotiationPreview } from '../../utils/shortlist';
import { soundEngine } from '../../utils/audio';
import { CurrencyInput } from '../CurrencyInput';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { Badge, Drawer, Meter } from '../ui';
import { useI18n, type TranslationKey } from '../../i18n';

const CARD_POSITIONS: CardPosition[] = [
  'Estelar',
  'Co-Estelar',
  'Media Cartelera',
  'Apertura',
  'Desarrollo',
];

const AVAILABLE_CLAUSES: ContractClause[] = [
  'Bono por Victoria',
  'Garantía Estelar',
  'Oportunidad Titular',
  'Protección Campeón',
  'Cláusula No Traspaso',
  'Calendario Reducido',
  'Cláusula de Liberación',
  'Opción del Club (+1 año)',
  'Bono de Merchandising',
];

export interface NegotiationDialogueProps {
  wrestler: Wrestler;
  mode: 'renewal' | 'free_agent' | 'pre_contract' | 'transfer_stage2';
  targetPrestige: number;
  targetCountry: CountryCode;
  difficulty: DifficultyMode;
  playerBudget: number;
  visaCost?: number;
  employerPrestige?: number;
  competingOffers?: { leagueName: string; offerSalary: number }[];
  gmNegotiationBonus?: number;
  gmWrestlerRelationScore?: number;
  contextBanner?: React.ReactNode;
  submitLabel?: string;
  cancelLabel?: string;
  onCancel?: () => void;
  onSubmitOffer: (offer: WrestlerNegotiationOffer) => WrestlerNegotiationDecision;
}

export const NegotiationDialogue: React.FC<NegotiationDialogueProps> = ({
  wrestler,
  mode,
  targetPrestige,
  targetCountry,
  difficulty,
  playerBudget,
  visaCost = 0,
  employerPrestige,
  competingOffers = [],
  gmNegotiationBonus = 0,
  gmWrestlerRelationScore = 0,
  contextBanner,
  submitLabel,
  cancelLabel = 'Cerrar',
  onCancel,
  onSubmitOffer,
}) => {
  const { t } = useI18n();
  const isRenewal = mode === 'renewal';
  const isFreeAgent = mode === 'free_agent' || mode === 'pre_contract';

  const profile = useMemo(
    () =>
      buildNegotiationProfile(wrestler, {
        targetPrestige,
        targetCountry,
        difficulty,
        isRenewal,
        competingOffers,
      }),
    [wrestler, targetPrestige, targetCountry, difficulty, isRenewal, competingOffers]
  );

  const [weeklySalary, setWeeklySalary] = useState<number>(() =>
    isRenewal ? Math.max(wrestler.salary, profile.expectedSalary) : profile.expectedSalary
  );
  const [signingBonus, setSigningBonus] = useState<number>(() => profile.expectedSigningBonus);
  const [winBonus, setWinBonus] = useState<number>(
    () => (isRenewal ? wrestler.contract?.winBonus : undefined) ?? profile.expectedWinBonus
  );
  const [durationMonths, setDurationMonths] = useState<number>(() =>
    mode === 'transfer_stage2' ? Math.max(12, profile.preferredMonths) : profile.preferredMonths
  );
  const [promisedPosition, setPromisedPosition] = useState<CardPosition>(
    () => profile.preferredPosition
  );
  const [datesPerMonth, setDatesPerMonth] = useState<number>(
    () => profile.preferredDatesPerMonth
  );
  const [promisedTitleShot, setPromisedTitleShot] = useState<boolean>(
    () =>
      (isRenewal && Boolean(wrestler.contract?.promisedTitleShot)) ||
      profile.valuedClauses.includes('Oportunidad Titular')
  );
  const [clauses, setClauses] = useState<ContractClause[]>(() =>
    isRenewal ? [...(wrestler.contract?.clauses ?? [])] : []
  );
  const [performanceBonus, setPerformanceBonus] = useState<number>(0);
  const [exclusivity, setExclusivity] = useState<'exclusivo' | 'abierto_indies'>('exclusivo');
  const [exitClause, setExitClause] = useState<boolean>(false);
  const [decision, setDecision] = useState<WrestlerNegotiationDecision | null>(null);

  useEffect(() => {
    setWeeklySalary(isRenewal ? Math.max(wrestler.salary, profile.expectedSalary) : profile.expectedSalary);
    setSigningBonus(profile.expectedSigningBonus);
    setWinBonus((isRenewal ? wrestler.contract?.winBonus : undefined) ?? profile.expectedWinBonus);
    setDurationMonths(
      mode === 'transfer_stage2' ? Math.max(12, profile.preferredMonths) : profile.preferredMonths
    );
    setPromisedPosition(profile.preferredPosition);
    setDatesPerMonth(profile.preferredDatesPerMonth);
    setPromisedTitleShot(
      (isRenewal && Boolean(wrestler.contract?.promisedTitleShot)) ||
        profile.valuedClauses.includes('Oportunidad Titular')
    );
    setClauses(isRenewal ? [...(wrestler.contract?.clauses ?? [])] : []);
    setPerformanceBonus(0);
    setExclusivity('exclusivo');
    setExitClause(false);
    setDecision(null);
  }, [wrestler.id, mode]);

  const currentOffer: WrestlerNegotiationOffer = {
    weeklySalary,
    signingBonus,
    durationMonths,
    promisedPosition,
    promisedTitleShot,
    winBonus,
    clauses,
    datesPerMonth,
    performanceBonus,
    exclusivity,
    exitClause,
  };

  const preview = useMemo(
    () =>
      computeNegotiationPreview(wrestler, currentOffer, profile, {
        targetPrestige,
        targetCountry,
        isRenewal,
        isFreeAgent,
        currentEmployerPrestige: employerPrestige,
        difficulty,
        gmNegotiationBonus,
        gmWrestlerRelationScore,
      }),
    [
      wrestler,
      weeklySalary,
      signingBonus,
      durationMonths,
      promisedPosition,
      promisedTitleShot,
      winBonus,
      clauses,
      datesPerMonth,
      performanceBonus,
      exclusivity,
      exitClause,
      profile,
      targetPrestige,
      targetCountry,
      isRenewal,
      isFreeAgent,
      employerPrestige,
      difficulty,
      gmNegotiationBonus,
      gmWrestlerRelationScore,
    ]
  );

  const upfrontCost = mode === 'pre_contract' ? 0 : signingBonus + visaCost;
  const budgetExceeded = mode !== 'pre_contract' && playerBudget < upfrontCost;

  const applyCounter = (d: WrestlerNegotiationDecision) => {
    soundEngine.playClick();
    if (d.demandedSalary) setWeeklySalary(d.demandedSalary);
    if (d.demandedSigningBonus !== undefined) setSigningBonus(d.demandedSigningBonus);
    if (d.demandedWinBonus !== undefined) setWinBonus(d.demandedWinBonus);
    if (d.demandedDurationMonths) setDurationMonths(d.demandedDurationMonths);
    if (d.demandedPosition) setPromisedPosition(d.demandedPosition);
    if (d.demandedTitleShot) setPromisedTitleShot(true);
    if (d.demandedDatesPerMonth) setDatesPerMonth(d.demandedDatesPerMonth);
    if (d.demandedClause && !clauses.includes(d.demandedClause)) {
      setClauses((prev) => [...prev, d.demandedClause!]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (budgetExceeded) return;
    const res = onSubmitOffer(currentOffer);
    setDecision(res);
    if (res.status === 'accepted') {
      soundEngine.playSignContract();
    } else {
      soundEngine.playClick();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {contextBanner}

      {/* Agent Dialogue Bubble + Live Mood & Acceptance Probability */}
      <div className="p-4 rounded-2xl bg-[#0B0E14] border border-[#E5A93C]/35 space-y-3">
        <div className="flex items-start gap-3">
          <WrestlerAvatar wrestler={wrestler} size="md" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E5A93C]">
                <MessageSquareQuote className="w-4 h-4 shrink-0" />
                <span>Representante de {wrestler.name}</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {isRenewal && (
                  <Badge tone={preview.isEarlyRenewal ? 'sky' : 'amber'}>
                    {preview.isEarlyRenewal ? 'Renovación anticipada' : 'Por vencer'}
                  </Badge>
                )}
                <Badge tone={preview.moodTone}>Ánimo: {preview.moodLabel}</Badge>
              </div>
            </div>

            {/* Level 1: Spoken Quote to GM */}
            <p className="text-xs text-slate-100 leading-relaxed font-medium">
              "{decision?.spokenQuote ?? preview.spokenQuote}"
            </p>

            {/* Level 2: Private Internal Thought */}
            <div className="px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/10 text-xs text-slate-400 italic">
              <span className="not-italic font-semibold text-slate-300">Pensamiento interno:</span>{' '}
              {decision?.privateThought ?? preview.privateThought}
            </div>
          </div>
        </div>

        {/* Two Live Gauges: Agent Mood & Acceptance Probability */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
          <Meter
            label={`Ánimo en la mesa · ${preview.moodLabel}`}
            value={preview.moodScore}
            tone={preview.moodTone}
            suffix="/100"
          />
          <Meter
            label="Probabilidad de aceptar"
            value={preview.acceptancePct}
            tone={
              preview.acceptancePct >= 70
                ? 'emerald'
                : preview.acceptancePct >= 45
                ? 'amber'
                : 'red'
            }
            suffix="%"
          />
        </div>

        {/* Intel Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs text-slate-400">
          <span>
            Motivación: <strong className="text-white">{wrestler.motivation}</strong> · Ref.{' '}
            <strong className="text-[#E5A93C] font-mono-tabular">
              ${profile.expectedSalary.toLocaleString('es-ES')}/sem
            </strong>
          </span>
          {profile.valuedClauses.length > 0 && (
            <span className="text-sky-300">
              Cláusulas clave: {profile.valuedClauses.join(', ')}
            </span>
          )}
        </div>

        {competingOffers.length > 0 && (
          <div className="text-xs text-amber-300 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
            <span>
              Puja rival: {competingOffers[0].leagueName} sondea ~${competingOffers[0].offerSalary.toLocaleString('es-ES')}/sem
            </span>
          </div>
        )}

        {profile.dealBreakers.length > 0 && (
          <div className="text-xs text-amber-300/90">
            Líneas rojas: {profile.dealBreakers.join(' · ')}
          </div>
        )}
      </div>

      {/* Terms Grid */}
      <div className="grid sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="block text-slate-400 mb-1">Salario Semanal ($)</label>
          <CurrencyInput
            value={weeklySalary}
            min={1500}
            max={250000}
            step={250}
            showStepButtons
            ariaLabel={`Salario semanal para ${wrestler.name}`}
            onChange={(val) => setWeeklySalary(val)}
          />
        </div>
        <div>
          <label className="block text-slate-400 mb-1">
            {mode === 'pre_contract' ? 'Prima al Llegar ($)' : 'Prima de Firma ($)'}
          </label>
          <CurrencyInput
            value={signingBonus}
            min={0}
            max={mode === 'pre_contract' ? 250000 : Math.max(0, playerBudget)}
            step={500}
            showStepButtons
            ariaLabel={`Prima de firma para ${wrestler.name}`}
            onChange={(val) => setSigningBonus(val)}
          />
        </div>
        <div>
          <label className="block text-slate-400 mb-1">Bono por Victoria ($)</label>
          <CurrencyInput
            value={winBonus}
            min={0}
            max={50000}
            step={100}
            showStepButtons
            ariaLabel={`Bono por victoria para ${wrestler.name}`}
            onChange={(val) => setWinBonus(val)}
          />
        </div>
        <div>
          <label className="block text-slate-400 mb-1">Duración</label>
          <select
            aria-label="Duración del contrato"
            value={durationMonths}
            onChange={(e) => setDurationMonths(Number(e.target.value))}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-white focus:outline-none focus:border-[#E5A93C]"
          >
            {mode !== 'pre_contract' && mode !== 'transfer_stage2' && (
              <option value={6}>6 meses (24 sem.)</option>
            )}
            <option value={12}>12 meses (48 sem.)</option>
            <option value={18}>18 meses (72 sem.)</option>
            <option value={24}>24 meses (96 sem.)</option>
            {mode === 'transfer_stage2' && <option value={36}>36 meses (144 sem.)</option>}
          </select>
        </div>
        <div>
          <label className="block text-slate-400 mb-1">Rol Prometido</label>
          <select
            aria-label="Rol prometido en cartelera"
            value={promisedPosition}
            onChange={(e) => setPromisedPosition(e.target.value as CardPosition)}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-white focus:outline-none focus:border-[#E5A93C]"
          >
            {CARD_POSITIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-slate-400 mb-1">Fechas por Mes</label>
          <select
            aria-label="Fechas comprometidas por mes"
            value={datesPerMonth}
            onChange={(e) => setDatesPerMonth(Number(e.target.value))}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-white focus:outline-none focus:border-[#E5A93C]"
          >
            <option value={2}>2 fechas/mes (Descansado)</option>
            <option value={3}>3 fechas/mes (Rotación)</option>
            <option value={4}>4 fechas/mes (Tiempo completo)</option>
          </select>
        </div>
        <div>
          <label className="block text-slate-400 mb-1">Bono por Rendimiento ($/lucha)</label>
          <CurrencyInput
            value={performanceBonus}
            min={0}
            max={25000}
            step={100}
            showStepButtons
            ariaLabel={`Bono por rendimiento para ${wrestler.name}`}
            onChange={(val) => setPerformanceBonus(val)}
          />
        </div>
        <div>
          <label className="block text-slate-400 mb-1">Exclusividad</label>
          <select
            aria-label="Régimen de exclusividad"
            value={exclusivity}
            onChange={(e) => setExclusivity(e.target.value as 'exclusivo' | 'abierto_indies')}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-white focus:outline-none focus:border-[#E5A93C]"
          >
            <option value="exclusivo">Exclusivo (protegido)</option>
            <option value="abierto_indies">Abierto a fechas indies (+interés)</option>
          </select>
        </div>
      </div>

      {/* Trade-off Hint */}
      <div className="text-xs text-slate-400 px-1">
        {durationMonths >= 24
          ? 'Contrato largo: aporta seguridad y estabilidad; jóvenes ambiciosos prefieren cláusula de salida o mayor salario.'
          : durationMonths <= 6
          ? 'Contrato corto: ofrece flexibilidad máxima, aunque veteranos buscan acuerdos de 12–18 meses.'
          : 'Duración equilibrada: balance entre estabilidad salarial y renovación flexible.'}
      </div>

      {/* Title Shot & Clauses */}
      <div className="space-y-2">
        <div className="grid sm:grid-cols-2 gap-1.5">
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer min-h-[38px]">
            <input
              type="checkbox"
              checked={promisedTitleShot}
              onChange={(e) => setPromisedTitleShot(e.target.checked)}
              className="accent-[#E5A93C] w-4 h-4"
            />
            Garantizar oportunidad titular (4 meses)
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer min-h-[38px]">
            <input
              type="checkbox"
              checked={exitClause}
              onChange={(e) => setExitClause(e.target.checked)}
              className="accent-[#E5A93C] w-4 h-4"
            />
            Incluir cláusula de salida voluntaria
          </label>
        </div>

        <div>
          <div className="text-xs text-slate-400 mb-1.5">Cláusulas Contractuales</div>
          <div className="grid sm:grid-cols-2 gap-1.5 text-xs">
            {AVAILABLE_CLAUSES.map((cl) => {
              const active = clauses.includes(cl);
              return (
                <label
                  key={cl}
                  className={`px-2.5 py-2 rounded-lg border flex items-center gap-2 cursor-pointer min-h-[38px] ${
                    active
                      ? 'bg-[#1B2230] border-[#E5A93C] text-white'
                      : 'bg-[#0B0E14] border-white/10 text-slate-400'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() =>
                      setClauses((prev) =>
                        prev.includes(cl) ? prev.filter((x) => x !== cl) : [...prev, cl]
                      )
                    }
                    className="accent-[#E5A93C]"
                  />
                  <span>{cl}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {/* Decision Result Bubble */}
      {decision && (
        <div
          className={`p-3.5 rounded-xl border text-xs space-y-2 ${
            decision.status === 'accepted'
              ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-200'
              : decision.status === 'rejected'
              ? 'bg-red-500/12 border-red-500/40 text-red-200'
              : 'bg-amber-500/12 border-amber-500/40 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            {decision.status === 'accepted' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : decision.status === 'rejected' ? (
              <XCircle className="w-4 h-4 text-red-400 shrink-0" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            )}
            <span>{decision.headline}</span>
          </div>
          {decision.interest && (
            <div className="text-xs font-mono-tabular text-slate-200">
              {t('neg.interest.score', { score: decision.interest.interest })}
            </div>
          )}
          {decision.responseVariantKey && (
            <div className="space-y-1.5 rounded-lg bg-[#0B0E14]/70 border border-white/10 p-2.5 text-xs">
              <div>
                <span className="font-semibold text-slate-400">{t('neg.level.thought')}: </span>
                <span className="italic text-slate-300">
                  {t(`${decision.responseVariantKey}.thought` as TranslationKey)}
                </span>
              </div>
              <div>
                <span className="font-semibold text-slate-400">{t('neg.level.quote')}: </span>
                <span className="text-white">
                  &ldquo;{t(`${decision.responseVariantKey}.quote` as TranslationKey)}&rdquo;
                </span>
              </div>
              <div>
                <span className="font-semibold text-slate-400">{t('neg.level.decision')}: </span>
                <span className="text-slate-200">
                  {t(`${decision.responseVariantKey}.decision` as TranslationKey)}
                </span>
              </div>
            </div>
          )}
          <p className="leading-relaxed">{decision.reason}</p>
          {(decision.status === 'counter' || decision.status === 'need_time') && (
            <button
              type="button"
              onClick={() => applyCounter(decision)}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer min-h-[36px]"
            >
              Aplicar Contraoferta del Agente
            </button>
          )}
        </div>
      )}

      {/* Footer Submit Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
        <div className="text-xs text-slate-400 font-mono-tabular">
          {mode === 'pre_contract'
            ? `Al llegar: $${signingBonus.toLocaleString('es-ES')} prima${visaCost > 0 ? ` + $${visaCost.toLocaleString('es-ES')} visa` : ''}`
            : `Desembolso inicial: $${upfrontCost.toLocaleString('es-ES')}${visaCost > 0 ? ` (incl. $${visaCost.toLocaleString('es-ES')} visa)` : ''}`}
        </div>
        <div className="flex items-center gap-2 ml-auto">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-3.5 min-h-[44px] rounded-xl border border-white/15 text-xs text-slate-300 hover:text-white cursor-pointer"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="submit"
            disabled={budgetExceeded}
            className="px-4 min-h-[44px] rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            {submitLabel ??
              (mode === 'pre_contract'
                ? 'Firmar Precontrato ($0 traspaso)'
                : mode === 'transfer_stage2'
                ? 'Presentar Contrato y Cerrar Fichaje'
                : `Presentar Oferta (${upfrontCost > 0 ? `$${upfrontCost.toLocaleString('es-ES')}` : 'Sin prima'})`)}
          </button>
        </div>
      </div>
    </form>
  );
};

export interface NegotiationDrawerProps extends NegotiationDialogueProps {
  onClose: () => void;
  title: string;
  subtitle?: string;
}

export const NegotiationDrawer: React.FC<NegotiationDrawerProps> = ({
  onClose,
  title,
  subtitle,
  ...dialogueProps
}) => {
  const closeTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, []);

  return (
    <Drawer onClose={onClose} size="lg" title={title} subtitle={subtitle}>
      <NegotiationDialogue
        {...dialogueProps}
        onCancel={onClose}
        onSubmitOffer={(offer) => {
          const res = dialogueProps.onSubmitOffer(offer);
          if (res.status === 'accepted' && dialogueProps.mode !== 'transfer_stage2') {
            if (closeTimerRef.current !== null) {
              window.clearTimeout(closeTimerRef.current);
            }
            closeTimerRef.current = window.setTimeout(() => {
              closeTimerRef.current = null;
              onCloseRef.current();
            }, 850);
          }
          return res;
        }}
      />
    </Drawer>
  );
};
