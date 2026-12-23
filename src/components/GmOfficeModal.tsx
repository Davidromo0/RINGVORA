import React, { useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  Briefcase,
  Building2,
  Handshake,
  History,
  Search,
  Users,
  X,
} from './ui/icons';
import { COUNTRIES } from '../data/brands';
import {
  createPresetPlayerGm,
  GM_ATTRIBUTE_META,
  GM_MANAGEMENT_STYLES,
  GM_ORIGINS,
  resolveRivalGm,
} from '../data/gms';
import {
  estimateGmBuyoutFee,
  evaluateCompanySwitchEligibility,
  getGmGameplayBonuses,
  getGmLeagueRelationStatus,
  getGmWrestlerRelationStatus,
  GmDiplomaticAction,
  GmWrestlerTalkAction,
} from '../engine/gmSystem';
import {
  CareerState,
  GmProfile,
  RivalPromotion,
  Wrestler,
} from '../types/game';
import { CompanyLogo } from './CompanyLogo';
import { GmAvatarCreator } from './GmAvatarCreator';
import { GmFullBodyRender, GmPortrait } from './GmPortrait';
import { WrestlerAvatar } from './WrestlerAvatar';
import { Drawer, type BreadcrumbItem } from './ui';

export type GmOfficeTab = 'perfil' | 'gms' | 'luchadores' | 'empresas' | 'trayectoria';

interface GmOfficeModalProps {
  isOpen: boolean;
  initialTab?: GmOfficeTab;
  state: CareerState;
  onClose: () => void;
  onBack?: () => void;
  breadcrumbs?: BreadcrumbItem[];
  onUpdateGm: (nextGm: GmProfile) => void;
  onDiplomaticAction: (
    leagueId: string,
    action: GmDiplomaticAction
  ) => { ok: boolean; message: string };
  onWrestlerTalk: (
    wrestlerId: string,
    action: GmWrestlerTalkAction
  ) => { ok: boolean; message: string };
  onSwitchCompany: (leagueId: string) => { ok: boolean; message: string };
  onApplyForGmJob?: (leagueId: string) => { ok: boolean; message: string };
  onRespondToGmJobOffer?: (
    offerId: string,
    action: 'aceptar' | 'rechazar' | 'negociar'
  ) => { ok: boolean; message: string };
  onOpenLeague: (league: RivalPromotion) => void;
  onOpenWrestler: (wrestler: Wrestler, readOnly?: boolean) => void;
}

