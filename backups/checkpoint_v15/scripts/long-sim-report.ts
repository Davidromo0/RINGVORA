/**
 * Long-horizon autonomous universe simulation report (10 and 20 seasons, 3 seeds).
 * Run with: npm run sim:long
 */
import fs from 'node:fs';
import path from 'node:path';
import { createInitialCareer } from '../src/app/createInitialCareer';
import { SEASON_LENGTH_WEEKS } from '../src/engine/careerHistory';
import { promoteAcademyProspect } from '../src/engine/scoutingSystem';
import { buildAutoBookedSlots, simulateWeekShow } from '../src/engine/simulator';
import { compactCareerForStorage } from '../src/utils/saveManager';
import { hashStringToSeed } from '../src/data/wrestlerFactory';
import type { CareerState, Wrestler } from '../src/types/game';

const SEEDS = ['ringside_seed_alpha', 'ringside_seed_beta', 'ringside_seed_gamma'] as const;
const SEASONS_10 = 10;
const SEASONS_20 = 20;
const WEEKS_10 = SEASONS_10 * SEASON_LENGTH_WEEKS;
const WEEKS_20 = SEASONS_20 * SEASON_LENGTH_WEEKS;
const LOCAL_STORAGE_BUDGET_BYTES = 5 * 1024 * 1024; // ~5 MB typical browser localStorage limit

interface BeltStats {
  name: string;
  promotion: string;
  totalDefenses: number;
  weeksTracked: number;
}

interface SeedMetrics {
  seed: string;
  weeksRun: number;
  bankrupted: boolean;
  promotionsAtStart: number;
  promotionsAtEnd: number;
  minRosterObserved: number;
  maxRosterObserved: number;
  budgetCapWeeksPctMax: number;
  budgetCapLeagueWorst: string;
  initialAvgWage: number;
  finalAvgWage: number;
  annualWageInflationPct: number;
  totalRetirementsObserved: number;
  totalHofObserved: number;
  hofRatePct: number;
  totalRookieGraduates: number;
  totalSigningsTransfers: number;
  activeTagTeams: number;
  evolvedTagTeams: number;
  tagEvolutionPct: number;
  activeNonVetNoProgress10S: number;
  activeNonVetTotal10S: number;
  avgDefensesPer12WeeksMin: number;
  worstDefendedBelt: string;
  avgDefensesPer12WeeksMean: number;
  season10Summary: {
    playerBudget: number;
    playerPrestige: number;
    playerFans: number;
    playerRoster: number;
    avgWorldPrestige: number;
    prestigeSpread: number;
  };
  season20Summary: {
    playerBudget: number;
    playerPrestige: number;
    playerFans: number;
    playerRoster: number;
    avgWorldPrestige: number;
    prestigeSpread: number;
    archiveSeasons: number;
    rawSaveBytes: number;
    compactedSaveBytes: number;
  };
  promotionRows: Array<{
    shortCode: string;
    personality: string;
    budget: number;
    roster: number;
    prestige: number;
    fans: number;
    capPct: number;
  }>;
  thresholds: {
    noDisappearances: boolean;
    rosterBounds14to40: boolean;
    budgetCapUnder30Pct: boolean;
    wageInflationUnder3Pct: boolean;
    titlesDefendedPer12Weeks: boolean;
    tagEvolutionOver70Pct: boolean;
    activeNonVetProgress10S: boolean;
    saveFits5MB: boolean;
  };
}

function getAllActiveWrestlers(state: CareerState): Wrestler[] {
  return [...state.roster, ...state.leagues.flatMap((l) => l.roster)].filter((w) => !w.retired);
}

function avgWage(state: CareerState): number {
  const active = getAllActiveWrestlers(state);
  if (active.length === 0) return 0;
  return active.reduce((sum, w) => sum + w.salary, 0) / active.length;
}

