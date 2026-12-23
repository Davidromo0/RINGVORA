import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  FolderOpen,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  UserCheck,
} from '../ui/icons';
import {
  BRAND_PRESETS,
  PORTRAIT_LIBRARY,
  ROSTER_QUALITY_MODES,
  STARTING_BUDGET_TIERS,
  getDifficultyEconomyProfile,
} from '../../data/brands';
import { PlayerGmPreset } from '../../data/gms';
import { START_SCENARIOS, type StartScenarioId, type StartScenarioPreset } from '../../engine/metaGame';
import {
  BrandFocus,
  CampaignLength,
  CountryCode,
  DifficultyMode,
  GmProfile,
  RivalPromotion,
  RosterQualityStart,
  SaveSlotMeta,
  StartingBudgetTier,
} from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { assetUrl } from '../../utils/assets';
import { WizardLoadTab } from './WizardLoadTab';
import { WizardCompanyStep } from './WizardCompanyStep';
import { WizardGmStep } from './WizardGmStep';
import { WizardDifficultyStep } from './WizardDifficultyStep';
import { WizardPreviewSidebar } from './WizardPreviewSidebar';
import { OfficialCompanyStats } from './titleHelpers';

interface WizardViewProps {
  rootMenu: 'nueva' | 'cargar';
  wizardReturnView: 'menu' | 'empresas' | 'perfil' | 'intro' | 'cargar' | 'universo' | 'estadisticas' | 'wizard';
  hasSavedCareer: boolean;
  savedSlotsCount: number;
  saveSlots: SaveSlotMeta[];
  savedBrandName?: string;
  savedWeek?: number;
  companyMode: 'oficial' | 'propia';
  selectedScenarioId: StartScenarioId | null;
  setupStep: 'empresa' | 'gm' | 'dificultad';
  countryFilter: 'ALL' | CountryCode;
  filteredCompanies: RivalPromotion[];
  selectedOfficialId: string;
  selectedOfficial: RivalPromotion | undefined;
  officialStats: OfficialCompanyStats | null;
  brandName: string;
  brandMotto: string;
  mottoCustomEdited: boolean;
  customShortCode: string;
  country: CountryCode;
  city: string;
  focus: BrandFocus;
  primaryColor: string;
  rosterQuality: RosterQualityStart;
  selectedQualityInfo: (typeof ROSTER_QUALITY_MODES)[number];
  gmChoiceMode: 'preset' | 'custom';
  selectedGmPreset: PlayerGmPreset;
  customGmProfile: GmProfile;
  activeGmProfile: GmProfile;
  activeExtrasSummary: string[];
  difficulty: DifficultyMode;
  difficultyEconomy: ReturnType<typeof getDifficultyEconomyProfile>;
  startingBudgetTier: StartingBudgetTier;
  effectiveStartingBudget: number;
  selectedBudgetInfo: (typeof STARTING_BUDGET_TIERS)[number];
  campaignLength: CampaignLength;
  vacantTitlesStart: boolean;
  showAdvancedExtras: boolean;
  womensDivisionStart: 'auto' | 'abierta' | 'cerrada';
  startingInfraTier: 'local' | 'teatro';
  startingSponsorId: string;
  onSetRootMenu: (menu: 'nueva' | 'cargar') => void;
  onBackFromWizard: () => void;
  onOpenIntro: () => void;
  onOpenSettings?: () => void;
  onQuickStart: () => void;
  onContinue: () => void;
  onLoadSlot?: (slotId: string) => void;
  onOpenSavedGames?: () => void;
  onLaunchCareer: () => void;
  onChangeCompanyMode: (mode: 'oficial' | 'propia') => void;
  onSelectScenarioId: (id: StartScenarioId | null) => void;
  onChangeSetupStep: (step: 'empresa' | 'gm' | 'dificultad') => void;
  onChangeCountryFilter: (filter: 'ALL' | CountryCode) => void;
  onSelectOfficial: (id: string) => void;
  onSelectPreset: (preset: (typeof BRAND_PRESETS)[number]) => void;
  onChangeBrandName: (name: string) => void;
  onChangePrimaryColor: (color: string) => void;
  onSelectCountry: (country: CountryCode) => void;
  onChangeCity: (city: string) => void;
  onSelectQuality: (quality: RosterQualityStart) => void;
  onChangeFocus: (focus: BrandFocus) => void;
  onChangeGmChoiceMode: (mode: 'preset' | 'custom') => void;
  onSelectGmPresetId: (id: string) => void;
  onChangeCustomGm: (gm: GmProfile) => void;
  onChangeDifficulty: (d: DifficultyMode) => void;
  onChangeStartingBudgetTier: (t: StartingBudgetTier) => void;
  onChangeCampaignLength: (l: CampaignLength) => void;
  onChangeVacantTitlesStart: (v: boolean) => void;
  onToggleAdvancedExtras: () => void;
  onChangeMotto: (motto: string, edited: boolean) => void;
  onChangeWomensDivisionStart: (v: 'auto' | 'abierta' | 'cerrada') => void;
  onChangeStartingInfraTier: (v: 'local' | 'teatro') => void;
  onChangeStartingSponsorId: (id: string) => void;
}

