import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Copy,
  FolderOpen,
  Play,
  Plus,
  Trash2,
  Trophy,
  Users,
  Wallet,
} from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { formatSeasonWeek } from '../../data/promotionShowcase';
import { SaveSlotMeta } from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { soundEngine } from '../../utils/audio';
import { CompanyLogo } from '../CompanyLogo';
import { ARENA_MAIN_BG } from './MainMenuHub';

interface LoadCareerScreenProps {
  slots: SaveSlotMeta[];
  onBack: () => void;
  onNewCareer: () => void;
  onLoadSlot: (slotId: string) => void;
  onDuplicateSlot?: (slotId: string) => void;
  onDeleteSlot?: (slotId: string) => void;
  onOpenHistory?: () => void;
  onOpenAdvancedManager: () => void;
}

export const LoadCareerScreen: React.FC<LoadCareerScreenProps> = ({
  slots,
  onBack,
  onNewCareer,
  onLoadSlot,
  onDuplicateSlot,
  onDeleteSlot,
  onOpenHistory,
  onOpenAdvancedManager,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <div className="relative min-h-screen w-full bg-[#07090D] text-[#F1F5F9] overflow-x-clip flex flex-col">
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <img
          src={assetUrl(ARENA_MAIN_BG)}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07090D]/90 via-[#07090D]/92 to-[#07090D]" />
      </div>

      {/* Top Navigation */}
      <header className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-5 pb-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onBack();
            }}
            className="min-h-[44px] px-3.5 rounded-lg bg-[#141923] hover:bg-[#1C2332] border border-white/15 hover:border-[#E5A93C]/50 text-xs font-semibold text-white flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#E5A93C]" />
            Menú principal
          </button>
          <div className="min-w-0">
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-[0.04em] text-white leading-none truncate">
              Cargar partida
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Continúa, duplica o elimina carreras guardadas y revisa tu archivo histórico
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenHistory && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenHistory();
              }}
              className="min-h-[44px] px-3.5 rounded-lg bg-[#141923] hover:bg-[#1C2332] border border-white/15 text-xs font-semibold text-slate-200 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-[#E5A93C]" />
              Archivo de carreras
            </button>
          )}
          {slots.length > 0 && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenAdvancedManager();
              }}
              className="min-h-[44px] px-3.5 rounded-lg bg-[#141923] hover:bg-[#1C2332] border border-white/15 text-xs font-medium text-slate-200 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-4 h-4 text-[#E5A93C]" />
              Renombrar / Duplicar
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onNewCareer();
            }}
            className="min-h-[44px] px-4 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] text-[#07090D] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nueva carrera
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8 animate-fade-up">
        {slots.length === 0 ? (
          <div className="max-w-lg mx-auto my-12 p-8 rounded-2xl bg-[#0D1118]/90 border border-white/12 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#141923] border border-white/10 flex items-center justify-center mx-auto">
              <FolderOpen className="w-7 h-7 text-[#E5A93C]" />
            </div>
            <h2 className="font-display font-extrabold text-2xl uppercase tracking-wide text-white">
              Sin carreras guardadas
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Todavía no has iniciado ninguna carrera. Elige una de las 11 promotoras oficiales o funda tu propia empresa para empezar.
            </p>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onNewCareer();
              }}
              className="min-h-[48px] px-6 rounded-xl bg-[#E5A93C] hover:bg-[#f0b94f] text-[#07090D] font-display font-extrabold text-lg uppercase tracking-wide inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              Comenzar nueva carrera
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {slots.map((slot, index) => {
              const isLatest = index === 0;
              const isConfirmDelete = confirmDeleteId === slot.id;
              const countryInfo = COUNTRIES[slot.country];
              const savedDate = new Date(slot.updatedAt).toLocaleString('es-ES', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });
              const difficultyText =
                slot.difficulty === 'accesible'
                  ? 'Accesible'
                  : slot.difficulty === 'dificil'
                  ? 'Difícil'
                  : slot.difficulty === 'normal'
                  ? 'Normal'
                  : null;

              return (
                <article
                  key={slot.id}
                  className={`rounded-2xl bg-[#0D1118]/92 border transition-colors p-5 flex flex-col justify-between gap-5 ${
                    isLatest
                      ? 'border-[#E5A93C]/50'
                      : 'border-white/12 hover:border-white/25'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start gap-4 min-w-0">
                      <CompanyLogo
                        companyId={slot.managedCompanyId}
                        shortCode={slot.shortCode}
                        accentColor={slot.primaryColor}
                        name={slot.brandName}
                        size="lg"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold uppercase tracking-[0.08em]">
                          <span className={isLatest ? 'text-[#E5A93C]' : 'text-slate-400'}>
                            {isLatest ? 'Más reciente' : `Espacio ${index + 1}`}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="font-mono-tabular text-slate-300">
                            {formatSeasonWeek(slot.week, slot.season)}
                          </span>
                          {difficultyText && (
                            <>
                              <span aria-hidden="true" className="text-slate-600">·</span>
                              <span className="text-slate-400">{difficultyText}</span>
                            </>
                          )}
                          {slot.gameOverReason === 'completed' && (
                            <>
                              <span aria-hidden="true" className="text-slate-600">·</span>
                              <span className="text-emerald-400">Finalizada</span>
                            </>
                          )}
                          {slot.gameOverReason === 'bankrupt' && (
                            <>
                              <span aria-hidden="true" className="text-slate-600">·</span>
                              <span className="text-red-400">Bancarrota</span>
                            </>
                          )}
                        </div>
                        <h2 className="font-display font-extrabold text-2xl leading-tight text-white truncate">
                          {slot.brandName}
                        </h2>
                        <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>GM: {slot.gmName || 'Sin registro (partida previa)'}</span>
                          {slot.gmAlias && (
                            <>
                              <span aria-hidden="true" className="text-slate-600">·</span>
                              <span className="text-slate-400">&ldquo;{slot.gmAlias}&rdquo;</span>
                            </>
                          )}
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="text-slate-400">{countryInfo.name}</span>
                        </div>
                        {slot.name !== slot.brandName && (
                          <div className="text-xs text-slate-500 truncate">
                            Guardado: {slot.name}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/10 text-xs tabular-nums">
                      <div>
                        <div className="text-xs text-slate-400 flex items-center gap-1">
                          <Wallet className="w-3 h-3 text-emerald-400 shrink-0" />
                          Presupuesto
                        </div>
                        <div
                          className={`font-mono-tabular font-bold text-sm mt-0.5 ${
                            slot.budget < 0 ? 'text-red-400' : 'text-emerald-400'
                          }`}
                        >
                          ${Math.round(slot.budget).toLocaleString('es-ES')}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400 flex items-center gap-1">
                          <Users className="w-3 h-3 text-sky-400 shrink-0" />
                          Aficionados
                        </div>
                        <div className="font-mono-tabular font-bold text-sm text-white mt-0.5">
                          {Math.round(slot.fans).toLocaleString('es-ES')}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400 flex items-center gap-1">
                          <Trophy className="w-3 h-3 text-[#E5A93C] shrink-0" />
                          Prestigio
                        </div>
                        <div className="font-mono-tabular font-bold text-sm text-[#E5A93C] mt-0.5">
                          {slot.prestige}/100
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                          Roster
                        </div>
                        <div className="font-mono-tabular font-bold text-sm text-white mt-0.5">
                          {slot.rosterCount} luch.
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Footer with explicit delete confirmation */}
                  <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-400 tabular-nums">
                      Último guardado: {savedDate}
                    </span>

                    {isConfirmDelete ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-red-300">
                          ¿Eliminar esta partida?
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onDeleteSlot?.(slot.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[44px] px-3 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Sí, eliminar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[44px] px-3 rounded-lg bg-[#141923] hover:bg-[#1C2332] border border-white/15 text-xs text-slate-200 cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {onDuplicateSlot && (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onDuplicateSlot(slot.id);
                            }}
                            aria-label={`Duplicar partida ${slot.brandName}`}
                            className="min-h-[44px] px-3 rounded-lg bg-[#141923] hover:bg-[#1C2332] border border-white/15 hover:border-[#E5A93C]/50 text-slate-200 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5 text-[#E5A93C]" />
                            Duplicar
                          </button>
                        )}
                        {onDeleteSlot && (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setConfirmDeleteId(slot.id);
                            }}
                            aria-label={`Eliminar partida ${slot.brandName}`}
                            className="min-h-[44px] px-3 rounded-lg bg-[#141923] hover:bg-red-500/20 border border-white/15 hover:border-red-500/50 text-slate-300 hover:text-red-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Eliminar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playRingBell(false);
                            onLoadSlot(slot.id);
                          }}
                          className="min-h-[44px] px-5 rounded-lg bg-[#E5A93C] hover:bg-[#f0b94f] text-[#07090D] font-display font-extrabold text-sm uppercase tracking-[0.05em] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          {isLatest ? 'Continuar' : 'Cargar'}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
