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
import { MagneticButton } from '../ui';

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
      <header className="relative z-10 w-full max-w-[1440px] mx-auto pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] sm:px-8 lg:px-12 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-[max(1.25rem,env(safe-area-inset-top))] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-[#E5A93C]/55 bg-[#07090D]/95 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_0_20px_-6px_rgba(229,169,60,0.45)]">
            <img
              src={assetUrl('/src/assets/branding/ringvora_gm_emblem.webp')}
              alt=""
              aria-hidden="true"
              className="w-9 h-9 sm:w-10 sm:h-10 object-cover"
            />
          </div>
          <div className="flex flex-col leading-none min-w-0">
            <span className="font-display font-extrabold text-lg sm:text-2xl tracking-[0.08em] uppercase text-white whitespace-nowrap shrink-0">
              RINGVORA <span className="text-[#E5A93C]">GM</span>
            </span>
            <span className="text-xs uppercase tracking-[0.16em] text-slate-400 font-semibold whitespace-nowrap">
              ROMVORA STUDIOS
            </span>
          </div>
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
            aria-label="Ajustes"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#0B0E14]/80 hover:bg-[#141923] border border-white/15 hover:border-[#E5A93C]/50 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-200 hover:text-[#E5A93C]" />
          </button>
        </div>
      </header>

      {/* Center Focal Area — 2-column horizontal game hub in landscape phone/APK, left-focused column on desktop */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] sm:px-8 lg:px-12 py-3 sm:py-8 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col justify-center">
        <div className="w-full max-w-lg sm:max-w-none lg:max-w-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 items-center gap-5 sm:gap-8 lg:gap-6 animate-fade-up">
          <div className="space-y-2.5 sm:space-y-3">
            <div className="text-xs sm:text-sm font-bold uppercase tracking-[0.22em] text-[#E5A93C]">
              Wrestling Promotion Simulator
            </div>
            <h1
              className="font-display font-extrabold text-[clamp(2.8rem,7.5vw,5.4rem)] leading-[0.92] tracking-[-0.02em] uppercase text-white"
              style={{ textWrap: 'balance' }}
            >
              RINGVORA <span className="text-[#E5A93C]">GM</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-200/95 font-medium leading-relaxed max-w-md">
              Build your wrestling empire.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:gap-3 w-full max-w-md sm:ml-auto lg:ml-0">
            {hasSavedCareer && continueBrand && (
              <MagneticButton
                type="button"
                strength={5}
                data-start="true"
                data-testid="menu-continue-btn"
                onClick={() => {
                  soundEngine.playRingBell(false);
                  onContinue();
                }}
                innerClassName="w-full gap-3 sm:gap-4 text-left"
                className="w-full min-h-[60px] sm:min-h-[68px] p-3 sm:p-4 rounded-2xl bg-gradient-to-b from-[#F0BA54] to-[#DCA034] hover:from-[#F6C86C] hover:to-[#E5A93C] text-[#07090D] flex items-center cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_16px_42px_rgba(229,169,60,0.28)]"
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
                  <div className="font-display font-extrabold text-lg sm:text-xl uppercase tracking-[0.04em] leading-none flex items-center gap-2">
                    <Play className="w-4 h-4 fill-current shrink-0" />
                    <span>Continuar</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#07090D]/80 truncate">
                    {continueBrand} · {continueGm} · {formatSeasonWeek(continueWeek, continueSeason)}
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 shrink-0" />
              </MagneticButton>
            )}

            <MagneticButton
              type="button"
              strength={4}
              data-start={hasSavedCareer ? undefined : 'true'}
              data-testid="menu-new-career-btn"
              onClick={() => {
                soundEngine.playClick();
                onNewCareer();
              }}
              innerClassName="w-full justify-between gap-3"
              className={`w-full min-h-[48px] sm:min-h-[54px] px-5 sm:px-6 rounded-2xl font-display font-extrabold text-lg sm:text-xl uppercase tracking-[0.05em] flex items-center transition-colors cursor-pointer ${
                hasSavedCareer
                  ? 'bg-[#141923]/92 hover:bg-[#1C2332] border border-white/20 hover:border-[#E5A93C]/65 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                  : 'bg-gradient-to-b from-[#F0BA54] to-[#DCA034] hover:from-[#F6C86C] hover:to-[#E5A93C] text-[#07090D] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_16px_42px_rgba(229,169,60,0.28)]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Plus className={`w-5 h-5 shrink-0 ${hasSavedCareer ? 'text-[#E5A93C]' : ''}`} />
                Nueva Partida
              </span>
              <ArrowRight className="w-5 h-5 shrink-0" />
            </MagneticButton>

            <button
              type="button"
              data-testid="menu-load-career-btn"
              onClick={() => {
                soundEngine.playClick();
                onOpenLoad();
              }}
              className="w-full min-h-[48px] sm:min-h-[54px] px-5 sm:px-6 rounded-2xl bg-[#0D1118]/88 hover:bg-[#161D2A] border border-white/15 hover:border-[#E5A93C]/50 text-white font-display font-bold text-base sm:text-lg uppercase tracking-[0.05em] flex items-center justify-between gap-3 transition-colors cursor-pointer"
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

      <footer className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
        <div className="flex items-center opacity-85">
          <img
            src={assetUrl('/src/assets/branding/romvora_studios_mark.webp')}
            alt="ROMVORA STUDIOS"
            className="h-6 sm:h-7 w-auto object-contain"
          />
        </div>
      </footer>
    </div>
  );
};
