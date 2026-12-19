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
    <div className="rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)] shadow-[0_1px_3px_rgba(20,35,29,0.04)] p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--fm-border)]">
        <span className="font-bold text-[var(--fm-text)] text-base">
          Journey Transfer Timeline
        </span>
        <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-mono-tabular">
          <span className="px-2 py-0.5 rounded bg-[#176B52]/10 text-[#104C3B] font-semibold">
            {journey.transferMinutes}m walk
          </span>
          <span className="px-2 py-0.5 rounded bg-[#1B5698]/10 text-[#1B5698] font-semibold">
            +{journey.winterBufferMinutes}m fog
          </span>
          <span className="px-2 py-0.5 rounded bg-[#D98218]/12 text-[#9E5B08] font-semibold">
            +{journey.safetyMarginMinutes + journey.platformWalkMinutes + journey.footbridgeMinutes}m safety
          </span>
          <span className="px-2 py-0.5 rounded bg-[#6D28D9]/10 text-[#5B21B6] font-bold">
            = {evaluation.requiredTransferTotalMinutes}m total
          </span>
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
        {/* Step 1: First Train */}
        <div className="flex-1 bg-[#C62828]/[0.03] border border-[#C62828]/20 border-t-3 border-t-[#C62828] rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#C62828]">
              <Train className="w-3.5 h-3.5" />
              1. First Train Arrival
            </span>
            <span className="px-2 py-0.5 rounded bg-[var(--fm-surface)] border border-[var(--fm-border)] font-mono-tabular text-[11px] text-[var(--fm-text-secondary)]">
              {journey.trainA.platform}
            </span>
          </div>
          <p className="text-sm font-bold text-[var(--fm-text)] leading-snug">
            {journey.trainA.trainNumberOrName}
          </p>
          <p className="text-xs text-[var(--fm-text-secondary)]">
            {journey.trainA.fromStation} → {journey.connectingStation}
          </p>
          <div className="pt-2 border-t border-[#C62828]/15 flex items-center justify-between gap-2 text-xs font-mono-tabular">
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
        <div className="flex-1 bg-[#176B52]/[0.03] border border-[#176B52]/20 border-t-3 border-t-[#176B52] rounded-xl p-4 space-y-2.5">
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

        <div className="flex items-center justify-center shrink-0 text-[#1B5698]">
          <ArrowDown className="w-4 h-4 md:hidden" />
          <ArrowRight className="w-5 h-5 hidden md:block" />
        </div>

        {/* Step 3: Second Train */}
        <div className="flex-1 bg-[#1B5698]/[0.03] border border-[#1B5698]/20 border-t-3 border-t-[#1B5698] rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#1B5698]">
              <ShieldCheck className="w-3.5 h-3.5" />
              3. Second Train Departure
            </span>
            <span className="px-2 py-0.5 rounded bg-[var(--fm-surface)] border border-[var(--fm-border)] font-mono-tabular text-[11px] text-[var(--fm-text-secondary)]">
              {journey.trainB.platform}
            </span>
          </div>
          <p className="text-sm font-bold text-[var(--fm-text)] leading-snug">
            {journey.trainB.trainNumberOrName}
          </p>
          <p className="text-xs text-[var(--fm-text-secondary)]">
            {journey.connectingStation} → {journey.trainB.toStation}
          </p>
          <div className="pt-2 border-t border-[#1B5698]/15 flex items-center justify-between gap-2 text-xs font-mono-tabular">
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
