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

export const fogApiClient = {
  health: () => request<{ ok: boolean; railradarConfigured: boolean }>('/health'),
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
  }) => request<{ trip_id: string; share_token: string; share_url: string }>('/trips', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  getStatus: (tripId: string) => request<any>(`/trips/${encodeURIComponent(tripId)}/status`),
  getPlanB: (tripId: string) => request<any>(`/trips/${encodeURIComponent(tripId)}/planb`),
  getEscapePlan: (tripId: string) => request<any>(`/trips/${encodeURIComponent(tripId)}/escape`),
  predictDelay: (tripId: string) => request<any>(`/trips/${encodeURIComponent(tripId)}/predict`),
  lookupPnr: (pnrA: string, pnrB?: string) =>
    request<any>('/pnr', { method: 'POST', body: JSON.stringify({ pnrA, pnrB }) }),
  getTrainInfo: (trainNumber: string) =>
    request<any>(`/trains/${encodeURIComponent(trainNumber)}`),
  getShareView: (token: string) => request<any>(`/share/${encodeURIComponent(token)}`),
  simulate: (tripId: string, scenario: string) =>
    request<any>('/admin/simulate', {
      method: 'POST',
      body: JSON.stringify({ trip_id: tripId, scenario }),
    }),
};
