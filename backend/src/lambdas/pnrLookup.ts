import { fetchRailRadarJson, getRailRadarKeys } from '../shared/railRadarAdapter';
import { ApiGatewayEvent, jsonResponse, parseBody } from './httpHelpers';

const SAMPLE_PNR_TABLE: Record<string, any> = {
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
  if (getRailRadarKeys().length === 0 || process.env.DATA_ADAPTER_MODE === 'SIMULATED') return null;

  try {
    const json: any = await fetchRailRadarJson(`/pnr/${encodeURIComponent(pnr)}`);
    if (!json) return null;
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
  const sampleA = SAMPLE_PNR_TABLE[pnrA] || null;
  const recA = liveA || sampleA;

  let liveB: any = null;
  let sampleB: any = null;
  let recB: any = null;
  if (pnrB) {
    liveB = await fetchPnrFromRailRadar(pnrB);
    sampleB = SAMPLE_PNR_TABLE[pnrB] || null;
    recB = liveB || sampleB;
  }

  const isLinked = Boolean(
    recA?.linkedGroup && recB?.linkedGroup && recA.linkedGroup === recB.linkedGroup
  );
  const hasWaitlist = Boolean(
    (recA && String(recA.status).startsWith('WL')) ||
      (recB && String(recB.status).startsWith('WL'))
  );

  const source = liveA || liveB
    ? 'RAILRADAR_LIVE'
    : sampleA || sampleB
      ? 'SAMPLE_PNR_TABLE'
      : 'UNAVAILABLE';

  return jsonResponse(200, {
    found: Boolean(recA || recB),
    source,
    ticket_type: isLinked ? 'LINKED' : 'SEPARATE',
    refund_protected: isLinked && !hasWaitlist,
    waitlist_warning: hasWaitlist,
    legA: recA,
    legB: recB,
    message:
      recA || recB
        ? undefined
        : 'Live details for this PNR were not found right now. Please enter your train details manually below.',
  });
}
