import React, { useMemo, useState } from 'react';
import { Award, Plus, X, ShieldOff, Trophy, History, Trash2, Globe, AlertTriangle, Palette, Check } from './ui/icons';
import { CHAMPIONSHIP_BLUEPRINTS } from '../data/brands';
import { BELT_DESIGN_CATALOG, resolveBeltImageUrl } from '../data/wrestlerFactory';
import { isWrestlerEligibleForChampionship } from '../engine/simulator';
import { CareerState, ChampionshipDivision, Wrestler } from '../types/game';
import { WrestlerAvatar } from './WrestlerAvatar';
import { soundEngine } from '../utils/audio';
import { assetUrl } from '../utils/assets';
import { HoldToConfirmButton } from './ui';

interface ChampionshipsPanelProps {
  state: CareerState;
  onCreateChampionship: (params: {
    name: string;
    tier: 'principal' | 'secundario' | 'especial';
    division: ChampionshipDivision;
    prestigeBonus: number;
    cost: number;
    holderId: string | null;
    holderPartnerId?: string | null;
    imageUrl?: string;
  }) => void;
  onUpdateChampionshipDesign: (championshipId: string, imageUrl: string) => void;
  onSetChampionshipHolder: (
    championshipId: string,
    holderId: string | null,
    partnerId?: string | null
  ) => void;
  onRetireChampionship: (championshipId: string) => void;
  onOpenWrestlerProfile: (wrestler: Wrestler) => void;
  onOpenLeague?: (leagueId: string) => void;
  onOpenChampionshipProfile?: (championshipId: string) => void;
}

const BeltThumbnail: React.FC<{
  src?: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = 'w-20 h-20 rounded-xl' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${className} bg-gradient-to-br from-[#1B2230] to-[#0B0E14] border border-[#E5A93C]/40 flex flex-col items-center justify-center shrink-0 text-[#E5A93C]`}
      >
        <Award className="w-6 h-6" />
      </div>
    );
  }

  return (
    <div className={`${className} rs-belt-shimmer border border-[#E5A93C]/40 shrink-0 bg-[#0B0E14]`}>
      <img
        src={assetUrl(src)}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};

