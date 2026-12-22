import React, { useEffect } from 'react';
import {
  ArrowRight,
  FolderOpen,
  Play,
  Plus,
  Settings,
  Volume2,
  VolumeX,
} from '../ui/icons';
import { formatSeasonWeek } from '../../data/promotionShowcase';
import { CareerState, SaveSlotMeta } from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { soundEngine } from '../../utils/audio';
import { CompanyLogo } from '../CompanyLogo';

export const ARENA_MAIN_BG = '/src/assets/images/arena_main_stage_gold_1797625557016.webp';
export const ARENA_TUNNEL_BG = '/src/assets/images/arena_tunnel_entrance_1797625559553.webp';

interface MainMenuHubProps {
  hasSavedCareer: boolean;
  latestSlot: SaveSlotMeta | null;
  savedSnapshot?: CareerState | null;
  savedSlotsCount: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onContinue: () => void;
  onNewCareer: () => void;
  onOpenLoad: () => void;
  onOpenUniverse?: () => void;
  onOpenHistory?: () => void;
  onOpenSettings: () => void;
}

/**
 * Clean broadcast-grade main menu (Phase 2.1).
 * ONLY 3 primary actions: CONTINUAR (when valid save exists), NUEVA PARTIDA, CARGAR PARTIDA.
 * Settings & Audio are discrete icon buttons in the corner. Zero clutter, zero tech indicators.
 */
