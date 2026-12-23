export type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'SHOW_RESULTS' | 'GAME_OVER';

export type WorkspaceTab =
  | 'hub'
  | 'noticias'
  | 'cartelera'
  | 'roster'
  | 'mercado'
  | 'rivales'
  | 'finanzas';

export type CountryCode = 'MX' | 'JP' | 'US' | 'UK' | 'CA';

export type Gender = 'M' | 'F';

export type Division = 'Masculina' | 'Femenina' | 'Crucero';

export type ChampionshipDivision =
  | 'Masculina'
  | 'Femenina'
  | 'Parejas'
  | 'Crucero'
  | 'Abierto';

export type Alignment = 'Face' | 'Heel';

export type WrestlingStyle = 'Powerhouse' | 'Aéreo' | 'Técnico' | 'Brawler' | 'Showman';

export type RosterTier = 'Estelar' | 'Media Cartelera' | 'Promesa';

export type CardPosition =
  | 'Estelar'
  | 'Co-Estelar'
  | 'Media Cartelera'
  | 'Apertura'
  | 'Desarrollo';

export type MotivationType =
  | 'Lealtad'
  | 'Ambición'
  | 'Popularidad'
  | 'Dinero'
  | 'Legado'
  | 'Competitividad'
  | 'Liderazgo'
  | 'Desarrollo';

export type ContractAlertLevel = 'estable' | '12m' | '6m' | '3m' | '1m' | 'vencido';

export type ContractClause =
  | 'Protección Campeón'
  | 'Cláusula No Traspaso'
  | 'Garantía Estelar'
  | 'Oportunidad Titular'
  | 'Calendario Reducido'
  | 'Bono por Victoria'
  | 'Cláusula de Liberación'
  | 'Opción del Club (+1 año)'
  | 'Bono de Merchandising';

export type BrandFocus = 'tecnica' | 'caos' | 'espectaculo';

export type CampaignLength = 12 | 24 | 0; // 0 = Infinita

export type RosterQualityStart = 'novato' | 'equilibrado' | 'estelar';

export type DifficultyMode = 'accesible' | 'normal' | 'dificil';

export type StartingBudgetTier = 'ajustado' | 'medio' | 'grande';

export type WrestlerPersonality =
  | 'Líder Noble'
  | 'Calculador Frío'
  | 'Rebelde Imparable'
  | 'Showman Narcisista'
  | 'Guerrero Estoico'
  | 'Temerario Carismático'
  | 'Veterano Estratega'
  | 'Bestia Implacable';

export interface WrestlerPsychology {
  loyalty: number; // 1-100
  ambition: number; // 1-100
  professionalism: number; // 1-100
  patience: number; // 1-100
  ego: number; // 1-100
  competitiveness: number; // 1-100
  financialGreed: number; // 1-100
  fameDrive: number; // 1-100
  boardTrust: number; // 1-100
  careerSatisfaction: number; // 1-100
}

export type AspirationType =
  | 'world_title'
  | 'secondary_title'
  | 'tag_title'
  | 'ppv_main_event'
  | 'win_rivalry'
  | 'lead_division'
  | 'reach_legend'
  | 'face_of_company'
  | 'retire_home';

export interface WrestlerAspiration {
  id: string;
  type: AspirationType;
  label: string;
  targetNote: string;
  status: 'activa' | 'cumplida' | 'fallida';
  progress: number; // 0-100
  createdWeek: number;
  resolvedWeek?: number;
}

export interface WrestlerContract {
  signedWeek: number;
  durationMonths: number;
  expiryWeek: number;
  salary: number; // Weekly salary
  payFrequency: 'Semanal' | 'Mensual';
  winBonus: number;
  clauses: ContractClause[];
  renewalStatus: 'ninguna' | 'abierta' | 'en_negociacion' | 'rechazada' | 'aceptada';
  contractSatisfaction: number; // 0-100
  promisedPosition?: CardPosition;
  promisedTitleShot?: boolean;
  promiseDeadlineWeek?: number;
  datesPerMonth: number;
  lastAlertLevel?: ContractAlertLevel;
}

export interface WrestlerSatisfactionLog {
  weeksWithoutBooking: number;
  consecutiveLosses: number;
  unfulfilledPromises: number;
  wantsToLeave?: boolean;
  refusesRenewal?: boolean;
  lastContextualEventWeek?: number;
}

export interface WrestlerAvatarSpec {
  avatarId: string;
  faceShape: 'angular' | 'oval' | 'square' | 'broad';
  skinTone: string;
  maskType: 'none' | 'azteca' | 'tigre' | 'esmeralda' | 'cibernetica' | 'oni' | 'relampago';
  hairStyle: 'short' | 'spiky' | 'long' | 'mohawk' | 'bald' | 'ponytail' | 'slick' | 'braids' | 'wavy';
  hairColor: string;
  facialHair: 'none' | 'stubble' | 'goatee' | 'full_beard' | 'mustache';
  eyewear: 'none' | 'shades' | 'visor' | 'glasses';
  facePaint: 'none' | 'stripes' | 'skull' | 'lightning' | 'crimson_eye';
  scar: 'none' | 'brow' | 'cheek';
  gearStyle:
    | 'singlet'
    | 'jacket'
    | 'vest'
    | 'bare_strap'
    | 'robe'
    | 'mask_collar'
    | 'suit_tie'
    | 'tuxedo'
    | 'blazer'
    | 'coach_jacket';
  secondaryColor: string;
}

export type GmOriginId =
  | 'ex_luchador'
  | 'promotor_indie'
  | 'ejecutivo_tv'
  | 'estratega_dojo'
  | 'genio_taquilla';

export type GmManagementStyle =
  | 'visionario'
  | 'negociador'
  | 'disciplinado'
  | 'espectaculo'
  | 'provocador'
  | 'diplomatico';

export interface GmAttributes {
  negotiation: number; // 1-10: Descuento/tolerancia en traspasos y contratos
  booking: number; // 1-10: Calidad creativa y estrellas de combates/promos
  finance: number; // 1-10: Patrocinios, merch y control de producción
  lockerRoom: number; // 1-10: Moral, manejo de egos y charlas 1v1
  diplomacy: number; // 1-10: Relación con otros GMs, alianzas y movilidad laboral
}

export interface GmProfile {
  id: string;
  name: string;
  alias: string;
  age: number;
  gender: Gender;
  nationality: CountryCode;
  origin: GmOriginId;
  managementStyle: GmManagementStyle;
  bio: string;
  accentColor: string;
  portraitUrl?: string;
  renderUrl?: string;
  renderThumbUrl?: string;
  avatar: WrestlerAvatarSpec;
  attributes: GmAttributes;
  reputation: number; // 1-100
  careerShowsBooked: number;
  careerTitlesAwarded: number;
  bestShowRating: number;
  // Expanded GM profile attributes (optional for save compatibility)
  careerBackground?: string;
  personality?: string;
  leadershipStyle?: string;
  promoterSpecialty?: string;
  strengths?: string[];
  weaknesses?: string[];
  motivation?: string;
  ambition?: string;
  negotiationStyle?: string;
  lockerRoomApproach?: string;
  managementCapacity?: number; // 1-10
}

export interface GmJobOffer {
  id: string;
  leagueId: string;
  leagueName: string;
  shortCode: string;
  country: CountryCode;
  city: string;
  prestige: number;
  fans: number;
  budget: number;
  weeklySalary: number;
  contractWeeks: number;
  buyoutCoveredPct: number; // 0..100
  status: 'pendiente' | 'contraoferta' | 'aceptada' | 'rechazada' | 'expirada';
  origin: 'entrante' | 'postulacion';
  createdWeek: number;
  expiresWeek: number;
  conditions: string[];
  message: string;
  counterOfferSalary?: number;
  counterOfferNote?: string;
}

