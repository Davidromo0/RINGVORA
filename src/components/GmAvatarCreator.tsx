import React, { useEffect, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  Lock,
  Palette,
  RotateCcw,
  Sparkles,
  Unlock,
  User,
  Users,
} from './ui/icons';
import {
  GM_ACCENT_COLORS,
  GM_ATTRIBUTE_MAX,
  GM_ATTRIBUTE_META,
  GM_ATTRIBUTE_MIN,
  GM_ATTRIBUTE_POINTS_BUDGET,
  GM_MANAGEMENT_STYLES,
  GM_ORIGINS,
  GM_PORTRAIT_LIBRARY,
  GmPortraitEntry,
  findGmEntryByPortraitOrRender,
  resolveGmPortraitUrl,
  resolveGmRenderUrl,
} from '../data/gms';
import { COUNTRIES } from '../data/brands';
import {
  GM_AMBITIONS,
  GM_CAREER_BACKGROUNDS,
  GM_LOCKER_ROOM_APPROACHES,
  GM_MOTIVATIONS,
  GM_NEGOTIATION_STYLES,
  GM_PERSONALITIES,
  GM_PROMOTER_SPECIALTIES,
  getGmAttributesRemainingPoints,
  getGmGameplayBonuses,
  sumGmAttributes,
} from '../engine/gmSystem';
import { CountryCode, GmAttributes, GmProfile } from '../types/game';
import { GmFullBodyRender, GmPortrait } from './GmPortrait';
import { assetUrl } from '../utils/assets';

export const GM_AGE_MIN = 22;
export const GM_AGE_MAX = 74;
export const GM_AGE_ERROR_MSG = 'Introduce una edad entre 22 y 74';

export function validateGmAgeDraft(raw: string): {
  valid: boolean;
  value: number | null;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, value: null, error: GM_AGE_ERROR_MSG };
  }
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < GM_AGE_MIN || parsed > GM_AGE_MAX) {
    return { valid: false, value: null, error: GM_AGE_ERROR_MSG };
  }
  return { valid: true, value: parsed, error: null };
}

interface GmAvatarCreatorProps {
  value: GmProfile;
  onChange: (next: GmProfile) => void;
  mode?: 'create' | 'edit';
  onSave?: () => void;
  saveLabel?: string;
  onAgeValidityChange?: (valid: boolean) => void;
}

type CreatorTab = 'retratos' | 'renders' | 'identidad' | 'estilo';
type PreviewMode = 'portrait' | 'render';
type GalleryFilter = 'ALL' | 'M' | 'F' | 'MASKED' | 'REGION';
type BackdropStyle = 'studio' | 'gold' | 'midnight' | 'crimson';

const BACKDROP_OPTIONS: { id: BackdropStyle; label: string; swatch: string }[] = [
  { id: 'studio', label: 'Estudio Acero', swatch: '#223047' },
  { id: 'gold', label: 'Gala Dorada', swatch: '#6B5222' },
  { id: 'midnight', label: 'Noche Azul', swatch: '#143054' },
  { id: 'crimson', label: 'Arena Carmesí', swatch: '#5E1A22' },
];

