import { GoogleGenAI } from '@google/genai';
import { fetchRailRadarJson, getRailRadarKeys } from '../shared/railRadarAdapter';
import { ApiGatewayEvent, jsonResponse, parseBody } from './httpHelpers';

const CITY_OR_STATION_CODES: Record<string, string> = {
  'new delhi': 'NDLS',
  delhi: 'NDLS',
  ndls: 'NDLS',
  'old delhi': 'DLI',
  dli: 'DLI',
  hazrat: 'NZM',
  nizamuddin: 'NZM',
  nzm: 'NZM',
  chandigarh: 'CDG',
  cdg: 'CDG',
  agra: 'AGC',
  'agra cantt': 'AGC',
  agc: 'AGC',
  jaipur: 'JP',
  jp: 'JP',
  jodhpur: 'JU',
  ju: 'JU',
  bhopal: 'BPL',
  bpl: 'BPL',
  itarsi: 'ET',
  et: 'ET',
  kanpur: 'CNB',
  cnb: 'CNB',
  varanasi: 'BSB',
  bsb: 'BSB',
  lucknow: 'LKO',
  lko: 'LKO',
  indore: 'INDB',
  indb: 'INDB',
  jabalpur: 'JBP',
  jbp: 'JBP',
  mumbai: 'MMCT',
  mmct: 'MMCT',
  csmt: 'CSMT',
  pune: 'PUNE',
  patna: 'PNBE',
  pnbe: 'PNBE',
  howrah: 'HWH',
  kolkata: 'HWH',
  hwh: 'HWH',
  ahmedabad: 'ADI',
  adi: 'ADI',
  bengaluru: 'SBC',
  bangalore: 'SBC',
  sbc: 'SBC',
  chennai: 'MAS',
  mas: 'MAS',
  hyderabad: 'SC',
  secunderabad: 'SC',
  sc: 'SC',
  amritsar: 'ASR',
  asr: 'ASR',
  dehradun: 'DDN',
  ddn: 'DDN',
  haridwar: 'HW',
  hw: 'HW',
  mathura: 'MTJ',
  mtj: 'MTJ',
  jhansi: 'VGLJ',
  gwalior: 'GWL',
  gwl: 'GWL',
  udaipur: 'UDZ',
  udz: 'UDZ',
};

function resolveStationCode(input: string): string | null {
  const trimmed = input.trim();
  const parenMatch = trimmed.match(/\(([A-Z]{2,5})\)/i);
  if (parenMatch) return parenMatch[1].toUpperCase();
  if (/^[A-Z]{2,5}$/i.test(trimmed)) return trimmed.toUpperCase();

  const lower = trimmed.toLowerCase();
  for (const [key, code] of Object.entries(CITY_OR_STATION_CODES)) {
    if (lower.includes(key)) return code;
  }
  return null;
}

function getConfiguredProvider():
  | { kind: 'groq'; apiKey: string }
  | { kind: 'gemini'; apiKey: string }
  | { kind: 'openai'; apiKey: string }
  | null {
  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  if (groqKey && groqKey !== 'YOUR_GROQ_API_KEY' && groqKey !== 'MY_GROQ_API_KEY') {
    return { kind: 'groq', apiKey: groqKey };
  }
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (geminiKey && geminiKey !== 'MY_GEMINI_API_KEY') {
    return { kind: 'gemini', apiKey: geminiKey };
  }
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  if (openaiKey && openaiKey !== 'MY_OPENAI_API_KEY') {
    return { kind: 'openai', apiKey: openaiKey };
  }
  return null;
}