export interface GmJobApplicationState {
  leagueId: string;
  status: 'en_revision' | 'rechazada' | 'oferta_baja' | 'aceptada';
  cooldownUntilWeek: number;
  lastAppliedWeek: number;
  reason: string;
}

export interface ActiveScenarioMeta {
  id: string;
  title: string;
  tagline: string;
  difficultyLabel: string;
  objectives: string[];
  winCondition: string;
  failCondition: string;
}

export interface PpvPrepActivityState {
  id: string;
  week: number;
  eventTitle: string;
  kind:
    | 'conferencia'
    | 'entrevista'
    | 'promo'
    | 'anuncio_combate'
    | 'reto_abierto'
    | 'aparicion_especial'
    | 'careo_verbal'
    | 'campana_hype'
    | 'reaccion_prensa'
    | 'conflicto_backstage'
    | 'anuncio_corporativo'
    | 'evento_ciudad';
  title: string;
  subtitle: string;
  completed: boolean;
  chosenOptionId?: string;
  summaryText?: string;
  options: {
    id: string;
    label: string;
    tone: 'deportivo' | 'mediatico' | 'provocador';
    quote: string;
    fansDelta: number;
    hypeDelta: number;
    moraleDelta: number;
    rivalryHeatDelta: number;
    cashDelta: number;
    prestigeDelta: number;
    rivalRelationDelta: number;
    ratingModDelta: number;
    summary: string;
  }[];
}

export interface RivalGmProfile {
  id: string;
  companyId: string;
  name: string;
  alias: string;
  age: number;
  gender: Gender;
  nationality: CountryCode;
  origin: GmOriginId;
  managementStyle: GmManagementStyle;
  bio: string;
  accentColor: string;
  portraitUrl?: string;
  renderUrl?: string;
  renderThumbUrl?: string;
  avatar: WrestlerAvatarSpec;
  attributes: GmAttributes;
  preferredFocus: BrandFocus;
}

export type GmLeagueRelationStatus =
  | 'Aliado Estratégico'
  | 'Socio Cordial'
  | 'Neutral'
  | 'Competidor Tenso'
  | 'Rival Declarado';

export interface GmLeagueRelation {
  leagueId: string;
  gmId: string;
  gmName: string;
  score: number; // -100 to +100
  status: GmLeagueRelationStatus;
  lastActionWeek?: number;
  notes: string;
}

export type GmWrestlerRelationStatus =
  | 'Protegido'
  | 'Confianza Total'
  | 'Respeto Profesional'
  | 'Distante'
  | 'Conflicto Abierto';

export interface GmWrestlerRelation {
  wrestlerId: string;
  score: number; // -100 to +100
  status: GmWrestlerRelationStatus;
  lastTalkWeek?: number;
  note: string;
}

export interface GmCareerTenure {
  companyId: string;
  companyName: string;
  shortCode: string;
  country: CountryCode;
  startWeek: number;
  endWeek?: number;
  showsBooked: number;
  peakRating: number;
  exitReason?: string;
}

export type MatchType =
  | 'Normal 1v1'
  | 'Combate en Parejas'
  | 'Tornado en Parejas'
  | 'Parejas con Mesas y Escaleras'
  | 'Parejas en Jaula'
  | 'Triple Amenaza'
  | 'Triple Amenaza sin Descalificación'
  | 'Triple Amenaza con Escaleras'
  | 'Triple Amenaza de Eliminación'
  | 'Triple Amenaza en Jaula'
  | 'Fatal 4-Way'
  | 'Fatal 4-Way sin Descalificación'
  | 'Fatal 4-Way de Eliminación'
  | 'Fatal 4-Way con Mesas y Escaleras'
  | 'Fatal 4-Way en Jaula'
  | 'Sin Descalificación'
  | 'Lucha de Rendición'
  | 'Lucha Relámpago (10 Min)'
  | 'Iron Man (30 Min)'
  | 'Último Hombre en Pie'
  | 'Jaula de Acero'
  | 'Mesas y Escaleras'
  | 'Lucha de Apuestas'
  | 'I Quit (Me Rindo)'
  | '2 de 3 Caídas'
  | 'Lucha de Leñadores'
  | 'Lucha de Ambulancia';

export type PromoType =
  | 'Cara a Cara (Rivalidad)'
  | 'Ataque Sorpresa (Rivalidad)'
  | 'Promocionar Luchador'
  | 'Segmento Cómico'
  | 'Cambio de Rol (Turn)'
  | 'Recaudar Fondos / Firmas VIP'
  | 'Activación de Marca';

export type SlotCategory = 'combate' | 'segmento';

export type StorylineType =
  | 'auto'
  | 'respeto'
  | 'venganza'
  | 'oro'
  | 'choque'
  | 'apuesta';

export type FinishPreference = 'auto' | 'wrestlerA' | 'wrestlerB' | 'wrestlerC' | 'wrestlerD';

export type RivalryCategory = 'personal' | 'titular' | 'legado' | 'faccion' | 'estilo';

export type RivalryStage = 'chispa' | 'escalada' | 'critica' | 'climax' | 'historica';

export interface ChampionshipReignEntry {
  championId: string | null;
  championName: string;
  partnerId?: string | null;
  partnerName?: string;
  wonWeek: number;
  lostWeek?: number;
  defenses: number;
  defeatedId?: string | null;
  defeatedName?: string;
  lostToId?: string | null;
  lostToName?: string;
}

export interface Championship {
  id: string;
  leagueId: string; // 'player' or rival league ID
  name: string;
  tier: 'principal' | 'secundario' | 'especial';
  division: ChampionshipDivision;
  prestige: number; // 1-100 dynamic prestige
  prestigeBonus: number;
  creationCost?: number;
  holderId: string | null;
  holderPartnerId?: string | null;
  wonWeek: number;
  defenses: number;
  lastDefendedWeek?: number;
  contenderIds: string[];
  associatedRivalryIds?: string[];
  history: string[];
  reignHistory: ChampionshipReignEntry[];
  stats: {
    totalReigns: number;
    longestReignWeeks: number;
    bestDefenseRating: number;
  };
  imageUrl: string;
}

export interface TagTeam {
  id: string;
  name: string;
  promotionId: string; // 'player' or rival league ID
  memberIds: [string, string];
  chemistry: number; // 45-100
  wins: number;
  losses: number;
  finisher: string;
  active: boolean;
  // Optional dynamic progression fields (100% backward-compatible with old saves)
  styleLabel?: string;
  formedWeek?: number;
  sharedMatches?: number;
  trust?: number; // 0-100
  tension?: number; // 0-100
  prestige?: number; // 0-100
  popularity?: number; // 0-100
  titlesWon?: number;
  titleHistory?: string[];
  rivalTeamIds?: string[];
  history?: string[];
  originNote?: string;
  status?: 'activa' | 'en_crisis' | 'reconciliada';
}