export const WizardView: React.FC<WizardViewProps> = ({
  rootMenu,
  wizardReturnView,
  hasSavedCareer,
  savedSlotsCount,
  saveSlots,
  savedBrandName,
  savedWeek,
  companyMode,
  selectedScenarioId,
  setupStep,
  countryFilter,
  filteredCompanies,
  selectedOfficialId,
  selectedOfficial,
  officialStats,
  brandName,
  brandMotto,
  mottoCustomEdited,
  customShortCode,
  country,
  city,
  focus,
  primaryColor,
  rosterQuality,
  selectedQualityInfo,
  gmChoiceMode,
  selectedGmPreset,
  customGmProfile,
  activeGmProfile,
  activeExtrasSummary,
  difficulty,
  difficultyEconomy,
  startingBudgetTier,
  effectiveStartingBudget,
  selectedBudgetInfo,
  campaignLength,
  vacantTitlesStart,
  showAdvancedExtras,
  womensDivisionStart,
  startingInfraTier,
  startingSponsorId,
  onSetRootMenu,
  onBackFromWizard,
  onOpenIntro,
  onOpenSettings,
  onQuickStart,
  onContinue,
  onLoadSlot,
  onOpenSavedGames,
  onLaunchCareer,
  onChangeCompanyMode,
  onSelectScenarioId,
  onChangeSetupStep,
  onChangeCountryFilter,
  onSelectOfficial,
  onSelectPreset,
  onChangeBrandName,
  onChangePrimaryColor,
  onSelectCountry,
  onChangeCity,
  onSelectQuality,
  onChangeFocus,
  onChangeGmChoiceMode,
  onSelectGmPresetId,
  onChangeCustomGm,
  onChangeDifficulty,
  onChangeStartingBudgetTier,
  onChangeCampaignLength,
  onChangeVacantTitlesStart,
  onToggleAdvancedExtras,
  onChangeMotto,
  onChangeWomensDivisionStart,
  onChangeStartingInfraTier,
  onChangeStartingSponsorId,
}) => {
  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#F1F5F9] flex flex-col overflow-x-hidden">
      <header className="relative w-full border-b border-white/10 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={assetUrl('/src/assets/images/arena_hero_banner_1797350210202.webp')}
            alt="Arena de lucha libre profesional bajo reflectores"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B0E14]/75 via-[#0B0E14]/90 to-[#0B0E14]" />
        </div>

        <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-[#E5A93C]">
              <span>RINGVORA GM</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-slate-300 font-medium normal-case tracking-normal">
                Simulador Ejecutivo de Lucha Libre
              </span>
            </div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-white mt-0.5">
              {rootMenu === 'nueva' ? 'Configura tu Nueva Carrera' : 'Cargar Partida Guardada'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onBackFromWizard();
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0B0E14]/90 hover:bg-[#1B2230] border border-white/15 hover:border-[#E5A93C]/50 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 text-[#E5A93C]" />
              <span>
                {wizardReturnView === 'menu'
                  ? 'Volver al menú'
                  : wizardReturnView === 'intro'
                  ? 'Volver a introducción'
                  : 'Volver a empresas'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenIntro();
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#E5A93C] hover:bg-[#f0b94f] text-[#07090D] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Ver introducción</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {onOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenSettings();
                }}
                aria-label="Abrir ajustes"
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0B0E14]/90 hover:bg-[#1B2230] border border-white/15 hover:border-[#E5A93C]/50 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Settings className="w-4 h-4 text-[#E5A93C]" />
                <span>Ajustes</span>
              </button>
            )}
            <button
              type="button"
              onClick={onQuickStart}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#b91c1c] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-md"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Inicio rápido
            </button>
            {hasSavedCareer && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onContinue();
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1B2230] hover:bg-[#232c3e] border border-[#E5A93C]/50 text-left flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4 text-[#E5A93C] shrink-0" />
                <div className="leading-tight">
                  <div className="text-xs text-[#E5A93C] font-bold uppercase tracking-wide">
                    Continuar Última
                  </div>
                  <div className="text-xs font-bold text-white truncate max-w-[170px]">
                    {savedBrandName} · Sem. {savedWeek}
                  </div>
                </div>
              </button>
            )}
            <div
              role="tablist"
              aria-label="Menú principal"
              className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0E14]/95 border border-white/15"
            >
              <button
                type="button"
                role="tab"
                aria-selected={rootMenu === 'nueva'}
                onClick={() => {
                  soundEngine.playClick();
                  onSetRootMenu('nueva');
                }}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  rootMenu === 'nueva' ? 'bg-[#E5A93C] text-[#0B0E14]' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                Nueva Partida
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rootMenu === 'cargar'}
                onClick={() => {
                  soundEngine.playClick();
                  onSetRootMenu('cargar');
                }}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  rootMenu === 'cargar' ? 'bg-[#E5A93C] text-[#0B0E14]' : 'text-slate-300 hover:text-white'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Cargar Partida{savedSlotsCount > 0 ? ` (${savedSlotsCount})` : ''}
              </button>
            </div>
          </div>
        </div>
      </header>

      {rootMenu === 'cargar' ? (
        <WizardLoadTab
          hasSavedCareer={hasSavedCareer}
          savedSlotsCount={savedSlotsCount}
          saveSlots={saveSlots}
          savedBrandName={savedBrandName}
          savedWeek={savedWeek}
          onContinue={onContinue}
          onLoadSlot={onLoadSlot}
          onOpenSavedGames={onOpenSavedGames ?? (() => undefined)}
          onSwitchToNew={() => onSetRootMenu('nueva')}
        />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onLaunchCareer();
          }}
          className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 flex-1 grid lg:grid-cols-12 gap-5 items-start min-w-0"
        >
          <div className="lg:col-span-8 min-w-0 space-y-4">
            <section className="grid sm:grid-cols-2 gap-3">
              {(
                [
                  {
                    id: 'oficial' as const,
                    title: 'Modo Controlar Empresa',
                    desc: 'Toma las riendas de una de las 11 promotoras oficiales del mundo con su historia, cinturones y roster establecidos.',
                    icon: Building2,
                  },
                  {
                    id: 'propia' as const,
                    title: 'Modo Crear tu Empresa',
                    desc: 'Funda una nueva promotora desde cero eligiendo nombre, lema, ciudad sede, nivel inicial y reglas de arranque.',
                    icon: Sparkles,
                  },
                ]
              ).map((m) => {
                const Icon = m.icon;
                const active = companyMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeCompanyMode(m.id);
                      onChangeSetupStep('empresa');
                    }}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#1B2230] border-[#E5A93C] shadow-[0_0_0_1px_rgba(229,169,60,0.35)]'
                        : 'bg-[#141923]/80 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                            active
                              ? 'bg-[#E5A93C] text-[#0B0E14]'
                              : 'bg-[#0B0E14] text-slate-300 border border-white/10'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="font-display text-lg font-bold text-white">{m.title}</span>
                      </div>
                      {active && <Check className="w-4 h-4 text-[#E5A93C] shrink-0" />}
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{m.desc}</p>
                  </button>
                );
              })}
            </section>

            {/* Escenarios de Inicio (EXCLUSIVOS del modo Controlar Empresa oficial; 0 en Crear tu Empresa) */}
            {companyMode === 'oficial' && (() => {
              const compatibleScenarios = START_SCENARIOS.filter(
                (sc) => sc.companyMode === 'oficial'
              );
              if (compatibleScenarios.length === 0) return null;
              const activeScenarioObj = compatibleScenarios.find(
                (sc) => sc.id === selectedScenarioId
              );
              return (
                <section
                  data-testid="start-scenarios-grid"
                  className="rounded-2xl bg-[#141923]/90 border border-white/10 p-3.5 sm:p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[#E5A93C] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Escenarios de carrera para empresa oficial
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>3 retos con impacto real</span>
                      {selectedScenarioId && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onSelectScenarioId(null);
                          }}
                          className="text-slate-300 hover:text-white underline cursor-pointer"
                        >
                          Quitar escenario
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {compatibleScenarios.map((sc: StartScenarioPreset) => {
                      const isActive = selectedScenarioId === sc.id;
                      const applyScenario = (id: StartScenarioId) => {
                        const preset = START_SCENARIOS.find((item) => item.id === id);
                        if (!preset) return;
                        soundEngine.playSignContract();
                        onSelectScenarioId(isActive ? null : preset.id);
                        if (!isActive) {
                          onChangeDifficulty(preset.difficulty);
                          onChangeStartingBudgetTier(preset.startingBudgetTier);
                          onChangeCampaignLength(preset.campaignLength);
                          onChangeVacantTitlesStart(preset.vacantTitlesStart);
                          onChangeWomensDivisionStart(preset.womensDivisionStart);
                          onChangeStartingInfraTier(preset.startingInfraTier);
                        }
                      };
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          data-testid={`scenario-card-${sc.id}`}
                          onClick={() => applyScenario(sc.id)}
                          className={`text-left p-3 rounded-xl border transition-colors cursor-pointer space-y-1.5 min-h-[44px] ${
                            isActive
                              ? 'bg-[#E5A93C]/12 border-[#E5A93C]'
                              : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-xs font-bold text-white leading-snug">{sc.title}</div>
                            <span
                              className={`text-xs font-semibold shrink-0 ${
                                isActive ? 'text-[#E5A93C]' : 'text-slate-400'
                              }`}
                            >
                              {sc.difficultyLabel}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 leading-snug">{sc.tagline}</p>
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {sc.highlights.map((h) => (
                              <span
                                key={h}
                                className="px-2 py-0.5 rounded bg-white/5 text-xs text-slate-300"
                              >
                                {h}
                              </span>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {activeScenarioObj && (
                    <div
                      data-testid="active-scenario-detail"
                      className="rounded-xl bg-[#0B0E14] border border-[#E5A93C]/35 p-3 space-y-1.5 text-xs"
                    >
                      <div className="font-bold text-[#E5A93C]">
                        {activeScenarioObj.title} · Impacto real al iniciar
                      </div>
                      <p className="text-slate-300 leading-snug">{activeScenarioObj.description}</p>
                      <ul className="list-disc list-inside text-slate-300 space-y-0.5 pt-0.5">
                        {activeScenarioObj.objectives.map((obj) => (
                          <li key={obj}>{obj}</li>
                        ))}
                      </ul>
                      <div className="grid sm:grid-cols-2 gap-2 pt-1 text-xs">
                        <div className="text-emerald-300">
                          <strong>Victoria:</strong> {activeScenarioObj.winCondition}
                        </div>
                        <div className="text-red-300">
                          <strong>Fracaso:</strong> {activeScenarioObj.failCondition}
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              );
            })()}

            <div className="rounded-xl bg-[#141923] border border-white/10 p-2 space-y-2">
              <nav aria-label="Pasos de creación" className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'empresa' as const, label: companyMode === 'oficial' ? '1. Empresa' : '1. Tu Marca', mobileLabel: 'Empresa', icon: Building2 },
                    { id: 'gm' as const, label: '2. General Manager', mobileLabel: 'GM', icon: UserCheck },
                    { id: 'dificultad' as const, label: '3. Dificultad', mobileLabel: 'Dificultad', icon: Shield },
                  ]
                ).map((step) => {
                  const Icon = step.icon;
                  const active = setupStep === step.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onChangeSetupStep(step.id);
                      }}
                      className={`min-h-[44px] px-2 sm:px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                        active ? 'bg-[#E5A93C] text-[#0B0E14]' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                      <span className="sm:hidden">{step.mobileLabel}</span>
                      <span className="hidden sm:inline">{step.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="h-1.5 rounded-full bg-[#0B0E14] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#E5A93C] to-[#DC2626] transition-all duration-300"
                  style={{ width: setupStep === 'empresa' ? '33%' : setupStep === 'gm' ? '66%' : '100%' }}
                />
              </div>
            </div>

            {setupStep === 'empresa' && (
              <WizardCompanyStep
                companyMode={companyMode}
                countryFilter={countryFilter}
                filteredCompanies={filteredCompanies}
                selectedOfficialId={selectedOfficialId}
                brandName={brandName}
                country={country}
                city={city}
                focus={focus}
                primaryColor={primaryColor}
                rosterQuality={rosterQuality}
                onChangeCountryFilter={onChangeCountryFilter}
                onSelectOfficial={onSelectOfficial}
                onSelectPreset={onSelectPreset}
                onChangeBrandName={onChangeBrandName}
                onChangePrimaryColor={onChangePrimaryColor}
                onSelectCountry={onSelectCountry}
                onChangeCity={onChangeCity}
                onSelectQuality={onSelectQuality}
                onChangeFocus={onChangeFocus}
                onNext={() => onChangeSetupStep('gm')}
              />
            )}

            {setupStep === 'gm' && (
              <WizardGmStep
                gmChoiceMode={gmChoiceMode}
                selectedGmPreset={selectedGmPreset}
                customGmProfile={customGmProfile}
                onChangeGmChoiceMode={onChangeGmChoiceMode}
                onSelectPresetId={onSelectGmPresetId}
                onChangeCustomGm={onChangeCustomGm}
                onBack={() => onChangeSetupStep('empresa')}
                onNext={() => onChangeSetupStep('dificultad')}
              />
            )}

            {setupStep === 'dificultad' && (
              <WizardDifficultyStep
                companyMode={companyMode}
                selectedOfficial={selectedOfficial}
                focus={focus}
                difficulty={difficulty}
                difficultyEconomy={difficultyEconomy}
                startingBudgetTier={startingBudgetTier}
                effectiveStartingBudget={effectiveStartingBudget}
                selectedBudgetInfo={selectedBudgetInfo}
                campaignLength={campaignLength}
                vacantTitlesStart={vacantTitlesStart}
                showAdvancedExtras={showAdvancedExtras}
                brandMotto={brandMotto}
                mottoCustomEdited={mottoCustomEdited}
                womensDivisionStart={womensDivisionStart}
                startingInfraTier={startingInfraTier}
                startingSponsorId={startingSponsorId}
                onChangeDifficulty={onChangeDifficulty}
                onChangeStartingBudgetTier={onChangeStartingBudgetTier}
                onChangeCampaignLength={onChangeCampaignLength}
                onChangeVacantTitlesStart={onChangeVacantTitlesStart}
                onToggleAdvancedExtras={onToggleAdvancedExtras}
                onChangeMotto={onChangeMotto}
                onChangeWomensDivisionStart={onChangeWomensDivisionStart}
                onChangeStartingInfraTier={onChangeStartingInfraTier}
                onChangeStartingSponsorId={onChangeStartingSponsorId}
                onBack={() => onChangeSetupStep('gm')}
              />
            )}
          </div>

          <WizardPreviewSidebar
            companyMode={companyMode}
            selectedOfficial={selectedOfficial}
            officialStats={officialStats}
            setupStep={setupStep}
            brandName={brandName}
            brandMotto={brandMotto}
            mottoCustomEdited={mottoCustomEdited}
            customShortCode={customShortCode}
            country={country}
            city={city}
            focus={focus}
            primaryColor={primaryColor}
            selectedQualityInfo={selectedQualityInfo}
            activeGmProfile={activeGmProfile}
            gmChoiceMode={gmChoiceMode}
            activeExtrasSummary={activeExtrasSummary}
            difficulty={difficulty}
            difficultyEconomy={difficultyEconomy}
            campaignLength={campaignLength}
            startingBudgetTier={startingBudgetTier}
            effectiveStartingBudget={effectiveStartingBudget}
            selectedBudgetInfo={selectedBudgetInfo}
            vacantTitlesStart={vacantTitlesStart}
            onChangeDifficulty={onChangeDifficulty}
            onChangeCampaignLength={onChangeCampaignLength}
            onChangeStartingBudgetTier={onChangeStartingBudgetTier}
            onChangeVacantTitlesStart={onChangeVacantTitlesStart}
            onJumpToStep={(step, openExtras) => {
              onChangeSetupStep(step);
              if (openExtras) onToggleAdvancedExtras();
            }}
          />
        </form>
      )}

      <footer className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pb-6 pt-3 grid md:grid-cols-3 gap-4 items-center border-t border-white/10">
        {[
          {
            img: assetUrl('/src/assets/images/belt_world_championship_1797350210118.webp'),
            alt: 'Campeonato Mundial Peso Completo',
            title: 'Cinturones y Rankings',
            desc: 'Prestigio por título, defensas oficiales y retadores #1 por división.',
            cls: 'object-cover',
          },
          {
            img: assetUrl(PORTRAIT_LIBRARY[11].url),
            alt: 'Psicología y contratos',
            title: 'Negociación Realista',
            desc: 'Traspasos, cesiones, precontratos, visas extranjeras y cláusulas reales.',
            cls: 'object-cover object-top',
          },
          {
            img: assetUrl(PORTRAIT_LIBRARY[4].url),
            alt: 'Talento internacional',
            title: 'Universo Dinámico Completo',
            desc: '11 empresas rivales, sus General Managers y más de 200 talentos únicos.',
            cls: 'object-cover object-top',
          },
        ].map((item) => (
          <div key={item.title} className="flex items-center gap-3">
            <img
              src={item.img}
              alt={item.alt}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className={`w-11 h-11 rounded-lg border border-white/10 shrink-0 ${item.cls}`}
            />
            <div>
              <div className="text-xs font-semibold text-white">{item.title}</div>
              <p className="text-xs text-slate-400">{item.desc}</p>
            </div>
          </div>
        ))}
      </footer>
    </div>
  );
};
