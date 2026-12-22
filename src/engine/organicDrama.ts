import { clamp, engineRandom } from '../data/wrestlerFactory';
import {
  CareerState,
  DynamicEvent,
  Faction,
  Rivalry,
  TagTeam,
  WorldNewsItem,
  Wrestler,
} from '../types/game';
import { sanitizeTagTeamName } from '../data/ecosystemGenerator';
import { appendCareerMilestone } from './careerHistory';

function shiftMoraleLocal(w: Wrestler, delta: number, minVal = 8, maxVal = 100): Wrestler {
  const base = w.morale ?? w.psychology?.careerSatisfaction ?? 75;
  const next = clamp(Math.round(base + delta), minVal, maxVal);
  return {
    ...w,
    morale: next,
    psychology: {
      ...w.psychology,
      careerSatisfaction: next,
    },
  };
}

function pairHasActiveRivalry(rivalries: Rivalry[], aId: string, bId: string): Rivalry | undefined {
  return rivalries.find(
    (r) =>
      !r.resolved &&
      ((r.wrestlerAId === aId && r.wrestlerBId === bId) ||
        (r.wrestlerAId === bId && r.wrestlerBId === aId))
  );
}

const ORGANIC_TEAM_NAMES = [
  'Código de Honor',
  'Furia Nocturna',
  'Dúo Dinamita',
  'Guardia Dorada',
  'Pacto de Acero',
  'Relámpago y Trueno',
  'Alianza Letal',
  'Herederos del Ring',
  'Sindicato del Caos',
  'Hermanos de Batalla',
];

