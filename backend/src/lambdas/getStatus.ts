import { dbGet, dbPut, TABLES } from '../shared/dynamoClient';
import { evaluateConnectionState, formatMinutesToHHMM } from '../shared/connectionLogic';
import { fetchTrainStatus } from '../shared/railRadarAdapter';
import { ApiGatewayEvent, jsonResponse } from './httpHelpers';

export async function handler(event: ApiGatewayEvent) {
  const tripId = event.pathParameters?.id;
  if (!tripId) {
    return jsonResponse(400, { error: 'Missing trip id' });
  }

  const trip = await dbGet<Record<string, any>>(TABLES.TRIPS, { trip_id: tripId });
  if (!trip) {
    return jsonResponse(404, { error: 'Trip not found' });
  }

  const statusA = await fetchTrainStatus(trip.trainA, trip.date, trip.simulation_scenario || tripId);
  // Train B runs normally unless explicitly cancelled/delayed in live data (never apply Train A's simulation to Train B)
  const statusB = await fetchTrainStatus(trip.trainB, trip.date);

  const evalRes = evaluateConnectionState({
    aArrMin: Number(trip.aArrMin ?? 450),
    aDelayMin: statusA.delayMinutes,
    bDepMin: Number(trip.bDepMin ?? 505),
    bDelayMin: statusB.delayMinutes,
    transferMin: Number(trip.transfer_min ?? 15),
    safeMarginMin: Number(trip.safe_margin ?? 20),
    lastUpdatedIso: statusA.lastUpdatedIso,
    lastKnownState: trip.state,
    prevDelayMin: trip.prev_delay_a,
  });

  await dbPut(
    TABLES.TRIPS,
    {
      ...trip,
      state: evalRes.state,
      prev_delay_a: statusA.delayMinutes,
      last_checked_at: new Date().toISOString(),
    },
    ['trip_id']
  );

  return jsonResponse(200, {
    trip_id: tripId,
    state: evalRes.state,
    tight: evalRes.tight,
    unverified: evalRes.unverified,
    slack_min: evalRes.slackMin,
    decision_deadline: formatMinutesToHHMM(evalRes.decisionDeadlineMin),
    reason: evalRes.reason,
    data_age_min: evalRes.dataAgeMin,
    suspicious_jump: evalRes.suspiciousJump,
    source: statusA.source,
    trainA: statusA,
    trainB: statusB,
  });
}