export const GmOfficeModal: React.FC<GmOfficeModalProps> = ({
  isOpen,
  initialTab = 'perfil',
  state,
  onClose,
  onBack,
  breadcrumbs,
  onUpdateGm,
  onDiplomaticAction,
  onWrestlerTalk,
  onSwitchCompany,
  onApplyForGmJob,
  onRespondToGmJobOffer,
  onOpenLeague,
  onOpenWrestler,
}) => {
  const [activeTab, setActiveTab] = useState<GmOfficeTab>(initialTab);
  const [draftGm, setDraftGm] = useState<GmProfile>(
    () => state.gm ?? createPresetPlayerGm({ nationality: state.brand.country })
  );
  const [editingProfile, setEditingProfile] = useState(false);
  const [gmAgeValid, setGmAgeValid] = useState(true);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [wrestlerScope, setWrestlerScope] = useState<'roster' | 'otros'>('roster');
  const [wrestlerQuery, setWrestlerQuery] = useState('');
  const [confirmSwitchId, setConfirmSwitchId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setDraftGm(state.gm ?? createPresetPlayerGm({ nationality: state.brand.country }));
      setEditingProfile(false);
      setGmAgeValid(true);
      setConfirmSwitchId(null);
      setFeedback(null);
    }
  }, [isOpen, initialTab, state.gm, state.brand.country]);

  if (!isOpen) return null;

  const gm = state.gm ?? draftGm;
  const bonuses = getGmGameplayBonuses(gm);
  const originLabel =
    GM_ORIGINS.find((o) => o.id === gm.origin)?.label ?? 'Promotor Independiente';
  const styleLabel =
    GM_MANAGEMENT_STYLES.find((s) => s.id === gm.managementStyle)?.label ?? 'Visionario';

  const handleSaveProfile = () => {
    if (!gmAgeValid) return;
    onUpdateGm(draftGm);
    setEditingProfile(false);
    setFeedback({
      ok: true,
      text: 'Identidad, retrato, render y atributos del General Manager actualizados correctamente.',
    });
  };

  const handleDiplomacy = (leagueId: string, action: GmDiplomaticAction) => {
    const res = onDiplomaticAction(leagueId, action);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleTalk = (wrestlerId: string, action: GmWrestlerTalkAction) => {
    const res = onWrestlerTalk(wrestlerId, action);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleConfirmSwitch = (leagueId: string) => {
    const res = onSwitchCompany(leagueId);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setConfirmSwitchId(null);
    }
  };

  const handleApplyJob = (leagueId: string) => {
    if (!onApplyForGmJob) {
      handleConfirmSwitch(leagueId);
      return;
    }
    const res = onApplyForGmJob(leagueId);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleOfferAction = (
    offerId: string,
    action: 'aceptar' | 'rechazar' | 'negociar'
  ) => {
    if (!onRespondToGmJobOffer) return;
    const res = onRespondToGmJobOffer(offerId, action);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const getRelBadgeColor = (score: number) => {
    if (score >= 55) return 'text-emerald-300 bg-emerald-500/15 border-emerald-500/35';
    if (score >= 20) return 'text-sky-300 bg-sky-500/15 border-sky-500/35';
    if (score > -20) return 'text-slate-300 bg-white/5 border-white/15';
    if (score > -55) return 'text-amber-300 bg-amber-500/15 border-amber-500/35';
    return 'text-red-300 bg-red-500/15 border-red-500/35';
  };

  const sortedLeagues = [...state.leagues].sort((a, b) => b.prestige - a.prestige);

  const wrestlerCandidates: {
    wrestler: Wrestler;
    companyName: string;
    owned: boolean;
  }[] =
    wrestlerScope === 'roster'
      ? [...state.roster]
          .sort((a, b) => (b.ovr ?? 70) - (a.ovr ?? 70))
          .map((w) => ({ wrestler: w, companyName: state.brand.shortCode, owned: true }))
      : [
          ...state.freeAgents.slice(0, 16).map((w) => ({
            wrestler: w,
            companyName: 'Agente Libre',
            owned: false,
          })),
          ...state.leagues.flatMap((l) =>
            l.roster.slice(0, 6).map((w) => ({
              wrestler: w,
              companyName: l.shortCode,
              owned: false,
            }))
          ),
        ];

  const filteredWrestlers = wrestlerCandidates
    .filter((entry) => {
      if (!wrestlerQuery.trim()) return true;
      const q = wrestlerQuery.toLowerCase();
      return (
        entry.wrestler.name.toLowerCase().includes(q) ||
        entry.companyName.toLowerCase().includes(q)
      );
    })
    .slice(0, 30);

  return (
    <Drawer
      open={isOpen}
      onClose={onClose}
      onBack={onBack}
      breadcrumbs={breadcrumbs}
      size="xl"
      zIndexClass="z-[80]"
      title={
        <span className="flex items-center gap-2">
          <span>Oficina del GM · {gm.name}</span>
          <span className="px-2 py-0.5 rounded-md bg-[#E5A93C]/15 border border-[#E5A93C]/40 text-[#E5A93C] text-xs font-bold">
            Rep. {gm.reputation}/100
          </span>
        </span>
      }
      subtitle={`"${gm.alias}" · ${originLabel} · ${styleLabel} · ${state.brand.name} (Sem. ${state.week})`}
    >
      {/* Executive Identity Strip */}
      <div className="p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 space-y-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="w-14 h-16 rounded-xl overflow-hidden border-2 shrink-0 bg-[#141923]"
            style={{ borderColor: gm.accentColor }}
          >
            <GmPortrait
              portraitUrl={gm.portraitUrl}
              avatar={gm.avatar}
              accentColor={gm.accentColor}
              name={gm.name}
              age={gm.age}
              gender={gm.gender}
              nationality={gm.nationality}
              className="w-full h-full"
            />
          </div>
          <div className="min-w-0 text-xs text-slate-300 space-y-0.5">
            <div className="font-semibold text-white truncate">
              {state.brand.name} ({state.brand.shortCode})
            </div>
            <div className="text-xs text-slate-400">
              {originLabel} · Estilo {styleLabel}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'perfil', label: 'Perfil y Avatar', icon: Briefcase },
              { id: 'gms', label: 'GMs Rivales', icon: Handshake },
              { id: 'luchadores', label: 'Vestidor y Trato', icon: Users },
              { id: 'empresas', label: 'Mercado Laboral', icon: ArrowRightLeft },
              { id: 'trayectoria', label: 'Trayectoria', icon: History },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id);
                  setFeedback(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E5A93C] text-[#0B0E14]'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center justify-between gap-2 ${
              feedback.ok
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
                : 'bg-red-500/15 border-red-500/30 text-red-200'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Cerrar aviso"
              className="text-current opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="space-y-5">
          {activeTab === 'perfil' && (
            <div className="space-y-5">
              {!editingProfile ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#161C2B] border border-white/10">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Reputación Global
                      </div>
                      <div className="font-display text-2xl font-bold text-[#E5A93C] mt-1">
                        {gm.reputation}/100
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#161C2B] border border-white/10">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Shows Dirigidos
                      </div>
                      <div className="font-display text-2xl font-bold text-white mt-1">
                        {gm.careerShowsBooked}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#161C2B] border border-white/10">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Mejor Cartelera
                      </div>
                      <div className="font-display text-2xl font-bold text-sky-400 mt-1">
                        {gm.bestShowRating > 0 ? `${gm.bestShowRating.toFixed(2)}★` : '—'}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#161C2B] border border-white/10">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Títulos Otorgados
                      </div>
                      <div className="font-display text-2xl font-bold text-emerald-400 mt-1">
                        {gm.careerTitlesAwarded}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                    <div
                      className="md:col-span-3 rounded-xl border overflow-hidden flex flex-col justify-between min-h-[260px]"
                      style={{ borderColor: `${gm.accentColor}55` }}
                    >
                      <GmFullBodyRender
                        renderUrl={gm.renderUrl}
                        portraitUrl={gm.portraitUrl}
                        avatar={gm.avatar}
                        accentColor={gm.accentColor}
                        name={gm.name}
                        gender={gm.gender}
                        nationality={gm.nationality}
                        size="full"
                        className="w-full flex-1 min-h-[240px]"
                      />
                      <div className="px-3 py-2 bg-[#0B0E14] border-t border-white/10 text-center">
                        <div className="text-xs font-bold text-white truncate">{gm.name}</div>
                        <div className="text-xs text-[#E5A93C] truncate">&ldquo;{gm.alias}&rdquo;</div>
                      </div>
                    </div>

                    <div className="md:col-span-5 p-4 rounded-xl bg-[#161C2B] border border-white/10 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          Perfil y Atributos Directivos
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setDraftGm(gm);
                            setEditingProfile(true);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] text-xs font-bold cursor-pointer transition-colors"
                        >
                          Personalizar GM y Avatar
                        </button>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{gm.bio}</p>
                      <div className="space-y-2 pt-1">
                        {GM_ATTRIBUTE_META.map((meta) => {
                          const val = gm.attributes[meta.key];
                          return (
                            <div key={meta.key} className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="text-slate-300 font-semibold">{meta.label}</span>
                                <span className="font-mono-tabular font-bold text-[#E5A93C]">
                                  {val}/9
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                                <div
                                  className="h-full bg-[#E5A93C]"
                                  style={{ width: `${(val / 9) * 100}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="md:col-span-4 p-4 rounded-xl bg-[#161C2B] border border-white/10 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
                        Ventajas Activas en tu Gestión
                      </h3>
                      <div className="space-y-2 text-xs">
                        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/5 flex justify-between">
                          <span className="text-slate-300">Bono de calidad en combates</span>
                          <span className="font-mono-tabular font-bold text-emerald-400">
                            +{bonuses.matchRatingBonus.toFixed(2)}★
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/5 flex justify-between">
                          <span className="text-slate-300">Bono en promos y segmentos</span>
                          <span className="font-mono-tabular font-bold text-emerald-400">
                            +{bonuses.promoRatingBonus.toFixed(2)}★
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/5 flex justify-between">
                          <span className="text-slate-300">Ventaja en contratos y traspasos</span>
                          <span className="font-mono-tabular font-bold text-sky-400">
                            +{bonuses.negotiationScoreBonus} pts ({Math.round(bonuses.transferCashDiscountPct * 100)}% dto.)
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/5 flex justify-between">
                          <span className="text-slate-300">Ingresos extra Merch / Sponsors</span>
                          <span className="font-mono-tabular font-bold text-[#E5A93C]">
                            +{Math.round(bonuses.merchMultBonus * 100)}% / +{Math.round(bonuses.sponsorMultBonus * 100)}%
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/5 flex justify-between">
                          <span className="text-slate-300">Potencia en charlas 1v1</span>
                          <span className="font-mono-tabular font-bold text-purple-300">
                            x{bonuses.talkEffectMult.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                      Estudio de Edición de General Manager
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingProfile(false)}
                      className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300 cursor-pointer"
                    >
                      Cancelar Edición
                    </button>
                  </div>
                  <GmAvatarCreator
                    value={draftGm}
                    onChange={setDraftGm}
                    mode="edit"
                    onSave={handleSaveProfile}
                    saveLabel="Guardar Perfil y Avatar"
                    onAgeValidityChange={setGmAgeValid}
                  />
                </div>
              )}
            </div>
          )}

          {activeTab === 'gms' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-slate-300">
                Cada empresa rival tiene un General Manager con estilo y prioridades propias. Tu afinidad diplomática influye en traspasos, cesiones, alianzas y futuras ofertas para dirigir su compañía.
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {sortedLeagues.map((league) => {
                  const rivalGm = resolveRivalGm(league);
                  const rel = (state.gmLeagueRelations ?? {})[league.id];
                  const score = rel?.score ?? 0;
                  const status = rel?.status ?? getGmLeagueRelationStatus(score);
                  const actedThisWeek = rel?.lastActionWeek === state.week;
                  return (
                    <div
                      key={league.id}
                      className="rounded-xl bg-[#161C2B] border border-white/10 p-4 space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="w-16 h-20 rounded-xl overflow-hidden border shrink-0 bg-[#0B0E14]"
                          style={{ borderColor: `${rivalGm.accentColor}88` }}
                        >
                          <GmPortrait
                            portraitUrl={rivalGm.portraitUrl}
                            avatar={rivalGm.avatar}
                            accentColor={rivalGm.accentColor}
                            name={rivalGm.name}
                            age={rivalGm.age}
                            gender={rivalGm.gender}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-bold text-sm text-white truncate">
                              {rivalGm.name}
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-md border text-xs font-bold shrink-0 ${getRelBadgeColor(
                                score
                              )}`}
                            >
                              {status} ({score >= 0 ? `+${score}` : score})
                            </span>
                          </div>
                          <div className="text-xs text-[#E5A93C] font-semibold truncate">
                            "{rivalGm.alias}"
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenLeague(league)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300 hover:text-sky-200 underline decoration-sky-500/40 underline-offset-2 cursor-pointer"
                          >
                            <CompanyLogo
                              companyId={league.id}
                              shortCode={league.shortCode}
                              accentColor={league.accentColor}
                              size="sm"
                            />
                            {league.name} ({COUNTRIES[league.country].flagLabel} · Prestigio {league.prestige})
                          </button>
                          <p className="text-xs text-slate-400 leading-snug line-clamp-2">
                            {rivalGm.bio}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              score >= 20
                                ? 'bg-emerald-400'
                                : score <= -20
                                ? 'bg-red-400'
                                : 'bg-sky-400'
                            }`}
                            style={{ width: `${Math.max(4, Math.min(100, (score + 100) / 2))}%` }}
                          />
                        </div>
                        {rel?.notes && (
                          <div className="text-xs text-slate-400 italic">{rel.notes}</div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                        <button
                          type="button"
                          disabled={actedThisWeek}
                          onClick={() => handleDiplomacy(league.id, 'elogio')}
                          className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-sky-500/20 disabled:opacity-40 border border-white/10 text-xs font-bold text-slate-200 cursor-pointer disabled:cursor-not-allowed"
                        >
                          Elogiar ($0)
                        </button>
                        <button
                          type="button"
                          disabled={actedThisWeek}
                          onClick={() => handleDiplomacy(league.id, 'cumbre')}
                          className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-emerald-500/20 disabled:opacity-40 border border-white/10 text-xs font-bold text-emerald-300 cursor-pointer disabled:cursor-not-allowed"
                        >
                          Cumbre (-$8.5k)
                        </button>
                        <button
                          type="button"
                          disabled={actedThisWeek || score < 15}
                          onClick={() => handleDiplomacy(league.id, 'pacto')}
                          className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-[#E5A93C]/20 disabled:opacity-40 border border-white/10 text-xs font-bold text-[#E5A93C] cursor-pointer disabled:cursor-not-allowed"
                        >
                          Pacto (-$14k)
                        </button>
                        <button
                          type="button"
                          disabled={actedThisWeek}
                          onClick={() => handleDiplomacy(league.id, 'declaraciones')}
                          className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 disabled:opacity-40 border border-white/10 text-xs font-bold text-red-300 cursor-pointer disabled:cursor-not-allowed"
                        >
                          Provocar ($0)
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'luchadores' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setWrestlerScope('roster')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      wrestlerScope === 'roster'
                        ? 'bg-[#E5A93C] text-[#0B0E14]'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    Mi Roster ({state.roster.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setWrestlerScope('otros')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      wrestlerScope === 'otros'
                        ? 'bg-[#E5A93C] text-[#0B0E14]'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    Otras Ligas y Agentes Libres
                  </button>
                </div>
                <div className="relative sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={wrestlerQuery}
                    onChange={(e) => setWrestlerQuery(e.target.value)}
                    placeholder="Buscar luchador o empresa..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white focus:border-[#E5A93C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredWrestlers.map(({ wrestler, companyName, owned }) => {
                  const rel = (state.gmWrestlerRelations ?? {})[wrestler.id];
                  const score = rel?.score ?? (owned ? 15 : 0);
                  const status = rel?.status ?? getGmWrestlerRelationStatus(score);
                  const talkedThisWeek = rel?.lastTalkWeek === state.week;
                  return (
                    <div
                      key={wrestler.id}
                      className="rounded-xl bg-[#161C2B] border border-white/10 p-3 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <WrestlerAvatar wrestler={wrestler} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenWrestler(wrestler, !owned)}
                              className="font-bold text-sm text-white hover:text-[#E5A93C] truncate cursor-pointer text-left"
                            >
                              {wrestler.name}
                            </button>
                            <span
                              className={`px-2 py-0.5 rounded-md border text-xs font-bold shrink-0 ${getRelBadgeColor(
                                score
                              )}`}
                            >
                              {status} ({score >= 0 ? `+${score}` : score})
                            </span>
                          </div>
                          <div className="text-xs text-slate-400">
                            {companyName} · OVR {wrestler.ovr ?? 70} · Moral {wrestler.morale}%
                          </div>
                        </div>
                      </div>
                      {rel?.note && (
                        <div className="text-xs text-slate-400 italic truncate">
                          {rel.note}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {owned ? (
                          <>
                            <button
                              type="button"
                              disabled={talkedThisWeek}
                              onClick={() => handleTalk(wrestler.id, 'motivacion')}
                              className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-emerald-500/20 disabled:opacity-40 border border-white/10 text-xs font-bold text-emerald-300 cursor-pointer disabled:cursor-not-allowed"
                            >
                              Charla Motivacional
                            </button>
                            <button
                              type="button"
                              disabled={talkedThisWeek}
                              onClick={() => handleTalk(wrestler.id, 'promesa_empuje')}
                              className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-[#E5A93C]/20 disabled:opacity-40 border border-white/10 text-xs font-bold text-[#E5A93C] cursor-pointer disabled:cursor-not-allowed"
                            >
                              Promesa Titular
                            </button>
                            <button
                              type="button"
                              disabled={talkedThisWeek}
                              onClick={() => handleTalk(wrestler.id, 'elogio_publico')}
                              className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-sky-500/20 disabled:opacity-40 border border-white/10 text-xs font-bold text-sky-300 cursor-pointer disabled:cursor-not-allowed"
                            >
                              Elogiar
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={talkedThisWeek}
                              onClick={() => handleTalk(wrestler.id, 'elogio_publico')}
                              className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-sky-500/20 disabled:opacity-40 border border-white/10 text-xs font-bold text-sky-300 cursor-pointer disabled:cursor-not-allowed"
                            >
                              Elogio en Prensa ($0)
                            </button>
                            <button
                              type="button"
                              disabled={talkedThisWeek}
                              onClick={() => handleTalk(wrestler.id, 'sondeo_externo')}
                              className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-[#E5A93C]/20 disabled:opacity-40 border border-white/10 text-xs font-bold text-[#E5A93C] cursor-pointer disabled:cursor-not-allowed"
                            >
                              Sondear Fichaje (-$3.5k)
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'empresas' && (() => {
            const contractWeeks = state.gmContractWeeksRemaining ?? 48;
            const buyoutFee = estimateGmBuyoutFee(state);
            const activeJobOffers = (state.gmJobOffers ?? []).filter(
              (o) => o.status === 'pendiente' || o.status === 'contraoferta'
            );
            const appsMap = state.gmJobApplications ?? {};

            return (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-gradient-to-r from-[#171E2E] to-[#111622] border border-[#E5A93C]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#E5A93C]">
                    Mercado Laboral Internacional
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    Postúlate, negocia contraofertas y conserva tu GM, retrato y reputación
                  </h3>
                  <p className="text-xs text-slate-400">
                    Tu compañía saliente ({state.brand.name}) seguirá compitiendo bajo un GM interino. Tu reputación actual es{' '}
                    <span className="text-white font-bold">{gm.reputation}/100</span>.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs shrink-0">
                  <div className="px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10">
                    <div className="text-slate-400 text-xs uppercase">Contrato Actual</div>
                    <div className="font-mono-tabular font-bold text-white">
                      {contractWeeks} sem.
                    </div>
                  </div>
                  <div className="px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/10">
                    <div className="text-slate-400 text-xs uppercase">Cláusula Salida</div>
                    <div className="font-mono-tabular font-bold text-amber-300">
                      ${buyoutFee.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Active incoming / postulation offers */}
              {activeJobOffers.length > 0 && (
                <div className="space-y-2.5" data-testid="gm-active-job-offers">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Ofertas Formales Activas ({activeJobOffers.length})
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeJobOffers.map((offer) => (
                      <div
                        key={offer.id}
                        className="rounded-xl bg-[#101A26] border border-emerald-500/40 p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-sm text-white">
                              {offer.leagueName} ({offer.shortCode})
                            </div>
                            <div className="text-xs text-slate-400">
                              {COUNTRIES[offer.country]?.flagLabel} · {offer.city} ·{' '}
                              {offer.origin === 'entrante' ? 'Oferta entrante' : 'Respuesta a postulación'} · Expira sem. {offer.expiresWeek}
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold uppercase">
                            {offer.status === 'contraoferta' ? 'Contraoferta' : 'Pendiente'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 leading-snug">
                          {offer.counterOfferNote ?? offer.message}
                        </p>
                        <div className="grid grid-cols-3 gap-1.5 text-xs">
                          <div className="p-2 rounded-lg bg-[#0B0E14] border border-white/5">
                            <div className="text-slate-400 text-xs">Salario</div>
                            <div className="font-mono-tabular font-bold text-emerald-300">
                              ${offer.weeklySalary.toLocaleString()}/s
                            </div>
                          </div>
                          <div className="p-2 rounded-lg bg-[#0B0E14] border border-white/5">
                            <div className="text-slate-400 text-xs">Duración</div>
                            <div className="font-mono-tabular font-bold text-white">
                              {offer.contractWeeks} sem.
                            </div>
                          </div>
                          <div className="p-2 rounded-lg bg-[#0B0E14] border border-white/5">
                            <div className="text-slate-400 text-xs">Cláusula</div>
                            <div className="font-mono-tabular font-bold text-amber-300">
                              {offer.buyoutCoveredPct}% cub.
                            </div>
                          </div>
                        </div>
                        <ul className="space-y-0.5 text-xs text-slate-400">
                          {offer.conditions.map((cond, i) => (
                            <li key={i}>• {cond}</li>
                          ))}
                        </ul>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => handleOfferAction(offer.id, 'aceptar')}
                            className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#0B0E14] text-xs font-bold cursor-pointer"
                          >
                            Aceptar Firma
                          </button>
                          {offer.status === 'pendiente' && (
                            <button
                              type="button"
                              onClick={() => handleOfferAction(offer.id, 'negociar')}
                              className="py-1.5 px-3 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-xs font-bold cursor-pointer"
                            >
                              Negociar
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOfferAction(offer.id, 'rechazar')}
                            className="py-1.5 px-3 rounded-lg bg-white/5 hover:bg-red-500/20 border border-white/10 text-slate-300 hover:text-red-200 text-xs font-bold cursor-pointer"
                          >
                            Rechazar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {sortedLeagues.map((league) => {
                  const rivalGm = resolveRivalGm(league);
                  const evalRes = evaluateCompanySwitchEligibility(state, league);
                  const appState = appsMap[league.id];
                  const onCooldown = Boolean(appState && appState.cooldownUntilWeek > state.week);
                  const cooldownLeft = onCooldown && appState ? appState.cooldownUntilWeek - state.week : 0;
                  const hasOpenOffer = activeJobOffers.some((o) => o.leagueId === league.id);
                  const confirming = confirmSwitchId === league.id;
                  return (
                    <div
                      key={league.id}
                      className="rounded-xl bg-[#161C2B] border border-white/10 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <CompanyLogo
                              companyId={league.id}
                              shortCode={league.shortCode}
                              accentColor={league.accentColor}
                              size="md"
                            />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => onOpenLeague(league)}
                                className="font-bold text-sm text-white hover:text-[#E5A93C] truncate block text-left cursor-pointer"
                              >
                                {league.name}
                              </button>
                              <div className="text-xs text-slate-400">
                                {COUNTRIES[league.country].flagLabel} · {league.city} · GM actual: {rivalGm.name}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-xs font-bold shrink-0 ${
                              hasOpenOffer
                                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                : onCooldown && appState?.status === 'rechazada'
                                ? 'bg-red-500/15 border-red-500/35 text-red-300'
                                : evalRes.allowed
                                ? 'bg-sky-500/15 border-sky-500/35 text-sky-300'
                                : 'bg-white/5 border-white/15 text-slate-400'
                            }`}
                          >
                            {hasOpenOffer
                              ? 'Oferta Activa'
                              : onCooldown && appState?.status === 'rechazada'
                              ? `En pausa (${cooldownLeft}s)`
                              : evalRes.fitLabel}
                          </span>
                        </div>

                        <div className="grid grid-cols-4 gap-1.5 text-xs">
                          <div className="p-2 rounded-lg bg-[#0B0E14] border border-white/5">
                            <div className="text-xs text-slate-400">Prestigio</div>
                            <div className="font-mono-tabular font-bold text-white">
                              {league.prestige}
                            </div>
                          </div>
                          <div className="p-2 rounded-lg bg-[#0B0E14] border border-white/5">
                            <div className="text-xs text-slate-400">Fans</div>
                            <div className="font-mono-tabular font-bold text-sky-300">
                              {(league.fans / 1000).toFixed(0)}k
                            </div>
                          </div>
                          <div className="p-2 rounded-lg bg-[#0B0E14] border border-white/5">
                            <div className="text-xs text-slate-400">Presup.</div>
                            <div className="font-mono-tabular font-bold text-emerald-300">
                              ${(league.budget / 1000).toFixed(0)}k
                            </div>
                          </div>
                          <div className="p-2 rounded-lg bg-[#0B0E14] border border-white/5">
                            <div className="text-xs text-slate-400">Roster</div>
                            <div className="font-mono-tabular font-bold text-white">
                              {league.roster.length}
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-slate-400 leading-snug">
                          {appState?.reason ?? evalRes.reason}
                        </p>
                      </div>

                      {!confirming ? (
                        <button
                          type="button"
                          disabled={onCooldown || hasOpenOffer}
                          onClick={() => handleApplyJob(league.id)}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                            onCooldown || hasOpenOffer
                              ? 'bg-white/5 text-slate-500 border border-white/10 cursor-not-allowed'
                              : evalRes.allowed
                              ? 'bg-[#E5A93C] hover:bg-[#eab654] text-[#0B0E14] cursor-pointer'
                              : 'bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-200 cursor-pointer'
                          }`}
                        >
                          <Building2 className="w-3.5 h-3.5" />
                          {hasOpenOffer
                            ? 'Revisa la oferta arriba'
                            : onCooldown
                            ? `Disponible en ${cooldownLeft} sem.`
                            : `Postularse a ${league.shortCode} (Rep. ref. ${evalRes.minReputation})`}
                        </button>
                      ) : (
                        <div className="p-2.5 rounded-lg bg-[#0B0E14] border border-[#E5A93C]/50 space-y-2">
                          <div className="text-xs text-amber-200 font-semibold">
                            ¿Confirmar salida de {state.brand.shortCode} para dirigir {league.name}?
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleConfirmSwitch(league.id)}
                              className="flex-1 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-[#0B0E14] text-xs font-bold cursor-pointer"
                            >
                              Confirmar Cambio
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmSwitchId(null)}
                              className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200 cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            );
          })()}

          {activeTab === 'trayectoria' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-300">
                Historial de etapas directivas de <span className="font-bold text-white">{gm.name}</span> a lo largo del circuito mundial.
              </div>
              <div className="space-y-2.5">
                {[...(state.gmCareerHistory ?? [])].reverse().map((tenure, idx) => {
                  const isCurrent = tenure.endWeek === undefined;
                  return (
                    <div
                      key={`${tenure.companyId}_${tenure.startWeek}_${idx}`}
                      className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isCurrent
                          ? 'bg-[#E5A93C]/10 border-[#E5A93C]/45'
                          : 'bg-[#161C2B] border-white/10'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white">
                            {tenure.companyName} ({tenure.shortCode})
                          </span>
                          {isCurrent && (
                            <span className="px-2 py-0.5 rounded-md bg-[#E5A93C] text-[#0B0E14] text-xs font-bold uppercase">
                              Cargo Actual
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400">
                          {COUNTRIES[tenure.country]?.flagLabel} · {COUNTRIES[tenure.country]?.name} · Semana{' '}
                          {tenure.startWeek} – {tenure.endWeek ? `Semana ${tenure.endWeek}` : 'Presente'}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-xs">
                        <div>
                          <div className="text-xs text-slate-400 uppercase">Shows</div>
                          <div className="font-mono-tabular font-bold text-white">
                            {tenure.showsBooked}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-400 uppercase">Mejor Nota</div>
                          <div className="font-mono-tabular font-bold text-[#E5A93C]">
                            {tenure.peakRating > 0 ? `${tenure.peakRating.toFixed(2)}★` : '—'}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
    </Drawer>
  );
};