export function buildOrganicDramaEventTemplates(
  state: CareerState,
  healthy: Wrestler[]
): DynamicEvent[] {
  if (healthy.length < 2) return [];
  const events: DynamicEvent[] = [];
  const activeTeams = (state.tagTeams ?? []).filter((t) => t.active && t.memberIds.length === 2);
  const activeFactions = (state.factions ?? []).filter((f) => f.active && f.memberIds.length >= 3);
  const usedTeamNames = new Set((state.tagTeams ?? []).map((t) => t.name.toLowerCase()));

  // 1. Traición de pareja (uses a real tag team, preferring highest tension)
  const tenseTeam = [...activeTeams].sort((a, b) => (b.tension ?? 0) - (a.tension ?? 0))[0];
  if (tenseTeam) {
    const mA = healthy.find((w) => w.id === tenseTeam.memberIds[0]);
    const mB = healthy.find((w) => w.id === tenseTeam.memberIds[1]);
    if (mA && mB) {
      events.push({
        id: `evt_org_traicion_${state.week}_${tenseTeam.id}`,
        templateId: 'org_traicion_pareja',
        title: `Fractura en "${tenseTeam.name}": ${mA.name} amenaza con traicionar a ${mB.name}`,
        description: `Los egos y la falta de protagonismo están rompiendo a "${tenseTeam.name}". ${mA.name} deslizó en privado que está listo para atacar a ${mB.name} en vivo.`,
        category: 'vestidores',
        imageUrl: mA.portraitUrl,
        involvedWrestlerId: mA.id,
        secondaryWrestlerId: mB.id,
        options: [
          {
            id: 'org_betray_team',
            label: 'Aprobar la traición en televisión',
            effectHint: `Rompe "${tenseTeam.name}", gira a ${mA.name}, abre rivalidad (68% calor) y +0.26★`,
          },
          {
            id: 'org_betray_mediate',
            label: 'Mediar y salvar el equipo ($0)',
            effectHint: 'Reduce tensión, +10 Confianza en la pareja y +6 Moral',
          },
        ],
      });
    }
  }

  // 2. Exigencia de oportunidad (hot non-champion demands spotlight/title shot)
  const demandCandidate = [...healthy]
    .filter((w) => !(w.titlesHeld?.length ?? 0) && !w.titleHeld)
    .sort((a, b) => (b.momentum + (b.ovr ?? 65) * 0.4) - (a.momentum + (a.ovr ?? 65) * 0.4))[0];
  const topStarRival = healthy.find(
    (w) => demandCandidate && w.id !== demandCandidate.id && w.gender === demandCandidate.gender
  );
  if (demandCandidate && topStarRival) {
    events.push({
      id: `evt_org_exige_${state.week}_${demandCandidate.id}`,
      templateId: 'org_exige_oportunidad',
      title: `${demandCandidate.name} exige una oportunidad estelar`,
      description: `Con momentum en alza (${demandCandidate.momentum}), ${demandCandidate.name} entró a tu oficina reclamando una lucha titular o un lugar fijo en el evento estelar.`,
      category: 'vestidores',
      imageUrl: demandCandidate.portraitUrl,
      involvedWrestlerId: demandCandidate.id,
      secondaryWrestlerId: topStarRival.id,
      options: [
        {
          id: 'org_demand_promise',
          label: 'Prometer oportunidad titular (8 sem.)',
          effectHint: '+12 Moral, +10 Momentum y promesa contractual activa',
        },
        {
          id: 'org_demand_grudge',
          label: `Retarlo ante ${topStarRival.name}`,
          effectHint: `Crea rivalidad automática vs ${topStarRival.name} (54% calor) y +0.18★`,
        },
        {
          id: 'org_demand_deny',
          label: 'Negar el pedido por ahora',
          effectHint: '-14 Moral y riesgo de que pida salir de la empresa',
        },
      ],
    });
  }

  // 3. Estrella quiere abandonar la empresa
  const restlessStar = [...healthy]
    .sort((a, b) => (a.morale - b.morale) + ((b.ovr ?? 65) - (a.ovr ?? 65)) * 0.25)[0];
  if (restlessStar) {
    const retentionCost = Math.max(8000, Math.round(restlessStar.salary * 2.2));
    events.push({
      id: `evt_org_salida_${state.week}_${restlessStar.id}`,
      templateId: 'org_estrella_quiere_irse',
      title: `${restlessStar.name} evalúa abandonar ${state.brand.name}`,
      description: `El entorno de ${restlessStar.name} filtró que siente estancamiento creativo y que escucha sondeos de empresas rivales.`,
      category: 'contrato',
      imageUrl: restlessStar.portraitUrl,
      involvedWrestlerId: restlessStar.id,
      retentionCost,
      options: [
        {
          id: 'org_leave_renew',
          label: `Blindar con bono (-$${retentionCost.toLocaleString('es-ES')})`,
          effectHint: '+14% salario, +12 sem. de contrato, +16 Moral y apaga rumores',
        },
        {
          id: 'org_leave_promise',
          label: 'Prometer impulso y lucha titular',
          effectHint: '+10 Moral, +8 Momentum y promesa creativa (8 sem.)',
        },
        {
          id: 'org_leave_hardball',
          label: 'Mantener postura firme ($0)',
          effectHint: '-16 Moral, activa "Quiere salir" y filtración viral en prensa',
        },
      ],
    });
  }

  // 4. Amistad forjada en vestidores (can become a real tag team)
  const unteamedPool = healthy.filter((w) => !w.tagTeamId);
  const friendA = unteamedPool[0];
  const friendB = unteamedPool.find(
    (w) =>
      friendA &&
      w.id !== friendA.id &&
      w.gender === friendA.gender &&
      w.alignment === friendA.alignment
  );
  if (friendA && friendB) {
    const suggestedName = sanitizeTagTeamName(
      ORGANIC_TEAM_NAMES[Math.floor(engineRandom() * ORGANIC_TEAM_NAMES.length)],
      friendA,
      friendB,
      `tt_friend_${state.week}`,
      usedTeamNames
    );
    events.push({
      id: `evt_org_amistad_${state.week}_${friendA.id}`,
      templateId: 'org_amistad_forjada',
      title: `Gran amistad entre ${friendA.name} y ${friendB.name}`,
      description: `Ambos pasan horas entrenando juntos y el vestidor destaca su química natural. ¿Quieres convertir su amistad en una dupla oficial?`,
      category: 'alianza_equipo',
      imageUrl: friendA.portraitUrl,
      involvedWrestlerId: friendA.id,
      secondaryWrestlerId: friendB.id,
      suggestedTeamName: suggestedName,
      options: [
        {
          id: 'org_friend_team',
          label: `Formar equipo "${suggestedName}"`,
          effectHint: 'Nueva pareja oficial con 80 de química y +10 Moral a ambos',
        },
        {
          id: 'org_friend_push',
          label: 'Impulsar su entrenamiento conjunto',
          effectHint: '+1 Lucha y +1 Micrófono para ambos +8 Moral',
        },
      ],
    });
  }

  // 5. Conflicto entre compañeros
  const conflictPair = (() => {
    if (activeTeams.length > 0) {
      const t = activeTeams[Math.floor(engineRandom() * activeTeams.length)];
      const a = healthy.find((w) => w.id === t.memberIds[0]);
      const b = healthy.find((w) => w.id === t.memberIds[1]);
      if (a && b) return [a, b, `del equipo "${t.name}"`] as const;
    }
    if (activeFactions.length > 0) {
      const f = activeFactions[0];
      const a = healthy.find((w) => w.id === f.memberIds[0]);
      const b = healthy.find((w) => w.id === f.memberIds[1]);
      if (a && b) return [a, b, `de "${f.name}"`] as const;
    }
    if (healthy.length >= 2) {
      return [healthy[0], healthy[1], 'del vestidor principal'] as const;
    }
    return null;
  })();

  if (conflictPair) {
    const [cA, cB, contextLabel] = conflictPair;
    events.push({
      id: `evt_org_conflicto_${state.week}_${cA.id}`,
      templateId: 'org_conflicto_companeros',
      title: `Altercado entre compañeros: ${cA.name} y ${cB.name}`,
      description: `Dos miembros ${contextLabel} discutieron acaloradamente por los minutos en cámara y el reparto de bonos antes del show.`,
      category: 'vestidores',
      imageUrl: cB.portraitUrl,
      involvedWrestlerId: cA.id,
      secondaryWrestlerId: cB.id,
      options: [
        {
          id: 'org_conflict_match',
          label: 'Llevar el conflicto al ring',
          effectHint: 'Activa rivalidad (60% calor), +0.22★ próximo show y noticia viral',
        },
        {
          id: 'org_conflict_fine',
          label: 'Multar a ambos (+$6,000)',
          effectHint: '+$6,000 al presupuesto y disciplina (-6 Moral a ambos)',
        },
        {
          id: 'org_conflict_peace',
          label: 'Reunión de paz en dirección ($0)',
          effectHint: 'Reduce tensión grupal y +8 Moral a ambos',
        },
      ],
    });
  }

  // 6. Alianza estelar (two top stars plot power pact)
  const starsSorted = [...healthy].sort((a, b) => (b.ovr ?? 65) - (a.ovr ?? 65));
  const star1 = starsSorted[0];
  const star2 = starsSorted.find((w) => w.id !== star1?.id && w.gender === star1?.gender);
  if (star1 && star2 && !pairHasActiveRivalry(state.rivalries, star1.id, star2.id)) {
    events.push({
      id: `evt_org_alianza_${state.week}_${star1.id}`,
      templateId: 'org_alianza_estelar',
      title: `Alianza estelar: ${star1.name} & ${star2.name}`,
      description: `Dos figuras de peso proponen unir fuerzas en pantalla para intimidar a toda la división. ¿Respaldas su pacto o preparas una trampa?`,
      category: 'alianza_equipo',
      imageUrl: star1.portraitUrl,
      involvedWrestlerId: star1.id,
      secondaryWrestlerId: star2.id,
      options: [
        {
          id: 'org_alliance_official',
          label: 'Respaldar la alianza de poder',
          effectHint: '+0.20★ próximo show, +2,200 Fans y +10 Momentum a ambos',
        },
        {
          id: 'org_alliance_trap',
          label: 'Preparar una emboscada / giro en vivo',
          effectHint: `Gira a ${star2.name}, abre rivalidad (64% calor) y noticia BOMBAZO`,
        },
      ],
    });
  }

  // 7. Motín en facción
  const mutinyFac = [...activeFactions].sort((a, b) => b.tension - a.tension)[0];
  if (mutinyFac) {
    const leader = healthy.find((w) => w.id === mutinyFac.leaderId);
    const deputy = mutinyFac.memberIds
      .filter((id) => id !== mutinyFac.leaderId)
      .map((id) => healthy.find((w) => w.id === id))
      .find((w): w is Wrestler => Boolean(w));
    if (leader && deputy) {
      events.push({
        id: `evt_org_motin_${state.week}_${mutinyFac.id}`,
        templateId: 'org_motin_faccion',
        title: `Motín en "${mutinyFac.name}": ${deputy.name} desafía a ${leader.name}`,
        description: `Dentro de "${mutinyFac.name}" crecen las dudas sobre el mando de ${leader.name}. ${deputy.name} exige tomar las riendas del grupo.`,
        category: 'faccion',
        imageUrl: deputy.portraitUrl,
        involvedWrestlerId: deputy.id,
        secondaryWrestlerId: leader.id,
        targetFactionId: mutinyFac.id,
        options: [
          {
            id: 'org_coup_crown',
            label: `Coronar a ${deputy.name} como nuevo líder`,
            effectHint: 'Cambio de mando, +12 Heat de facción y -16 Tensión',
          },
          {
            id: 'org_coup_split',
            label: `Expulsar a ${deputy.name} y encender guerra`,
            effectHint: `Sale de la facción, gira de rol y abre rivalidad vs ${leader.name}`,
          },
          {
            id: 'org_coup_payoff',
            label: 'Pagar bono de unidad (-$7,500)',
            effectHint: 'Mantiene al grupo unido, +12 Cohesión y +8 Moral interna',
          },
        ],
      });
    }
  }

  return events;
}

