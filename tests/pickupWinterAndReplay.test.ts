import { describe, expect, it } from 'vitest';
import {
  ADMIN_REPLAY_SCENARIOS,
  MOCK_MONITORED_JOURNEY,
} from '../src/data/railwayReference';
import {
  fetchPublicPickupByToken,
  toPublicPickupSnapshot,
} from '../src/services/pickupApiService';
import { ConnectionJourney, ConnectionStatus } from '../src/types/fogMode';
import {
  evaluateConnection,
  generateShareToken,
  isPeakWinterMonth,
} from '../src/utils/connectionEngine';

describe('Family Pickup Mode — tokens, privacy sanitization & mock API', () => {
  it('generates unique non-empty random share tokens', () => {
    const tokens = new Set(Array.from({ length: 20 }, () => generateShareToken()));
    expect(tokens.size).toBe(20);
    for (const token of tokens) {
      expect(token.startsWith('fm-')).toBe(true);
      expect(token.length).toBeGreaterThanOrEqual(10);
    }
  });

  it('strips email and PNR fields from public pickup snapshots and enforces readOnly', () => {
    const privateJourney: ConnectionJourney = {
      ...MOCK_MONITORED_JOURNEY,
      emailAddress: 'secret.traveller@example.com',
      pnrA: '1234567890',
      pnrB: '9876543210',
    };

    const snapshot = toPublicPickupSnapshot(privateJourney);
    const serialized = JSON.stringify(snapshot);

    expect(snapshot.readOnly).toBe(true);
    expect(snapshot.connectingStation).toBe('New Delhi (NDLS)');
    expect(snapshot.predictedArrivalA).toBeTruthy();
    expect(snapshot.riskState).toBe('RISKY');
    expect(snapshot.latestUpdateTime).toBeTruthy();
    expect(serialized).not.toContain('secret.traveller@example.com');
    expect(serialized).not.toContain('1234567890');
    expect(serialized).not.toContain('9876543210');
    expect('emailAddress' in snapshot).toBe(false);
    expect('pnrA' in snapshot).toBe(false);
    expect('pnrB' in snapshot).toBe(false);
  });

  it('resolves valid share tokens via mock API and returns 404 for unknown tokens', async () => {
    const found = await fetchPublicPickupByToken(
      MOCK_MONITORED_JOURNEY.shareToken,
      [MOCK_MONITORED_JOURNEY]
    );
    expect(found.status).toBe(200);
    if (found.status === 200) {
      expect(found.data.shareToken).toBe(MOCK_MONITORED_JOURNEY.shareToken);
      expect(found.data.readOnly).toBe(true);
    }

    const missing = await fetchPublicPickupByToken('non-existent-token', []);
    expect(missing.status).toBe(404);
  });
});

describe('Winter Buffer — 20m default & 30m Dec/Jan optional margin', () => {
  it('identifies December and January as peak winter fog months', () => {
    expect(isPeakWinterMonth('2026-12-18')).toBe(true);
    expect(isPeakWinterMonth('2027-01-05')).toBe(true);
    expect(isPeakWinterMonth('2026-07-15')).toBe(false);
  });

  it('applies 20m default margin, 30m Dec/Jan margin, and optional disable in connectionEngine', () => {
    const base: ConnectionJourney = {
      ...MOCK_MONITORED_JOURNEY,
      trainA: {
        ...MOCK_MONITORED_JOURNEY.trainA,
        expectedDelayMinutes: 0,
      },
      transferMinutes: 15,
      winterBufferMinutes: 20,
      winterBufferEnabled: true,
      safetyMarginMinutes: 0,
      platformWalkMinutes: 0,
      footbridgeMinutes: 0,
    };

    const withDefault20 = evaluateConnection(base);
    expect(withDefault20.requiredTransferTotalMinutes).toBe(35);
    expect(withDefault20.availableSlackMinutes).toBe(30); // 65 - 35 = 30 (SAFE)

    const withPeak30 = evaluateConnection({
      ...base,
      winterBufferMinutes: 30,
    });
    expect(withPeak30.requiredTransferTotalMinutes).toBe(45);
    expect(withPeak30.availableSlackMinutes).toBe(20); // 65 - 45 = 20 (SAFE boundary)

    const withDisabled = evaluateConnection({
      ...base,
      winterBufferEnabled: false,
    });
    expect(withDisabled.requiredTransferTotalMinutes).toBe(15);
    expect(withDisabled.availableSlackMinutes).toBe(50);
  });
});

describe('Admin Fog Replay Simulator — 5 scenarios & all 4 risk states', () => {
  it('provides 5 demo scenarios that collectively cover SAFE, RISKY, MISSED, and UNCERTAIN', () => {
    expect(ADMIN_REPLAY_SCENARIOS).toHaveLength(5);

    const observedStates = new Set<ConnectionStatus>();
    const nowMs = Date.now();

    for (const scenario of ADMIN_REPLAY_SCENARIOS) {
      for (const frame of scenario.keyframes) {
        const frameIso = new Date(nowMs - frame.dataAgeMinutes * 60000).toISOString();
        const simulated: ConnectionJourney = {
          ...MOCK_MONITORED_JOURNEY,
          trainA: {
            ...MOCK_MONITORED_JOURNEY.trainA,
            expectedDelayMinutes: frame.trainADelay,
            lastUpdated: frameIso,
          },
          trainB: {
            ...MOCK_MONITORED_JOURNEY.trainB,
            expectedDelayMinutes: frame.trainBDelay,
            lastUpdated: frameIso,
          },
          lastUpdatedMinutesAgo: frame.dataAgeMinutes,
          lastUpdatedAtIso: frameIso,
          dataSource: 'SIMULATED',
        };
        observedStates.add(evaluateConnection(simulated, nowMs).status);
      }
    }

    expect(observedStates.has('SAFE')).toBe(true);
    expect(observedStates.has('RISKY')).toBe(true);
    expect(observedStates.has('MISSED')).toBe(true);
    expect(observedStates.has('UNCERTAIN')).toBe(true);
  });
});
