import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Calendar,
  Play,
  Trophy,
  Users,
  Wallet,
} from '../ui/icons';
import { computeGlobalHistoryStats, formatSeasonWeek } from '../../data/promotionShowcase';
import { CareerState, SaveSlotMeta } from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { soundEngine } from '../../utils/audio';
import { CompanyLogo } from '../CompanyLogo';
import { ARENA_MAIN_BG } from './MainMenuHub';

interface HistoryStatsScreenProps {
  slots: SaveSlotMeta[];
  savedSnapshot?: CareerState | null;
  onBack: () => void;
  onNewCareer: () => void;
  onLoadSlot: (slotId: string) => void;
}

export const HistoryStatsScreen: React.FC<HistoryStatsScreenProps> = ({
  slots,
  savedSnapshot,
  onBack,
  onNewCareer,
  onLoadSlot,
}) => {
  const stats = useMemo(
    () => computeGlobalHistoryStats(slots, savedSnapshot),
    [slots, savedSnapshot]
  );

  return (
    <div className="relative min-h-screen w-full bg-[#07090D] text-[#F1F5F9] overflow-x-clip flex flex-col">
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <img
          src={assetUrl(ARENA_MAIN_BG)}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-26"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07090D]/90 via-[#07090D]/95 to-[#07090D]" />
      </div>

      <header className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-5 pb-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onBack();
            }}
            className="min-h-[40px] px-3.5 rounded-lg bg-[#141923] hover:bg-[#1C2332] border border-white/15 hover:border-[#E5A93C]/50 text-xs font-semibold text-white flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#E5A93C]" />
            Menú principal
          </button>
          <div className="min-w-0">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-[0.04em] text-white leading-none truncate">
              Historial y estadísticas
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Resumen real acumulado a partir de tus partidas guardadas
            </p>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8 space-y-6 animate-fade-up">
        {stats.totalSaves === 0 ? (
          <div className="max-w-lg mx-auto my-12 p-8 rounded-2xl bg-[#0D1118]/90 border border-white/12 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#141923] border border-white/10 flex items-center justify-center mx-auto">
              <BarChart3 className="w-7 h-7 text-[#E5A93C]" />
            </div>
            <h2 className="font-display font-extrabold text-2xl uppercase tracking-wide text-white">
              Aún no hay récords registrados
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Inicia tu primera carrera y cada semana simulada quedará reflejada aquí con tus mejores audiencias, prestigio y presupuesto alcanzado.
            </p>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onNewCareer();
              }}
              className="min-h-[48px] px-6 rounded-xl bg-[#E5A93C] hover:bg-[#f0b94f] text-[#07090D] font-display font-extrabold text-lg uppercase tracking-wide inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              Nueva carrera
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <>
            {/* Top Record Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <Calendar className="w-4 h-4 text-[#E5A93C]" />
                  Semanas simuladas
                </div>
                <div className="font-display font-extrabold text-4xl text-white tabular-nums">
                  {stats.totalWeeksPlayed}
                </div>
                <div className="text-xs text-slate-400">
                  {stats.totalSaves} {stats.totalSaves === 1 ? 'carrera' : 'carreras'} · {stats.uniqueCompaniesCount}{' '}
                  {stats.uniqueCompaniesCount === 1 ? 'empresa' : 'empresas'}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <Trophy className="w-4 h-4 text-[#E5A93C]" />
                  Mayor prestigio
                </div>
                <div className="font-display font-extrabold text-4xl text-[#E5A93C] tabular-nums">
                  {stats.highestPrestige}
                </div>
                <div className="text-xs text-slate-400 truncate">
                  {stats.highestPrestigeBrand}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <Users className="w-4 h-4 text-sky-400" />
                  Mayor audiencia
                </div>
                <div className="font-display font-extrabold text-4xl text-white tabular-nums">
                  {Math.round(stats.highestFans).toLocaleString('es-ES')}
                </div>
                <div className="text-xs text-slate-400 truncate">
                  {stats.highestFansBrand}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <Wallet className="w-4 h-4 text-emerald-400" />
                  Mayor presupuesto
                </div>
                <div className="font-display font-extrabold text-4xl text-emerald-400 tabular-nums">
                  {stats.highestBudget >= 1_000_000
                    ? `$${(stats.highestBudget / 1_000_000).toFixed(2)}M`
                    : `$${Math.round(stats.highestBudget / 1000)}k`}
                </div>
                <div className="text-xs text-slate-400 truncate">
                  {stats.highestBudgetBrand}
                </div>
              </div>
            </section>

            {/* Saved Careers Hall Ranking */}
            <section className="rounded-2xl bg-[#0D1118]/92 border border-white/12 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#E5A93C]" />
                  <h2 className="font-display font-extrabold text-xl uppercase tracking-wide text-white">
                    Ranking de tus carreras
                  </h2>
                </div>
                <span className="text-xs text-slate-400 tabular-nums">
                  {stats.completedCareers} finalizadas
                </span>
              </div>

              <div className="divide-y divide-white/8">
                {stats.topSavesByPrestige.map((slot, i) => (
                  <div
                    key={slot.id}
                    className="py-3.5 flex flex-wrap sm:flex-nowrap items-center gap-4"
                  >
                    <span className="font-display font-extrabold text-xl w-7 text-center text-[#E5A93C] tabular-nums shrink-0">
                      #{i + 1}
                    </span>
                    <CompanyLogo
                      companyId={slot.managedCompanyId}
                      shortCode={slot.shortCode}
                      accentColor={slot.primaryColor}
                      name={slot.brandName}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white truncate">
                        {slot.brandName}
                      </div>
                      <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-2">
                        <span>{formatSeasonWeek(slot.week, slot.season)}</span>
                        <span aria-hidden="true">·</span>
                        <span>GM: {slot.gmName || 'Sin registro'}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-5 text-xs tabular-nums shrink-0">
                      <div className="text-right">
                        <div className="text-slate-500">Prestigio</div>
                        <div className="font-mono-tabular font-bold text-[#E5A93C]">
                          {slot.prestige}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-slate-500">Fans</div>
                        <div className="font-mono-tabular font-bold text-white">
                          {Math.round(slot.fans / 1000)}k
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playRingBell(false);
                          onLoadSlot(slot.id);
                        }}
                        className="min-h-[38px] px-3.5 rounded-lg bg-[#141923] hover:bg-[#E5A93C] border border-white/15 hover:border-[#E5A93C] text-white hover:text-[#07090D] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Abrir
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
};
