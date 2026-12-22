import React from 'react';
import {
  ArrowRight,
  BarChart3,
  FolderOpen,
  Globe,
  Play,
  Plus,
  Settings,
  Volume2,
  VolumeX,
} from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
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
  onOpenUniverse: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
}

export const MainMenuHub: React.FC<MainMenuHubProps> = ({
  hasSavedCareer,
  latestSlot,
  savedSnapshot,
  savedSlotsCount,
  soundEnabled,
  onToggleSound,
  onContinue,
  onNewCareer,
  onOpenLoad,
  onOpenUniverse,
  onOpenHistory,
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
  const continueBudget = latestSlot?.budget ?? savedSnapshot?.budget ?? 0;
  const continueFans = latestSlot?.fans ?? savedSnapshot?.fans ?? 0;
  const continueCountry = latestSlot?.country ?? savedSnapshot?.brand.country;
  const continueCountryLabel = continueCountry ? COUNTRIES[continueCountry].name : '';
  const continueDate = latestSlot
    ? new Date(latestSlot.updatedAt).toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '';

  const secondaryTiles = [
    {
      id: 'load',
      label: 'Cargar partida',
      subtitle:
        savedSlotsCount > 0
          ? `${savedSlotsCount} ${savedSlotsCount === 1 ? 'carrera guardada' : 'carreras guardadas'}`
          : 'Sin partidas registradas',
      icon: FolderOpen,
      onClick: onOpenLoad,
    },
    {
      id: 'universe',
      label: 'Seleccionar universo',
      subtitle: 'Reglas, títulos y formato inicial',
      icon: Globe,
      onClick: onOpenUniverse,
    },
    {
      id: 'history',
      label: 'Historial y estadísticas',
      subtitle: 'Récords, audiencias y trayectoria',
      icon: BarChart3,
      onClick: onOpenHistory,
    },
    {
      id: 'settings',
      label: 'Configuración',
      subtitle: 'Audio, accesibilidad y respaldos',
      icon: Settings,
      onClick: onOpenSettings,
    },
  ];

  return (
    <div className="relative min-h-screen w-full bg-[#07090D] text-[#F1F5F9] overflow-x-clip flex flex-col justify-between">
      {/* Full-Bleed Cinematic Arena Stage */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <img
          src={assetUrl(ARENA_MAIN_BG)}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center animate-ken-burns opacity-75"
        />
        {/* Measured Broadcast Contrast Scrims (calm dark negative space on left third) */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#07090D]/95 via-[#07090D]/75 to-[#07090D]/28" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07090D] via-transparent to-[#07090D]/60" />
        <div className="absolute inset-0 rs-arena-lights" />
        <div className="absolute inset-0 rs-grain-overlay opacity-25" />
        <div
          className="absolute inset-x-0 top-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(229,169,60,0.55) 35%, rgba(229,169,60,0.12) 100%)',
          }}
        />
      </div>

      {/* Minimal Top Bar: Wordmark + Sound Toggle */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-5 sm:pt-7 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-md border border-[#E5A93C]/50 bg-[#0B0E14]/90 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src={assetUrl('/src/assets/images/brand_mark.png')}
              alt=""
              aria-hidden="true"
              className="w-6 h-6 object-contain"
            />
          </div>
          <span className="font-display font-extrabold text-xl sm:text-2xl tracking-[0.06em] uppercase text-white whitespace-nowrap shrink-0">
            RingSide <span className="text-[#E5A93C]">GM</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onToggleSound();
          }}
          aria-label={soundEnabled ? 'Silenciar audio' : 'Activar audio'}
          className="min-h-[40px] px-3.5 rounded-lg bg-[#0B0E14]/80 hover:bg-[#141923] border border-white/15 hover:border-[#E5A93C]/50 text-xs font-medium text-slate-200 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-[#E5A93C]" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-400" />
          )}
          <span className="hidden sm:inline">{soundEnabled ? 'Audio activo' : 'Silencio'}</span>
        </button>
      </div>

      {/* Main Broadcast Stage Content */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8 sm:py-10 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end">
          {/* Left Focal Column: Title Emblem + Primary Actions */}
          <section className="lg:col-span-6 space-y-7 animate-fade-up">
            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#E5A93C]">
                Edición Dirección Ejecutiva · 11 Promotoras
              </p>
              <h1
                className="font-display font-extrabold text-[clamp(3rem,6.6vw,5.4rem)] leading-[0.98] sm:leading-[0.93] tracking-[-0.015em] uppercase text-white"
                style={{ textWrap: 'balance' }}
              >
                Domina el <span className="text-[#E5A93C]">cuadrilátero</span>
              </h1>
              <p className="text-sm sm:text-base text-slate-300/95 max-w-xl leading-relaxed">
                Asume la dirección general de una potencia histórica o construye tu propia promotora. Negocia contratos, arma carteleras estelares y conquista la industria mundial.
              </p>
            </div>

            {/* Primary CTA Stack */}
            <div className="flex flex-col sm:flex-row gap-3 sm:max-w-xl">
              {hasSavedCareer ? (
                <>
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => {
                      soundEngine.playRingBell(false);
                      onContinue();
                    }}
                    className="flex-1 min-h-[56px] px-6 rounded-xl bg-[#E5A93C] hover:bg-[#f0b94f] text-[#07090D] font-display font-extrabold text-xl uppercase tracking-[0.04em] flex items-center justify-between gap-3 transition-transform active:scale-[0.99] cursor-pointer shadow-[0_14px_38px_rgba(229,169,60,0.22)]"
                  >
                    <span className="flex items-center gap-2.5 whitespace-nowrap">
                      <Play className="w-5 h-5 fill-current shrink-0" />
                      Continuar carrera
                    </span>
                    <ArrowRight className="w-5 h-5 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onNewCareer();
                    }}
                    className="sm:flex-none min-h-[56px] px-6 rounded-xl bg-[#141923]/90 hover:bg-[#1C2332] border border-white/20 hover:border-[#E5A93C]/60 text-white font-display font-bold text-lg uppercase tracking-[0.05em] flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#E5A93C]" />
                    Nueva carrera
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => {
                      soundEngine.playClick();
                      onNewCareer();
                    }}
                    className="flex-1 min-h-[56px] px-6 rounded-xl bg-[#E5A93C] hover:bg-[#f0b94f] text-[#07090D] font-display font-extrabold text-xl uppercase tracking-[0.04em] flex items-center justify-between gap-3 transition-transform active:scale-[0.99] cursor-pointer shadow-[0_14px_38px_rgba(229,169,60,0.22)]"
                  >
                    <span className="flex items-center gap-2.5 whitespace-nowrap">
                      <Plus className="w-5 h-5 shrink-0" />
                      Nueva carrera
                    </span>
                    <ArrowRight className="w-5 h-5 shrink-0" />
                  </button>
                  <button
                    type="button"
                    disabled
                    className="sm:flex-none min-h-[56px] px-6 rounded-xl bg-[#141923]/50 border border-white/10 text-slate-500 font-display font-bold text-lg uppercase tracking-[0.05em] flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-not-allowed"
                  >
                    <Play className="w-4 h-4 shrink-0" />
                    Continuar carrera
                  </button>
                </>
              )}
            </div>

            {/* Active Career Spotlight Card (only when a save exists) */}
            {hasSavedCareer && continueBrand && (
              <div className="sm:max-w-xl rounded-xl bg-[#0D1118]/88 border border-white/12 p-4 flex items-center gap-4">
                <CompanyLogo
                  companyId={continueCompanyId}
                  shortCode={continueShortCode}
                  accentColor={continueAccent}
                  name={continueBrand}
                  size="md"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[#E5A93C] uppercase tracking-[0.08em]">
                    <span className="whitespace-nowrap">Carrera activa</span>
                    <span aria-hidden="true" className="hidden sm:inline">·</span>
                    <span className="font-mono-tabular whitespace-nowrap">
                      {formatSeasonWeek(continueWeek, continueSeason)}
                    </span>
                  </div>
                  <div className="font-display font-extrabold text-xl leading-none text-white truncate">
                    {continueBrand}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-300 tabular-nums">
                    <span>GM: {continueGm}</span>
                    {continueCountryLabel && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span>{continueCountryLabel}</span>
                      </>
                    )}
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-emerald-400">
                      ${Math.round(continueBudget).toLocaleString('es-ES')}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>{Math.round(continueFans / 1000)}k fans</span>
                    {continueDate && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-400">{continueDate}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Right Column: Large Sports Broadcast Menu Tiles (2x2) */}
          <section
            aria-label="Opciones del menú principal"
            className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-panel-in"
          >
            {secondaryTiles.map((tile, idx) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    tile.onClick();
                  }}
                  className="group relative min-h-[116px] sm:min-h-[132px] p-5 rounded-xl bg-[#0D1118]/86 hover:bg-[#141B27]/95 border border-white/12 hover:border-[#E5A93C]/65 text-left flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3 w-full">
                    <span className="w-10 h-10 rounded-lg bg-[#161D29] group-hover:bg-[#E5A93C]/15 border border-white/10 group-hover:border-[#E5A93C]/40 flex items-center justify-center transition-colors shrink-0">
                      <Icon className="w-5 h-5 text-[#E5A93C]" />
                    </span>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-500 group-hover:text-[#E5A93C] transition-colors">
                      0{idx + 1}
                    </span>
                  </div>
                  <div className="space-y-1 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-extrabold text-xl uppercase tracking-[0.03em] text-white group-hover:text-[#F5C663] transition-colors">
                        {tile.label}
                      </span>
                      <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#E5A93C] group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </div>
                    <p className="text-xs text-slate-400 leading-snug">
                      {tile.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </section>
        </div>
      </main>

      {/* Quiet Bottom Control Hint Strip */}
      <footer className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>Enter Continuar o iniciar</span>
          <span aria-hidden="true">·</span>
          <span>11 promotoras oficiales</span>
          <span aria-hidden="true">·</span>
          <span>5 países y regiones</span>
          <span aria-hidden="true">·</span>
          <span>Guardado local persistente</span>
        </div>
        <span className="font-mono-tabular text-slate-500">RingSide GM</span>
      </footer>
    </div>
  );
};
