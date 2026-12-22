import React from 'react';
import { ArrowRight, Crown, MapPin, Trophy } from '../ui/icons';
import {
  BRAND_COLOR_OPTIONS,
  BRAND_PRESETS,
  CITY_PROFILES,
  COUNTRIES,
  FOCUS_DESCRIPTIONS,
  ROSTER_QUALITY_MODES,
} from '../../data/brands';
import {
  BrandFocus,
  CountryCode,
  RivalPromotion,
  RosterQualityStart,
} from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { CompanyLogo } from '../CompanyLogo';
import { getRankBadgeStyle } from './titleHelpers';

interface WizardCompanyStepProps {
  companyMode: 'oficial' | 'propia';
  countryFilter: 'ALL' | CountryCode;
  filteredCompanies: RivalPromotion[];
  selectedOfficialId: string;
  brandName: string;
  country: CountryCode;
  city: string;
  focus: BrandFocus;
  primaryColor: string;
  rosterQuality: RosterQualityStart;
  onChangeCountryFilter: (filter: 'ALL' | CountryCode) => void;
  onSelectOfficial: (id: string) => void;
  onSelectPreset: (preset: (typeof BRAND_PRESETS)[number]) => void;
  onChangeBrandName: (name: string) => void;
  onChangePrimaryColor: (color: string) => void;
  onSelectCountry: (country: CountryCode) => void;
  onChangeCity: (city: string) => void;
  onSelectQuality: (quality: RosterQualityStart) => void;
  onChangeFocus: (focus: BrandFocus) => void;
  onNext: () => void;
}

