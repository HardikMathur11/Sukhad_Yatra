export type Language =
  | 'en'
  | 'hi'
  | 'bn'
  | 'mr'
  | 'ta'
  | 'te'
  | 'gu'
  | 'kn'
  | 'ml'
  | 'pa';

export type ConnectionStatus = 'SAFE' | 'RISKY' | 'MISSED' | 'UNCERTAIN';

export type ProtectionState =
  | 'MONITORING_ACTIVE'
  | 'RISK_DETECTED'
  | 'ALTERNATIVES_READY'
  | 'ACTION_REQUIRED';

export type TransferProfileId =
  | 'fast'
  | 'normal'
  | 'luggage'
  | 'elderly'
  | 'wheelchair'
  | 'custom';

export type TicketRelationship = 'LINKED' | 'SEPARATE' | 'UNKNOWN';

export type DataSourceType =
  | 'LIVE'
  | 'SCHEDULED'
  | 'USER_REPORTED'
  | 'SIMULATED'
  | 'HISTORICAL'
  | 'UNAVAILABLE';

export interface TrainLeg {
  trainNumberOrName: string;
  trainNumber?: string;
  trainName?: string;
  fromStation: string;
  toStation: string;
  scheduledTime: string; // HH:mm 24h
  expectedDelayMinutes?: number | null;
  lastUpdated?: string | null; // ISO timestamp
  platform: string;
  previousPlatform?: string;
  coachPosition?: string;
  runningStatus: 'ON_TIME' | 'DELAYED' | 'CANCELLED' | 'UNAVAILABLE';
}

export interface MockTrainSchedule {
  trainNumber: string;
  trainName: string;
  legRole: 'TRAIN_A' | 'TRAIN_B';
  fromStation: string;
  toStation: string;
  connectingStation: string;
  scheduledTime: string; // HH:mm 24h (arrival at junction for TRAIN_A, departure from junction for TRAIN_B)
  platform: string;
}

export interface ConnectionJourney {
  id: string;
  label: string;
  journeyDate: string; // YYYY-MM-DD
  trainA: TrainLeg; // First train arriving at connecting station
  trainB: TrainLeg; // Second train departing from connecting station
  connectingStation: string;
  transferProfile: TransferProfileId;
  transferMinutes: number;
  winterBufferMinutes: number; // 0 (off) / 20 (default) / 30 (Dec-Jan peak)
  winterBufferEnabled?: boolean;
  safetyMarginMinutes: number; // 0 / 5 / 10 / 15
  platformWalkMinutes: number;
  footbridgeMinutes: number;
  inAppAlerts: boolean;
  emailAlerts: boolean;
  emailAddress: string;
  ticketRelationship: TicketRelationship;
  pnrA?: string;
  pnrB?: string;
  dataSource: DataSourceType;
  dataUnavailable: boolean;
  apiError?: string | null;
  lastKnownStatus?: Exclude<ConnectionStatus, 'UNCERTAIN'>;
  lastUpdatedMinutesAgo: number;
  lastUpdatedAtIso: string;
  shareToken: string;
  protectionActive: boolean;
  createdAt: string;
}

export type DataFreshnessState = 'FRESH' | 'STALE' | 'UNAVAILABLE' | 'MISSING';

export interface ConnectionEvaluation {
  status: ConnectionStatus;
  lastKnownStatus: Exclude<ConnectionStatus, 'UNCERTAIN'> | null;
  protectionState: ProtectionState;
  freshnessState: DataFreshnessState;
  predictedArrivalA: string; // HH:mm
  expectedDepartureB: string; // HH:mm
  decisionDeadline: string; // HH:mm latest Train A arrival / Plan B cutoff
  timeRemainingToTrainBMinutes: number;
  requiredTransferTotalMinutes: number;
  availableSlackMinutes: number;
  dataAgeMinutes: number | null;
  dataAgeLabel: string;
  reason: string;
  isStale: boolean;
  isDataMissingOrUnavailable: boolean;
  isStaleOrUnavailable: boolean;
  isNightArrival: boolean;
}

