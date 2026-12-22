import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
  Download,
  Lock,
  Sparkles,
  Star,
  Trophy,
  Users,
} from '../ui/icons';
import {
  AchievementCategory,
  buildSeasonGalaReport,
  evaluateAchievements,
  getHallOfFameInductees,
} from '../../engine/metaGame';
import { formatGroupedInt } from '../../engine/showPresentation';
import { CareerState } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { downloadLegacyShareCardPng } from '../../utils/shareCard';
import { Badge, Drawer, Meter, Tabs } from '../ui';

export type LegacyGalaTab = 'gala' | 'salon' | 'logros';

interface LegacyGalaModalProps {
  state: CareerState;
  initialTab?: LegacyGalaTab;
  targetSeason?: number;
  onClose: () => void;
  onNotify?: (message: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

const CATEGORY_LABELS: Record<'todos' | AchievementCategory, string> = {
  todos: 'Todos',
  shows: 'Shows',
  titulos: 'Títulos',
  universo: 'Universo',
  economia: 'Economía',
  gestion: 'Gestión',
};

export const LegacyGalaModal: React.FC<LegacyGalaModalProps> = ({
  state,
  initialTab = 'gala',
  targetSeason,
  onClose,
  onNotify,
}) => {
  const [tab, setTab] = useState<LegacyGalaTab>(initialTab);
  const [achFilter, setAchFilter] = useState<'todos' | AchievementCategory>('todos');

  const report = useMemo(
    () => buildSeasonGalaReport(state, targetSeason),
    [state, targetSeason]
  );
  const achievements = useMemo(() => evaluateAchievements(state), [state]);
  const hofEntries = useMemo(() => getHallOfFameInductees(state), [state]);

  const filteredAchievements = useMemo(() => {
    const base =
      achFilter === 'todos' ? achievements : achievements.filter((a) => a.category === achFilter);
    return [...base].sort((a, b) => Number(b.unlocked) - Number(a.unlocked));
  }, [achievements, achFilter]);

  const handleDownloadCard = () => {
    const ok = downloadLegacyShareCardPng(state, report);
    if (ok) {
      soundEngine.playVictoryFanfare();
      onNotify?.('Tarjeta de Legado descargada en PNG.', 'success');
    } else {
      onNotify?.('No se pudo generar la imagen en este navegador.', 'error');
    }
  };

  return (
    <Drawer
      onClose={onClose}
      size="xl"
      title={
        report.isComplete
          ? `Gala Oficial · Temporada ${report.season}`
          : `Legado y Temporada ${report.season}`
      }
      subtitle={`${state.brand.name} · Rango: ${report.legacy.rankLabel} (${formatGroupedInt(report.legacy.totalPoints)} pts)`}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            data-testid="legacy-download-png"
            onClick={handleDownloadCard}
            className="min-h-[44px] px-4 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-[#E5A93C]/50 text-xs font-bold text-[#E5A93C] inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Descargar tarjeta PNG
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="min-h-[44px] px-5 rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <Tabs<LegacyGalaTab>
          value={tab}
          onChange={(next) => {
            soundEngine.playClick();
            setTab(next);
          }}
          items={[
            { id: 'gala', label: 'Gala de Temporada' },
            { id: 'salon', label: 'Salón de la Fama y Legado' },
            {
              id: 'logros',
              label: 'Logros',
              badge: `${report.achievementsUnlocked}/${report.achievementsTotal}`,
              badgeTone: 'gold',
            },
          ]}
        />

        {tab === 'gala' && (
          <div data-testid="legacy-tab-gala" className="space-y-4">
            <div className="rounded-xl bg-gradient-to-r from-[#E5A93C]/20 via-[#141923] to-[#0B0E14] border border-[#E5A93C]/45 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-bold text-[#FCD34D] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  {report.isComplete
                    ? 'Temporada cerrada y registrada en los anales'
                    : `En curso · Semana ${report.seasonWeek} de 48 (${report.weeksRemaining} restantes)`}
                </div>
                <div className="font-display text-2xl font-extrabold text-white">
                  {report.legacy.rankLabel}
                </div>
                <div className="text-xs text-slate-300">
                  Shows emitidos: {report.showsInSeason} · Media:{' '}
                  <strong className="text-[#E5A93C]">
                    {report.avgRatingInSeason.toFixed(2)}★
                  </strong>{' '}
                  · Cambios titulares: {report.titleChangesCount}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-slate-400">Legado acumulado</div>
                <div className="font-mono-tabular text-3xl font-extrabold text-[#E5A93C]">
                  {formatGroupedInt(report.legacy.totalPoints)}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
                <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5">
                  <Crown className="w-4 h-4" />
                  Luchador del Año (MVP)
                </div>
                <div className="text-base font-bold text-white">
                  {report.snapshot.wrestlerOfTheYear.name}
                </div>
                <div className="text-xs text-slate-400">
                  {report.snapshot.wrestlerOfTheYear.promotionName} · OVR{' '}
                  {report.snapshot.wrestlerOfTheYear.ovr} · {report.snapshot.wrestlerOfTheYear.wins}{' '}
                  victorias
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
                <div className="text-xs font-semibold text-sky-400 flex items-center gap-1.5">
                  <Star className="w-4 h-4" />
                  Lucha del Año
                </div>
                <div className="text-sm font-bold text-white break-words">
                  {report.snapshot.matchOfTheYear.title}
                </div>
                <div className="text-xs text-slate-400 font-mono-tabular">
                  {report.snapshot.matchOfTheYear.rating.toFixed(2)}★ · Sem.{' '}
                  {report.snapshot.matchOfTheYear.week}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
                <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" />
                  Promoción del Año
                </div>
                <div className="text-base font-bold text-white">
                  {report.snapshot.promotionOfTheYear.name}
                </div>
                <div className="text-xs text-slate-400 font-mono-tabular">
                  Prestigio {report.snapshot.promotionOfTheYear.prestige}/100 ·{' '}
                  {formatGroupedInt(report.snapshot.promotionOfTheYear.fans)} fans
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1">
                <div className="text-xs font-semibold text-red-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  Rivalidad y Balance
                </div>
                <div className="text-sm font-bold text-white">
                  {report.snapshot.rivalryOfTheYear ?? 'Sin feudo dominante aún'}
                </div>
                <div className="text-xs text-slate-400 font-mono-tabular">
                  Balance temporada:{' '}
                  <span
                    className={
                      report.netProfitInSeason >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }
                  >
                    {report.netProfitInSeason >= 0 ? '+' : '-'}$
                    {formatGroupedInt(Math.abs(report.netProfitInSeason))}
                  </span>
                </div>
              </div>
            </div>

            {report.snapshot.topStandings.length > 0 && (
              <div className="rounded-xl bg-[#0B0E14] border border-white/10 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-white/10 text-xs font-semibold text-slate-300 flex items-center justify-between">
                  <span>Clasificación de Poder Mundial (Top 6)</span>
                  <Users className="w-4 h-4 text-[#E5A93C]" />
                </div>
                <div className="divide-y divide-white/5">
                  {report.snapshot.topStandings.map((row, idx) => (
                    <div
                      key={`${row.shortCode}_${idx}`}
                      className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="font-mono-tabular font-bold text-[#E5A93C] w-5">
                          #{idx + 1}
                        </span>
                        <span
                          className={`truncate font-semibold ${
                            row.name === state.brand.name ? 'text-[#E5A93C]' : 'text-white'
                          }`}
                        >
                          {row.name}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-slate-400 shrink-0">
                        P{row.powerRating} · Prest. {row.prestige}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'salon' && (
          <div data-testid="legacy-tab-salon" className="space-y-4">
            <div className="rounded-xl bg-[#0B0E14] border border-white/10 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-white">Desglose de Puntuación de Legado</div>
                  <div className="text-xs text-slate-400">
                    {report.legacy.nextRankPoints
                      ? `Siguiente rango al alcanzar ${formatGroupedInt(report.legacy.nextRankPoints)} puntos.`
                      : 'Has alcanzado el rango máximo de la historia.'}
                  </div>
                </div>
                <Badge tone="gold">{report.legacy.rankLabel}</Badge>
              </div>
              <div className="space-y-2.5">
                {report.legacy.breakdown.map((item) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300">{item.label}</span>
                      <span className="font-mono-tabular font-bold text-[#E5A93C]">
                        {item.points} / {item.maxPoints}
                      </span>
                    </div>
                    <Meter
                      value={item.points}
                      max={item.maxPoints}
                      tone="gold"
                      showValue={false}
                      size="xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#0B0E14] border border-white/10 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 text-xs font-semibold text-[#E5A93C] flex items-center gap-2">
                <Trophy className="w-4 h-4" />
                Salón de la Fama y Candidatos Históricos
              </div>
              <div className="divide-y divide-white/5">
                {hofEntries.map((entry) => (
                  <div
                    key={entry.wrestler.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">
                        {entry.wrestler.name}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {entry.promotionName} · {entry.seasonLabel}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge tone={entry.status === 'exaltado' ? 'gold' : 'neutral'}>
                        {entry.status === 'exaltado' ? 'Exaltado' : 'Candidato'}
                      </Badge>
                      <span className="font-mono-tabular text-sm font-extrabold text-[#E5A93C]">
                        {entry.score}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'logros' && (
          <div data-testid="legacy-tab-logros" className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {(['todos', 'shows', 'titulos', 'universo', 'economia', 'gestion'] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setAchFilter(cat);
                    }}
                    className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                      achFilter === cat
                        ? 'bg-[#E5A93C] text-[#0B0E14] border-[#E5A93C]'
                        : 'bg-[#0B0E14] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                )
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              {filteredAchievements.map((ach) => (
                <div
                  key={ach.id}
                  className={`p-3.5 rounded-xl border flex items-start justify-between gap-2.5 ${
                    ach.unlocked
                      ? 'bg-[#E5A93C]/10 border-[#E5A93C]/45'
                      : 'bg-[#0B0E14] border-white/10 opacity-80'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {ach.unlocked ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">{ach.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5 leading-snug">
                        {ach.description}
                      </div>
                    </div>
                  </div>
                  <Badge tone={ach.unlocked ? 'gold' : 'neutral'}>+{ach.points}</Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Drawer>
  );
};
