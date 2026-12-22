import React from 'react';
import { FolderOpen, Play, Plus, Sliders } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { SaveSlotMeta } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { CompanyLogo } from '../CompanyLogo';

interface WizardLoadTabProps {
  hasSavedCareer: boolean;
  savedSlotsCount: number;
  saveSlots: SaveSlotMeta[];
  savedBrandName?: string;
  savedWeek?: number;
  onContinue: () => void;
  onLoadSlot?: (slotId: string) => void;
  onOpenSavedGames: () => void;
  onSwitchToNew: () => void;
}

export const WizardLoadTab: React.FC<WizardLoadTabProps> = ({
  hasSavedCareer,
  savedSlotsCount,
  saveSlots,
  savedBrandName,
  savedWeek,
  onContinue,
  onLoadSlot,
  onOpenSavedGames,
  onSwitchToNew,
}) => (
  <main className="max-w-[1120px] w-full mx-auto px-4 sm:px-6 py-6 flex-1 space-y-5">
    {hasSavedCareer && (
      <section className="rounded-2xl bg-[#141923] border border-[#E5A93C]/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-[#E5A93C]">
            Sesión Activa Lista para Retomar
          </div>
          <h2 className="font-display text-2xl font-bold text-white">
            {savedBrandName} · Semana {savedWeek}
          </h2>
          <p className="text-xs text-slate-400">
            Vuelve directamente a tu cartelera, finanzas y vestidor exactamente donde lo dejaste.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onContinue();
          }}
          className="min-h-[44px] px-5 py-3 rounded-xl bg-[#E5A93C] hover:bg-[#f0b951] text-[#0B0E14] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Play className="w-4 h-4 fill-current" />
          Continuar Partida
        </button>
      </section>
    )}

    <section className="rounded-2xl bg-[#141923] border border-white/10 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            Ranuras Guardadas ({saveSlots.length || savedSlotsCount})
          </h2>
          <p className="text-xs text-slate-400">
            Carga cualquiera de tus carreras guardadas o administra tus archivos.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenSavedGames();
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#1B2230] hover:bg-[#253044] border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sliders className="w-3.5 h-3.5 text-[#E5A93C]" />
            Administrar Ranuras
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onSwitchToNew();
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
          >
            Nueva Partida
          </button>
        </div>
      </div>

      {saveSlots.length === 0 ? (
        <div className="rounded-xl bg-[#0B0E14] border border-white/10 p-8 text-center space-y-3">
          <FolderOpen className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-semibold text-white">Aún no hay partidas guardadas</div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Inicia una nueva carrera en el modo Controlar Empresa o Crear tu Empresa y tu progreso
            se guardará automáticamente cada semana.
          </p>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onSwitchToNew();
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E5A93C] text-[#0B0E14] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Ir a Nueva Partida
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {saveSlots.map((slot) => (
            <div
              key={slot.id}
              className="rounded-xl bg-[#0B0E14] border border-white/10 hover:border-white/25 p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <CompanyLogo
                  companyId={slot.managedCompanyId}
                  shortCode={slot.shortCode}
                  accentColor={slot.primaryColor}
                  name={slot.brandName}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white truncate">{slot.name}</div>
                  <div className="text-xs text-slate-400 truncate">
                    {slot.brandName} · {COUNTRIES[slot.country]?.flagLabel ?? slot.country}
                  </div>
                  <div className="text-xs text-[#E5A93C] font-mono-tabular font-semibold mt-0.5">
                    Semana {slot.week} · Prestigio {slot.prestige}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 font-mono-tabular pt-2 border-t border-white/10">
                <span>${(slot.budget / 1000).toFixed(0)}k</span>
                <span>{(slot.fans / 1000).toFixed(1)}k fans</span>
                <span>{slot.rosterCount} luch.</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  if (onLoadSlot) onLoadSlot(slot.id);
                  else onOpenSavedGames();
                }}
                className="min-h-[44px] w-full py-2 px-3 rounded-lg bg-[#1B2230] hover:bg-[#E5A93C] hover:text-[#0B0E14] border border-white/10 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                Cargar esta Partida
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  </main>
);
