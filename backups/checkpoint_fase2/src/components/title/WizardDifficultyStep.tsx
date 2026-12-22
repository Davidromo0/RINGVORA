import React from 'react';
import { ArrowLeft, Award, Play, Shield, Sliders, Tv, Users, Wallet } from '../ui/icons';
import {
  SPONSOR_BRANDS,
  STARTING_BUDGET_TIERS,
  getDifficultyEconomyProfile,
} from '../../data/brands';
import {
  BrandFocus,
  CampaignLength,
  DifficultyMode,
  RivalPromotion,
  StartingBudgetTier,
} from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { MOTTO_SUGGESTIONS } from './titleHelpers';

interface WizardDifficultyStepProps {
  companyMode: 'oficial' | 'propia';
  selectedOfficial: RivalPromotion | undefined;
  focus: BrandFocus;
  difficulty: DifficultyMode;
  difficultyEconomy: ReturnType<typeof getDifficultyEconomyProfile>;
  startingBudgetTier: StartingBudgetTier;
  effectiveStartingBudget: number;
  selectedBudgetInfo: (typeof STARTING_BUDGET_TIERS)[number];
  campaignLength: CampaignLength;
  vacantTitlesStart: boolean;
  showAdvancedExtras: boolean;
  brandMotto: string;
  mottoCustomEdited: boolean;
  womensDivisionStart: 'auto' | 'abierta' | 'cerrada';
  startingInfraTier: 'local' | 'teatro';
  startingSponsorId: string;
  onChangeDifficulty: (val: DifficultyMode) => void;
  onChangeStartingBudgetTier: (val: StartingBudgetTier) => void;
  onChangeCampaignLength: (val: CampaignLength) => void;
  onChangeVacantTitlesStart: (val: boolean) => void;
  onToggleAdvancedExtras: () => void;
  onChangeMotto: (motto: string, customEdited: boolean) => void;
  onChangeWomensDivisionStart: (val: 'auto' | 'abierta' | 'cerrada') => void;
  onChangeStartingInfraTier: (val: 'local' | 'teatro') => void;
  onChangeStartingSponsorId: (id: string) => void;
  onBack: () => void;
}

