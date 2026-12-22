import React, { useState } from 'react';
import { Award, BookOpen, Shield, Star, Tv, Users } from '../ui/icons';
import { COUNTRIES } from '../../data/brands';
import { Division, RivalPromotion, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';
import { assetUrl } from '../../utils/assets';
import { WrestlerAvatar } from '../WrestlerAvatar';
import { Badge, Drawer, Meter } from '../ui';
import { MOOD_META, RIVAL_STORY_LABELS, STRATEGY_META } from './rivalesMeta';

interface RivalCompanyDrawerProps {
  company: RivalPromotion | null;
  onClose: () => void;
  onOpenProfile: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenChampionship?: (championshipId: string) => void;
}

export const RivalCompanyDrawer: React.FC<RivalCompanyDrawerProps> = ({
  company,
  onClose,
  onOpenProfile,
  onOpenChampionship,
}) => {
  const [inspectDivFilter, setInspectDivFilter] = useState<'Todas' | Division>('Todas');

  return (
    <Drawer
      open={Boolean(company)}
      onClose={onClose}
      title={company?.name ?? ''}
      subtitle={
        company
          ? `${COUNTRIES[company.country].flagLabel} · ${company.city} · Est. ${company.foundedYear} · Ranking Mundial #${company.globalRank}`
          : undefined
      }
      breadcrumbs={[
        { label: 'Rivales', onClick: onClose },
        { label: company?.shortCode ?? 'Empresa' },
      ]}
      size="xl"
    >
      {company && (
        <div className="space-y-5">
          <p className="text-xs text-slate-300 leading-relaxed">{company.lore}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-slate-400">Presupuesto</div>
              <div className="font-mono-tabular font-bold text-emerald-400 mt-0.5">
                ${company.budget.toLocaleString('es-ES')}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-slate-400">Ingresos / Nómina Sem.</div>
              <div className="font-mono-tabular font-bold text-white mt-0.5">
                +${Math.round(company.weeklyRevenue / 1000)}k / -$
                {Math.round(company.weeklyPayroll / 1000)}k
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-slate-400">Prestigio / Clima</div>
              <div className="font-mono-tabular font-bold text-[#E5A93C] mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span>{company.prestige}/100</span>
                {company.lockerRoomMood && (
                  <Badge tone={MOOD_META[company.lockerRoomMood].tone}>
                    {MOOD_META[company.lockerRoomMood].label}
                  </Badge>
                )}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#0B0E14] border border-white/10">
              <div className="text-slate-400">Estrategia y Sede</div>
              <div className="font-semibold text-sky-400 mt-0.5 truncate">
                {company.financialStrategy
                  ? STRATEGY_META[company.financialStrategy].label
                  : company.philosophy}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Acad. Nv.{company.academyLevel ?? 1} · Prod. Nv.
                {company.productionLevel ?? 1}
              </div>
            </div>
          </div>

          {(company.factions?.filter((f) => f.active).length ?? 0) > 0 && (
            <div className="p-4 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/25 space-y-2">
              <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5">
                <Shield className="w-4 h-4" />
                Facciones Activas ({company.factions!.filter((f) => f.active).length})
              </div>
              <div className="grid sm:grid-cols-2 gap-2 text-xs">
                {company.factions!
                  .filter((f) => f.active)
                  .map((fac) => {
                    const leader = company.roster.find((w) => w.id === fac.leaderId);
                    return (
                      <div
                        key={fac.id}
                        className="p-2.5 rounded-lg bg-[#141923] border border-white/10 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{fac.name}</div>
                          <div className="text-xs text-slate-400 truncate">
                            {fac.alignment} · Líder: {leader?.name ?? 'Vacante'} ·{' '}
                            {fac.memberIds.length} miembros
                          </div>
                        </div>
                        <Badge tone="gold">{fac.dominance}% dom.</Badge>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {(company.internalStories ?? []).length > 0 && (
            <div className="p-4 rounded-xl bg-[#0B0E14] border border-sky-500/30 space-y-2.5">
              <div className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" />
                Historias Internas del Vestidor
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                {(company.internalStories ?? []).map((st) => (
                  <div
                    key={st.id}
                    className="p-3 rounded-lg bg-[#141923] border border-white/10 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#E5A93C]">
                        {RIVAL_STORY_LABELS[st.category]}
                      </span>
                      <span className="font-mono-tabular text-slate-400">
                        {st.resolved ? 'Resuelta' : `${st.intensity}% · ${st.weeksActive} sem.`}
                      </span>
                    </div>
                    <div className="font-semibold text-white">{st.title}</div>
                    <p className="text-xs text-slate-300 leading-relaxed">{st.summary}</p>
                    <Meter
                      value={st.intensity}
                      max={100}
                      tone={st.resolved ? 'emerald' : 'gold'}
                      size="sm"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {company.lastShowSummary && (
            <div className="p-4 rounded-xl bg-[#0B0E14] border border-[#E5A93C]/30 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5">
                  <Tv className="w-4 h-4" />
                  Último Show · {company.lastShowSummary.showName}
                </div>
                <div className="flex items-center gap-3 text-xs font-mono-tabular">
                  <span className="text-slate-300">
                    {company.lastShowSummary.attendance.toLocaleString('es-ES')} fans
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#E5A93C]">
                    <Star className="w-3.5 h-3.5 fill-[#E5A93C]" />
                    {company.lastShowSummary.rating.toFixed(2)}★
                  </span>
                </div>
              </div>
              <div className="space-y-1 text-xs">
                {company.lastShowSummary.matchHighlights.map((hl, idx) => (
                  <div
                    key={idx}
                    className={`px-2.5 py-1.5 rounded-lg bg-[#141923] border border-white/5 ${
                      idx === 0 ? 'text-white font-semibold' : 'text-slate-300'
                    }`}
                  >
                    {hl}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2">
              <div className="text-xs font-semibold text-[#E5A93C] flex items-center gap-1.5">
                <Award className="w-4 h-4" />
                Campeonatos ({company.championships.length})
              </div>
              {company.championships.map((ch) => {
                const holder = company.roster.find((w) => w.id === ch.holderId);
                return (
                  <div key={ch.id} className="flex items-center justify-between gap-2.5 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={assetUrl(ch.imageUrl)}
                        alt={ch.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-md object-cover border border-[#E5A93C]/35 shrink-0 bg-[#141923]"
                      />
                      {onOpenChampionship ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onClose();
                            onOpenChampionship(ch.id);
                          }}
                          className="text-slate-200 hover:text-[#E5A93C] hover:underline truncate text-left cursor-pointer"
                        >
                          {ch.name} <span className="text-slate-500">({ch.division})</span>
                        </button>
                      ) : (
                        <span className="text-slate-200 truncate">
                          {ch.name} <span className="text-slate-500">({ch.division})</span>
                        </span>
                      )}
                    </div>
                    <span className="text-[#E5A93C] font-medium shrink-0 ml-2">
                      {holder ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onClose();
                            onOpenProfile(holder, false);
                          }}
                          className="hover:underline cursor-pointer"
                        >
                          {holder.name}
                        </button>
                      ) : (
                        'Vacante'
                      )}{' '}
                      ({ch.defenses} def.)
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded-xl bg-[#0B0E14] border border-white/10 space-y-2">
              <div className="text-xs font-semibold text-sky-400 flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                Equipos Oficiales ({company.tagTeams.length})
              </div>
              {company.tagTeams.map((tm) => {
                const m1 = company.roster.find((w) => w.id === tm.memberIds[0]);
                const m2 = company.roster.find((w) => w.id === tm.memberIds[1]);
                return (
                  <div key={tm.id} className="flex items-center justify-between text-xs gap-2">
                    <span className="text-white font-medium truncate">{tm.name}</span>
                    <span className="text-slate-400 truncate ml-2 flex items-center gap-1">
                      {m1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onClose();
                            onOpenProfile(m1, false);
                          }}
                          className="hover:text-[#E5A93C] hover:underline cursor-pointer"
                        >
                          {m1.name.split(' ')[0]}
                        </button>
                      ) : (
                        '?'
                      )}
                      <span>&amp;</span>
                      {m2 ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onClose();
                            onOpenProfile(m2, false);
                          }}
                          className="hover:text-[#E5A93C] hover:underline cursor-pointer"
                        >
                          {m2.name.split(' ')[0]}
                        </button>
                      ) : (
                        '?'
                      )}
                      <span>({tm.chemistry}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h4 className="font-display text-xl font-bold text-white">
                Plantilla Exclusiva ({company.roster.length})
              </h4>
              <select
                value={inspectDivFilter}
                onChange={(e) => setInspectDivFilter(e.target.value as 'Todas' | Division)}
                className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[#0B0E14] border border-white/15 text-xs text-white"
              >
                <option value="Todas">Todas las divisiones</option>
                <option value="Masculina">Masculina</option>
                <option value="Femenina">Femenina</option>
              </select>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {company.roster
                .filter(
                  (w) =>
                    inspectDivFilter === 'Todas' ||
                    (inspectDivFilter === 'Femenina' ? w.gender === 'F' : w.gender === 'M')
                )
                .map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenProfile(w, false);
                    }}
                    className="min-h-[56px] p-3 rounded-xl bg-[#0B0E14] border border-white/10 hover:border-[#E5A93C] text-left flex items-center gap-3 cursor-pointer"
                  >
                    <WrestlerAvatar wrestler={w} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-white truncate">{w.name}</div>
                      <div className="text-xs text-[#E5A93C] truncate">
                        {w.division} · {w.cardPosition} · OVR {w.ovr}
                      </div>
                      <div className="text-xs text-slate-400 font-mono-tabular">
                        Lucha {w.skill} · Pop {w.popularity} · ${w.salary.toLocaleString('es-ES')}/s
                      </div>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </Drawer>
  );
};
