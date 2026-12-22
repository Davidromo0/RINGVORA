import {
  CareerState,
  Championship,
  HallOfFameInfo,
  ShowOutcome,
  UniverseRecords,
  UniverseSeasonRecord,
  WorldNewsItem,
  Wrestler,
  WrestlerCareerMilestone,
  WrestlerCareerStats,
  WrestlerCompanyStint,
} from '../types/game';

export const SEASON_LENGTH_WEEKS = 48;

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export interface SeasonCalendarInfo {
  season: number;
  seasonWeek: number;
  month: number;
  monthName: string;
  weekOfMonth: number;
  isPPV: boolean;
  isMidSeasonClassic: boolean;
  isSeasonFinale: boolean;
  milestoneLabel: string;
  nextMilestoneText: string;
}

export function getSeasonAndCalendar(week: number): SeasonCalendarInfo {
  const safeWeek = Math.max(1, Math.floor(week));
  const season = Math.floor((safeWeek - 1) / SEASON_LENGTH_WEEKS) + 1;
  const seasonWeek = ((safeWeek - 1) % SEASON_LENGTH_WEEKS) + 1;
  const month = Math.floor((seasonWeek - 1) / 4) + 1;
  const monthName = MONTH_NAMES[month - 1] ?? 'Enero';
  const weekOfMonth = ((seasonWeek - 1) % 4) + 1;
  const isPPV = safeWeek % 4 === 0;
  const isMidSeasonClassic = seasonWeek === 24;
  const isSeasonFinale = seasonWeek === SEASON_LENGTH_WEEKS;

  const milestoneLabel = isSeasonFinale
    ? 'Cumbre Eterna · Magno Evento Anual y Gala de Premios'
    : isMidSeasonClassic
    ? 'Clásico de Mitad de Temporada (PPV)'
    : isPPV
    ? `Evento PPV de ${monthName}`
    : `Programa Semanal · ${monthName} (Sem. ${weekOfMonth}/4)`;

  const weeksToNextPpv = (4 - (safeWeek % 4)) % 4;
  const weeksToFinale = SEASON_LENGTH_WEEKS - seasonWeek;
  const nextMilestoneText = isSeasonFinale
    ? 'Hoy: Cumbre Eterna — el evento más grande del año (cierre de temporada y Salón de la Fama)'
    : weeksToFinale <= 4
    ? `Camino a Cumbre Eterna: faltan ${weeksToFinale} sem. (Temporada ${season})`
    : weeksToNextPpv === 0
    ? 'Hoy: Noche de Evento Especial PPV'
    : `Próximo PPV en ${weeksToNextPpv} sem. · Cumbre Eterna en ${weeksToFinale} sem.`;

  return {
    season,
    seasonWeek,
    month,
    monthName,
    weekOfMonth,
    isPPV,
    isMidSeasonClassic,
    isSeasonFinale,
    milestoneLabel,
    nextMilestoneText,
  };
}

export function buildDefaultCareerStats(w: Wrestler): WrestlerCareerStats {
  const totalMatches = Math.max(0, (w.wins ?? 0) + (w.losses ?? 0));
  const bestRating = w.recentMatches?.reduce(
    (mx, m) => Math.max(mx, m.starRating),
    0
  ) ?? (w.tier === 'Estelar' ? 3.8 : 3.2);
  const avgRating =
    totalMatches > 0
      ? Number(
          (
            w.recentMatches && w.recentMatches.length > 0
              ? w.recentMatches.reduce((s, m) => s + m.starRating, 0) / w.recentMatches.length
              : bestRating - 0.35
          ).toFixed(2)
        )
      : 0;
  const reigns = (w.titlesHeld?.length ?? 0) > 0 || w.titleHeld ? 1 : 0;

  return {
    matches: totalMatches,
    wins: w.wins ?? 0,
    losses: w.losses ?? 0,
    mainEvents: w.tier === 'Estelar' ? Math.max(1, Math.floor(totalMatches / 3)) : 0,
    ppvAppearances: Math.floor(totalMatches / 4),
    titleReigns: reigns,
    titleDefenses: reigns,
    totalStarRating: Number((avgRating * totalMatches).toFixed(2)),
    avgStarRating: avgRating,
    bestStarRating: Number(bestRating.toFixed(2)),
    peakOvr: Math.max(w.ovr ?? 70, w.initialOvr ?? 70),
    peakPopularity: w.popularity ?? 60,
    daysAsChampionWeeks: reigns > 0 ? 4 : 0,
  };
}