export interface Wrestler {
  id: string;
  name: string;
  alias: string;
  bio: string;
  age: number;
  retirementAge: number;
  retired?: boolean;
  /**
   * Explicit flag marking a veteran/legend temporarily authorized to remain active
   * on a roster past `retirementAge` (e.g. special comeback run).
   */
  activeLegend?: boolean;
  specialReturnWeeks?: number;
  gender: Gender;
  division: Division;
  nationality: CountryCode;
  lineage?: string;
  personality: WrestlerPersonality;
  motivation: MotivationType;
  psychology: WrestlerPsychology;
  aspirations: WrestlerAspiration[];
  contract: WrestlerContract;
  satisfactionLog: WrestlerSatisfactionLog;
  cardPosition: CardPosition;
  style: WrestlingStyle;
  alignment: Alignment;
  tier: RosterTier;
  skill: number; // 40-99 In-ring quality
  mic: number; // 35-99 Promo ability
  charisma: number; // 40-99 Star power
  popularity: number; // 20-99 Fan draw
  momentum: number; // 0-100 Current hot streak
  initialMomentum?: number; // Baseline momentum at start/signing
  prevMomentum?: number; // Momentum prior to latest week/event
  ovr: number; // 60-96 FIFA-style overall rating
  initialOvr?: number; // Baseline OVR at start/signing
  prevOvr?: number; // OVR prior to latest week/training/event
  potential: number; // 60-96 Ceiling based on youth/tier
  stamina: number; // 0-100 Energy
  morale: number; // 0-100 Locker room happiness / synced with satisfaction
  salary: number; // Weekly cost (kept synced with contract.salary)
  signingBonus: number;
  contractWeeks: number; // Kept synced with contract.expiryWeek - currentWeek
  injuredWeeks: number;
  wins: number;
  losses: number;
  finisher: string;
  avatar: WrestlerAvatarSpec; // Permanent unique non-repeating avatar identity
  portraitUrl: string; // Exclusive 1-to-1 photo URL ('' if using unique avatar art)
  accentColor: string;
  titleHeld?: string | null;
  titlesHeld?: string[];
  tagTeamId?: string | null;
  lastBookedWeek?: number;
  lastTrainedWeek?: number;
  lastRecoveredWeek?: number;
  careerTrainings?: number;
  careerRecoveries?: number;
  trainingProgress?: {
    skill: number;
    mic: number;
    charisma: number;
  };
  loanWeeksRemaining?: number;
  originLeagueName?: string;
  originLeagueId?: string;
  currentPromotionId?: string;
  recentMatches?: MatchHistoryEntry[];
  factionId?: string | null;
  careerStats?: WrestlerCareerStats;
  careerMilestones?: WrestlerCareerMilestone[];
  companyStints?: WrestlerCompanyStint[];
  hallOfFame?: HallOfFameInfo;
  scoutingTag?: string;
  localizedFatigue?: LocalizedFatigue;
  activeInjuryDetail?: InjuryDetail | null;
  // Deep Fatigue, Conditioning & Recovery (optional for backward compatibility)
  conditioning?: number; // 0-100 baseline athletic fitness & stamina capacity
  accumulatedFatigue?: number; // 0-100 cumulative seasonal/weekly physical wear
  travelFatigue?: number; // 0-100 fatigue from tours/international schedule
  consecutiveBookedWeeks?: number; // consecutive weeks competing without rest
  injuryHistoryCount?: number; // lifetime injury count affecting durability/recovery
  chronicInjuryZone?: BodyZoneKey; // recurring weak zone from past injuries
  loadManagement?: WrestlerLoadManagement; // player rotation/schedule setting
}

export type WrestlerLoadManagement = 'normal' | 'ligero' | 'descanso';

export interface WrestlerCareerStats {
  matches: number;
  wins: number;
  losses: number;
  mainEvents: number;
  ppvAppearances: number;
  titleReigns: number;
  titleDefenses: number;
  totalStarRating: number;
  avgStarRating: number;
  bestStarRating: number;
  bestMatchTitle?: string;
  bestMatchWeek?: number;
  peakOvr: number;
  peakPopularity: number;
  daysAsChampionWeeks: number;
  injuries?: number;
  memorableRivalriesCount?: number;
  tagTeamWins?: number;
  legacyScore?: number;
}

export interface WrestlerCareerMilestone {
  id: string;
  week: number;
  season: number;
  type:
    | 'titulo'
    | 'defensa'
    | 'debut'
    | 'traspaso'
    | 'cesion'
    | 'clasico'
    | 'lesion'
    | 'premio'
    | 'retiro'
    | 'hof'
    | 'faccion';
  title: string;
  detail: string;
  promotionName: string;
}

export interface WrestlerCompanyStint {
  promotionId: string;
  promotionName: string;
  startWeek: number;
  endWeek?: number;
  matches: number;
  wins: number;
  titlesWon: number;
  exitReason?: string;
}

export interface HallOfFameInfo {
  inductedWeek: number;
  season: number;
  score: number;
  classLabel: string;
  headline: string;
}

export interface MatchHistoryEntry {
  week: number;
  showName?: string;
  matchType: string;
  opponentNames: string[];
  won: boolean;
  starRating: number;
  titleName?: string;
  titleChanged?: boolean;
  promotionName: string;
}

export type FactionAlignment = 'Face' | 'Heel' | 'Tweener';

export type FactionStyle =
  | 'Dominio Titular'
  | 'Caos Callejero'
  | 'Élite Técnica'
  | 'Hermandad Aérea'
  | 'Imperio Corporativo';

export interface Faction {
  id: string;
  name: string;
  promotionId: string;
  leaderId: string;
  memberIds: string[];
  alignment: FactionAlignment;
  style: FactionStyle;
  cohesion: number; // 0-100
  dominance: number; // 0-100
  tension: number; // 0-100
  heat: number; // 0-100
  merchBoostPct: number;
  formedWeek: number;
  active: boolean;
  rivalFactionId?: string | null;
  alliedFactionId?: string | null;
  history: string[];
}

export type ScoutSpecialty = 'Aéreo' | 'Técnico' | 'Powerhouse' | 'Brawler' | 'Showman' | 'Global';

export type PotentialArchetype = 'prodigio' | 'estandar' | 'late_bloomer' | 'fracaso';
export type ScoutingPrecisionLevel = 'baja' | 'media' | 'alta' | 'exacta';

export type ScoutingMissionFocus =
  | 'agentes'
  | 'rivales'
  | 'juveniles'
  | 'expirando'
  | 'indies'
  | 'academias';

export interface ScoutSpecialist {
  id: string;
  name: string;
  nationality: CountryCode;
  specialty: ScoutSpecialty;
  focusCountry: CountryCode | 'ALL';
  accuracy: number; // 65-95
  networkLevel: number; // 1-5
  experience?: number; // missions completed / seasoned years (1-100)
  evaluation?: number; // talent ceiling evaluation skill (50-99)
  reputation?: number; // industry standing (30-99)
  regionalKnowledge?: Partial<Record<CountryCode, number>>; // 0-100 per country
  weeklyCost: number;
  hireCost: number;
  bio: string;
}

export interface ScoutingMission {
  id: string;
  scoutId: string;
  scoutName: string;
  targetRegion: CountryCode | 'ALL';
  targetStyle: WrestlingStyle | 'Todos';
  focus: ScoutingMissionFocus;
  startWeek: number;
  durationWeeks: number;
  weeksRemaining: number;
  cost: number;
  completed?: boolean;
}

export interface ScoutingReport {
  id: string;
  week: number;
  scoutId: string;
  scoutName: string;
  source: 'agente_libre' | 'rival' | 'juvenil' | 'expirando' | 'indie' | 'academia';
  wrestlerId: string;
  wrestlerName: string;
  promotionName: string;
  nationality: CountryCode;
  age?: number;
  style?: WrestlingStyle;
  popularity?: number;
  stamina?: number;
  ovr: number;
  potentialMin: number;
  potentialMax: number;
  /** @internal Never render directly unless precisionLevel === 'exacta' / potentialDiscovered === true */
  truePotential: number;
  /** @internal True when a low-precision scout misestimated outside truePotential */
  hadEstimateMiss?: boolean;
  precisionLevel?: ScoutingPrecisionLevel;
  discoveryPct?: number; // 0-100
  potentialDiscovered?: boolean;
  scoutedCount?: number;
  personality: WrestlerPersonality;
  motivation: MotivationType;
  estimatedSalary: number;
  estimatedFee?: number;
  interestLevel?: 'bajo' | 'medio' | 'alto';
  contractWeeksLeft?: number;
  strengths?: string[];
  weaknesses?: string[];
  verdict: string;
  highlights: string[];
}

