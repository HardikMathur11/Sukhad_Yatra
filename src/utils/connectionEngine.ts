import {
  ConnectionEvaluation,
  ConnectionJourney,
  ConnectionStatus,
  DataFreshnessState,
  Language,
  ProtectionState,
  TransferProfileId,
} from '../types/fogMode';
import { UI_TRANSLATIONS } from '../i18n/translations';

export const TRANSFER_PROFILE_MINUTES: Record<Exclude<TransferProfileId, 'custom'>, number> = {
  fast: 10,
  normal: 15,
  luggage: 20,
  elderly: 25,
  wheelchair: 30,
};

export const STALE_DATA_THRESHOLD_MINUTES = 15;
export const SAFE_SLACK_THRESHOLD_MINUTES = 20;

export function parseTimeToMinutes(hhmm: string): number {
  const parts = hhmm.trim().split(':');
  if (parts.length !== 2) return NaN;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (
    !Number.isInteger(h) ||
    !Number.isInteger(m) ||
    h < 0 ||
    h > 23 ||
    m < 0 ||
    m > 59
  ) {
    return NaN;
  }
  return h * 60 + m;
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes)) return '--:--';
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function isLateNightHour(hhmm: string): boolean {
  const mins = parseTimeToMinutes(hhmm);
  if (Number.isNaN(mins)) return false;
  const hour = Math.floor((mins % 1440) / 60);
  return hour >= 22 || hour < 5;
}

function extractStationCode(station: string): string | null {
  const match = station.match(/\(([A-Za-z0-9]{2,6})\)/);
  return match ? match[1].toUpperCase() : null;
}

/**
 * Validates that Train A and Train B meet at the same connecting station.
 * Matches exact normalized station names or matching station codes (e.g. "NDLS" and "New Delhi (NDLS)").
 */