export function ensureWrestlerCareerData(
  w: Wrestler,
  promotionId: string | undefined,
  promotionName: string,
  currentWeek: number
): Wrestler {
  const stats = w.careerStats
    ? {
        ...w.careerStats,
        peakOvr: Math.max(w.careerStats.peakOvr ?? 60, w.ovr ?? 60),
        peakPopularity: Math.max(w.careerStats.peakPopularity ?? 20, w.popularity ?? 20),
      }
    : buildDefaultCareerStats(w);

  const stints: WrestlerCompanyStint[] =
    w.companyStints && w.companyStints.length > 0
      ? w.companyStints
      : promotionId
      ? [
          {
            promotionId,
            promotionName,
            startWeek: Math.max(1, w.contract?.signedWeek ?? currentWeek),
            matches: 0,
            wins: 0,
            titlesWon: (w.titlesHeld?.length ?? 0) > 0 || w.titleHeld ? 1 : 0,
          },
        ]
      : [];

  const milestones: WrestlerCareerMilestone[] =
    w.careerMilestones && w.careerMilestones.length > 0
      ? w.careerMilestones
      : [
          {
            id: `ms_init_${w.id}`,
            week: Math.max(1, w.contract?.signedWeek ?? 1),
            season: getSeasonAndCalendar(Math.max(1, w.contract?.signedWeek ?? 1)).season,
            type: 'debut',
            title: `Etapa activa en ${promotionName}`,
            detail: `Registro inicial en ${promotionName} (${w.tier}, OVR ${w.ovr ?? 72}).`,
            promotionName,
          },
        ];

  return {
    ...w,
    careerStats: stats,
    companyStints: stints,
    careerMilestones: milestones,
  };
}

export function appendCareerMilestone(
  w: Wrestler,
  milestone: Omit<WrestlerCareerMilestone, 'id' | 'season'> & { id?: string }
): Wrestler {
  const season = getSeasonAndCalendar(milestone.week).season;
  const entry: WrestlerCareerMilestone = {
    id:
      milestone.id ??
      `ms_${milestone.type}_${milestone.week}_${w.id}_${Math.floor(Math.random() * 9999)}`,
    season,
    ...milestone,
  };
  const existing = w.careerMilestones ?? [];
  if (existing.some((e) => e.id === entry.id)) return w;
  return {
    ...w,
    careerMilestones: [entry, ...existing].slice(0, 28),
  };
}

export function recordWrestlerMatchCareer(
  w: Wrestler,
  params: {
    week: number;
    promotionId: string;
    promotionName: string;
    won: boolean;
    starRating: number;
    matchTitle: string;
    isMainEvent: boolean;
    isPPV: boolean;
    wonTitleName?: string;
    defendedTitleName?: string;
  }
): Wrestler {
  const initialized = ensureWrestlerCareerData(
    w,
    params.promotionId,
    params.promotionName,
    params.week
  );
  const prev = initialized.careerStats!;
  const matches = prev.matches + 1;
  const wins = prev.wins + (params.won ? 1 : 0);
  const losses = prev.losses + (params.won ? 0 : 1);
  const totalStarRating = Number((prev.totalStarRating + params.starRating).toFixed(2));
  const avgStarRating = Number((totalStarRating / Math.max(1, matches)).toFixed(2));
  const isBest = params.starRating >= prev.bestStarRating;
  const bestStarRating = isBest ? Number(params.starRating.toFixed(2)) : prev.bestStarRating;
  const titleReigns = prev.titleReigns + (params.wonTitleName ? 1 : 0);
  const titleDefenses = prev.titleDefenses + (params.defendedTitleName ? 1 : 0);

  const nextStints = (initialized.companyStints ?? []).map((st, idx) =>
    idx === 0 && st.endWeek === undefined
      ? {
          ...st,
          matches: st.matches + 1,
          wins: st.wins + (params.won ? 1 : 0),
          titlesWon: st.titlesWon + (params.wonTitleName ? 1 : 0),
        }
      : st
  );

  let updated: Wrestler = {
    ...initialized,
    careerStats: {
      ...prev,
      matches,
      wins,
      losses,
      mainEvents: prev.mainEvents + (params.isMainEvent ? 1 : 0),
      ppvAppearances: prev.ppvAppearances + (params.isPPV ? 1 : 0),
      titleReigns,
      titleDefenses,
      totalStarRating,
      avgStarRating,
      bestStarRating,
      bestMatchTitle: isBest ? params.matchTitle : prev.bestMatchTitle,
      bestMatchWeek: isBest ? params.week : prev.bestMatchWeek,
      peakOvr: Math.max(prev.peakOvr, w.ovr ?? 70),
      peakPopularity: Math.max(prev.peakPopularity, w.popularity ?? 50),
      daysAsChampionWeeks:
        prev.daysAsChampionWeeks + ((w.titlesHeld?.length ?? 0) > 0 || w.titleHeld ? 1 : 0),
    },
    companyStints: nextStints,
  };

  if (params.wonTitleName) {
    updated = appendCareerMilestone(updated, {
      id: `ms_title_${params.week}_${w.id}`,
      week: params.week,
      type: 'titulo',
      title: `Campeón: ${params.wonTitleName}`,
      detail: `Conquistó el ${params.wonTitleName} tras una lucha de ${params.starRating.toFixed(2)}★.`,
      promotionName: params.promotionName,
    });
  } else if (params.starRating >= 4.25) {
    updated = appendCareerMilestone(updated, {
      id: `ms_classic_${params.week}_${w.id}`,
      week: params.week,
      type: 'clasico',
      title: `Clásico de ${params.starRating.toFixed(2)}★`,
      detail: `${params.matchTitle} (${params.won ? 'Victoria' : 'Derrota memorables'}).`,
      promotionName: params.promotionName,
    });
  }

  return updated;
}

