import { SageMakerRuntimeClient, InvokeEndpointCommand } from '@aws-sdk/client-sagemaker-runtime';
import { dbGet, dbPut, TABLES } from '../shared/dynamoClient';
import { formatMinutesToHHMM } from '../shared/connectionLogic';
import { fetchTrainStatus } from '../shared/railRadarAdapter';
import { ApiGatewayEvent, jsonResponse } from './httpHelpers';

const sagemaker = new SageMakerRuntimeClient({
  region: process.env.AWS_REGION || 'ap-south-1',
});

const MOCK_ALTERNATIVES = [
  { trainNo: '12011', name: 'Kalka Shatabdi', depMin: 460, arrMin: 665, days: [0, 1, 2, 3, 4, 5, 6] },
  { trainNo: '12045', name: 'Chandigarh Shatabdi', depMin: 550, arrMin: 725, days: [0, 1, 2, 3, 4, 5, 6] },
  { trainNo: '14095', name: 'Himalayan Queen', depMin: 340, arrMin: 580, days: [0, 1, 2, 3, 4, 5, 6] },
  { trainNo: '22455', name: 'Sainagar Shirdi Superfast', depMin: 620, arrMin: 830, days: [1, 3, 5] },
];

const STATION_NAME_TO_CODE: Record<string, string> = {
  'NEW DELHI': 'NDLS',
  'DELHI JN': 'DLI',
  'DELHI': 'DLI',
  'JODHPUR JN': 'JU',
  'INDORE JN': 'INDB',
  'INDORE': 'INDB',
  'CHANDIGARH': 'CDG',
  'AGRA CANTT': 'AGC',
  'BHOPAL JN': 'BPL',
  'ITARSI JN': 'ET',
  'KANPUR CENTRAL': 'CNB',
  'JABALPUR': 'JBP',
  'VARANASI CITY': 'BCY',
  'VARANASI JN': 'BSB',
  'MUMBAI CENTRAL': 'MMCT',
};

function toStationCode(input: string): string {
  const paren = input.match(/\(([A-Z0-9]{2,6})\)/i);
  if (paren) return paren[1].toUpperCase();
  const upper = input.trim().toUpperCase();
  if (STATION_NAME_TO_CODE[upper]) return STATION_NAME_TO_CODE[upper];
  return upper;
}

