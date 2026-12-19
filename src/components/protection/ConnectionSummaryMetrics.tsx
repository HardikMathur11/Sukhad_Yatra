import React from 'react';
import { ConnectionEvaluation, ConnectionJourney, TransferProfileId } from '../../types/fogMode';
import { getStatusMeta } from '../../utils/connectionEngine';
import { useTranslation } from '../../hooks/useTranslation';

const PROFILE_LABELS: Record<TransferProfileId, string> = {
  fast: 'Fast Walk',
  normal: 'Normal Walk',
  luggage: 'With Luggage',
  elderly: 'With Elderly / Kids',
  wheelchair: 'Wheelchair Help',
  custom: 'Custom Time',
};

export interface ConnectionSummaryMetricsProps {
  journey: ConnectionJourney;
  evaluation: ConnectionEvaluation;
  delayAText: string;
  delayBText: string;
  statusColor: string;
}

/**
 * 4 crisp, color-coded KPI cards for the Connection Check screen.
 */
export const ConnectionSummaryMetrics: React.FC<ConnectionSummaryMetricsProps> = ({
  journey,
  evaluation,
  delayAText,
  delayBText,
  statusColor,
}) => {
  const { t } = useTranslation();
  const meta = getStatusMeta(evaluation.status);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div
        className="p-5 rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)] border-t-4 shadow-[0_1px_3px_rgba(20,35,29,0.04)] space-y-1.5"
        style={{ borderTopColor: statusColor || meta.color }}
      >
        <p className="text-xs font-semibold text-[var(--fm-text-secondary)]">
          {t.protection.availableSlack}
        </p>
        <p
          className="text-2xl sm:text-3xl font-extrabold font-mono-tabular"
          style={{ color: statusColor || meta.color }}
        >
          {evaluation.isDataMissingOrUnavailable
            ? '--'
            : evaluation.isStale
              ? `${evaluation.availableSlackMinutes}m*`
              : `${evaluation.availableSlackMinutes}m`}
        </p>
        <p className="text-xs text-[var(--fm-text-secondary)]">
          {evaluation.isStale
            ? '*From old update (not live)'
            : evaluation.isDataMissingOrUnavailable
              ? 'Live timing missing'
              : `Cutoff arrival ${evaluation.decisionDeadline}`}
        </p>
      </div>

      <div className="p-5 rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)] border-t-4 border-t-[#C62828] shadow-[0_1px_3px_rgba(20,35,29,0.04)] space-y-1.5">
        <p className="text-xs font-semibold text-[#C62828]">
          {t.protection.trainAExpectedArrival}
        </p>
        <p className="text-2xl sm:text-3xl font-extrabold font-mono-tabular text-[var(--fm-text)]">
          {evaluation.predictedArrivalA}
        </p>
        <p className="text-xs text-[var(--fm-text-secondary)] font-mono-tabular">
          Sched {journey.trainA.scheduledTime} ·{' '}
          <span className="font-semibold text-[#C62828]">{delayAText}</span>
        </p>
      </div>

      <div className="p-5 rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)] border-t-4 border-t-[#1B5698] shadow-[0_1px_3px_rgba(20,35,29,0.04)] space-y-1.5">
        <p className="text-xs font-semibold text-[#1B5698]">
          {t.protection.trainBExpectedDeparture}
        </p>
        <p className="text-2xl sm:text-3xl font-extrabold font-mono-tabular text-[var(--fm-text)]">
          {evaluation.expectedDepartureB}
        </p>
        <p className="text-xs text-[var(--fm-text-secondary)] font-mono-tabular">
          Sched {journey.trainB.scheduledTime} ·{' '}
          <span className="font-semibold text-[#1B5698]">{delayBText}</span>
        </p>
      </div>

      <div className="p-5 rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)] border-t-4 border-t-[#6D28D9] shadow-[0_1px_3px_rgba(20,35,29,0.04)] space-y-1.5">
        <p className="text-xs font-semibold text-[#5B21B6]">Time Needed to Switch</p>
        <p className="text-2xl sm:text-3xl font-extrabold font-mono-tabular text-[var(--fm-text)]">
          {evaluation.requiredTransferTotalMinutes}m
        </p>
        <p className="text-xs text-[var(--fm-text-secondary)]">
          {PROFILE_LABELS[journey.transferProfile]} · {evaluation.dataAgeLabel}
        </p>
      </div>
    </div>
  );
};
