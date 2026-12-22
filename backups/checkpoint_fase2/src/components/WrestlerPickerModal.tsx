import React, { useMemo, useState } from 'react';
import { Check, Flame, Search, Sparkles, Trophy, Zap } from './ui/icons';
import {
  areWrestlersCompatible,
  findRivalryBetween,
  getPairKey,
  isWrestlerEligibleForChampionship,
} from '../engine/simulator';
import { getSmartOpponentRecommendations } from '../engine/bookingAdvisor';
import { Championship, Division, Faction, Rivalry, Wrestler } from '../types/game';
import { soundEngine } from '../utils/audio';
import { Badge, Drawer, EmptyState } from './ui';
import { WrestlerAvatar } from './WrestlerAvatar';

interface WrestlerPickerModalProps {
  title: string;
  roster: Wrestler[];
  rivalries: Rivalry[];
  championships?: Championship[];
  factions?: Faction[];
  selectedId: string | null;
  opponent?: Wrestler;
  disabledIds: Set<string>;
  targetChampionship?: Championship;
  pairEncounters?: Record<string, number>;
  recentPairWeeks?: Record<string, number[]>;
  currentWeek?: number;
  onSelect: (wrestlerId: string) => void;
  onClose: () => void;
}

interface RecommendationInfo {
  score: number;
  reason: string;
  tone: 'gold' | 'red' | 'emerald' | 'sky';
}

