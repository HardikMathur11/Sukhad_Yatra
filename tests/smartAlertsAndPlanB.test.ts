import { describe, expect, it } from 'vitest';
import {
  buildPlanBForJourney,
  MOCK_MONITORED_JOURNEY,
} from '../src/data/railwayReference';
import { formatBilingualExplanation } from '../src/i18n/translations';
import {
  buildSmartAlert,
  shouldEmitStatusChangeAlert,
} from '../src/services/alertService';
import { ConnectionJourney } from '../src/types/fogMode';
import { evaluateConnection } from '../src/utils/connectionEngine';

describe('Smart Alert experience & deduplication', () => {
  it('builds a Smart Alert containing state, reason, decision deadline, latest update time, and next action', () => {
    const riskyJourney: ConnectionJourney = {
      ...MOCK_MONITORED_JOURNEY,
      trainA: {
        ...MOCK_MONITORED_JOURNEY.trainA,
        expectedDelayMinutes: 15,
      },
    };
    const evaluation = evaluateConnection(riskyJourney);
    const alert = buildSmartAlert(riskyJourney, evaluation, {
      prevStatus: 'SAFE',
      lang: 'en',
      source: 'MOCK_LOCAL',
    });

    expect(alert.status).toBe('RISKY');
    expect(alert.previousStatus).toBe('SAFE');
    expect(alert.decisionDeadline).toBe(evaluation.decisionDeadline);
    expect(alert.latestTrainUpdateTime).toBeTruthy();
    expect(alert.reason).toContain('RISKY');
    expect(alert.reason).toContain(evaluation.decisionDeadline);
    expect(alert.nextAction).toBeTruthy();
  });

  it('suppresses duplicate alerts for repeated identical states', () => {
    const evalRes = evaluateConnection(MOCK_MONITORED_JOURNEY);
    const firstAlert = buildSmartAlert(MOCK_MONITORED_JOURNEY, evalRes, {
      prevStatus: 'SAFE',
    });

    expect(
      shouldEmitStatusChangeAlert(
        MOCK_MONITORED_JOURNEY.id,
        firstAlert.status,
        [firstAlert],
        firstAlert.status
      )
    ).toBe(false);

    expect(
      shouldEmitStatusChangeAlert(
        MOCK_MONITORED_JOURNEY.id,
        firstAlert.status,
        [firstAlert]
      )
    ).toBe(false);

    expect(
      shouldEmitStatusChangeAlert(
        MOCK_MONITORED_JOURNEY.id,
        'MISSED',
        [firstAlert],
        firstAlert.status
      )
    ).toBe(true);
  });
});

describe('Plan B filtering & earliest-arrival ranking', () => {
  it('excludes cancelled trains and trains departing before arrival + transfer time, and ranks by earliest destination arrival', () => {
    // Friday 2026-12-18 (day = 5): Bi-weekly Tue/Sat Duronto 22210 does NOT run on Friday.
    // Train A arrives 16:35, transfer = 40m -> earliest ready departure is 17:15.
    // 12472 departs 16:40 -> excluded (too early)
    // 12926 departs 17:40 -> excluded (CANCELLED)
    // 12954 departs 17:25, arrives 09:45 next day -> ranked #1
    // 12904 departs 18:10 (+15m delay = 18:25), arrives 13:25 next day -> ranked #2
    // 12908 departs 21:30 (+10m delay = 21:40), arrives 15:40 next day -> ranked #3
    const fridayJourney: ConnectionJourney = {
      ...MOCK_MONITORED_JOURNEY,
      journeyDate: '2026-12-18',
    };
    const { availableTrains, cancelledTrains } = buildPlanBForJourney(
      fridayJourney,
      '16:35',
      40
    );

    expect(cancelledTrains.map((t) => t.trainNumber)).toContain('12926');
    expect(availableTrains.map((t) => t.trainNumber)).toEqual(['12954', '12904', '12908']);
    expect(availableTrains[0].isMostSuitable).toBe(true);
    expect(availableTrains[0].cancellationStatus).toBe('NOT_CANCELLED');
    expect(availableTrains[1].expectedDelayMinutes).toBe(15);
    expect(
      availableTrains[0].arrivalOffsetMinutes < availableTrains[1].arrivalOffsetMinutes
    ).toBe(true);
  });

  it('includes day-specific trains only on operating dates', () => {
    // Saturday 2026-12-19 (day = 6): 22210 runs on Tue & Sat
    const saturdayJourney: ConnectionJourney = {
      ...MOCK_MONITORED_JOURNEY,
      journeyDate: '2026-12-19',
    };
    const { availableTrains } = buildPlanBForJourney(saturdayJourney, '16:35', 40);
    expect(availableTrains.map((t) => t.trainNumber)).toContain('22210');
  });

  it('returns an empty list when no qualifying train exists after arrival + transfer time', () => {
    const lateJourney: ConnectionJourney = {
      ...MOCK_MONITORED_JOURNEY,
      journeyDate: '2026-12-18',
    };
    const { availableTrains } = buildPlanBForJourney(lateJourney, '23:10', 40);
    expect(availableTrains).toEqual([]);
  });
});

describe('English & Hindi state explanations', () => {
  it('provides clear English and Hindi explanations for all 4 connection states', () => {
    const states = [
      { delayA: 0, ageMins: 2, expectedStatus: 'SAFE' as const },
      { delayA: 15, ageMins: 2, expectedStatus: 'RISKY' as const },
      { delayA: 45, ageMins: 2, expectedStatus: 'MISSED' as const },
      { delayA: 15, ageMins: 22, expectedStatus: 'UNCERTAIN' as const },
    ];

    for (const scenario of states) {
      const iso = new Date(Date.now() - scenario.ageMins * 60000).toISOString();
      const j: ConnectionJourney = {
        ...MOCK_MONITORED_JOURNEY,
        trainA: {
          ...MOCK_MONITORED_JOURNEY.trainA,
          expectedDelayMinutes: scenario.delayA,
          lastUpdated: iso,
        },
        trainB: {
          ...MOCK_MONITORED_JOURNEY.trainB,
          lastUpdated: iso,
        },
        lastUpdatedMinutesAgo: scenario.ageMins,
        lastUpdatedAtIso: iso,
      };
      const ev = evaluateConnection(j);
      expect(ev.status).toBe(scenario.expectedStatus);

      const enCopy = formatBilingualExplanation('en', ev, j);
      const hiCopy = formatBilingualExplanation('hi', ev, j);

      expect(enCopy.headline.length).toBeGreaterThan(5);
      expect(enCopy.detail.length).toBeGreaterThan(15);
      expect(hiCopy.headline.length).toBeGreaterThan(5);
      expect(hiCopy.detail.length).toBeGreaterThan(15);
      expect(hiCopy.detail).not.toBe(enCopy.detail);
    }
  });
});