export function recordCompanyTransferStint(
  w: Wrestler,
  params: {
    week: number;
    newPromotionId?: string;
    newPromotionName: string;
    type: 'traspaso' | 'cesion' | 'debut';
    exitReason: string;
  }
): Wrestler {
  const prevStints = (w.companyStints ?? []).map((st, idx) =>
    idx === 0 && st.endWeek === undefined
      ? { ...st, endWeek: params.week, exitReason: params.exitReason }
      : st
  );

  const nextStints: WrestlerCompanyStint[] = params.newPromotionId
    ? [
        {
          promotionId: params.newPromotionId,
          promotionName: params.newPromotionName,
          startWeek: params.week,
          matches: 0,
          wins: 0,
          titlesWon: 0,
        },
        ...prevStints,
      ].slice(0, 12)
    : prevStints.slice(0, 12);

  return appendCareerMilestone(
    {
      ...w,
      companyStints: nextStints,
    },
    {
      id: `ms_move_${params.week}_${w.id}_${params.newPromotionId ?? 'fa'}`,
      week: params.week,
      type: params.type,
      title:
        params.type === 'cesion'
          ? `Cesión a ${params.newPromotionName}`
          : params.newPromotionId
          ? `Fichaje por ${params.newPromotionName}`
          : `Salida a Agencia Libre`,
      detail: params.exitReason,
      promotionName: params.newPromotionName,
    }
  );
}

/**
 * Documented Hall of Fame induction thresholds (target: <= ~8% of retirees).
 * Evaluated strictly as a composite gate without loose OR shortcuts.
 */
export const HALL_OF_FAME_THRESHOLDS = {
  minCompositeScore: 99,
  minMatches: 290,
  minWins: 160,
  minPeakOvr: 93,
  minPeakPopularity: 96,
  minBestStarRating: 4.82,
  minTitleReignsOrDefenses: { reigns: 8, defensesAlt: 50 },
  targetMaxInductionRatePct: 8,
} as const;

export function calculateHallOfFameScore(w: Wrestler): number {
  const stats = w.careerStats ?? buildDefaultCareerStats(w);
  const ovrFactor = Math.max(0, (stats.peakOvr - 68) * 1.45);
  const titleFactor = Math.min(28, stats.titleReigns * 6.5 + stats.titleDefenses * 1.4);
  const winFactor = Math.min(18, stats.wins * 0.22);
  const longevityFactor = Math.min(10, stats.matches * 0.08);
  const starFactor = stats.bestStarRating >= 4.0 ? Math.min(16, (stats.bestStarRating - 3.6) * 12) : 0;
  const popFactor = Math.max(0, Math.min(12, (stats.peakPopularity - 72) * 0.52));
  const impactFactor = Math.min(10, stats.mainEvents * 0.45 + (stats.memorableRivalriesCount ?? 0) * 2.5);
  return Math.round(
    Math.max(
      10,
      Math.min(100, 8 + ovrFactor + titleFactor + winFactor + longevityFactor + starFactor + popFactor + impactFactor)
    )
  );
}

