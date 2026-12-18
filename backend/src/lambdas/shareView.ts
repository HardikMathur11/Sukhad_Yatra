import { dbScan, TABLES } from '../shared/dynamoClient';
import { evaluateConnectionState, formatMinutesToHHMM } from '../shared/connectionLogic';
import { fetchTrainStatus } from '../shared/railRadarAdapter';
import { ApiGatewayEvent, jsonResponse } from './httpHelpers';

export async function handler(event: ApiGatewayEvent) {
  const token = event.pathParameters?.token;
  if (!token) {
    return jsonResponse(400, { error: 'Missing share token' });
  }

  const trips = await dbScan<Record<string, any>>(TABLES.TRIPS);
  const trip = trips.find((t) => t.share_token === token);
  if (!trip) {
    return jsonResponse(404, { error: 'Share link not found' });
  }

  const statusA = await fetchTrainStatus(trip.trainA, trip.date, trip.trip_id);
  const evalRes = evaluateConnectionState({
    aArrMin: Number(trip.aArrMin ?? 450),
    aDelayMin: statusA.delayMinutes,
    bDepMin: Number(trip.bDepMin ?? 505),
    bDelayMin: 0,
    transferMin: Number(trip.transfer_min ?? 15),
    safeMarginMin: Number(trip.safe_margin ?? 20),
    lastUpdatedIso: statusA.lastUpdatedIso,
    lastKnownState: trip.state,
  });

  // Strictly read-only: never expose email, PNR, or personal identifiers
  return jsonResponse(200, {
    read_only: true,
    share_token: token,
    station: trip.station,
    dest: trip.dest,
    date: trip.date,
    trainA: trip.trainA,
    trainB: trip.trainB,
    state: evalRes.state,
    predicted_arrival_a: formatMinutesToHHMM(Number(trip.aArrMin ?? 450) + statusA.delayMinutes),
    platform_a: statusA.platform,
    data_age_min: evalRes.dataAgeMin,
    is_simulated: statusA.source === 'SIMULATED',
  });
}