export const WizardCompanyStep: React.FC<WizardCompanyStepProps> = ({
  companyMode,
  countryFilter,
  filteredCompanies,
  selectedOfficialId,
  brandName,
  country,
  city,
  focus,
  primaryColor,
  rosterQuality,
  onChangeCountryFilter,
  onSelectOfficial,
  onSelectPreset,
  onChangeBrandName,
  onChangePrimaryColor,
  onSelectCountry,
  onChangeCity,
  onSelectQuality,
  onChangeFocus,
  onNext,
}) => {
  if (companyMode === 'oficial') {
    return (
      <section className="rounded-2xl bg-[#141923]/95 border border-white/10 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: 'Todas (11)' },
                { id: 'US', label: 'USA (4)' },
                { id: 'MX', label: 'México (3)' },
                { id: 'JP', label: 'Japón (2)' },
                { id: 'UK', label: 'Reino Unido (1)' },
                { id: 'CA', label: 'Canadá (1)' },
              ] as const
            ).map((cTab) => (
              <button
                key={cTab.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeCountryFilter(cTab.id);
                }}
                className={`min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  countryFilter === cTab.id
                    ? 'bg-[#1B2230] border-[#E5A93C] text-[#E5A93C]'
                    : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white hover:border-white/25'
                }`}
              >
                {cTab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Trophy className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span>Ranking Mundial #1 → #11</span>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredCompanies.map((comp) => {
            const active = comp.id === selectedOfficialId;
            const avgOvr =
              comp.roster.length > 0
                ? Math.round(
                    comp.roster.reduce((sum, w) => sum + (w.ovr ?? 74), 0) / comp.roster.length
                  )
                : 74;

            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onSelectOfficial(comp.id);
                }}
                className={`group relative text-left p-3.5 rounded-xl border transition-all duration-150 cursor-pointer min-w-0 overflow-hidden ${
                  active
                    ? 'bg-[#1B2230] border-[#E5A93C] shadow-[0_0_0_1px_rgba(229,169,60,0.35)] -translate-y-0.5'
                    : 'bg-[#0B0E14]/90 border-white/10 hover:border-white/30 hover:bg-[#111622] hover:-translate-y-0.5'
                }`}
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-16 transition-opacity"
                  style={{
                    opacity: active ? 0.24 : 0.1,
                    background: `radial-gradient(circle at top right, ${comp.accentColor}, transparent 70%)`,
                  }}
                />

                <div className="relative flex items-start gap-3">
                  <div
                    className="p-1 rounded-xl bg-[#0B0E14] border shrink-0 transition-transform duration-150 group-hover:scale-105"
                    style={{
                      borderColor: active ? comp.accentColor : 'rgba(255,255,255,0.12)',
                    }}
                  >
                    <CompanyLogo
                      companyId={comp.id}
                      shortCode={comp.shortCode}
                      accentColor={comp.accentColor}
                      name={comp.name}
                      size="md"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold font-mono-tabular border ${getRankBadgeStyle(
                          comp.globalRank
                        )}`}
                      >
                        {comp.globalRank === 1 && <Crown className="w-3 h-3" />}#{comp.globalRank}
                      </span>
                      <span
                        className="text-xs font-semibold truncate"
                        style={{ color: comp.accentColor }}
                      >
                        {COUNTRIES[comp.country].flagLabel} · {comp.city}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-white leading-tight truncate mt-1">
                      {comp.name}
                    </h3>

                    <div className="text-xs text-slate-400 truncate mt-0.5">{comp.philosophy}</div>
                  </div>
                </div>

                <div className="relative mt-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      Prestigio{' '}
                      <strong className="text-white font-mono-tabular">{comp.prestige}</strong>
                    </span>
                    <span className="text-slate-400 font-mono-tabular">
                      OVR Media <strong className="text-[#E5A93C]">{avgOvr}</strong>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#07090E] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(15, comp.prestige))}%`,
                        backgroundColor: comp.accentColor,
                      }}
                    />
                  </div>
                </div>

                <div className="relative mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-xs font-mono-tabular">
                  <span className="text-emerald-400 font-semibold">
                    ${(comp.budget / 1000).toFixed(0)}k
                  </span>
                  <span className="text-slate-300">
                    {comp.roster.length} luch. · {comp.championships.length} tít.
                  </span>
                  <span className="text-slate-400">{(comp.fans / 1000).toFixed(0)}k fans</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            La promotora oficial conserva su elenco, contratos y prestigio históricos.
          </span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onNext();
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B2230] hover:bg-[#253044] border border-[#E5A93C]/40 text-xs font-bold text-[#E5A93C] flex items-center gap-1.5 cursor-pointer"
          >
            Siguiente: Elegir GM
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl bg-[#141923]/95 border border-white/10 p-5 space-y-4">
      <div className="pb-3 border-b border-white/10">
        <h2 className="font-display text-xl font-bold text-white">Estudio de Promoción Propia</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Define identidad, sede nacional, enfoque creativo y nivel de plantilla inicial.
        </p>
      </div>

      <div>
        <div className="text-xs text-slate-400 mb-2">Plantillas rápidas</div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {BRAND_PRESETS.map((preset) => {
            const active = brandName === preset.name && country === preset.country;
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-medium border text-center transition-colors whitespace-nowrap truncate cursor-pointer ${
                  active
                    ? 'bg-[#E5A93C]/15 border-[#E5A93C] text-[#E5A93C]'
                    : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid sm:grid-cols-12 gap-3">
        <div className="sm:col-span-8">
          <label htmlFor="brand-name-input" className="block text-xs text-slate-300 mb-1">
            Nombre de tu empresa
          </label>
          <input
            id="brand-name-input"
            type="text"
            maxLength={28}
            value={brandName}
            onChange={(e) => onChangeBrandName(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E5A93C]"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block text-xs text-slate-300 mb-1">Color de marca</label>
          <div className="flex items-center gap-2 min-h-[44px] px-3 rounded-lg bg-[#0B0E14] border border-white/15">
            {BRAND_COLOR_OPTIONS.map((c) => (
              <button
                key={c.hex}
                type="button"
                title={c.label}
                aria-label={`Color ${c.label}`}
                onClick={() => onChangePrimaryColor(c.hex)}
                className={`w-6 h-6 rounded-sm transition-transform cursor-pointer ${
                  primaryColor === c.hex ? 'scale-110 ring-2 ring-white' : 'opacity-65 hover:opacity-100'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-8">
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            País sede (ocupa una plaza nacional)
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
            {(Object.keys(COUNTRIES) as CountryCode[]).map((cKey) => {
              const c = COUNTRIES[cKey];
              const active = country === cKey;
              return (
                <button
                  key={cKey}
                  type="button"
                  onClick={() => onSelectCountry(cKey)}
                  className={`min-h-[44px] px-2 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap truncate ${
                    active
                      ? 'bg-[#1B2230] border-[#E5A93C] text-white'
                      : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {c.flagLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="sm:col-span-4">
          <label
            htmlFor="city-select"
            className="text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1"
          >
            <MapPin className="w-3.5 h-3.5 text-[#E5A93C]" />
            Ciudad Sede
          </label>
          <select
            id="city-select"
            value={city}
            onChange={(e) => onChangeCity(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
          >
            {COUNTRIES[country].cities.map((ct) => (
              <option key={ct} value={ct}>
                {ct}
              </option>
            ))}
          </select>
        </div>

        {CITY_PROFILES[city] && (
          <div className="sm:col-span-12 text-xs text-slate-400 bg-[#0B0E14] px-3 py-2 rounded-lg border border-white/10">
            <span className="text-[#E5A93C] font-semibold">{CITY_PROFILES[city].localArena}</span> ·{' '}
            {CITY_PROFILES[city].flavor}
          </div>
        )}
      </div>

      <div>
        <div className="text-xs text-slate-400 mb-1.5">Nivel inicial de plantilla</div>
        <div className="grid sm:grid-cols-3 gap-2.5">
          {ROSTER_QUALITY_MODES.map((mode) => {
            const active = rosterQuality === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectQuality(mode.id)}
                className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1B2230] border-[#E5A93C]'
                    : 'bg-[#0B0E14]/80 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-xs">
                  <span className="font-semibold text-white truncate">{mode.label}</span>
                  <span className="text-xs font-semibold text-[#E5A93C] shrink-0">
                    {mode.difficultyLabel}
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-1 leading-snug">{mode.description}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="text-xs text-slate-400 mb-1.5">Enfoque creativo</div>
        <div className="grid sm:grid-cols-3 gap-2.5">
          {(['tecnica', 'espectaculo', 'caos'] as BrandFocus[]).map((fKey) => {
            const item = FOCUS_DESCRIPTIONS[fKey];
            const selected = focus === fKey;
            return (
              <button
                key={fKey}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeFocus(fKey);
                }}
                className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#1B2230] border-[#E5A93C]'
                    : 'bg-[#0B0E14]/80 border-white/10 hover:border-white/20'
                }`}
              >
                <div className="text-xs font-semibold text-white">{item.label}</div>
                <div className="text-xs text-[#E5A93C] mt-0.5 leading-snug">{item.bonusText}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onNext();
          }}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B2230] hover:bg-[#253044] border border-[#E5A93C]/40 text-xs font-bold text-[#E5A93C] flex items-center gap-1.5 cursor-pointer"
        >
          Siguiente: Elegir General Manager
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
};