export interface ProspectCompetitionOffer {
  promotionId: string;
  promotionName: string;
  offeredSalary: number;
  week: number;
}

export interface AcademyHistoryRecord {
  week: number;
  season: number;
  prospectName: string;
  style: WrestlingStyle;
  outcome: 'graduado' | 'rechazo' | 'fichado_rival';
  detail: string;
}

export interface AcademyProspect {
  id: string;
  name: string;
  alias: string;
  gender: Gender;
  nationality: CountryCode;
  age: number;
  style: WrestlingStyle;
  potentialMin: number;
  potentialMax: number;
  /** @internal Never expose directly in UI or search before potentialDiscovered === true */
  truePotential: number;
  potentialArchetype?: PotentialArchetype;
  precisionLevel?: ScoutingPrecisionLevel;
  discoveryPct?: number;
  potentialDiscovered?: boolean;
  scoutedCount?: number;
  currentOvr: number;
  skill: number;
  mic: number;
  charisma: number;
  progressPct: number; // 0-100
  mentorWrestlerId?: string | null;
  loanedToLeagueId?: string | null;
  loanedToLeagueName?: string;
  loanWeeksRemaining?: number;
  readyForPromotion: boolean;
  portraitUrl: string;
  avatar: WrestlerAvatarSpec;
  finisher: string;
  bio: string;
  personality: WrestlerPersonality;
  motivations?: MotivationType[];
  preferredCountries?: CountryCode[];
  preferredBusinessPersonalities?: PromotionBusinessPersonality[];
  competingOffers?: ProspectCompetitionOffer[];
  rejectionHistory?: string[];
  createdWeek: number;
}

export interface Rivalry {
  id: string;
  wrestlerAId: string;
  wrestlerBId: string;
  heat: number;
  weeksActive: number;
  resolved: boolean;
  titleInvolved: boolean;
  category?: RivalryCategory;
  stage?: RivalryStage;
  isHistoric?: boolean;
  climaxUnlocked?: boolean;
  payoffBonusAwarded?: boolean;
  originNote?: string;
}

export interface BookingSlot {
  slotIndex: number;
  slotLabel: string;
  category: SlotCategory;
  matchType: MatchType;
  promoType: PromoType;
  sponsorId: string;
  storyline: StorylineType;
  wrestlerAId: string | null;
  wrestlerBId: string | null;
  wrestlerCId: string | null;
  wrestlerDId?: string | null; // 4th participant for Combate en Parejas or Fatal 4-Way
  championshipId: string | null;
  isContenderMatch?: boolean;
  contenderTitleId?: string | null;
  finishPreference: FinishPreference;
  saved?: boolean;
}

export interface SponsorBrand {
  id: string;
  name: string;
  sector: string;
  minPrestige: number;
  activationPayout: number;
  weeklyContractBonus: number;
  description: string;
  accentColor: string;
}

export interface ArenaTier {
  id: string;
  name: string;
  capacity: number;
  weeklyRent: number;
  upgradeCost: number;
  minPrestige: number;
  description: string;
}

export interface TvDeal {
  id: string;
  name: string;
  weeklyPayout: number;
  minPrestige: number;
  minAvgRating: number;
  audienceBonus: number;
  description: string;
}

export type PromotionPhilosophy =
  | 'Hegemonía Global'
  | 'Tradición y Máscaras'
  | 'Strong Style y Dojo'
  | 'Espectáculo y Ratings'
  | 'Caos Hardcore'
  | 'Cantera y Desarrollo'
  | 'Catch Clásico';

export type PromotionBusinessPersonality =
  | 'Tradicional'
  | 'Deportiva'
  | 'Espectacular'
  | 'Hardcore'
  | 'Internacional'
  | 'Juvenil'
  | 'Entretenimiento';

export interface RivalDecisionMemoryEntry {
  week: number;
  kind: 'fichaje' | 'despido' | 'renovacion' | 'alianza' | 'puja' | 'dinastia';
  targetId?: string;
  summary: string;
}

export interface RivalAcademyInfo {
  level: number;
  trainerName: string;
  specialty: WrestlingStyle;
  graduatesCount: number;
  recentGraduates: string[];
  history?: AcademyHistoryRecord[];
}

export interface RivalShowSummary {
  week: number;
  showName: string;
  rating: number;
  attendance: number;
  mainEvent: string;
  matchHighlights: string[];
}

export interface RivalStoryline {
  id: string;
  title: string;
  summary: string;
  category: 'feudo_estelar' | 'ascenso' | 'traicion' | 'crisis_presupuesto';
  participants: string[];
  intensity: number;
  weeksActive: number;
  resolved: boolean;
  lastUpdateWeek: number;
}

export interface WorldNewsItem {
  id: string;
  week: number;
  leagueId?: string;
  leagueName?: string;
  country?: CountryCode;
  scope?: 'nacional' | 'internacional';
  category:
    | 'fichaje'
    | 'historia_interna'
    | 'crisis'
    | 'campeonato'
    | 'alianza'
    | 'lesion'
    | 'oportunidad'
    | 'faccion'
    | 'historico'
    | 'economia';
  headline: string;
  detail: string;
  wrestlerId?: string;
  wrestlerName?: string;
  virality?: number;
  viralTag?: 'BOMBAZO' | 'VIRAL' | 'ÚLTIMA HORA' | 'EXCLUSIVA';
  eventKind?:
    | 'mega_evento'
    | 'estrella_revelacion'
    | 'fin_reinado'
    | 'despido_masivo'
    | 'crisis_financiera'
    | 'sorpresa_mundial'
    | 'cambio_lider'
    | 'traspaso_bomba'
    | 'retiro_leyenda'
    | 'escandalo'
    | 'fusion'
    | 'adquisicion'
    | 'submarca'
    | 'nueva_empresa'
    | 'cierre';
}

export interface RivalPromotion {
  id: string;
  name: string;
  shortCode: string;
  country: CountryCode;
  city: string;
  foundedYear: number;
  personality: string;
  philosophy: PromotionPhilosophy;
  lore: string;
  styleLabel: string;
  accentColor: string;
  budget: number;
  weeklyRevenue: number;
  weeklyPayroll: number;
  fans: number;
  prestige: number;
  weeklyRating: number;
  championName: string;
  lastHeadline: string;
  lastShowSummary?: RivalShowSummary;
  internalStories?: RivalStoryline[];
  lockerRoomMood?: 'estable' | 'tenso' | 'euforico' | 'austero';
  powerRating: number;
  globalRank: number;
  roster: Wrestler[];
  topStars: Wrestler[]; // Top 4-5 marquee view synced from roster
  championships: Championship[];
  tagTeams: TagTeam[];
  collabCooldown: number;
  gm?: RivalGmProfile;
  financialStrategy?: 'expansion' | 'equilibrio' | 'austeridad';
  businessPersonality?: PromotionBusinessPersonality;
  allianceIds?: string[];
  decisionMemory?: RivalDecisionMemoryEntry[];
  dynastyNotes?: string[];
  academyInfo?: RivalAcademyInfo;
  academyLevel?: number;
  productionLevel?: number;
  factions?: Faction[];
  // End Game Corporate Transformation (optional for backward compatibility)
  status?: PromotionCorporateStatus;
  parentLeagueId?: string | null;
  subBrandRole?: SubBrandRole;
  isPlayerSubBrand?: boolean;
  ownerName?: string;
  foundedBy?: string;
  debt?: number;
  crisisWeeks?: number;
  valuation?: number;
  previousNames?: string[];
  absorbedFromIds?: string[];
  acquiredWeek?: number;
  defunctWeek?: number;
  defunctReason?: string;
}

export type PromotionCorporateStatus = 'activa' | 'submarca' | 'fusionada' | 'cerrada';
export type SubBrandRole = 'regional' | 'desarrollo' | 'secundaria' | 'especializada';

