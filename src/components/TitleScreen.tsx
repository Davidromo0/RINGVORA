import React, { useEffect, useMemo, useState } from 'react';
import {
  BRAND_PRESETS,
  COUNTRIES,
  INITIAL_LEAGUES,
  ROSTER_QUALITY_MODES,
  SPONSOR_BRANDS,
  STARTING_BUDGET_TIERS,
  calculateStartingBudget,
  getDifficultyEconomyProfile,
} from '../data/brands';
import { PLAYER_GM_PRESETS, createPresetPlayerGm } from '../data/gms';
import {
  BrandConfig,
  BrandFocus,
  CampaignLength,
  CareerState,
  CountryCode,
  DifficultyMode,
  GmProfile,
  RosterQualityStart,
  SaveSlotMeta,
  StartingBudgetTier,
} from '../types/game';
import { getCustomCompanyBriefing, getPromotionBriefing } from '../data/promotionShowcase';
import type { StartScenarioId } from '../engine/metaGame';
import { soundEngine } from '../utils/audio';
import { MainMenuHub } from './title/MainMenuHub';
import { CompanySelectionScreen } from './title/CompanySelectionScreen';
import { PromotionProfileScreen } from './title/PromotionProfileScreen';
import { CareerIntroScreen } from './title/CareerIntroScreen';
import { LoadCareerScreen } from './title/LoadCareerScreen';
import { UniverseSelectScreen } from './title/UniverseSelectScreen';
import { HistoryStatsScreen } from './title/HistoryStatsScreen';
import { WizardView } from './title/WizardView';
import { MOTTO_SUGGESTIONS, computeOfficialCompanyStats } from './title/titleHelpers';

type EntryView =
  | 'menu'
  | 'empresas'
  | 'perfil'
  | 'intro'
  | 'cargar'
  | 'universo'
  | 'estadisticas'
  | 'wizard';

