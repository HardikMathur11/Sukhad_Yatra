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
 * 4 crisp, color-coded KPI blocks for the Connection Check screen.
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
        className="p-4 sm:p-5 rounded-xl border border-[var(--fm-border)] border-t-3 bg-[var(--fm-surface-subtle)] space-y-1.5"
        style={{ borderTopColor: statusColor || meta.color }}
      >
        <p className="text-xs font-medium text-[var(--fm-text-secondary)]">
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
              : `Must arrive by ${evaluation.decisionDeadline}`}
        </p>
      </div>

      <div className="p-4 sm:p-5 rounded-xl border border-[var(--fm-border)] border-t-3 border-t-[#C62828] bg-[#C62828]/[0.03] space-y-1.5">
        <p className="text-xs font-semibold text-[#C62828]">
          {t.protection.trainAExpectedArrival}
        </p>
        <p className="text-2xl sm:text-3xl font-extrabold font-mono-tabular text-[var(--fm-text)]">
          {evaluation.predictedArrivalA}
        </p>
        <p className="text-xs text-[var(--fm-text-secondary)] font-mono-tabular">
          Scheduled {journey.trainA.scheduledTime} ({delayAText})
        </p>
      </div>

      <div className="p-4 sm:p-5 rounded-xl border border-[var(--fm-border)] border-t-3 border-t-[#1B5698] bg-[#1B5698]/[0.03] space-y-1.5">
        <p className="text-xs font-semibold text-[#1B5698]">
          {t.protection.trainBExpectedDeparture}
        </p>
        <p className="text-2xl sm:text-3xl font-extrabold font-mono-tabular text-[var(--fm-text)]">
          {evaluation.expectedDepartureB}
        </p>
        <p className="text-xs text-[var(--fm-text-secondary)] font-mono-tabular">
          Scheduled {journey.trainB.scheduledTime} ({delayBText})
        </p>
      </div>

      <div className="p-4 sm:p-5 rounded-xl border border-[var(--fm-border)] border-t-3 border-t-[#176B52] bg-[#176B52]/[0.03] space-y-1.5">
        <p className="text-xs font-semibold text-[#176B52]">Time needed to switch</p>
        <p className="text-2xl sm:text-3xl font-extrabold font-mono-tabular text-[var(--fm-text)]">
          {evaluation.requiredTransferTotalMinutes}m
        </p>
        <p className="text-xs text-[var(--fm-text-secondary)]">
          {PROFILE_LABELS[journey.transferProfile]} · Updated {evaluation.dataAgeLabel}
        </p>
      </div>
    </div>
  );
};