export const ChampionshipsPanel: React.FC<ChampionshipsPanelProps> = ({
  state,
  onCreateChampionship,
  onUpdateChampionshipDesign,
  onSetChampionshipHolder,
  onRetireChampionship,
  onOpenWrestlerProfile,
  onOpenLeague,
  onOpenChampionshipProfile,
}) => {
  const [creating, setCreating] = useState(false);
  const [titleName, setTitleName] = useState('');
  const [selectedBlueprintIdx, setSelectedBlueprintIdx] = useState(0);
  const [selectedDesignUrl, setSelectedDesignUrl] = useState<string>(() =>
    resolveBeltImageUrl({
      division: CHAMPIONSHIP_BLUEPRINTS[0].division,
      tier: CHAMPIONSHIP_BLUEPRINTS[0].tier,
    })
  );
  const [designManuallyPicked, setDesignManuallyPicked] = useState(false);
  const [initialHolderId, setInitialHolderId] = useState<string>('');
  const [initialPartnerId, setInitialPartnerId] = useState<string>('');
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [editingDesignId, setEditingDesignId] = useState<string | null>(null);
  const [rankingTab, setRankingTab] = useState<'none' | 'belts' | 'p4p'>('none');

  const bp = CHAMPIONSHIP_BLUEPRINTS[selectedBlueprintIdx];
  const womensLocked = state.womensDivisionUnlocked === false;
  const activeDesignMeta =
    BELT_DESIGN_CATALOG.find((d) => d.imageUrl === selectedDesignUrl) ?? BELT_DESIGN_CATALOG[0];

  const globalBelts = useMemo(() => {
    const playerBelts = state.championships.map((c) => {
      const holder = c.holderId ? state.roster.find((w) => w.id === c.holderId) ?? null : null;
      return {
        id: c.id,
        name: c.name,
        company: state.brand.name,
        leagueId: 'player',
        division: c.division,
        prestige: c.prestige ?? 65,
        holder,
        holderName: holder?.name ?? 'Vacante',
        imageUrl: c.imageUrl,
        isPlayer: true,
      };
    });
    const rivalBelts = state.leagues.flatMap((lg) =>
      lg.championships.map((c) => {
        const holder = c.holderId ? lg.roster.find((w) => w.id === c.holderId) ?? null : null;
        return {
          id: c.id,
          name: c.name,
          company: lg.name,
          leagueId: lg.id,
          division: c.division,
          prestige: c.prestige ?? 65,
          holder,
          holderName: holder?.name ?? lg.championName ?? 'Vacante',
          imageUrl: c.imageUrl,
          isPlayer: false,
        };
      })
    );
    return [...playerBelts, ...rivalBelts]
      .sort((a, b) => b.prestige - a.prestige)
      .slice(0, 15);
  }, [state.championships, state.roster, state.leagues, state.brand.name]);

  const globalP4P = useMemo(() => {
    const all = [
      ...state.roster.map((w) => ({ w, company: state.brand.name, leagueId: 'player', isPlayer: true })),
      ...state.leagues.flatMap((lg) =>
        lg.roster.map((w) => ({ w, company: lg.name, leagueId: lg.id, isPlayer: false }))
      ),
    ];
    return all
      .filter((x) => !x.w.retired)
      .sort((a, b) => (b.w.ovr ?? 70) - (a.w.ovr ?? 70) || b.w.popularity - a.w.popularity)
      .slice(0, 15);
  }, [state.roster, state.leagues, state.brand.name]);

  const eligibleForBlueprint = useMemo(
    () =>
      state.roster.filter((w) => {
        if (w.originLeagueName && w.originLeagueId !== 'player') return false;
        if (bp.division === 'Femenina') return w.gender === 'F';
        if (bp.division === 'Masculina' || bp.division === 'Crucero') return w.gender === 'M';
        return true;
      }),
    [state.roster, bp.division]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleName.trim() || state.budget < bp.cost) return;
    if (bp.division === 'Femenina' && womensLocked) return;
    soundEngine.playSignContract();
    onCreateChampionship({
      name: titleName.trim(),
      tier: bp.tier,
      division: bp.division,
      prestigeBonus: bp.prestigeBonus,
      cost: bp.cost,
      holderId: initialHolderId || null,
      holderPartnerId: bp.division === 'Parejas' && initialPartnerId ? initialPartnerId : null,
      imageUrl: selectedDesignUrl,
    });
    setTitleName('');
    setInitialHolderId('');
    setInitialPartnerId('');
    setDesignManuallyPicked(false);
    setCreating(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-[#E5A93C]" />
            Campeonatos de {state.brand.name} ({state.championships.length})
          </h2>
          <p className="text-xs text-slate-400">
            Cinturones con prestigio vivo, validación de división, retiro de vacantes y rankings globales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setRankingTab((cur) => (cur === 'belts' ? 'none' : 'belts'));
            }}
            className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              rankingTab === 'belts'
                ? 'bg-[#1B2230] border-[#E5A93C] text-[#E5A93C]'
                : 'bg-[#141923] border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            Top Cinturones
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setRankingTab((cur) => (cur === 'p4p' ? 'none' : 'p4p'));
            }}
            className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              rankingTab === 'p4p'
                ? 'bg-[#1B2230] border-[#E5A93C] text-[#E5A93C]'
                : 'bg-[#141923] border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            Top 15 P4P
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setCreating((v) => !v);
            }}
            className="px-4 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {creating ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {creating ? 'Cancelar' : 'Crear Nuevo Título'}
          </button>
        </div>
      </div>

      {/* Global Rankings Drawer */}
      {rankingTab !== 'none' && (
        <div className="rounded-2xl bg-[#141923] border border-[#E5A93C]/35 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-white">
              {rankingTab === 'belts'
                ? 'Ranking Mundial de Campeonatos (Por Prestigio)'
                : 'Ranking Mundial Libra por Libra — Top 15 (Por Global OVR)'}
            </h3>
            <button
              type="button"
              onClick={() => setRankingTab('none')}
              className="p-1.5 rounded-lg bg-[#0B0E14] text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {rankingTab === 'belts' ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {globalBelts.map((b, i) => (
                <div
                  key={b.id}
                  className={`p-3 rounded-xl border flex items-center gap-3 ${
                    b.isPlayer
                      ? 'bg-[#1B2230] border-[#E5A93C]/45'
                      : 'bg-[#0B0E14] border-white/10'
                  }`}
                >
                  <span className="font-mono-tabular text-xs font-bold text-[#E5A93C] w-5 shrink-0">
                    #{i + 1}
                  </span>
                  <BeltThumbnail
                    src={b.imageUrl}
                    alt={b.name}
                    className="w-10 h-10 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    {onOpenChampionshipProfile ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenChampionshipProfile(b.id);
                        }}
                        className="text-xs font-bold text-white hover:text-[#E5A93C] hover:underline truncate block max-w-full text-left cursor-pointer"
                      >
                        {b.name}
                      </button>
                    ) : (
                      <div className="text-xs font-bold text-white truncate">{b.name}</div>
                    )}
                    <div className="text-xs text-slate-400 truncate flex items-center gap-1">
                      {onOpenLeague ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenLeague(b.leagueId);
                          }}
                          className="text-sky-400 hover:text-[#E5A93C] hover:underline truncate cursor-pointer"
                        >
                          {b.company}
                        </button>
                      ) : (
                        <span className="truncate">{b.company}</span>
                      )}
                      <span>·</span>
                      {b.holder ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenWrestlerProfile(b.holder!);
                          }}
                          className="text-slate-300 hover:text-[#E5A93C] hover:underline truncate cursor-pointer"
                        >
                          {b.holderName}
                        </button>
                      ) : (
                        <span className="truncate">{b.holderName}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-tabular text-xs font-bold text-[#E5A93C]">
                      {b.prestige}/100
                    </div>
                    <div className="text-xs text-slate-500">{b.division}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {globalP4P.map(({ w, company, leagueId, isPlayer }, i) => (
                <div
                  key={w.id}
                  className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-colors ${
                    isPlayer
                      ? 'bg-[#1B2230] border-[#E5A93C]/45 hover:border-[#E5A93C]'
                      : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                  }`}
                >
                  <span className="font-mono-tabular text-xs font-bold text-[#E5A93C] w-5 shrink-0">
                    #{i + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenWrestlerProfile(w);
                    }}
                    aria-label={`Ver perfil de ${w.name}`}
                    className="shrink-0 cursor-pointer hover:opacity-90"
                  >
                    <WrestlerAvatar wrestler={w} size="sm" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onOpenWrestlerProfile(w);
                      }}
                      className="text-xs font-bold text-white hover:text-[#E5A93C] hover:underline truncate block max-w-full text-left cursor-pointer"
                    >
                      {w.name}
                    </button>
                    <div className="text-xs text-slate-400 truncate flex items-center gap-1">
                      {onOpenLeague ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenLeague(leagueId);
                          }}
                          className="text-sky-400 hover:text-[#E5A93C] hover:underline truncate cursor-pointer"
                        >
                          {company}
                        </button>
                      ) : (
                        <span className="truncate">{company}</span>
                      )}
                      <span className="shrink-0">· {w.division}</span>
                    </div>
                  </div>
                  <div className="px-2 py-0.5 rounded bg-[#E5A93C]/15 border border-[#E5A93C]/35 text-xs font-mono-tabular font-bold text-[#E5A93C] shrink-0">
                    {w.ovr}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Championship Form */}
      {creating && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-[#1B2230] border border-[#E5A93C]/45 p-5 space-y-4"
        >
          <div className="text-sm font-semibold text-white">
            Diseñar Nuevo Campeonato Oficial
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Nombre del Cinturón
              </label>
              <input
                type="text"
                required
                maxLength={36}
                value={titleName}
                onChange={(e) => setTitleName(e.target.value)}
                placeholder="Ej. Campeonato Peso Crucero"
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-sm text-white focus:outline-none focus:border-[#E5A93C]"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Campeón Inaugural (Opcional)
              </label>
              <select
                value={initialHolderId}
                onChange={(e) => setInitialHolderId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
              >
                <option value="">Dejar vacante (disputar en show)</option>
                {eligibleForBlueprint.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.division} · OVR {w.ovr})
                  </option>
                ))}
              </select>
            </div>

            {bp.division === 'Parejas' && (
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  Compañero de Pareja
                </label>
                <select
                  value={initialPartnerId}
                  onChange={(e) => setInitialPartnerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
                >
                  <option value="">Sin compañero aún</option>
                  {state.roster
                    .filter((w) => w.id !== initialHolderId)
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.alignment})
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {CHAMPIONSHIP_BLUEPRINTS.map((item, idx) => {
              const selected = selectedBlueprintIdx === idx;
              const disabledWomen = item.division === 'Femenina' && womensLocked;
              return (
                <button
                  key={item.label}
                  type="button"
                  disabled={disabledWomen}
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedBlueprintIdx(idx);
                    setInitialHolderId('');
                    if (!designManuallyPicked) {
                      setSelectedDesignUrl(
                        resolveBeltImageUrl({
                          division: item.division,
                          tier: item.tier,
                        })
                      );
                    }
                  }}
                  className={`text-left p-3 rounded-xl border transition-colors ${
                    disabledWomen
                      ? 'bg-[#0B0E14]/40 border-white/5 opacity-45 cursor-not-allowed'
                      : selected
                      ? 'bg-[#0B0E14] border-[#E5A93C] cursor-pointer'
                      : 'bg-[#0B0E14]/60 border-white/10 hover:border-white/25 cursor-pointer'
                  }`}
                >
                  <div className="text-xs font-semibold text-[#E5A93C]">
                    División {item.division}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-white mt-0.5">
                    <span className="truncate">{item.label}</span>
                  </div>
                  <div className="font-mono-tabular text-xs text-emerald-400 mt-1">
                    {disabledWomen
                      ? 'Requiere Div. Femenil'
                      : `$${item.cost.toLocaleString('es-ES')} · +${item.prestigeBonus.toFixed(2)}★`}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Belt Visual Design Gallery (13 designs) */}
          <div className="space-y-2.5 pt-1 border-t border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#E5A93C]" />
                Diseño del Cinturón ({BELT_DESIGN_CATALOG.length} disponibles)
              </div>
              <div className="text-xs text-[#E5A93C] font-medium">
                Seleccionado: {activeDesignMeta.name} ({activeDesignMeta.category})
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2.5">
              {BELT_DESIGN_CATALOG.map((design) => {
                const active = selectedDesignUrl === design.imageUrl;
                return (
                  <button
                    key={design.id}
                    type="button"
                    aria-label={`Elegir diseño ${design.name}`}
                    title={`${design.name} (${design.category})`}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedDesignUrl(design.imageUrl);
                      setDesignManuallyPicked(true);
                    }}
                    className={`group relative rounded-xl p-1 border transition-all cursor-pointer flex flex-col items-center gap-1 ${
                      active
                        ? 'bg-[#0B0E14] border-[#E5A93C] ring-1 ring-[#E5A93C]/50'
                        : 'bg-[#0B0E14]/65 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <BeltThumbnail
                      src={design.imageUrl}
                      alt={design.name}
                      className="w-full aspect-square rounded-lg"
                    />
                    <span className="text-xs text-slate-300 truncate w-full text-center px-0.5">
                      {design.name.split(' ')[0]}
                    </span>
                    {active && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#E5A93C] text-[#0B0E14] flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-slate-300">
              Costo de fabricación:{' '}
              <strong className="font-mono-tabular text-[#E5A93C]">
                ${bp.cost.toLocaleString('es-ES')}
              </strong>
            </span>
            <button
              type="submit"
              disabled={!titleName.trim() || state.budget < bp.cost || (bp.division === 'Femenina' && womensLocked)}
              className="px-5 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold transition-colors disabled:opacity-40 cursor-pointer"
            >
              Crear Campeonato (${bp.cost.toLocaleString('es-ES')})
            </button>
          </div>
        </form>
      )}

      {/* Championships Grid */}
      <div className="grid md:grid-cols-2 gap-4">
        {state.championships.map((champ) => {
          const holder = champ.holderId
            ? state.roster.find((w) => w.id === champ.holderId)
            : null;
          const partner = champ.holderPartnerId
            ? state.roster.find((w) => w.id === champ.holderPartnerId)
            : null;
          const reignWeeks = holder ? Math.max(1, state.week - (champ.wonWeek ?? 1) + 1) : 0;
          const hotPotatoRisk = Boolean(holder && reignWeeks < 4 && champ.defenses === 0);
          const beltPrestige = champ.prestige ?? 65;
          const topContenders = (champ.contenderIds ?? [])
            .map((id) => state.roster.find((w) => w.id === id))
            .filter((w): w is Wrestler => Boolean(w))
            .slice(0, 3);
          const showHist = expandedHistoryId === champ.id;
          const eligibleRoster = state.roster.filter(
            (w) =>
              (!w.originLeagueName || w.originLeagueId === 'player') &&
              isWrestlerEligibleForChampionship(w, champ)
          );
          const retireRefund = Math.round(((champ.creationCost ?? (champ.tier === 'principal' ? 85000 : 55000)) * 0.45) / 500) * 500;

          return (
            <div
              key={champ.id}
              className="rounded-2xl bg-[#141923] border border-white/10 p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                {onOpenChampionshipProfile ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenChampionshipProfile(champ.id);
                    }}
                    aria-label={`Ver ficha de ${champ.name}`}
                    className="shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                  >
                    <BeltThumbnail
                      src={champ.imageUrl}
                      alt={champ.name}
                      className="w-24 h-24 rounded-xl"
                    />
                  </button>
                ) : (
                  <BeltThumbnail
                    src={champ.imageUrl}
                    alt={champ.name}
                    className="w-24 h-24 rounded-xl"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#0B0E14] border border-white/10 text-xs text-slate-300">
                        Div. {champ.division === 'Crucero' ? 'Masculina' : champ.division}
                      </span>
                      {onOpenChampionshipProfile ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenChampionshipProfile(champ.id);
                          }}
                          className="font-display text-xl font-bold text-white hover:text-[#E5A93C] leading-tight truncate block text-left w-full cursor-pointer transition-colors mt-1"
                        >
                          {champ.name}
                        </button>
                      ) : (
                        <h3 className="font-display text-xl font-bold text-white leading-tight truncate mt-1">
                          {champ.name}
                        </h3>
                      )}
                    </div>
                    <div className="text-right shrink-0 px-2.5 py-1 rounded-lg bg-[#0B0E14] border border-[#E5A93C]/35">
                      <div className="font-mono-tabular text-xl font-extrabold leading-none text-[#E5A93C]">
                        {beltPrestige}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">Prest.</div>
                    </div>
                  </div>
                  {hotPotatoRisk && (
                    <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-xs font-semibold text-amber-300">
                      <AlertTriangle className="w-3 h-3" />
                      Riesgo cambio rápido
                    </div>
                  )}
                  {holder ? (
                    <div className="mt-2 flex items-center gap-2.5">
                      <WrestlerAvatar wrestler={holder} size="sm" />
                      {partner && <WrestlerAvatar wrestler={partner} size="sm" />}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenWrestlerProfile(holder)}
                            className="text-sm font-semibold text-white hover:text-[#E5A93C] truncate text-left cursor-pointer"
                          >
                            {holder.name}
                          </button>
                          {partner && (
                            <>
                              <span className="text-xs text-slate-500">&amp;</span>
                              <button
                                type="button"
                                onClick={() => onOpenWrestlerProfile(partner)}
                                className="text-sm font-semibold text-white hover:text-[#E5A93C] truncate text-left cursor-pointer"
                              >
                                {partner.name}
                              </button>
                            </>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 font-mono-tabular">
                          {reignWeeks} {reignWeeks === 1 ? 'sem.' : 'sem.'} · {champ.defenses} def.
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-xs text-amber-300">
                      Título vacante
                    </div>
                  )}
                </div>
              </div>

              {/* Assign / Vacate / Retire / History Bar */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select
                    aria-label={`Asignar campeón de ${champ.name}`}
                    value={champ.holderId ?? ''}
                    onChange={(e) => {
                      soundEngine.playSignContract();
                      const nextId = e.target.value || null;
                      const teamMatch =
                        nextId && champ.division === 'Parejas'
                          ? (state.tagTeams ?? []).find(
                              (t) => t.active && t.memberIds.includes(nextId)
                            )
                          : undefined;
                      const autoPartner =
                        teamMatch?.memberIds.find((id) => id !== nextId) ?? null;
                      onSetChampionshipHolder(champ.id, nextId, autoPartner);
                    }}
                    className="flex-1 min-w-[160px] min-h-[44px] px-3 py-1.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#E5A93C]"
                  >
                    <option value="">Vacante</option>
                    {eligibleRoster.map((w) => (
                      <option key={w.id} value={w.id}>
                        Coronar: {w.name} ({w.division === 'Crucero' ? 'Masculina' : w.division} · OVR {w.ovr})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setEditingDesignId(editingDesignId === champ.id ? null : champ.id);
                    }}
                    className={`min-h-[44px] px-3 py-1.5 rounded-lg border text-xs flex items-center gap-1 cursor-pointer transition-colors ${
                      editingDesignId === champ.id
                        ? 'bg-[#1B2230] border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    Diseño
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedHistoryId(showHist ? null : champ.id)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
                      showHist
                        ? 'bg-[#1B2230] border-[#E5A93C] text-[#E5A93C]'
                        : 'bg-[#0B0E14] border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    Detalles
                  </button>

                  {champ.holderId ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onSetChampionshipHolder(champ.id, null, null);
                      }}
                      className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[#0B0E14] border border-white/10 text-xs text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <ShieldOff className="w-3.5 h-3.5" />
                      Vacar
                    </button>
                  ) : (
                    state.championships.length > 1 && (
                      <HoldToConfirmButton
                        variant="button"
                        tone="danger"
                        holdMs={700}
                        holdLabel="Mantén para retirar..."
                        ariaLabel={`Retirar ${champ.name}`}
                        onConfirm={() => {
                          soundEngine.playClick();
                          onRetireChampionship(champ.id);
                        }}
                        className="min-h-[44px] px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/35 text-xs text-red-300 hover:bg-red-500/20 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Retirar (+${(retireRefund / 1000).toFixed(0)}k)
                      </HoldToConfirmButton>
                    )
                  )}
                </div>

                {editingDesignId === champ.id && (
                  <div className="p-3 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/35 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#E5A93C]">
                        Cambiar diseño visual de {champ.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingDesignId(null)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        Cerrar
                      </button>
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5">
                      {BELT_DESIGN_CATALOG.map((design) => {
                        const isCurrent = champ.imageUrl === design.imageUrl;
                        return (
                          <button
                            key={design.id}
                            type="button"
                            title={design.name}
                            aria-label={`Aplicar ${design.name} a ${champ.name}`}
                            onClick={() => {
                              soundEngine.playClick();
                              onUpdateChampionshipDesign(champ.id, design.imageUrl);
                              setEditingDesignId(null);
                            }}
                            className={`rounded-lg p-1 border flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
                              isCurrent
                                ? 'bg-[#1B2230] border-[#E5A93C]'
                                : 'bg-[#141923] border-white/10 hover:border-white/30'
                            }`}
                          >
                            <BeltThumbnail
                              src={design.imageUrl}
                              alt={design.name}
                              className="w-full aspect-square rounded"
                            />
                            <span className="text-xs text-slate-300 truncate w-full text-center">
                              {design.name.split(' ')[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {showHist && (
                  <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10 text-xs space-y-3">
                    <div className="grid sm:grid-cols-2 gap-3 pb-2.5 border-b border-white/10">
                      <div>
                        <div className="text-slate-400 font-medium mb-1 flex items-center gap-1">
                          <Trophy className="w-3 h-3 text-[#E5A93C]" />
                          Retadores #1–#3
                        </div>
                        {topContenders.length === 0 ? (
                          <div className="text-slate-500">Sin retadores rankeados</div>
                        ) : (
                          <div className="space-y-0.5">
                            {topContenders.map((c, idx) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => onOpenWrestlerProfile(c)}
                                className="block text-left text-slate-200 hover:text-[#E5A93C] truncate w-full cursor-pointer"
                              >
                                #{idx + 1} {c.name} (OVR {c.ovr})
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="font-mono-tabular space-y-0.5">
                        <div className="text-slate-400 font-sans font-medium mb-1">
                          Estadísticas del Cinturón
                        </div>
                        <div className="text-slate-300">
                          Reinados: <strong className="text-white">{champ.stats?.totalReigns ?? champ.history.length}</strong>
                        </div>
                        <div className="text-slate-300">
                          Récord duración:{' '}
                          <strong className="text-white">{champ.stats?.longestReignWeeks ?? reignWeeks} sem.</strong>
                        </div>
                        <div className="text-slate-300">
                          Mejor defensa:{' '}
                          <strong className="text-[#E5A93C]">
                            {(champ.stats?.bestDefenseRating ?? 0).toFixed(2)}★
                          </strong>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-slate-400 font-medium mb-1">Historial de Reinados</div>
                      {(champ.reignHistory ?? []).length > 0 ? (
                        champ.reignHistory.map((r, i) => (
                          <div key={i} className="text-slate-200 flex justify-between gap-2">
                            <span>
                              {r.championName}
                              {r.partnerName ? ` & ${r.partnerName}` : ''}
                            </span>
                            <span className="font-mono-tabular text-slate-400">
                              Sem. {r.wonWeek}
                              {r.lostWeek ? `–${r.lostWeek}` : '–Actual'} ({r.defenses} def.)
                            </span>
                          </div>
                        ))
                      ) : champ.history.length > 0 ? (
                        champ.history.map((h, i) => (
                          <div key={i} className="text-slate-300">
                            {h}
                          </div>
                        ))
                      ) : (
                        <div className="text-slate-500">Sin reinados registrados aún.</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