interface TitleScreenProps {
  hasSavedCareer: boolean;
  savedSlotsCount: number;
  saveSlots?: SaveSlotMeta[];
  savedSnapshot?: CareerState | null;
  savedBrandName?: string;
  savedWeek?: number;
  onStartNew: (brand: BrandConfig) => void;
  onContinue: () => void;
  onLoadSlot?: (slotId: string) => void;
  onDuplicateSlot?: (slotId: string) => void;
  onDeleteSlot?: (slotId: string) => void;
  onOpenSavedGames: () => void;
  onOpenSettings?: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedCareer,
  savedSlotsCount,
  saveSlots = [],
  savedSnapshot = null,
  savedBrandName,
  savedWeek,
  onStartNew,
  onContinue,
  onLoadSlot,
  onDuplicateSlot,
  onDeleteSlot,
  onOpenSavedGames,
  onOpenSettings,
}) => {
  const rankedCompanies = useMemo(
    () => [...INITIAL_LEAGUES].sort((a, b) => a.globalRank - b.globalRank),
    []
  );

  const [entryView, setEntryView] = useState<EntryView>('menu');
  const [wizardReturnView, setWizardReturnView] = useState<EntryView>('menu');
  const [menuSoundEnabled, setMenuSoundEnabled] = useState<boolean>(true);
  const [rootMenu, setRootMenu] = useState<'nueva' | 'cargar'>('nueva');
  const [companyMode, setCompanyMode] = useState<'oficial' | 'propia'>('oficial');
  const [selectedScenarioId, setSelectedScenarioId] = useState<StartScenarioId | null>(null);
  const [setupStep, setSetupStep] = useState<'empresa' | 'gm' | 'dificultad'>('empresa');
  const [showAdvancedExtras, setShowAdvancedExtras] = useState<boolean>(false);
  const [gmChoiceMode, setGmChoiceMode] = useState<'preset' | 'custom'>('preset');
  const [selectedGmPresetId, setSelectedGmPresetId] = useState<string>(
    PLAYER_GM_PRESETS[0].presetId
  );
  const [selectedOfficialId, setSelectedOfficialId] = useState<string>(
    rankedCompanies[4]?.id ?? rankedCompanies[0]?.id ?? 'mx_consejo'
  );
  const [countryFilter, setCountryFilter] = useState<'ALL' | CountryCode>('ALL');

  const [brandName, setBrandName] = useState(BRAND_PRESETS[0].name);
  const [brandMotto, setBrandMotto] = useState(MOTTO_SUGGESTIONS.tecnica[0]);
  const [mottoCustomEdited, setMottoCustomEdited] = useState<boolean>(false);
  const [country, setCountry] = useState<CountryCode>(BRAND_PRESETS[0].country);
  const [city, setCity] = useState<string>(BRAND_PRESETS[0].city);
  const [focus, setFocus] = useState<BrandFocus>(BRAND_PRESETS[0].focus);
  const [primaryColor, setPrimaryColor] = useState(BRAND_PRESETS[0].primaryColor);
  const [campaignLength, setCampaignLength] = useState<CampaignLength>(0);
  const [rosterQuality, setRosterQuality] = useState<RosterQualityStart>('equilibrado');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('normal');
  const [startingBudgetTier, setStartingBudgetTier] = useState<StartingBudgetTier>('medio');
  const [vacantTitlesStart, setVacantTitlesStart] = useState<boolean>(false);
  const [womensDivisionStart, setWomensDivisionStart] = useState<'auto' | 'abierta' | 'cerrada'>(
    'auto'
  );
  const [startingInfraTier, setStartingInfraTier] = useState<'local' | 'teatro'>('local');
  const [startingSponsorId, setStartingSponsorId] = useState<string>('');
  const [customGmProfile, setCustomGmProfile] = useState<GmProfile>(() =>
    createPresetPlayerGm({
      nationality: BRAND_PRESETS[0].country,
      accentColor: BRAND_PRESETS[0].primaryColor,
    })
  );

  const selectedGmPreset =
    PLAYER_GM_PRESETS.find((p) => p.presetId === selectedGmPresetId) ?? PLAYER_GM_PRESETS[0];
  const activeGmProfile: GmProfile =
    gmChoiceMode === 'preset' ? selectedGmPreset.profile : customGmProfile;
  const selectedQualityInfo =
    ROSTER_QUALITY_MODES.find((q) => q.id === rosterQuality) ?? ROSTER_QUALITY_MODES[1];
  const selectedOfficial =
    rankedCompanies.find((l) => l.id === selectedOfficialId) ?? rankedCompanies[0];

  const filteredCompanies = useMemo(() => {
    const base =
      countryFilter === 'ALL'
        ? rankedCompanies
        : rankedCompanies.filter((l) => l.country === countryFilter);
    return [...base].sort((a, b) => a.globalRank - b.globalRank);
  }, [countryFilter, rankedCompanies]);

  const effectiveBaseBudget =
    companyMode === 'oficial' && selectedOfficial
      ? selectedOfficial.budget
      : selectedQualityInfo.startingBudget;
  const effectiveStartingBudget = calculateStartingBudget(
    effectiveBaseBudget,
    startingBudgetTier
  );
  const difficultyEconomy = getDifficultyEconomyProfile(difficulty);
  const selectedBudgetInfo =
    STARTING_BUDGET_TIERS.find((t) => t.id === startingBudgetTier) ?? STARTING_BUDGET_TIERS[1];
  const officialStats = useMemo(
    () => computeOfficialCompanyStats(selectedOfficial),
    [selectedOfficial]
  );

  const handleSelectPreset = (preset: (typeof BRAND_PRESETS)[number]) => {
    soundEngine.playClick();
    setBrandName(preset.name);
    setCountry(preset.country);
    setCity(preset.city);
    setFocus(preset.focus);
    setPrimaryColor(preset.primaryColor);
    setBrandMotto(preset.tagline);
  };

  const handleSelectCountry = (cKey: CountryCode) => {
    soundEngine.playClick();
    setCountry(cKey);
    setCity(COUNTRIES[cKey].cities[0]);
  };

  const handleSelectQuality = (qId: RosterQualityStart) => {
    soundEngine.playClick();
    setRosterQuality(qId);
    if (qId === 'novato') setDifficulty('dificil');
    else if (qId === 'equilibrado') setDifficulty('normal');
    else setDifficulty('accesible');
  };

  const inferFocus = (philosophy: string): BrandFocus =>
    philosophy === 'Espectáculo y Ratings' || philosophy === 'Hegemonía Global'
      ? 'espectaculo'
      : philosophy === 'Caos Hardcore'
      ? 'caos'
      : 'tecnica';

  const customShortCode = (() => {
    const trimmed = brandName.trim() || 'LS';
    const words = trimmed.split(/\s+/);
    return words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : trimmed.slice(0, 2).toUpperCase();
  })();

  const launchCareerNow = () => {
    soundEngine.playRingBell(false);
    const finalGm: GmProfile = {
      ...activeGmProfile,
      id: activeGmProfile.id === 'gm_player' ? 'gm_player' : activeGmProfile.id,
      name: activeGmProfile.name.trim() || 'Renato Montes',
      alias: activeGmProfile.alias.trim() || 'El Arquitecto del Ring',
    };
    const trimmedMotto = brandMotto.trim();

    if (companyMode === 'oficial' && selectedOfficial) {
      onStartNew({
        name: selectedOfficial.name,
        shortCode: selectedOfficial.shortCode,
        country: selectedOfficial.country,
        city: selectedOfficial.city,
        focus: inferFocus(selectedOfficial.philosophy),
        primaryColor: selectedOfficial.accentColor,
        campaignLength,
        rosterQuality: 'equilibrado',
        difficulty,
        startingBudgetTier,
        managedCompanyId: selectedOfficial.id,
        vacantTitlesStart,
        motto: mottoCustomEdited ? trimmedMotto || undefined : undefined,
        womensDivisionStart,
        startingInfraTier,
        startingSponsorId: startingSponsorId || undefined,
        startScenarioId: selectedScenarioId ?? undefined,
        gm: finalGm,
      });
      return;
    }

    onStartNew({
      name: brandName.trim() || 'Lucha Suprema',
      shortCode: customShortCode,
      country,
      city,
      focus,
      primaryColor,
      campaignLength,
      rosterQuality,
      difficulty,
      startingBudgetTier,
      vacantTitlesStart,
      motto: trimmedMotto || undefined,
      womensDivisionStart,
      startingInfraTier,
      startingSponsorId: startingSponsorId || undefined,
      // Custom creation mode NEVER attaches a takeover scenario.
      startScenarioId: undefined,
      gm: finalGm,
    });
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isFormField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (event.key === 'Escape') {
        if (entryView === 'menu' || isFormField) return;
        event.preventDefault();
        soundEngine.playClick();
        if (entryView === 'perfil') setEntryView('empresas');
        else if (entryView === 'intro') setEntryView(companyMode === 'oficial' ? 'perfil' : 'wizard');
        else if (entryView === 'wizard') setEntryView(wizardReturnView);
        else setEntryView('menu');
        return;
      }

      if (
        entryView === 'menu' &&
        (event.key === 'Enter' || event.key === ' ') &&
        !isFormField &&
        target?.tagName !== 'BUTTON' &&
        target?.tagName !== 'A'
      ) {
        event.preventDefault();
        if (hasSavedCareer) {
          soundEngine.playRingBell(false);
          onContinue();
        } else {
          soundEngine.playClick();
          setRootMenu('nueva');
          setCompanyMode('oficial');
          setSetupStep('empresa');
          setWizardReturnView('menu');
          setEntryView('wizard');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entryView, companyMode, wizardReturnView, hasSavedCareer, onContinue]);

  const handleQuickStart = () => {
    soundEngine.playRingBell(false);
    const comp = selectedOfficial ?? rankedCompanies[4] ?? rankedCompanies[0];
    onStartNew({
      name: comp.name,
      shortCode: comp.shortCode,
      country: comp.country,
      city: comp.city,
      focus: inferFocus(comp.philosophy),
      primaryColor: comp.accentColor,
      campaignLength: 0,
      rosterQuality: 'equilibrado',
      difficulty: 'normal',
      startingBudgetTier: 'medio',
      managedCompanyId: comp.id,
      vacantTitlesStart: false,
      womensDivisionStart: 'auto',
      startingInfraTier: 'local',
      gm: { ...selectedGmPreset.profile },
    });
  };

  const activeExtrasSummary = [
    womensDivisionStart !== 'auto'
      ? `Femenil: ${womensDivisionStart === 'abierta' ? 'Abierta' : 'Cerrada'}`
      : null,
    startingInfraTier === 'teatro' ? 'Teatro + TV Cable' : null,
    startingSponsorId
      ? SPONSOR_BRANDS.find((s) => s.id === startingSponsorId)?.name ?? null
      : null,
  ].filter(Boolean) as string[];

  const activeBriefing = useMemo(() => {
    if (companyMode === 'oficial' && selectedOfficial) {
      return getPromotionBriefing(selectedOfficial);
    }
    const philosophyLabel =
      focus === 'espectaculo'
        ? 'Espectáculo y Ratings'
        : focus === 'caos'
        ? 'Caos Hardcore'
        : 'Catch Clásico';
    return getCustomCompanyBriefing({
      name: brandName.trim() || 'Nueva Promotora',
      city,
      country,
      philosophy: philosophyLabel,
      startingBudget: effectiveStartingBudget,
      difficulty,
    });
  }, [companyMode, selectedOfficial, focus, brandName, city, country, effectiveStartingBudget, difficulty]);

  if (entryView === 'menu') {
    return (
      <MainMenuHub
        hasSavedCareer={hasSavedCareer}
        latestSlot={saveSlots[0] ?? null}
        savedSnapshot={savedSnapshot}
        savedSlotsCount={savedSlotsCount}
        soundEnabled={menuSoundEnabled}
        onToggleSound={() =>
          setMenuSoundEnabled((prev) => {
            const next = !prev;
            soundEngine.setEnabled(next);
            return next;
          })
        }
        onContinue={onContinue}
        onNewCareer={() => {
          setRootMenu('nueva');
          setCompanyMode('oficial');
          setSetupStep('empresa');
          setWizardReturnView('menu');
          setEntryView('wizard');
        }}
        onOpenLoad={() => setEntryView('cargar')}
        onOpenUniverse={() => {
          setRootMenu('nueva');
          setCompanyMode('oficial');
          setSetupStep('empresa');
          setWizardReturnView('menu');
          setEntryView('wizard');
        }}
        onOpenHistory={() => setEntryView('estadisticas')}
        onOpenSettings={() => onOpenSettings?.()}
      />
    );
  }

  if (entryView === 'empresas') {
    return (
      <CompanySelectionScreen
        companies={rankedCompanies}
        onBack={() => setEntryView('menu')}
        onSelectCompany={(company) => {
          setCompanyMode('oficial');
          setSelectedOfficialId(company.id);
          setEntryView('perfil');
        }}
        onCreateCustomCompany={() => {
          setCompanyMode('propia');
          setRootMenu('nueva');
          setSetupStep('empresa');
          setWizardReturnView('empresas');
          setEntryView('wizard');
        }}
      />
    );
  }

  if (entryView === 'perfil' && selectedOfficial) {
    return (
      <PromotionProfileScreen
        company={selectedOfficial}
        onBack={() => setEntryView('empresas')}
        onTakeControl={() => {
          setCompanyMode('oficial');
          setEntryView('intro');
        }}
      />
    );
  }

  if (entryView === 'intro') {
    return (
      <CareerIntroScreen
        companyId={companyMode === 'oficial' ? selectedOfficial?.id : undefined}
        companyName={
          companyMode === 'oficial' && selectedOfficial
            ? selectedOfficial.name
            : brandName.trim() || 'Nueva Promotora'
        }
        shortCode={
          companyMode === 'oficial' && selectedOfficial ? selectedOfficial.shortCode : customShortCode
        }
        country={companyMode === 'oficial' && selectedOfficial ? selectedOfficial.country : country}
        city={companyMode === 'oficial' && selectedOfficial ? selectedOfficial.city : city}
        accentColor={
          companyMode === 'oficial' && selectedOfficial ? selectedOfficial.accentColor : primaryColor
        }
        rosterCount={
          companyMode === 'oficial' && selectedOfficial ? selectedOfficial.roster.length : 16
        }
        championshipsCount={
          companyMode === 'oficial' && selectedOfficial
            ? selectedOfficial.championships.length
            : womensDivisionStart === 'cerrada'
            ? 3
            : 4
        }
        startingBudget={effectiveStartingBudget}
        difficulty={difficulty}
        campaignLength={campaignLength}
        briefing={activeBriefing}
        gm={activeGmProfile}
        onBack={() => setEntryView(companyMode === 'oficial' ? 'perfil' : 'wizard')}
        onEditGmAndRules={() => {
          setRootMenu('nueva');
          setSetupStep('gm');
          setWizardReturnView('intro');
          setEntryView('wizard');
        }}
        onStartCareer={launchCareerNow}
      />
    );
  }

  if (entryView === 'cargar') {
    return (
      <LoadCareerScreen
        slots={saveSlots}
        onBack={() => setEntryView('menu')}
        onNewCareer={() => {
          setRootMenu('nueva');
          setCompanyMode('oficial');
          setSetupStep('empresa');
          setWizardReturnView('menu');
          setEntryView('wizard');
        }}
        onLoadSlot={(slotId) => {
          if (onLoadSlot) onLoadSlot(slotId);
          else onContinue();
        }}
        onDuplicateSlot={onDuplicateSlot}
        onDeleteSlot={onDeleteSlot}
        onOpenHistory={() => setEntryView('estadisticas')}
        onOpenAdvancedManager={onOpenSavedGames}
      />
    );
  }

  if (entryView === 'universo') {
    return (
      <UniverseSelectScreen
        companies={rankedCompanies}
        difficulty={difficulty}
        startingBudgetTier={startingBudgetTier}
        campaignLength={campaignLength}
        vacantTitlesStart={vacantTitlesStart}
        womensDivisionStart={womensDivisionStart}
        startingInfraTier={startingInfraTier}
        onChangeDifficulty={setDifficulty}
        onChangeBudgetTier={setStartingBudgetTier}
        onChangeCampaignLength={setCampaignLength}
        onChangeVacantTitles={setVacantTitlesStart}
        onChangeWomensDivision={setWomensDivisionStart}
        onChangeInfraTier={setStartingInfraTier}
        onBack={() => setEntryView('menu')}
        onProceedToCompanies={() => {
          setCompanyMode('oficial');
          setEntryView('empresas');
        }}
      />
    );
  }

  if (entryView === 'estadisticas') {
    return (
      <HistoryStatsScreen
        slots={saveSlots}
        savedSnapshot={savedSnapshot}
        onBack={() => setEntryView('cargar')}
        onNewCareer={() => {
          setRootMenu('nueva');
          setCompanyMode('oficial');
          setSetupStep('empresa');
          setWizardReturnView('menu');
          setEntryView('wizard');
        }}
        onLoadSlot={(slotId) => {
          if (onLoadSlot) onLoadSlot(slotId);
          else onContinue();
        }}
      />
    );
  }

  return (
    <WizardView
      rootMenu={rootMenu}
      wizardReturnView={wizardReturnView}
      hasSavedCareer={hasSavedCareer}
      savedSlotsCount={savedSlotsCount}
      saveSlots={saveSlots}
      savedBrandName={savedBrandName}
      savedWeek={savedWeek}
      companyMode={companyMode}
      selectedScenarioId={companyMode === 'oficial' ? selectedScenarioId : null}
      setupStep={setupStep}
      countryFilter={countryFilter}
      filteredCompanies={filteredCompanies}
      selectedOfficialId={selectedOfficialId}
      selectedOfficial={selectedOfficial}
      officialStats={officialStats}
      brandName={brandName}
      brandMotto={brandMotto}
      mottoCustomEdited={mottoCustomEdited}
      customShortCode={customShortCode}
      country={country}
      city={city}
      focus={focus}
      primaryColor={primaryColor}
      rosterQuality={rosterQuality}
      selectedQualityInfo={selectedQualityInfo}
      gmChoiceMode={gmChoiceMode}
      selectedGmPreset={selectedGmPreset}
      customGmProfile={customGmProfile}
      activeGmProfile={activeGmProfile}
      activeExtrasSummary={activeExtrasSummary}
      difficulty={difficulty}
      difficultyEconomy={difficultyEconomy}
      startingBudgetTier={startingBudgetTier}
      effectiveStartingBudget={effectiveStartingBudget}
      selectedBudgetInfo={selectedBudgetInfo}
      campaignLength={campaignLength}
      vacantTitlesStart={vacantTitlesStart}
      showAdvancedExtras={showAdvancedExtras}
      womensDivisionStart={womensDivisionStart}
      startingInfraTier={startingInfraTier}
      startingSponsorId={startingSponsorId}
      onSetRootMenu={setRootMenu}
      onBackFromWizard={() => setEntryView(wizardReturnView)}
      onOpenIntro={() => setEntryView('intro')}
      onOpenSettings={onOpenSettings}
      onQuickStart={handleQuickStart}
      onContinue={onContinue}
      onLoadSlot={onLoadSlot}
      onOpenSavedGames={onOpenSavedGames}
      onLaunchCareer={launchCareerNow}
      onChangeCompanyMode={(mode) => {
        setCompanyMode(mode);
        setSetupStep('empresa');
        // Complete functional separation: switching modes always resets takeover scenario state.
        if (mode === 'propia') {
          setSelectedScenarioId(null);
          setVacantTitlesStart(false);
          setStartingBudgetTier('medio');
          setDifficulty('normal');
          setCampaignLength(0);
          setWomensDivisionStart('auto');
          setStartingInfraTier('local');
        }
      }}
      onSelectScenario={setSelectedScenarioId}
      onChangeSetupStep={setSetupStep}
      onChangeCountryFilter={setCountryFilter}
      onSelectOfficial={setSelectedOfficialId}
      onSelectPreset={handleSelectPreset}
      onChangeBrandName={setBrandName}
      onChangePrimaryColor={setPrimaryColor}
      onSelectCountry={handleSelectCountry}
      onChangeCity={setCity}
      onSelectQuality={handleSelectQuality}
      onChangeFocus={setFocus}
      onChangeGmChoiceMode={setGmChoiceMode}
      onSelectGmPresetId={setSelectedGmPresetId}
      onChangeCustomGm={setCustomGmProfile}
      onChangeDifficulty={setDifficulty}
      onChangeStartingBudgetTier={setStartingBudgetTier}
      onChangeCampaignLength={setCampaignLength}
      onChangeVacantTitlesStart={setVacantTitlesStart}
      onToggleAdvancedExtras={() => setShowAdvancedExtras((v) => !v)}
      onChangeMotto={(motto, edited) => {
        setBrandMotto(motto);
        setMottoCustomEdited(edited);
      }}
      onChangeWomensDivisionStart={setWomensDivisionStart}
      onChangeStartingInfraTier={setStartingInfraTier}
      onChangeStartingSponsorId={setStartingSponsorId}
    />
  );
};