export const MainMenuHub: React.FC<MainMenuHubProps> = ({
  hasSavedCareer,
  latestSlot,
  savedSnapshot,
  soundEnabled,
  onToggleSound,
  onContinue,
  onNewCareer,
  onOpenLoad,
  onOpenSettings,
}) => {
  const continueBrand = latestSlot?.brandName ?? savedSnapshot?.brand.name;
  const continueShortCode = latestSlot?.shortCode ?? savedSnapshot?.brand.shortCode ?? 'GM';
  const continueCompanyId = latestSlot?.managedCompanyId ?? savedSnapshot?.brand.managedCompanyId;
  const continueAccent = latestSlot?.primaryColor ?? savedSnapshot?.brand.primaryColor ?? '#E5A93C';
  const continueWeek = latestSlot?.week ?? savedSnapshot?.week ?? 1;
  const continueSeason = latestSlot?.season;
  const continueGm =
    latestSlot?.gmName ??
    savedSnapshot?.gm?.name ??
    savedSnapshot?.brand.gm?.name ??
    'General Manager';

  // Silent desktop Enter shortcut (no permanent hint text on screen)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && document.activeElement === document.body) {
        if (hasSavedCareer) onContinue();
        else onNewCareer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasSavedCareer, onContinue, onNewCareer]);

  return (
    <div
      data-screen="main-menu"
      className="relative min-h-screen min-h-dvh w-full bg-[#07090D] text-[#F1F5F9] overflow-x-clip flex flex-col justify-between"
    >
      {/* Cinematic Full-Bleed Arena Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <img
          src={assetUrl(ARENA_MAIN_BG)}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center animate-ken-burns opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07090D] via-[#07090D]/65 to-[#07090D]/50" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07090D]/90 via-[#07090D]/55 to-[#07090D]/30" />
        <div className="absolute inset-0 rs-arena-lights" />
        <div className="absolute inset-0 rs-grain-overlay opacity-20" />
      </div>

      {/* Minimal Corner Controls: Audio + Discrete Settings Icon */}
      <header className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-[max(1.25rem,env(safe-area-inset-top))] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg border border-[#E5A93C]/50 bg-[#0B0E14]/90 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src={assetUrl('/src/assets/images/brand_mark.png')}
              alt=""
              aria-hidden="true"
              className="w-7 h-7 object-contain"
            />
          </div>
          <span className="font-display font-extrabold text-xl sm:text-2xl tracking-[0.08em] uppercase text-white whitespace-nowrap shrink-0">
            RingSide <span className="text-[#E5A93C]">GM</span>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleSound();
            }}
            aria-label={soundEnabled ? 'Silenciar audio' : 'Activar audio'}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#0B0E14]/80 hover:bg-[#141923] border border-white/15 hover:border-[#E5A93C]/50 flex items-center justify-center transition-colors cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#E5A93C]" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenSettings();
            }}
            aria-label="Configuración"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#0B0E14]/80 hover:bg-[#141923] border border-white/15 hover:border-[#E5A93C]/50 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-200 hover:text-[#E5A93C]" />
          </button>
        </div>
      </header>

      {/* Center / Left Focal Column — Strictly 3 Actions */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-6 sm:py-10 pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col justify-center">
        <div className="max-w-lg w-full space-y-6 animate-fade-up">
          <div className="space-y-2.5">
            <h1
              className="font-display font-extrabold text-[clamp(2.8rem,7vw,5.2rem)] leading-[0.94] tracking-[-0.02em] uppercase text-white"
              style={{ textWrap: 'balance' }}
            >
              RingSide <span className="text-[#E5A93C]">GM</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300/95 leading-relaxed max-w-md">
              Dirige tu promotora. Construye rivalidades. Conquista el cuadrilátero.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {hasSavedCareer && continueBrand && (
              <button
                type="button"
                data-start="true"
                data-testid="menu-continue-btn"
                onClick={() => {
                  soundEngine.playRingBell(false);
                  onContinue();
                }}
                className="w-full min-h-[72px] p-4 rounded-2xl bg-[#E5A93C] hover:bg-[#f0b94f] text-[#07090D] flex items-center gap-4 text-left transition-transform active:scale-[0.99] cursor-pointer shadow-[0_16px_42px_rgba(229,169,60,0.28)]"
              >
                <div className="shrink-0 rounded-xl bg-[#07090D]/15 p-1">
                  <CompanyLogo
                    companyId={continueCompanyId}
                    shortCode={continueShortCode}
                    accentColor={continueAccent}
                    name={continueBrand}
                    size="sm"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display font-extrabold text-xl uppercase tracking-[0.04em] leading-none flex items-center gap-2">
                    <Play className="w-4 h-4 fill-current shrink-0" />
                    <span>Continuar</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#07090D]/80 truncate">
                    {continueBrand} · {continueGm} · {formatSeasonWeek(continueWeek, continueSeason)}
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 shrink-0" />
              </button>
            )}

            <button
              type="button"
              data-start={hasSavedCareer ? undefined : 'true'}
              data-testid="menu-new-career-btn"
              onClick={() => {
                soundEngine.playClick();
                onNewCareer();
              }}
              className={`w-full min-h-[58px] px-6 rounded-2xl font-display font-extrabold text-xl uppercase tracking-[0.05em] flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                hasSavedCareer
                  ? 'bg-[#141923]/92 hover:bg-[#1C2332] border border-white/20 hover:border-[#E5A93C]/65 text-white'
                  : 'bg-[#E5A93C] hover:bg-[#f0b94f] text-[#07090D] shadow-[0_16px_42px_rgba(229,169,60,0.28)]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Plus className={`w-5 h-5 shrink-0 ${hasSavedCareer ? 'text-[#E5A93C]' : ''}`} />
                Nueva Partida
              </span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </button>

            <button
              type="button"
              data-testid="menu-load-career-btn"
              onClick={() => {
                soundEngine.playClick();
                onOpenLoad();
              }}
              className="w-full min-h-[58px] px-6 rounded-2xl bg-[#0D1118]/88 hover:bg-[#161D2A] border border-white/15 hover:border-[#E5A93C]/50 text-white font-display font-bold text-lg uppercase tracking-[0.05em] flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <FolderOpen className="w-5 h-5 text-[#E5A93C] shrink-0" />
                Cargar Partida
              </span>
              <ArrowRight className="w-5 h-5 text-slate-400 shrink-0" />
            </button>
          </div>
        </div>
      </main>

      <div className="h-4" aria-hidden="true" />
    </div>
  );
};
