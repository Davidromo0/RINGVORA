import React from 'react';
import { ArrowLeft, ArrowRight, Check } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import {
  GM_MANAGEMENT_STYLES,
  GM_ORIGINS,
  PLAYER_GM_PRESETS,
} from '../../data/gms';
import { GmProfile } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { GmAvatarCreator } from '../GmAvatarCreator';
import { GmPortrait } from '../GmPortrait';

interface WizardGmStepProps {
  gmChoiceMode: 'preset' | 'custom';
  selectedGmPreset: (typeof PLAYER_GM_PRESETS)[number];
  customGmProfile: GmProfile;
  onChangeGmChoiceMode: (mode: 'preset' | 'custom') => void;
  onSelectPresetId: (id: string) => void;
  onChangeCustomGm: (gm: GmProfile) => void;
  onBack: () => void;
  onNext: () => void;
}

export const WizardGmStep: React.FC<WizardGmStepProps> = ({
  gmChoiceMode,
  selectedGmPreset,
  customGmProfile,
  onChangeGmChoiceMode,
  onSelectPresetId,
  onChangeCustomGm,
  onBack,
  onNext,
}) => {
  const [gmAgeValid, setGmAgeValid] = React.useState(true);
  const canContinue = gmChoiceMode === 'preset' || gmAgeValid;
  return (
  <section className="rounded-2xl bg-[#141923]/95 border border-white/10 p-4 sm:p-5 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
      <div>
        <h2 className="font-display text-xl font-bold text-white">Elige tu General Manager</h2>
        <p className="text-xs text-slate-400">
          Selecciona uno de los perfiles preseleccionados o crea tu propio directivo con retrato y
          render completo de estudio.
        </p>
      </div>

      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0E14] border border-white/15">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onChangeGmChoiceMode('preset');
          }}
          className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
            gmChoiceMode === 'preset'
              ? 'bg-[#38BDF8] text-[#0B0E14]'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          Usar Avatar Preseleccionado
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onChangeGmChoiceMode('custom');
          }}
          className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
            gmChoiceMode === 'custom'
              ? 'bg-[#E5A93C] text-[#0B0E14]'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          Crear Uno
        </button>
      </div>
    </div>

    {gmChoiceMode === 'preset' ? (
      <div className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          {PLAYER_GM_PRESETS.map((preset) => {
            const gm = preset.profile;
            const active = preset.presetId === selectedGmPreset.presetId;
            const originLabel = GM_ORIGINS.find((o) => o.id === gm.origin)?.label ?? gm.origin;
            const styleLabel =
              GM_MANAGEMENT_STYLES.find((s) => s.id === gm.managementStyle)?.label ??
              gm.managementStyle;

            return (
              <button
                key={preset.presetId}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onSelectPresetId(preset.presetId);
                }}
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                  active
                    ? 'bg-[#1B2230] border-[#38BDF8] shadow-[0_0_0_1px_rgba(56,189,248,0.35)]'
                    : 'bg-[#0B0E14]/90 border-white/10 hover:border-white/30'
                }`}
              >
                <div
                  className="w-16 h-20 rounded-xl overflow-hidden border shrink-0 bg-[#141923]"
                  style={{ borderColor: active ? '#38BDF8' : `${gm.accentColor}88` }}
                >
                  <GmPortrait
                    portraitUrl={gm.portraitUrl}
                    avatar={gm.avatar}
                    accentColor={gm.accentColor}
                    name={gm.name}
                    age={gm.age}
                    gender={gm.gender}
                    nationality={gm.nationality}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-white truncate">
                      {gm.name}
                    </span>
                    {active && <Check className="w-4 h-4 text-[#38BDF8] shrink-0" />}
                  </div>
                  <div className="text-xs font-semibold text-[#E5A93C] truncate">
                    "{gm.alias}" · {COUNTRIES[gm.nationality]?.flagLabel} · {gm.age} años
                  </div>
                  <div className="text-xs font-medium text-sky-300 truncate">
                    {originLabel} · {styleLabel}
                  </div>
                  <p className="text-xs text-slate-400 leading-snug line-clamp-2">{gm.bio}</p>
                  <div className="pt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs font-mono-tabular text-slate-300">
                    <span>Book {gm.attributes.booking}</span>
                    <span>Neg {gm.attributes.negotiation}</span>
                    <span>Fin {gm.attributes.finance}</span>
                    <span>Vest {gm.attributes.lockerRoom}</span>
                    <span>Dip {gm.attributes.diplomacy}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl bg-[#0B0E14] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-300">
            ¿Quieres editar el nombre, retrato, render o atributos de{' '}
            <strong className="text-white">{selectedGmPreset.profile.name}</strong>?
          </span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onChangeCustomGm({
                ...selectedGmPreset.profile,
                id: 'gm_player',
                avatar: { ...selectedGmPreset.profile.avatar },
                attributes: { ...selectedGmPreset.profile.attributes },
              });
              onChangeGmChoiceMode('custom');
            }}
            className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[#1B2230] hover:bg-[#253044] border border-[#E5A93C]/40 text-[#E5A93C] font-bold text-xs cursor-pointer"
          >
            Personalizar esta Plantilla
          </button>
        </div>
      </div>
    ) : (
      <GmAvatarCreator
        value={customGmProfile}
        onChange={onChangeCustomGm}
        mode="create"
        onAgeValidityChange={setGmAgeValid}
      />
    )}

    <div className="pt-2 flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => {
          soundEngine.playClick();
          onBack();
        }}
        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Volver a Empresa
      </button>
      <button
        type="button"
        disabled={!canContinue}
        onClick={() => {
          soundEngine.playClick();
          onNext();
        }}
        className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B2230] hover:bg-[#253044] disabled:opacity-45 disabled:cursor-not-allowed border border-[#E5A93C]/40 text-xs font-bold text-[#E5A93C] flex items-center gap-1.5 cursor-pointer"
      >
        Siguiente: Dificultad y Reglas
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  </section>
  );
};
