import React from 'react';
import { ArrowDown, ArrowRight, Footprints, ShieldCheck, Train } from 'lucide-react';
import { ConnectionEvaluation, ConnectionJourney } from '../../types/fogMode';

export interface ConnectionTimelineProps {
  journey: ConnectionJourney;
  evaluation: ConnectionEvaluation;
  delayAText: string;
  delayBText: string;
  statusColor: string;
}

/**
 * 3-step visual timeline showing Train 1 -> Station Transfer -> Train 2 cleanly without crowding.
 */
export const ConnectionTimeline: React.FC<ConnectionTimelineProps> = ({
  journey,
  evaluation,
  delayAText,
  delayBText,
  statusColor,
}) => {
  const barWidth =
    evaluation.status === 'MISSED'
      ? '100%'
      : evaluation.status === 'RISKY'
        ? '76%'
        : evaluation.status === 'UNCERTAIN'
          ? '55%'
          : '42%';

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-4">
      <div className="flex items-center justify-between text-xs flex-wrap gap-2">
        <span className="font-bold text-[var(--fm-text)] text-sm">
          Step-by-Step Train Switch Plan
        </span>
        <span className="text-[var(--fm-text-secondary)] font-mono-tabular">
          {journey.transferMinutes}m walk + {journey.winterBufferMinutes}m fog +{' '}
          {journey.safetyMarginMinutes}m safety +{' '}
          {journey.platformWalkMinutes + journey.footbridgeMinutes}m bridge ={' '}
          <strong className="text-[var(--fm-text)]">
            {evaluation.requiredTransferTotalMinutes}m needed
          </strong>
        </span>
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
        {/* Step 1: First Train */}
        <div className="flex-1 bg-[var(--fm-surface)] border border-[#C62828]/25 border-t-3 border-t-[#C62828] rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#C62828]">
              <Train className="w-3.5 h-3.5" />
              1. First Train Arrival
            </span>
            <span className="font-mono-tabular text-[var(--fm-text-secondary)]">
              {journey.trainA.platform}
            </span>
          </div>
          <p className="text-sm font-bold text-[var(--fm-text)] leading-snug">
            {journey.trainA.trainNumberOrName}
          </p>
          <p className="text-xs text-[var(--fm-text-secondary)]">
            {journey.trainA.fromStation} → {journey.connectingStation}
          </p>
          <div className="pt-1.5 border-t border-[var(--fm-border)] flex items-center justify-between gap-2 text-xs font-mono-tabular">
            <span className="text-[var(--fm-text-secondary)]">
              Delay: <strong className="text-[#C62828]">{delayAText}</strong>
            </span>
            <span className="font-bold text-[var(--fm-text)]">
              {evaluation.isStale ? 'Last known ' : 'Arrives '}
              {evaluation.predictedArrivalA}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-center shrink-0 text-[#176B52]">
          <ArrowDown className="w-4 h-4 md:hidden" />
          <ArrowRight className="w-5 h-5 hidden md:block" />
        </div>

        {/* Step 2: Station Transfer */}
        <div className="flex-1 bg-[var(--fm-surface)] border border-[#176B52]/25 border-t-3 border-t-[#176B52] rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#176B52]">
              <Footprints className="w-3.5 h-3.5" />
              2. Change Trains
            </span>
            <span className="font-mono-tabular font-semibold text-[#176B52]">
              {evaluation.requiredTransferTotalMinutes}m needed
            </span>
          </div>
          <p className="text-sm font-semibold text-[var(--fm-text)]">
            {journey.connectingStation}
          </p>
          <div className="h-2.5 rounded-full bg-[var(--fm-border)] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: barWidth, backgroundColor: statusColor }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular">
            <span style={{ color: statusColor }} className="font-bold">
              {evaluation.isDataMissingOrUnavailable
                ? 'Buffer: Unavailable'
                : `Extra left: ${evaluation.availableSlackMinutes}m`}
            </span>
            <span className="text-[var(--fm-text-secondary)]">
              Cutoff {evaluation.decisionDeadline}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-center shrink-0 text-[#176B52]">
          <ArrowDown className="w-4 h-4 md:hidden" />
          <ArrowRight className="w-5 h-5 hidden md:block" />
        </div>

        {/* Step 3: Second Train */}
        <div className="flex-1 bg-[var(--fm-surface)] border border-[#1B5698]/25 border-t-3 border-t-[#1B5698] rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#1B5698]">
              <ShieldCheck className="w-3.5 h-3.5" />
              3. Second Train Departure
            </span>
            <span className="font-mono-tabular text-[var(--fm-text-secondary)]">
              {journey.trainB.platform}
            </span>
          </div>
          <p className="text-sm font-bold text-[var(--fm-text)] leading-snug">
            {journey.trainB.trainNumberOrName}
          </p>
          <p className="text-xs text-[var(--fm-text-secondary)]">
            {journey.connectingStation} → {journey.trainB.toStation}
          </p>
          <div className="pt-1.5 border-t border-[var(--fm-border)] flex items-center justify-between gap-2 text-xs font-mono-tabular">
            <span className="text-[var(--fm-text-secondary)]">
              Delay: <strong className="text-[#1B5698]">{delayBText}</strong>
            </span>
            <span className="font-bold text-[var(--fm-text)]">
              {evaluation.isStale ? 'Last known ' : 'Departs '}
              {evaluation.expectedDepartureB}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