export function inductToHallOfFameIfEligible(
  w: Wrestler,
  week: number,
  promotionName: string
): { wrestler: Wrestler; inducted: boolean; newsItem?: WorldNewsItem } {
  if (w.hallOfFame) return { wrestler: w, inducted: false };
  const score = calculateHallOfFameScore(w);
  const stats = w.careerStats ?? buildDefaultCareerStats(w);
  const hasChampionshipLegacy =
    stats.titleReigns >= HALL_OF_FAME_THRESHOLDS.minTitleReignsOrDefenses.reigns ||
    (stats.titleReigns >= 2 &&
      stats.titleDefenses >= HALL_OF_FAME_THRESHOLDS.minTitleReignsOrDefenses.defensesAlt);

  const qualifies =
    score >= HALL_OF_FAME_THRESHOLDS.minCompositeScore &&
    stats.matches >= HALL_OF_FAME_THRESHOLDS.minMatches &&
    stats.wins >= HALL_OF_FAME_THRESHOLDS.minWins &&
    stats.peakOvr >= HALL_OF_FAME_THRESHOLDS.minPeakOvr &&
    stats.peakPopularity >= HALL_OF_FAME_THRESHOLDS.minPeakPopularity &&
    stats.bestStarRating >= HALL_OF_FAME_THRESHOLDS.minBestStarRating &&
    hasChampionshipLegacy;

  if (!qualifies) return { wrestler: w, inducted: false };

  const season = getSeasonAndCalendar(week).season;
  const hof: HallOfFameInfo = {
    inductedWeek: week,
    season,
    score,
    classLabel: `Clase Temporada ${season}`,
    headline: `${w.name} exaltado al Salón de la Fama (${score}/100 legado)`,
  };

  const next = appendCareerMilestone(
    {
      ...w,
      retired: true,
      careerStats: { ...stats, legacyScore: score },
      hallOfFame: hof,
    },
    {
      id: `ms_hof_${week}_${w.id}`,
      week,
      type: 'hof',
      title: `Salón de la Fama · Clase T${season}`,
      detail: `Ingresó tras acumular ${stats.wins} victorias, ${stats.titleReigns} reinados (${stats.titleDefenses} def.) y ${stats.bestStarRating.toFixed(2)}★ de récord.`,
      promotionName,
    }
  );

  const newsItem: WorldNewsItem = {
    id: `wn_hof_${week}_${w.id}`,
    week,
    leagueName: promotionName,
    country: w.nationality,
    scope: 'internacional',
    category: 'campeonato',
    wrestlerId: w.id,
    wrestlerName: w.name,
    headline: `¡Salón de la Fama! ${w.name} recibe exaltación histórica (Clase T${season})`,
    detail: `Con ${stats.wins} triunfos, ${stats.titleReigns} reinados titulares y puntaje histórico ${score}/100, su legado queda inmortalizado.`,
  };

  return { wrestler: next, inducted: true, newsItem };
}

