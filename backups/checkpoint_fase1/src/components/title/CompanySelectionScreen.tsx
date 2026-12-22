import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Plus,
  Trophy,
  Users,
} from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import {
  WORLD_REGION_OPTIONS,
  WorldRegion,
  getPromotionBriefing,
  getPromotionDifficulty,
  getPromotionRegion,
} from '../../data/promotionShowcase';
import { CountryCode, RivalPromotion } from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { soundEngine } from '../../utils/audio';
import { CompanyLogo } from '../CompanyLogo';
import { ARENA_MAIN_BG } from './MainMenuHub';

interface CompanySelectionScreenProps {
  companies: RivalPromotion[];
  onBack: () => void;
  onSelectCompany: (company: RivalPromotion) => void;
  onCreateCustomCompany: () => void;
}

const DIFFICULTY_TEXT_CLASS: Record<string, string> = {
  emerald: 'text-emerald-400',
  sky: 'text-sky-400',
  amber: 'text-amber-400',
  red: 'text-red-400',
};

export const CompanySelectionScreen: React.FC<CompanySelectionScreenProps> = ({
  companies,
  onBack,
  onSelectCompany,
  onCreateCustomCompany,
}) => {
  const [regionFilter, setRegionFilter] = useState<WorldRegion>('ALL');
  const [countryFilter, setCountryFilter] = useState<'ALL' | CountryCode>('ALL');

  const availableCountries = useMemo(() => {
    const codes = Object.keys(COUNTRIES) as CountryCode[];
    if (regionFilter === 'ALL') return codes;
    return codes.filter((c) => getPromotionRegion(c) === regionFilter);
  }, [regionFilter]);

  const filteredCompanies = useMemo(() => {
    return [...companies]
      .filter((p) => {
        if (regionFilter !== 'ALL' && getPromotionRegion(p.country) !== regionFilter) {
          return false;
        }
        if (countryFilter !== 'ALL' && p.country !== countryFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.globalRank - b.globalRank);
  }, [companies, regionFilter, countryFilter]);

  const handleSelectRegion = (next: WorldRegion) => {
    soundEngine.playClick();
    setRegionFilter(next);
    if (
      countryFilter !== 'ALL' &&
      next !== 'ALL' &&
      getPromotionRegion(countryFilter) !== next
    ) {
      setCountryFilter('ALL');
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#07090D] text-[#F1F5F9] overflow-x-clip flex flex-col">
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <img
          src={assetUrl(ARENA_MAIN_BG)}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-24"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07090D]/90 via-[#07090D]/94 to-[#07090D]" />
      </div>

      {/* Header */}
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
              Selección de empresa
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Elige una de las {companies.length} promotoras oficiales para inspeccionar su perfil completo
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onCreateCustomCompany();
          }}
          className="min-h-[42px] px-4 rounded-xl bg-[#141923] hover:bg-[#1E2636] border border-[#E5A93C]/45 hover:border-[#E5A93C] text-xs font-bold text-[#F5C663] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Crear tu empresa
        </button>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-6 space-y-6 animate-fade-up">
        {/* Region & Country Filters */}
        <section
          aria-label="Filtros por región y país"
          className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-white/10"
        >
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {WORLD_REGION_OPTIONS.map((opt) => {
              const active = regionFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectRegion(opt.id)}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E5A93C] text-[#07090D]'
                      : 'bg-[#111620] text-slate-300 border border-white/10 hover:text-white hover:border-white/25'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setCountryFilter('ALL');
              }}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                countryFilter === 'ALL'
                  ? 'bg-white/15 text-white border border-white/30'
                  : 'bg-[#0D1118] text-slate-400 border border-white/10 hover:text-white'
              }`}
            >
              Todos los países
            </button>
            {availableCountries.map((code) => {
              const active = countryFilter === code;
              const count = companies.filter((p) => p.country === code).length;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setCountryFilter(code);
                  }}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-white/15 text-white border border-[#E5A93C]/60'
                      : 'bg-[#0D1118] text-slate-400 border border-white/10 hover:text-white'
                  }`}
                >
                  {COUNTRIES[code].name} ({count})
                </button>
              );
            })}
          </div>
        </section>

        {/* Results Count */}
        <div className="text-xs text-slate-400 tabular-nums">
          Mostrando {filteredCompanies.length} de {companies.length} promotoras
          {regionFilter !== 'ALL' ? ` · ${regionFilter}` : ''}
          {countryFilter !== 'ALL' ? ` · ${COUNTRIES[countryFilter].name}` : ''}
        </div>

        {/* 11 Promotions Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-6">
          {filteredCompanies.map((promo) => {
            const countryInfo = COUNTRIES[promo.country];
            const diff = getPromotionDifficulty(promo);
            const briefing = getPromotionBriefing(promo);
            const diffTextClass = DIFFICULTY_TEXT_CLASS[diff.tone] ?? 'text-slate-300';

            return (
              <button
                key={promo.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onSelectCompany(promo);
                }}
                className="group relative rounded-2xl bg-[#0D1118]/92 hover:bg-[#131A26] border border-white/12 hover:border-[#E5A93C]/70 text-left overflow-hidden flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 cursor-pointer"
              >
                {/* Subtle accent header wash */}
                <div
                  className="h-1.5 w-full"
                  style={{
                    background: `linear-gradient(90deg, ${promo.accentColor}, rgba(229,169,60,0.45))`,
                  }}
                />

                <div className="p-5 flex-1 flex flex-col gap-4 w-full">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <CompanyLogo
                        companyId={promo.id}
                        shortCode={promo.shortCode}
                        accentColor={promo.accentColor}
                        name={promo.name}
                        size="lg"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
                          <span className="font-mono-tabular text-[#E5A93C]">
                            #{promo.globalRank} Mundial
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Est. {promo.foundedYear}</span>
                        </div>
                        <h2 className="font-display font-extrabold text-2xl leading-[1.02] text-white group-hover:text-[#F5C663] transition-colors line-clamp-2">
                          {promo.name}
                        </h2>
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 truncate">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                          <span className="truncate">
                            {promo.city}, {countryInfo.name}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                    {promo.lore}
                  </p>

                  {/* Philosophy & Objective */}
                  <div className="text-xs space-y-1 pt-2 border-t border-white/8">
                    <div className="flex flex-wrap items-center gap-x-2 text-slate-200 font-semibold">
                      <span>{promo.philosophy}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className={diffTextClass}>Dificultad {diff.label}</span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2">
                      {briefing.boardObjective}
                    </p>
                  </div>

                  {/* Clean Tabular Metrics */}
                  <div className="grid grid-cols-4 gap-2 pt-3 mt-auto border-t border-white/10 text-xs tabular-nums">
                    <div>
                      <div className="text-xs text-slate-500 uppercase tracking-wider">Fans</div>
                      <div className="font-mono-tabular font-bold text-white mt-0.5">
                        {Math.round(promo.fans / 1000)}k
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 uppercase tracking-wider">Prest.</div>
                      <div className="font-mono-tabular font-bold text-[#E5A93C] mt-0.5">
                        {promo.prestige}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 uppercase tracking-wider flex items-center gap-0.5">
                        <Trophy className="w-2.5 h-2.5 text-[#E5A93C]" />
                        Tít.
                      </div>
                      <div className="font-mono-tabular font-bold text-white mt-0.5">
                        {promo.championships.length}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 uppercase tracking-wider flex items-center gap-0.5">
                        <Users className="w-2.5 h-2.5 text-sky-400" />
                        Roster
                      </div>
                      <div className="font-mono-tabular font-bold text-white mt-0.5">
                        {promo.roster.length}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3 bg-[#090C11]/90 border-t border-white/8 flex items-center justify-between text-xs font-semibold text-slate-300 group-hover:text-[#E5A93C] transition-colors">
                  <span>Ver perfil completo</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}

          {/* Create Custom Company Card */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onCreateCustomCompany();
            }}
            className="group rounded-2xl bg-[#0B0E14]/75 hover:bg-[#131924] border border-dashed border-[#E5A93C]/45 hover:border-[#E5A93C] p-6 text-left flex flex-col justify-between gap-4 min-h-[280px] transition-colors cursor-pointer"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#E5A93C]/12 border border-[#E5A93C]/35 flex items-center justify-center">
                <Plus className="w-6 h-6 text-[#E5A93C]" />
              </div>
              <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#E5A93C]">
                Expansión independiente
              </div>
              <h2 className="font-display font-extrabold text-2xl uppercase text-white leading-tight">
                Crear tu propia empresa
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Funda una promotora desde cero eligiendo nombre, lema, sede, color, presupuesto, enfoque creativo y calidad inicial de plantel.
              </p>
            </div>
            <div className="flex items-center justify-between text-xs font-bold text-[#F5C663]">
              <span>Abrir creador de empresa</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        </section>
      </main>
    </div>
  );
};
