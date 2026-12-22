import React, { useEffect, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  Palette,
  RotateCcw,
  Shield,
  Sparkles,
  User,
  Users,
} from './ui/icons';
import {
  GM_ACCENT_COLORS,
  GM_ATTRIBUTE_MAX,
  GM_ATTRIBUTE_META,
  GM_ATTRIBUTE_MIN,
  GM_ATTRIBUTE_POINTS_BUDGET,
  GM_AVATAR_OPTIONS,
  GM_HAIR_COLORS,
  GM_MANAGEMENT_STYLES,
  GM_ORIGINS,
  GM_PORTRAIT_LIBRARY,
  GM_SECONDARY_COLORS,
  GM_SKIN_TONES,
} from '../data/gms';
import { COUNTRIES } from '../data/brands';
import {
  getGmAttributesRemainingPoints,
  getGmGameplayBonuses,
  sumGmAttributes,
} from '../engine/gmSystem';
import { CountryCode, GmAttributes, GmProfile, WrestlerAvatarSpec } from '../types/game';
import { GmPortrait } from './GmPortrait';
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

type CreatorTab = 'retrato' | 'identidad' | 'rostro' | 'rasgos' | 'vestuario';

export const GmAvatarCreator: React.FC<GmAvatarCreatorProps> = ({
  value,
  onChange,
  mode = 'create',
  onSave,
  saveLabel = 'Guardar Cambios del GM',
  onAgeValidityChange,
}) => {
  const [tab, setTab] = useState<CreatorTab>('retrato');
  const [portraitFilter, setPortraitFilter] = useState<'ALL' | 'M' | 'F' | 'REGION'>('ALL');
  const [useCustomSvg, setUseCustomSvg] = useState<boolean>(!value.portraitUrl);
  const [ageDraft, setAgeDraft] = useState<string>(String(value.age ?? 35));
  const [ageTouched, setAgeTouched] = useState<boolean>(false);

  useEffect(() => {
    setAgeDraft(String(value.age ?? 35));
  }, [value.age]);

  const ageCheck = validateGmAgeDraft(ageDraft);

  useEffect(() => {
    onAgeValidityChange?.(ageCheck.valid);
  }, [ageCheck.valid, onAgeValidityChange]);

  const commitAgeDraft = (raw: string) => {
    setAgeTouched(true);
    const check = validateGmAgeDraft(raw);
    if (!check.valid || check.value === null) {
      // Do NOT silently restore old value when empty or invalid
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

  const updateAvatar = (patch: Partial<WrestlerAvatarSpec>) => {
    setUseCustomSvg(true);
    onChange({
      ...value,
      portraitUrl: undefined,
      avatar: {
        ...value.avatar,
        ...patch,
      },
    });
  };

  const handleSelectPortrait = (url: string, gender: 'M' | 'F') => {
    setUseCustomSvg(false);
    onChange({
      ...value,
      gender,
      portraitUrl: url,
      avatar: {
        ...value.avatar,
        facialHair: gender === 'F' ? 'none' : value.avatar.facialHair,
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
    const accent = pick(GM_ACCENT_COLORS);
    const sec = pick(GM_SECONDARY_COLORS);
    const matchingPortraits = GM_PORTRAIT_LIBRARY.filter((p) => p.gender === value.gender);
    const chosenPortrait = pick(matchingPortraits.length > 0 ? matchingPortraits : GM_PORTRAIT_LIBRARY);
    const useMask = Boolean(chosenPortrait.masked);

    if (useCustomSvg) {
      onChange({
        ...value,
        accentColor: accent,
        portraitUrl: undefined,
        avatar: {
          ...value.avatar,
          faceShape: pick(GM_AVATAR_OPTIONS.faceShapes).id,
          skinTone: pick(GM_SKIN_TONES).hex,
          hairStyle: pick(GM_AVATAR_OPTIONS.hairStyles).id,
          hairColor: pick(GM_HAIR_COLORS).hex,
          facialHair: value.gender === 'F' ? 'none' : pick(GM_AVATAR_OPTIONS.facialHairs).id,
          eyewear: useMask ? 'none' : pick(GM_AVATAR_OPTIONS.eyewears).id,
          maskType: useMask ? pick(GM_AVATAR_OPTIONS.maskTypes.slice(1)).id : 'none',
          facePaint: 'none',
          scar: Math.random() < 0.2 ? pick(GM_AVATAR_OPTIONS.scars.slice(1)).id : 'none',
          gearStyle: pick(GM_AVATAR_OPTIONS.gearStyles).id,
          secondaryColor: sec.hex,
        },
      });
    } else {
      onChange({
        ...value,
        accentColor: accent,
        portraitUrl: chosenPortrait.url,
      });
    }
  };

  const filteredPortraits = GM_PORTRAIT_LIBRARY.filter((entry) => {
    if (portraitFilter === 'M') return entry.gender === 'M';
    if (portraitFilter === 'F') return entry.gender === 'F';
    if (portraitFilter === 'REGION') return entry.regions.includes(value.nationality);
    return true;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Preview Studio Column */}
      <div className="lg:col-span-4 space-y-4">
        <div
          className="rounded-xl bg-[#10151F] border p-4 space-y-3"
          style={{ borderColor: `${value.accentColor}66` }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Retrato Ejecutivo
            </span>
            <button
              type="button"
              onClick={handleRandomizeLook}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#E5A93C]" />
              Aleatorio
            </button>
          </div>

          <div className="flex justify-center">
            <div
              className="w-44 h-48 sm:w-48 sm:h-52 rounded-xl overflow-hidden border-2 bg-[#0B0E14] shadow-xl"
              style={{ borderColor: value.accentColor }}
            >
              <GmPortrait
                portraitUrl={value.portraitUrl}
                avatar={value.avatar}
                accentColor={value.accentColor}
                name={value.name || 'GM'}
                age={value.age}
                gender={value.gender}
                forceSvg={useCustomSvg}
                className="w-full h-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#0B0E14] border border-white/10">
            <button
              type="button"
              onClick={() => {
                setUseCustomSvg(false);
                if (!value.portraitUrl) {
                  const fallback =
                    GM_PORTRAIT_LIBRARY.find(
                      (p) => p.gender === value.gender && p.regions.includes(value.nationality)
                    ) ??
                    GM_PORTRAIT_LIBRARY.find((p) => p.gender === value.gender) ??
                    GM_PORTRAIT_LIBRARY[0];
                  onChange({ ...value, portraitUrl: fallback.url });
                }
                setTab('retrato');
              }}
              className={`py-1.5 px-2 rounded text-xs font-semibold transition-colors cursor-pointer ${
                !useCustomSvg
                  ? 'bg-[#E5A93C] text-[#0B0E14]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Retrato Estudio
            </button>
            <button
              type="button"
              onClick={() => {
                setUseCustomSvg(true);
                onChange({ ...value, portraitUrl: undefined });
                if (tab === 'retrato') setTab('rostro');
              }}
              className={`py-1.5 px-2 rounded text-xs font-semibold transition-colors cursor-pointer ${
                useCustomSvg
                  ? 'bg-[#38BDF8] text-[#0B0E14]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Avatar SVG
            </button>
          </div>

          <div className="text-center space-y-1">
            <div className="font-display text-xl font-bold text-white tracking-wide leading-tight">
              {value.name || 'Nuevo General Manager'}
            </div>
            <div className="text-xs font-semibold text-[#E5A93C]">
              "{value.alias || 'Sin Alias'}"
            </div>
            <div className="text-xs text-slate-400">
              {COUNTRIES[value.nationality]?.name} · {value.age} años ·{' '}
              {value.gender === 'F' ? 'Directora' : 'Director'}
            </div>
          </div>

          <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 rounded-lg bg-white/[0.03] border border-white/5">
              <div className="text-xs uppercase tracking-wider text-slate-400">Origen</div>
              <div className="font-bold text-slate-100 truncate">{activeOrigin.label}</div>
            </div>
            <div className="p-2 rounded-lg bg-white/[0.03] border border-white/5">
              <div className="text-xs uppercase tracking-wider text-slate-400">Estilo</div>
              <div className="font-bold text-slate-100 truncate">{activeStyle.label}</div>
            </div>
          </div>
        </div>

        {/* Live Gameplay Perks Summary */}
        <div className="rounded-xl bg-[#10151F] border border-white/10 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
              Impacto Real en Partida
            </span>
            <span className="text-xs font-mono-tabular font-bold text-[#E5A93C]">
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
      <div className="lg:col-span-8 space-y-4">
        <div className="flex overflow-x-auto gap-1.5 bg-[#0E131D] p-1.5 rounded-xl border border-white/10 no-scrollbar sm:flex-wrap sm:overflow-visible">
          {(
            [
              { id: 'retrato', label: 'Retrato', icon: ImageIcon },
              { id: 'identidad', label: 'Identidad', icon: User },
              { id: 'rostro', label: 'Rostro SVG', icon: Sparkles },
              { id: 'rasgos', label: 'Accesorios', icon: Shield },
              { id: 'vestuario', label: 'Vestuario', icon: Palette },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`shrink-0 sm:flex-1 sm:min-w-[108px] min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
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

        {tab === 'retrato' && (
          <div className="space-y-4 rounded-xl bg-[#10151F] border border-white/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  Galería de Retratos Ejecutivos (Estilo Luchadores)
                </h3>
                <p className="text-xs text-slate-400">
                  Elige una ilustración oficial de estudio para tu GM o cambia a Avatar SVG si prefieres diseñarlo por capas.
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'ALL', label: 'Todos' },
                    { id: 'M', label: 'Masculino' },
                    { id: 'F', label: 'Femenino' },
                    { id: 'REGION', label: `Región (${COUNTRIES[value.nationality]?.flagLabel})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPortraitFilter(f.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      portraitFilter === f.id
                        ? 'bg-[#1B2230] border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredPortraits.map((entry) => {
                const selected = !useCustomSvg && value.portraitUrl === entry.url;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => handleSelectPortrait(entry.url, entry.gender)}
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
                      <div className="text-xs font-bold text-white truncate">{entry.label}</div>
                      <div className="text-xs text-slate-400 truncate">{entry.archetype}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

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
                      className={`py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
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
                  className="w-full px-2.5 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs font-semibold text-white focus:border-[#E5A93C] focus:outline-none"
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
                        {selected && <Check className="w-3.5 h-3.5 text-[#E5A93C]" />}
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

            {/* GM Attribute Distribution */}
            <div className="pt-2 border-t border-white/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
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
                          onClick={() => handleAdjustAttribute(meta.key, -1)}
                          className="w-7 h-7 rounded-md bg-white/5 hover:bg-white/15 disabled:opacity-35 text-sm font-bold text-white border border-white/10 cursor-pointer disabled:cursor-not-allowed"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          disabled={val >= GM_ATTRIBUTE_MAX || remainingPoints <= 0}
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

        {tab === 'rostro' && (
          <div className="space-y-4 rounded-xl bg-[#10151F] border border-white/10 p-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Forma del Rostro
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {GM_AVATAR_OPTIONS.faceShapes.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateAvatar({ faceShape: opt.id })}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      value.avatar.faceShape === opt.id
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Tono de Piel
              </div>
              <div className="flex flex-wrap gap-2.5">
                {GM_SKIN_TONES.map((tone) => {
                  const active = value.avatar.skinTone === tone.hex;
                  return (
                    <button
                      key={tone.hex}
                      type="button"
                      aria-label={tone.label}
                      title={tone.label}
                      onClick={() => updateAvatar({ skinTone: tone.hex })}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-[#E5A93C] bg-[#E5A93C]/15 text-white font-bold'
                          : 'border-white/10 bg-[#0B0E14] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/20"
                        style={{ backgroundColor: tone.hex }}
                      />
                      {tone.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Estilo de Cabello
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {GM_AVATAR_OPTIONS.hairStyles.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateAvatar({ hairStyle: opt.id })}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      value.avatar.hairStyle === opt.id
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Color de Cabello y Barba
              </div>
              <div className="flex flex-wrap gap-2">
                {GM_HAIR_COLORS.map((c) => {
                  const active = value.avatar.hairColor === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      onClick={() => updateAvatar({ hairColor: c.hex })}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-[#E5A93C] bg-[#E5A93C]/15 text-white font-bold'
                          : 'border-white/10 bg-[#0B0E14] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/25"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Vello Facial
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {GM_AVATAR_OPTIONS.facialHairs.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateAvatar({ facialHair: opt.id })}
                    className={`px-2.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      value.avatar.facialHair === opt.id
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'rasgos' && (
          <div className="space-y-4 rounded-xl bg-[#10151F] border border-white/10 p-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Lentes y Visores
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {GM_AVATAR_OPTIONS.eyewears.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateAvatar({ eyewear: opt.id })}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      value.avatar.eyewear === opt.id
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Máscara Luchística (Avatar SVG)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {GM_AVATAR_OPTIONS.maskTypes.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateAvatar({ maskType: opt.id })}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      value.avatar.maskType === opt.id
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Pintura Facial
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {GM_AVATAR_OPTIONS.facePaints.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateAvatar({ facePaint: opt.id })}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      value.avatar.facePaint === opt.id
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Marcas de Batalla / Cicatrices
              </div>
              <div className="grid grid-cols-3 gap-2">
                {GM_AVATAR_OPTIONS.scars.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateAvatar({ scar: opt.id })}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      value.avatar.scar === opt.id
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'vestuario' && (
          <div className="space-y-4 rounded-xl bg-[#10151F] border border-white/10 p-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Atuendo de General Manager (Avatar SVG)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {GM_AVATAR_OPTIONS.gearStyles.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateAvatar({ gearStyle: opt.id })}
                    className={`px-3 py-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      value.avatar.gearStyle === opt.id
                        ? 'bg-[#E5A93C]/20 border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Color Principal (Marco / Solapa)
              </div>
              <div className="flex flex-wrap gap-2.5">
                {GM_ACCENT_COLORS.map((hex) => {
                  const active = value.accentColor === hex;
                  return (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Color principal ${hex}`}
                      onClick={() => onChange({ ...value, accentColor: hex })}
                      className={`w-9 h-9 rounded-lg border-2 transition-transform cursor-pointer ${
                        active ? 'border-white scale-110 shadow-lg' : 'border-white/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Color Secundario (Corbata / Detalles SVG)
              </div>
              <div className="flex flex-wrap gap-2">
                {GM_SECONDARY_COLORS.map((c) => {
                  const active = value.avatar.secondaryColor === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => updateAvatar({ secondaryColor: c.hex })}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-[#E5A93C] bg-[#E5A93C]/15 text-white font-bold'
                          : 'border-white/10 bg-[#0B0E14] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/25"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {mode === 'edit' && onSave && (
              <div className="pt-2 border-t border-white/10 flex justify-end">
                <button
                  type="button"
                  onClick={onSave}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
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
