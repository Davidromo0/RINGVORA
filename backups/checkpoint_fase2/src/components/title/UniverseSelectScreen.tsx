import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Globe,
  Shield,
  Sliders,
  Trophy,
  Tv,
  Users,
  Wallet,
} from '../ui/icons';
import {
  COUNTRIES,
  STARTING_BUDGET_TIERS,
  getDifficultyEconomyProfile,
} from '../../data/brands';
import {
  CampaignLength,
  DifficultyMode,
  RivalPromotion,
  StartingBudgetTier,
} from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { soundEngine } from '../../utils/audio';
import { CompanyLogo } from '../CompanyLogo';
import { ARENA_MAIN_BG } from './MainMenuHub';

interface UniverseSelectScreenProps {
  companies: RivalPromotion[];
  difficulty: DifficultyMode;
  startingBudgetTier: StartingBudgetTier;
  campaignLength: CampaignLength;
  vacantTitlesStart: boolean;
  womensDivisionStart: 'auto' | 'abierta' | 'cerrada';
  startingInfraTier: 'local' | 'teatro';
  onChangeDifficulty: (d: DifficultyMode) => void;
  onChangeBudgetTier: (t: StartingBudgetTier) => void;
  onChangeCampaignLength: (c: CampaignLength) => void;
  onChangeVacantTitles: (v: boolean) => void;
  onChangeWomensDivision: (w: 'auto' | 'abierta' | 'cerrada') => void;
  onChangeInfraTier: (i: 'local' | 'teatro') => void;
  onBack: () => void;
  onProceedToCompanies: () => void;
}

