import React, { useMemo, useState } from 'react';
import { Award, Flame, Sparkles, Target, Trophy } from '../ui/icons';
import { buildSeasonGalaReport } from '../../engine/metaGame';
import { formatGroupedInt } from '../../engine/showPresentation';
import { deriveRivalryStage } from '../../engine/simulator';
import {
  CareerState,
  RivalryCategory,
  RivalryStage,
  WorkspaceTab,
  Wrestler,
} from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { Badge, Card, CardHeader, EmptyState, Meter } from '../ui';
import { LegacyGalaModal, type LegacyGalaTab } from './LegacyGalaModal';

const STAGE_LABELS: Record<RivalryStage, string> = {
  chispa: 'Chispa',
  escalada: 'Escalada',
  critica: 'Crítica',
  climax: 'Clímax',
  historica: 'Histórica',
};

const STAGE_TONES: Record<RivalryStage, 'neutral' | 'sky' | 'amber' | 'red' | 'gold'> = {
  chispa: 'neutral',
  escalada: 'sky',
  critica: 'amber',
  climax: 'red',
  historica: 'gold',
};

const CATEGORY_LABELS: Record<RivalryCategory, string> = {
  personal: 'Personal',
  titular: 'Titular',
  legado: 'Legado',
  faccion: 'Facción',
  estilo: 'Choque de Estilos',
};

export interface SeasonObjectiveItem {
  id: string;
  label: string;
  valueLabel: string;
  pct: number;
  done: boolean;
  tone: 'gold' | 'sky' | 'emerald';
}

interface HubFeudsTabProps {
  state: CareerState;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onOpenProfile: (wrestler: Wrestler, isOwned: boolean) => void;
}

