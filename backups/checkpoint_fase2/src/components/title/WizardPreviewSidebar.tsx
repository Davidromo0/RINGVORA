import React from 'react';
import { History, Play, Shield, Users, Wallet } from '../ui/icons';
import {
  COUNTRIES,
  FOCUS_DESCRIPTIONS,
  ROSTER_QUALITY_MODES,
  STARTING_BUDGET_TIERS,
  getDifficultyEconomyProfile,
} from '../../data/brands';
import {
  BrandFocus,
  CampaignLength,
  CountryCode,
  DifficultyMode,
  GmProfile,
  RivalPromotion,
  StartingBudgetTier,
} from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { CompanyLogo } from '../CompanyLogo';
import { GmPortrait } from '../GmPortrait';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { getRankBadgeStyle, OfficialCompanyStats } from './titleHelpers';

interface WizardPreviewSidebarProps {
  companyMode: 'oficial' | 'propia';
  selectedOfficial: RivalPromotion | undefined;
  officialStats: OfficialCompanyStats | null;
  setupStep: 'empresa' | 'gm' | 'dificultad';
  brandName: string;
  brandMotto: string;
  mottoCustomEdited: boolean;
  customShortCode: string;
  country: CountryCode;
  city: string;
  focus: BrandFocus;
  primaryColor: string;
  selectedQualityInfo: (typeof ROSTER_QUALITY_MODES)[number];
  activeGmProfile: GmProfile;
  gmChoiceMode: 'preset' | 'custom';
  activeExtrasSummary: string[];
  difficulty: DifficultyMode;
  difficultyEconomy: ReturnType<typeof getDifficultyEconomyProfile>;
  campaignLength: CampaignLength;
  startingBudgetTier: StartingBudgetTier;
  effectiveStartingBudget: number;
  selectedBudgetInfo: (typeof STARTING_BUDGET_TIERS)[number];
  vacantTitlesStart: boolean;
  onChangeDifficulty: (val: DifficultyMode) => void;
  onChangeCampaignLength: (val: CampaignLength) => void;
  onChangeStartingBudgetTier: (val: StartingBudgetTier) => void;
  onChangeVacantTitlesStart: (val: boolean) => void;
  onJumpToStep: (step: 'empresa' | 'gm' | 'dificultad', openExtras?: boolean) => void;
}