export const GmAvatarCreator: React.FC<GmAvatarCreatorProps> = ({
  value,
  onChange,
  mode = 'create',
  onSave,
  saveLabel = 'Guardar Cambios del GM',
  onAgeValidityChange,
}) => {
  const [tab, setTab] = useState<CreatorTab>('retratos');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('portrait');
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>('ALL');
  const [syncPair, setSyncPair] = useState<boolean>(true);
  const [backdrop, setBackdrop] = useState<BackdropStyle>('studio');
  const [ageDraft, setAgeDraft] = useState<string>(String(value.age ?? 35));
  const [ageTouched, setAgeTouched] = useState<boolean>(false);

  useEffect(() => {
    setAgeDraft(String(value.age ?? 35));
  }, [value.age]);

  const ageCheck = validateGmAgeDraft(ageDraft);

  useEffect(() => {
    onAgeValidityChange?.(ageCheck.valid);
  }, [ageCheck.valid, onAgeValidityChange]);

  // Self-heal any legacy GM profile missing portraitUrl or renderUrl so a real asset is always shown
  const effectivePortraitUrl = value.portraitUrl || resolveGmPortraitUrl(value);
  const effectiveRenderUrl = value.renderUrl || resolveGmRenderUrl({ ...value, portraitUrl: effectivePortraitUrl }, 'full');
  const activePortraitEntry = findGmEntryByPortraitOrRender(effectivePortraitUrl, null);
  const activeRenderEntry = findGmEntryByPortraitOrRender(null, effectiveRenderUrl);

  const commitAgeDraft = (raw: string) => {
    setAgeTouched(true);
    const check = validateGmAgeDraft(raw);
    if (!check.valid || check.value === null) {
      return;
    }
    setAgeDraft(String(check.value));
    if (check.value !== value.age) {
      onChange({ ...value, age: check.value });
    }
  };

  const remainingPoints = getGmAttributesRemainingPoints(value.attributes);
  const bonuses = getGmGameplayBonuses(value);
  const activeOrigin = GM_ORIGINS.find((o) => o.id === value.origin) ?? GM_ORIGINS[0];
  const activeStyle =
    GM_MANAGEMENT_STYLES.find((s) => s.id === value.managementStyle) ?? GM_MANAGEMENT_STYLES[0];

  const handleSelectPortrait = (entry: GmPortraitEntry) => {
    setPreviewMode('portrait');
    onChange({
      ...value,
      gender: entry.gender,
      portraitUrl: entry.url,
      ...(syncPair
        ? {
            renderUrl: entry.renderUrl,
            renderThumbUrl: entry.renderThumbUrl,
          }
        : {}),
      avatar: {
        ...value.avatar,
        facialHair: entry.gender === 'F' ? 'none' : value.avatar.facialHair,
        maskType: entry.masked ? (value.avatar.maskType === 'none' ? 'azteca' : value.avatar.maskType) : 'none',
      },
    });
  };

  const handleSelectRender = (entry: GmPortraitEntry) => {
    setPreviewMode('render');
    onChange({
      ...value,
      gender: entry.gender,
      renderUrl: entry.renderUrl,
      renderThumbUrl: entry.renderThumbUrl,
      ...(syncPair ? { portraitUrl: entry.url } : {}),
      avatar: {
        ...value.avatar,
        facialHair: entry.gender === 'F' ? 'none' : value.avatar.facialHair,
        maskType: entry.masked ? (value.avatar.maskType === 'none' ? 'azteca' : value.avatar.maskType) : 'none',
      },
    });
  };

  const handleAdjustAttribute = (key: keyof GmAttributes, delta: number) => {
    const current = value.attributes[key];
    const nextVal = current + delta;
    if (nextVal < GM_ATTRIBUTE_MIN || nextVal > GM_ATTRIBUTE_MAX) return;
    const totalAfter = sumGmAttributes(value.attributes) + delta;
    if (totalAfter > GM_ATTRIBUTE_POINTS_BUDGET) return;
    onChange({
      ...value,
      attributes: {
        ...value.attributes,
        [key]: nextVal,
      },
    });
  };

  const handleRandomizeLook = () => {
    const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];
    const pool = GM_PORTRAIT_LIBRARY.filter((p) => p.url !== effectivePortraitUrl);
    const chosen = pick(pool.length > 0 ? pool : GM_PORTRAIT_LIBRARY);
    const accent = pick(GM_ACCENT_COLORS);

    onChange({
      ...value,
      gender: chosen.gender,
      accentColor: accent,
      portraitUrl: chosen.url,
      renderUrl: chosen.renderUrl,
      renderThumbUrl: chosen.renderThumbUrl,
      avatar: {
        ...value.avatar,
        facialHair: chosen.gender === 'F' ? 'none' : value.avatar.facialHair,
        maskType: chosen.masked ? 'azteca' : 'none',
      },
    });
  };

  const filterEntry = (entry: GmPortraitEntry) => {
    if (galleryFilter === 'M') return entry.gender === 'M';
    if (galleryFilter === 'F') return entry.gender === 'F';
    if (galleryFilter === 'MASKED') return Boolean(entry.masked);
    if (galleryFilter === 'REGION') return entry.regions.includes(value.nationality);
    return true;
  };

  const filteredEntries = GM_PORTRAIT_LIBRARY.filter(filterEntry);

  const renderFilterBar = () => (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'ALL', label: `Todos (${GM_PORTRAIT_LIBRARY.length})` },
            { id: 'M', label: 'Masculino' },
            { id: 'F', label: 'Femenino' },
            { id: 'MASKED', label: 'Enmascarado' },
            { id: 'REGION', label: `Región (${COUNTRIES[value.nationality]?.flagLabel})` },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setGalleryFilter(f.id)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              galleryFilter === f.id
                ? 'bg-[#1B2230] border-[#E5A93C] text-[#E5A93C]'
                : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setSyncPair((prev) => !prev)}
        aria-pressed={syncPair}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
          syncPair
            ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#38BDF8]'
            : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
        }`}
        title="Cuando está activo, cambiar el retrato actualiza automáticamente el render a juego (y viceversa)."
      >
        {syncPair ? (
          <Lock className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Unlock className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{syncPair ? 'Retrato y Render vinculados' : 'Selección independiente'}</span>
      </button>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Preview Studio Column */}
      <div className="lg:col-span-4 space-y-4">
        <div
          className="rounded-xl bg-[#10151F] border p-4 space-y-3.5 overflow-hidden"
          style={{ borderColor: `${value.accentColor}66` }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Vista Ejecutiva
            </span>
            <button
              type="button"
              onClick={handleRandomizeLook}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#E5A93C]" />
              Aleatorio
            </button>
          </div>

          <div className="flex justify-center">
            <div
              className={`rounded-xl overflow-hidden border-2 bg-[#0B0E14] shadow-xl transition-all duration-200 ${
                previewMode === 'render'
                  ? 'w-52 h-72 sm:w-56 sm:h-80'
                  : 'w-48 h-52 sm:w-52 sm:h-56'
              }`}
              style={{ borderColor: value.accentColor }}
              data-testid="gm-creator-preview"
            >
              {previewMode === 'portrait' ? (
                <GmPortrait
                  portraitUrl={effectivePortraitUrl}
                  avatar={value.avatar}
                  accentColor={value.accentColor}
                  name={value.name || 'GM'}
                  age={value.age}
                  gender={value.gender}
                  nationality={value.nationality}
                  className="w-full h-full"
                />
              ) : (
                <GmFullBodyRender
                  renderUrl={effectiveRenderUrl}
                  portraitUrl={effectivePortraitUrl}
                  avatar={value.avatar}
                  accentColor={value.accentColor}
                  name={value.name || 'GM'}
                  gender={value.gender}
                  nationality={value.nationality}
                  backdrop={backdrop}
                  size="full"
                  className="w-full h-full"
                />
              )}
            </div>
          </div>

          {/* Non-overflowing clean preview switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#0B0E14] border border-white/10">
            <button
              type="button"
              onClick={() => setPreviewMode('portrait')}
              className={`min-h-[38px] px-2 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap overflow-hidden ${
                previewMode === 'portrait'
                  ? 'bg-[#E5A93C] text-[#0B0E14]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Retrato
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('render')}
              className={`min-h-[38px] px-2 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap overflow-hidden ${
                previewMode === 'render'
                  ? 'bg-[#38BDF8] text-[#0B0E14]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Render Completo
            </button>
          </div>

          {/* Active visual pair labels */}
          <div className="text-center space-y-1 min-w-0">
            <div className="font-display text-xl font-bold text-white tracking-wide leading-tight break-words">
              {value.name || 'Nuevo General Manager'}
            </div>
            <div className="text-xs font-semibold text-[#E5A93C] break-words">
              &ldquo;{value.alias || 'Sin Alias'}&rdquo;
            </div>
            <div className="text-xs text-slate-400">
              {COUNTRIES[value.nationality]?.name} · {value.age} años ·{' '}
              {value.gender === 'F' ? 'Directora' : 'Director'}
            </div>
          </div>

          {/* Stacked metadata boxes so full labels never truncate */}
          <div className="pt-2.5 border-t border-white/10 space-y-2 text-xs">
            <div className="px-3 py-2 rounded-lg bg-white/[0.03] border border-white/5 flex items-center justify-between gap-2">
              <span className="text-slate-400 uppercase tracking-wider shrink-0">Origen</span>
              <span className="font-bold text-slate-100 text-right leading-snug">
                {activeOrigin.label}
              </span>
            </div>
            <div className="px-3 py-2 rounded-lg bg-white/[0.03] border border-white/5 flex items-center justify-between gap-2">
              <span className="text-slate-400 uppercase tracking-wider shrink-0">Estilo</span>
              <span className="font-bold text-slate-100 text-right leading-snug">
                {activeStyle.label}
              </span>
            </div>
            <div className="px-3 py-2 rounded-lg bg-white/[0.03] border border-white/5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 uppercase tracking-wider shrink-0">Retrato</span>
                <span className="font-semibold text-amber-300 text-right leading-snug">
                  {activePortraitEntry?.label ?? 'Oficial GM'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 uppercase tracking-wider shrink-0">Render</span>
                <span className="font-semibold text-sky-300 text-right leading-snug">
                  {activeRenderEntry?.label ?? 'Oficial GM'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Gameplay Perks Summary */}
        <div className="rounded-xl bg-[#10151F] border border-white/10 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
              Impacto Real en Partida
            </span>
            <span className="text-xs font-mono-tabular font-bold text-[#E5A93C] shrink-0">
              Rep. {value.reputation}/100
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 rounded-lg bg-[#141923] border border-white/5">
              <div className="text-slate-400 text-xs">Calidad Combates</div>
              <div className="font-mono-tabular font-bold text-emerald-400">
                +{bonuses.matchRatingBonus.toFixed(2)}★
              </div>
            </div>
            <div className="p-2 rounded-lg bg-[#141923] border border-white/5">
              <div className="text-slate-400 text-xs">Bono Negociación</div>
              <div className="font-mono-tabular font-bold text-sky-400">
                +{bonuses.negotiationScoreBonus} pts
              </div>
            </div>
            <div className="p-2 rounded-lg bg-[#141923] border border-white/5">
              <div className="text-slate-400 text-xs">Merch / Sponsors</div>
              <div className="font-mono-tabular font-bold text-amber-300">
                +{Math.round(bonuses.merchMultBonus * 100)}%
              </div>
            </div>
            <div className="p-2 rounded-lg bg-[#141923] border border-white/5">
              <div className="text-slate-400 text-xs">Efecto Charlas 1v1</div>
              <div className="font-mono-tabular font-bold text-purple-300">
                x{bonuses.talkEffectMult.toFixed(2)}
              </div>
            </div>
          </div>
          {mode === 'edit' && onSave && (
            <button
              type="button"
              disabled={!ageCheck.valid}
              onClick={onSave}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] disabled:opacity-45 disabled:cursor-not-allowed text-[#0B0E14] font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {saveLabel}
            </button>
          )}
        </div>
      </div>

      {/* Right Editor Controls Column */}
      <div className="lg:col-span-8 space-y-4 min-w-0">
        {/* Clean single-row 4-tab bar */}
        <div
          role="tablist"
          aria-label="Opciones del creador de GM"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#0E131D] p-1.5 rounded-xl border border-white/10"
        >
          {(
            [
              { id: 'retratos', label: 'Retratos', icon: ImageIcon },
              { id: 'renders', label: 'Renders', icon: Sparkles },
              { id: 'identidad', label: 'Identidad', icon: User },
              { id: 'estilo', label: 'Estilo', icon: Palette },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setTab(item.id);
                  if (item.id === 'retratos') setPreviewMode('portrait');
                  if (item.id === 'renders') setPreviewMode('render');
                }}
                className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#E5A93C] text-[#0B0E14]'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Exclusive GM Studio Portraits */}
        {tab === 'retratos' && (
          <div className="space-y-4 rounded-xl bg-[#10151F] border border-white/10 p-4">
            <div className="space-y-3 pb-3 border-b border-white/10">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  Galería de Retratos Ejecutivos ({GM_PORTRAIT_LIBRARY.length} exclusivos)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Biblioteca exclusiva para General Managers. Ningún luchador ni leyenda comparte estas ilustraciones.
                </p>
              </div>
              {renderFilterBar()}
            </div>

            {filteredEntries.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No hay retratos para este filtro. Selecciona &ldquo;Todos&rdquo; para ver los {GM_PORTRAIT_LIBRARY.length} disponibles.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {filteredEntries.map((entry) => {
                  const selected = effectivePortraitUrl === entry.url;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => handleSelectPortrait(entry)}
                      className={`group text-left rounded-xl border overflow-hidden transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#1B2230] border-[#E5A93C] ring-1 ring-[#E5A93C]/50'
                          : 'bg-[#0B0E14] border-white/10 hover:border-white/30'
                      }`}
                    >
                      <div className="relative aspect-square w-full overflow-hidden bg-[#0B0E14]">
                        <img
                          src={assetUrl(entry.url)}
                          alt={entry.label}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top transition-transform duration-200 group-hover:scale-105"
                        />
                        {selected && (
                          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#E5A93C] text-[#0B0E14] flex items-center justify-center shadow">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        )}
                      </div>
                      <div className="p-2 space-y-0.5">
                        <div className="text-xs font-bold text-white leading-tight">
                          {entry.label}
                        </div>
                        <div className="text-xs text-slate-400 line-clamp-2 leading-snug">
                          {entry.archetype}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Full-Body Transparent GM Renders */}
        {tab === 'renders' && (
          <div className="space-y-4 rounded-xl bg-[#10151F] border border-white/10 p-4">
            <div className="space-y-3 pb-3 border-b border-white/10">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  Renders de Cuerpo Completo ({GM_PORTRAIT_LIBRARY.length} exclusivos)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Renders recortados de cuerpo completo sobre fondo transparente. Puedes vincularlos a su retrato o combinarlos libremente.
                </p>
              </div>
              {renderFilterBar()}
            </div>

            {filteredEntries.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No hay renders para este filtro. Selecciona &ldquo;Todos&rdquo; para ver los {GM_PORTRAIT_LIBRARY.length} disponibles.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {filteredEntries.map((entry) => {
                  const selected = effectiveRenderUrl === entry.renderUrl;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => handleSelectRender(entry)}
                      className={`group text-left rounded-xl border overflow-hidden transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#1B2230] border-[#38BDF8] ring-1 ring-[#38BDF8]/50'
                          : 'bg-[#0B0E14] border-white/10 hover:border-white/30'
                      }`}
                    >
                      <div
                        className="relative aspect-[2/3] w-full overflow-hidden flex items-end justify-center"
                        style={{
                          background: selected
                            ? `radial-gradient(circle at 50% 24%, ${value.accentColor}30 0%, #151C28 58%, #090C12 100%)`
                            : 'radial-gradient(circle at 50% 24%, rgba(56,189,248,0.12) 0%, #121824 58%, #090C12 100%)',
                        }}
                      >
                        <img
                          src={assetUrl(entry.renderThumbUrl)}
                          alt={`Render de ${entry.label}`}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-[94%] w-auto object-contain object-bottom transition-transform duration-200 group-hover:scale-105 select-none pointer-events-none"
                        />
                        {selected && (
                          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#38BDF8] text-[#0B0E14] flex items-center justify-center shadow">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        )}
                      </div>
                      <div className="p-2 space-y-0.5">
                        <div className="text-xs font-bold text-white leading-tight">
                          {entry.label}
                        </div>
                        <div className="text-xs text-slate-400">
                          {entry.gender === 'F' ? 'Femenino' : 'Masculino'}
                          {entry.masked ? ' · Enmascarado' : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Identity, Traits & Attributes */}
        {tab === 'identidad' && (
          <div className="space-y-4 rounded-xl bg-[#10151F] border border-white/10 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Nombre Completo del GM
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={value.name}
                  onChange={(e) => onChange({ ...value, name: e.target.value })}
                  placeholder="Ej. Renato Montes"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-sm text-white focus:border-[#E5A93C] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Alias / Apodo Ejecutivo
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={value.alias}
                  onChange={(e) => onChange({ ...value, alias: e.target.value })}
                  placeholder="Ej. El Arquitecto del Ring"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-sm text-white focus:border-[#E5A93C] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Edad (22–74)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={2}
                  value={ageDraft}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 2);
                    setAgeDraft(digitsOnly);
                    if (ageTouched) setAgeTouched(true);
                  }}
                  onBlur={() => commitAgeDraft(ageDraft)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      commitAgeDraft(ageDraft);
                      if (ageCheck.valid) e.currentTarget.blur();
                    }
                  }}
                  placeholder="35"
                  aria-label="Edad del GM"
                  aria-invalid={ageTouched && !ageCheck.valid}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#0B0E14] border text-sm font-mono-tabular text-white focus:outline-none ${
                    ageTouched && !ageCheck.valid
                      ? 'border-red-500 focus:border-red-400'
                      : 'border-white/15 focus:border-[#E5A93C]'
                  }`}
                />
                {ageTouched && !ageCheck.valid && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-400">
                    {GM_AGE_ERROR_MSG}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Género
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['M', 'F'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...value,
                          gender: g,
                          avatar: {
                            ...value.avatar,
                            facialHair: g === 'F' ? 'none' : value.avatar.facialHair,
                          },
                        })
                      }
                      className={`min-h-[44px] py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        value.gender === g
                          ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                          : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      {g === 'M' ? 'Masc.' : 'Fem.'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Nacionalidad
                </label>
                <select
                  value={value.nationality}
                  onChange={(e) =>
                    onChange({ ...value, nationality: e.target.value as CountryCode })
                  }
                  className="w-full min-h-[44px] px-2.5 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs font-semibold text-white focus:border-[#E5A93C] focus:outline-none"
                >
                  {(Object.keys(COUNTRIES) as CountryCode[]).map((code) => (
                    <option key={code} value={code}>
                      {COUNTRIES[code].flagLabel} · {COUNTRIES[code].name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Biografía y Visión Directiva
              </label>
              <textarea
                rows={2}
                maxLength={220}
                value={value.bio}
                onChange={(e) => onChange({ ...value, bio: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-slate-200 focus:border-[#E5A93C] focus:outline-none resize-none"
              />
            </div>

            {/* Origins */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Trasfondo / Origen del GM
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {GM_ORIGINS.map((orig) => {
                  const selected = value.origin === orig.id;
                  return (
                    <button
                      key={orig.id}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...value,
                          origin: orig.id,
                          attributes:
                            mode === 'create'
                              ? { ...orig.baseAttributes }
                              : value.attributes,
                        })
                      }
                      className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#E5A93C]/12 border-[#E5A93C] text-white'
                          : 'bg-[#0B0E14]/80 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{orig.label}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                        {orig.tagline}
                      </p>
                      <div className="text-xs font-semibold text-[#38BDF8] mt-1">
                        {orig.perkSummary}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Management Styles */}
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Estilo de Liderazgo
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {GM_MANAGEMENT_STYLES.map((st) => {
                  const selected = value.managementStyle === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onChange({ ...value, managementStyle: st.id })}
                      className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-sky-500/15 border-sky-400 text-white'
                          : 'bg-[#0B0E14]/80 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-bold text-white">{st.label}</div>
                      <div className="text-xs text-slate-400 mt-0.5 leading-snug">
                        {st.summary}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Expanded Executive Identity & Traits */}
            <div className="pt-2 border-t border-white/10 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
                Perfil Directivo Avanzado (Impacto en Negociación, Rating y Vestidor)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Trayectoria Previa
                  </label>
                  <select
                    value={value.careerBackground ?? GM_CAREER_BACKGROUNDS[0].id}
                    onChange={(e) => onChange({ ...value, careerBackground: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs font-semibold text-white focus:border-[#E5A93C] focus:outline-none"
                  >
                    {GM_CAREER_BACKGROUNDS.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Personalidad
                  </label>
                  <select
                    value={value.personality ?? GM_PERSONALITIES[0].id}
                    onChange={(e) => onChange({ ...value, personality: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs font-semibold text-white focus:border-[#E5A93C] focus:outline-none"
                  >
                    {GM_PERSONALITIES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Especialidad como Promotor
                  </label>
                  <select
                    value={value.promoterSpecialty ?? GM_PROMOTER_SPECIALTIES[0].id}
                    onChange={(e) => onChange({ ...value, promoterSpecialty: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs font-semibold text-white focus:border-[#E5A93C] focus:outline-none"
                  >
                    {GM_PROMOTER_SPECIALTIES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label} ({item.summary})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Estilo de Negociación
                  </label>
                  <select
                    value={value.negotiationStyle ?? GM_NEGOTIATION_STYLES[0].id}
                    onChange={(e) => onChange({ ...value, negotiationStyle: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs font-semibold text-white focus:border-[#E5A93C] focus:outline-none"
                  >
                    {GM_NEGOTIATION_STYLES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label} ({item.summary})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Manejo del Vestidor
                  </label>
                  <select
                    value={value.lockerRoomApproach ?? GM_LOCKER_ROOM_APPROACHES[0].id}
                    onChange={(e) => onChange({ ...value, lockerRoomApproach: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs font-semibold text-white focus:border-[#E5A93C] focus:outline-none"
                  >
                    {GM_LOCKER_ROOM_APPROACHES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label} ({item.summary})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Capacidad de Gestión ({value.managementCapacity ?? 6}/10)
                  </label>
                  <input
                    type="range"
                    min={3}
                    max={9}
                    value={value.managementCapacity ?? 6}
                    onChange={(e) =>
                      onChange({ ...value, managementCapacity: Number(e.target.value) })
                    }
                    className="w-full accent-[#E5A93C] mt-1.5 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Motivación Principal
                  </label>
                  <select
                    value={value.motivation ?? GM_MOTIVATIONS[0]}
                    onChange={(e) => onChange({ ...value, motivation: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs font-semibold text-white focus:border-[#E5A93C] focus:outline-none"
                  >
                    {GM_MOTIVATIONS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Ambición a Largo Plazo
                  </label>
                  <select
                    value={value.ambition ?? GM_AMBITIONS[0]}
                    onChange={(e) => onChange({ ...value, ambition: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs font-semibold text-white focus:border-[#E5A93C] focus:outline-none"
                  >
                    {GM_AMBITIONS.map((amb) => (
                      <option key={amb} value={amb}>
                        {amb}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* GM Attribute Distribution */}
            <div className="pt-2 border-t border-white/10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#E5A93C]" />
                    Atributos del General Manager
                  </div>
                  <p className="text-xs text-slate-400">
                    Reparte {GM_ATTRIBUTE_POINTS_BUDGET} puntos entre tus especialidades (mín.{' '}
                    {GM_ATTRIBUTE_MIN}, máx. {GM_ATTRIBUTE_MAX}).
                  </p>
                </div>
                <div
                  className={`px-2.5 py-1 rounded-md border text-xs font-mono-tabular font-bold ${
                    remainingPoints > 0
                      ? 'bg-[#E5A93C]/15 border-[#E5A93C]/50 text-[#E5A93C]'
                      : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  }`}
                >
                  Restantes: {remainingPoints}
                </div>
              </div>

              <div className="space-y-2">
                {GM_ATTRIBUTE_META.map((meta) => {
                  const val = value.attributes[meta.key];
                  return (
                    <div
                      key={meta.key}
                      className="p-2.5 rounded-lg bg-[#0B0E14] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{meta.label}</span>
                          <span className="text-xs font-mono-tabular font-bold text-[#E5A93C]">
                            {val}/{GM_ATTRIBUTE_MAX}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 leading-snug">
                          {meta.effect}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="w-24 h-1.5 rounded-full bg-white/10 overflow-hidden hidden sm:block">
                          <div
                            className="h-full bg-[#E5A93C]"
                            style={{ width: `${(val / GM_ATTRIBUTE_MAX) * 100}%` }}
                          />
                        </div>
                        <button
                          type="button"
                          disabled={val <= GM_ATTRIBUTE_MIN}
                          aria-label={`Reducir ${meta.label}`}
                          onClick={() => handleAdjustAttribute(meta.key, -1)}
                          className="w-7 h-7 rounded-md bg-white/5 hover:bg-white/15 disabled:opacity-35 text-sm font-bold text-white border border-white/10 cursor-pointer disabled:cursor-not-allowed"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          disabled={val >= GM_ATTRIBUTE_MAX || remainingPoints <= 0}
                          aria-label={`Aumentar ${meta.label}`}
                          onClick={() => handleAdjustAttribute(meta.key, 1)}
                          className="w-7 h-7 rounded-md bg-white/5 hover:bg-white/15 disabled:opacity-35 text-sm font-bold text-white border border-white/10 cursor-pointer disabled:cursor-not-allowed"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Live Executive Style (Accent color, backdrop glow, pair sync) */}
        {tab === 'estilo' && (
          <div className="space-y-5 rounded-xl bg-[#10151F] border border-white/10 p-4">
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-white">
                Color Principal (Marco y Luz de Estudio)
              </div>
              <p className="text-xs text-slate-400">
                Se aplica al borde de tu retrato, al resplandor de tu render completo y a tu tarjeta de oficina.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                {GM_ACCENT_COLORS.map((hex) => {
                  const active = value.accentColor === hex;
                  return (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Color principal ${hex}`}
                      onClick={() => onChange({ ...value, accentColor: hex })}
                      className={`w-10 h-10 rounded-lg border-2 transition-transform cursor-pointer ${
                        active ? 'border-white scale-110 shadow-lg' : 'border-white/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-white/10">
              <div className="text-xs font-bold uppercase tracking-wider text-white">
                Iluminación de Escenario (Vista Render Completo)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {BACKDROP_OPTIONS.map((opt) => {
                  const active = backdrop === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setBackdrop(opt.id);
                        setPreviewMode('render');
                      }}
                      className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer space-y-2 ${
                        active
                          ? 'bg-[#1B2230] border-[#E5A93C] text-white'
                          : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <div
                        className="h-8 w-full rounded-md border border-white/15"
                        style={{
                          background: `radial-gradient(circle at 50% 35%, ${opt.swatch} 0%, #090C12 100%)`,
                        }}
                      />
                      <div className="text-xs font-bold leading-tight">{opt.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-white/10">
              <div className="text-xs font-bold uppercase tracking-wider text-white">
                Combinación Actual
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0B0E14] border border-white/10">
                  <div
                    className="w-14 h-14 rounded-lg overflow-hidden border shrink-0"
                    style={{ borderColor: value.accentColor }}
                  >
                    <GmPortrait
                      portraitUrl={effectivePortraitUrl}
                      avatar={value.avatar}
                      accentColor={value.accentColor}
                      name={value.name || 'GM'}
                      gender={value.gender}
                      nationality={value.nationality}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400 uppercase tracking-wider">Retrato</div>
                    <div className="text-xs font-bold text-white truncate">
                      {activePortraitEntry?.label ?? 'Oficial GM'}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTab('retratos');
                        setPreviewMode('portrait');
                      }}
                      className="text-xs font-semibold text-[#E5A93C] hover:underline mt-0.5 cursor-pointer"
                    >
                      Cambiar retrato
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0B0E14] border border-white/10">
                  <div
                    className="w-12 h-16 rounded-lg overflow-hidden border shrink-0"
                    style={{ borderColor: value.accentColor }}
                  >
                    <GmFullBodyRender
                      renderUrl={effectiveRenderUrl}
                      portraitUrl={effectivePortraitUrl}
                      avatar={value.avatar}
                      accentColor={value.accentColor}
                      name={value.name || 'GM'}
                      gender={value.gender}
                      nationality={value.nationality}
                      size="thumb"
                      backdrop={backdrop}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400 uppercase tracking-wider">Render</div>
                    <div className="text-xs font-bold text-white truncate">
                      {activeRenderEntry?.label ?? 'Oficial GM'}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTab('renders');
                        setPreviewMode('render');
                      }}
                      className="text-xs font-semibold text-[#38BDF8] hover:underline mt-0.5 cursor-pointer"
                    >
                      Cambiar render
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {mode === 'edit' && onSave && (
              <div className="pt-2 border-t border-white/10 flex justify-end">
                <button
                  type="button"
                  disabled={!ageCheck.valid}
                  onClick={onSave}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] disabled:opacity-45 disabled:cursor-not-allowed text-[#0B0E14] font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  {saveLabel}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