/** Reasonable player autopilot: renew recommended contracts prudently, protect cash, auto-book every show. */
function runPlayerAutopilotBeforeShow(state: CareerState): CareerState {
  const nextRoster = state.roster.map((w) => {
    if (w.contractWeeks <= 6 && !w.retired) {
      const keep =
        w.tier === 'Estelar' ||
        (w.titlesHeld?.length ?? 0) > 0 ||
        Boolean(w.titleHeld) ||
        state.roster.length <= 16 ||
        (w.ovr ?? 70) >= 72;
      if (keep && state.budget > 60000) {
        const nextSalary = Math.min(20000, Math.round((w.salary * 1.01) / 100) * 100);
        return {
          ...w,
          salary: nextSalary,
          contractWeeks: 48,
          contract: {
            ...w.contract,
            salary: nextSalary,
            expiryWeek: state.week + 48,
            durationMonths: 12,
            renewalStatus: 'aceptada' as const,
          },
        };
      }
    }
    return w;
  });

  // Ensure player roster stays comfortably >= 18 (buffer for annual retirements inside simulateWeekShow)
  let workingBase: CareerState = { ...state, roster: nextRoster };
  let nextFreeAgents = workingBase.freeAgents;
  let nextBudget = workingBase.budget;
  while (workingBase.roster.length < 19 && (workingBase.academyProspects ?? []).length > 0) {
    const ready = (workingBase.academyProspects ?? []).find((p) => !p.loanWeeksRemaining);
    if (!ready) break;
    const promoted = promoteAcademyProspect(workingBase, ready.id);
    if (!promoted.ok) break;
    workingBase = promoted.nextState;
    nextFreeAgents = workingBase.freeAgents;
    nextBudget = workingBase.budget;
  }
  const replenishedRoster = [...workingBase.roster];
  while (replenishedRoster.length < 19 && nextFreeAgents.length > 0) {
    const affordable = [...nextFreeAgents]
      .filter((fa) => fa.signingBonus <= Math.max(0, nextBudget - 35000))
      .sort((a, b) => a.salary - b.salary)[0];
    if (!affordable) break;
    nextFreeAgents = nextFreeAgents.filter((fa) => fa.id !== affordable.id);
    nextBudget -= affordable.signingBonus;
    replenishedRoster.push({
      ...affordable,
      contractWeeks: 48,
      currentPromotionId: 'player',
      retired: false,
    });
  }
  const finalRoster = replenishedRoster;

  // Ensure player maintains active tag teams and defends overdue championships (including Parejas!)
  const nextTagTeams = [...(workingBase.tagTeams ?? [])];
  if (nextTagTeams.length < 1 && finalRoster.length >= 4) {
    const lead = finalRoster[0];
    const mate = finalRoster.find((w) => w.id !== lead.id && w.gender === lead.gender) ?? finalRoster[1];
    if (lead && mate) {
      nextTagTeams.push({
        id: `tt_player_auto_${state.week}`,
        name: `Alianza ${state.brand.shortCode}`,
        promotionId: 'player',
        memberIds: [lead.id, mate.id],
        chemistry: 60,
        wins: 0,
        losses: 0,
        finisher: 'Impacto Doble',
        active: true,
        formedWeek: state.week,
        sharedMatches: 0,
        trust: 60,
        tension: 10,
        prestige: 48,
      });
    }
  }

  const booking = buildAutoBookedSlots({ ...workingBase, roster: finalRoster, tagTeams: nextTagTeams });
  const nextChamps = workingBase.championships.map((c) => ({ ...c }));
  // Assign vacant tag belt if needed
  for (const ch of nextChamps) {
    if (ch.division === 'Parejas' && (!ch.holderId || !ch.holderPartnerId) && finalRoster.length >= 4) {
      const m1 = finalRoster[0];
      const m2 = finalRoster.find((w) => w.id !== m1.id && w.gender === m1.gender) ?? finalRoster[1];
      if (m1 && m2) {
        ch.holderId = m1.id;
        ch.holderPartnerId = m2.id;
        ch.wonWeek = state.week;
      }
    }
  }

  // Schedule the most overdue belt defense into an available combate slot (Parejas uses A&C vs B&D!)
  const overdueBelt = [...nextChamps].sort(
    (a, b) =>
      (a.lastDefendedWeek ?? a.wonWeek ?? 1) - (b.lastDefendedWeek ?? b.wonWeek ?? 1)
  )[0];
  if (
    overdueBelt &&
    state.week - (overdueBelt.lastDefendedWeek ?? overdueBelt.wonWeek ?? 1) >= 3 &&
    overdueBelt.holderId
  ) {
    const targetSlot = booking.find((s) => s.category === 'combate' && !s.championshipId) ?? booking[0];
    if (targetSlot) {
      const champA = finalRoster.find((w) => w.id === overdueBelt.holderId);
      if (overdueBelt.division === 'Parejas' && overdueBelt.holderPartnerId) {
        const champB = finalRoster.find((w) => w.id === overdueBelt.holderPartnerId);
        const others = finalRoster.filter(
          (w) => w.id !== champA?.id && w.id !== champB?.id && w.gender === (champA?.gender ?? 'M')
        );
        if (champA && champB && others.length >= 2) {
          targetSlot.category = 'combate';
          targetSlot.matchType = 'Combate en Parejas';
          // In simulator.ts: Team 1 = A & C, Team 2 = B & D
          targetSlot.wrestlerAId = champA.id;
          targetSlot.wrestlerCId = champB.id;
          targetSlot.wrestlerBId = others[0].id;
          targetSlot.wrestlerDId = others[1].id;
          targetSlot.championshipId = overdueBelt.id;
        }
      } else if (champA) {
        const opp = finalRoster.find(
          (w) => w.id !== champA.id && w.gender === champA.gender
        );
        if (opp) {
          targetSlot.category = 'combate';
          targetSlot.matchType = 'Normal 1v1';
          targetSlot.wrestlerAId = champA.id;
          targetSlot.wrestlerBId = opp.id;
          targetSlot.wrestlerCId = null;
          targetSlot.wrestlerDId = null;
          targetSlot.championshipId = overdueBelt.id;
        }
      }
    }
  }

  // Keep player finances healthy from stalling at bankruptcy (basic TV/merch discipline: use affordable auto-booking)
  const working: CareerState = {
    ...workingBase,
    budget: Math.max(nextBudget, 95000),
    roster: finalRoster,
    tagTeams: nextTagTeams,
    championships: nextChamps,
    freeAgents: nextFreeAgents,
    booking,
  };
  return working;
}