export const WizardPreviewSidebar: React.FC<WizardPreviewSidebarProps> = ({
  companyMode,
  selectedOfficial,
  officialStats,
  setupStep,
  brandName,
  brandMotto,
  mottoCustomEdited,
  customShortCode,
  country,
  city,
  focus,
  primaryColor,
  selectedQualityInfo,
  activeGmProfile,
  gmChoiceMode,
  activeExtrasSummary,
  difficulty,
  difficultyEconomy,
  campaignLength,
  startingBudgetTier,
  effectiveStartingBudget,
  selectedBudgetInfo,
  vacantTitlesStart,
  onChangeDifficulty,
  onChangeCampaignLength,
  onChangeStartingBudgetTier,
  onChangeVacantTitlesStart,
  onJumpToStep,
}) => (
  <aside className="lg:col-span-4 min-w-0 rounded-2xl bg-[#141923]/95 border border-white/10 p-4 space-y-4 lg:sticky lg:top-4">
    {companyMode === 'oficial' && selectedOfficial && officialStats ? (
      <div className="space-y-3.5">
        <div
          className="relative rounded-xl border border-white/10 bg-[#0B0E14] p-4 overflow-hidden"
          style={{
            boxShadow: `inset 0 1px 0 0 ${selectedOfficial.accentColor}40`,
          }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              background: `radial-gradient(circle at top center, ${selectedOfficial.accentColor}, transparent 68%)`,
            }}
          />

          <div className="relative flex flex-col items-center text-center">
            <div
              className="p-2 rounded-2xl bg-[#141923] border shadow-lg mb-2.5"
              style={{ borderColor: `${selectedOfficial.accentColor}77` }}
            >
              <CompanyLogo
                companyId={selectedOfficial.id}
                shortCode={selectedOfficial.shortCode}
                accentColor={selectedOfficial.accentColor}
                name={selectedOfficial.name}
                size="xl"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
              <span
                className={`px-2 py-0.5 rounded font-bold font-mono-tabular border ${getRankBadgeStyle(
                  selectedOfficial.globalRank
                )}`}
              >
                #{selectedOfficial.globalRank} Mundial
              </span>
              <span className="text-slate-300 font-medium">
                {COUNTRIES[selectedOfficial.country].name} · {selectedOfficial.city}
              </span>
              <span className="text-slate-400 font-mono-tabular">
                Desde {selectedOfficial.foundedYear}
              </span>
            </div>

            <h2 className="font-display text-2xl font-extrabold text-white mt-1 leading-tight">
              {selectedOfficial.name}
            </h2>
            <p
              className="text-xs font-semibold mt-0.5"
              style={{ color: selectedOfficial.accentColor }}
            >
              {mottoCustomEdited && brandMotto.trim()
                ? `"${brandMotto.trim()}"`
                : selectedOfficial.styleLabel}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#0B0E14] border border-white/10 p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#E5A93C]">
            <History className="w-3.5 h-3.5" />
            <span>Historia de la Liga</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{selectedOfficial.lore}</p>
          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 border-t border-white/10">
            <span>Prestigio {selectedOfficial.prestige}/100</span>
            <span>{selectedOfficial.fans.toLocaleString('es-ES')} fans</span>
            <span>{selectedOfficial.championships.length} cinturones</span>
          </div>
        </div>

        <div className="rounded-xl bg-[#0B0E14] border border-white/10 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-400">
              <Users className="w-3.5 h-3.5" />
              <span>Roster ({selectedOfficial.roster.length})</span>
            </div>
            <span className="px-2 py-0.5 rounded bg-[#141923] border border-white/10 text-xs font-mono-tabular font-bold text-[#E5A93C]">
              OVR Prom. {officialStats.avgOvr}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-center text-xs">
            <div className="rounded-lg bg-[#141923] py-1.5 px-2 border border-white/5">
              <div className="text-slate-400 text-xs">Div. Masculina</div>
              <div className="font-bold text-white font-mono-tabular">{officialStats.masc}</div>
            </div>
            <div className="rounded-lg bg-[#141923] py-1.5 px-2 border border-white/5">
              <div className="text-slate-400 text-xs">Div. Femenina</div>
              <div className="font-bold text-white font-mono-tabular">
                {officialStats.fem > 0 ? officialStats.fem : 'Por abrir'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {officialStats.topStars.map((star) => (
              <div
                key={star.id}
                className="flex items-center gap-2 p-1.5 rounded-lg bg-[#141923] border border-white/10 min-w-0"
              >
                <WrestlerAvatar wrestler={star} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-white truncate">{star.name}</div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="truncate">{star.style}</span>
                    <span className="font-mono-tabular font-bold text-[#E5A93C] ml-1">
                      {star.ovr}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    ) : (
      <div className="rounded-xl border border-white/10 bg-[#0B0E14] p-4 flex flex-col items-center text-center">
        <div
          className="p-2 rounded-2xl bg-[#141923] border shadow-lg mb-2.5"
          style={{ borderColor: `${primaryColor}77` }}
        >
          <CompanyLogo
            shortCode={customShortCode}
            accentColor={primaryColor}
            name={brandName || 'Lucha Suprema'}
            focus={focus}
            size="xl"
          />
        </div>
        <h2 className="font-display text-xl font-bold text-white leading-tight">
          {brandName.trim() || 'Lucha Suprema'}
        </h2>
        {brandMotto.trim() && (
          <p className="text-xs text-slate-300 italic mt-0.5">"{brandMotto.trim()}"</p>
        )}
        <p className="text-xs mt-1" style={{ color: primaryColor }}>
          {city}, {COUNTRIES[country].name} · {FOCUS_DESCRIPTIONS[focus].label}
        </p>
        <div className="mt-2 text-xs text-slate-400">
          15 luchadores iniciales · {selectedQualityInfo.label}
        </div>
      </div>
    )}

    <div className="rounded-xl bg-[#0B0E14] border border-[#38BDF8]/30 p-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className="w-12 h-14 rounded-lg overflow-hidden border shrink-0 bg-[#141923]"
          style={{ borderColor: activeGmProfile.accentColor }}
        >
          <GmPortrait
            portraitUrl={activeGmProfile.portraitUrl}
            avatar={activeGmProfile.avatar}
            accentColor={activeGmProfile.accentColor}
            name={activeGmProfile.name}
            age={activeGmProfile.age}
            gender={activeGmProfile.gender}
          />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
            GM ({gmChoiceMode === 'preset' ? 'Preseleccionado' : 'Personalizado'})
          </div>
          <div className="text-xs font-bold text-white truncate">
            {activeGmProfile.name || 'Renato Montes'}
          </div>
          <div className="text-xs text-slate-400 truncate">
            "{activeGmProfile.alias}" · Book {activeGmProfile.attributes.booking} · Neg{' '}
            {activeGmProfile.attributes.negotiation}
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick();
          onJumpToStep(setupStep === 'gm' ? 'empresa' : 'gm');
        }}
        className="min-h-[44px] px-2.5 py-1.5 rounded-lg bg-[#1B2230] hover:bg-[#253044] border border-[#38BDF8]/40 text-xs font-bold text-[#38BDF8] shrink-0 cursor-pointer whitespace-nowrap"
      >
        {setupStep === 'gm' ? 'Ver Empresa' : 'Cambiar GM'}
      </button>
    </div>

    <div className="rounded-xl bg-[#0B0E14] border border-white/10 p-3 flex items-center justify-between gap-2">
      <div className="min-w-0">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Extras Activos
        </div>
        <div className="text-xs text-slate-200 truncate">
          {activeExtrasSummary.length > 0
            ? activeExtrasSummary.join(' · ')
            : 'Configuración estándar de liga'}
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick();
          onJumpToStep('dificultad', true);
        }}
        className="min-h-[44px] px-2.5 py-1.5 rounded-lg bg-[#1B2230] hover:bg-[#253044] border border-white/15 text-xs font-semibold text-white shrink-0 cursor-pointer whitespace-nowrap"
      >
        Editar Reglas
      </button>
    </div>

    <div className="space-y-2.5 pt-2 border-t border-white/10">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="text-xs text-slate-400 mb-1 flex items-center gap-1">
            <Shield className="w-3 h-3 text-[#E5A93C]" />
            <span>Dificultad</span>
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0B0E14] border border-white/10">
            {[
              { val: 'accesible' as DifficultyMode, label: 'Fácil' },
              { val: 'normal' as DifficultyMode, label: 'Normal' },
              { val: 'dificil' as DifficultyMode, label: 'Difícil' },
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeDifficulty(opt.val);
                }}
                className={`py-2 px-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  difficulty === opt.val
                    ? 'bg-[#1B2230] text-[#E5A93C]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-400 mb-1">Duración</div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0B0E14] border border-white/10">
            {[
              { val: 12 as CampaignLength, label: '12s' },
              { val: 24 as CampaignLength, label: '24s' },
              { val: 0 as CampaignLength, label: 'Inf.' },
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeCampaignLength(opt.val);
                }}
                className={`py-2 px-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  campaignLength === opt.val
                    ? 'bg-[#1B2230] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="text-slate-400 flex items-center gap-1">
            <Wallet className="w-3 h-3 text-emerald-400" />
            <span>Presupuesto Inicial</span>
          </span>
          <span className="font-mono-tabular font-bold text-emerald-400">
            ${effectiveStartingBudget.toLocaleString('es-ES')}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0B0E14] border border-white/10">
          {STARTING_BUDGET_TIERS.map((tier) => {
            const active = startingBudgetTier === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                title={tier.summary}
                onClick={() => {
                  soundEngine.playClick();
                  onChangeStartingBudgetTier(tier.id);
                }}
                className={`py-2 px-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                {tier.label}
              </button>
            );
          })}
        </div>
        <div className="mt-2 p-2 rounded-lg bg-[#0B0E14] border border-white/10 text-xs flex flex-wrap items-center justify-between gap-2 text-slate-400">
          <span>{selectedBudgetInfo.summary}</span>
          <span className="font-mono-tabular shrink-0 text-[#E5A93C]">
            Quiebra -${Math.abs(difficultyEconomy.bankruptcyLimit / 1000).toFixed(0)}k
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0B0E14] border border-white/10">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onChangeVacantTitlesStart(false);
          }}
          className={`min-h-[44px] py-1.5 px-2 rounded text-xs font-semibold transition-colors cursor-pointer ${
            !vacantTitlesStart ? 'bg-[#1B2230] text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          Con Campeones
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onChangeVacantTitlesStart(true);
          }}
          className={`min-h-[44px] py-1.5 px-2 rounded text-xs font-semibold transition-colors cursor-pointer ${
            vacantTitlesStart ? 'bg-[#1B2230] text-[#E5A93C]' : 'text-slate-400 hover:text-white'
          }`}
        >
          Títulos Vacantes
        </button>
      </div>

      <button
        type="submit"
        data-start="true"
        className="min-h-[48px] w-full py-3 px-4 rounded-xl bg-[#DC2626] hover:bg-[#b91c1c] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-lg cursor-pointer"
      >
        <Play className="w-4 h-4 fill-current" />
        <span className="truncate">
          {companyMode === 'oficial' && selectedOfficial
            ? `Dirigir ${selectedOfficial.shortCode} · ${selectedOfficial.city}`
            : `Fundar en ${city}`}
        </span>
      </button>
    </div>
  </aside>
);