export const WizardDifficultyStep: React.FC<WizardDifficultyStepProps> = ({
  companyMode,
  selectedOfficial,
  focus,
  difficulty,
  difficultyEconomy,
  startingBudgetTier,
  effectiveStartingBudget,
  selectedBudgetInfo,
  campaignLength,
  vacantTitlesStart,
  showAdvancedExtras,
  brandMotto,
  mottoCustomEdited,
  womensDivisionStart,
  startingInfraTier,
  startingSponsorId,
  onChangeDifficulty,
  onChangeStartingBudgetTier,
  onChangeCampaignLength,
  onChangeVacantTitlesStart,
  onToggleAdvancedExtras,
  onChangeMotto,
  onChangeWomensDivisionStart,
  onChangeStartingInfraTier,
  onChangeStartingSponsorId,
  onBack,
}) => {
  const mottoPoolKey: BrandFocus =
    companyMode === 'oficial' && selectedOfficial
      ? selectedOfficial.philosophy === 'Espectáculo y Ratings'
        ? 'espectaculo'
        : selectedOfficial.philosophy === 'Caos Hardcore'
        ? 'caos'
        : 'tecnica'
      : focus;

  return (
    <section className="rounded-2xl bg-[#141923]/95 border border-white/10 p-4 sm:p-5 space-y-5">
      <div className="pb-3 border-b border-white/10">
        <h2 className="font-display text-xl font-bold text-white">
          Dificultad, Presupuesto y Reglas de Temporada
        </h2>
        <p className="text-xs text-slate-400">
          Elige el reto económico, duración de campaña y abre opciones avanzadas si deseas
          personalizar más detalles.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="text-xs font-bold text-white flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span>Dificultad Económica</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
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
                className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  difficulty === opt.val
                    ? 'bg-[#1B2230] border-[#E5A93C] text-[#E5A93C]'
                    : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 leading-snug">{difficultyEconomy.summary}</p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold text-white flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Presupuesto Inicial (${effectiveStartingBudget.toLocaleString('es-ES')})</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {STARTING_BUDGET_TIERS.map((tier) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeStartingBudgetTier(tier.id);
                }}
                className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  startingBudgetTier === tier.id
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                {tier.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 leading-snug">{selectedBudgetInfo.summary}</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-white">Duración de Campaña</div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { val: 12 as CampaignLength, label: '12 sem.' },
              { val: 24 as CampaignLength, label: '24 sem.' },
              { val: 0 as CampaignLength, label: 'Infinita' },
            ].map((opt) => (
              <button
                key={opt.val}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeCampaignLength(opt.val);
                }}
                className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  campaignLength === opt.val
                    ? 'bg-[#1B2230] border-[#E5A93C] text-white'
                    : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-bold text-white">Cinturones al Empezar</div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onChangeVacantTitlesStart(false);
              }}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                !vacantTitlesStart
                  ? 'bg-[#1B2230] border-[#E5A93C] text-white'
                  : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:border-white/25'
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
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                vacantTitlesStart
                  ? 'bg-[#1B2230] border-[#E5A93C] text-[#E5A93C]'
                  : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              Títulos Vacantes
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-[#0B0E14] border border-white/10 overflow-hidden">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onToggleAdvancedExtras();
          }}
          className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-slate-200 hover:text-[#E5A93C] cursor-pointer"
        >
          <span className="flex items-center gap-2 text-left">
            <Sliders className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
            Opciones avanzadas (Lema, División Femenil, Recinto y Patrocinador)
          </span>
          <span className="text-xs text-[#E5A93C] shrink-0">
            {showAdvancedExtras ? 'Ocultar' : 'Personalizar'}
          </span>
        </button>
      </div>

      {showAdvancedExtras && (
        <div className="space-y-5 pt-2 border-t border-white/10">
          <div className="space-y-2">
            <label htmlFor="brand-motto-input" className="block text-xs font-bold text-white">
              Lema Oficial de la Promoción
            </label>
            <input
              id="brand-motto-input"
              type="text"
              maxLength={70}
              value={companyMode === 'oficial' && !mottoCustomEdited ? '' : brandMotto}
              onChange={(e) => onChangeMotto(e.target.value, e.target.value.trim().length > 0)}
              placeholder={
                companyMode === 'oficial' && selectedOfficial
                  ? `Opcional (por defecto: ${selectedOfficial.styleLabel})`
                  : 'Ej. Honor, técnica y respeto sobre la lona'
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-[#0B0E14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E5A93C]"
            />
            <div className="flex flex-wrap gap-1.5">
              {MOTTO_SUGGESTIONS[mottoPoolKey].map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onChangeMotto(sug, true);
                  }}
                  className="px-2.5 py-1.5 rounded-md bg-[#0B0E14] hover:bg-[#1B2230] border border-white/10 text-xs text-slate-300 cursor-pointer"
                >
                  "{sug}"
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span>División Femenil desde Semana 1</span>
            </div>
            <div className="grid sm:grid-cols-3 gap-2.5">
              {(
                [
                  {
                    id: 'auto' as const,
                    label: 'Estándar del Modo',
                    desc: 'Sigue las reglas clásicas de la liga o del nivel elegido.',
                  },
                  {
                    id: 'abierta' as const,
                    label: 'Abierta desde Día 1',
                    desc: 'Activa talento femenino y título femenil incluso en inicios humildes.',
                  },
                  {
                    id: 'cerrada' as const,
                    label: 'Desbloqueo Progresivo',
                    desc: 'Inicia sin división femenil para abrirla luego al ganar prestigio.',
                  },
                ]
              ).map((opt) => {
                const active = womensDivisionStart === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeWomensDivisionStart(opt.id);
                    }}
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1B2230] border-[#E5A93C]'
                        : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{opt.label}</div>
                    <div className="text-xs text-slate-400 mt-1 leading-snug">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <Tv className="w-3.5 h-3.5 text-sky-400" />
              <span>Infraestructura y Transmisión Inicial</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeStartingInfraTier('local');
                }}
                className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  startingInfraTier === 'local'
                    ? 'bg-[#1B2230] border-[#E5A93C]'
                    : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="text-xs font-bold text-white">
                  Estándar de Liga / Gimnasio + Streaming
                </div>
                <div className="text-xs text-slate-400 mt-1 leading-snug">
                  Costos de renta contenidos al inicio; ideal para construir público sin presión
                  financiera.
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeStartingInfraTier('teatro');
                }}
                className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  startingInfraTier === 'teatro'
                    ? 'bg-[#1B2230] border-sky-400'
                    : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="text-xs font-bold text-white">
                  Impulso Televisivo: Teatro Nacional + Cable Deportes
                </div>
                <div className="text-xs text-slate-400 mt-1 leading-snug">
                  Aforo mínimo de 4,600 fans y +$34k semanales en TV desde la Semana 1 (requiere
                  llenar butacas).
                </div>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-emerald-400" />
              <span>Patrocinador Semilla</span>
            </div>
            <div className="grid sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeStartingSponsorId('');
                }}
                className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  startingSponsorId === ''
                    ? 'bg-[#1B2230] border-[#E5A93C]'
                    : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="text-xs font-bold text-white">Sin Contrato Inicial</div>
                <div className="text-xs text-slate-400 mt-1 leading-snug">
                  Negocia tus patrocinios en Finanzas cuando alcances el prestigio requerido.
                </div>
              </button>

              {SPONSOR_BRANDS.slice(0, 2).map((sp) => {
                const active = startingSponsorId === sp.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChangeStartingSponsorId(sp.id);
                    }}
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1B2230] border-emerald-400'
                        : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{sp.name}</div>
                    <div className="text-xs text-emerald-400 font-mono-tabular mt-0.5">
                      +${sp.weeklyContractBonus.toLocaleString('es-ES')}/sem
                    </div>
                    <div className="text-xs text-slate-400 mt-1 leading-snug">
                      {sp.sector} · activación ${sp.activationPayout.toLocaleString('es-ES')}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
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
          Volver a GM
        </button>
        <button
          type="submit"
          className="min-h-[44px] px-5 py-2 rounded-xl bg-[#DC2626] hover:bg-[#b91c1c] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          Comenzar Temporada
        </button>
      </div>
    </section>
  );
};
