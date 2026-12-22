import React, { useState } from 'react';
import { BookOpen, Globe, Handshake, Newspaper } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { evaluateCompanyCommercialAccess } from '../../engine/negotiations';
import {
  CareerState,
  RivalPromotion,
  RivalStoryline,
  WorldNewsItem,
  Wrestler,
} from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { Badge, Card, CardBody, CardHeader, EmptyState, Meter } from '../ui';
import { NEWS_CATEGORY_META, RIVAL_STORY_LABELS } from './rivalesMeta';

interface RivalesBoletinSectionProps {
  worldNews: WorldNewsItem[];
  allLeagueStories: { league: RivalPromotion; story: RivalStoryline }[];
  onInspectCompany: (league: RivalPromotion) => void;
  onOpenWrestlerByRef?: (wrestlerId?: string, wrestlerName?: string) => void;
  onOpenLeague?: (leagueId: string) => void;
}

export const RivalesBoletinSection: React.FC<RivalesBoletinSectionProps> = ({
  worldNews,
  allLeagueStories,
  onInspectCompany,
  onOpenWrestlerByRef,
  onOpenLeague,
}) => {
  const [newsFilter, setNewsFilter] = useState<'todas' | WorldNewsItem['category']>('todas');
  const filteredWorldNews =
    newsFilter === 'todas'
      ? worldNews
      : worldNews.filter((item) => item.category === newsFilter);

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <Card className="lg:col-span-7">
        <CardHeader
          title="Boletín de Prensa del Circuito"
          icon={<Newspaper className="w-5 h-5" />}
          action={
            <select
              value={newsFilter}
              onChange={(e) =>
                setNewsFilter(e.target.value as 'todas' | WorldNewsItem['category'])
              }
              className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white"
            >
              <option value="todas">Todas ({worldNews.length})</option>
              <option value="campeonato">Campeonatos</option>
              <option value="fichaje">Fichajes</option>
              <option value="faccion">Facciones</option>
              <option value="economia">Economía / TV</option>
              <option value="historico">Hitos Históricos</option>
              <option value="historia_interna">Historias Internas</option>
              <option value="crisis">Crisis de Vestidor / Caja</option>
              <option value="alianza">Cruces y Alianzas</option>
            </select>
          }
        />
        <CardBody>
          {filteredWorldNews.length === 0 ? (
            <EmptyState
              icon={<Newspaper className="w-7 h-7" />}
              title="Sin despachos todavía"
              description="Emite tu primer show semanal para recibir fichajes, coronaciones e historias internas de las 10 ligas rivales."
            />
          ) : (
            <div className="space-y-3">
              {filteredWorldNews.map((item) => {
                const badge = NEWS_CATEGORY_META[item.category];
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                        {item.leagueId && onOpenLeague ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onOpenLeague(item.leagueId!);
                            }}
                            className="text-sky-400 hover:text-[#E5A93C] hover:underline font-semibold cursor-pointer"
                          >
                            {item.country ? `${COUNTRIES[item.country].flagLabel} · ` : ''}
                            {item.leagueName ?? 'Circuito Mundial'}
                          </button>
                        ) : (
                          <span className="text-sky-400 font-semibold">
                            {item.country ? `${COUNTRIES[item.country].flagLabel} · ` : ''}
                            {item.leagueName ?? 'Circuito Mundial'}
                          </span>
                        )}
                      </div>
                      <span className="font-mono-tabular text-slate-400">Semana {item.week}</span>
                    </div>
                    <h3 className="text-sm font-bold text-white">{item.headline}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{item.detail}</p>
                    {item.wrestlerName && onOpenWrestlerByRef && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenWrestlerByRef(item.wrestlerId, item.wrestlerName);
                        }}
                        className="text-xs font-medium text-[#E5A93C] hover:underline cursor-pointer pt-1"
                      >
                        Abrir perfil de {item.wrestlerName}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      <Card className="lg:col-span-5">
        <CardHeader
          title="Tramas Activas en Ligas Rivales"
          subtitle="Feudos internos, ascensos y presiones de vestidor en empresas rivales."
          icon={<BookOpen className="w-5 h-5 text-sky-400" />}
        />
        <CardBody className="space-y-3">
          {allLeagueStories.slice(0, 8).map(({ league, story }) => (
            <button
              key={story.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onInspectCompany(league);
              }}
              className="w-full text-left p-3.5 rounded-xl bg-[#0B0E14] border border-white/10 hover:border-[#E5A93C] space-y-2 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#E5A93C] truncate">
                  {COUNTRIES[league.country].flagLabel} {league.shortCode} ·{' '}
                  {RIVAL_STORY_LABELS[story.category]}
                </span>
                <span className="font-mono-tabular text-slate-300 shrink-0">
                  {story.intensity}% · {story.weeksActive}s
                </span>
              </div>
              <div className="text-xs font-bold text-white">{story.title}</div>
              <p className="text-xs text-slate-400 line-clamp-2">{story.summary}</p>
              <Meter value={story.intensity} max={100} tone="sky" size="sm" />
            </button>
          ))}
        </CardBody>
      </Card>
    </div>
  );
};