export const UniverseSelectScreen: React.FC<UniverseSelectScreenProps> = ({
  companies,
  difficulty,
  startingBudgetTier,
  campaignLength,
  vacantTitlesStart,
  womensDivisionStart,
  startingInfraTier,
  onChangeDifficulty,
  onChangeBudgetTier,
  onChangeCampaignLength,
  onChangeVacantTitles,
  onChangeWomensDivision,
  onChangeInfraTier,
  onBack,
  onProceedToCompanies,
}) => {
  const diffProfile = getDifficultyEconomyProfile(difficulty);
  const countries = Object.keys(COUNTRIES) as Array<keyof typeof COUNTRIES>;

  return (
    <div className="relative min-h-screen w-full bg-[#07090D] text-[#F1F5F9] overflow-x-clip flex flex-col">
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <img
          src={assetUrl(ARENA_MAIN_BG)}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-28"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07090D]/90 via-[#07090D]/94 to-[#07090D]" />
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
              Seleccionar universo
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Configura las reglas del mundo antes de asumir el control de una promotora
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onProceedToCompanies();
          }}
          className="min-h-[44px] px-5 rounded-xl bg-[#E5A93C] hover:bg-[#f0b94f] text-[#07090D] font-display font-extrabold text-base uppercase tracking-[0.04em] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Elegir empresa
          <ArrowRight className="w-4 h-4" />
        </button>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-fade-up">
        {/* Left: Rules Configuration */}
        <div className="lg:col-span-7 space-y-6">
          {/* Titles State */}
          <section className="p-5 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#E5A93C]" />
              <h2 className="font-display font-bold text-lg uppercase tracking-wide text-white">
                Estado inicial de campeonatos
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeVacantTitles(false);
                }}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  !vacantTitlesStart
                    ? 'bg-[#18202E] border-[#E5A93C]'
                    : 'bg-[#090C11] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="text-sm font-bold text-white">Con campeones históricos</div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Las 11 promotoras inician con sus monarcas vigentes, rivalidades y prestigio real.
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeVacantTitles(true);
                }}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  vacantTitlesStart
                    ? 'bg-[#18202E] border-[#E5A93C]'
                    : 'bg-[#090C11] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="text-sm font-bold text-white">Todos los títulos vacantes</div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Reinicio de era: corona nuevos campeones inaugurales desde tus primeras carteleras.
                </p>
              </button>
            </div>
          </section>

          {/* Difficulty & Budget */}
          <section className="p-5 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-5">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#E5A93C]" />
                <h2 className="font-display font-bold text-lg uppercase tracking-wide text-white">
                  Dificultad económica y competitiva
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'accesible' as const, label: 'Accesible', desc: 'Mayor margen y salarios más cómodos.' },
                    { id: 'normal' as const, label: 'Normal', desc: 'Equilibrio clásico de gestión y mercado.' },
                    { id: 'dificil' as const, label: 'Difícil', desc: 'Rivales agresivos y finanzas exigentes.' },
                  ]
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeDifficulty(d.id);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      difficulty === d.id
                        ? 'bg-[#18202E] border-[#E5A93C]'
                        : 'bg-[#090C11] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="text-sm font-bold text-white">{d.label}</div>
                    <p className="text-xs text-slate-400 mt-1 leading-snug">{d.desc}</p>
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-400">
                Impacto actual: {diffProfile.summary}
              </p>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-white/10">
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-400" />
                <h2 className="font-display font-bold text-lg uppercase tracking-wide text-white">
                  Nivel de presupuesto inicial
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {STARTING_BUDGET_TIERS.map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeBudgetTier(tier.id);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      startingBudgetTier === tier.id
                        ? 'bg-[#18202E] border-[#E5A93C]'
                        : 'bg-[#090C11] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="text-sm font-bold text-white">{tier.label}</div>
                    <p className="text-xs text-slate-400 mt-1 leading-snug">{tier.summary}</p>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Format, Women's Division & Infrastructure */}
          <section className="p-5 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-5">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-sky-400" />
                <h2 className="font-display font-bold text-lg uppercase tracking-wide text-white">
                  Duración de la carrera
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 0 as CampaignLength, label: 'Modo Libre (Ilimitado)' },
                    { id: 12 as CampaignLength, label: '12 Semanas (Corta)' },
                    { id: 24 as CampaignLength, label: '24 Semanas (Media)' },
                  ]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeCampaignLength(opt.id);
                    }}
                    className={`min-h-[42px] px-3 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                      campaignLength === opt.id
                        ? 'bg-[#E5A93C] text-[#07090D] border-[#E5A93C]'
                        : 'bg-[#090C11] text-slate-200 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-white/10">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <Users className="w-3.5 h-3.5 text-[#E5A93C]" />
                  División femenina
                </div>
                <div className="flex flex-col gap-1.5">
                  {(
                    [
                      { id: 'auto' as const, label: 'Según la empresa' },
                      { id: 'abierta' as const, label: 'Abierta desde Día 1' },
                      { id: 'cerrada' as const, label: 'Desbloqueo progresivo' },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onChangeWomensDivision(opt.id);
                      }}
                      className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold text-left transition-colors cursor-pointer ${
                        womensDivisionStart === opt.id
                          ? 'bg-[#18202E] border-[#E5A93C] text-white'
                          : 'bg-[#090C11] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <Tv className="w-3.5 h-3.5 text-sky-400" />
                  Infraestructura inicial (empresa propia)
                </div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeInfraTier('local');
                    }}
                    className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold text-left transition-colors cursor-pointer ${
                      startingInfraTier === 'local'
                        ? 'bg-[#18202E] border-[#E5A93C] text-white'
                        : 'bg-[#090C11] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    Gimnasio + Streaming (bajo costo)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeInfraTier('teatro');
                    }}
                    className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold text-left transition-colors cursor-pointer ${
                      startingInfraTier === 'teatro'
                        ? 'bg-[#18202E] border-[#E5A93C] text-white'
                        : 'bg-[#090C11] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    Teatro + TV Cable (mayor audiencia)
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right: World Ecosystem Snapshot */}
        <aside className="lg:col-span-5 p-5 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#E5A93C]" />
              <h2 className="font-display font-bold text-lg uppercase tracking-wide text-white">
                Universo vivo global
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-slate-400">
              {companies.length} ligas
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Las 11 promotoras simulan sus propios shows, fichajes, campeonatos, rivalidades y academias semana a semana en cinco mercados internacionales.
          </p>

          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {countries.map((code) => {
              const list = companies.filter((c) => c.country === code);
              if (list.length === 0) return null;
              return (
                <div key={code} className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#E5A93C]">
                    {COUNTRIES[code].name} · {list.length} {list.length === 1 ? 'liga' : 'ligas'}
                  </div>
                  <div className="space-y-1.5">
                    {list.map((promo) => (
                      <div
                        key={promo.id}
                        className="p-2.5 rounded-xl bg-[#090C11] border border-white/8 flex items-center gap-3"
                      >
                        <CompanyLogo
                          companyId={promo.id}
                          shortCode={promo.shortCode}
                          accentColor={promo.accentColor}
                          name={promo.name}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-white truncate">
                            {promo.name}
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            #{promo.globalRank} · {promo.city} · {promo.championships.length} títulos
                          </div>
                        </div>
                        <span className="font-mono-tabular text-xs font-bold text-[#E5A93C] shrink-0">
                          P{promo.prestige}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </main>
    </div>
  );
};
