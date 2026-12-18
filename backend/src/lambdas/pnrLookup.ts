import { ApiGatewayEvent, jsonResponse, parseBody } from './httpHelpers';

const MOCK_PNR_TABLE: Record<string, any> = {
  '2451890123': {
    trainNumber: '12002',
    from: 'AGC',
    to: 'NDLS',
    date: new Date().toISOString().slice(0, 10),
    class: 'CC',
    coach: 'C4',
    status: 'CNF',
    linkedGroup: 'GRP-99',
  },
  '2451890456': {
    trainNumber: '12011',
    from: 'NDLS',
    to: 'CDG',
    date: new Date().toISOString().slice(0, 10),
    class: 'CC',
    coach: 'C2',
    status: 'CNF',
    linkedGroup: 'GRP-99',
  },
};

async function fetchPnrFromRailRadar(pnr: string): Promise<any | null> {
  const apiKey = process.env.RAILRADAR_API_KEY;
  if (!apiKey || process.env.DATA_ADAPTER_MODE === 'SIMULATED') return null;

  try {
    const res = await fetch(`https://api.railradar.in/v1/pnr/${encodeURIComponent(pnr)}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const json: any = await res.json();
    const d = json?.data ?? json;
    if (!d || (!d.trainNumber && !d.train_number && !d.trainNo)) return null;

    // Privacy: strip passenger names, return only train, date, stations, class, status
    const firstPassenger = Array.isArray(d.passengers) ? d.passengers[0] : undefined;
    return {
      trainNumber: String(d.trainNumber ?? d.train_number ?? d.trainNo),
      from: String(d.sourceStation ?? d.from ?? d.boardingPoint ?? ''),
      to: String(d.destinationStation ?? d.to ?? d.reservationUpto ?? ''),
      date: String(d.journeyDate ?? d.date ?? new Date().toISOString().slice(0, 10)),
      class: String(d.journeyClass ?? d.class ?? 'SL'),
      coach: String(firstPassenger?.coach ?? d.coach ?? ''),
      status: String(firstPassenger?.currentStatus ?? d.bookingStatus ?? 'CNF'),
      linkedGroup: d.linkedPnrGroup ?? null,
      source: 'RAILRADAR_LIVE',
    };
  } catch {
    return null;
  }
}

export async function handler(event: ApiGatewayEvent) {
  const body = parseBody(event);
  const pnrA = String(body.pnrA || '').trim();
  const pnrB = String(body.pnrB || '').trim();

  if (!pnrA) {
    return jsonResponse(400, { error: 'pnrA is required' });
  }

  const liveA = await fetchPnrFromRailRadar(pnrA);
  const recA =
    liveA ||
    MOCK_PNR_TABLE[pnrA] || {
      trainNumber: '12002',
      from: 'AGC',
      to: 'NDLS',
      date: new Date().toISOString().slice(0, 10),
      class: '3A',
      coach: 'B2',
      status: 'CNF',
      linkedGroup: null,
    };

  let recB: any = null;
  if (pnrB) {
    const liveB = await fetchPnrFromRailRadar(pnrB);
    recB =
      liveB ||
      MOCK_PNR_TABLE[pnrB] || {
        trainNumber: '12011',
        from: 'NDLS',
        to: 'CDG',
        date: recA.date,
        class: 'CC',
        coach: 'C1',
        status: 'WL/12',
        linkedGroup: null,
      };
  }

  const isLinked = Boolean(
    recA.linkedGroup && recB?.linkedGroup && recA.linkedGroup === recB.linkedGroup
  );
  const hasWaitlist =
    String(recA.status).startsWith('WL') || Boolean(recB && String(recB.status).startsWith('WL'));

  return jsonResponse(200, {
    source: liveA ? 'RAILRADAR_LIVE' : 'MOCK_PNR_TABLE',
    ticket_type: isLinked ? 'LINKED' : 'SEPARATE',
    refund_protected: isLinked && !hasWaitlist,
    waitlist_warning: hasWaitlist,
    legA: recA,
    legB: recB,
  });
}
