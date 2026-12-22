import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  History,
  MapPin,
  Shield,
  TrendingUp,
  Trophy,
  Tv,
  Users,
  Wallet,
} from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { getPromotionBriefing, getPromotionDifficulty } from '../../data/promotionShowcase';
import { RivalPromotion } from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { soundEngine } from '../../utils/audio';
import { CompanyLogo } from '../CompanyLogo';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { ARENA_TUNNEL_BG } from './MainMenuHub';

interface PromotionProfileScreenProps {
  company: RivalPromotion;
  onBack: () => void;
  onTakeControl: () => void;
}

const FALLBACK_BELT = '/src/assets/images/belt_world_championship_1797350210118.webp';

export const PromotionProfileScreen: React.FC<PromotionProfileScreenProps> = ({
  company,
  onBack,
  onTakeControl,
}) => {
  const countryInfo = COUNTRIES[company.country];
  const briefing = useMemo(() => getPromotionBriefing(company), [company]);
  const diff = useMemo(() => getPromotionDifficulty(company), [company]);

  const rosterMetrics = useMemo(() => {
    const roster = company.roster;
    const avgOvr =
      roster.length > 0
        ? Math.round(roster.reduce((sum, w) => sum + (w.ovr ?? 75), 0) / roster.length)
        : 75;
    const masc = roster.filter(
      (w) => w.gender === 'M' || w.division === 'Masculina' || w.division === 'Crucero'
    ).length;
    const fem = roster.filter((w) => w.gender === 'F' || w.division === 'Femenina').length;
    const topStars = [...roster]
      .sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70))
      .slice(0, 6);
    return { avgOvr, masc, fem, topStars };
  }, [company]);

  const netWeekly = Math.round(company.weeklyRevenue - company.weeklyPayroll);

  return (
    <div className="relative min-h-screen w-full bg-[#07090D] text-[#F1F5F9] overflow-x-clip flex flex-col">
      {/* Hero Banner with Arena Tunnel + Promotion Color Wash */}
      <section className="relative w-full border-b border-white/10 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <img
            src={assetUrl(ARENA_TUNNEL_BG)}
            alt=""
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-50"
          />
          <div
            className="absolute inset-0 opacity-30"
            style={{
              background: `radial-gradient(circle at 78% 35%, ${company.accentColor}, transparent 58%)`,
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07090D] via-[#07090D]/72 to-[#07090D]/70" />
        </div>

        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-5 pb-8 sm:pb-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onBack();
              }}
              className="min-h-[40px] px-3.5 rounded-lg bg-[#0B0E14]/85 hover:bg-[#141923] border border-white/15 hover:border-[#E5A93C]/50 text-xs font-semibold text-white flex items-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#E5A93C]" />
              Todas las empresas
            </button>
            <div className="text-xs font-semibold text-slate-300 uppercase tracking-[0.12em]">
              #{company.globalRank} Ranking mundial · {briefing.region} · Est. {company.foundedYear}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 min-w-0">
              <CompanyLogo
                companyId={company.id}
                shortCode={company.shortCode}
                accentColor={company.accentColor}
                name={company.name}
                size="xl"
              />
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#E5A93C] uppercase tracking-[0.12em]">
                  <span>{company.philosophy}</span>
                  <span aria-hidden="true">·</span>
                  <span>Dificultad {diff.label}</span>
                </div>
                <h1 className="font-display font-extrabold text-[clamp(2.2rem,5vw,4rem)] leading-[0.94] uppercase text-white">
                  {company.name}
                </h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#E5A93C]" />
                    {company.city}, {countryInfo.name}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>{company.styleLabel}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playRingBell(false);
                onTakeControl();
              }}
              className="w-full sm:w-auto min-h-[56px] px-8 rounded-xl bg-[#E5A93C] hover:bg-[#f0b94f] text-[#07090D] font-display font-extrabold text-xl uppercase tracking-[0.05em] flex items-center justify-center gap-3 transition-transform active:scale-[0.99] whitespace-nowrap shrink-0 cursor-pointer shadow-[0_14px_38px_rgba(229,169,60,0.22)]"
            >
              <span>Asumir el control</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          {/* Core Headline KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-white/12 tabular-nums">
            <div>
              <div className="text-xs text-slate-400 uppercase tracking-wider">Prestigio</div>
              <div className="font-display font-extrabold text-3xl text-[#E5A93C] mt-0.5">
                {company.prestige}
                <span className="text-sm text-slate-400 font-sans font-medium"> / 100</span>
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400 uppercase tracking-wider">Aficionados</div>
              <div className="font-display font-extrabold text-3xl text-white mt-0.5">
                {Math.round(company.fans).toLocaleString('es-ES')}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400 uppercase tracking-wider">Presupuesto</div>
              <div className="font-display font-extrabold text-3xl text-emerald-400 mt-0.5">
                ${Math.round(company.budget).toLocaleString('es-ES')}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400 uppercase tracking-wider">Roster / OVR</div>
              <div className="font-display font-extrabold text-3xl text-white mt-0.5">
                {company.roster.length}
                <span className="text-sm text-slate-400 font-sans font-medium">
                  {' '}· Media {rosterMetrics.avgOvr}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Deep Showcase Content */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-fade-up">
        {/* Left Main Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Complete History & Milestones */}
          <section className="p-6 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[#E5A93C]">
                <History className="w-4 h-4" />
                <h2 className="font-display font-extrabold text-xl uppercase tracking-wide text-white">
                  Historia de la empresa
                </h2>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
                {company.lore}
              </p>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                Acontecimientos históricos
              </h3>
              <div className="space-y-3">
                {briefing.milestones.map((m) => (
                  <div key={`${m.year}-${m.title}`} className="flex gap-4 items-start">
                    <span className="font-mono-tabular text-xs font-bold text-[#E5A93C] w-12 shrink-0 pt-0.5">
                      {m.year}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-sm font-bold text-white">{m.title}</div>
                      <p className="text-xs text-slate-400 leading-relaxed">{m.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Championships & Current Champions */}
          <section className="p-6 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#E5A93C]" />
                <h2 className="font-display font-extrabold text-xl uppercase tracking-wide text-white">
                  Campeonatos actuales ({company.championships.length})
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {company.championships.map((title) => {
                const holder = title.holderId
                  ? company.roster.find((w) => w.id === title.holderId)
                  : undefined;
                const displayDivision =
                  title.division === 'Crucero' ? 'Masculina' : title.division;

                return (
                  <div
                    key={title.id}
                    className="p-4 rounded-xl bg-[#090C11] border border-white/10 flex items-center gap-3.5 min-w-0"
                  >
                    <img
                      src={assetUrl(title.imageUrl || FALLBACK_BELT)}
                      alt={title.name}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-16 h-12 rounded-lg object-cover border border-white/10 shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs font-bold text-white truncate">{title.name}</div>
                      <div className="text-xs text-slate-400">
                        Div. {displayDivision} · Prestigio {title.prestige}
                      </div>
                      <div className="flex items-center gap-2 pt-0.5">
                        {(() => {
                          const partner =
                            holder && title.holderPartnerId
                              ? company.roster.find((w) => w.id === title.holderPartnerId)
                              : undefined;
                          return (
                            <>
                              {holder && (
                                <div className="flex items-center -space-x-2 shrink-0">
                                  <WrestlerAvatar wrestler={holder} size="sm" />
                                  {partner && (
                                    <div className="ring-2 ring-[#090C11] rounded-md">
                                      <WrestlerAvatar wrestler={partner} size="sm" />
                                    </div>
                                  )}
                                </div>
                              )}
                              <span className="text-xs font-semibold text-[#E5A93C] truncate">
                                {!holder
                                  ? 'Vacante'
                                  : partner
                                  ? `${holder.name} & ${partner.name}`
                                  : holder.name}
                              </span>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Top Stars */}
          <section className="p-6 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#E5A93C]" />
                <h2 className="font-display font-extrabold text-xl uppercase tracking-wide text-white">
                  Principales estrellas
                </h2>
              </div>
              <span className="text-xs text-slate-400 tabular-nums">
                {rosterMetrics.masc} masc. · {rosterMetrics.fem} fem.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {rosterMetrics.topStars.map((star) => {
                const divLabel = star.division === 'Crucero' ? 'Masculina' : star.division;
                return (
                  <div
                    key={star.id}
                    className="p-3 rounded-xl bg-[#090C11] border border-white/10 flex items-center gap-3 min-w-0"
                  >
                    <WrestlerAvatar wrestler={star} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">{star.name}</div>
                      <div className="text-xs text-slate-400 truncate">
                        {star.alignment} · {divLabel}
                      </div>
                      <div className="text-xs font-mono-tabular font-bold text-[#E5A93C] mt-0.5">
                        OVR {star.ovr ?? 75} · Pop {star.popularity}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Side Column: Tag Teams, Economy, Philosophy, Facilities */}
        <div className="lg:col-span-4 space-y-6">
          {/* Economic Situation */}
          <section className="p-5 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-4">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-400" />
              <h2 className="font-display font-extrabold text-lg uppercase tracking-wide text-white">
                Situación económica
              </h2>
            </div>
            <div className="space-y-2.5 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Presupuesto base</span>
                <span className="font-mono-tabular font-bold text-emerald-400">
                  ${Math.round(company.budget).toLocaleString('es-ES')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Ingresos semanales</span>
                <span className="font-mono-tabular font-semibold text-white">
                  +${Math.round(company.weeklyRevenue).toLocaleString('es-ES')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Nómina estimada</span>
                <span className="font-mono-tabular font-semibold text-red-300">
                  -${Math.round(company.weeklyPayroll).toLocaleString('es-ES')}
                </span>
              </div>
              <div className="pt-2.5 border-t border-white/10 flex items-center justify-between">
                <span className="text-slate-300 font-semibold">Margen semanal</span>
                <span
                  className={`font-mono-tabular font-bold ${
                    netWeekly >= 0 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {netWeekly >= 0 ? '+' : '-'}${Math.abs(netWeekly).toLocaleString('es-ES')}
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {briefing.financialSituation}
            </p>
          </section>

          {/* Philosophy & Facilities */}
          <section className="p-5 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#E5A93C]" />
              <h2 className="font-display font-extrabold text-lg uppercase tracking-wide text-white">
                Filosofía e instalaciones
              </h2>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {briefing.programmingStyle}
            </p>
            <div className="space-y-2.5 pt-3 border-t border-white/10 text-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="text-slate-400">Recinto principal</span>
                <span className="text-white font-semibold text-right">{briefing.venueName}</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-slate-400 flex items-center gap-1">
                  <Tv className="w-3 h-3 text-sky-400" />
                  Transmisión
                </span>
                <span className="text-white font-semibold text-right">{briefing.tvDealName}</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-slate-400">Desarrollo juvenil</span>
                <span className="text-white font-semibold text-right">{briefing.academyLabel}</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-slate-400">Producción TV</span>
                <span className="text-white font-semibold text-right">{briefing.productionLabel}</span>
              </div>
            </div>
          </section>

          {/* Tag Teams */}
          <section className="p-5 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-sky-400" />
                <h2 className="font-display font-extrabold text-lg uppercase tracking-wide text-white">
                  Parejas ({company.tagTeams.length})
                </h2>
              </div>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-[#E5A93C]" />
                Química
              </span>
            </div>

            {company.tagTeams.length === 0 ? (
              <p className="text-xs text-slate-400">
                Sin parejas registradas al inicio. Podrás formar duplas dinámicamente durante tu carrera.
              </p>
            ) : (
              <div className="space-y-2">
                {company.tagTeams.map((team) => {
                  const members = team.memberIds
                    .map((id) => company.roster.find((w) => w.id === id)?.name)
                    .filter(Boolean)
                    .join(' & ');
                  return (
                    <div
                      key={team.id}
                      className="p-3 rounded-xl bg-[#090C11] border border-white/8 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{team.name}</div>
                        <div className="text-xs text-slate-400 truncate">{members}</div>
                      </div>
                      <span className="font-mono-tabular text-xs font-bold text-[#E5A93C] shrink-0">
                        {team.chemistry}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Secondary Take Control CTA at bottom for long scroll */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playRingBell(false);
              onTakeControl();
            }}
            className="w-full min-h-[52px] px-6 rounded-xl bg-[#E5A93C] hover:bg-[#f0b94f] text-[#07090D] font-display font-extrabold text-lg uppercase tracking-[0.05em] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            Asumir el control
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </main>
    </div>
  );
};
