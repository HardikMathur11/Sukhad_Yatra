import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, WifiOff } from 'lucide-react';
import { ConnectionEvaluation, Language } from '../types/fogMode';
import { formatDataAge, computeTimestampAgeMinutes } from '../utils/connectionEngine';
import { RiskStatus } from './RiskStatus';

export interface DataFreshnessIndicatorProps {
  evaluation: ConnectionEvaluation;
  trainALastUpdated?: string | null;
  trainBLastUpdated?: string | null;
  apiError?: string | null;
  nowMs?: number;
  lang?: Language;
}

function formatClockTime(iso: string | null | undefined): string {
  if (!iso) return 'Missing';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return 'Invalid';
  return new Date(parsed).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const DataFreshnessIndicator: React.FC<DataFreshnessIndicatorProps> = ({
  evaluation,
  trainALastUpdated,
  trainBLastUpdated,
  apiError,
  nowMs = Date.now(),
  lang = 'en',
}) => {
  const { freshnessState, dataAgeLabel, lastKnownStatus, status } = evaluation;

  const isFresh = freshnessState === 'FRESH';
  const isStale = freshnessState === 'STALE';
  const isUnavailable = freshnessState === 'UNAVAILABLE';

  const ageA = computeTimestampAgeMinutes(trainALastUpdated, nowMs);
  const ageB = computeTimestampAgeMinutes(trainBLastUpdated, nowMs);

  const badgeStyle = isFresh
    ? 'bg-[#16865D]/10 border-[#16865D]/28 text-[#106646]'
    : isUnavailable
      ? 'bg-[#C62828]/10 border-[#C62828]/30 text-[#9E1C1C]'
      : isStale
        ? 'bg-[#D98218]/12 border-[#D98218]/38 text-[#9E5B08]'
        : 'bg-[#1B5698]/10 border-[#1B5698]/28 text-[#1B5698]';

  const StatusIcon = isFresh
    ? CheckCircle2
    : isUnavailable
      ? WifiOff
      : isStale
        ? Clock
        : AlertTriangle;

  const headline = isFresh
    ? `Live Update · ${dataAgeLabel}`
    : isUnavailable
      ? 'Live Train Timing Unavailable'
      : isStale
        ? `Old Update (${dataAgeLabel}) · Not Live`
        : 'Timing Not Available · Not Live';

  return (
    <div className="rounded-xl border border-[var(--fm-border)] bg-[var(--fm-surface-subtle)] p-3.5 sm:p-4 space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold w-fit ${badgeStyle}`}
        >
          <StatusIcon className="w-3.5 h-3.5 shrink-0" />
          <span>{headline}</span>
        </span>

        <div className="flex items-center gap-3 text-[11px] font-mono-tabular text-[var(--fm-text-secondary)] flex-wrap">
          <span>
            Train A: {formatClockTime(trainALastUpdated)} (
            {trainALastUpdated === undefined ? dataAgeLabel : formatDataAge(ageA)})
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Train B: {formatClockTime(trainBLastUpdated)} (
            {trainBLastUpdated === undefined ? dataAgeLabel : formatDataAge(ageB)})
          </span>
        </div>
      </div>

      {isUnavailable && (
        <div className="p-2.5 rounded-lg bg-[#C62828]/8 border border-[#C62828]/25 text-xs text-[#9E1C1C]">
          <strong>Live Status Offline:</strong>{' '}
          {apiError || 'Live train running status could not be loaded right now.'} Please verify station
          announcements directly.
        </div>
      )}

      {status === 'UNCERTAIN' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[var(--fm-border)] text-xs">
          <span className="text-[var(--fm-text-secondary)]">
            {isStale
              ? 'Information is older than 15 minutes and is not shown as live.'
              : 'Live connection risk cannot be confirmed right now.'}
          </span>
          {lastKnownStatus && (
            <div className="inline-flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-semibold text-[var(--fm-text-secondary)]">
                Last known state (not live):
              </span>
              <RiskStatus status={lastKnownStatus} lang={lang} size="sm" />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
