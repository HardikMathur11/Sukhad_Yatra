import { ApiGatewayEvent, jsonResponse } from './httpHelpers';

export async function handler(event: ApiGatewayEvent) {
  const trainNumber = String(event.pathParameters?.trainNumber || '').trim();
  if (!trainNumber) {
    return jsonResponse(400, { error: 'trainNumber is required' });
  }

  const apiKey = process.env.RAILRADAR_API_KEY;
  if (!apiKey) {
    return jsonResponse(503, { error: 'RAILRADAR_API_KEY not configured' });
  }

  try {
    const res = await fetch(
      `https://api.railradar.in/v1/trains/${encodeURIComponent(trainNumber)}`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!res.ok) {
      return jsonResponse(res.status, { error: `RailRadar returned ${res.status}` });
    }

    const json: any = await res.json();
    const train = json?.data?.train;
    const route = Array.isArray(json?.data?.route) ? json.data.route : [];
    if (!train) {
      return jsonResponse(404, { error: 'Train not found' });
    }

    const firstStop = route[0];
    const lastStop = route[route.length - 1];

    return jsonResponse(200, {
      trainNumber: String(train.number || trainNumber),
      name: String(train.name || ''),
      type: String(train.type || ''),
      fromCode: String(train.source?.code || firstStop?.station?.code || ''),
      fromName: String(train.source?.name || firstStop?.station?.name || ''),
      toCode: String(train.destination?.code || lastStop?.station?.code || ''),
      toName: String(train.destination?.name || lastStop?.station?.name || ''),
      departureTime: String(firstStop?.departure || ''),
      arrivalTime: String(lastStop?.arrival || ''),
      departurePlatform: String(firstStop?.platform || ''),
      arrivalPlatform: String(lastStop?.platform || ''),
      classes: train.classes || [],
      halts: route
        .filter((r: any) => r.isHalt)
        .map((r: any) => ({
          code: r.station?.code,
          name: r.station?.name,
          arrival: r.arrival,
          departure: r.departure,
          platform: r.platform,
        })),
    });
  } catch (err: any) {
    return jsonResponse(502, { error: err?.message || 'Failed to reach RailRadar' });
  }
}