export type CorporateEventKind =
  | 'fusion'
  | 'adquisicion'
  | 'submarca'
  | 'nueva_empresa'
  | 'crisis'
  | 'cierre'
  | 'reestructuracion';

export interface CorporateHistoryEvent {
  id: string;
  kind: CorporateEventKind;
  week: number;
  season: number;
  headline: string;
  detail: string;
  actorLeagueIds: string[];
  actorNames: string[];
  resultLeagueId?: string;
  resultLeagueName?: string;
  founderName?: string;
  founderOrigin?: string;
  pricePaid?: number;
  transferredWrestlers?: number;
  inheritedTitles?: number;
  economicImpact?: string;
}

export interface LoanAgreement {
  id: string;
  wrestlerId: string;
  fromLeagueId: string;
  fromLeagueName: string;
  toLeagueId: string;
  durationWeeks: number;
  weeksRemaining: number;
  fee: number;
  salarySharePct: number; // % of weekly salary paid by borrower
  conditions: string;
  startWeek: number;
  canExtend: boolean;
  extendedCount: number;
}

export interface PreContractAgreement {
  id: string;
  wrestlerId: string;
  wrestlerName: string;
  fromLeagueId: string;
  fromLeagueName: string;
  agreedWeek: number;
  effectiveWeek: number;
  offer: WrestlerNegotiationOffer;
  visaCost: number;
}

export interface WrestlerEventAlert {
  id: string;
  week: number;
  wrestlerId: string;
  wrestlerName: string;
  kind:
    | 'contract_12m'
    | 'contract_6m'
    | 'contract_3m'
    | 'contract_1m'
    | 'contract_expired'
    | 'unhappy'
    | 'raise_demand'
    | 'release_request'
    | 'refuse_renewal'
    | 'aspiration_met'
    | 'rival_interest';
  title: string;
  detail: string;
  urgent: boolean;
  resolved?: boolean;
}

export interface TransferOfferTerms {
  cashOffer: number;
  playerWrestlerIds: string[]; // Up to 2 wrestlers offered in trade
  preferLoan: boolean;
  loanWeeks?: number;
  loanSalarySharePct?: number;
}

export interface CompanyTransferDecision {
  status: 'accepted' | 'counter' | 'rejected' | 'wait_expiry' | 'loan_only';
  headline: string;
  reason: string;
  demandedCash?: number;
  demandedExtraWrestler?: boolean;
  suggestedLoanWeeks?: number;
  suggestedLoanFee?: number;
  suggestedSalarySharePct?: number;
}

export type IncomingOfferType = 'traspaso' | 'cesion' | 'intercambio';

export interface IncomingTransferOffer {
  id: string;
  weekCreated: number;
  expiresWeek: number;
  type: IncomingOfferType;
  fromLeagueId: string;
  fromLeagueName: string;
  fromLeagueShortCode: string;
  fromLeagueCountry: CountryCode;
  fromLeaguePrestige: number;
  fromGmName: string;
  targetWrestlerId: string;
  targetWrestlerName: string;
  cashOffer: number;
  loanWeeks?: number;
  loanSalarySharePct?: number;
  offeredRivalWrestlerId?: string;
  offeredRivalWrestlerName?: string;
  offeredRivalWrestlerOvr?: number;
  offeredRivalWrestlerPortrait?: string;
  reason: string;
  counterUsed?: boolean;
  status: 'pendiente' | 'aceptada' | 'rechazada' | 'expirada';
  // Optional enriched transfer context (100% backward-compatible)
  proposedRole?: CardPosition;
  buyerImportance?: 'Estelar' | 'Prioritario' | 'Rotación' | 'Desarrollo';
  wrestlerInterest?: 'quiere_salir' | 'indeciso' | 'quiere_quedarse';
  wrestlerAcceptancePct?: number;
  wrestlerOpinion?: string;
  marketValuation?: number;
  acceptanceProbabilityPct?: number;
  interestBreakdown?: ContractInterestResult;
}

export type ContractInterestMotive =
  | 'salary_fair'
  | 'salary_low'
  | 'salary_strong'
  | 'competing_offer'
  | 'role_upgrade'
  | 'role_demotion'
  | 'title_promise'
  | 'title_holder'
  | 'broken_promise'
  | 'low_morale'
  | 'ambition_breakout'
  | 'schedule_relief'
  | 'schedule_heavy'
  | 'home_country'
  | 'prestige_boost'
  | 'prestige_drop'
  | 'loyalty_stay'
  | 'ntc_block'
  | 'early_renewal'
  | 'duration_fit'
  | 'duration_mismatch';

export interface ContractInterestResult {
  interest: number;
  components: {
    base: number;
    salary: number;
    bonuses: number;
    schedule: number;
    role: number;
    promisesAndClauses: number;
    duration: number;
    contextAndPrestige: number;
    loyaltyAndMorale: number;
  };
  motives: ContractInterestMotive[];
  thresholds: {
    accept: number;
    needTime: number;
    counter: number;
  };
}

export interface MarketMemoryEntry {
  id: string;
  week: number;
  expiresWeek: number;
  kind: 'rejected_incoming' | 'walked_away' | 'rejected_negotiation' | 'transfer_deal' | 'loan_deal';
  leagueId?: string;
  wrestlerId: string;
  summary: string;
  amount?: number;
}

export interface MarketMemoryState {
  rejectedOffers: MarketMemoryEntry[];
  priorNegotiations: MarketMemoryEntry[];
  deals: MarketMemoryEntry[];
  recentVariantKeys: string[];
  companyCooldowns: Record<string, number>;
}

export interface WrestlerNegotiationOffer {
  weeklySalary: number;
  signingBonus?: number;
  durationMonths: number;
  promisedPosition: CardPosition;
  promisedTitleShot: boolean;
  winBonus: number;
  clauses: ContractClause[];
  datesPerMonth: number;
  exclusivity?: 'exclusivo' | 'abierto_indies';
  exitClause?: boolean;
  performanceBonus?: number;
}

export interface WrestlerNegotiationDecision {
  status: 'accepted' | 'counter' | 'need_time' | 'rejected';
  headline: string;
  reason: string;
  privateThought?: string;
  spokenQuote?: string;
  decisionNote?: string;
  responseVariantKey?: string;
  motives?: ContractInterestMotive[];
  interest?: ContractInterestResult;
  isEarlyRenewal?: boolean;
  demandedSalary?: number;
  demandedSigningBonus?: number;
  demandedWinBonus?: number;
  demandedDurationMonths?: number;
  demandedPosition?: CardPosition;
  demandedTitleShot?: boolean;
  demandedClause?: ContractClause;
  demandedDatesPerMonth?: number;
}

export interface DynamicEventOption {
  id: string;
  label: string;
  effectHint: string;
}

export interface DynamicEvent {
  id: string;
  templateId?: string;
  title: string;
  description: string;
  category:
    | 'viral'
    | 'vestidores'
    | 'patrocinio'
    | 'salud'
    | 'internacional'
    | 'usa_offer'
    | 'leyenda'
    | 'contrato'
    | 'interempresa'
    | 'alianza_equipo'
    | 'rivalidad'
    | 'gm_offer'
    | 'gm_diplomacy'
    | 'faccion'
    | 'academia'
    | 'economia'
    | 'historico';
  imageUrl: string;
  involvedWrestlerId?: string;
  secondaryWrestlerId?: string;
  targetLeagueId?: string;
  targetFactionId?: string;
  transferFee?: number;
  retentionCost?: number;
  suggestedTeamName?: string;
  suggestedTeamFinisher?: string;
  options: DynamicEventOption[];
}

