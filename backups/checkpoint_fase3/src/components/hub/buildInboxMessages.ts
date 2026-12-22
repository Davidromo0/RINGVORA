import { DifficultyEconomyProfile } from '../../data/brands';
import { canRecoverWrestlerThisWeek, getWrestlerRecoveryCost } from '../../engine/simulator';
import { CareerState, WorkspaceTab, Wrestler } from '../../types/game';
import { soundEngine } from '../../utils/audio';

export type InboxFilter = 'todos' | 'gm' | 'agentes' | 'directiva' | 'prensa';

export interface InboxMessage {
  id: string;
  category: Exclude<InboxFilter, 'todos'>;
  categoryLabel: string;
  sender: string;
  subject: string;
  preview: string;
  body: string;
  week: number;
  urgent?: boolean;
  tone: 'gold' | 'red' | 'amber' | 'emerald' | 'sky' | 'neutral';
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  dismissAlertId?: string;
}

interface BuildInboxParams {
  state: CareerState;
  eco: DifficultyEconomyProfile;
  arenaName: string;
  arenaCapacity: number;
  activeGmName: string;
  expiringContracts: Wrestler[];
  injuredList: Wrestler[];
  onOpenProfile: (wrestler: Wrestler, isOwned: boolean) => void;
  onOpenWrestlerByRef?: (wrestlerId?: string, wrestlerName?: string) => void;
  onOpenLeague?: (leagueId: string) => void;
  onOpenIncomingOffers?: () => void;
  onRecoverWrestler: (wrestlerId: string) => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

export function buildInboxMessages({
  state,
  eco,
  arenaName,
  arenaCapacity,
  activeGmName,
  expiringContracts,
  injuredList,
  onOpenProfile,
  onOpenWrestlerByRef,
  onOpenLeague,
  onOpenIncomingOffers,
  onRecoverWrestler,
  onNavigateTab,
}: BuildInboxParams): InboxMessage[] {
  const msgs: InboxMessage[] = [];
  const activeAlerts = (state.satisfactionAlerts ?? []).filter((a) => !a.resolved);
  const incomingPreContracts = state.preContracts ?? [];
  const pendingIncomingOffers = (state.incomingOffers ?? []).filter(
    (o) => o.status === 'pendiente'
  );

  if (state.pendingEvent) {
    msgs.push({
      id: `evt_${state.pendingEvent.id}`,
      category: 'gm',
      categoryLabel: 'GM',
      sender: 'Comité de Vestidor / Producción',
      subject: `Decisión urgente: ${state.pendingEvent.title}`,
      preview: state.pendingEvent.description,
      body: `${state.pendingEvent.description}\n\nResuelve este incidente en la tarjeta superior antes de cerrar la cartelera semanal.`,
      week: state.week,
      urgent: true,
      tone: 'amber',
    });
  }

  for (const al of activeAlerts) {
    const target = state.roster.find((w) => w.id === al.wrestlerId);
    msgs.push({
      id: `alert_${al.id}`,
      category: 'gm',
      categoryLabel: 'GM',
      sender: target ? target.name : 'Vestidor',
      subject: al.title,
      preview: al.detail,
      body: al.detail,
      week: al.week ?? state.week,
      urgent: al.urgent,
      tone: al.urgent ? 'red' : 'amber',
      actionLabel: target ? `Abrir perfil de ${target.name}` : undefined,
      onAction: target
        ? () => {
            soundEngine.playClick();
            onOpenProfile(target, true);
          }
        : undefined,
      dismissAlertId: al.id,
    });
  }

  for (const w of expiringContracts.slice(0, 5)) {
    const urgent = w.contractWeeks <= 4;
    msgs.push({
      id: `exp_${w.id}`,
      category: 'agentes',
      categoryLabel: 'Agentes',
      sender: `Agente de ${w.name}`,
      subject: `Contrato vence en ${w.contractWeeks} sem. (${w.name})`,
      preview: `Salario $${w.salary.toLocaleString('es-ES')}/sem · Moral ${w.morale}%`,
      body: `${w.name} (${w.cardPosition}, OVR ${w.ovr}) entra en las últimas ${w.contractWeeks} semanas de su vínculo ($${w.salary.toLocaleString('es-ES')}/sem). Si no negocias renovación a tiempo, podría recibir ofertas de otras empresas o quedar libre.`,
      week: state.week,
      urgent,
      tone: urgent ? 'red' : 'amber',
      actionLabel: 'Negociar renovación',
      onAction: () => {
        soundEngine.playClick();
        onOpenProfile(w, true);
      },
    });
  }

  for (const offer of pendingIncomingOffers) {
    const targetW = state.roster.find((w) => w.id === offer.targetWrestlerId);
    msgs.push({
      id: `incoff_${offer.id}`,
      category: 'agentes',
      categoryLabel: 'Oferta',
      sender: `${offer.fromLeagueShortCode} · ${offer.fromGmName}`,
      subject: `Oferta de ${offer.type} por ${offer.targetWrestlerName} (+$${offer.cashOffer.toLocaleString('es-ES')})`,
      preview: `${offer.fromLeagueName} · Expira Sem. ${offer.expiresWeek}`,
      body: `${offer.fromGmName} (${offer.fromLeagueName}) envió una propuesta formal de ${offer.type} por ${offer.targetWrestlerName} ofreciendo $${offer.cashOffer.toLocaleString('es-ES')}${offer.offeredRivalWrestlerName ? ` + ${offer.offeredRivalWrestlerName}` : ''}.\n\nMotivo: ${offer.reason}`,
      week: offer.weekCreated,
      urgent: true,
      tone: 'gold',
      actionLabel: 'Responder en Mercado',
      onAction: () => {
        soundEngine.playClick();
        if (onOpenIncomingOffers) onOpenIncomingOffers();
        else onNavigateTab('mercado');
      },
      secondaryLabel: targetW ? `Perfil de ${targetW.name}` : undefined,
      onSecondary: targetW
        ? () => {
            soundEngine.playClick();
            onOpenProfile(targetW, true);
          }
        : undefined,
    });
  }

  for (const pc of incomingPreContracts) {
    msgs.push({
      id: `pc_${pc.id}`,
      category: 'agentes',
      categoryLabel: 'Agentes',
      sender: `Representación · ${pc.fromLeagueName}`,
      subject: `Precontrato firmado: ${pc.wrestlerName}`,
      preview: `Se incorpora en semana ${pc.effectiveWeek} ($${pc.offer.weeklySalary.toLocaleString('es-ES')}/sem)`,
      body: `Acuerdo cerrado con ${pc.wrestlerName} procedente de ${pc.fromLeagueName}. Llegará a tu vestidor en la semana ${pc.effectiveWeek} con salario de $${pc.offer.weeklySalary.toLocaleString('es-ES')}/sem.`,
      week: state.week,
      tone: 'emerald',
      actionLabel: onOpenWrestlerByRef ? `Ver ficha de ${pc.wrestlerName}` : undefined,
      onAction: onOpenWrestlerByRef
        ? () => {
            soundEngine.playClick();
            onOpenWrestlerByRef(pc.wrestlerId, pc.wrestlerName);
          }
        : undefined,
      secondaryLabel: onOpenLeague ? `Ver ${pc.fromLeagueName}` : undefined,
      onSecondary: onOpenLeague
        ? () => {
            soundEngine.playClick();
            onOpenLeague(pc.fromLeagueId);
          }
        : undefined,
    });
  }

  for (const w of injuredList) {
    const recCost = getWrestlerRecoveryCost(w);
    const canRecover = canRecoverWrestlerThisWeek(w, state.week);
    msgs.push({
      id: `inj_${w.id}`,
      category: 'directiva',
      categoryLabel: 'Directiva',
      sender: 'Departamento Médico',
      subject: `Parte médico: ${w.name} (${w.injuredWeeks} sem. de baja)`,
      preview: `Terapia intensiva: $${recCost.toLocaleString('es-ES')}`,
      body: `${w.name} permanece apartado del ring por ${w.injuredWeeks} semana(s) más. Puedes acelerar su recuperación con terapia médica especializada por $${recCost.toLocaleString('es-ES')}.`,
      week: state.week,
      urgent: w.cardPosition === 'Estelar',
      tone: 'red',
      actionLabel:
        w.lastRecoveredWeek === state.week
          ? 'Tratado esta semana'
          : `Aplicar terapia ($${(recCost / 1000).toFixed(1).replace('.0', '')}k)`,
      onAction:
        canRecover && state.budget >= recCost
          ? () => {
              soundEngine.playClick();
              onRecoverWrestler(w.id);
            }
          : undefined,
      secondaryLabel: 'Abrir perfil',
      onSecondary: () => {
        soundEngine.playClick();
        onOpenProfile(w, true);
      },
    });
  }

  if (state.budget < 0) {
    msgs.push({
      id: 'board_debt',
      category: 'directiva',
      categoryLabel: 'Directiva',
      sender: 'Junta Directiva y Finanzas',
      subject: `Alerta de liquidez: Saldo en rojo ($${state.budget.toLocaleString('es-ES')})`,
      preview: `${state.consecutiveDebtWeeks ?? 1} sem. en deuda · Interés ${Number((eco.debtInterestRate * 100).toFixed(1))}%`,
      body: `La caja está en negativo (-$${Math.abs(state.budget).toLocaleString('es-ES')}). Reduce costes de cartelera, activa patrocinios o programa segmentos comerciales para recuperar liquidez antes de que la junta intervenga.`,
      week: state.week,
      urgent: true,
      tone: 'red',
      actionLabel: 'Ir a Finanzas',
      onAction: () => {
        soundEngine.playClick();
        onNavigateTab('finanzas');
      },
    });
  }

  if (state.lastShowOutcome) {
    const ls = state.lastShowOutcome;
    msgs.push({
      id: `board_show_${ls.week}`,
      category: 'directiva',
      categoryLabel: 'Directiva',
      sender: ls.criticReview
        ? `${ls.criticReview.criticName} · ${ls.criticReview.outlet}`
        : 'Informe Post-Show',
      subject: `Balance Sem. ${ls.week}: ${ls.showTitle} (${ls.overallRating.toFixed(2)}★)`,
      preview: ls.summaryHeadline,
      body: `${ls.summaryHeadline}${ls.criticReview ? `\n\nVeredicto: ${ls.criticReview.verdict} (Combate de la noche: ${ls.criticReview.matchOfTheNight})` : ''}`,
      week: ls.week,
      tone: ls.overallRating >= 3.75 ? 'emerald' : 'sky',
      actionLabel: 'Ver Finanzas',
      onAction: () => {
        soundEngine.playClick();
        onNavigateTab('finanzas');
      },
    });
  } else {
    msgs.push({
      id: 'board_welcome',
      category: 'directiva',
      categoryLabel: 'Directiva',
      sender: 'Presidencia del Club',
      subject: `Temporada inaugural de ${state.brand.name}`,
      preview: `${arenaName} (${arenaCapacity.toLocaleString('es-ES')} asientos)`,
      body: `La junta directiva confía en ${activeGmName} para posicionar a ${state.brand.name} en el circuito global. Reserva tu primer show en Cartelera y vigila el equilibrio salarial.`,
      week: state.week,
      tone: 'gold',
      actionLabel: 'Ir a Cartelera',
      onAction: () => {
        soundEngine.playClick();
        onNavigateTab('cartelera');
      },
    });
  }

  for (const item of (state.worldNews ?? []).slice(0, 6)) {
    msgs.push({
      id: `news_${item.id}`,
      category: 'prensa',
      categoryLabel: 'Prensa',
      sender: item.leagueName ?? 'Boletín Mundial',
      subject: item.headline,
      preview: item.detail,
      body: item.detail,
      week: item.week,
      tone: 'sky',
      actionLabel:
        item.wrestlerName && onOpenWrestlerByRef ? `Perfil de ${item.wrestlerName}` : undefined,
      onAction:
        item.wrestlerName && onOpenWrestlerByRef
          ? () => {
              soundEngine.playClick();
              onOpenWrestlerByRef(item.wrestlerId, item.wrestlerName);
            }
          : undefined,
      secondaryLabel:
        item.leagueId && onOpenLeague ? `Ver ${item.leagueName ?? 'liga'}` : 'Abrir Redacción',
      onSecondary:
        item.leagueId && onOpenLeague
          ? () => {
              soundEngine.playClick();
              onOpenLeague(item.leagueId!);
            }
          : () => {
              soundEngine.playClick();
              onNavigateTab('noticias');
            },
    });
  }

  return msgs;
}
