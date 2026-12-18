import { describe, expect, it } from 'vitest';
import { ConnectionJourney } from '../src/types/fogMode';
import {
  calculateConnectionRisk,
  evaluateConnection,
  formatDataAge,
  STALE_DATA_THRESHOLD_MINUTES,
} from '../src/utils/connectionEngine';

const NOW_MS = Date.parse('2026-12-18T10:00:00.000Z');
const minsAgoIso = (mins: number) => new Date(NOW_MS - mins * 60000).toISOString();

function makeJourney(overrides: Partial<ConnectionJourney> = {}): ConnectionJourney {
  return {
    id: 'test-journey-1',
    label: 'Bhopal Jn (BPL) → New Delhi (NDLS) → Mumbai Central (MMCT)',
    journeyDate: '2026-12-18',
    trainA: {
      trainNumberOrName: '12002 Bhopal Shatabdi',
      fromStation: 'Bhopal Jn (BPL)',
      toStation: 'New Delhi (NDLS)',
      scheduledTime: '15:50',
      expectedDelayMinutes: 0,
      lastUpdated: minsAgoIso(2),
      platform: 'Platform 1',
      runningStatus: 'ON_TIME',
    },
    trainB: {
      trainNumberOrName: '12952 Mumbai Tejas Rajdhani',
      fromStation: 'New Delhi (NDLS)',
      toStation: 'Mumbai Central (MMCT)',
      scheduledTime: '16:55',
      expectedDelayMinutes: 0,
      lastUpdated: minsAgoIso(2),
      platform: 'Platform 3',
      runningStatus: 'ON_TIME',
    },
    connectingStation: 'New Delhi (NDLS)',
    transferProfile: 'normal',
    transferMinutes: 15,
    winterBufferMinutes: 0,
    safetyMarginMinutes: 0,
    platformWalkMinutes: 0,
    footbridgeMinutes: 0,
    inAppAlerts: true,
    emailAlerts: false,
    emailAddress: 'traveller@example.com',
    ticketRelationship: 'SEPARATE',
    dataSource: 'SCHEDULED',
    dataUnavailable: false,
    apiError: null,
    lastUpdatedMinutesAgo: 2,
    lastUpdatedAtIso: minsAgoIso(2),
    shareToken: 'test-token',
    protectionActive: true,
    createdAt: minsAgoIso(10),
    ...overrides,
  };
}

describe('calculateConnectionRisk — core states & boundary conditions', () => {
  it('classifies SAFE when slack is >= 20 minutes (exact boundary slack = 20)', () => {
    // 15:50 + 30m = 16:20; 16:55 - (16:20 + 15m) = 20m slack; deadline = 16:40
    const res = calculateConnectionRisk({
      scheduledArrivalA: '15:50',
      delayA: 30,
      scheduledDepartureB: '16:55',
      delayB: 0,
      transferTimeMinutes: 15,
      lastUpdatedA: minsAgoIso(2),
      lastUpdatedB: minsAgoIso(1),
      nowMs: NOW_MS,
    });

    expect(res.status).toBe('SAFE');
    expect(res.availableSlackMinutes).toBe(20);
    expect(res.predictedArrivalA).toBe('16:20');
    expect(res.expectedDepartureB).toBe('16:55');
    expect(res.decisionDeadline).toBe('16:40');
    expect(res.reason).toContain('20m connection slack');
  });

  it('classifies RISKY at upper boundary slack = 19 minutes', () => {
    // 15:50 + 31m = 16:21; 16:55 - (16:21 + 15m) = 19m slack
    const res = calculateConnectionRisk({
      scheduledArrivalA: '15:50',
      delayA: 31,
      scheduledDepartureB: '16:55',
      delayB: 0,
      transferTimeMinutes: 15,
      lastUpdatedA: minsAgoIso(3),
      lastUpdatedB: minsAgoIso(3),
      nowMs: NOW_MS,
    });

    expect(res.status).toBe('RISKY');
    expect(res.availableSlackMinutes).toBe(19);
    expect(res.reason).toContain('19m slack remains');
  });

  it('classifies RISKY at lower boundary slack = 0 minutes', () => {
    // 15:50 + 50m = 16:40; 16:55 - (16:40 + 15m) = 0m slack
    const res = calculateConnectionRisk({
      scheduledArrivalA: '15:50',
      delayA: 50,
      scheduledDepartureB: '16:55',
      delayB: 0,
      transferTimeMinutes: 15,
      lastUpdatedA: minsAgoIso(1),
      lastUpdatedB: minsAgoIso(1),
      nowMs: NOW_MS,
    });

    expect(res.status).toBe('RISKY');
    expect(res.availableSlackMinutes).toBe(0);
  });

  it('classifies MISSED when slack is below 0 (exact boundary slack = -1)', () => {
    // 15:50 + 51m = 16:41; 16:55 - (16:41 + 15m) = -1m slack
    const res = calculateConnectionRisk({
      scheduledArrivalA: '15:50',
      delayA: 51,
      scheduledDepartureB: '16:55',
      delayB: 0,
      transferTimeMinutes: 15,
      lastUpdatedA: minsAgoIso(1),
      lastUpdatedB: minsAgoIso(1),
      nowMs: NOW_MS,
    });

    expect(res.status).toBe('MISSED');
    expect(res.availableSlackMinutes).toBe(-1);
    expect(res.reason).toContain('exceeds Train B departure');
  });

  it('accounts for Train B delay restoring connection slack and shifting decision deadline', () => {
    // A: 15:50 + 45m = 16:35; B: 16:55 + 20m = 17:15; transfer 15m -> slack = 25m (SAFE), deadline = 17:00
    const res = calculateConnectionRisk({
      scheduledArrivalA: '15:50',
      delayA: 45,
      scheduledDepartureB: '16:55',
      delayB: 20,
      transferTimeMinutes: 15,
      lastUpdatedA: minsAgoIso(2),
      lastUpdatedB: minsAgoIso(2),
      nowMs: NOW_MS,
    });

    expect(res.status).toBe('SAFE');
    expect(res.availableSlackMinutes).toBe(25);
    expect(res.expectedDepartureB).toBe('17:15');
    expect(res.decisionDeadline).toBe('17:00');
  });

  it('recalculates immediately when transfer time changes', () => {
    const base = {
      scheduledArrivalA: '15:50',
      delayA: 25, // arrives 16:15
      scheduledDepartureB: '16:55', // departs 16:55 -> 40m raw gap
      delayB: 0,
      lastUpdatedA: minsAgoIso(1),
      lastUpdatedB: minsAgoIso(1),
      nowMs: NOW_MS,
    };

    expect(calculateConnectionRisk({ ...base, transferTimeMinutes: 10 }).status).toBe('SAFE'); // 30m slack
    expect(calculateConnectionRisk({ ...base, transferTimeMinutes: 25 }).status).toBe('RISKY'); // 15m slack
    expect(calculateConnectionRisk({ ...base, transferTimeMinutes: 45 }).status).toBe('MISSED'); // -5m slack
  });
});