export interface MatchWrestlerProgress {
  wrestlerId: string;
  name: string;
  won: boolean;
  ovrBefore: number;
  ovrAfter: number;
  ovrDelta: number;
  skillDelta: number;
  micDelta: number;
  popDelta: number;
  momentumDelta: number;
  pctToRiseOvr: number; // % restante para subir a ovrAfter + 1 (0 si max 96)
  pctToDropOvr: number; // % de margen antes de bajar a ovrAfter - 1 (0 si min 60)
  levelProgressPct?: number; // 0-100 dentro del nivel actual
}

export interface PreMatchPreview {
  crowdInterest: number; // 0-100
  interestLabel: string;
  storytellingComment: string;
  estimatedStars: number;
}

export interface SaveSlotMeta {
  id: string;
  name: string;
  brandName: string;
  shortCode: string;
  country: CountryCode;
  managedCompanyId?: string;
  primaryColor: string;
  week: number;
  season?: number;
  budget: number;
  fans: number;
  prestige: number;
  rosterCount: number;
  gmName?: string;
  gmAlias?: string;
  difficulty?: DifficultyMode;
  updatedAt: number;
  gameOverReason?: 'completed' | 'bankrupt';
}

export interface RatingBreakdownItem {
  label: string;
  delta: number;
  kind: 'base' | 'bonus' | 'penalty';
}

export interface SegmentOutcome {
  slotIndex: number;
  slotLabel: string;
  category: SlotCategory;
  matchOrPromoName: string;
  participants: string[];
  participantProgress?: MatchWrestlerProgress[];
  winnerName?: string;
  starRating: number;
  ratingBreakdown?: RatingBreakdownItem[];
  crowdReaction: string;
  storyNarrative: string;
  highlights: string[];
  titleChanged?: string;
  contenderCrowned?: string;
  injuryReport?: string;
  rivalryHeatDelta: number;
  activationRevenue?: number;
  factionNote?: string;
}

export interface CriticReview {
  criticName: string;
  outlet: string;
  headline: string;
  verdict: string;
  matchOfTheNight: string;
  scoreLabel: string;
  pros: string[];
  cons: string[];
}

export interface PromotionFacilities {
  academyLevel: 1 | 2 | 3 | 4;
  medicalLevel: 1 | 2 | 3 | 4;
  productionLevel: 1 | 2 | 3 | 4;
  merchLevel: 1 | 2 | 3 | 4;
}

export interface WeeklyFinancials {
  ticketRevenue: number;
  tvRevenue: number;
  merchRevenue: number;
  sponsorRevenue: number;
  payrollExpense: number;
  winBonusExpense?: number;
  loanPayrollExpense?: number;
  arenaRent: number;
  productionExpense: number;
  medicalAndCrewExpense?: number;
  debtInterestExpense?: number;
  facilityUpkeepExpense?: number;
  bankLoanPaymentExpense?: number;
  visaExpense?: number;
  netProfit: number;
  attendance: number;
  capacity: number;
  merchTopSellers?: { name: string; revenue: number; source: 'estrella' | 'faccion' }[];
}

export interface UniverseSeasonRecord {
  season: number;
  startWeek: number;
  endWeek: number;
  wrestlerOfTheYear: { name: string; promotionName: string; ovr: number; wins: number };
  femaleWrestlerOfTheYear?: { name: string; promotionName: string; ovr: number; wins: number };
  tagTeamOfTheYear?: { name: string; promotionName: string; wins: number; chemistry: number };
  breakoutOfTheYear?: { name: string; promotionName: string; age: number; ovr: number };
  gmOfTheYear?: { name: string; promotionName: string; prestige: number };
  matchOfTheYear: { title: string; rating: number; week: number; promotionName: string };
  promotionOfTheYear: { name: string; prestige: number; fans: number };
  rivalryOfTheYear?: string;
  hofInductees: string[];
  topStandings: { name: string; shortCode: string; prestige: number; fans: number; powerRating: number }[];
  championsSnapshot?: { promotionName: string; titleName: string; holderName: string; defenses: number }[];
  topTagTeams?: { name: string; promotionName: string; wins: number; chemistry: number }[];
  topRivalries?: { label: string; heat: number; promotionName: string }[];
  majorEvents?: string[];
  transfersCount?: number;
  retirementsCount?: number;
  recordsSnapshot?: UniverseRecords;
  promotionEvolution?: { shortCode: string; name: string; prestige: number; fans: number; budget: number; rosterCount: number }[];
  corporateEvents?: string[];
}

export interface UniverseRecords {
  bestMatchEver?: { title: string; rating: number; week: number; promotionName: string };
  longestTitleReign?: { wrestlerName: string; titleName: string; weeks: number; promotionName: string };
  mostTitleDefenses?: { wrestlerName: string; titleName: string; defenses: number; promotionName: string };
  winningestWrestler?: { name: string; wins: number; promotionName: string };
  highestRatedShow?: { showTitle: string; rating: number; week: number; promotionName: string };
}

export interface ShowOutcome {
  week: number;
  isPPV: boolean;
  showTitle: string;
  overallRating: number;
  ratingBreakdown?: RatingBreakdownItem[];
  tvRatingPoints: number;
  weeklyRank: number;
  countryLabel: string;
  collabLeagueName?: string;
  segments: SegmentOutcome[];
  financials: WeeklyFinancials;
  fansDelta: number;
  prestigeDelta: number;
  criticReview?: CriticReview;
  rivalResults: {
    id: string;
    name: string;
    rating: number;
    tvPoints: number;
    headline: string;
  }[];
  summaryHeadline: string;
  specialEventMeta?: ShowOutcomeSpecialMeta;
}

export interface BrandConfig {
  name: string;
  shortCode: string;
  country: CountryCode;
  city: string;
  focus: BrandFocus;
  primaryColor: string;
  campaignLength: CampaignLength;
  rosterQuality: RosterQualityStart;
  difficulty: DifficultyMode;
  startingBudgetTier?: StartingBudgetTier;
  managedCompanyId?: string;
  vacantTitlesStart?: boolean;
  motto?: string;
  womensDivisionStart?: 'auto' | 'abierta' | 'cerrada';
  startingInfraTier?: 'local' | 'teatro';
  startingSponsorId?: string;
  scenarioId?: string;
  gm?: GmProfile;
}