export const HubFeudsTab: React.FC<HubFeudsTabProps> = ({
  state,
  onNavigateTab,
  onOpenProfile,
}) => {
  const activeRivalries = state.rivalries
    .filter((r) => !r.resolved)
    .sort((a, b) => b.heat - a.heat);

  return (
    <Card padding="md">
      <CardHeader
        title="Rivalidades destacadas"
        subtitle="Calor activo e impulso de taquilla"
        icon={<Flame className="w-5 h-5 text-[#DC2626]" />}
        action={
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onNavigateTab('rivales');
            }}
            className="text-xs font-semibold text-[#E5A93C] hover:underline min-h-[44px] px-2 cursor-pointer"
          >
            Gestionar ligas
          </button>
        }
      />
      <div className="mt-4">
        {activeRivalries.length === 0 ? (
          <EmptyState
            compact
            icon={<Flame className="w-5 h-5" />}
            title="Sin feudos activos"
            description="Enfrenta dos veces a un mismo par en cartelera o inicia una rivalidad en Ligas y Prensa."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {activeRivalries.map((r) => {
              const wA = state.roster.find((w) => w.id === r.wrestlerAId);
              const wB = state.roster.find((w) => w.id === r.wrestlerBId);
              if (!wA || !wB) return null;
              const stage = r.stage ?? deriveRivalryStage(r);
              const cat = r.category ?? (r.titleInvolved ? 'titular' : 'personal');
              return (
                <div
                  key={r.id}
                  className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1 text-sm font-bold text-white">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenProfile(wA, true);
                          }}
                          className="hover:text-[#E5A93C] hover:underline truncate cursor-pointer"
                        >
                          {wA.name}
                        </button>
                        <span className="text-slate-500 font-normal">vs</span>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenProfile(wB, true);
                          }}
                          className="hover:text-[#E5A93C] hover:underline truncate cursor-pointer"
                        >
                          {wB.name}
                        </button>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {CATEGORY_LABELS[cat]} · {r.weeksActive} sem.
                      </div>
                    </div>
                    <Badge tone={STAGE_TONES[stage]}>{STAGE_LABELS[stage]}</Badge>
                  </div>
                  <div className="flex items-end justify-between gap-3">
                    <div className="font-mono-tabular text-2xl font-extrabold text-[#E5A93C]">
                      {r.heat}%
                      <span className="text-xs font-normal text-slate-400 ml-1">calor</span>
                    </div>
                  </div>
                  <Meter
                    value={r.heat}
                    max={100}
                    tone={r.heat >= 75 ? 'red' : r.heat >= 45 ? 'gold' : 'sky'}
                    showValue={false}
                    size="xs"
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
};

interface HubObjectivesTabProps {
  state: CareerState;
  seasonObjectives: SeasonObjectiveItem[];
}

export const HubObjectivesTab: React.FC<HubObjectivesTabProps> = ({
  state,
  seasonObjectives,
}) => {
  const [galaTab, setGalaTab] = useState<LegacyGalaTab | null>(null);
  const report = useMemo(() => buildSeasonGalaReport(state), [state]);

  return (
    <div className="space-y-4">
      <Card padding="md" data-testid="hub-legacy-card">
        <CardHeader
          title="Legado, Temporada y Logros"
          subtitle={`Temporada ${report.season} · Semana ${report.seasonWeek}/48 (${report.weeksRemaining} sem. para la Gala)`}
          icon={<Trophy className="w-5 h-5 text-[#E5A93C]" />}
          action={<Badge tone="gold">{report.legacy.rankLabel}</Badge>}
        />
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-xs text-slate-400">Puntuación de Legado</div>
            <div className="font-mono-tabular text-2xl font-extrabold text-[#E5A93C] mt-0.5">
              {formatGroupedInt(report.legacy.totalPoints)} pts
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-xs text-slate-400">Logros desbloqueados</div>
            <div className="font-mono-tabular text-2xl font-extrabold text-white mt-0.5">
              {report.achievementsUnlocked} / {report.achievementsTotal}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10">
            <div className="text-xs text-slate-400">MVP actual</div>
            <div className="text-sm font-bold text-white truncate mt-1">
              {report.snapshot.wrestlerOfTheYear.name}
            </div>
            <div className="text-xs text-slate-400 truncate">
              {report.snapshot.wrestlerOfTheYear.promotionName}
            </div>
          </div>
        </div>
        <div className="mt-3.5 flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="hub-open-gala"
            onClick={() => {
              soundEngine.playClick();
              setGalaTab('gala');
            }}
            className="min-h-[44px] px-4 rounded-xl bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Gala de Temporada
          </button>
          <button
            type="button"
            data-testid="hub-open-hof"
            onClick={() => {
              soundEngine.playClick();
              setGalaTab('salon');
            }}
            className="min-h-[44px] px-4 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-2 cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-[#E5A93C]" />
            Salón de la Fama
          </button>
          <button
            type="button"
            data-testid="hub-open-achievements"
            onClick={() => {
              soundEngine.playClick();
              setGalaTab('logros');
            }}
            className="min-h-[44px] px-4 rounded-xl bg-[#0B0E14] hover:bg-[#1B2230] border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-2 cursor-pointer"
          >
            <Award className="w-4 h-4 text-sky-400" />
            Logros ({report.achievementsUnlocked}/{report.achievementsTotal})
          </button>
        </div>
      </Card>

      <Card padding="md">
        <CardHeader
          title="Objetivos de Temporada"
          subtitle={
            state.brand.campaignLength > 0
              ? `Campaña: Semana ${state.week} de ${state.brand.campaignLength}`
              : 'Modo Libre · Metas de crecimiento'
          }
          icon={<Target className="w-5 h-5 text-[#E5A93C]" />}
          action={
            <Badge tone="gold">
              {seasonObjectives.filter((o) => o.done).length}/{seasonObjectives.length}
            </Badge>
          }
        />
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {seasonObjectives.map((obj) => (
            <div
              key={obj.id}
              className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-sm font-semibold text-white leading-snug">{obj.label}</div>
                <Badge tone={obj.done ? 'emerald' : 'neutral'}>
                  {obj.done ? 'Logrado' : 'En curso'}
                </Badge>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono-tabular text-2xl font-extrabold text-[#E5A93C]">
                  {obj.valueLabel}
                </span>
                <span className="font-mono-tabular text-xs text-slate-400">{obj.pct}%</span>
              </div>
              <Meter
                value={obj.pct}
                max={100}
                tone={obj.done ? 'emerald' : obj.tone}
                showValue={false}
                size="xs"
              />
            </div>
          ))}
        </div>
      </Card>

      {galaTab && (
        <LegacyGalaModal
          state={state}
          initialTab={galaTab}
          onClose={() => setGalaTab(null)}
        />
      )}
    </div>
  );
};
