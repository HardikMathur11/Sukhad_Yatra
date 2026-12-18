import { dbDelete, dbGet, dbPut, dbScan, TABLES } from '../shared/dynamoClient';
import { ApiGatewayEvent, jsonResponse, parseBody } from './httpHelpers';

const STATIONS = [
  { code: 'NDLS', name: 'New Delhi', city: 'Delhi' },
  { code: 'DLI', name: 'Delhi Jn', city: 'Delhi' },
  { code: 'DEC', name: 'Delhi Cantt', city: 'Delhi' },
  { code: 'CDG', name: 'Chandigarh', city: 'Chandigarh' },
  { code: 'AGC', name: 'Agra Cantt', city: 'Agra' },
  { code: 'JU', name: 'Jodhpur Jn', city: 'Jodhpur' },
  { code: 'JP', name: 'Jaipur Jn', city: 'Jaipur' },
  { code: 'INDB', name: 'Indore Jn', city: 'Indore' },
  { code: 'ET', name: 'Itarsi Jn', city: 'Itarsi' },
  { code: 'BPL', name: 'Bhopal Jn', city: 'Bhopal' },
  { code: 'JBP', name: 'Jabalpur', city: 'Jabalpur' },
  { code: 'CNB', name: 'Kanpur Central', city: 'Kanpur' },
  { code: 'BSB', name: 'Varanasi Jn', city: 'Varanasi' },
  { code: 'MMCT', name: 'Mumbai Central', city: 'Mumbai' },
];

export async function getStationsHandler(event: ApiGatewayEvent) {
  const q = String(event.queryStringParameters?.q || '').trim().toLowerCase();
  const filtered = q
    ? STATIONS.filter(
        (s) => s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
      )
    : STATIONS;
  return jsonResponse(200, { stations: filtered });
}

export async function patchTripHandler(event: ApiGatewayEvent) {
  const tripId = event.pathParameters?.id;
  if (!tripId) return jsonResponse(400, { error: 'Missing trip id' });
  const trip = await dbGet<Record<string, any>>(TABLES.TRIPS, { trip_id: tripId });
  if (!trip) return jsonResponse(404, { error: 'Trip not found' });

  const body = parseBody(event);
  const updated = {
    ...trip,
    ...(body.transfer_min !== undefined ? { transfer_min: Number(body.transfer_min) } : {}),
    ...(body.safe_margin !== undefined ? { safe_margin: Number(body.safe_margin) } : {}),
    ...(body.profile !== undefined ? { profile: String(body.profile) } : {}),
    ...(body.muted !== undefined ? { muted: Boolean(body.muted) } : {}),
  };
  await dbPut(TABLES.TRIPS, updated, ['trip_id']);
  return jsonResponse(200, { trip: updated });
}

export async function deleteTripHandler(event: ApiGatewayEvent) {
  const tripId = event.pathParameters?.id;
  if (!tripId) return jsonResponse(400, { error: 'Missing trip id' });
  await dbDelete(TABLES.TRIPS, { trip_id: tripId });
  return jsonResponse(200, { deleted: true, trip_id: tripId });
}

export async function getAlertsHandler(event: ApiGatewayEvent) {
  const tripId = event.queryStringParameters?.trip_id;
  const all = await dbScan<Record<string, any>>(TABLES.ALERT_LOG);
  const filtered = tripId ? all.filter((a) => a.trip_id === tripId) : all;
  filtered.sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));
  return jsonResponse(200, { alerts: filtered });
}

export async function markAlertReadHandler(event: ApiGatewayEvent) {
  const tripId = event.pathParameters?.id;
  const body = parseBody(event);
  const timestamp = String(body.timestamp || '');
  if (!tripId || !timestamp) {
    return jsonResponse(400, { error: 'trip id and timestamp are required' });
  }
  const item = await dbGet<Record<string, any>>(TABLES.ALERT_LOG, {
    trip_id: tripId,
    timestamp,
  });
  if (!item) return jsonResponse(404, { error: 'Alert not found' });
  await dbPut(TABLES.ALERT_LOG, { ...item, read: true }, ['trip_id', 'timestamp']);
  return jsonResponse(200, { read: true });
}

export async function seedDemoTripsHandler() {
  const today = new Date().toISOString().slice(0, 10);
  const demo = {
    trip_id: 'demo_riya_ndls',
    trainA: '12002',
    trainB: '12011',
    station: 'NDLS',
    dest: 'CDG',
    date: today,
    aArrMin: 450,
    bDepMin: 505,
    transfer_min: 15,
    safe_margin: 20,
    profile: 'NORMAL',
    ticket_type: 'SEPARATE',
    share_token: 'demo_riya_share',
    state: 'SAFE',
    created_at: new Date().toISOString(),
  };
  await dbPut(TABLES.TRIPS, demo, ['trip_id']);
  return jsonResponse(201, { seeded: 1, trip: demo });
}