export function updateUniverseRecords(
  prevRecords: UniverseRecords | undefined,
  params: {
    week: number;
    playerBrandName: string;
    playerShowOutcome: ShowOutcome;
    playerRoster: Wrestler[];
    playerChampionships: Championship[];
    leagues: CareerState['leagues'];
    retiredLegends: Wrestler[];
  }
): UniverseRecords {
  const next: UniverseRecords = { ...(prevRecords ?? {}) };

  const bestShowMatch = params.playerShowOutcome.segments
    .filter((s) => s.category === 'combate')
    .sort((a, b) => b.starRating - a.starRating)[0];
  if (
    bestShowMatch &&
    (!next.bestMatchEver || bestShowMatch.starRating > next.bestMatchEver.rating)
  ) {
    next.bestMatchEver = {
      title: bestShowMatch.matchOrPromoName,
      rating: Number(bestShowMatch.starRating.toFixed(2)),
      week: params.week,
      promotionName: params.playerBrandName,
    };
  }

  if (
    !next.highestRatedShow ||
    params.playerShowOutcome.overallRating > next.highestRatedShow.rating
  ) {
    next.highestRatedShow = {
      showTitle: params.playerShowOutcome.showTitle,
      rating: Number(params.playerShowOutcome.overallRating.toFixed(2)),
      week: params.week,
      promotionName: params.playerBrandName,
    };
  }
  for (const lig of params.leagues) {
    if (lig.lastShowSummary && (!next.highestRatedShow || lig.lastShowSummary.rating > next.highestRatedShow.rating)) {
      next.highestRatedShow = {
        showTitle: lig.lastShowSummary.showName,
        rating: Number(lig.lastShowSummary.rating.toFixed(2)),
        week: params.week,
        promotionName: lig.name,
      };
    }
  }

  const checkChamps = (champs: Championship[], roster: Wrestler[], promotionName: string) => {
    for (const c of champs) {
      const holder = c.holderId ? roster.find((w) => w.id === c.holderId) : undefined;
      const reignWeeks = c.holderId ? Math.max(1, params.week - (c.wonWeek ?? params.week)) : c.stats.longestReignWeeks;
      if (holder && (!next.longestTitleReign || reignWeeks > next.longestTitleReign.weeks)) {
        next.longestTitleReign = {
          wrestlerName: holder.name,
          titleName: c.name,
          weeks: reignWeeks,
          promotionName,
        };
      }
      if (holder && (!next.mostTitleDefenses || c.defenses > next.mostTitleDefenses.defenses)) {
        next.mostTitleDefenses = {
          wrestlerName: holder.name,
          titleName: c.name,
          defenses: c.defenses,
          promotionName,
        };
      }
    }
  };
  checkChamps(params.playerChampionships, params.playerRoster, params.playerBrandName);
  for (const lig of params.leagues) {
    checkChamps(lig.championships, lig.roster, lig.name);
  }

  const checkWins = (roster: Wrestler[], promotionName: string) => {
    for (const w of roster) {
      const totalWins = w.careerStats?.wins ?? w.wins ?? 0;
      if (!next.winningestWrestler || totalWins > next.winningestWrestler.wins) {
        next.winningestWrestler = {
          name: w.name,
          wins: totalWins,
          promotionName,
        };
      }
    }
  };
  checkWins(params.playerRoster, params.playerBrandName);
  for (const lig of params.leagues) {
    checkWins(lig.roster, lig.name);
  }
  checkWins(params.retiredLegends, 'Salón de Leyendas');

  return next;
}

