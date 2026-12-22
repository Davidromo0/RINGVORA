import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Flag,
  Pencil,
  Shield,
  Target,
  Tv,
  Users,
  Wallet,
} from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { PromotionBriefing } from '../../data/promotionShowcase';
import {
  CampaignLength,
  CountryCode,
  DifficultyMode,
  GmProfile,
} from '../../types/game';
import { assetUrl } from '../../utils/assets';
import { soundEngine } from '../../utils/audio';
import { CompanyLogo } from '../CompanyLogo';
import { GmPortrait } from '../GmPortrait';
import { ARENA_TUNNEL_BG } from './MainMenuHub';

interface CareerIntroScreenProps {
  companyId?: string;
  companyName: string;
  shortCode: string;
  country: CountryCode;
  city: string;
  accentColor: string;
  rosterCount: number;
  championshipsCount: number;
  startingBudget: number;
  difficulty: DifficultyMode;
  campaignLength: CampaignLength;
  briefing: PromotionBriefing;
  gm: GmProfile;
  onBack: () => void;
  onEditGmAndRules: () => void;
  onStartCareer: () => void;
}

export const CareerIntroScreen: React.FC<CareerIntroScreenProps> = ({
  companyId,
  companyName,
  shortCode,
  country,
  city,
  accentColor,
  rosterCount,
  championshipsCount,
  startingBudget,
  difficulty,
  campaignLength,
  briefing,
  gm,
  onBack,
  onEditGmAndRules,
  onStartCareer,
}) => {
  const countryInfo = COUNTRIES[country];
  const difficultyLabel =
    difficulty === 'accesible'
      ? 'Accesible'
      : difficulty === 'dificil'
      ? 'Difícil'
      : 'Normal';
  const lengthLabel =
    campaignLength === 0
      ? 'Modo Libre'
      : `Temporada de ${campaignLength} semanas`;

  return (
    <div className="relative min-h-screen w-full bg-[#07090D] text-[#F1F5F9] overflow-x-clip flex flex-col">
      {/* Full-Bleed Entrance Tunnel Backdrop */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <img
          src={assetUrl(ARENA_TUNNEL_BG)}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center animate-ken-burns opacity-55"
        />
        <div
          className="absolute inset-0 opacity-24"
          style={{
            background: `radial-gradient(circle at 22% 30%, ${accentColor}, transparent 55%)`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07090D]/82 via-[#07090D]/86 to-[#07090D]/96" />
      </div>

      {/* Top Navigation */}
      <header className="relative z-10 w-full max-w-[1280px] mx-auto px-5 sm:px-8 pt-5 pb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onBack();
          }}
          className="min-h-[40px] px-3.5 rounded-lg bg-[#0B0E14]/85 hover:bg-[#141923] border border-white/15 hover:border-[#E5A93C]/50 text-xs font-semibold text-white flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#E5A93C]" />
          Volver al perfil
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onEditGmAndRules();
          }}
          className="min-h-[40px] px-3.5 rounded-lg bg-[#0B0E14]/85 hover:bg-[#141923] border border-white/15 hover:border-[#E5A93C]/50 text-xs font-semibold text-slate-200 flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5 text-[#E5A93C]" />
          Editar GM y reglas
        </button>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-5 sm:px-8 py-6 sm:py-10 flex flex-col justify-center gap-6 animate-fade-up">
        {/* Title Lockup */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-white/12">
          <div className="flex items-center gap-4 min-w-0">
            <CompanyLogo
              companyId={companyId}
              shortCode={shortCode}
              accentColor={accentColor}
              name={companyName}
              size="xl"
            />
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#E5A93C]">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>{briefing.startDateLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{city}, {countryInfo.name}</span>
              </div>
              <h1 className="font-display font-extrabold text-[clamp(2rem,4.5vw,3.5rem)] leading-[0.95] uppercase text-white">
                Nombramiento oficial
              </h1>
              <p className="text-sm text-slate-300">
                {companyName} te entrega el control ejecutivo · {difficultyLabel} · {lengthLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0D1118]/90 border border-white/12 shrink-0">
            <div className="w-12 h-14 rounded-lg overflow-hidden border border-white/15 shrink-0 bg-[#141923]">
              <GmPortrait
                portraitUrl={gm.portraitUrl}
                avatar={gm.avatar}
                accentColor={gm.accentColor}
                name={gm.name}
                age={gm.age}
                gender={gm.gender}
              />
            </div>
            <div className="min-w-0">
              <div className="text-xs uppercase tracking-[0.12em] text-[#E5A93C] font-semibold">
                General Manager
              </div>
              <div className="text-sm font-bold text-white truncate max-w-[165px]">
                {gm.name}
              </div>
              <div className="text-xs text-slate-400 truncate max-w-[165px]">
                &ldquo;{gm.alias}&rdquo;
              </div>
            </div>
          </div>
        </div>

        {/* Executive Narrative Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Owner Message & Current Situation */}
          <section className="lg:col-span-7 p-6 rounded-2xl bg-[#0D1118]/92 border border-white/12 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E5A93C]">
                Mensaje del propietario
              </div>
              <blockquote className="text-base sm:text-lg text-white leading-relaxed font-medium">
                &ldquo;{briefing.ownerMessage}&rdquo;
              </blockquote>
              <div className="text-xs text-slate-400">
                — {briefing.ownerName}, <span className="text-slate-300">{briefing.ownerTitle}</span>
              </div>
            </div>

            <div className="pt-5 border-t border-white/10 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-300">
                <Flag className="w-3.5 h-3.5 text-sky-400" />
                Situación actual de la empresa
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {briefing.financialSituation} El estilo de programación definido es{' '}
                <span className="text-white font-medium">{briefing.programmingStyle}</span>
              </p>
            </div>
          </section>

          {/* Board Objective & Initial Challenges */}
          <section className="lg:col-span-5 p-6 rounded-2xl bg-[#0D1118]/92 border border-white/12 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#E5A93C]">
                <Target className="w-4 h-4" />
                Objetivo de la directiva
              </div>
              <p className="text-sm font-medium text-white leading-relaxed">
                {briefing.boardObjective}
              </p>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-300">
                <Shield className="w-3.5 h-3.5 text-amber-400" />
                Desafíos iniciales
              </div>
              <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
                {briefing.initialChallenges.map((challenge, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono-tabular text-[#E5A93C] font-bold shrink-0">
                      0{i + 1}
                    </span>
                    <span>{challenge}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        {/* Starting Resources Bar */}
        <section className="p-5 rounded-2xl bg-[#0D1118]/92 border border-white/12 grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="space-y-1">
            <div className="text-xs text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-emerald-400" />
              Presupuesto disponible
            </div>
            <div className="font-display font-extrabold text-2xl sm:text-3xl text-emerald-400">
              ${Math.round(startingBudget).toLocaleString('es-ES')}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-sky-400" />
              Talento y títulos
            </div>
            <div className="font-display font-extrabold text-2xl sm:text-3xl text-white">
              {rosterCount} luch. · {championshipsCount} tít.
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Tv className="w-3.5 h-3.5 text-[#E5A93C]" />
              Transmisión
            </div>
            <div className="text-sm font-bold text-white leading-snug pt-1">
              {briefing.tvDealName}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs text-slate-400 uppercase tracking-wider">
              Recinto inaugural
            </div>
            <div className="text-sm font-bold text-white leading-snug pt-1">
              {briefing.venueName}
            </div>
          </div>
        </section>

        {/* Final Dominant Start CTA */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
          <p className="text-xs text-slate-400 text-center sm:text-left">
            Al comenzar accederás directamente al centro de dirección con el roster, contratos y campeonatos activos.
          </p>
          <button
            type="button"
            onClick={() => {
              soundEngine.playRingBell(false);
              onStartCareer();
            }}
            className="w-full sm:w-auto min-h-[58px] px-10 rounded-xl bg-[#E5A93C] hover:bg-[#f0b94f] text-[#07090D] font-display font-extrabold text-2xl uppercase tracking-[0.05em] flex items-center justify-center gap-3 transition-transform active:scale-[0.99] whitespace-nowrap shrink-0 cursor-pointer shadow-[0_14px_40px_rgba(229,169,60,0.28)]"
          >
            <span>Comenzar carrera</span>
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>
      </main>
    </div>
  );
};