export function stationsMatch(stationA: string, stationB: string): boolean {
  const normA = stationA.trim().toLowerCase().replace(/\s+/g, ' ');
  const normB = stationB.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normA || !normB) return false;
  if (normA === normB) return true;

  const codeA = extractStationCode(stationA);
  const codeB = extractStationCode(stationB);
  if (codeA && codeB) return codeA === codeB;
  if (codeA && normB === codeA.toLowerCase()) return true;
  if (codeB && normA === codeB.toLowerCase()) return true;

  return false;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function generateShareToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `fm-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  const partA = Math.random().toString(36).slice(2, 8);
  const partB = Date.now().toString(36).slice(-4);
  return `fm-${partA}${partB}`;
}

/**
 * Returns true if the given YYYY-MM-DD date (or current date) falls in December or January.
 */
export function isPeakWinterMonth(dateStr?: string): boolean {
  if (dateStr) {
    const match = dateStr.match(/^\d{4}-(\d{2})-\d{2}$/);
    if (match) {
      const month = Number(match[1]);
      return month === 12 || month === 1;
    }
  }
  const m = new Date().getMonth() + 1;
  return m === 12 || m === 1;
}

export function parseDelayMinutes(
  value: number | null | undefined
): { valid: boolean; minutes: number } {
  if (value === null || value === undefined || typeof value !== 'number' || !Number.isFinite(value)) {
    return { valid: false, minutes: 0 };
  }
  return { valid: true, minutes: Math.max(0, Math.round(value)) };
}

export function computeTimestampAgeMinutes(
  isoTimestamp: string | null | undefined,
  nowMs: number
): number | null {
  if (!isoTimestamp || typeof isoTimestamp !== 'string') return null;
  const parsed = Date.parse(isoTimestamp);
  if (Number.isNaN(parsed)) return null;
  const diffMins = (nowMs - parsed) / 60000;
  return Math.max(0, Math.floor(diffMins));
}

export function formatDataAge(ageMinutes: number | null): string {
  if (ageMinutes === null || !Number.isFinite(ageMinutes)) return 'Timestamp missing';
  if (ageMinutes <= 0) return 'Just now';
  if (ageMinutes < 60) return `${ageMinutes}m ago`;
  const hours = Math.floor(ageMinutes / 60);
  const mins = ageMinutes % 60;
  return mins > 0 ? `${hours}h ${mins}m ago` : `${hours}h ago`;
}

export interface ConnectionRiskInput {
  scheduledArrivalA: string;
  delayA?: number | null;
  scheduledDepartureB: string;
  delayB?: number | null;
  transferTimeMinutes: number;
  lastUpdatedA?: string | null;
  lastUpdatedB?: string | null;
  fallbackAgeMinutes?: number;
  dataUnavailable?: boolean;
  apiError?: string | null;
  trainACancelled?: boolean;
  trainBCancelled?: boolean;
  trainAUnavailable?: boolean;
  trainBUnavailable?: boolean;
  previousKnownStatus?: Exclude<ConnectionStatus, 'UNCERTAIN'> | null;
  nowMs?: number;
}

/**
 * Single authoritative Fog Mode risk calculation utility.
 *
 * Formula:
 *   predictedArrivalA   = scheduledArrivalA + delayA
 *   predictedDepartureB = scheduledDepartureB + delayB
 *   slack               = predictedDepartureB - (predictedArrivalA + transferTime)
 *
 * Rules:
 *   SAFE      : slack >= 20 minutes
 *   RISKY     : 0 <= slack < 20 minutes
 *   MISSED    : slack < 0
 *   UNCERTAIN : handled separately when train data is missing, API fails, or latest reading > 15 minutes old
 */
export function calculateConnectionRisk(input: ConnectionRiskInput): ConnectionEvaluation {
  const nowMs = input.nowMs ?? Date.now();
  const schedArrivalA = parseTimeToMinutes(input.scheduledArrivalA);
  const schedDepartB = parseTimeToMinutes(input.scheduledDepartureB);
  const hasValidTimes = !Number.isNaN(schedArrivalA) && !Number.isNaN(schedDepartB);

  const parsedDelayA = parseDelayMinutes(input.delayA);
  const parsedDelayB = parseDelayMinutes(input.delayB);
  const hasMissingDelay = !parsedDelayA.valid || !parsedDelayB.valid;

  const requiredTransferTotalMinutes = Math.max(0, Math.round(input.transferTimeMinutes || 0));

  // Determine freshness across Train A and Train B lastUpdated timestamps.
  // Explicit `null` or empty string means missing timestamp; `undefined` falls back to fallbackAgeMinutes.
  const hasExplicitLegA = input.lastUpdatedA !== undefined;
  const hasExplicitLegB = input.lastUpdatedB !== undefined;

  let dataAgeMinutes: number | null = null;
  let hasMissingOrInvalidTimestamp = false;

  if (hasExplicitLegA || hasExplicitLegB) {
    const ageA = hasExplicitLegA ? computeTimestampAgeMinutes(input.lastUpdatedA, nowMs) : null;
    const ageB = hasExplicitLegB ? computeTimestampAgeMinutes(input.lastUpdatedB, nowMs) : null;

    if ((hasExplicitLegA && ageA === null) || (hasExplicitLegB && ageB === null)) {
      hasMissingOrInvalidTimestamp = true;
    }

    const validAges = [ageA, ageB].filter((v): v is number => v !== null);
    if (validAges.length > 0) {
      dataAgeMinutes = Math.max(...validAges);
    } else if (typeof input.fallbackAgeMinutes === 'number' && !hasMissingOrInvalidTimestamp) {
      dataAgeMinutes = Math.max(0, Math.round(input.fallbackAgeMinutes));
    }
  } else if (typeof input.fallbackAgeMinutes === 'number' && Number.isFinite(input.fallbackAgeMinutes)) {
    dataAgeMinutes = Math.max(0, Math.round(input.fallbackAgeMinutes));
  } else {
    hasMissingOrInvalidTimestamp = true;
  }

  const isStale = dataAgeMinutes !== null && dataAgeMinutes > STALE_DATA_THRESHOLD_MINUTES;
  const isApiUnavailable =
    Boolean(input.dataUnavailable) ||
    Boolean(input.apiError) ||
    Boolean(input.trainAUnavailable) ||
    Boolean(input.trainBUnavailable);

  // Midnight-crossing normalization:
  // If Train B's clock time is > 6 hours earlier than Train A's clock time (e.g. A=23:30, B=00:45),
  // Train B departs the following calendar day (+1440m).
  let adjustedDepartB = hasValidTimes ? schedDepartB : 0;
  if (hasValidTimes && schedDepartB + 360 < schedArrivalA) {
    adjustedDepartB += 1440;
  }

  const predictedArrivalAMins = hasValidTimes ? schedArrivalA + parsedDelayA.minutes : 0;
  const expectedDepartureBMins = hasValidTimes ? adjustedDepartB + parsedDelayB.minutes : 0;

  const canComputeScheduleMath = hasValidTimes && !hasMissingDelay;
  const availableSlackMinutes = canComputeScheduleMath
    ? expectedDepartureBMins - (predictedArrivalAMins + requiredTransferTotalMinutes)
    : 0;
  const timeRemainingToTrainBMinutes = canComputeScheduleMath
    ? expectedDepartureBMins - predictedArrivalAMins
    : 0;

  const predictedArrivalA =
    hasValidTimes && parsedDelayA.valid ? formatMinutesToHHMM(predictedArrivalAMins) : '--:--';
  const expectedDepartureB =
    hasValidTimes && parsedDelayB.valid ? formatMinutesToHHMM(expectedDepartureBMins) : '--:--';
  const decisionDeadline =
    hasValidTimes && parsedDelayB.valid
      ? formatMinutesToHHMM(expectedDepartureBMins - requiredTransferTotalMinutes)
      : '--:--';

  // Compute underlying risk state whenever schedule & delays are computable
  let computedRiskState: Exclude<ConnectionStatus, 'UNCERTAIN'> | null = null;
  if (input.trainBCancelled || input.trainACancelled) {
    computedRiskState = 'MISSED';
  } else if (canComputeScheduleMath) {
    if (availableSlackMinutes < 0) {
      computedRiskState = 'MISSED';
    } else if (availableSlackMinutes < SAFE_SLACK_THRESHOLD_MINUTES) {
      computedRiskState = 'RISKY';
    } else {
      computedRiskState = 'SAFE';
    }
  }

  const lastKnownStatus = input.previousKnownStatus ?? computedRiskState ?? null;
  const isDataMissingOrUnavailable =
    !hasValidTimes || hasMissingDelay || hasMissingOrInvalidTimestamp || isApiUnavailable;
  const isStaleOrUnavailable = isStale || isDataMissingOrUnavailable;
  const dataAgeLabel = formatDataAge(dataAgeMinutes);

  let freshnessState: DataFreshnessState;
  if (isApiUnavailable) {
    freshnessState = 'UNAVAILABLE';
  } else if (!hasValidTimes || hasMissingDelay || hasMissingOrInvalidTimestamp) {
    freshnessState = 'MISSING';
  } else if (isStale) {
    freshnessState = 'STALE';
  } else {
    freshnessState = 'FRESH';
  }

  let status: ConnectionStatus;
  let reason: string;

  if (input.trainBCancelled) {
    status = 'MISSED';
    reason = 'Onward Train B is marked cancelled. Use Plan B or Escape Plan immediately.';
  } else if (input.trainACancelled) {
    status = 'MISSED';
    reason = 'Arriving Train A is marked cancelled, so you will not reach the junction on this train.';
  } else if (isApiUnavailable) {
    status = 'UNCERTAIN';
    reason = input.apiError
      ? `Train feed unavailable (${input.apiError}). Verify live status at the station before deciding.`
      : 'Train status feed is currently unavailable. Do not rely on unverified timings.';
  } else if (!hasValidTimes) {
    status = 'UNCERTAIN';
    reason = 'Scheduled arrival or departure time is missing or invalid.';
  } else if (hasMissingDelay) {
    const missingLegs = [
      !parsedDelayA.valid ? 'Train A' : null,
      !parsedDelayB.valid ? 'Train B' : null,
    ]
      .filter(Boolean)
      .join(' and ');
    status = 'UNCERTAIN';
    reason = `Delay data for ${missingLegs} is missing. Missing delay values cannot be assumed to be on time.`;
  } else if (hasMissingOrInvalidTimestamp) {
    status = 'UNCERTAIN';
    reason = 'Train lastUpdated timestamp is missing or invalid; freshness cannot be verified.';
  } else if (isStale) {
    status = 'UNCERTAIN';
    reason = `Latest train reading is ${dataAgeLabel} (older than ${STALE_DATA_THRESHOLD_MINUTES} minutes). Stale data is never treated as live.`;
  } else if (availableSlackMinutes < 0) {
    status = 'MISSED';
    reason = `Predicted Train A arrival (${predictedArrivalA}) plus ${requiredTransferTotalMinutes}m transfer exceeds Train B departure (${expectedDepartureB}) by ${Math.abs(availableSlackMinutes)}m.`;
  } else if (availableSlackMinutes < SAFE_SLACK_THRESHOLD_MINUTES) {
    status = 'RISKY';
    reason = `Only ${availableSlackMinutes}m slack remains after ${requiredTransferTotalMinutes}m transfer (below 20m safe threshold). Decide by ${decisionDeadline}.`;
  } else {
    status = 'SAFE';
    reason = `${availableSlackMinutes}m connection slack remains after ${requiredTransferTotalMinutes}m transfer. Latest safe arrival cutoff is ${decisionDeadline}.`;
  }

  let protectionState: ProtectionState;
  if (status === 'MISSED') {
    protectionState = 'ACTION_REQUIRED';
  } else if (status === 'RISKY') {
    protectionState = 'ALTERNATIVES_READY';
  } else if (status === 'UNCERTAIN') {
    protectionState = 'RISK_DETECTED';
  } else {
    protectionState = 'MONITORING_ACTIVE';
  }

  const isNightArrival = isLateNightHour(predictedArrivalA);

  return {
    status,
    lastKnownStatus,
    protectionState,
    freshnessState,
    predictedArrivalA,
    expectedDepartureB,
    decisionDeadline,
    timeRemainingToTrainBMinutes,
    requiredTransferTotalMinutes,
    availableSlackMinutes,
    dataAgeMinutes,
    dataAgeLabel,
    reason,
    isStale,
    isDataMissingOrUnavailable,
    isStaleOrUnavailable,
    isNightArrival,
  };
}

/**
 * Evaluates a ConnectionJourney using the single calculateConnectionRisk utility.
 */
export function evaluateConnection(
  journey: ConnectionJourney,
  nowMs: number = Date.now()
): ConnectionEvaluation {
  const baseTransfer =
    journey.transferProfile === 'custom'
      ? journey.transferMinutes
      : TRANSFER_PROFILE_MINUTES[journey.transferProfile];

  const walkingTotal =
    Math.max(0, journey.platformWalkMinutes) + Math.max(0, journey.footbridgeMinutes);

  const winterMinutes =
    journey.winterBufferEnabled === false
      ? 0
      : Math.max(0, journey.winterBufferMinutes);

  const requiredTransferTotalMinutes =
    Math.max(0, baseTransfer) +
    winterMinutes +
    Math.max(0, journey.safetyMarginMinutes) +
    walkingTotal;

  // Preserve simulated/stored age if leg timestamps aren't explicitly set,
  // or compute age directly from leg lastUpdated timestamps when present.
  const isoFallbackAge = computeTimestampAgeMinutes(journey.lastUpdatedAtIso, nowMs);
  const fallbackAgeMinutes =
    isoFallbackAge !== null
      ? Math.max(isoFallbackAge, Math.max(0, journey.lastUpdatedMinutesAgo ?? 0))
      : journey.lastUpdatedMinutesAgo;

  return calculateConnectionRisk({
    scheduledArrivalA: journey.trainA.scheduledTime,
    delayA: journey.trainA.expectedDelayMinutes,
    scheduledDepartureB: journey.trainB.scheduledTime,
    delayB: journey.trainB.expectedDelayMinutes,
    transferTimeMinutes: requiredTransferTotalMinutes,
    lastUpdatedA: journey.trainA.lastUpdated,
    lastUpdatedB: journey.trainB.lastUpdated,
    fallbackAgeMinutes,
    dataUnavailable: journey.dataUnavailable,
    apiError: journey.apiError,
    trainACancelled: journey.trainA.runningStatus === 'CANCELLED',
    trainBCancelled: journey.trainB.runningStatus === 'CANCELLED',
    trainAUnavailable: journey.trainA.runningStatus === 'UNAVAILABLE',
    trainBUnavailable: journey.trainB.runningStatus === 'UNAVAILABLE',
    previousKnownStatus: journey.lastKnownStatus ?? null,
    nowMs,
  });
}

export function getStatusMeta(status: ConnectionStatus, lang: Language = 'en') {
  const palette: Record<
    ConnectionStatus,
    { color: string; bgSoft: string; borderSoft: string; textColor: string }
  > = {
    SAFE: {
      color: '#16865D',
      bgSoft: 'bg-[#16865D]/10',
      borderSoft: 'border-[#16865D]/30',
      textColor: 'text-[#106646]',
    },
    RISKY: {
      color: '#D98218',
      bgSoft: 'bg-[#D98218]/12',
      borderSoft: 'border-[#D98218]/38',
      textColor: 'text-[#9E5B08]',
    },
    MISSED: {
      color: '#C62828',
      bgSoft: 'bg-[#C62828]/10',
      borderSoft: 'border-[#C62828]/30',
      textColor: 'text-[#9E1C1C]',
    },
    UNCERTAIN: {
      color: '#1B5698',
      bgSoft: 'bg-[#1B5698]/10',
      borderSoft: 'border-[#1B5698]/28',
      textColor: 'text-[#1B5698]',
    },
  };

  const dict = UI_TRANSLATIONS[lang] ?? UI_TRANSLATIONS.en;
  return {
    ...palette[status],
    label: dict.status[status],
  };
}
