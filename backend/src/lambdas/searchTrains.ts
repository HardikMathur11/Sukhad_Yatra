import { dbGet, dbPut, TABLES } from '../shared/dynamoClient';
import { fetchRailRadarJson, getRailRadarKeys } from '../shared/railRadarAdapter';
import { ApiGatewayEvent, jsonResponse } from './httpHelpers';

const STATION_NAME_TO_CODE: Record<string, string> = {
  'NEW DELHI': 'NDLS',
  'DELHI JN': 'DLI',
  'DELHI': 'DLI',
  'CHANDIGARH': 'CDG',
  'AGRA CANTT': 'AGC',
  'JODHPUR JN': 'JU',
  'JODHPUR': 'JU',
  'JAIPUR JN': 'JP',
  'JAIPUR': 'JP',
  'INDORE JN': 'INDB',
  'INDORE': 'INDB',
  'ITARSI JN': 'ET',
  'BHOPAL JN': 'BPL',
  'BHOPAL': 'BPL',
  'JABALPUR': 'JBP',
  'KANPUR CENTRAL': 'CNB',
  'VARANASI JN': 'BSB',
  'MUMBAI CENTRAL': 'MMCT',
  'HOWRAH JN': 'HWH',
  'LUCKNOW NR': 'LKO',
};

function toCode(input: string): string {
  const m = input.match(/\(([A-Z0-9]{2,6})\)/i);
  if (m) return m[1].toUpperCase();
  const up = input.trim().toUpperCase();
  return STATION_NAME_TO_CODE[up] || up;
}

export async function handler(event: ApiGatewayEvent) {
  const rawFrom = String(event.pathParameters?.from || event.queryStringParameters?.from || '').trim();
  const rawTo = String(event.pathParameters?.to || event.queryStringParameters?.to || '').trim();

  if (!rawFrom || !rawTo) {
    return jsonResponse(400, { error: 'from and to station codes are required' });
  }

  const fromCode = toCode(rawFrom);
  const toStationCode = toCode(rawTo);
  const cacheKey = `${fromCode}#${toStationCode}`;
  const nowSec = Math.floor(Date.now() / 1000);

  // 1. Check 24-hour DynamoDB Timetable cache (0 API calls)
  const cached = await dbGet<{
    station_dest: string;
    trains_rich?: any[];
    fetched_at?: number;
  }>(TABLES.TIMETABLE, { station_dest: cacheKey });

  if (cached && Array.isArray(cached.trains_rich) && nowSec - (cached.fetched_at || 0) < 86400) {
    return jsonResponse(200, {
      from: fromCode,
      to: toStationCode,
      source: 'DYNAMODB_CACHE',
      count: cached.trains_rich.length,
      trains: cached.trains_rich,
    });
  }

  // 2. Call RailRadar once (with 6-key automatic fallback)
  let trains: any[] = [];
  if (getRailRadarKeys().length > 0 && process.env.DATA_ADAPTER_MODE !== 'SIMULATED') {
    const json = await fetchRailRadarJson(
      `/trains/between/${encodeURIComponent(fromCode)}/${encodeURIComponent(toStationCode)}`
    );
    const list = Array.isArray(json?.data?.trains)
      ? json.data.trains
      : Array.isArray(json?.data)
        ? json.data
        : [];

    trains = list.map((item: any) => {
      const tr = item.train ?? item;
      const f = item.from ?? item;
      const t = item.to ?? item;
      return {
        number: String(tr.number ?? tr.trainNumber ?? ''),
        name: String(tr.name ?? tr.trainName ?? ''),
        type: String(tr.type ?? 'Express'),
        fromCode: String(f.code ?? fromCode),
        fromName: String(f.name ?? fromCode),
        toCode: String(t.code ?? toStationCode),
        toName: String(t.name ?? toStationCode),
        departure: String(f.departure ?? ''),
        arrival: String(t.arrival ?? ''),
        durationMin: Number(item.duration ?? 0),
        distanceKm: Number(item.distance ?? 0),
        halts: Number(item.totalHaltsBetween ?? 0),
        runDays: Array.isArray(tr.runDays) ? tr.runDays : ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
        classes: Array.isArray(tr.classes) ? tr.classes : ['SL', '3A', '2A'],
      };
    });

    if (trains.length > 0) {
      await dbPut(
        TABLES.TIMETABLE,
        {
          station_dest: cacheKey,
          trains_rich: trains,
          fetched_at: nowSec,
        },
        ['station_dest']
      );
    }
  }

  return jsonResponse(200, {
    from: fromCode,
    to: toStationCode,
    source: trains.length > 0 ? 'RAILRADAR_LIVE' : 'EMPTY',
    count: trains.length,
    trains,
  });
}