function extractJsonObject(rawText: string): any | null {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export interface LocationTripOption {
  kind: 'CHEAP' | 'FAST';
  title: string;
  modeBadge: string;
  estimatedCostInr: string;
  estimatedDuration: string;
  summary: string;
  connectingStation: string;
  recommendedTransferMins: number;
  trainA: {
    trainNumber: string;
    trainName: string;
    fromStation: string;
    toStation: string;
    scheduledArrival: string;
    platform: string;
  };
  trainB: {
    trainNumber: string;
    trainName: string;
    fromStation: string;
    toStation: string;
    scheduledDeparture: string;
    platform: string;
  };
}

function sanitizeOption(raw: any, kind: 'CHEAP' | 'FAST', fromLoc: string, toLoc: string): LocationTripOption {
  const a = raw?.trainA ?? {};
  const b = raw?.trainB ?? {};
  const junction = String(raw?.connectingStation || a?.toStation || b?.fromStation || 'New Delhi (NDLS)');
  return {
    kind,
    title: String(
      raw?.title || (kind === 'CHEAP' ? 'Budget Connecting Route' : 'Fastest Express Connection')
    ),
    modeBadge: String(raw?.modeBadge || (kind === 'CHEAP' ? 'Sleeper / 3E · Budget' : 'Superfast / Vande Bharat')),
    estimatedCostInr: String(raw?.estimatedCostInr || 'Check IRCTC fare'),
    estimatedDuration: String(raw?.estimatedDuration || 'Varies by train'),
    summary: String(
      raw?.summary ||
        (kind === 'CHEAP'
          ? 'Lower ticket cost using Superfast / Mail Express legs with safe interchange cushion.'
          : 'Minimizes total travel and interchange wait using premium high-priority trains.')
    ),
    connectingStation: junction,
    recommendedTransferMins: Math.max(10, Math.min(45, Number(raw?.recommendedTransferMins ?? 20))),
    trainA: {
      trainNumber: String(a.trainNumber || ''),
      trainName: String(a.trainName || 'First Train'),
      fromStation: String(a.fromStation || fromLoc),
      toStation: String(a.toStation || junction),
      scheduledArrival: /^\d{2}:\d{2}$/.test(String(a.scheduledArrival || ''))
        ? String(a.scheduledArrival)
        : '14:30',
      platform: String(a.platform || 'Platform 1'),
    },
    trainB: {
      trainNumber: String(b.trainNumber || ''),
      trainName: String(b.trainName || 'Connecting Train'),
      fromStation: String(b.fromStation || junction),
      toStation: String(b.toStation || toLoc),
      scheduledDeparture: /^\d{2}:\d{2}$/.test(String(b.scheduledDeparture || ''))
        ? String(b.scheduledDeparture)
        : '15:45',
      platform: String(b.platform || 'Platform 3'),
    },
  };
}

export async function handler(event: ApiGatewayEvent) {
  const provider = getConfiguredProvider();
  if (!provider) {
    return jsonResponse(503, {
      error: 'AI_NOT_CONFIGURED',
      message: 'GROQ_API_KEY is not configured on the backend server.',
    });
  }

  const body = parseBody<{
    fromLocation?: string;
    toLocation?: string;
    date?: string;
  }>(event);

  const fromLocation = String(body.fromLocation || '').trim();
  const toLocation = String(body.toLocation || '').trim();
  const date = String(body.date || new Date().toISOString().slice(0, 10)).trim();

  if (!fromLocation || !toLocation) {
    return jsonResponse(400, { error: 'Both fromLocation and toLocation are required' });
  }

  const fromCode = resolveStationCode(fromLocation);
  const toCode = resolveStationCode(toLocation);

  // Pull real RailRadar between-stations context when station codes resolve
  let liveBetweenSnippet = 'None fetched (station codes unknown or offline).';
  if (
    fromCode &&
    toCode &&
    fromCode !== toCode &&
    getRailRadarKeys().length > 0 &&
    process.env.DATA_ADAPTER_MODE !== 'SIMULATED'
  ) {
    try {
      const rr: any = await fetchRailRadarJson(
        `/trains/between?from=${encodeURIComponent(fromCode)}&to=${encodeURIComponent(toCode)}`
      );
      const list = Array.isArray(rr?.data?.trains)
        ? rr.data.trains
        : Array.isArray(rr?.data)
          ? rr.data
          : [];
      if (list.length > 0) {
        liveBetweenSnippet = JSON.stringify(
          list.slice(0, 6).map((tr: any) => ({
            number: tr.trainNumber || tr.number,
            name: tr.trainName || tr.name,
            type: tr.type,
            dep: tr.departureTime || tr.fromTime,
            arr: tr.arrivalTime || tr.toTime,
          }))
        );
      }
    } catch {
      // Optional live enrichment; continue cleanly
    }
  }

  const prompt = [
    `You are Sukhad Yatra's Indian Railways trip planner. A passenger wants to travel from "${fromLocation}"${fromCode ? ` (${fromCode})` : ''} to "${toLocation}"${toCode ? ` (${toCode})` : ''} on ${date}.`,
    'Suggest BOTH:',
    '1. "cheapestOption": Most affordable practical Indian Railways 2-leg connecting train route (e.g. via a major hub junction if helpful, using Sleeper / 3E / Mail-Express trains).',
    '2. "fastestOption": Fastest practical Indian Railways 2-leg connecting train route (e.g. Vande Bharat / Shatabdi / Rajdhani / Duronto + crisp safe interchange).',
    '',
    `Available live trains-between hint: ${liveBetweenSnippet}`,
    '',
    'RULES:',
    '- Return STRICT VALID JSON ONLY (no markdown, no explanation outside JSON).',
    '- Use realistic Indian Railways 5-digit train numbers, real junction codes/names, and HH:MM 24-hour times where trainB scheduledDeparture gives realistic transfer margin (35-120 minutes) after trainA scheduledArrival.',
    '- Mark estimatedCostInr clearly with "₹... (Est.)".',
    '- JSON schema:',
    '{',
    '  "cheapestOption": {',
    '    "title": string,',
    '    "modeBadge": string,',
    '    "estimatedCostInr": string,',
    '    "estimatedDuration": string,',
    '    "summary": string,',
    '    "connectingStation": "Station Name (CODE)",',
    '    "recommendedTransferMins": number,',
    '    "trainA": { "trainNumber": "5-digit string", "trainName": string, "fromStation": "Station (CODE)", "toStation": "Junction (CODE)", "scheduledArrival": "HH:MM", "platform": "Platform X" },',
    '    "trainB": { "trainNumber": "5-digit string", "trainName": string, "fromStation": "Junction (CODE)", "toStation": "Destination (CODE)", "scheduledDeparture": "HH:MM", "platform": "Platform Y" }',
    '  },',
    '  "fastestOption": { ...same fields... }',
    '}',
  ].join('\n');

  try {
    let rawReply = '';
    let usedModel = '';

    if (provider.kind === 'groq') {
      usedModel = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider.apiKey}`,
        },
        body: JSON.stringify({
          model: usedModel,
          temperature: 0.2,
          max_tokens: 1800,
          messages: [
            {
              role: 'system',
              content:
                'You output strictly valid JSON planning two-leg Indian Railways connecting trips (one cheapest, one fastest). Never output anything except valid JSON.',
            },
            { role: 'user', content: prompt },
          ],
        }),
        signal: AbortSignal.timeout(20000),
      });

      if (!res.ok) {
        const errText = await res.text();
        return jsonResponse(502, { error: `Groq AI returned ${res.status}: ${errText}` });
      }
      const json: any = await res.json();
      rawReply = String(json?.choices?.[0]?.message?.content || '');
    } else if (provider.kind === 'gemini') {
      const ai = new GoogleGenAI({ apiKey: provider.apiKey });
      usedModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
      const response = await ai.models.generateContent({
        model: usedModel,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: { temperature: 0.2, maxOutputTokens: 1600 },
      });
      rawReply = String(response.text || '');
    } else {
      usedModel = process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider.apiKey}`,
        },
        body: JSON.stringify({
          model: usedModel,
          temperature: 0.2,
          max_tokens: 1600,
          messages: [{ role: 'user', content: prompt }],
        }),
        signal: AbortSignal.timeout(20000),
      });
      const json: any = await res.json();
      rawReply = String(json?.choices?.[0]?.message?.content || '');
    }

    const parsed = extractJsonObject(rawReply);
    if (!parsed || (!parsed.cheapestOption && !parsed.fastestOption)) {
      return jsonResponse(502, { error: 'AI response could not be parsed into trip options' });
    }

    return jsonResponse(200, {
      provider: provider.kind,
      model: usedModel,
      fromLocation,
      toLocation,
      date,
      cheapestOption: sanitizeOption(parsed.cheapestOption, 'CHEAP', fromLocation, toLocation),
      fastestOption: sanitizeOption(parsed.fastestOption, 'FAST', fromLocation, toLocation),
      dataNotice:
        'Estimated fares and connecting train suggestions for your route. Please verify exact timings and ticket availability on IRCTC or NTES before booking.',
    });
  } catch (err: any) {
    return jsonResponse(502, {
      error: 'TRIP_FINDER_FAILED',
      message: err?.message || 'Unable to find location trips right now.',
    });
  }
}