export const WrestlerPickerModal: React.FC<WrestlerPickerModalProps> = ({
  title,
  roster,
  rivalries,
  championships = [],
  factions = [],
  selectedId,
  opponent,
  disabledIds,
  targetChampionship,
  pairEncounters = {},
  recentPairWeeks = {},
  currentWeek = 1,
  onSelect,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [alignFilter, setAlignFilter] = useState<'Todos' | 'Face' | 'Heel'>('Todos');
  const [divisionFilter, setDivisionFilter] = useState<'Todas' | Division>('Todas');
  const [onlyRecommended, setOnlyRecommended] = useState(false);

  const advisorMap = useMemo(() => {
    if (!opponent) return new Map<string, ReturnType<typeof getSmartOpponentRecommendations>[number]>();
    const list = getSmartOpponentRecommendations({
      anchor: opponent,
      candidates: roster,
      rivalries,
      championships,
      targetChampionship,
      factions,
      pairEncounters,
      recentPairWeeks,
      currentWeek,
      disabledIds: new Set([...disabledIds].filter((id) => id !== selectedId)),
    });
    return new Map(list.map((r) => [r.wrestler.id, r]));
  }, [
    opponent,
    roster,
    rivalries,
    championships,
    targetChampionship,
    factions,
    pairEncounters,
    recentPairWeeks,
    currentWeek,
    disabledIds,
    selectedId,
  ]);

  const getRecommendation = useMemo(() => {
    return (w: Wrestler): RecommendationInfo | null => {
      if (disabledIds.has(w.id) && w.id !== selectedId) return null;
      if (targetChampionship && !isWrestlerEligibleForChampionship(w, targetChampionship)) {
        return null;
      }

      if (targetChampionship?.holderId === w.id || targetChampionship?.holderPartnerId === w.id) {
        return {
          score: 145,
          reason: `Campeón vigente del ${targetChampionship.name}`,
          tone: 'gold',
        };
      }

      if (opponent) {
        const adv = advisorMap.get(w.id);
        if (!adv) return null;
        const tone =
          adv.tone === 'amber'
            ? 'red'
            : adv.tone === 'neutral'
            ? 'sky'
            : adv.tone;
        return {
          score: adv.score,
          reason: `${adv.badge} · ${adv.explanation}`,
          tone,
        };
      }

      if (targetChampionship?.contenderIds?.includes(w.id)) {
        return {
          score: 125,
          reason: `Retador oficial al ${targetChampionship.name}`,
          tone: 'gold',
        };
      }

      if (w.stamina >= 75 && w.momentum >= 68) {
        return {
          score: 85 + Math.round(w.ovr * 0.2),
          reason: `En racha (${w.momentum}% mom.) y descansado (${w.stamina}%)`,
          tone: 'emerald',
        };
      }

      if (w.ovr >= 80 && w.stamina >= 60) {
        return {
          score: 80 + Math.round(w.ovr * 0.15),
          reason: `Estelar listo para lucir (OVR ${w.ovr})`,
          tone: 'gold',
        };
      }

      return null;
    };
  }, [advisorMap, disabledIds, opponent, selectedId, targetChampionship]);

  const healthyRoster = useMemo(() => roster.filter((w) => w.injuredWeeks === 0), [roster]);

  const recommendedTop = useMemo(() => {
    return healthyRoster
      .map((w) => ({ w, rec: getRecommendation(w) }))
      .filter((item): item is { w: Wrestler; rec: RecommendationInfo } => Boolean(item.rec))
      .sort((a, b) => b.rec.score - a.rec.score)
      .slice(0, 3);
  }, [getRecommendation, healthyRoster]);

  const available = useMemo(() => {
    const q = search.toLowerCase();
    return healthyRoster
      .filter((w) => {
        const matchText =
          !q ||
          w.name.toLowerCase().includes(q) ||
          w.style.toLowerCase().includes(q) ||
          w.alias.toLowerCase().includes(q) ||
          w.personality.toLowerCase().includes(q);
        const matchAlign = alignFilter === 'Todos' || w.alignment === alignFilter;
        const matchDiv =
          divisionFilter === 'Todas' ||
          (divisionFilter === 'Femenina' ? w.gender === 'F' : w.gender === 'M');
        const matchRec = !onlyRecommended || Boolean(getRecommendation(w));
        return matchText && matchAlign && matchDiv && matchRec;
      })
      .sort((a, b) => {
        if (targetChampionship) {
          const eligA = isWrestlerEligibleForChampionship(a, targetChampionship) ? 1 : 0;
          const eligB = isWrestlerEligibleForChampionship(b, targetChampionship) ? 1 : 0;
          if (eligA !== eligB) return eligB - eligA;
          if (targetChampionship.holderId === a.id) return -1;
          if (targetChampionship.holderId === b.id) return 1;
        }
        const recA = getRecommendation(a)?.score ?? 0;
        const recB = getRecommendation(b)?.score ?? 0;
        if (recA !== recB) return recB - recA;
        return b.ovr - a.ovr;
      });
  }, [
    alignFilter,
    divisionFilter,
    getRecommendation,
    healthyRoster,
    onlyRecommended,
    search,
    targetChampionship,
  ]);

  const subtitleText = opponent
    ? `Buscando rival para ${opponent.name} (${opponent.alignment} · ${opponent.division} · ${opponent.style})${
        targetChampionship ? ` · En juego: ${targetChampionship.name}` : ''
      }`
    : targetChampionship
    ? `Lucha titular: ${targetChampionship.name} (${targetChampionship.division}) · ${
        targetChampionship.holderId
          ? `Campeón: ${
              roster.find((r) => r.id === targetChampionship.holderId)?.name ?? 'Titular'
            }`
          : 'Vacante'
      }`
    : 'Elige un luchador sano viendo su estado físico, química y recomendaciones automáticas';

  return (
    <Drawer onClose={onClose} size="xl" title={title} subtitle={subtitleText}>
      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, alias, estilo o personalidad..."
            className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-[#0B0E14] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#E5A93C]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setOnlyRecommended((v) => !v);
            }}
            className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              onlyRecommended
                ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                : 'bg-[#0B0E14] border-white/15 text-slate-300 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Recomendados
          </button>

          <select
            aria-label="Filtrar por división"
            value={divisionFilter === 'Crucero' ? 'Masculina' : divisionFilter}
            onChange={(e) => setDivisionFilter(e.target.value as 'Todas' | Division)}
            className="min-h-[44px] px-3 rounded-xl bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
          >
            <option value="Todas">Todas las divisiones</option>
            <option value="Masculina">Masculina</option>
            <option value="Femenina">Femenina</option>
          </select>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0E14] border border-white/10">
            {(['Todos', 'Face', 'Heel'] as const).map((al) => (
              <button
                key={al}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setAlignFilter(al);
                }}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  alignFilter === al ? 'bg-[#1B2230] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {al}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Top Recommended Picks Strip */}
      {recommendedTop.length > 0 && !search && (
        <div className="rounded-xl bg-[#0B0E14] border border-[#E5A93C]/35 p-3.5 space-y-2.5">
          <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Sugerencias recomendadas {opponent ? `para ${opponent.name}` : 'para este espacio'}
          </div>
          <div className="grid sm:grid-cols-3 gap-2.5">
            {recommendedTop.map(({ w, rec }) => (
              <button
                key={`rec_${w.id}`}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onSelect(w.id);
                  onClose();
                }}
                className="p-2.5 rounded-xl bg-[#141923] hover:bg-[#1B2230] border border-white/10 hover:border-[#E5A93C]/70 text-left flex items-center gap-3 min-h-[56px] cursor-pointer transition-colors"
              >
                <WrestlerAvatar wrestler={w} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-white truncate">{w.name}</span>
                    <span className="font-mono-tabular text-xs font-bold text-[#E5A93C] shrink-0">
                      {w.ovr}
                    </span>
                  </div>
                  <div className="text-xs text-emerald-300 truncate mt-0.5">
                    {rec.reason}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Visual Portrait Grid */}
      {available.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" />}
          title="Sin luchadores disponibles con estos filtros"
          description="Limpia el buscador o desactiva algún filtro para ver más luchadores sanos."
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {available.map((w) => {
            const isSelected = w.id === selectedId;
            const eligibleForBelt = targetChampionship
              ? isWrestlerEligibleForChampionship(w, targetChampionship)
              : true;
            const isDisabled =
              (disabledIds.has(w.id) && !isSelected) || (!eligibleForBelt && !isSelected);
            const rivalry = opponent ? findRivalryBetween(rivalries, opponent.id, w.id) : undefined;
            const compat = opponent ? areWrestlersCompatible(opponent, w) : null;
            const rec = getRecommendation(w);
            const recentRematch =
              opponent &&
              (recentPairWeeks[getPairKey(opponent.id, w.id)] ?? []).some(
                (wk) => currentWeek - wk <= 2
              );

            return (
              <button
                key={w.id}
                type="button"
                disabled={isDisabled}
                onClick={() => {
                  soundEngine.playClick();
                  onSelect(w.id);
                  onClose();
                }}
                className={`text-left p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? 'bg-[#1B2230] border-[#E5A93C]'
                    : isDisabled
                    ? 'bg-[#0B0E14]/40 border-white/5 opacity-45 cursor-not-allowed'
                    : 'bg-[#0B0E14] border-white/10 hover:border-[#E5A93C]/60 hover:bg-[#1B2230]/60 cursor-pointer'
                }`}
              >
                <div className="flex items-start gap-3">
                  <WrestlerAvatar wrestler={w} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-xs font-medium ${
                          w.alignment === 'Face' ? 'text-sky-400' : 'text-red-400'
                        }`}
                      >
                        {w.alignment} · {w.division === 'Crucero' ? 'Masculina' : w.division}
                      </span>
                      <span className="font-mono-tabular text-xs font-extrabold text-[#E5A93C]">
                        OVR {w.ovr}
                      </span>
                      {isSelected && <Check className="w-4 h-4 text-[#E5A93C] shrink-0" />}
                    </div>
                    <div className="font-display text-xl font-bold text-white leading-tight truncate mt-0.5">
                      {w.name}
                    </div>
                    <div className="text-xs text-[#E5A93C] truncate mt-0.5">
                      {w.cardPosition} · {w.style}
                    </div>
                    {rec && !isDisabled && (
                      <div className="mt-1">
                        <Badge tone={rec.tone}>
                          {rec.tone === 'gold' ? (
                            <Trophy className="w-3 h-3" />
                          ) : rec.tone === 'red' ? (
                            <Flame className="w-3 h-3" />
                          ) : (
                            <Sparkles className="w-3 h-3" />
                          )}
                          Recomendado
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-5 gap-1 py-2 border-y border-white/10 text-center text-xs">
                  <div>
                    <div className="text-slate-500">Lucha</div>
                    <div className="font-mono-tabular font-bold text-white">{w.skill}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Mic</div>
                    <div className="font-mono-tabular font-bold text-white">{w.mic}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Pop</div>
                    <div className="font-mono-tabular font-bold text-[#E5A93C]">{w.popularity}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Mom</div>
                    <div className="font-mono-tabular font-bold text-sky-400">{w.momentum}%</div>
                  </div>
                  <div>
                    <div className="text-slate-500">EN</div>
                    <div
                      className={`font-mono-tabular font-bold ${
                        w.stamina < 45 ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      {w.stamina}%
                    </div>
                  </div>
                </div>

                {/* Compatibility / Recommendation Reason */}
                <div className="text-xs min-h-[16px]">
                  {!eligibleForBelt && targetChampionship ? (
                    <span className="text-red-400">
                      Requiere división{' '}
                      {targetChampionship.division === 'Crucero'
                        ? 'Masculina'
                        : targetChampionship.division}{' '}
                      ({targetChampionship.name})
                    </span>
                  ) : isDisabled ? (
                    <span className="text-slate-500">Ya asignado a otro combate</span>
                  ) : opponent && opponent.gender !== w.gender ? (
                    <span className="text-amber-400">
                      División distinta ({opponent.gender === 'F' ? 'Femenina' : 'Masculina'} vs.{' '}
                      {w.gender === 'F' ? 'Femenina' : 'Masculina'})
                    </span>
                  ) : rec ? (
                    <span className="text-emerald-300 font-medium">{rec.reason}</span>
                  ) : recentRematch ? (
                    <span className="text-amber-300">
                      Repetición reciente: enfrentados en las últimas 2 semanas
                    </span>
                  ) : rivalry ? (
                    <span className="text-[#E5A93C] flex items-center gap-1 font-medium">
                      <Flame className="w-3.5 h-3.5 text-[#DC2626]" />
                      Rivalidad activa ({rivalry.heat}% calor)
                    </span>
                  ) : compat && compat.compatible ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      Compatible · {compat.reason}
                    </span>
                  ) : compat ? (
                    <span className="text-slate-400">{compat.reason}</span>
                  ) : (
                    <span className="text-slate-400">Remate: {w.finisher}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </Drawer>
  );
};
