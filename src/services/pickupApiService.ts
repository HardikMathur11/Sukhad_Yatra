import { MOCK_MONITORED_JOURNEY } from '../data/railwayReference';
import { formatLatestTrainUpdateTime } from './alertService';
import { ConnectionJourney, PublicPickupSnapshot } from '../types/fogMode';
import { evaluateConnection } from '../utils/connectionEngine';

const PUBLIC_SHARES_STORAGE_KEY = 'fog_mode_public_shares_v1';

/**
 * Strips all private traveller fields (emailAddress, pnrA, pnrB, personal identifiers)
 * and builds a strictly read-only public pickup payload.
 */
export function toPublicPickupSnapshot(
  journey: ConnectionJourney,
  nowMs: number = Date.now()
): PublicPickupSnapshot {
  const evalRes = evaluateConnection(journey, nowMs);

  return {
    shareToken: journey.shareToken,
    connectingStation: journey.connectingStation,
    journeyDate: journey.journeyDate,
    trainANumberOrName: journey.trainA.trainNumberOrName,
    trainARunningStatus: journey.trainA.runningStatus,
    trainADelayMinutes: journey.trainA.expectedDelayMinutes ?? null,
    predictedArrivalA: evalRes.predictedArrivalA,
    scheduledArrivalA: journey.trainA.scheduledTime,
    trainAPlatform: journey.trainA.platform,
    trainBNumberOrName: journey.trainB.trainNumberOrName,
    trainBToStation: journey.trainB.toStation,
    expectedDepartureB: evalRes.expectedDepartureB,
    trainBPlatform: journey.trainB.platform,
    riskState: evalRes.status,
    lastKnownStatus: evalRes.lastKnownStatus,
    latestUpdateTime: formatLatestTrainUpdateTime(journey, evalRes),
    dataAgeLabel: evalRes.dataAgeLabel,
    isSimulated: journey.dataSource === 'SIMULATED',
    readOnly: true,
  };
}

function readPublicShareRegistry(): Record<string, PublicPickupSnapshot> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(PUBLIC_SHARES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, PublicPickupSnapshot>) : {};
  } catch {
    return {};
  }
}

export function publishPublicPickupSnapshot(journey: ConnectionJourney): PublicPickupSnapshot {
  const snapshot = toPublicPickupSnapshot(journey);
  if (typeof window !== 'undefined' && window.localStorage && journey.shareToken) {
    try {
      const registry = readPublicShareRegistry();
      registry[journey.shareToken] = snapshot;
      window.localStorage.setItem(PUBLIC_SHARES_STORAGE_KEY, JSON.stringify(registry));
    } catch {
      // Ignore storage quota errors
    }
  }
  return snapshot;
}

/**
 * Mock API fetch for GET /api/shares/:token
 * Never returns email or PNR data. Supports live user trips, published share tokens,
 * and the built-in mock token ("mock-ndls").
 */
export async function fetchPublicPickupByToken(
  token: string,
  localJourneys: ConnectionJourney[] = []
): Promise<{ status: 200; data: PublicPickupSnapshot } | { status: 404; error: string }> {
  // Simulate lightweight network round-trip
  await new Promise((resolve) => setTimeout(resolve, 120));

  const matchedLocal = localJourneys.find((j) => j.shareToken === token);
  if (matchedLocal) {
    return { status: 200, data: publishPublicPickupSnapshot(matchedLocal) };
  }

  const registry = readPublicShareRegistry();
  if (registry[token]) {
    return { status: 200, data: registry[token] };
  }

  if (token === MOCK_MONITORED_JOURNEY.shareToken) {
    return { status: 200, data: toPublicPickupSnapshot(MOCK_MONITORED_JOURNEY) };
  }

  return {
    status: 404,
    error: 'This pickup share link is unavailable or has expired.',
  };
}
