const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000').replace(/\/$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return (await res.json()) as T;
}

export interface RailSewakChatMessagePayload {
  role: 'user' | 'assistant';
  content: string;
}

export interface RailSewakJourneyContextPayload {
  activeJourney?: {
    id: string;
    label: string;
    journeyDate: string;
    connectingStation: string;
    dataSource: string;
    ticketRelationship: string;
    transferProfile: string;
    transferMinutes: number;
    winterBufferMinutes: number;
    safetyMarginMinutes: number;
    platformWalkMinutes: number;
    footbridgeMinutes: number;
    trainA: {
      label: string;
      fromStation: string;
      toStation: string;
      scheduledArrival: string;
      expectedDelayMinutes: number | null | undefined;
      platform: string;
      runningStatus: string;
      lastUpdated?: string | null;
    };
    trainB: {
      label: string;
      fromStation: string;
      toStation: string;
      scheduledDeparture: string;
      expectedDelayMinutes: number | null | undefined;
      platform: string;
      runningStatus: string;
      lastUpdated?: string | null;
    };
    evaluation: {
      status: string;
      lastKnownStatus: string | null;
      freshnessState: string;
      predictedArrivalA: string;
      expectedDepartureB: string;
      decisionDeadline: string;
      requiredTransferTotalMinutes: number;
      availableSlackMinutes: number;
      dataAgeLabel: string;
      reason: string;
    };
  } | null;
  planBCount?: number;
  topPlanB?: {
    trainNumber: string;
    trainName: string;
    departureTime: string;
    arrivalTime: string;
    waitingMinutes: number;
    expectedDelayMinutes: number;
  } | null;
  planBAlternatives?: Array<{
    trainNumber: string;
    trainName: string;
    departureTime: string;
    arrivalTime: string;
    waitingMinutes: number;
    expectedDelayMinutes: number;
    suitabilityLabel?: string;
  }>;
  escapeSummary?: {
    recommendedMode?: string;
    distanceKm?: number | null;
    options?: Array<{
      label: string;
      category: string;
      durationMinutes: number;
      estimatedFareRange: string;
    }>;
  } | null;
  savedJourneysSummary?: Array<{
    id: string;
    label: string;
    connectingStation: string;
    status: string;
    availableSlackMinutes: number;
  }>;
  totalJourneysCount: number;
  currentRoute: string;
}

export interface LocationTripOptionPayload {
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

export interface FindLocationTripsResponse {
  provider: string;
  model: string;
  fromLocation: string;
  toLocation: string;
  date: string;
  cheapestOption: LocationTripOptionPayload;
  fastestOption: LocationTripOptionPayload;
  dataNotice: string;
}

export interface RailSewakResponse {
  reply: string;
  provider: string;
  model: string;
  dataBasis: 'LIVE_AND_APP_CONTEXT' | 'APP_CONTEXT_AND_GENERAL' | 'GENERAL_KNOWLEDGE';
}

export const fogApiClient = {
  health: () =>
    request<{ ok: boolean; railradarConfigured: boolean; aiConfigured?: boolean }>('/health'),
  getStations: (query?: string) =>
    request<{ stations: Array<{ code: string; name: string; city: string }> }>(
      `/stations${query ? `?q=${encodeURIComponent(query)}` : ''}`
    ),
  createTrip: (payload: {
    trip_id?: string;
    share_token?: string;
    trainA: string;
    trainB: string;
    station: string;
    dest: string;
    date: string;
    aArrMin?: number;
    bDepMin?: number;
    transferMin: number;
    profile?: string;
    ticketType?: string;
    email?: string;
  }) =>
    request<{ trip_id: string; share_token: string; share_url: string }>('/trips', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteTrip: (tripId: string) =>
    request<{ deleted: boolean; trip_id: string }>(`/trips/${encodeURIComponent(tripId)}`, {
      method: 'DELETE',
    }),
  getStatus: (tripId: string) => request<any>(`/trips/${encodeURIComponent(tripId)}/status`),
  getPlanB: (tripId: string) => request<any>(`/trips/${encodeURIComponent(tripId)}/planb`),
  getEscapePlan: (tripId: string) => request<any>(`/trips/${encodeURIComponent(tripId)}/escape`),
  predictDelay: (tripId: string) => request<any>(`/trips/${encodeURIComponent(tripId)}/predict`),
  lookupPnr: (pnrA: string, pnrB?: string) =>
    request<any>('/pnr', { method: 'POST', body: JSON.stringify({ pnrA, pnrB }) }),
  getTrainInfo: (trainNumber: string) =>
    request<any>(`/trains/${encodeURIComponent(trainNumber)}`),
  searchTrainsBetween: (from: string, to: string) =>
    request<any>(`/trains/between/${encodeURIComponent(from)}/${encodeURIComponent(to)}`),
  getShareView: (token: string) => request<any>(`/share/${encodeURIComponent(token)}`),
  simulate: (tripId: string, scenario: string) =>
    request<any>('/admin/simulate', {
      method: 'POST',
      body: JSON.stringify({ trip_id: tripId, scenario }),
    }),
  askRailSewak: (payload: {
    messages: RailSewakChatMessagePayload[];
    context?: RailSewakJourneyContextPayload;
    lang?: string;
  }) =>
    request<RailSewakResponse>('/ai/rail-sewak', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  findLocationTrips: (payload: {
    fromLocation: string;
    toLocation: string;
    date?: string;
  }) =>
    request<FindLocationTripsResponse>('/ai/find-trips', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