export interface CareerState {
  campaignSeed?: number;
  screen: GameScreen;
  brand: BrandConfig;
  gm?: GmProfile;
  gmLeagueRelations?: Record<string, GmLeagueRelation>;
  gmWrestlerRelations?: Record<string, GmWrestlerRelation>;
  gmCareerHistory?: GmCareerTenure[];
  gmLastSwitchWeek?: number;
  gmContractWeeksRemaining?: number;
  gmJobOffers?: GmJobOffer[];
  gmJobApplications?: Record<string, GmJobApplicationState>;
  activeScenario?: ActiveScenarioMeta | null;
  ppvPrepActivities?: PpvPrepActivityState[];
  ppvPrepWeek?: number;
  week: number;
  budget: number;
  fans: number;
  prestige: number;
  arenaTierIndex: number;
  tvDealIndex: number;
  trainingLevel: number;
  activeSponsorIds: string[];
  womensDivisionUnlocked?: boolean;
  championships: Championship[];
  roster: Wrestler[];
  tagTeams: TagTeam[];
  freeAgents: Wrestler[];
  retiredLegends: Wrestler[];
  rivalries: Rivalry[];
  pairEncounters: Record<string, number>;
  recentPairWeeks?: Record<string, number[]>;
  eventCooldowns?: Record<string, number>;
  leagues: RivalPromotion[];
  activeLoans: LoanAgreement[];
  preContracts?: PreContractAgreement[];
  incomingOffers?: IncomingTransferOffer[];
  marketMemory?: MarketMemoryState;
  satisfactionAlerts: WrestlerEventAlert[];
  booking: BookingSlot[];
  history: ShowOutcome[];
  lastShowOutcome: ShowOutcome | null;
  pendingEvent: DynamicEvent | null;
  nextShowRatingMod: number;
  nextShowCrowdMod: number;
  activeCollabLeagueId: string | null;
  marketingBoostWeeks: number;
  counterProgramActive: boolean;
  consecutiveFundraisingWeeks?: number;
  consecutiveDebtWeeks?: number;
  soundEnabled: boolean;
  scoutCooldown: number;
  bestMatchEver?: { title: string; rating: number; week: number };
  worldNews?: WorldNewsItem[];
  gameOverReason?: 'completed' | 'bankrupt';
  factions?: Faction[];
  facilities?: PromotionFacilities;
  tvContractWeeksRemaining?: number;
  tvContractBreachWarnings?: number;
  bankLoanDebt?: number;
  bankLoanWeeklyPayment?: number;
  scouts?: ScoutSpecialist[];
  activeScoutingMissions?: ScoutingMission[];
  scoutingReports?: ScoutingReport[];
  academyProspects?: AcademyProspect[];
  merchTopSellers?: { name: string; amount: number }[];
  universeHistory?: UniverseSeasonRecord[];
  universeRecords?: UniverseRecords;
  lastCelebratedSeason?: number;
  storyArcs?: StoryArc[];
  activePressConference?: PpvPressConference | null;
  pressConferenceResolvedWeeks?: number[];
  // Round 2 Phase B — Management Depth (optional for backward compatibility)
  managementDepthEnabled?: boolean;
  lockerRoom?: LockerRoomState;
  staffRoster?: StaffMember[];
  creativeDirective?: CreativeDirective;
  // Round 2 Phase C — Economy, Clauses & TV (optional for backward compatibility)
  economyDepthEnabled?: boolean;
  tvContractTerms?: TvContractTerms;
  sponsorObjectives?: SponsorObjectiveState[];
  // Round 2 Phase D — Living Universe (optional for backward compatibility)
  livingUniverseEnabled?: boolean;
  emergentStories?: EmergentStoryEvent[];
  // Round 2 Phase F — Career Events: Draft & Guest Stars (optional for backward compatibility)
  careerEventsEnabled?: boolean;
  draftState?: DraftEventState;
  guestStars?: GuestStarOffer[];
  // Round 2 Phase E — Tournaments & Seasonal Leagues (optional for backward compatibility)
  tournamentsEnabled?: boolean;
  tournaments?: TournamentState[];
  // Special Events, International Tours, Themed Shows, Anniversary & Title Shots (all optional)
  specialEventsCalendar?: ScheduledSpecialEvent[];
  activeTour?: InternationalTour | null;
  completedSpecialEvents?: SpecialEventRecord[];
  pendingTitleShots?: TitleShotOpportunity[];
  magnoEventoStreaks?: MagnoEventoStreakRecord[];
  magnoEventoEditions?: number;
  // End Game: Market Evolution, M&A, Sub-brands & New Promotions (optional for backward compatibility)
  marketEvolutionEnabled?: boolean;
  corporateHistory?: CorporateHistoryEvent[];
  defunctLeagues?: RivalPromotion[];
  academyHistory?: AcademyHistoryRecord[];
}

export type SpecialShowType =
  | 'semanal'
  | 'ppv'
  | 'tematico'
  | 'gira_internacional'
  | 'aniversario'
  | 'magno_evento';

export type ThemedShowId =
  | 'jaula_de_acero'
  | 'choque_aereo'
  | 'noche_hardcore'
  | 'noche_de_campeones'
  | 'clasico_tecnico'
  | 'retorno_de_leyendas';

export interface ThemedShowDefinition {
  id: ThemedShowId;
  name: string;
  shortLabel: string;
  description: string;
  cost: number;
  expectedMinRatingDelta: number;
  crowdMult: number;
  ticketMult: number;
  merchMult: number;
  staminaDrainMult: number;
  injuryRiskMult: number;
  prestigeBonus: number;
  fansBonus: number;
  preferredMatchTypes: MatchType[];
  preferredStyles: WrestlingStyle[];
  matchBonus: number;
  mismatchPenalty: number;
}

export interface ScheduledSpecialEvent {
  id: string;
  week: number;
  type: Exclude<SpecialShowType, 'semanal' | 'ppv'>;
  name: string;
  themeId?: ThemedShowId;
  country?: CountryCode;
  city?: string;
  expectedMinRating: number;
  productionCost: number;
  crowdMult: number;
  ticketMult: number;
  merchMult: number;
  staminaDrainMult: number;
  injuryRiskMult: number;
  prestigeReward: number;
  fansReward: number;
  penaltyPrestige: number;
  penaltyFans: number;
  notes: string;
  status: 'programado' | 'completado' | 'cancelado';
}

export interface InternationalTour {
  id: string;
  name: string;
  country: CountryCode;
  city: string;
  startWeek: number;
  totalWeeks: number;
  currentStop: number; // 1-based next stop to play
  travelCostPaid: number;
  crowdMult: number;
  ticketMult: number;
  merchMult: number;
  staminaDrainMult: number;
  injuryRiskMult: number;
  expectedMinRating: number;
  diplomacyBoost: number;
  fansPerStop: number;
  prestigeOnSuccess: number;
  stopRatings: number[];
  active: boolean;
}

export type SpecialEventVerdict = 'superado' | 'cumplido' | 'decepcion';

export interface MagnoEventoStreakRecord {
  wrestlerId: string;
  wrestlerName: string;
  wins: number;
  losses: number;
  currentStreak: number;
  bestStreak: number;
  lastEdition: number;
  lastWeek: number;
}

export interface MagnoEventoPillar {
  id: 'titulos' | 'rivalidades' | 'estrellas' | 'oportunidad';
  label: string;
  achieved: boolean;
  detail: string;
  ratingDelta: number;
}

export interface ShowOutcomeSpecialMeta {
  showType: SpecialShowType;
  eventTitle: string;
  themeId?: ThemedShowId;
  themeMatchCount?: number;
  themeMismatchCount?: number;
  themeRatingDelta?: number;
  tourCountry?: CountryCode;
  tourCity?: string;
  tourStop?: number;
  tourTotalStops?: number;
  tourDiplomaticDelta?: number;
  isAnniversary?: boolean;
  isSeasonFinale?: boolean;
  magnoEdition?: number;
  magnoPillars?: MagnoEventoPillar[];
  magnoStreakHighlights?: string[];
  magnoBrokenStreaks?: { wrestlerName: string; breakerName: string; prevStreak: number }[];
  expectedMinRating: number;
  verdict: SpecialEventVerdict;
  bonusFans: number;
  bonusPrestige: number;
  bonusMorale: number;
  bonusCash: number;
  consequences: string[];
}

export interface SpecialEventRecord {
  id: string;
  week: number;
  type: SpecialShowType;
  name: string;
  themeId?: ThemedShowId;
  country?: CountryCode;
  rating: number;
  expectedMinRating: number;
  verdict: SpecialEventVerdict;
  fansDelta: number;
  prestigeDelta: number;
  netProfit: number;
  consequences: string[];
}

export interface TitleShotOpportunity {
  id: string;
  sourceType: 'king_of_the_ring' | 'royal_rumble' | 'tag_team' | 'aniversario' | 'magno_evento';
  sourceName: string;
  wonWeek: number;
  division: 'Individual' | 'Parejas';
  wrestlerId: string;
  wrestlerName: string;
  partnerId?: string;
  partnerName?: string;
  targetChampionshipId?: string;
  targetChampionshipName?: string;
  status: 'disponible' | 'usada';
  usedWeek?: number;
  expiresWeek: number;
}

