import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Check, RefreshCw, Sparkles } from './ui/icons';
import {
  BRAND_COLOR_OPTIONS,
  COUNTRIES,
  FOCUS_DESCRIPTIONS,
  PERSONALITY_EFFECTS,
  PORTRAIT_LIBRARY,
} from '../data/brands';
import {
  getPortraitEntry,
  getPortraitStudioVariant,
  pickBestPortraitForWrestler,
} from '../data/portraits';
import { assetUrl } from '../utils/assets';
import {
  Alignment,
  BrandConfig,
  BrandFocus,
  CardPosition,
  CountryCode,
  Division,
  Gender,
  Wrestler,
  WrestlerPersonality,
  WrestlingStyle,
} from '../types/game';
import { soundEngine } from '../utils/audio';
import { useOverlay } from './ui/useOverlay';

interface EditBrandModalProps {
  brand: BrandConfig;
  onSave: (updated: BrandConfig) => void;
  onClose: () => void;
}

export const EditBrandModal: React.FC<EditBrandModalProps> = ({
  brand,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(brand.name);
  const [shortCode, setShortCode] = useState(brand.shortCode);
  const [country, setCountry] = useState<CountryCode>(brand.country);
  const [city, setCity] = useState<string>(brand.city || COUNTRIES[brand.country].cities[0]);
  const [focus, setFocus] = useState<BrandFocus>(brand.focus);
  const [primaryColor, setPrimaryColor] = useState(brand.primaryColor);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playSignContract();
    onSave({
      ...brand,
      name: name.trim() || brand.name,
      shortCode: (shortCode.trim() || brand.shortCode).slice(0, 3).toUpperCase(),
      country,
      city,
      focus,
      primaryColor,
    });
    onClose();
  };

  const backdropPointerDownRef = useRef(false);
  const { isPrimaryBackdrop } = useOverlay(true, onClose, {
    lockScroll: true,
    dimBackdrop: true,
    closeOnEscape: true,
  });

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personalizar Marca"
      className={`fixed inset-0 z-[70] ${
        isPrimaryBackdrop ? 'bg-black/75 backdrop-blur-sm' : 'bg-black/70'
      } flex items-center justify-center p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] overscroll-contain`}
      onPointerDown={(e) => {
        backdropPointerDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropPointerDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropPointerDownRef.current = false;
      }}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-[#141923] border border-white/15 p-4 sm:p-6 space-y-4 sm:space-y-5 max-h-[84dvh] sm:max-h-[90dvh] overflow-y-auto overscroll-contain shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h3 className="font-display text-2xl font-bold text-white">Personalizar Marca</h3>
            <p className="text-xs text-slate-400">
              Edita el nombre, país, ciudad sede, color corporativo y enfoque del producto
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar editor de marca"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg bg-[#1B2230] text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs text-slate-300 mb-1">Nombre de la Marca</label>
              <input
                type="text"
                maxLength={28}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E5A93C]"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Siglas</label>
              <input
                type="text"
                maxLength={3}
                value={shortCode}
                onChange={(e) => setShortCode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-sm text-white uppercase focus:outline-none focus:border-[#E5A93C]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-8">
              <label className="block text-xs text-slate-300 mb-1.5">
                País Sede (Define tus rivales nacionales)
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {(Object.keys(COUNTRIES) as CountryCode[]).map((cKey) => {
                  const c = COUNTRIES[cKey];
                  const active = country === cKey;
                  return (
                    <button
                      key={cKey}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setCountry(cKey);
                        setCity(COUNTRIES[cKey].cities[0]);
                      }}
                      className={`py-2 px-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer truncate ${
                        active
                          ? 'bg-[#1B2230] border-[#E5A93C] text-white'
                          : 'bg-[#0B0E14] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {c.flagLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-4">
              <label className="block text-xs text-slate-300 mb-1.5">Ciudad Sede</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
              >
                {COUNTRIES[country].cities.map((ct) => (
                  <option key={ct} value={ct}>
                    {ct}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5">Color Principal</label>
            <div className="flex flex-wrap gap-2">
              {BRAND_COLOR_OPTIONS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setPrimaryColor(c.hex)}
                  className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 cursor-pointer ${
                    primaryColor === c.hex
                      ? 'bg-[#1B2230] border-white text-white'
                      : 'bg-[#0B0E14] border-white/10 text-slate-400'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-sm shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5">Identidad del Producto</label>
            <div className="space-y-2">
              {(['tecnica', 'espectaculo', 'caos'] as BrandFocus[]).map((fk) => (
                <button
                  key={fk}
                  type="button"
                  onClick={() => setFocus(fk)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                    focus === fk
                      ? 'bg-[#1B2230] border-[#E5A93C]'
                      : 'bg-[#0B0E14] border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{FOCUS_DESCRIPTIONS[fk].label}</span>
                    <span className="text-[#E5A93C]">{FOCUS_DESCRIPTIONS[fk].bonusText}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-white/15 text-xs text-slate-300 hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};

interface EditWrestlerModalProps {
  wrestler: Wrestler | null;
  photoUsage?: Record<string, { id: string; name: string }>;
  defaultNationality?: CountryCode;
  womensDivisionUnlocked?: boolean;
  onSave: (data: {
    id?: string;
    name: string;
    alias: string;
    bio: string;
    age: number;
    gender: Gender;
    division: Division;
    cardPosition: CardPosition;
    nationality: CountryCode;
    personality: WrestlerPersonality;
    finisher: string;
    alignment: Alignment;
    style: WrestlingStyle;
    portraitUrl: string;
    accentColor: string;
  }) => void;
  onClose: () => void;
}

export const EditWrestlerModal: React.FC<EditWrestlerModalProps> = ({
  wrestler,
  photoUsage = {},
  defaultNationality = 'MX',
  womensDivisionUnlocked = true,
  onSave,
  onClose,
}) => {
  const isNew = !wrestler;
  const womenBlocked = isNew && womensDivisionUnlocked === false;
  const usedPhotoSet = useMemo(() => new Set(Object.keys(photoUsage)), [photoUsage]);
  const initialGender: Gender = wrestler?.gender ?? 'M';
  const initialStyle: WrestlingStyle = wrestler?.style ?? 'Técnico';
  const initialNat: CountryCode = wrestler?.nationality ?? defaultNationality;
  const initialAge: number = wrestler?.age ?? 23;

  const firstFreePhoto = useMemo(
    () =>
      pickBestPortraitForWrestler(
        {
          id: wrestler?.id ?? `new_${initialNat}_${initialGender}`,
          gender: initialGender,
          style: initialStyle,
          nationality: initialNat,
          age: initialAge,
        },
        usedPhotoSet
      ),
    [wrestler?.id, initialNat, initialGender, initialStyle, initialAge, usedPhotoSet]
  );

  const [name, setName] = useState(wrestler?.name ?? '');
  const [alias, setAlias] = useState(wrestler?.alias ?? '');
  const [bio, setBio] = useState(wrestler?.bio ?? '');
  const [age, setAge] = useState<number>(initialAge);
  const [ageDraft, setAgeDraft] = useState<string>(String(initialAge));
  const [gender, setGender] = useState<Gender>(initialGender);
  const [division, setDivision] = useState<Division>(wrestler?.division ?? 'Masculina');
  const [cardPosition, setCardPosition] = useState<CardPosition>(
    wrestler?.cardPosition ?? 'Media Cartelera'
  );
  const [nationality, setNationality] = useState<CountryCode>(initialNat);
  const [personality, setPersonality] = useState<WrestlerPersonality>(
    wrestler?.personality ?? 'Guerrero Estoico'
  );
  const [finisher, setFinisher] = useState(wrestler?.finisher ?? 'Impacto Final');
  const [alignment, setAlignment] = useState<Alignment>(wrestler?.alignment ?? 'Face');
  const [style, setStyle] = useState<WrestlingStyle>(initialStyle);
  const [portraitUrl, setPortraitUrl] = useState<string>(
    wrestler?.portraitUrl || firstFreePhoto
  );
  const [accentColor, setAccentColor] = useState(wrestler?.accentColor ?? '#E5A93C');

  const sortedPortraits = useMemo(() => {
    return [...PORTRAIT_LIBRARY].sort((a, b) => {
      const aGenderMatch = a.gender === gender ? 0 : 1;
      const bGenderMatch = b.gender === gender ? 0 : 1;
      if (aGenderMatch !== bGenderMatch) return aGenderMatch - bGenderMatch;
      const aUsed = photoUsage[a.url] && photoUsage[a.url].id !== wrestler?.id ? 1 : 0;
      const bUsed = photoUsage[b.url] && photoUsage[b.url].id !== wrestler?.id ? 1 : 0;
      return aUsed - bUsed;
    });
  }, [gender, photoUsage, wrestler?.id]);

  const previewVariant = useMemo(
    () =>
      getPortraitStudioVariant({
        id: wrestler?.id ?? `new_${name || 'prospect'}`,
        portraitUrl,
        accentColor,
      }),
    [wrestler?.id, name, portraitUrl, accentColor]
  );

  const styles: WrestlingStyle[] = ['Powerhouse', 'Aéreo', 'Técnico', 'Brawler', 'Showman'];
  const personalities = Object.keys(PERSONALITY_EFFECTS) as WrestlerPersonality[];
  const cardPositions: CardPosition[] = [
    'Estelar',
    'Co-Estelar',
    'Media Cartelera',
    'Apertura',
    'Desarrollo',
  ];

  const handleGenderChange = (nextGender: Gender) => {
    setGender(nextGender);
    if (nextGender === 'F') {
      setDivision('Femenina');
    } else if (division === 'Femenina') {
      setDivision('Masculina');
    }
    const currentMeta = getPortraitEntry(portraitUrl);
    if (!currentMeta || currentMeta.gender !== nextGender) {
      setPortraitUrl(
        pickBestPortraitForWrestler(
          {
            id: wrestler?.id ?? `new_${nationality}_${nextGender}`,
            gender: nextGender,
            style,
            nationality,
            age,
          },
          usedPhotoSet
        )
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    soundEngine.playSignContract();
    onSave({
      id: wrestler?.id,
      name: name.trim(),
      alias: alias.trim() || 'Nueva Superestrella',
      bio:
        bio.trim() ||
        `${name.trim()} llegó desde la academia con un estilo ${style} implacable y la mira puesta en el campeonato.`,
      age: Math.max(19, Math.min(44, Number(ageDraft) || age)),
      gender,
      division: gender === 'F' ? 'Femenina' : division === 'Femenina' ? 'Masculina' : division,
      cardPosition,
      nationality,
      personality,
      finisher: finisher.trim() || 'Golpe Final',
      alignment,
      style,
      portraitUrl,
      accentColor,
    });
    onClose();
  };

  const backdropPointerDownRef = useRef(false);
  const { isPrimaryBackdrop } = useOverlay(true, onClose, {
    lockScroll: true,
    dimBackdrop: true,
    closeOnEscape: true,
  });

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Crear Luchador en Academia' : `Personalizar a ${wrestler.name}`}
      className={`fixed inset-0 z-[70] ${
        isPrimaryBackdrop ? 'bg-black/75 backdrop-blur-sm' : 'bg-black/70'
      } flex items-center justify-center p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] overscroll-contain`}
      onPointerDown={(e) => {
        backdropPointerDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropPointerDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropPointerDownRef.current = false;
      }}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#141923] border border-white/15 p-4 sm:p-6 space-y-4 sm:space-y-5 max-h-[84dvh] sm:max-h-[90dvh] overflow-y-auto overscroll-contain shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h3 className="font-display text-2xl font-bold text-white">
              {isNew ? 'Crear Luchador en Academia ($18,000)' : `Personalizar a ${wrestler.name}`}
            </h3>
            <p className="text-xs text-slate-400">
              Retrato oficial de estudio personalizado con iluminación de marca y perfil completo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar editor de luchador"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg bg-[#1B2230] text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Studio Portrait Preview Banner */}
          <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className="relative w-16 h-20 rounded-xl overflow-hidden border bg-[#141923] shrink-0"
                style={{ borderColor: accentColor }}
              >
                <img
                  src={assetUrl(portraitUrl || firstFreePhoto)}
                  alt={name || 'Prospecto'}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  style={{ filter: previewVariant.filterCss }}
                  className={`w-full h-full object-cover object-top ${
                    previewVariant.mirror ? '-scale-x-100' : ''
                  }`}
                />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `radial-gradient(circle at 86% 14%, ${accentColor}30 0%, transparent 48%), linear-gradient(180deg, transparent 62%, rgba(8,11,16,0.5) 100%)`,
                  }}
                />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Retrato de Estudio Oficial
                </div>
                <p className="text-xs text-slate-400 mt-0.5 max-w-xs leading-relaxed">
                  {getPortraitEntry(portraitUrl)?.label ??
                    'Retrato de alta definición adaptado al estilo y atuendo del luchador.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPortraitUrl(
                  pickBestPortraitForWrestler(
                    {
                      id: `${wrestler?.id ?? 'new'}_${Date.now()}`,
                      gender,
                      style,
                      nationality,
                      age,
                    },
                    usedPhotoSet
                  )
                );
              }}
              className="px-3 py-2 rounded-lg border border-white/15 bg-[#141923] text-xs font-semibold text-slate-200 hover:border-[#E5A93C] hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#E5A93C]" />
              Sugerir Retrato Ideal
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Nombre</label>
              <input
                type="text"
                required
                maxLength={24}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. León Dorado"
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E5A93C]"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Apodo / Alias</label>
              <input
                type="text"
                maxLength={24}
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                placeholder="Ej. El Inmortal"
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E5A93C]"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Movimiento Final</label>
              <input
                type="text"
                maxLength={24}
                value={finisher}
                onChange={(e) => setFinisher(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E5A93C]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">Género</label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#0B0E14] border border-white/10">
                <button
                  type="button"
                  onClick={() => handleGenderChange('M')}
                  className={`py-2 rounded-md text-xs font-medium cursor-pointer ${
                    gender === 'M' ? 'bg-[#1B2230] text-white' : 'text-slate-400'
                  }`}
                >
                  Masculino
                </button>
                <button
                  type="button"
                  disabled={womenBlocked}
                  onClick={() => handleGenderChange('F')}
                  title={womenBlocked ? 'Inaugura la División Femenil primero en Roster' : undefined}
                  className={`py-2 rounded-md text-xs font-medium ${
                    womenBlocked
                      ? 'text-slate-600 opacity-50 cursor-not-allowed'
                      : gender === 'F'
                      ? 'bg-[#1B2230] text-white cursor-pointer'
                      : 'text-slate-400 cursor-pointer'
                  }`}
                >
                  {womenBlocked ? 'Femenino (Bloq.)' : 'Femenino'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">División</label>
              <select
                value={gender === 'F' ? 'Femenina' : 'Masculina'}
                disabled
                onChange={(e) => setDivision(e.target.value as Division)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white disabled:opacity-75 focus:outline-none focus:border-[#E5A93C]"
              >
                {gender === 'F' ? (
                  <option value="Femenina">Femenina (por género)</option>
                ) : (
                  <option value="Masculina">Masculina (por género)</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">Posición en Cartelera</label>
              <select
                value={cardPosition}
                onChange={(e) => setCardPosition(e.target.value as CardPosition)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
              >
                {cardPositions.map((cp) => (
                  <option key={cp} value={cp}>
                    {cp}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">Bando</label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#0B0E14] border border-white/10">
                {(['Face', 'Heel'] as Alignment[]).map((al) => (
                  <button
                    key={al}
                    type="button"
                    onClick={() => setAlignment(al)}
                    className={`py-2 rounded-md text-xs font-medium cursor-pointer ${
                      alignment === al ? 'bg-[#1B2230] text-white' : 'text-slate-400'
                    }`}
                  >
                    {al}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">Estilo de Lucha</label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value as WrestlingStyle)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
              >
                {styles.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">Personalidad</label>
              <select
                value={personality}
                onChange={(e) => setPersonality(e.target.value as WrestlerPersonality)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
              >
                {personalities.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1.5">País de Origen</label>
              <select
                value={nationality}
                onChange={(e) => setNationality(e.target.value as CountryCode)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
              >
                {(Object.keys(COUNTRIES) as CountryCode[]).map((ck) => (
                  <option key={ck} value={ck}>
                    {COUNTRIES[ck].flagLabel} · {COUNTRIES[ck].name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">
                Edad ({isNew ? 'Prospecto joven' : `Retiro est. ~${wrestler.retirementAge} años`})
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={ageDraft}
                disabled={!isNew}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/[^\d]/g, '').slice(0, 2);
                  setAgeDraft(cleaned);
                  const parsed = Number(cleaned);
                  if (cleaned && Number.isFinite(parsed)) {
                    setAge(Math.max(19, Math.min(44, parsed)));
                  }
                }}
                onBlur={() => {
                  const parsed = Number(ageDraft);
                  const clamped =
                    ageDraft.trim() && Number.isFinite(parsed)
                      ? Math.max(19, Math.min(44, parsed))
                      : initialAge;
                  setAge(clamped);
                  setAgeDraft(String(clamped));
                }}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white font-mono-tabular disabled:opacity-65 focus:outline-none focus:border-[#E5A93C]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs text-slate-300">Biografía e Historia</label>
              <span className="text-xs text-[#E5A93C]">
                Rasgo: {PERSONALITY_EFFECTS[personality]}
              </span>
            </div>
            <textarea
              rows={2}
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Describe su trasfondo, origen y motivación en el cuadrilátero..."
              className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5">Color de Atuendo</label>
            <div className="flex flex-wrap gap-2">
              {BRAND_COLOR_OPTIONS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setAccentColor(c.hex)}
                  className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 cursor-pointer ${
                    accentColor === c.hex
                      ? 'bg-[#1B2230] border-white text-white'
                      : 'bg-[#0B0E14] border-white/10 text-slate-400'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-sm shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs text-slate-300">
                Catálogo de Retratos Oficiales ({sortedPortraits.filter((p) => p.gender === gender).length} recomendados para {gender === 'F' ? 'Femenino' : 'Masculino'})
              </label>
              <span className="text-xs text-slate-400">
                Priorizamos retratos libres en tu roster
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 max-h-56 overflow-y-auto pr-1">
              {sortedPortraits.map((p) => {
                const selected = portraitUrl === p.url;
                const owner = photoUsage[p.url];
                const usedByTeammate = Boolean(owner && owner.id !== wrestler?.id);

                return (
                  <button
                    key={p.id}
                    type="button"
                    title={
                      usedByTeammate && owner
                        ? `${p.label} (También en uso por ${owner.name})`
                        : p.label
                    }
                    onClick={() => {
                      soundEngine.playClick();
                      setPortraitUrl(p.url);
                    }}
                    className={`relative rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      selected
                        ? 'border-[#E5A93C] scale-[1.03]'
                        : usedByTeammate
                        ? 'border-white/10 opacity-65 hover:opacity-100'
                        : 'border-white/15 opacity-90 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={assetUrl(p.url)}
                      alt={p.label}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full aspect-square object-cover object-top"
                    />
                    {usedByTeammate && owner && (
                      <div className="absolute inset-x-0 bottom-0 bg-black/80 px-1 py-0.5 text-center">
                        <span className="text-xs leading-tight text-amber-200 font-medium line-clamp-1">
                          {owner.name}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-white/15 text-xs text-slate-300 hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {isNew ? 'Contratar Prospecto ($18k)' : 'Guardar Luchador'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};