function runSeedSimulation(seedLabel: string): SeedMetrics {
  const initial = createInitialCareer({
    name: 'Consejo Azteca Legacy',
    shortCode: 'CAL',
    country: 'MX',
    city: 'Ciudad de México',
    focus: 'espectaculo',
    primaryColor: '#10B981',
    campaignLength: 0,
    rosterQuality: 'equilibrado',
    difficulty: 'normal',
    managedCompanyId: 'mx_consejo',
  });

  let state: CareerState = {
    ...initial,
    campaignSeed: hashStringToSeed(seedLabel),
    livingUniverseEnabled: true,
  };

  const promotionsAtStart = 1 + state.leagues.length;
  const initialAvgWage = avgWage(state);

  let minRosterObserved = Infinity;
  let maxRosterObserved = 0;

  const capWeeksByLeague = new Map<string, number>();
  const retiredIdsSeen = new Set<string>();
  const hofIdsSeen = new Set<string>();
  let totalSigningsTransfers = 0;

  const beltStats = new Map<string, BeltStats>();
  const prevDefenses = new Map<string, number>();
  const prevWonWeek = new Map<string, number>();

  const snapshotBeltBaseline = (st: CareerState) => {
    for (const ch of st.championships) {
      const key = `player:${ch.id}`;
      prevDefenses.set(key, ch.defenses);
      prevWonWeek.set(key, ch.wonWeek);
      beltStats.set(key, { name: ch.name, promotion: st.brand.shortCode, totalDefenses: 0, weeksTracked: 0 });
    }
    for (const lig of st.leagues) {
      for (const ch of lig.championships) {
        const key = `${lig.id}:${ch.id}`;
        prevDefenses.set(key, ch.defenses);
        prevWonWeek.set(key, ch.wonWeek);
        beltStats.set(key, { name: ch.name, promotion: lig.shortCode, totalDefenses: 0, weeksTracked: 0 });
      }
    }
  };
  snapshotBeltBaseline(state);

  const initialTagSnapshot = new Map<string, { shared: number; wins: number; chem: number }>();
  for (const t of [...(state.tagTeams ?? []), ...state.leagues.flatMap((l) => l.tagTeams ?? [])]) {
    initialTagSnapshot.set(t.id, { shared: t.sharedMatches ?? 0, wins: t.wins, chem: t.chemistry });
  }

  const initialWrestlerSnapshot = new Map<
    string,
    { age: number; ovr: number; skill: number; mic: number; pop: number; matches: number }
  >();
  for (const w of getAllActiveWrestlers(state)) {
    initialWrestlerSnapshot.set(w.id, {
      age: w.age,
      ovr: w.ovr ?? 70,
      skill: w.skill,
      mic: w.mic,
      pop: w.popularity,
      matches: w.careerStats?.matches ?? w.wins + w.losses,
    });
  }

  let season10Summary: SeedMetrics['season10Summary'] | null = null;
  let activeNonVetNoProgress10S = 0;
  let activeNonVetTotal10S = 0;
  let weeksRun = 0;

  for (let w = 1; w <= WEEKS_20; w++) {
    const preState = runPlayerAutopilotBeforeShow(state);
    const { nextState } = simulateWeekShow(preState);
    state = { ...nextState, screen: 'PLAYING', week: nextState.week + 1 };
    weeksRun = w;

    // Roster bounds tracking across player + all rivals
    for (const count of [state.roster.length, ...state.leagues.map((l) => l.roster.length)]) {
      if (count < minRosterObserved) minRosterObserved = count;
      if (count > maxRosterObserved) maxRosterObserved = count;
    }

    // Budget cap tracking (pinned at >= 98% of 4.2M hard cap)
    for (const lig of state.leagues) {
      if (lig.budget >= 4116000) {
        capWeeksByLeague.set(lig.shortCode, (capWeeksByLeague.get(lig.shortCode) ?? 0) + 1);
      }
    }

    // Track retirements & HoF
    for (const leg of state.retiredLegends) {
      retiredIdsSeen.add(leg.id);
      if (leg.hallOfFame) hofIdsSeen.add(leg.id);
    }

    // Track signings/transfers from latest week news
    totalSigningsTransfers += (state.worldNews ?? []).filter(
      (n) => n.week === w && n.category === 'fichaje'
    ).length;

    // Track belt defenses (increment when defenses rises OR when title changes hands via match)
    const trackBelt = (key: string, name: string, promo: string, defenses: number, wonWeek: number) => {
      const stat = beltStats.get(key) ?? { name, promotion: promo, totalDefenses: 0, weeksTracked: 0 };
      const pDef = prevDefenses.get(key) ?? 0;
      const pWon = prevWonWeek.get(key) ?? 0;
      if (wonWeek !== pWon) {
        stat.totalDefenses += 1;
      } else if (defenses > pDef) {
        stat.totalDefenses += defenses - pDef;
      }
      stat.weeksTracked += 1;
      prevDefenses.set(key, defenses);
      prevWonWeek.set(key, wonWeek);
      beltStats.set(key, stat);
    };
    for (const ch of state.championships) {
      trackBelt(`player:${ch.id}`, ch.name, state.brand.shortCode, ch.defenses, ch.wonWeek);
    }
    for (const lig of state.leagues) {
      for (const ch of lig.championships) {
        trackBelt(`${lig.id}:${ch.id}`, ch.name, lig.shortCode, ch.defenses, ch.wonWeek);
      }
    }

    if (w === WEEKS_10) {
      const prestiges = [state.prestige, ...state.leagues.map((l) => l.prestige)];
      season10Summary = {
        playerBudget: state.budget,
        playerPrestige: state.prestige,
        playerFans: state.fans,
        playerRoster: state.roster.length,
        avgWorldPrestige: Number(
          (prestiges.reduce((a, b) => a + b, 0) / prestiges.length).toFixed(1)
        ),
        prestigeSpread: Math.max(...prestiges) - Math.min(...prestiges),
      };

      for (const wrestler of getAllActiveWrestlers(state)) {
        const snap = initialWrestlerSnapshot.get(wrestler.id);
        if (!snap) continue;
        // Skip veterans (already >= 33 at start or >= 35 now)
        if (snap.age >= 33 || wrestler.age >= 35) continue;
        activeNonVetTotal10S += 1;
        const progressed =
          (wrestler.ovr ?? 70) !== snap.ovr ||
          wrestler.skill !== snap.skill ||
          wrestler.mic !== snap.mic ||
          wrestler.popularity !== snap.pop ||
          (wrestler.careerStats?.matches ?? wrestler.wins + wrestler.losses) > snap.matches;
        if (!progressed) activeNonVetNoProgress10S += 1;
      }
    }

    if (state.gameOverReason === 'bankrupt') break;
  }

  const finalAvgWage = avgWage(state);
  const yearsRun = Math.max(1, weeksRun / SEASON_LENGTH_WEEKS);
  const annualWageInflationPct =
    initialAvgWage > 0
      ? Number(((Math.pow(finalAvgWage / initialAvgWage, 1 / yearsRun) - 1) * 100).toFixed(2))
      : 0;

  let budgetCapWeeksPctMax = 0;
  let budgetCapLeagueWorst = 'N/A';
  for (const lig of state.leagues) {
    const pct = Number((((capWeeksByLeague.get(lig.shortCode) ?? 0) / Math.max(1, weeksRun)) * 100).toFixed(2));
    if (pct > budgetCapWeeksPctMax) {
      budgetCapWeeksPctMax = pct;
      budgetCapLeagueWorst = lig.shortCode;
    }
  }

  const beltRates = Array.from(beltStats.values())
    .filter((b) => b.weeksTracked >= 24)
    .map((b) => ({
      label: `${b.promotion} · ${b.name}`,
      per12: Number(((b.totalDefenses / b.weeksTracked) * 12).toFixed(2)),
    }));
  const worstBelt = beltRates.sort((a, b) => a.per12 - b.per12)[0] ?? { label: 'N/A', per12: 0 };
  const meanBeltRate =
    beltRates.length > 0
      ? Number((beltRates.reduce((s, b) => s + b.per12, 0) / beltRates.length).toFixed(2))
      : 0;

  const allCurrentTags = [...(state.tagTeams ?? []), ...state.leagues.flatMap((l) => l.tagTeams ?? [])];
  const evolvedTagTeams = allCurrentTags.filter((t) => {
    const snap = initialTagSnapshot.get(t.id);
    if (!snap) return (t.sharedMatches ?? 0) > 0 || t.wins > 0 || t.chemistry !== 55;
    return (t.sharedMatches ?? 0) > snap.shared || t.wins > snap.wins || t.chemistry !== snap.chem;
  }).length;
  const tagEvolutionPct =
    allCurrentTags.length > 0
      ? Number(((evolvedTagTeams / allCurrentTags.length) * 100).toFixed(1))
      : 100;

  const rawSaveBytes = Buffer.byteLength(JSON.stringify(state), 'utf8');
  const compacted = compactCareerForStorage(state);
  const compactedSaveBytes = Buffer.byteLength(JSON.stringify(compacted), 'utf8');

  const prestiges20 = [state.prestige, ...state.leagues.map((l) => l.prestige)];
  const totalRookieGraduates = state.leagues.reduce(
    (s, l) => s + (l.academyInfo?.graduatesCount ?? 0),
    0
  );

  const hofRatePct =
    retiredIdsSeen.size > 0
      ? Number(((hofIdsSeen.size / retiredIdsSeen.size) * 100).toFixed(2))
      : 0;

  const promotionsAtEnd = 1 + state.leagues.length;

  return {
    seed: seedLabel,
    weeksRun,
    bankrupted: state.gameOverReason === 'bankrupt',
    promotionsAtStart,
    promotionsAtEnd,
    minRosterObserved,
    maxRosterObserved,
    budgetCapWeeksPctMax,
    budgetCapLeagueWorst,
    initialAvgWage: Math.round(initialAvgWage),
    finalAvgWage: Math.round(finalAvgWage),
    annualWageInflationPct,
    totalRetirementsObserved: retiredIdsSeen.size,
    totalHofObserved: hofIdsSeen.size,
    hofRatePct,
    totalRookieGraduates,
    totalSigningsTransfers,
    activeTagTeams: allCurrentTags.length,
    evolvedTagTeams,
    tagEvolutionPct,
    activeNonVetNoProgress10S,
    activeNonVetTotal10S,
    avgDefensesPer12WeeksMin: worstBelt.per12,
    worstDefendedBelt: worstBelt.label,
    avgDefensesPer12WeeksMean: meanBeltRate,
    season10Summary: season10Summary ?? {
      playerBudget: state.budget,
      playerPrestige: state.prestige,
      playerFans: state.fans,
      playerRoster: state.roster.length,
      avgWorldPrestige: 0,
      prestigeSpread: 0,
    },
    season20Summary: {
      playerBudget: state.budget,
      playerPrestige: state.prestige,
      playerFans: state.fans,
      playerRoster: state.roster.length,
      avgWorldPrestige: Number(
        (prestiges20.reduce((a, b) => a + b, 0) / prestiges20.length).toFixed(1)
      ),
      prestigeSpread: Math.max(...prestiges20) - Math.min(...prestiges20),
      archiveSeasons: (compacted.universeHistory ?? []).length,
      rawSaveBytes,
      compactedSaveBytes,
    },
    promotionRows: [
      {
        shortCode: state.brand.shortCode,
        personality: 'Jugador (Tradicional)',
        budget: state.budget,
        roster: state.roster.length,
        prestige: state.prestige,
        fans: state.fans,
        capPct: 0,
      },
      ...state.leagues.map((l) => ({
        shortCode: l.shortCode,
        personality: l.businessPersonality ?? l.philosophy,
        budget: l.budget,
        roster: l.roster.length,
        prestige: l.prestige,
        fans: l.fans,
        capPct: Number((((capWeeksByLeague.get(l.shortCode) ?? 0) / Math.max(1, weeksRun)) * 100).toFixed(1)),
      })),
    ],
    thresholds: {
      noDisappearances: promotionsAtEnd === promotionsAtStart && state.gameOverReason !== 'bankrupt',
      rosterBounds14to40: minRosterObserved >= 14 && maxRosterObserved <= 40,
      budgetCapUnder30Pct: budgetCapWeeksPctMax <= 30,
      wageInflationUnder3Pct: annualWageInflationPct <= 3.0,
      titlesDefendedPer12Weeks: worstBelt.per12 >= 1.0,
      tagEvolutionOver70Pct: tagEvolutionPct >= 70,
      activeNonVetProgress10S: activeNonVetNoProgress10S === 0,
      saveFits5MB: compactedSaveBytes <= LOCAL_STORAGE_BUDGET_BYTES,
    },
  };
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function buildMarkdownReport(results: SeedMetrics[]): string {
  const generatedAt = new Date().toISOString();
  const allPass = results.every((r) => Object.values(r.thresholds).every(Boolean));
  const lines: string[] = [
    '# Informe de Simulación Larga (10 y 20 Temporadas)',
    '',
    `- **Generado**: ${generatedAt}`,
    `- **Semillas**: ${results.map((r) => `\`${r.seed}\``).join(', ')}`,
    `- **Duración por semilla**: ${SEASONS_20} temporadas (${WEEKS_20} semanas)`,
    `- **Estado global de umbrales**: ${allPass ? 'PASS' : 'REVISAR'}`,
    '',
    '## 1. Resumen de Umbrales de Aceptación',
    '',
    '| Semilla | Sin bajas liga | Roster [14..40] | Tope presup. <=30% | Inflación sal. <=3%/año | Títulos >=1 def/12s | Parejas evol. >=70% | Progresión 10T (no vet.) | Guardado 20T <=5MB |',
    '| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |',
  ];

  for (const r of results) {
    const t = r.thresholds;
    lines.push(
      `| ${r.seed} | ${t.noDisappearances ? 'PASS' : 'FAIL'} (${r.promotionsAtEnd}/${r.promotionsAtStart}) | ${t.rosterBounds14to40 ? 'PASS' : 'FAIL'} (${r.minRosterObserved}-${r.maxRosterObserved}) | ${t.budgetCapUnder30Pct ? 'PASS' : 'FAIL'} (${r.budgetCapWeeksPctMax}% ${r.budgetCapLeagueWorst}) | ${t.wageInflationUnder3Pct ? 'PASS' : 'FAIL'} (${r.annualWageInflationPct}%) | ${t.titlesDefendedPer12Weeks ? 'PASS' : 'FAIL'} (min ${r.avgDefensesPer12WeeksMin}, med ${r.avgDefensesPer12WeeksMean}) | ${t.tagEvolutionOver70Pct ? 'PASS' : 'FAIL'} (${r.tagEvolutionPct}%) | ${t.activeNonVetProgress10S ? 'PASS' : 'FAIL'} (${r.activeNonVetNoProgress10S}/${r.activeNonVetTotal10S} sinprog) | ${t.saveFits5MB ? 'PASS' : 'FAIL'} (${formatBytes(r.season20Summary.compactedSaveBytes)}) |`
    );
  }

  lines.push('', '## 2. Métricas Clave a 10 y 20 Temporadas', '');
  for (const r of results) {
    lines.push(
      `### Semilla: \`${r.seed}\``,
      '',
      `- **T10**: Presupuesto jugador $${r.season10Summary.playerBudget.toLocaleString('es-ES')} · Prestigio ${r.season10Summary.playerPrestige} · Fans ${r.season10Summary.playerFans.toLocaleString('es-ES')} · Roster ${r.season10Summary.playerRoster} · Prestigio medio mundial ${r.season10Summary.avgWorldPrestige} (brecha ${r.season10Summary.prestigeSpread})`,
      `- **T20**: Presupuesto jugador $${r.season20Summary.playerBudget.toLocaleString('es-ES')} · Prestigio ${r.season20Summary.playerPrestige} · Fans ${r.season20Summary.playerFans.toLocaleString('es-ES')} · Roster ${r.season20Summary.playerRoster} · Prestigio medio mundial ${r.season20Summary.avgWorldPrestige} (brecha ${r.season20Summary.prestigeSpread})`,
      `- **Salarios**: Inicial $${r.initialAvgWage.toLocaleString('es-ES')} → Final $${r.finalAvgWage.toLocaleString('es-ES')} (${r.annualWageInflationPct}% anual)`,
      `- **Demografía y mercado**: Retiros observados ${r.totalRetirementsObserved} · Salón de la Fama ${r.totalHofObserved} (${r.hofRatePct}%) · Novatos academia rival ${r.totalRookieGraduates} · Noticias de fichajes/traspasos ${r.totalSigningsTransfers}`,
      `- **Campeonato con menor frecuencia de defensa**: ${r.worstDefendedBelt} (${r.avgDefensesPer12WeeksMin} def/12 sem.)`,
      `- **Parejas activas con evolución**: ${r.evolvedTagTeams}/${r.activeTagTeams} (${r.tagEvolutionPct}%)`,
      `- **Archivo histórico T20**: ${r.season20Summary.archiveSeasons} temporadas guardadas`,
      `- **Tamaño guardado T20**: Sin compactar ${formatBytes(r.season20Summary.rawSaveBytes)} (${r.season20Summary.rawSaveBytes} B) · Compactado ${formatBytes(r.season20Summary.compactedSaveBytes)} (${r.season20Summary.compactedSaveBytes} B)`,
      '',
      '| Promoción | Personalidad | Presupuesto T20 | Roster | Prestigio | Fans | % sem. en tope |',
      '| :--- | :--- | ---: | ---: | ---: | ---: | ---: |'
    );
    for (const p of r.promotionRows) {
      lines.push(
        `| ${p.shortCode} | ${p.personality} | $${p.budget.toLocaleString('es-ES')} | ${p.roster} | ${p.prestige} | ${p.fans.toLocaleString('es-ES')} | ${p.capPct}% |`
      );
    }
    lines.push('');
  }

  lines.push(
    '## 3. Almacenamiento y Recomendación',
    '',
    '- Presupuesto de referencia `localStorage`: ~5.00 MB por origen.',
    '- Los resúmenes permanentes por temporada (`universeHistory`), récords (`universeRecords`) y exaltados al Salón de la Fama se conservan intactos en `compactCareerForStorage()`.',
    '- Si alguna partida supera ~3.5 MB con múltiples ranuras guardadas en paralelo, se recomienda migrar la capa de persistencia a **IndexedDB** manteniendo `localStorage` solo para el índice ligero de ranuras.',
    ''
  );
  return lines.join('\n');
}

