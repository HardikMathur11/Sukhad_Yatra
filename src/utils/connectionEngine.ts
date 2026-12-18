import {
  ConnectionEvaluation,
  ConnectionJourney,
  ConnectionStatus,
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

export function parseTimeToMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  if (parts.length < 2) return NaN;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
  return h * 60 + m;
}

export function formatMinutesToHHMM(totalMinutes: number): string {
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

/**
 * Section 10 Exact Formula:
 * Predicted arrival = Scheduled arrival + Train A delay
 * Expected departure = Scheduled departure + Train B delay
 * Available slack = Expected departure - (Predicted arrival + Transfer time + Winter buffer + Safety margin + Walking time)
 *
 * SAFE: 20 minutes or more
 * RISKY: 0 to less than 20 minutes
 * MISSED: Below 0
 * UNCERTAIN: Required data unavailable or stale (> 15 mins old or invalid times)
 */
export function evaluateConnection(journey: ConnectionJourney): ConnectionEvaluation {
  const schedArrivalA = parseTimeToMinutes(journey.trainA.scheduledTime);
  const schedDepartB = parseTimeToMinutes(journey.trainB.scheduledTime);

  const hasValidTimes = !Number.isNaN(schedArrivalA) && !Number.isNaN(schedDepartB);
  const isStaleOrUnavailable =
    !hasValidTimes ||
    journey.dataUnavailable ||
    journey.lastUpdatedMinutesAgo > 15;

  const baseTransfer =
    journey.transferProfile === 'custom'
      ? journey.transferMinutes
      : TRANSFER_PROFILE_MINUTES[journey.transferProfile];

  const walkingTotal =
    Math.max(0, journey.platformWalkMinutes) + Math.max(0, journey.footbridgeMinutes);

  const requiredTransferTotalMinutes =
    Math.max(0, baseTransfer) +
    Math.max(0, journey.winterBufferMinutes) +
    Math.max(0, journey.safetyMarginMinutes) +
    walkingTotal;

  const predictedArrivalAMins = hasValidTimes
    ? schedArrivalA + Math.max(0, journey.trainA.expectedDelayMinutes)
    : 0;

  let adjustedDepartB = hasValidTimes ? schedDepartB : 0;
  if (hasValidTimes && schedDepartB + 120 < schedArrivalA) {
    adjustedDepartB += 1440; // Next-day onward departure
  }

  const expectedDepartureBMins = hasValidTimes
    ? adjustedDepartB + Math.max(0, journey.trainB.expectedDelayMinutes)
    : 0;

  const availableSlackMinutes = hasValidTimes
    ? expectedDepartureBMins - (predictedArrivalAMins + requiredTransferTotalMinutes)
    : 0;

  const timeRemainingToTrainBMinutes = hasValidTimes
    ? expectedDepartureBMins - predictedArrivalAMins
    : 0;

  const predictedArrivalA = hasValidTimes ? formatMinutesToHHMM(predictedArrivalAMins) : '--:--';
  const expectedDepartureB = hasValidTimes ? formatMinutesToHHMM(expectedDepartureBMins) : '--:--';
  const decisionDeadline = hasValidTimes
    ? formatMinutesToHHMM(expectedDepartureBMins - requiredTransferTotalMinutes)
    : '--:--';

  let status: ConnectionStatus;
  if (journey.trainB.runningStatus === 'CANCELLED') {
    status = 'MISSED';
  } else if (isStaleOrUnavailable) {
    status = 'UNCERTAIN';
  } else if (availableSlackMinutes < 0) {
    status = 'MISSED';
  } else if (availableSlackMinutes < 20) {
    status = 'RISKY';
  } else {
    status = 'SAFE';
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
    protectionState,
    predictedArrivalA,
    expectedDepartureB,
    decisionDeadline,
    timeRemainingToTrainBMinutes,
    requiredTransferTotalMinutes,
    availableSlackMinutes,
    isStaleOrUnavailable,
    isNightArrival,
  };
}

export function getStatusMeta(status: ConnectionStatus, lang: Language = 'en') {
  const palette: Record<
    ConnectionStatus,
    { color: string; bgSoft: string; borderSoft: string; textColor: string }
  > = {
    SAFE: {
      color: '#1D8A4E',
      bgSoft: 'bg-[#1D8A4E]/10',
      borderSoft: 'border-[#1D8A4E]/30',
      textColor: 'text-[#166E3E]',
    },
    RISKY: {
      color: '#D97706',
      bgSoft: 'bg-[#FEF3C7]',
      borderSoft: 'border-[#F59E0B]/45',
      textColor: 'text-[#B45309]',
    },
    MISSED: {
      color: '#D93829',
      bgSoft: 'bg-[#D93829]/10',
      borderSoft: 'border-[#D93829]/35',
      textColor: 'text-[#B8281B]',
    },
    UNCERTAIN: {
      color: '#64748B',
      bgSoft: 'bg-[#64748B]/12',
      borderSoft: 'border-[#64748B]/30',
      textColor: 'text-[#475569]',
    },
  };

  const dict = UI_TRANSLATIONS[lang] ?? UI_TRANSLATIONS.en;
  return {
    ...palette[status],
    label: dict.status[status],
  };
}