export interface AlertItem {
  id: string;
  journeyId: string;
  trainLabel: string;
  status: ConnectionStatus;
  previousStatus?: ConnectionStatus;
  slackMinutes: number;
  delayMinutes: number;
  title: string;
  reason: string;
  nextAction: string;
  decisionDeadline: string;
  latestTrainUpdateTime: string;
  source?: 'MOCK_LOCAL' | 'BACKEND_STREAM';
  timestamp: string;
  createdAtMs: number;
  read: boolean;
}

export interface PlanBOption {
  id: string;
  trainNumber: string;
  trainName: string;
  fromStation: string;
  toStation: string;
  departureTime: string;
  arrivalTime: string;
  expectedDelayMinutes: number;
  runningStatus: 'ON_TIME' | 'DELAYED' | 'CANCELLED';
  cancellationStatus: 'NOT_CANCELLED' | 'CANCELLED';
  operatingDays?: number[]; // 0 = Sun .. 6 = Sat (omit = daily)
  waitingMinutes: number;
  travelDurationMinutes: number;
  arrivalOffsetMinutes: number; // total mins from 00:00 of travel date for earliest-arrival ranking
  estimatedFareInr?: string;
  suitabilityLabel: string;
  suitabilityReason: string;
  isMostSuitable?: boolean;
}

export interface RoadOption {
  id: string;
  mode: 'INTERCITY_BUS' | 'STATE_BUS' | 'CAB' | 'METRO';
  title: string;
  operatorHint: string;
  departureNote: string;
  durationMinutes: number;
  estimatedFareRange: string;
  suitabilityNote: string;
}

export type EscapeCategory =
  | 'NEXT_TRAIN'
  | 'INTERCITY_BUS'
  | 'STATE_BUS'
  | 'CAB'
  | 'AUTO'
  | 'METRO'
  | 'CITY_BUS'
  | 'E_RICKSHAW'
  | 'WALK_WAIT';

export interface EscapeOption {
  id: string;
  category: EscapeCategory;
  label: string;
  providerHint: string;
  estimatedFareRange: string;
  durationMinutes: number;
  distanceKm: number;
  confidence: 'High' | 'Medium' | 'Low';
  badges: ('FASTEST' | 'CHEAPEST' | 'SAFEST')[];
  recommendedAction: string;
}

export interface PublicPickupSnapshot {
  shareToken: string;
  connectingStation: string;
  journeyDate: string;
  trainANumberOrName: string;
  trainARunningStatus: TrainLeg['runningStatus'];
  trainADelayMinutes: number | null;
  predictedArrivalA: string;
  scheduledArrivalA: string;
  trainAPlatform: string;
  trainBNumberOrName: string;
  trainBToStation: string;
  expectedDepartureB: string;
  trainBPlatform: string;
  riskState: ConnectionStatus;
  lastKnownStatus: Exclude<ConnectionStatus, 'UNCERTAIN'> | null;
  latestUpdateTime: string;
  dataAgeLabel: string;
  isSimulated: boolean;
  readOnly: true;
}

export interface SimulationKeyframe {
  minuteOffset: number;
  trainADelay: number;
  trainBDelay: number;
  dataAgeMinutes: number;
  dataUnavailable?: boolean;
  platformA?: string;
  footbridgeMinutes?: number;
  noteKey: string;
}

export interface SimulationScenario {
  id: string;
  title: string;
  subtitle: string;
  keyframes: SimulationKeyframe[];
}

export interface AppSettings {
  language: Language;
  theme?: 'light' | 'dark' | 'night';
  defaultTransferProfile: TransferProfileId;
  defaultWinterBufferMinutes: number;
  defaultSafetyMarginMinutes: number;
  defaultPlatformWalkMinutes: number;
  defaultFootbridgeMinutes: number;
  inAppAlerts: boolean;
  emailAlerts: boolean;
  emailAddress: string;
}
