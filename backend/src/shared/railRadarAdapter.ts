import { dbGet, dbPut, TABLES } from './dynamoClient';

export interface NormalizedTrainStatus {
  trainNumber: string;
  journeyDate: string;
  delayMinutes: number;
  lastStation: string;
  platform: string;
  cancelled: boolean;
  lastUpdatedIso: string;
  source: 'RAILRADAR_LIVE' | 'DYNAMODB_CACHE' | 'SIMULATED';
  raw?: unknown;
}

export type SimulationScenario =
  | 'ON_TIME'
  | 'STEADY_DELAY'
  | 'RISKY_30'
  | 'MISSED_55'
  | 'DATA_GAP'
  | 'SUDDEN_JUMP';

const activeSimulations = new Map<string, SimulationScenario>();

export function setSimulationScenario(tripId: string, scenario: SimulationScenario): void {
  activeSimulations.set(tripId, scenario);
}

export function getSimulationScenario(tripId: string): SimulationScenario | undefined {
  return activeSimulations.get(tripId);
}

function buildSimulatedStatus(
  trainNumber: string,
  journeyDate: string,
  scenario: SimulationScenario
): NormalizedTrainStatus {
  const now = Date.now();
  switch (scenario) {
    case 'ON_TIME':
      return {
        trainNumber,
        journeyDate,
        delayMinutes: 0,
        lastStation: 'Gwalior Jn',
        platform: '2',
        cancelled: false,
        lastUpdatedIso: new Date(now - 2 * 60000).toISOString(),
        source: 'SIMULATED',
      };
    case 'RISKY_30':
    case 'STEADY_DELAY':
      return {
        trainNumber,
        journeyDate,
        delayMinutes: 30,
        lastStation: 'Mathura Jn',
        platform: '4',
        cancelled: false,
        lastUpdatedIso: new Date(now - 2 * 60000).toISOString(),
        source: 'SIMULATED',
      };
    case 'MISSED_55':
      return {
        trainNumber,
        journeyDate,
        delayMinutes: 55,
        lastStation: 'Faridabad',
        platform: '3',
        cancelled: false,
        lastUpdatedIso: new Date(now - 1 * 60000).toISOString(),
        source: 'SIMULATED',
      };
    case 'DATA_GAP':
      return {
        trainNumber,
        journeyDate,
        delayMinutes: 20,
        lastStation: 'Agra Cantt',
        platform: '1',
        cancelled: false,
        lastUpdatedIso: new Date(now - 25 * 60000).toISOString(),
        source: 'SIMULATED',
      };
    case 'SUDDEN_JUMP':
      return {
        trainNumber,
        journeyDate,
        delayMinutes: 0,
        lastStation: 'Tundla Jn',
        platform: '2',
        cancelled: false,
        lastUpdatedIso: new Date(now - 1 * 60000).toISOString(),
        source: 'SIMULATED',
      };
  }
}

export async function fetchTrainStatus(
  trainNumber: string,
  journeyDate: string,
  tripIdOrScenario?: string
): Promise<NormalizedTrainStatus> {
  // 1. Check if trip is running a scripted fog simulation (accepts tripId or explicit scenario name)
  if (tripIdOrScenario) {
    const validScenarios: SimulationScenario[] = [
      'ON_TIME',
      'STEADY_DELAY',
      'RISKY_30',
      'MISSED_55',
      'DATA_GAP',
      'SUDDEN_JUMP',
    ];
    if (validScenarios.includes(tripIdOrScenario as SimulationScenario)) {
      return buildSimulatedStatus(trainNumber, journeyDate, tripIdOrScenario as SimulationScenario);
    }
    const sim = activeSimulations.get(tripIdOrScenario);
    if (sim) {
      return buildSimulatedStatus(trainNumber, journeyDate, sim);
    }
  }

  const cacheKey = `${trainNumber}#${journeyDate}`;
  const nowSec = Math.floor(Date.now() / 1000);

  // 2. Check DynamoDB TrainStatus cache (3-minute freshness to preserve free API quota)
  const cached = await dbGet<NormalizedTrainStatus & { train_date: string; ttl: number }>(
    TABLES.TRAIN_STATUS,
    { train_date: cacheKey }
  );
  if (cached && cached.ttl > nowSec) {
    return { ...cached, source: 'DYNAMODB_CACHE' };
  }

  // 3. Call RailRadar Live API
  const apiKey = process.env.RAILRADAR_API_KEY;
  const baseUrl = (process.env.RAILRADAR_BASE_URL || 'https://api.railradar.in/v1').replace(
    /\/$/,
    ''
  );

  if (apiKey && process.env.DATA_ADAPTER_MODE !== 'SIMULATED') {
    try {
      const url = `${baseUrl}/trains/${encodeURIComponent(trainNumber)}/live?journeyDate=${encodeURIComponent(journeyDate)}`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(8000),
      });

      if (response.ok) {
        const json: any = await response.json();
        const data = json?.data ?? json;
        const delayMinutes = Number(
          data?.delayMinutes ?? data?.delay ?? data?.lateByMinutes ?? 0
        );
        const normalized: NormalizedTrainStatus = {
          trainNumber,
          journeyDate,
          delayMinutes: Number.isFinite(delayMinutes) ? delayMinutes : 0,
          lastStation: String(
            data?.currentLocation?.stationName ?? data?.currentStationName ?? data?.lastStation ?? 'En route'
          ),
          platform: String(data?.currentLocation?.platform ?? data?.platform ?? data?.expectedPlatform ?? 'TBD'),
          cancelled: Boolean(data?.cancelled ?? data?.isCancelled ?? false),
          // If RailRadar confirms the train hasn't started yet (not-started), treat the check as fresh now
          lastUpdatedIso:
            data?.status === 'not-started'
              ? new Date().toISOString()
              : (data?.lastUpdatedAt ?? data?.lastUpdated ?? new Date().toISOString()),
          source: 'RAILRADAR_LIVE',
          raw: data,
        };

        await dbPut(
          TABLES.TRAIN_STATUS,
          {
            train_date: cacheKey,
            ...normalized,
            ttl: nowSec + 180,
          },
          ['train_date']
        );

        return normalized;
      }
    } catch {
      // Fall through to safe fallback if RailRadar is unreachable or rate-limited
    }
  }

  // 4. Fallback if API key is missing or live call failed
  return buildSimulatedStatus(trainNumber, journeyDate, 'ON_TIME');
}