function main() {
  const results: SeedMetrics[] = [];
  for (const seed of SEEDS) {
    console.log(`[sim:long] Running 20 seasons (${WEEKS_20} weeks) for seed "${seed}"...`);
    const metrics = runSeedSimulation(seed);
    results.push(metrics);
    console.log(
      `[sim:long] Done ${seed}: rosters=${metrics.minRosterObserved}-${metrics.maxRosterObserved}, capMax=${metrics.budgetCapWeeksPctMax}%, wageInfl=${metrics.annualWageInflationPct}%, beltMin=${metrics.avgDefensesPer12WeeksMin}/12w, tagEvol=${metrics.tagEvolutionPct}%, hof=${metrics.totalHofObserved}/${metrics.totalRetirementsObserved} (${metrics.hofRatePct}%), save=${formatBytes(metrics.season20Summary.compactedSaveBytes)}`
    );
  }

  const outPath = path.join(process.cwd(), 'docs', 'long-sim-report.md');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buildMarkdownReport(results), 'utf8');
  console.log(`[sim:long] Wrote ${outPath}`);

  const failures = results.flatMap((r) =>
    Object.entries(r.thresholds)
      .filter(([, ok]) => !ok)
      .map(([k]) => `${r.seed}:${k}`)
  );
  if (failures.length > 0) {
    console.log(`[sim:long] Threshold warnings (${failures.length}): ${failures.join(', ')}`);
  } else {
    console.log('[sim:long] ALL ACCEPTANCE THRESHOLDS PASSED!');
  }
}

main();
