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
    ? 'bg-[#1D8A4E]/10 border-[#1D8A4E]/30 text-[#166E3E]'
    : isUnavailable
      ? 'bg-[#D93829]/10 border-[#D93829]/30 text-[#B8281B]'
      : isStale
        ? 'bg-[#FEF3C7] border-[#F59E0B]/45 text-[#B45309]'
        : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#475569]';

  const StatusIcon = isFresh
    ? CheckCircle2
    : isUnavailable
      ? WifiOff
      : isStale
        ? Clock
        : AlertTriangle;

  const headline = isFresh
    ? `Fresh Data · ${dataAgeLabel}`
    : isUnavailable
      ? 'Train Feed Unavailable · Not Live'
      : isStale
        ? `Stale Data (${dataAgeLabel}) · Not Live`
        : 'Missing Telemetry · Not Live';

  return (
    <div className="rounded-xl border border-[#E3E5EA] bg-[#F6F4F0] p-3.5 sm:p-4 space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold w-fit ${badgeStyle}`}
        >
          <StatusIcon className="w-3.5 h-3.5 shrink-0" />
          <span>{headline}</span>
        </span>

        <div className="flex items-center gap-3 text-[11px] font-mono-tabular text-[#52565E] flex-wrap">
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
        <div className="p-2.5 rounded-lg bg-[#D93829]/8 border border-[#D93829]/25 text-xs text-[#B8281B]">
          <strong>API Status Unavailable:</strong>{' '}
          {apiError || 'Live railway running status could not be fetched.'} Please verify station
          announcements directly.
        </div>
      )}

      {status === 'UNCERTAIN' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-[#E5E2DC] text-xs">
          <span className="text-[#52565E]">
            {isStale
              ? 'Information is older than 15 minutes and is not shown as live.'
              : 'Live connection risk cannot be confirmed right now.'}
          </span>
          {lastKnownStatus && (
            <div className="inline-flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-semibold text-[#475569]">
                Last known risk state (not live):
              </span>
              <RiskStatus status={lastKnownStatus} lang={lang} size="sm" />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