function parseHHMMToMin(hhmm?: string): number | null {
  if (!hhmm || !hhmm.includes(':')) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

async function fetchTimetableTrains(
  station: string,
  dest: string,
  date: string
): Promise<Array<{ trainNo: string; name: string; depMin: number; arrMin: number; days: number[] }> | null> {
  const fromCode = toStationCode(station);
  const toCode = toStationCode(dest);
  const cacheKey = `${fromCode}#${toCode}`;
  const cached = await dbGet<{ station_dest: string; trains: any[]; fetched_at: number }>(
    TABLES.TIMETABLE,
    { station_dest: cacheKey }
  );

  const nowSec = Math.floor(Date.now() / 1000);
  if (cached && Array.isArray(cached.trains) && nowSec - (cached.fetched_at || 0) < 86400) {
    return cached.trains;
  }

  const apiKey = process.env.RAILRADAR_API_KEY;
  if (!apiKey || process.env.DATA_ADAPTER_MODE === 'SIMULATED') return null;

  try {
    const baseUrl = (process.env.RAILRADAR_BASE_URL || 'https://api.railradar.in/v1').replace(/\/$/, '');
    const url = `${baseUrl}/trains/between/${encodeURIComponent(fromCode)}/${encodeURIComponent(toCode)}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const json: any = await res.json();
    const list = Array.isArray(json?.data?.trains)
      ? json.data.trains
      : Array.isArray(json?.data)
        ? json.data
        : [];
    if (list.length === 0) return null;

    const dayMap: Record<string, number> = {
      sun: 0,
      mon: 1,
      tue: 2,
      wed: 3,
      thu: 4,
      fri: 5,
      sat: 6,
    };

    const normalized = list
      .map((item: any) => {
        const trainObj = item.train ?? item;
        const fromObj = item.from ?? item;
        const toObj = item.to ?? item;
        const depStr = fromObj.departure ?? item.departureTime ?? item.departure;
        const arrStr = toObj.arrival ?? item.arrivalTime ?? item.arrival;
        const depMin = parseHHMMToMin(depStr);
        const arrMin = parseHHMMToMin(arrStr);
        if (depMin === null || arrMin === null) return null;

        const runDaysArr: number[] = Array.isArray(trainObj.runDays)
          ? trainObj.runDays
              .map((d: string) => dayMap[String(d).toLowerCase().slice(0, 3)])
              .filter((n: number) => Number.isInteger(n))
          : [0, 1, 2, 3, 4, 5, 6];

        return {
          trainNo: String(trainObj.number ?? trainObj.trainNumber ?? ''),
          name: String(trainObj.name ?? trainObj.trainName ?? ''),
          type: String(trainObj.type ?? 'Express'),
          distanceKm: Number(item.distance ?? 0),
          haltsCount: Number(item.totalHaltsBetween ?? 0),
          depMin,
          arrMin: arrMin < depMin ? arrMin + 1440 : arrMin,
          durationMin: Number(item.duration ?? (arrMin < depMin ? arrMin + 1440 - depMin : arrMin - depMin)),
          days: runDaysArr.length > 0 ? runDaysArr : [0, 1, 2, 3, 4, 5, 6],
        };
      })
      .filter(Boolean);

    if (normalized.length > 0) {
      await dbPut(
        TABLES.TIMETABLE,
        { station_dest: cacheKey, trains: normalized, fetched_at: nowSec },
        ['station_dest']
      );
      return normalized;
    }
  } catch {
    // Fall back to static list
  }
  return null;
}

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
  const earliestDepMin =
    Number(trip.aArrMin ?? 450) + statusA.delayMinutes + Number(trip.transfer_min ?? 15);
  const travelDay = new Date(trip.date).getDay();

  const liveTimetable = await fetchTimetableTrains(trip.station, trip.dest, trip.date);
  const sourceList = liveTimetable ?? MOCK_ALTERNATIVES;

  const normalizedEarliest = earliestDepMin % 1440;
  const sameDayTrains = sourceList.filter(
    (t) => t.depMin >= normalizedEarliest && t.days.includes(travelDay)
  );
  // If no train departs later the same day, include next-day early morning trains (+1440m)
  const nextDay = (travelDay + 1) % 7;
  const nextDayTrains =
    sameDayTrains.length > 0
      ? []
      : sourceList
          .filter((t) => t.days.includes(nextDay))
          .map((t) => ({ ...t, depMin: t.depMin + 1440, arrMin: t.arrMin + 1440, nextDay: true }));

  const matchingTrains = [...sameDayTrains, ...nextDayTrains];

  const candidates = await Promise.all(
    matchingTrains.map(async (t: any) => {
      const st = await fetchTrainStatus(t.trainNo, trip.date);
      const waitMin = Math.max(0, t.depMin - normalizedEarliest);
      const durMin = t.durationMin ?? Math.max(60, t.arrMin - t.depMin);
      return {
        train_number: t.trainNo,
        name: t.name,
        train_type: t.type || 'Express',
        distance_km: t.distanceKm || 0,
        halts_count: t.haltsCount || 0,
        scheduled_dep: formatMinutesToHHMM(t.depMin),
        scheduled_arr: formatMinutesToHHMM(t.arrMin),
        next_day: Boolean(t.nextDay),
        waiting_minutes: waitMin,
        duration_minutes: durMin,
        arrival_offset_minutes: t.arrMin - normalizedEarliest,
        delay_minutes: st.delayMinutes,
        platform: st.platform || 'TBD',
        last_station: st.lastStation || 'Scheduled',
        cancelled: st.cancelled,
        source: liveTimetable ? 'TIMETABLE_LIVE' : 'TIMETABLE_FALLBACK',
      };
    })
  );

  const ranked = candidates
    .filter((c) => !c.cancelled)
    .sort((a, b) => a.arrival_offset_minutes - b.arrival_offset_minutes);

  const best = ranked[0];
  let aiExplanationEn = best
    ? `Best Plan B: Board ${best.train_number} ${best.name} departing at ${best.scheduled_dep} (arrives ${best.scheduled_arr}${best.delay_minutes > 0 ? `, currently ${best.delay_minutes} min late` : ', on time'}).`
    : `No direct train departs after ${formatMinutesToHHMM(earliestDepMin)} today. Check Escape Plan for cab, bus, or waiting-room options.`;

  let aiExplanationHi = best
    ? `सबसे अच्छा प्लान B: ट्रेन ${best.train_number} (${best.name}) ${best.scheduled_dep} बजे निकलती है और ${best.scheduled_arr} बजे पहुंचेगी${best.delay_minutes > 0 ? ` (अभी ${best.delay_minutes} मिनट देरी से)` : ' (समय पर)'}।`
    : `${formatMinutesToHHMM(earliestDepMin)} के बाद आज कोई सीधी ट्रेन उपलब्ध नहीं है। कैब, बस या वेटिंग रूम के लिए Escape Plan देखें।`;

  const endpointName = process.env.SAGEMAKER_ENDPOINT_NAME;
  let aiSource = 'PLAIN_LANGUAGE_ENGINE';
  if (endpointName) {
    try {
      const prompt = `Explain this Indian Railways Plan B in 2 short, simple sentences for a passenger at ${trip.station} going to ${trip.dest}. Earliest catchable departure: ${formatMinutesToHHMM(earliestDepMin)}. Top train: ${best ? `${best.train_number} ${best.name} dep ${best.scheduled_dep} arr ${best.scheduled_arr} delay ${best.delay_minutes}m` : 'None'}.`;
      const res = await sagemaker.send(
        new InvokeEndpointCommand({
          EndpointName: endpointName,
          ContentType: 'application/json',
          Body: new TextEncoder().encode(JSON.stringify({ inputs: prompt })),
        })
      );
      if (res.Body) {
        const parsed: any = JSON.parse(new TextDecoder().decode(res.Body));
        const generated = Array.isArray(parsed)
          ? parsed[0]?.generated_text
          : parsed?.generated_text ?? parsed?.summary;
        if (typeof generated === 'string' && generated.trim()) {
          aiExplanationEn = generated.trim();
          aiSource = `SAGEMAKER:${endpointName}`;
        }
      }
    } catch {
      // Keep deterministic plain-language explanation
    }
  }

  return jsonResponse(200, {
    trip_id: tripId,
    earliest_departure: formatMinutesToHHMM(earliestDepMin),
    timetable_source: liveTimetable ? 'RAILRADAR_TIMETABLE' : 'FALLBACK_TIMETABLE',
    ai_explanation: {
      en: aiExplanationEn,
      hi: aiExplanationHi,
      source: aiSource,
    },
    alternatives: ranked,
  });
}
