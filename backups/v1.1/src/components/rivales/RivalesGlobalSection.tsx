import React from 'react';
import { Building2 } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { resolveRivalGm } from '../../data/gms';
import { CareerState, RivalPromotion } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { CompanyLogo } from '../CompanyLogo';
import { Badge, Card, CardHeader } from '../ui';
import { GlobalStandingRow, RankDeltaBadge, STRATEGY_META } from './rivalesMeta';

interface RivalesGlobalSectionProps {
  state: CareerState;
  globalStandings: GlobalStandingRow[];
  globalRankDeltas: Record<string, number>;
  onInspectCompany: (league: RivalPromotion) => void;
  onOpenWrestlerByRef?: (wrestlerId?: string, wrestlerName?: string) => void;
  onOpenLeague?: (leagueId: string) => void;
}

export const RivalesGlobalSection: React.FC<RivalesGlobalSectionProps> = ({
  state,
  globalStandings,
  globalRankDeltas,
  onInspectCompany,
  onOpenWrestlerByRef,
  onOpenLeague,
}) => {
  return (
    <Card>
      <CardHeader
        title="Ranking Mundial de Promociones (11 Empresas)"
        subtitle="EE.UU. (4) · México (3) · Japón (2) · Reino Unido (1) · Canadá (1)"
        icon={<Building2 className="w-5 h-5" />}
      />

      <div className="md:hidden divide-y divide-white/10">
        {globalStandings.map((row, idx) => (
          <div
            key={row.id}
            className={`p-4 space-y-2 ${row.isPlayer ? 'bg-[#E5A93C]/10' : ''}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono-tabular text-sm font-bold text-[#E5A93C]">
                  #{idx + 1}
                </span>
                <RankDeltaBadge delta={globalRankDeltas[row.id] ?? 0} />
                <CompanyLogo
                  companyId={row.isPlayer ? state.brand.managedCompanyId : row.id}
                  shortCode={row.shortCode}
                  accentColor={row.isPlayer ? state.brand.primaryColor : (row.leagueRef?.accentColor || '#E5A93C')}
                  name={row.name}
                  focus={row.isPlayer ? state.brand.focus : undefined}
                  size="sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    if (onOpenLeague) onOpenLeague(row.isPlayer ? 'player' : row.id);
                  }}
                  className="text-sm font-semibold text-white hover:text-[#E5A93C] truncate text-left cursor-pointer"
                >
                  {row.name}
                </button>
                {row.isPlayer && <Badge tone="gold">Tú</Badge>}
              </div>
              <Badge tone="neutral">{COUNTRIES[row.country].flagLabel}</Badge>
            </div>

            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-slate-400 truncate">
                {row.philosophy} · {row.championName}
              </span>
              <span className="font-mono-tabular text-base font-extrabold text-[#E5A93C] shrink-0">
                {row.powerRating} <span className="text-xs font-normal text-slate-400">PWR</span>
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Prestigio {row.prestige}</span>
              <span className="font-mono-tabular">{Math.round(row.fans / 1000)}k fans</span>
            </div>

            {row.leagueRef && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onInspectCompany(row.leagueRef!);
                }}
                className="w-full min-h-[44px] rounded-lg bg-[#0B0E14] border border-white/15 text-xs font-semibold text-sky-300 cursor-pointer"
              >
                Inspeccionar Plantel y Títulos
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/10 text-xs text-slate-400 bg-[#0B0E14]/50">
              <th className="py-3 px-4 font-medium">#</th>
              <th className="py-3 px-4 font-medium">Mov.</th>
              <th className="py-3 px-4 font-medium">Empresa</th>
              <th className="py-3 px-4 font-medium">País</th>
              <th className="py-3 px-4 font-medium">Estilo</th>
              <th className="py-3 px-4 font-medium text-right">Plantel</th>
              <th className="py-3 px-4 font-medium text-right">Poder</th>
              <th className="py-3 px-4 font-medium text-right">Prestigio</th>
              <th className="py-3 px-4 font-medium text-right">Fans</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10 text-xs">
            {globalStandings.map((row, idx) => (
              <tr
                key={row.id}
                className={
                  row.isPlayer ? 'bg-[#E5A93C]/8' : 'hover:bg-white/[0.03] transition-colors'
                }
              >
                <td className="py-3 px-4 font-mono-tabular font-bold text-slate-300">
                  #{idx + 1}
                </td>
                <td className="py-3 px-4">
                  <RankDeltaBadge delta={globalRankDeltas[row.id] ?? 0} />
                </td>
                <td className="py-3 px-4">
                  <div className="text-sm font-semibold text-white flex flex-wrap items-center gap-2.5">
                    <CompanyLogo
                      companyId={row.isPlayer ? state.brand.managedCompanyId : row.id}
                      shortCode={row.shortCode}
                      accentColor={row.isPlayer ? state.brand.primaryColor : (row.leagueRef?.accentColor || '#E5A93C')}
                      name={row.name}
                      focus={row.isPlayer ? state.brand.focus : undefined}
                      size="sm"
                    />
                    {onOpenLeague ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenLeague(row.isPlayer ? 'player' : row.id);
                        }}
                        className="hover:text-[#E5A93C] hover:underline text-left cursor-pointer"
                      >
                        {row.name}
                      </button>
                    ) : (
                      <span>{row.name}</span>
                    )}
                    {row.isPlayer && <Badge tone="gold">Tú</Badge>}
                    {row.leagueRef && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onInspectCompany(row.leagueRef!);
                        }}
                        className="px-2 py-0.5 rounded bg-[#0B0E14] border border-white/15 hover:border-[#E5A93C] text-xs font-medium text-sky-300 hover:text-[#E5A93C] cursor-pointer"
                      >
                        Plantel
                      </button>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="flex items-center gap-1">
                      <span>Campeón:</span>
                      {row.championName !== 'Vacante' && onOpenWrestlerByRef ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenWrestlerByRef(undefined, row.championName);
                          }}
                          className="hover:text-[#E5A93C] hover:underline cursor-pointer"
                        >
                          {row.championName}
                        </button>
                      ) : (
                        <span>{row.championName}</span>
                      )}
                    </span>
                    <span>·</span>
                    <span>
                      GM:{' '}
                      <strong className="text-slate-300">
                        {row.isPlayer
                          ? state.gm?.name ?? 'Tú'
                          : resolveRivalGm(row.leagueRef!).name}
                      </strong>
                      {!row.isPlayer && row.leagueRef && (
                        <span className="font-mono-tabular text-sky-400 ml-1">
                          ({((state.gmLeagueRelations ?? {})[row.leagueRef.id]?.score ?? 0) >= 0
                            ? '+'
                            : ''}
                          {(state.gmLeagueRelations ?? {})[row.leagueRef.id]?.score ?? 0})
                        </span>
                      )}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-4 text-slate-300">
                  {COUNTRIES[row.country].flagLabel} · {row.city}
                </td>
                <td className="py-3 px-4">
                  <div className="text-sky-400">{row.philosophy}</div>
                  {row.leagueRef?.financialStrategy && (
                    <div className="text-xs text-slate-400 mt-0.5">
                      {STRATEGY_META[row.leagueRef.financialStrategy].label} · Acad. Nv.
                      {row.leagueRef.academyLevel ?? 1}
                      {(row.leagueRef.factions?.filter((f) => f.active).length ?? 0) > 0 &&
                        ` · ${row.leagueRef.factions!.filter((f) => f.active).length} facc.`}
                    </div>
                  )}
                </td>
                <td className="py-3 px-4 text-right font-mono-tabular text-slate-200">
                  {row.rosterCount}
                </td>
                <td className="py-3 px-4 text-right font-mono-tabular font-bold text-[#E5A93C]">
                  {row.powerRating}
                </td>
                <td className="py-3 px-4 text-right font-mono-tabular text-slate-200">
                  {row.prestige}/100
                </td>
                <td className="py-3 px-4 text-right font-mono-tabular font-bold text-white">
                  {row.fans.toLocaleString('es-ES')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