export type TournamentFormat =
  | 'eliminatoria'
  | 'round_robin'
  | 'king_of_the_ring'
  | 'royal_rumble'
  | 'tag_team';
export type TournamentStatus = 'activo' | 'completado';

export interface TournamentMatch {
  id: string;
  round: number;
  slotInRound: number;
  aId: string | null;
  bId: string | null;
  aName: string;
  bName: string;
  winnerId?: string;
  winnerName?: string;
  rating?: number;
  completed: boolean;
}

export interface TournamentStanding {
  wrestlerId: string;
  wrestlerName: string;
  played: number;
  wins: number;
  losses: number;
  points: number;
}

export interface RoyalRumbleElimination {
  order: number;
  entryNumber: number;
  eliminatedId: string;
  eliminatedName: string;
  eliminatedById: string;
  eliminatedByName: string;
  isSurprise?: boolean;
}

export interface RoyalRumbleStats {
  totalEntrants: number;
  finalFour: string[];
  ironManId: string;
  ironManName: string;
  ironManSurvivalOrder: number;
  mostEliminationsId: string;
  mostEliminationsName: string;
  mostEliminationsCount: number;
  surpriseEntrants: string[];
  eliminations: RoyalRumbleElimination[];
  injuryNote?: string;
}

export interface TagTournamentEntry {
  teamId: string;
  teamName: string;
  memberIds: [string, string];
  memberNames: [string, string];
  isAutoPaired?: boolean;
}

export interface TournamentState {
  id: string;
  name: string;
  format: TournamentFormat;
  size: 4 | 8 | 12 | 20;
  createdWeek: number;
  status: TournamentStatus;
  participantIds: string[];
  matches: TournamentMatch[];
  standings?: TournamentStanding[];
  rumbleStats?: RoyalRumbleStats;
  tagEntries?: TagTournamentEntry[];
  championId?: string;
  championName?: string;
  championPartnerId?: string;
  championPartnerName?: string;
  titleShotAwardedId?: string;
  prestigeReward: number;
  cashReward: number;
  fansReward: number;
  consequencesSummary?: string[];
}

export interface DraftProspect {
  id: string;
  name: string;
  alias: string;
  gender: Gender;
  nationality: CountryCode;
  age: number;
  style: WrestlingStyle;
  personality: WrestlerPersonality;
  ovr: number;
  potential: number;
  skill: number;
  mic: number;
  charisma: number;
  popularity: number;
  salary: number;
  fee: number;
  drafted: boolean;
}

export interface DraftEventState {
  season: number;
  openWeek: number;
  active: boolean;
  picksRemaining: number;
  prospects: DraftProspect[];
  draftedIds: string[];
}

export interface GuestStarOffer {
  id: string;
  name: string;
  alias: string;
  gender: Gender;
  nationality: CountryCode;
  style: WrestlingStyle;
  ovr: number;
  popularity: number;
  charisma: number;
  fee: number;
  ratingBonus: number;
  fansBonus: number;
  weekExpires: number;
  status: 'disponible' | 'contratada' | 'expirada';
}

export type EmergentStoryKind =
  | 'invasion_threat'
  | 'locker_feud'
  | 'rising_prospect'
  | 'legend_challenge'
  | 'media_scoop';

export type EmergentStoryStatus = 'pendiente' | 'capitalizada' | 'ignorada';

export interface EmergentStoryEvent {
  id: string;
  week: number;
  kind: EmergentStoryKind;
  title: string;
  summary: string;
  status: EmergentStoryStatus;
  wrestlerAId?: string;
  wrestlerBId?: string;
  wrestlerAName?: string;
  wrestlerBName?: string;
  leagueId?: string;
  leagueName?: string;
  rivalryHeatDelta: number;
  fansDelta: number;
  prestigeDelta: number;
  relationDelta: number;
  resolutionNote?: string;
}

export type StoryArcTemplateId =
  | 'traicion'
  | 'regreso'
  | 'redencion'
  | 'invasion'
  | 'alianza_rota'
  | 'duelo_titulo';

export interface StoryArcChapterOption {
  id: string;
  label: string;
  effectSummary: string;
  heatDelta: number;
  moraleDelta: number;
  momentumDelta: number;
  ratingModDelta: number;
  logText: string;
}

export interface StoryArcChapter {
  index: number;
  title: string;
  prompt: string;
  requiredCategory: SlotCategory;
  requiredMatchType?: MatchType;
  requiredPromoType?: PromoType;
  decisionTitle: string;
  options: [StoryArcChapterOption, StoryArcChapterOption];
}

export interface StoryArc {
  id: string;
  templateId: StoryArcTemplateId;
  title: string;
  summary: string;
  wrestlerAId: string;
  wrestlerBId: string;
  factionId?: string | null;
  rivalryId?: string | null;
  currentChapter: number; // 1-based
  totalChapters: number;
  status: 'activa' | 'completada' | 'cancelada';
  awaitingDecision: boolean;
  payoffBonusApplied: number;
  startedWeek: number;
  lastProgressWeek: number;
  log: string[];
}

export interface PressConferenceOption {
  id: string;
  label: string;
  tone: 'respetuoso' | 'provocador' | 'corporativo';
  quote: string;
  fansDelta: number;
  rivalRelationDelta: number;
  rivalryHeatDelta: number;
}

export interface PpvPressConference {
  id: string;
  week: number;
  title: string;
  subtitle: string;
  options: [PressConferenceOption, PressConferenceOption, PressConferenceOption];
  chosenOptionId?: string;
  summaryText?: string;
}

export interface MarketRedirectIntent {
  subTab: 'agentes' | 'traspasos' | 'prestamos' | 'leyendas' | 'entrantes' | 'scouting';
  leagueId?: string;
  wrestlerId?: string;
  searchQuery?: string;
  nonce: number;
}

// ============================================================================
// Round 2 Phase B — Locker Room, Localized Fatigue & Creative Staff
// ============================================================================

export type BodyZoneKey = 'neck' | 'back' | 'knees' | 'shoulder';

export interface LocalizedFatigue {
  neck: number; // 0-100
  back: number; // 0-100
  knees: number; // 0-100
  shoulder: number; // 0-100
}

export type RecoveryPlan = 'reposo' | 'terapia' | 'acelerado';

export interface InjuryDetail {
  zone: BodyZoneKey;
  label: string;
  severity: 'leve' | 'moderada' | 'grave';
  weeksRemaining: number;
  recoveryPlan: RecoveryPlan;
}

export type LockerRoomStatus = 'euforico' | 'estable' | 'tenso' | 'fracturado';

export interface LockerRoomState {
  mood: LockerRoomStatus;
  chemistry: number; // 0-100
  cohesion: number; // 0-100
  egosClashCount: number;
  cliques: string[];
  summary: string;
  lastMeetingWeek?: number;
}

export type StaffRole = 'creative_director' | 'head_medic' | 'head_trainer';

export interface StaffMember {
  id: string;
  role: StaffRole;
  name: string;
  level: 1 | 2 | 3 | 4;
  specialty: string;
  weeklySalary: number;
  hiredWeek: number;
  bonusHint: string;
}

export type CreativeDirective = 'equilibrada' | 'lucha_pura' | 'drama_tv' | 'proteger_cuerpo';

// ============================================================================
// Round 2 Phase C — Advanced Clauses, Sponsor Objectives & Negotiable TV
// ============================================================================

export type TvContractTerms = 'conservador' | 'estandar' | 'ambicioso';

export interface SponsorObjectiveState {
  sponsorId: string;
  targetType: 'avg_rating' | 'ppv_rating' | 'prestige' | 'title_defense';
  targetValue: number;
  currentValue: number;
  bonusPayout: number;
  weeksLeft: number;
  cycleWeeks: number;
  streak: number;
  satisfied: boolean;
  lastRewardWeek?: number;
}

