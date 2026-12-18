import { dbGet, TABLES } from '../shared/dynamoClient';
import { ApiGatewayEvent, jsonResponse } from './httpHelpers';

const STATION_COORDS: Record<string, [number, number]> = {
  NDLS: [77.2219, 28.6429],
  DLI: [77.2277, 28.6613],
  CDG: [76.8217, 30.7016],
  AGC: [77.9903, 27.1579],
  ET: [77.7689, 22.6119],
  BPL: [77.4126, 23.2681],
  CNB: [80.3511, 26.4539],
  JBP: [79.9501, 23.1657],
};

async function fetchRoadRoute(
  fromStation: string,
  toStation: string
): Promise<{ distanceKm: number; durationMin: number; source: string }> {
  const from = STATION_COORDS[fromStation.toUpperCase()];
  const to = STATION_COORDS[toStation.toUpperCase()];
  const orsKey = process.env.ORS_API_KEY;

  if (from && to && orsKey) {
    try {
      const url = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${encodeURIComponent(orsKey)}&start=${from[0]},${from[1]}&end=${to[0]},${to[1]}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        const json: any = await res.json();
        const summary = json?.features?.[0]?.properties?.summary;
        if (summary?.distance && summary?.duration) {
          return {
            distanceKm: Math.round(summary.distance / 1000),
            durationMin: Math.round(summary.duration / 60),
            source: 'OPENROUTESERVICE',
          };
        }
      }
    } catch {
      // Fallback below
    }
  }

  // Fallback estimate if station coords or ORS key not available
  return { distanceKm: 45, durationMin: 60, source: 'ESTIMATED_DISTANCE' };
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

  const isNight = new Date().getHours() >= 22 || new Date().getHours() <= 5;
  const nightMultiplier = isNight ? 1.25 : 1.0;

  const route = await fetchRoadRoute(trip.station, trip.dest);
  const cabRule = (await dbGet<Record<string, any>>(TABLES.FARE_RULES, {
    city_mode: `${trip.station}#CAB`,
  })) ?? { base: 80, per_km: 14, min_fare: 150 };

  const cabBaseEst = Math.max(
    Number(cabRule.min_fare ?? 150),
    Math.round((Number(cabRule.base ?? 80) + Number(cabRule.per_km ?? 14) * route.distanceKm) * nightMultiplier)
  );
  const busEstLow = Math.max(40, Math.round(route.distanceKm * 1.6));
  const busEstHigh = Math.max(70, Math.round(route.distanceKm * 2.4));

  const options = [
    {
      mode: 'CAB',
      label: `App Cab / Taxi (${route.distanceKm} km)`,
      estimated_fare_inr: `${Math.round(cabBaseEst * 0.9)}-${Math.round(cabBaseEst * 1.15)}`,
      estimated_time_min: route.durationMin,
      tag: trip.profile === 'ELDERLY' || trip.profile === 'LUGGAGE' ? 'SAFEST' : 'FASTEST',
      is_estimated: true,
      route_source: route.source,
      steps: [
        `Exit ${trip.station} main gate`,
        `Book Uber/Ola/Rapido (~${route.distanceKm} km) to ${trip.dest}`,
      ],
    },
    {
      mode: 'BUS',
      label: 'Intercity / State Bus',
      estimated_fare_inr: `${busEstLow}-${busEstHigh}`,
      estimated_time_min: Math.round(route.durationMin * 1.4),
      tag: 'CHEAPEST',
      is_estimated: true,
      route_source: route.source,
      steps: [
        'Walk 6 min to nearest auto stand',
        `Take state bus toward ${trip.dest}`,
      ],
    },
    {
      mode: 'WAIT',
      label: 'Station Waiting Room / Retiring Room',
      estimated_fare_inr: '0-50',
      estimated_time_min: 120,
      tag: isNight ? 'NIGHT_SAFE' : 'BUDGET',
      is_estimated: true,
      steps: [
        'Wait at Platform 1 AC/Non-AC waiting hall',
        'Board next morning train from Plan B',
      ],
    },
  ];

  return jsonResponse(200, {
    trip_id: tripId,
    station: trip.station,
    dest: trip.dest,
    distance_km: route.distanceKm,
    route_source: route.source,
    is_night_mode: isNight,
    refund_window_hours: trip.ticket_type === 'LINKED' ? 3 : 0,
    options,
  });
}
