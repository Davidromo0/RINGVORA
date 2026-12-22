import React, { useMemo } from 'react';
import { Award, AlertTriangle, Globe } from '../ui/icons';
import { CareerState } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { Badge, Card, CardBody, CardHeader } from '../ui';

interface WorldWarRankCardProps {
  state: CareerState;
  onOpenLeague?: (leagueId: string) => void;
}

interface RankedPromotionRow {
  id: string;
  name: string;
  shortCode: string;
  powerRating: number;
  prestige: number;
  score: number;
  rank: number;
  isPlayer: boolean;
  isCrisis: boolean;
  accentColor: string;
}

export const WorldWarRankCard: React.FC<WorldWarRankCardProps> = ({
  state,
  onOpenLeague,
}) => {
  const topRows = useMemo<RankedPromotionRow[]>(() => {
    const avgPlayerPower =
      state.roster.length > 0
        ? state.roster.reduce((sum, w) => sum + w.skill * 0.55 + w.popularity * 0.45, 0) /
          state.roster.length
        : 70;
    const playerPower = Math.round(avgPlayerPower * 0.5 + state.prestige * 0.4 + 9);
    const playerCrisis = state.budget < 120000;

    const entries: Omit<RankedPromotionRow, 'rank'>[] = [
      {
        id: 'player',
        name: state.brand.name,
        shortCode: state.brand.shortCode,
        powerRating: playerPower,
        prestige: state.prestige,
        score: playerPower * 0.6 + state.prestige * 0.4,
        isPlayer: true,
        isCrisis: playerCrisis,
        accentColor: state.brand.primaryColor || '#E5A93C',
      },
      ...state.leagues.map((lig) => ({
        id: lig.id,
        name: lig.name,
        shortCode: lig.shortCode,
        powerRating: lig.powerRating,
        prestige: lig.prestige,
        score: lig.powerRating * 0.6 + lig.prestige * 0.4,
        isPlayer: false,
        isCrisis: lig.lockerRoomMood === 'austero',
        accentColor: lig.accentColor || '#38BDF8',
      })),
    ];

    return entries
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((row, idx) => ({ ...row, rank: idx + 1 }));
  }, [state.brand, state.roster, state.prestige, state.budget, state.leagues]);

  return (
    <Card accent="gold">
      <CardHeader
        title="Guerra Mundial"
        icon={<Globe className="w-4 h-4 text-[#E5A93C]" />}
        action={<Badge tone="gold">Top 4</Badge>}
      />
      <CardBody>
        <div className="space-y-2">
          {topRows.map((row) => {
            const interactive = !row.isPlayer && Boolean(onOpenLeague);
            const content = (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0 border ${
                      row.rank === 1
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C]/50 text-[#E5A93C]'
                        : 'bg-[#141923] border-white/10 text-slate-300'
                    }`}
                  >
                    #{row.rank}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                      <span>{row.shortCode}</span>
                      {row.isPlayer && (
                        <span className="text-xs font-medium text-[#E5A93C]">· Tú</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 font-mono-tabular truncate">
                      Poder {row.powerRating} · Prest. {row.prestige}
                    </div>
                  </div>
                </div>
                <div className="shrink-0">
                  {row.rank === 1 ? (
                    <Badge tone="gold" icon={<Award className="w-3 h-3" />}>
                      Líder
                    </Badge>
                  ) : row.isCrisis ? (
                    <Badge tone="red" icon={<AlertTriangle className="w-3 h-3" />}>
                      Crisis
                    </Badge>
                  ) : null}
                </div>
              </>
            );

            if (interactive) {
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenLeague!(row.id);
                  }}
                  className="w-full min-h-[52px] p-2.5 rounded-xl bg-[#0B0E14] border border-white/10 hover:border-[#E5A93C]/45 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  {content}
                </button>
              );
            }

            return (
              <div
                key={row.id}
                className="w-full min-h-[52px] p-2.5 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/25 flex items-center justify-between gap-2"
              >
                {content}
              </div>
            );
          })}
        </div>
      </CardBody>
    </Card>
  );
};