export function buildSeasonEndSnapshot(
  state: CareerState,
  season: number,
  currentWeek: number
): UniverseSeasonRecord {
  const startWeek = Math.max(1, currentWeek - SEASON_LENGTH_WEEKS + 1);

  const allStars: Array<{ w: Wrestler; promotionName: string }> = [
    ...state.roster.map((w) => ({ w, promotionName: state.brand.name })),
    ...state.leagues.flatMap((l) => l.roster.map((w) => ({ w, promotionName: l.name }))),
  ];

  const mvpEntry =
    [...allStars].sort((a, b) => {
      const scoreA =
        (a.w.ovr ?? 70) * 1.4 +
        (a.w.careerStats?.wins ?? a.w.wins) * 0.7 +
        (a.w.titlesHeld?.length ?? 0) * 12;
      const scoreB =
        (b.w.ovr ?? 70) * 1.4 +
        (b.w.careerStats?.wins ?? b.w.wins) * 0.7 +
        (b.w.titlesHeld?.length ?? 0) * 12;
      return scoreB - scoreA;
    })[0] ?? { w: state.roster[0], promotionName: state.brand.name };

  const playerTopMatch = state.history
    .filter((s) => s.week >= startWeek)
    .flatMap((s) =>
      s.segments
        .filter((seg) => seg.category === 'combate')
        .map((seg) => ({
          title: seg.matchOrPromoName,
          rating: seg.starRating,
          week: s.week,
          promotionName: state.brand.name,
        }))
    )
    .sort((a, b) => b.rating - a.rating)[0] ?? {
    title: state.lastShowOutcome?.segments[0]?.matchOrPromoName ?? 'Estelar de Temporada',
    rating: state.lastShowOutcome?.overallRating ?? 3.5,
    week: currentWeek,
    promotionName: state.brand.name,
  };

  const standings = [
    {
      name: state.brand.name,
      shortCode: state.brand.shortCode,
      prestige: state.prestige,
      fans: state.fans,
      powerRating: Math.round(
        state.roster.reduce((sum, w) => sum + (w.ovr ?? 70), 0) / Math.max(1, state.roster.length)
      ),
    },
    ...state.leagues.map((l) => ({
      name: l.name,
      shortCode: l.shortCode,
      prestige: l.prestige,
      fans: l.fans,
      powerRating: l.powerRating,
    })),
  ].sort((a, b) => b.prestige * 0.55 + b.powerRating * 0.45 - (a.prestige * 0.55 + a.powerRating * 0.45));

  const topPromotion = standings[0];
  const topRivalry = [...(state.rivalries ?? [])].sort((a, b) => b.heat - a.heat)[0];
  const rivA = topRivalry ? state.roster.find((w) => w.id === topRivalry.wrestlerAId)?.name : undefined;
  const rivB = topRivalry ? state.roster.find((w) => w.id === topRivalry.wrestlerBId)?.name : undefined;

  const hofInductees = state.retiredLegends
    .filter((l) => l.hallOfFame && l.hallOfFame.season === season)
    .map((l) => l.name);

  const championsSnapshot: NonNullable<UniverseSeasonRecord['championsSnapshot']> = [];
  for (const ch of state.championships) {
    const holder = ch.holderId ? state.roster.find((w) => w.id === ch.holderId) : undefined;
    championsSnapshot.push({
      promotionName: state.brand.shortCode,
      titleName: ch.name,
      holderName: holder?.name ?? 'Vacante',
      defenses: ch.defenses,
    });
  }
  for (const lig of state.leagues) {
    const worldBelt = lig.championships[0];
    if (worldBelt) {
      const holder = worldBelt.holderId
        ? lig.roster.find((w) => w.id === worldBelt.holderId)
        : undefined;
      championsSnapshot.push({
        promotionName: lig.shortCode,
        titleName: worldBelt.name,
        holderName: holder?.name ?? 'Vacante',
        defenses: worldBelt.defenses,
      });
    }
  }

  const allTagTeams: NonNullable<UniverseSeasonRecord['topTagTeams']> = [
    ...(state.tagTeams ?? []).map((t) => ({
      name: t.name,
      promotionName: state.brand.shortCode,
      wins: t.wins,
      chemistry: t.chemistry,
    })),
    ...state.leagues.flatMap((l) =>
      (l.tagTeams ?? []).map((t) => ({
        name: t.name,
        promotionName: l.shortCode,
        wins: t.wins,
        chemistry: t.chemistry,
      }))
    ),
  ]
    .sort((a, b) => b.wins * 2 + b.chemistry - (a.wins * 2 + a.chemistry))
    .slice(0, 6);

  const topRivalries: NonNullable<UniverseSeasonRecord['topRivalries']> = [
    ...(state.rivalries ?? []).slice(0, 4).map((r) => {
      const a = state.roster.find((w) => w.id === r.wrestlerAId)?.name ?? 'Estrella A';
      const b = state.roster.find((w) => w.id === r.wrestlerBId)?.name ?? 'Estrella B';
      return { label: `${a} vs. ${b}`, heat: r.heat, promotionName: state.brand.shortCode };
    }),
    ...state.leagues.flatMap((l) =>
      (l.internalStories ?? [])
        .slice(0, 1)
        .map((st) => ({ label: st.title, heat: st.intensity, promotionName: l.shortCode }))
    ),
  ]
    .sort((a, b) => b.heat - a.heat)
    .slice(0, 5);

  const seasonNews = (state.worldNews ?? []).filter((n) => n.week >= startWeek);
  const transfersCount = seasonNews.filter((n) => n.category === 'fichaje').length;
  const retirementsCount = state.retiredLegends.filter(
    (l) => l.careerMilestones?.some((m) => m.type === 'retiro' && m.week >= startWeek)
  ).length;
  const majorEvents = state.history
    .filter((s) => s.week >= startWeek && s.isPPV)
    .map((s) => `${s.showTitle} (${s.overallRating.toFixed(2)}★)`)
    .slice(0, 6);

  const promotionEvolution: NonNullable<UniverseSeasonRecord['promotionEvolution']> = [
    {
      shortCode: state.brand.shortCode,
      name: state.brand.name,
      prestige: state.prestige,
      fans: state.fans,
      budget: state.budget,
      rosterCount: state.roster.length,
    },
    ...state.leagues.map((l) => ({
      shortCode: l.shortCode,
      name: l.name,
      prestige: l.prestige,
      fans: l.fans,
      budget: l.budget,
      rosterCount: l.roster.length,
    })),
  ];

  const scoreAwardEntry = (entry: { w: Wrestler; promotionName: string }) =>
    (entry.w.ovr ?? 70) * 1.4 +
    (entry.w.careerStats?.wins ?? entry.w.wins) * 0.7 +
    (entry.w.titlesHeld?.length ?? 0) * 12;

  const femaleCandidates = allStars.filter((entry) => entry.w.gender === 'F');
  const femaleMvpEntry = [...femaleCandidates].sort(
    (a, b) => scoreAwardEntry(b) - scoreAwardEntry(a)
  )[0];

  const breakoutCandidates = allStars.filter((entry) => (entry.w.age ?? 30) <= 26);
  const breakoutEntry = [...breakoutCandidates].sort((a, b) => {
    const scoreA =
      (a.w.ovr ?? 70) * 1.2 +
      (a.w.careerStats?.wins ?? a.w.wins) * 0.8 +
      (27 - (a.w.age ?? 26)) * 2.5 +
      (a.w.titlesHeld?.length ?? 0) * 10;
    const scoreB =
      (b.w.ovr ?? 70) * 1.2 +
      (b.w.careerStats?.wins ?? b.w.wins) * 0.8 +
      (27 - (b.w.age ?? 26)) * 2.5 +
      (b.w.titlesHeld?.length ?? 0) * 10;
    return scoreB - scoreA;
  })[0];

  const isPlayerTopPromotion =
    topPromotion.shortCode === state.brand.shortCode && topPromotion.name === state.brand.name;
  const topLeagueMatch = isPlayerTopPromotion
    ? undefined
    : state.leagues.find(
        (l) => l.shortCode === topPromotion.shortCode && l.name === topPromotion.name
      );
  const gmOfTheYearName = isPlayerTopPromotion
    ? state.gm?.name ?? state.brand.gm?.name ?? 'General Manager'
    : topLeagueMatch?.gm?.name ?? 'Dirección Deportiva';

  const topTagTeamEntry = allTagTeams[0];

  return {
    season,
    startWeek,
    endWeek: currentWeek,
    wrestlerOfTheYear: {
      name: mvpEntry.w?.name ?? 'Estrella del Año',
      promotionName: mvpEntry.promotionName,
      ovr: mvpEntry.w?.ovr ?? 80,
      wins: mvpEntry.w?.careerStats?.wins ?? mvpEntry.w?.wins ?? 0,
    },
    femaleWrestlerOfTheYear: femaleMvpEntry
      ? {
          name: femaleMvpEntry.w.name,
          promotionName: femaleMvpEntry.promotionName,
          ovr: femaleMvpEntry.w.ovr ?? 75,
          wins: femaleMvpEntry.w.careerStats?.wins ?? femaleMvpEntry.w.wins ?? 0,
        }
      : undefined,
    tagTeamOfTheYear: topTagTeamEntry
      ? {
          name: topTagTeamEntry.name,
          promotionName: topTagTeamEntry.promotionName,
          wins: topTagTeamEntry.wins,
          chemistry: topTagTeamEntry.chemistry,
        }
      : undefined,
    breakoutOfTheYear: breakoutEntry
      ? {
          name: breakoutEntry.w.name,
          promotionName: breakoutEntry.promotionName,
          age: breakoutEntry.w.age,
          ovr: breakoutEntry.w.ovr ?? 72,
        }
      : undefined,
    gmOfTheYear: {
      name: gmOfTheYearName,
      promotionName: topPromotion.name,
      prestige: topPromotion.prestige,
    },
    matchOfTheYear: playerTopMatch,
    promotionOfTheYear: {
      name: topPromotion.name,
      prestige: topPromotion.prestige,
      fans: topPromotion.fans,
    },
    rivalryOfTheYear: rivA && rivB ? `${rivA} vs. ${rivB}` : undefined,
    hofInductees,
    topStandings: standings.slice(0, 6),
    championsSnapshot: championsSnapshot.slice(0, 12),
    topTagTeams: allTagTeams,
    topRivalries,
    majorEvents,
    transfersCount,
    retirementsCount,
    recordsSnapshot: state.universeRecords ? { ...state.universeRecords } : undefined,
    promotionEvolution,
    corporateEvents: (state.corporateHistory ?? [])
      .filter((e) => e.week >= startWeek && e.week <= currentWeek)
      .map((e) => e.headline)
      .slice(0, 8),
  };
}

