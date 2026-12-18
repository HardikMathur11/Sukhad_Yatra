import React from 'react';
import { CheckCircle2, Clock, Train, XCircle } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { PlanBOption } from '../types/fogMode';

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
  const isCancelled = option.cancellationStatus === 'CANCELLED' || option.runningStatus === 'CANCELLED';
  const hasDelay = option.expectedDelayMinutes > 0;

  return (
    <article
      className={`bg-white rounded-xl p-5 space-y-3.5 transition-colors ${
        highlight || option.isMostSuitable
          ? 'border-2 border-[#EB5E4C] shadow-[0_2px_10px_rgba(235,94,76,0.12)]'
          : 'border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)]'
      }`}
    >
      {/* Header Row: Rank + Train Number & Name + Cancellation/Delay Status */}
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {option.isMostSuitable && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FDF0ED] border border-[#F5C6BD] text-[11px] font-bold text-[#D94E38]">
                <CheckCircle2 className="w-3 h-3 text-[#1D8A4E]" />
                <span>{t.planB.mostSuitable}</span>
              </span>
            )}
            {typeof rank === 'number' && (
              <span className="text-[11px] font-mono-tabular font-bold text-[#757982]">
                #{rank}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs font-mono-tabular font-bold text-[#EB5E4C]">
              <Train className="w-3.5 h-3.5" />
              {option.trainNumber}
            </span>
          </div>
          <h3 className="text-base font-bold text-[#1E2022] mt-1">{option.trainName}</h3>
          <p className="text-xs text-[#757982]">
            {option.fromStation} → {option.toStation}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1 shrink-0">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${
              isCancelled
                ? 'bg-[#D93829]/10 border-[#D93829]/30 text-[#B8281B]'
                : 'bg-[#1D8A4E]/10 border-[#1D8A4E]/30 text-[#166E3E]'
            }`}
          >
            {isCancelled ? (
              <XCircle className="w-3 h-3" />
            ) : (
              <CheckCircle2 className="w-3 h-3" />
            )}
            <span>{isCancelled ? 'Cancelled' : 'Not Cancelled'}</span>
          </span>

          <span
            className={`text-xs font-semibold font-mono-tabular ${
              hasDelay ? 'text-[#B45309]' : 'text-[#166E3E]'
            }`}
          >
            {hasDelay ? `Reported delay: +${option.expectedDelayMinutes}m` : 'On Time (0m delay)'}
          </span>
        </div>
      </div>

      {/* Timings Grid */}
      <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] text-xs font-mono-tabular">
        <div>
          <span className="text-[#757982] font-sans block">Departure</span>
          <strong className="text-sm text-[#1E2022]">{option.departureTime}</strong>
        </div>
        <div>
          <span className="text-[#757982] font-sans block">Expected Arrival</span>
          <strong className="text-sm text-[#1E2022]">{option.arrivalTime}</strong>
        </div>
        <div>
          <span className="text-[#757982] font-sans block">Wait at Junction</span>
          <strong className="text-sm text-[#EB5E4C] inline-flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {option.waitingMinutes}m
          </strong>
        </div>
      </div>

      {/* Reason & Fare / CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="space-y-0.5">
          <p className="font-medium text-[#1E2022]">{option.suitabilityReason}</p>
          {option.estimatedFareInr && (
            <p className="text-[#757982] font-mono-tabular">
              Est. Fare: <strong className="text-[#1E2022]">{option.estimatedFareInr}</strong>
            </p>
          )}
        </div>

        {onSelectAction && actionLabel && (
          <button
            type="button"
            onClick={onSelectAction}
            className="px-3.5 py-2 min-h-[38px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </article>
  );
};
