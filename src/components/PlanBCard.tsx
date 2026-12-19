import React from 'react';
import { CheckCircle2, Clock, Train, XCircle } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { PlanBOption } from '../types/fogMode';
import { Button } from './ui';

export interface PlanBCardProps {
  option: PlanBOption;
  rank?: number;
  highlight?: boolean;
  onSelectAction?: () => void;
  actionLabel?: string;
}

export const PlanBCard: React.FC<PlanBCardProps> = ({
  option,
  rank,
  highlight = false,
  onSelectAction,
  actionLabel,
}) => {
  const { t } = useTranslation();
  const isCancelled =
    option.cancellationStatus === 'CANCELLED' || option.runningStatus === 'CANCELLED';
  const hasDelay = option.expectedDelayMinutes > 0;

  return (
    <article
      className={`bg-[var(--fm-surface)] rounded-xl p-5 space-y-4 transition-colors ${
        highlight || option.isMostSuitable
          ? 'border-2 border-[#176B52]'
          : 'border border-[var(--fm-border)] hover:border-[#176B52]/45'
      }`}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {option.isMostSuitable && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#176B52] text-[11px] font-semibold text-white">
                <CheckCircle2 className="w-3 h-3" />
                <span>{t.planB.mostSuitable}</span>
              </span>
            )}
            {typeof rank === 'number' && (
              <span className="text-[11px] font-mono-tabular font-bold text-[var(--fm-text-secondary)]">
                #{rank}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs font-mono-tabular font-bold text-[#1B5698]">
              <Train className="w-3.5 h-3.5" />
              {option.trainNumber}
            </span>
          </div>
          <h3 className="text-base font-bold text-[var(--fm-text)] mt-1">{option.trainName}</h3>
          <p className="text-xs text-[var(--fm-text-secondary)]">
            {option.fromStation} → {option.toStation}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1 shrink-0">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
              isCancelled
                ? 'bg-[#C62828]/10 border-[#C62828]/30 text-[#9E1C1C]'
                : 'bg-[#16865D]/10 border-[#16865D]/28 text-[#106646]'
            }`}
          >
            {isCancelled ? (
              <XCircle className="w-3 h-3" />
            ) : (
              <CheckCircle2 className="w-3 h-3" />
            )}
            <span>{isCancelled ? 'Cancelled' : 'Operating'}</span>
          </span>

          <span
            className={`text-xs font-semibold font-mono-tabular ${
              hasDelay ? 'text-[#9E5B08]' : 'text-[#106646]'
            }`}
          >
            {hasDelay
              ? `Reported delay: +${option.expectedDelayMinutes}m`
              : 'On Time (0m delay)'}
          </span>
        </div>
      </div>

      {/* Timings Strip */}
      <div className="grid grid-cols-3 gap-3 py-3 border-y border-[var(--fm-border)] text-xs font-mono-tabular">
        <div>
          <span className="text-[var(--fm-text-secondary)] font-sans block">Departure</span>
          <strong className="text-sm text-[var(--fm-text)]">{option.departureTime}</strong>
        </div>
        <div>
          <span className="text-[var(--fm-text-secondary)] font-sans block">Expected Arrival</span>
          <strong className="text-sm text-[var(--fm-text)]">{option.arrivalTime}</strong>
        </div>
        <div>
          <span className="text-[var(--fm-text-secondary)] font-sans block">Wait at Junction</span>
          <strong className="text-sm text-[#1B5698] inline-flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {option.waitingMinutes}m
          </strong>
        </div>
      </div>

      {/* Reason & CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="space-y-0.5">
          <p className="font-medium text-[var(--fm-text)]">{option.suitabilityReason}</p>
          {option.estimatedFareInr && (
            <p className="text-[var(--fm-text-secondary)] font-mono-tabular">
              Est. Fare: <strong className="text-[var(--fm-text)]">{option.estimatedFareInr}</strong>
            </p>
          )}
        </div>

        {onSelectAction && actionLabel && (
          <Button size="sm" onClick={onSelectAction}>
            {actionLabel}
          </Button>
        )}
      </div>
    </article>
  );
};