interface RivalesCrucesSectionProps {
  state: CareerState;
  foreignLeagues: RivalPromotion[];
  onStartInternationalCollab: (leagueId: string) => void;
  onInspectCompany: (league: RivalPromotion) => void;
  onOpenProfile: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenLeague?: (leagueId: string) => void;
}

export const RivalesCrucesSection: React.FC<RivalesCrucesSectionProps> = ({
  state,
  foreignLeagues,
  onStartInternationalCollab,
  onInspectCompany,
  onOpenProfile,
  onOpenLeague,
}) => {
  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="text-xs text-slate-300 flex items-center gap-3">
          <Globe className="w-5 h-5 text-sky-400 shrink-0" />
          <span>
            Organiza <strong className="text-white">Eventos Conjuntos Internacionales</strong> con ligas de otros países ($32,000). Aportan +0.25★ al show, +28% taquilla, +3,800 fans y +2 Prestigio.
          </span>
        </CardBody>
      </Card>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {foreignLeagues.map((lig) => {
          const star = lig.topStars[0];
          const isActiveCollab = state.activeCollabLeagueId === lig.id;
          const access = evaluateCompanyCommercialAccess(
            lig,
            state.prestige,
            state.budget,
            state.fans
          );
          const disabled =
            !access.allowed ||
            state.budget < 32000 ||
            lig.collabCooldown > 0 ||
            Boolean(state.activeCollabLeagueId);

          return (
            <Card
              key={lig.id}
              accent={isActiveCollab ? 'sky' : 'none'}
              className="flex flex-col justify-between"
            >
              <CardBody className="flex flex-col justify-between gap-4 h-full">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs text-sky-400 font-semibold truncate">
                        {COUNTRIES[lig.country].flagLabel} · {lig.city}
                      </div>
                      {onOpenLeague ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onOpenLeague(lig.id);
                          }}
                          className="font-display text-2xl font-bold text-white hover:text-[#E5A93C] hover:underline text-left cursor-pointer block leading-tight"
                        >
                          {lig.name}
                        </button>
                      ) : (
                        <h3 className="font-display text-2xl font-bold text-white leading-tight">
                          {lig.name}
                        </h3>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono-tabular text-2xl font-extrabold text-[#E5A93C] leading-none">
                        #{lig.globalRank}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">P{lig.prestige}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="gold">{lig.philosophy}</Badge>
                    <Badge tone={access.allowed ? 'emerald' : 'amber'}>
                      {access.allowed
                        ? 'Acceso abierto'
                        : access.missingReasons[0] ?? 'Bloqueado'}
                    </Badge>
                  </div>
                </div>

                {star && (
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0B0E14] border border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onOpenProfile(star, false);
                      }}
                      className="shrink-0 cursor-pointer hover:opacity-90"
                    >
                      <WrestlerAvatar wrestler={star} size="md" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onOpenProfile(star, false);
                        }}
                        className="text-sm font-semibold text-white hover:text-[#E5A93C] truncate block text-left cursor-pointer"
                      >
                        {star.name}
                      </button>
                      <div className="text-xs text-[#E5A93C] truncate">
                        {star.age}a · OVR {star.ovr}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onInspectCompany(lig);
                    }}
                    className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-[#0B0E14] border border-white/15 hover:border-white/30 text-xs text-slate-200 cursor-pointer"
                  >
                    Ver Roster ({lig.roster.length}) y Títulos
                  </button>
                  <button
                    type="button"
                    disabled={disabled && !isActiveCollab}
                    onClick={() => {
                      soundEngine.playSignContract();
                      onStartInternationalCollab(lig.id);
                    }}
                    className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      isActiveCollab
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                        : 'bg-sky-500 hover:bg-sky-400 text-[#0B0E14] disabled:opacity-40'
                    }`}
                  >
                    <Handshake className="w-4 h-4" />
                    {isActiveCollab
                      ? 'Colaboración Lista'
                      : !access.allowed
                      ? 'Requiere Prestigio/Fans'
                      : lig.collabCooldown > 0
                      ? `En espera (${lig.collabCooldown} sem.)`
                      : 'Pactar Show ($32,000)'}
                  </button>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
