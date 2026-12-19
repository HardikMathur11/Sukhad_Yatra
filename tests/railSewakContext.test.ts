import { describe, expect, it } from 'vitest';
import { MOCK_MONITORED_JOURNEY } from '../src/data/railwayReference';
import { buildRailSewakContext } from '../src/services/railSewakService';

describe('Rail Sewak context grounding', () => {
  it('returns null activeJourney when no journeys exist', () => {
    const ctx = buildRailSewakContext([], null, '/');
    expect(ctx.activeJourney).toBeNull();
    expect(ctx.totalJourneysCount).toBe(0);
    expect(ctx.currentRoute).toBe('/');
  });

  it('includes evaluated slack, freshness, and risk reason for active journey', () => {
    const ctx = buildRailSewakContext([MOCK_MONITORED_JOURNEY], MOCK_MONITORED_JOURNEY.id, '/protection');
    expect(ctx.activeJourney).not.toBeNull();
    expect(ctx.activeJourney?.connectingStation).toBe('New Delhi (NDLS)');
    expect(ctx.activeJourney?.evaluation.status).toBe('RISKY');
    expect(ctx.activeJourney?.evaluation.freshnessState).toBe('FRESH');
    expect(ctx.activeJourney?.evaluation.availableSlackMinutes).toBe(10);
    expect(ctx.savedJourneysSummary).toHaveLength(1);
    expect(ctx.savedJourneysSummary?.[0]?.status).toBe('RISKY');
  });
});