describe('Midnight-crossing connections', () => {
  it('handles Train A arriving before midnight and Train B departing after midnight', () => {
    // A: 23:30 + 0m = 23:30; B: 00:35 + 0m = 00:35 next day (65m gap); transfer 20m -> 45m slack (SAFE)
    const res = calculateConnectionRisk({
      scheduledArrivalA: '23:30',
      delayA: 0,
      scheduledDepartureB: '00:35',
      delayB: 0,
      transferTimeMinutes: 20,
      lastUpdatedA: minsAgoIso(2),
      lastUpdatedB: minsAgoIso(2),
      nowMs: NOW_MS,
    });

    expect(res.status).toBe('SAFE');
    expect(res.availableSlackMinutes).toBe(45);
    expect(res.predictedArrivalA).toBe('23:30');
    expect(res.expectedDepartureB).toBe('00:35');
    expect(res.decisionDeadline).toBe('00:15');
  });

  it('handles Train A delay pushing arrival across midnight before Train B departure', () => {
    // A: 23:30 + 45m = 00:15; B: 00:40; transfer 15m -> slack = 10m (RISKY), deadline = 00:25
    const res = calculateConnectionRisk({
      scheduledArrivalA: '23:30',
      delayA: 45,
      scheduledDepartureB: '00:40',
      delayB: 0,
      transferTimeMinutes: 15,
      lastUpdatedA: minsAgoIso(2),
      lastUpdatedB: minsAgoIso(2),
      nowMs: NOW_MS,
    });

    expect(res.status).toBe('RISKY');
    expect(res.predictedArrivalA).toBe('00:15');
    expect(res.availableSlackMinutes).toBe(10);
    expect(res.decisionDeadline).toBe('00:25');
  });

  it('evaluates full ConnectionJourney crossing midnight via evaluateConnection', () => {
    const journey = makeJourney({
      trainA: {
        trainNumberOrName: '12417 Prayagraj Express',
        fromStation: 'Prayagraj Jn (PRYJ)',
        toStation: 'New Delhi (NDLS)',
        scheduledTime: '23:45',
        expectedDelayMinutes: 40, // 00:25
        lastUpdated: minsAgoIso(1),
        platform: 'Platform 5',
        runningStatus: 'DELAYED',
      },
      trainB: {
        trainNumberOrName: '12015 Ajmer Shatabdi',
        fromStation: 'New Delhi (NDLS)',
        toStation: 'Jaipur Jn (JP)',
        scheduledTime: '00:30',
        expectedDelayMinutes: 0,
        lastUpdated: minsAgoIso(1),
        platform: 'Platform 1',
        runningStatus: 'ON_TIME',
      },
      transferMinutes: 15,
    });

    const res = evaluateConnection(journey, NOW_MS);
    expect(res.status).toBe('MISSED');
    expect(res.predictedArrivalA).toBe('00:25');
    expect(res.availableSlackMinutes).toBe(-10);
  });
});