export interface WrestlerChampionshipHistoryItem {
  championshipId: string;
  championshipName: string;
  promotionName?: string;
  imageUrl: string;
  division: Championship['division'];
  tier: Championship['tier'];
  isCurrent: boolean;
  reignNumber: number;
  wonWeek: number;
  wonSeason: number;
  lostWeek?: number;
  lostSeason?: number;
  durationWeeks: number;
  defenses: number;
  partnerName?: string;
  defeatedName?: string;
  lostToName?: string;
}

/**
 * Pure derived selector over Championship.reignHistory.
 * Returns singles AND tag-team reigns belonging to wrestlerId (no duplicate data model).
 */
export function getWrestlerChampionshipHistory(
  wrestlerId: string,
  championships: Championship[],
  currentWeek = 1,
  beltPromotionLookup?: Record<string, string>
): {
  reigns: WrestlerChampionshipHistoryItem[];
  totalReigns: number;
  currentReigns: number;
  totalDefenses: number;
  totalWeeks: number;
} {
  const reigns: WrestlerChampionshipHistoryItem[] = [];
  const seen = new Set<string>();

  for (const belt of championships) {
    if (seen.has(belt.id)) continue;
    seen.add(belt.id);

    const promotionName = beltPromotionLookup?.[belt.id];
    const history = belt.reignHistory ?? [];
    let beltReignIndex = 0;

    for (let i = 0; i < history.length; i++) {
      const entry = history[i];
      const isPrimary = entry.championId === wrestlerId;
      const isPartner = Boolean(entry.partnerId && entry.partnerId === wrestlerId);
      if (!isPrimary && !isPartner) continue;

      beltReignIndex += 1;
      const isCurrent =
        entry.lostWeek === undefined &&
        (belt.holderId === wrestlerId || belt.holderPartnerId === wrestlerId);
      const endWeek = entry.lostWeek ?? Math.max(entry.wonWeek, currentWeek);
      const durationWeeks = Math.max(1, endWeek - entry.wonWeek + (isCurrent ? 1 : 0));

      reigns.push({
        championshipId: belt.id,
        championshipName: belt.name,
        promotionName,
        imageUrl: belt.imageUrl,
        division: belt.division,
        tier: belt.tier,
        isCurrent,
        reignNumber: beltReignIndex,
        wonWeek: entry.wonWeek,
        wonSeason: getSeasonAndCalendar(entry.wonWeek).season,
        lostWeek: entry.lostWeek,
        lostSeason:
          entry.lostWeek !== undefined ? getSeasonAndCalendar(entry.lostWeek).season : undefined,
        durationWeeks,
        defenses: entry.defenses ?? 0,
        partnerName: isPrimary
          ? entry.partnerName
          : entry.championName || undefined,
        defeatedName: entry.defeatedName ?? undefined,
        lostToName: entry.lostToName ?? undefined,
      });
    }

    // Fallback if a legacy save has holderId set without an open reignHistory entry
    const hasOpenForWrestler = reigns.some(
      (r) => r.championshipId === belt.id && r.isCurrent
    );
    if (
      !hasOpenForWrestler &&
      (belt.holderId === wrestlerId || belt.holderPartnerId === wrestlerId)
    ) {
      beltReignIndex += 1;
      const endWeek = Math.max(belt.wonWeek, currentWeek);
      reigns.push({
        championshipId: belt.id,
        championshipName: belt.name,
        promotionName,
        imageUrl: belt.imageUrl,
        division: belt.division,
        tier: belt.tier,
        isCurrent: true,
        reignNumber: beltReignIndex,
        wonWeek: belt.wonWeek,
        wonSeason: getSeasonAndCalendar(belt.wonWeek).season,
        durationWeeks: Math.max(1, endWeek - belt.wonWeek + 1),
        defenses: belt.defenses ?? 0,
      });
    }
  }

  reigns.sort((a, b) => {
    if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
    return b.wonWeek - a.wonWeek;
  });

  return {
    reigns,
    totalReigns: reigns.length,
    currentReigns: reigns.filter((r) => r.isCurrent).length,
    totalDefenses: reigns.reduce((sum, r) => sum + r.defenses, 0),
    totalWeeks: reigns.reduce((sum, r) => sum + r.durationWeeks, 0),
  };
}