export interface OrganicChoiceResult {
  handled: boolean;
  feedback: string;
  budgetDelta: number;
  fansDelta: number;
  prestigeDelta: number;
  nextShowRatingModDelta: number;
  roster: Wrestler[];
  tagTeams: TagTeam[];
  factions: Faction[];
  rivalries: Rivalry[];
  newsItems: WorldNewsItem[];
}

export function applyOrganicDramaEventChoice(
  optionId: string,
  evt: DynamicEvent,
  ctx: {
    state: CareerState;
    roster: Wrestler[];
    tagTeams: TagTeam[];
    factions: Faction[];
    rivalries: Rivalry[];
  }
): OrganicChoiceResult {
  let roster = ctx.roster;
  let tagTeams = ctx.tagTeams;
  let factions = ctx.factions;
  const rivalries = [...ctx.rivalries];
  const newsItems: WorldNewsItem[] = [];
  let budgetDelta = 0;
  let fansDelta = 0;
  let prestigeDelta = 0;
  let nextShowRatingModDelta = 0;
  let feedback = '';
  let handled = true;
  const { state } = ctx;

  const ensureRivalry = (aId: string, bId: string, heat: number, originNote: string) => {
    const existing = pairHasActiveRivalry(rivalries, aId, bId);
    if (existing) {
      existing.heat = Math.min(100, Math.max(existing.heat + 18, heat));
      existing.stage = existing.heat >= 70 ? 'climax' : 'escalada';
    } else {
      rivalries.push({
        id: `riv_org_${state.week}_${aId}_${bId}`,
        wrestlerAId: aId,
        wrestlerBId: bId,
        heat,
        weeksActive: 1,
        resolved: false,
        titleInvolved: false,
        category: 'personal',
        stage: heat >= 70 ? 'climax' : 'escalada',
        originNote,
      });
    }
  };

  switch (optionId) {
    case 'org_betray_team': {
      const traitor = roster.find((w) => w.id === evt.involvedWrestlerId);
      const victim = roster.find((w) => w.id === evt.secondaryWrestlerId);
      if (traitor && victim) {
        const nextAlign = traitor.alignment === 'Face' ? 'Heel' : 'Face';
        const brokenTeam = tagTeams.find(
          (t) =>
            (t.memberIds[0] === traitor.id && t.memberIds[1] === victim.id) ||
            (t.memberIds[1] === traitor.id && t.memberIds[0] === victim.id)
        );
        tagTeams = tagTeams.filter((t) => t.id !== brokenTeam?.id);
        roster = roster.map((w) => {
          if (w.id === traitor.id) {
            return appendCareerMilestone(
              {
                ...shiftMoraleLocal(w, 8),
                alignment: nextAlign,
                tagTeamId: null,
                momentum: clamp(w.momentum + 14, 10, 100),
                popularity: clamp(w.popularity + 3, 1, 99),
              },
              {
                id: `ms_tbetray_${state.week}_${w.id}`,
                week: state.week,
                type: 'faccion',
                title: `Traicionó a ${victim.name}`,
                detail: brokenTeam
                  ? `Rompió "${brokenTeam.name}" y giró a ${nextAlign}.`
                  : `Giro impactante a ${nextAlign}.`,
                promotionName: state.brand.name,
              }
            );
          }
          if (w.id === victim.id) {
            return {
              ...shiftMoraleLocal(w, -4),
              tagTeamId: null,
              momentum: clamp(w.momentum + 8, 10, 100),
            };
          }
          return w;
        });
        ensureRivalry(traitor.id, victim.id, 68, `Traición impactante en ${brokenTeam?.name ?? 'TV'}`);
        nextShowRatingModDelta += 0.26;
        fansDelta += 2600;
        newsItems.push({
          id: `wn_orgbetray_${state.week}_${traitor.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'historia_interna',
          eventKind: 'escandalo',
          virality: 91,
          wrestlerId: traitor.id,
          wrestlerName: traitor.name,
          headline: `¡TRAICIÓN BRUTAL! ${traitor.name} destruye "${brokenTeam?.name ?? 'la alianza'}" y ataca a ${victim.name}`,
          detail: `En uno de los momentos más virales del año, ${traitor.name} giró a ${nextAlign} y encendió una guerra personal contra ${victim.name}.`,
        });
        feedback = `¡Traición histórica! "${brokenTeam?.name ?? 'La pareja'}" se rompió, ${traitor.name} giró a ${nextAlign} y nació una rivalidad (68% calor).`;
      }
      break;
    }
    case 'org_betray_mediate': {
      tagTeams = tagTeams.map((t) =>
        evt.involvedWrestlerId &&
        evt.secondaryWrestlerId &&
        t.memberIds.includes(evt.involvedWrestlerId) &&
        t.memberIds.includes(evt.secondaryWrestlerId)
          ? {
              ...t,
              tension: Math.max(0, (t.tension ?? 20) - 24),
              trust: Math.min(100, (t.trust ?? 60) + 12),
              status: 'reconciliada' as const,
            }
          : t
      );
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId || w.id === evt.secondaryWrestlerId
          ? shiftMoraleLocal(w, 6)
          : w
      );
      feedback = 'Mediación exitosa: se salvó el equipo (+12 Confianza y +6 Moral).';
      break;
    }
    case 'org_demand_promise': {
      const target = roster.find((w) => w.id === evt.involvedWrestlerId);
      if (target) {
        roster = roster.map((w) =>
          w.id === target.id
            ? {
                ...shiftMoraleLocal(w, 12),
                momentum: clamp(w.momentum + 10, 10, 100),
                satisfactionLog: {
                  ...w.satisfactionLog,
                  wantsToLeave: false,
                },
                contract: {
                  ...w.contract,
                  promisedTitleShot: true,
                  promiseDeadlineWeek: state.week + 8,
                },
              }
            : w
        );
        feedback = `${target.name} celebró tu respaldo (+12 Moral, +10 Momentum y promesa titular en 8 sem.).`;
      }
      break;
    }
    case 'org_demand_grudge': {
      const challenger = roster.find((w) => w.id === evt.involvedWrestlerId);
      const foil = roster.find((w) => w.id === evt.secondaryWrestlerId);
      if (challenger && foil) {
        ensureRivalry(challenger.id, foil.id, 54, `${challenger.name} exige respeto ante ${foil.name}`);
        nextShowRatingModDelta += 0.18;
        roster = roster.map((w) =>
          w.id === challenger.id ? { ...shiftMoraleLocal(w, 4), momentum: clamp(w.momentum + 6, 10, 100) } : w
        );
        newsItems.push({
          id: `wn_orggrudge_${state.week}_${challenger.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'historia_interna',
          eventKind: 'sorpresa_mundial',
          virality: 78,
          wrestlerId: challenger.id,
          wrestlerName: challenger.name,
          headline: `${challenger.name} exige su lugar y reta públicamente a ${foil.name}`,
          detail: `La dirección aprobó el duelo de orgullo en ${state.brand.name}; la tensión ya escala rumbo al próximo show.`,
        });
        feedback = `Rivalidad encendida entre ${challenger.name} y ${foil.name} (54% calor, +0.18★).`;
      }
      break;
    }
    case 'org_demand_deny': {
      const target = roster.find((w) => w.id === evt.involvedWrestlerId);
      if (target) {
        roster = roster.map((w) =>
          w.id === target.id
            ? {
                ...shiftMoraleLocal(w, -14),
                satisfactionLog: {
                  ...w.satisfactionLog,
                  wantsToLeave: w.morale - 14 <= 48,
                },
              }
            : w
        );
        feedback = `Negaste la oportunidad a ${target.name} (-14 Moral; crece el malestar).`;
      }
      break;
    }
    case 'org_leave_renew': {
      const target = roster.find((w) => w.id === evt.involvedWrestlerId);
      const cost = evt.retentionCost ?? 10000;
      if (target) {
        budgetDelta -= cost;
        const newSalary = Math.min(250000, Math.round((target.salary * 1.14) / 100) * 100);
        roster = roster.map((w) =>
          w.id === target.id
            ? {
                ...shiftMoraleLocal(w, 16),
                salary: newSalary,
                contractWeeks: w.contractWeeks + 12,
                satisfactionLog: {
                  ...w.satisfactionLog,
                  wantsToLeave: false,
                  refusesRenewal: false,
                },
                contract: {
                  ...w.contract,
                  salary: newSalary,
                  expiryWeek: w.contract.expiryWeek + 12,
                  renewalStatus: 'aceptada',
                },
              }
            : w
        );
        feedback = `${target.name} renovó su compromiso (-$${cost.toLocaleString('es-ES')}, +14% salario, +12 sem. y +16 Moral).`;
      }
      break;
    }
    case 'org_leave_promise': {
      const target = roster.find((w) => w.id === evt.involvedWrestlerId);
      if (target) {
        roster = roster.map((w) =>
          w.id === target.id
            ? {
                ...shiftMoraleLocal(w, 10),
                momentum: clamp(w.momentum + 8, 10, 100),
                satisfactionLog: { ...w.satisfactionLog, wantsToLeave: false },
                contract: {
                  ...w.contract,
                  promisedTitleShot: true,
                  promiseDeadlineWeek: state.week + 8,
                },
              }
            : w
        );
        feedback = `Calma temporal con ${target.name} (+10 Moral, promesa titular en 8 sem.).`;
      }
      break;
    }
    case 'org_leave_hardball': {
      const target = roster.find((w) => w.id === evt.involvedWrestlerId);
      if (target) {
        roster = roster.map((w) =>
          w.id === target.id
            ? {
                ...shiftMoraleLocal(w, -16),
                satisfactionLog: {
                  ...w.satisfactionLog,
                  wantsToLeave: true,
                },
              }
            : w
        );
        newsItems.push({
          id: `wn_orgleave_${state.week}_${target.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'crisis',
          eventKind: 'escandalo',
          virality: clamp(78 + Math.round(target.popularity / 5), 76, 94),
          wrestlerId: target.id,
          wrestlerName: target.name,
          headline: `¡ÚLTIMA HORA! ${target.name} pide su salida de ${state.brand.name}`,
          detail: `Tras una tensa reunión con la gerencia, ${target.name} dejó clara su intención de abandonar la empresa al terminar su vínculo.`,
        });
        feedback = `${target.name} pidió oficialmente salir (-16 Moral y filtración en prensa).`;
      }
      break;
    }
    case 'org_friend_team': {
      const fA = roster.find((w) => w.id === evt.involvedWrestlerId);
      const fB = roster.find((w) => w.id === evt.secondaryWrestlerId);
      if (fA && fB && fA.id !== fB.id) {
        const usedNames = new Set(tagTeams.map((t) => t.name.toLowerCase()));
        const name = sanitizeTagTeamName(
          evt.suggestedTeamName ?? 'Alianza de Honor',
          fA,
          fB,
          `tt_friend_${state.week}`,
          usedNames
        );
        const id = `tt_friend_${state.week}_${fA.id}`;
        tagTeams = [
          ...tagTeams,
          {
            id,
            name,
            promotionId: 'player',
            memberIds: [fA.id, fB.id],
            chemistry: 80,
            wins: 0,
            losses: 0,
            finisher: 'Sincronía Total',
            active: true,
            trust: 82,
            tension: 4,
            status: 'activa',
            history: [`Sem. ${state.week}: Nacieron a partir de una gran amistad en vestidores.`],
          },
        ];
        roster = roster.map((w) =>
          w.id === fA.id || w.id === fB.id
            ? { ...shiftMoraleLocal(w, 10), tagTeamId: id }
            : w
        );
        newsItems.push({
          id: `wn_orgteam_${state.week}_${fA.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'historia_interna',
          eventKind: 'sorpresa_mundial',
          virality: 68,
          headline: `Nueva dupla oficial en ${state.brand.name}: "${name}" (${fA.name} & ${fB.name})`,
          detail: `Su química fuera del ring se convierte en equipo oficial listo para competir por los títulos en parejas.`,
        });
        feedback = `¡Equipo "${name}" creado con 80 de química (+10 Moral a ambos)!`;
      }
      break;
    }
    case 'org_friend_push': {
      roster = roster.map((w) => {
        if (w.id !== evt.involvedWrestlerId && w.id !== evt.secondaryWrestlerId) return w;
        return {
          ...shiftMoraleLocal(w, 8),
          skill: Math.min(96, w.skill + 1),
          mic: Math.min(96, w.mic + 1),
        };
      });
      feedback = 'Entrenamiento compartido: +1 Lucha, +1 Micrófono y +8 Moral para ambos.';
      break;
    }
    case 'org_conflict_match': {
      const cA = roster.find((w) => w.id === evt.involvedWrestlerId);
      const cB = roster.find((w) => w.id === evt.secondaryWrestlerId);
      if (cA && cB) {
        ensureRivalry(cA.id, cB.id, 60, 'Altercado entre compañeros en vestidores');
        nextShowRatingModDelta += 0.22;
        newsItems.push({
          id: `wn_orgconf_${state.week}_${cA.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'historia_interna',
          eventKind: 'escandalo',
          virality: 82,
          wrestlerId: cA.id,
          wrestlerName: cA.name,
          headline: `¡Chispas en vestidores! ${cA.name} y ${cB.name} se van a las manos y chocarán en el ring`,
          detail: `La gerencia de ${state.brand.name} convirtió el altercado entre compañeros en una rivalidad estelar.`,
        });
        feedback = `Conflicto llevado a TV: rivalidad (60% calor) y +0.22★ para el próximo show.`;
      }
      break;
    }
    case 'org_conflict_fine': {
      budgetDelta += 6000;
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId || w.id === evt.secondaryWrestlerId
          ? shiftMoraleLocal(w, -6)
          : w
      );
      feedback = 'Sanción disciplinaria aplicada (+$6,000, -6 Moral a los implicados).';
      break;
    }
    case 'org_conflict_peace': {
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId || w.id === evt.secondaryWrestlerId
          ? shiftMoraleLocal(w, 8)
          : w
      );
      factions = factions.map((f) =>
        evt.involvedWrestlerId && f.memberIds.includes(evt.involvedWrestlerId)
          ? { ...f, tension: Math.max(5, f.tension - 12), cohesion: Math.min(100, f.cohesion + 6) }
          : f
      );
      feedback = 'Paz restaurada en vestidores (+8 Moral y menos tensión interna).';
      break;
    }
    case 'org_alliance_official': {
      nextShowRatingModDelta += 0.2;
      fansDelta += 2200;
      prestigeDelta += 1;
      roster = roster.map((w) =>
        w.id === evt.involvedWrestlerId || w.id === evt.secondaryWrestlerId
          ? { ...shiftMoraleLocal(w, 8), momentum: clamp(w.momentum + 10, 10, 100) }
          : w
      );
      feedback = 'Alianza estelar confirmada: +2,200 Fans, +1 Prestigio y +0.20★ próximo show.';
      break;
    }
    case 'org_alliance_trap': {
      const a1 = roster.find((w) => w.id === evt.involvedWrestlerId);
      const a2 = roster.find((w) => w.id === evt.secondaryWrestlerId);
      if (a1 && a2) {
        const nextAlign = a2.alignment === 'Face' ? 'Heel' : 'Face';
        roster = roster.map((w) =>
          w.id === a2.id
            ? { ...shiftMoraleLocal(w, 6), alignment: nextAlign, momentum: clamp(w.momentum + 10, 10, 100) }
            : w
        );
        ensureRivalry(a1.id, a2.id, 64, `Emboscada de ${a2.name} contra ${a1.name}`);
        nextShowRatingModDelta += 0.24;
        newsItems.push({
          id: `wn_orgtrap_${state.week}_${a2.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'historia_interna',
          eventKind: 'escandalo',
          virality: 88,
          wrestlerId: a2.id,
          wrestlerName: a2.name,
          headline: `¡BOMBAZO! ${a2.name} tiende una trampa a ${a1.name} y rompe la alianza`,
          detail: `El falso pacto detonó uno de los giros más comentados en ${state.brand.name}.`,
        });
        feedback = `¡Giro maestro! ${a2.name} giró a ${nextAlign} y nació rivalidad (64% calor).`;
      }
      break;
    }
    case 'org_coup_crown': {
      const fac = factions.find((f) => f.id === evt.targetFactionId);
      const deputy = roster.find((w) => w.id === evt.involvedWrestlerId);
      if (fac && deputy) {
        factions = factions.map((f) =>
          f.id === fac.id
            ? {
                ...f,
                leaderId: deputy.id,
                tension: Math.max(15, f.tension - 16),
                heat: clamp(f.heat + 12, 20, 100),
                history: [`${deputy.name} asumió el liderazgo (Sem. ${state.week}).`, ...f.history].slice(0, 8),
              }
            : f
        );
        roster = roster.map((w) =>
          w.id === deputy.id
            ? { ...shiftMoraleLocal(w, 12), momentum: clamp(w.momentum + 10, 10, 100) }
            : w.id === evt.secondaryWrestlerId
            ? shiftMoraleLocal(w, -8)
            : w
        );
        feedback = `${deputy.name} es el nuevo líder de "${fac.name}" (+12 Heat, -16 Tensión).`;
      }
      break;
    }
    case 'org_coup_split': {
      const fac = factions.find((f) => f.id === evt.targetFactionId);
      const deputy = roster.find((w) => w.id === evt.involvedWrestlerId);
      const leader = roster.find((w) => w.id === evt.secondaryWrestlerId);
      if (fac && deputy && leader) {
        const nextAlign = deputy.alignment === 'Face' ? 'Heel' : 'Face';
        factions = factions.map((f) =>
          f.id === fac.id
            ? {
                ...f,
                memberIds: f.memberIds.filter((id) => id !== deputy.id),
                tension: Math.max(18, f.tension - 20),
                heat: clamp(f.heat + 14, 20, 100),
                history: [`${deputy.name} fue expulsado tras el motín (Sem. ${state.week}).`, ...f.history].slice(0, 8),
              }
            : f
        );
        roster = roster.map((w) =>
          w.id === deputy.id
            ? { ...shiftMoraleLocal(w, 6), factionId: null, alignment: nextAlign, momentum: clamp(w.momentum + 10, 10, 100) }
            : w
        );
        ensureRivalry(deputy.id, leader.id, 66, `Motín en "${fac.name}"`);
        nextShowRatingModDelta += 0.2;
        newsItems.push({
          id: `wn_orgcoup_${state.week}_${deputy.id}`,
          week: state.week,
          leagueId: 'player',
          leagueName: state.brand.name,
          country: state.brand.country,
          scope: 'nacional',
          category: 'historia_interna',
          eventKind: 'escandalo',
          virality: 85,
          wrestlerId: deputy.id,
          wrestlerName: deputy.name,
          headline: `¡Guerra civil en "${fac.name}"! ${deputy.name} expulsado tras desafiar a ${leader.name}`,
          detail: `El vestidor estalló en ${state.brand.name}; ambos líderes ahora tienen cuentas pendientes en el ring.`,
        });
        feedback = `${deputy.name} dejó "${fac.name}", giró a ${nextAlign} y encendió rivalidad vs ${leader.name}.`;
      }
      break;
    }
    case 'org_coup_payoff': {
      const fac = factions.find((f) => f.id === evt.targetFactionId);
      budgetDelta -= 7500;
      if (fac) {
        factions = factions.map((f) =>
          f.id === fac.id
            ? {
                ...f,
                cohesion: Math.min(100, f.cohesion + 12),
                tension: Math.max(8, f.tension - 14),
              }
            : f
        );
        roster = roster.map((w) =>
          fac.memberIds.includes(w.id) ? shiftMoraleLocal(w, 8) : w
        );
        feedback = `Bono de unidad pagado (-$7,500): "${fac.name}" recupera cohesión (+12) y moral (+8).`;
      }
      break;
    }
    default:
      handled = false;
  }

  return {
    handled,
    feedback,
    budgetDelta,
    fansDelta,
    prestigeDelta,
    nextShowRatingModDelta,
    roster,
    tagTeams,
    factions,
    rivalries,
    newsItems,
  };
}

export function processOrganicRosterDramaWeekly(params: {
  roster: Wrestler[];
  tagTeams: TagTeam[];
  rivalries: Rivalry[];
  week: number;
  promotionName: string;
  country: WorldNewsItem['country'];
}): {
  roster: Wrestler[];
  tagTeams: TagTeam[];
  rivalries: Rivalry[];
  newsItems: WorldNewsItem[];
} {
  let roster = [...params.roster];
  let tagTeams = [...params.tagTeams];
  const rivalries = [...params.rivalries];
  const newsItems: WorldNewsItem[] = [];

  const healthy = roster.filter((w) => !w.retired && w.injuredWeeks === 0);
  if (healthy.length < 4) {
    return { roster, tagTeams, rivalries, newsItems };
  }

  const activeRivalriesCount = rivalries.filter((r) => !r.resolved).length;

  // 1. Spontaneous rivalry ignition (no manual booking needed!)
  if (activeRivalriesCount < 6 && engineRandom() < 0.24) {
    const a = healthy[Math.floor(engineRandom() * healthy.length)];
    const opp = healthy.find(
      (w) =>
        w.id !== a.id &&
        w.gender === a.gender &&
        w.alignment !== a.alignment &&
        !pairHasActiveRivalry(rivalries, a.id, w.id) &&
        !(a.tagTeamId && a.tagTeamId === w.tagTeamId)
    );
    if (opp) {
      const heat = 42 + Math.floor(engineRandom() * 14);
      rivalries.push({
        id: `riv_auto_${params.week}_${a.id}_${opp.id}`,
        wrestlerAId: a.id,
        wrestlerBId: opp.id,
        heat,
        weeksActive: 1,
        resolved: false,
        titleInvolved: false,
        category: 'personal',
        stage: 'escalada',
        originNote: 'Tensión espontánea en redes y vestidores',
      });
      newsItems.push({
        id: `wn_autoriv_${params.week}_${a.id}`,
        week: params.week,
        leagueId: 'player',
        leagueName: params.promotionName,
        country: params.country,
        scope: 'nacional',
        category: 'historia_interna',
        eventKind: 'escandalo',
        virality: clamp(68 + Math.round((a.popularity + opp.popularity) / 10), 66, 88),
        wrestlerId: a.id,
        wrestlerName: `${a.name} vs ${opp.name}`,
        headline: `¡Se enciende la chispa! ${a.name} y ${opp.name} cruzan ataques fuera del ring`,
        detail: `Sin intervención de la directiva, ambos chocaron en redes sociales y encendieron una nueva rivalidad orgánica en ${params.promotionName}.`,
      });
    }
  }

  // 2. Spontaneous friendship -> Tag Team formation
  const activeTeamsCount = tagTeams.filter((t) => t.active).length;
  if (activeTeamsCount < 8 && engineRandom() < 0.08) {
    const unteamed = healthy.filter((w) => !w.tagTeamId);
    const a = unteamed[Math.floor(engineRandom() * unteamed.length)];
    const b = unteamed.find(
      (w) =>
        a &&
        w.id !== a.id &&
        w.gender === a.gender &&
        w.alignment === a.alignment &&
        !pairHasActiveRivalry(rivalries, a.id, w.id)
    );
    if (a && b) {
      const usedNames = new Set(tagTeams.map((t) => t.name.toLowerCase()));
      const name = sanitizeTagTeamName(
        ORGANIC_TEAM_NAMES[Math.floor(engineRandom() * ORGANIC_TEAM_NAMES.length)],
        a,
        b,
        `tt_auto_${params.week}`,
        usedNames
      );
      const id = `tt_auto_${params.week}_${a.id}`;
      tagTeams = [
        ...tagTeams,
        {
          id,
          name,
          promotionId: 'player',
          memberIds: [a.id, b.id],
          chemistry: 76,
          wins: 0,
          losses: 0,
          finisher: 'Combinación Estelar',
          active: true,
          trust: 78,
          tension: 6,
          status: 'activa',
          history: [`Sem. ${params.week}: Se unieron de forma orgánica por amistad en vestidores.`],
        },
      ];
      roster = roster.map((w) =>
        w.id === a.id || w.id === b.id ? { ...shiftMoraleLocal(w, 6), tagTeamId: id } : w
      );
      newsItems.push({
        id: `wn_autoteam_${params.week}_${a.id}`,
        week: params.week,
        leagueId: 'player',
        leagueName: params.promotionName,
        country: params.country,
        scope: 'nacional',
        category: 'historia_interna',
        eventKind: 'sorpresa_mundial',
        virality: 65,
        headline: `Nace "${name}": ${a.name} y ${b.name} forman alianza en ${params.promotionName}`,
        detail: `Tras semanas compartiendo vestidor, ambos decidieron unir fuerzas oficialmente en la división de parejas.`,
      });
    }
  }

  // 3. Organic teammate friction / tension buildup on existing teams
  tagTeams = tagTeams.map((t) => {
    if (!t.active || t.memberIds.length !== 2) return t;
    const mA = roster.find((w) => w.id === t.memberIds[0]);
    const mB = roster.find((w) => w.id === t.memberIds[1]);
    if (!mA || !mB) return t;
    const delta =
      (mA.alignment !== mB.alignment ? 4 : -1) +
      (mA.morale < 58 || mB.morale < 58 ? 4 : 0) +
      (mA.psychology.ego >= 76 && mB.psychology.ego >= 76 ? 2 : 0);
    const nextTension = clamp((t.tension ?? 10) + delta, 0, 100);
    return {
      ...t,
      tension: nextTension,
      status: nextTension >= 65 ? 'en_crisis' : nextTension < 40 && t.status === 'en_crisis' ? 'reconciliada' : t.status,
    };
  });

  // 4. Organic unhappy star wantsToLeave pressure / hot wrestler demands opportunity
  const unhappy = healthy.find(
    (w) =>
      w.morale <= 44 &&
      !w.satisfactionLog.wantsToLeave &&
      (w.satisfactionLog.weeksWithoutBooking >= 2 || w.psychology.boardTrust <= 45)
  );
  if (unhappy && engineRandom() < 0.35) {
    roster = roster.map((w) =>
      w.id === unhappy.id
        ? {
            ...w,
            satisfactionLog: { ...w.satisfactionLog, wantsToLeave: true },
          }
        : w
    );
    newsItems.push({
      id: `wn_autoleave_${params.week}_${unhappy.id}`,
      week: params.week,
      leagueId: 'player',
      leagueName: params.promotionName,
      country: params.country,
      scope: 'nacional',
      category: 'crisis',
      eventKind: 'escandalo',
      virality: clamp(74 + Math.round(unhappy.popularity / 5), 72, 92),
      wrestlerId: unhappy.id,
      wrestlerName: unhappy.name,
      headline: `¡Malestar en ${params.promotionName}! ${unhappy.name} quiere salir de la empresa`,
      detail: `Fuentes del vestidor revelan que ${unhappy.name} está frustrado por su manejo reciente y evalúa cambiar de aires.`,
    });
  } else if (engineRandom() < 0.14) {
    const demanding = healthy.find(
      (w) =>
        !(w.titlesHeld?.length ?? 0) &&
        !w.titleHeld &&
        w.momentum >= 78 &&
        !w.contract.promisedTitleShot
    );
    if (demanding) {
      roster = roster.map((w) =>
        w.id === demanding.id
          ? { ...w, momentum: clamp(w.momentum + 4, 10, 100) }
          : w
      );
      newsItems.push({
        id: `wn_autodem_${params.week}_${demanding.id}`,
        week: params.week,
        leagueId: 'player',
        leagueName: params.promotionName,
        country: params.country,
        scope: 'nacional',
        category: 'historia_interna',
        eventKind: 'estrella_revelacion',
        virality: clamp(68 + Math.round(demanding.popularity / 5), 66, 86),
        wrestlerId: demanding.id,
        wrestlerName: demanding.name,
        headline: `${demanding.name} levanta la voz y exige una oportunidad titular en ${params.promotionName}`,
        detail: `Con una racha imparable (${demanding.momentum} momentum), el público respalda que reciba su chance por el oro.`,
      });
    }
  }

  return { roster, tagTeams, rivalries, newsItems };
}
