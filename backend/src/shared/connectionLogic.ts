export type RiskState = 'SAFE' | 'RISKY' | 'MISSED' | 'UNCERTAIN';

export interface ConnectionEvalInput {
  aArrMin: number;
  aDelayMin: number;
  bDepMin: number;
  bDelayMin: number;
  transferMin: number;
  safeMarginMin?: number;
  lastUpdatedIso?: string | null;
  lastKnownState?: RiskState;
  prevDelayMin?: number;
  nowMs?: number;
  staleLimitMin?: number;
}

export interface ConnectionEvalResult {
  state: RiskState;
  tight: boolean;
  unverified: boolean;
  slackMin: number;
  decisionDeadlineMin: number;
  dataAgeMin: number | null;
  suspiciousJump: boolean;
  lastKnownState?: RiskState;
  reason: string;
}

export function isWinterMonth(dateStr?: string): boolean {
  const d = dateStr ? new Date(dateStr) : new Date();
  const m = d.getMonth(); // 0=Jan, 11=Dec
  return m === 11 || m === 0;
}

export function evaluateConnectionState(input: ConnectionEvalInput): ConnectionEvalResult {
  const nowMs = input.nowMs ?? Date.now();
  const staleLimitMin = input.staleLimitMin ?? 15;
  const margin = input.safeMarginMin ?? 20;

  let dataAgeMin: number | null = null;
  if (input.lastUpdatedIso) {
    const parsed = Date.parse(input.lastUpdatedIso);
    if (!Number.isNaN(parsed)) {
      dataAgeMin = Math.max(0, Math.round((nowMs - parsed) / 60000));
    }
  }

  const aPred = input.aArrMin + input.aDelayMin;
  const bEffDep = input.bDepMin + input.bDelayMin;
  const slackMin = bEffDep - (aPred + input.transferMin);
  const decisionDeadlineMin = bEffDep - input.transferMin;
  const suspiciousJump =
    typeof input.prevDelayMin === 'number' && input.prevDelayMin - input.aDelayMin >= 30;

  if (dataAgeMin === null || dataAgeMin > staleLimitMin) {
    return {
      state: 'UNCERTAIN',
      tight: false,
      unverified: false,
      slackMin,
      decisionDeadlineMin,
      dataAgeMin,
      suspiciousJump,
      lastKnownState: input.lastKnownState,
      reason:
        dataAgeMin === null
          ? 'No live reading available yet.'
          : `Latest data is ${dataAgeMin} min old (stale > ${staleLimitMin} min).`,
    };
  }

  let state: RiskState = 'MISSED';
  if (slackMin >= margin) state = 'SAFE';
  else if (slackMin >= 0) state = 'RISKY';

  // Section 6.3: if delay drops suspiciously (e.g. 40 -> 0), hold Risky until verified
  let unverified = false;
  if (suspiciousJump && state === 'SAFE') {
    state = 'RISKY';
    unverified = true;
  }

  const tight = state === 'RISKY' && slackMin < 5;

  const reason =
    state === 'SAFE'
      ? `Train A is ${input.aDelayMin} min late; ${slackMin} min spare after ${input.transferMin} min transfer.`
      : state === 'RISKY'
      ? `Train A is ${input.aDelayMin} min late; only ${slackMin} min spare (margin ${margin} min).`
      : `Train A is ${input.aDelayMin} min late; missed connection by ${Math.abs(slackMin)} min.`;

  return {
    state,
    tight,
    unverified,
    slackMin,
    decisionDeadlineMin,
    dataAgeMin,
    suspiciousJump,
    reason,
  };
}

export function shouldSendAlert(
  oldState: RiskState | undefined,
  newState: RiskState,
  lastAlertTimeMs: number | undefined,
  nowMs: number = Date.now(),
  cooldownMin: number = 10
): boolean {
  if (oldState === newState) return false;
  if (lastAlertTimeMs && nowMs - lastAlertTimeMs < cooldownMin * 60000) return false;
  return true;
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const norm = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