describe('Honest Uncertainty & Data Freshness', () => {
  it('treats data aged exactly 15 minutes as fresh, and > 15 minutes as UNCERTAIN', () => {
    const freshAt15 = calculateConnectionRisk({
      scheduledArrivalA: '15:50',
      delayA: 0,
      scheduledDepartureB: '16:55',
      delayB: 0,
      transferTimeMinutes: 15,
      lastUpdatedA: minsAgoIso(STALE_DATA_THRESHOLD_MINUTES),
      lastUpdatedB: minsAgoIso(2),
      nowMs: NOW_MS,
    });
    expect(freshAt15.status).toBe('SAFE');
    expect(freshAt15.isStale).toBe(false);
    expect(freshAt15.freshnessState).toBe('FRESH');

    const staleAt16 = calculateConnectionRisk({
      scheduledArrivalA: '15:50',
      delayA: 0,
      scheduledDepartureB: '16:55',
      delayB: 0,
      transferTimeMinutes: 15,
      lastUpdatedA: minsAgoIso(16),
      lastUpdatedB: minsAgoIso(2),
      nowMs: NOW_MS,
    });
    expect(staleAt16.status).toBe('UNCERTAIN');
    expect(staleAt16.isStale).toBe(true);
    expect(staleAt16.freshnessState).toBe('STALE');
    expect(staleAt16.dataAgeMinutes).toBe(16);
    expect(staleAt16.dataAgeLabel).toBe('16m ago');
    expect(staleAt16.lastKnownStatus).toBe('SAFE');
  });

  it('preserves last known risk state when stale data was RISKY or MISSED', () => {
    const staleRisky = calculateConnectionRisk({
      scheduledArrivalA: '15:50',
      delayA: 35, // 16:25 + 15m = 16:40 -> 15m slack (RISKY)
      scheduledDepartureB: '16:55',
      delayB: 0,
      transferTimeMinutes: 15,
      lastUpdatedA: minsAgoIso(24),
      lastUpdatedB: minsAgoIso(5),
      nowMs: NOW_MS,
    });

    expect(staleRisky.status).toBe('UNCERTAIN');
    expect(staleRisky.lastKnownStatus).toBe('RISKY');
    expect(staleRisky.reason).toContain('older than 15 minutes');
  });

  it('handles missing delay values safely without NaN and returns UNCERTAIN', () => {
    const missingDelayA = calculateConnectionRisk({
      scheduledArrivalA: '15:50',
      delayA: null,
      scheduledDepartureB: '16:55',
      delayB: 0,
      transferTimeMinutes: 15,
      lastUpdatedA: minsAgoIso(1),
      lastUpdatedB: minsAgoIso(1),
      previousKnownStatus: 'SAFE',
      nowMs: NOW_MS,
    });

    expect(missingDelayA.status).toBe('UNCERTAIN');
    expect(missingDelayA.freshnessState).toBe('MISSING');
    expect(missingDelayA.predictedArrivalA).toBe('--:--');
    expect(Number.isNaN(missingDelayA.availableSlackMinutes)).toBe(false);
    expect(missingDelayA.lastKnownStatus).toBe('SAFE');
    expect(missingDelayA.reason).toContain('Delay data for Train A is missing');
  });

  it('returns UNCERTAIN when lastUpdated timestamp is missing', () => {
    const missingTs = calculateConnectionRisk({
      scheduledArrivalA: '15:50',
      delayA: 0,
      scheduledDepartureB: '16:55',
      delayB: 0,
      transferTimeMinutes: 15,
      lastUpdatedA: null,
      lastUpdatedB: minsAgoIso(1),
      nowMs: NOW_MS,
    });

    expect(missingTs.status).toBe('UNCERTAIN');
    expect(missingTs.freshnessState).toBe('MISSING');
    expect(missingTs.reason).toContain('lastUpdated timestamp is missing');
  });

  it('shows clear unavailable status when the train API fails', () => {
    const journey = makeJourney({
      dataUnavailable: true,
      apiError: 'NTES status timeout (503)',
      lastKnownStatus: 'RISKY',
    });

    const res = evaluateConnection(journey, NOW_MS);
    expect(res.status).toBe('UNCERTAIN');
    expect(res.freshnessState).toBe('UNAVAILABLE');
    expect(res.isDataMissingOrUnavailable).toBe(true);
    expect(res.lastKnownStatus).toBe('RISKY');
    expect(res.reason).toContain('NTES status timeout (503)');
  });

  it('formats data age labels clearly', () => {
    expect(formatDataAge(null)).toBe('Timestamp missing');
    expect(formatDataAge(0)).toBe('Just now');
    expect(formatDataAge(14)).toBe('14m ago');
    expect(formatDataAge(75)).toBe('1h 15m ago');
  });
});
