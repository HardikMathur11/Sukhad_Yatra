import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bus,
  Car,
  Compass,
  Info,
  Train,
  TrainFront,
} from 'lucide-react';
import { DataSourceTag } from '../components/DataSourceTag';
import { PlanBCard } from '../components/PlanBCard';
import { RiskStatus } from '../components/RiskStatus';
import { buildPlanBForJourney, MOCK_MONITORED_JOURNEY } from '../data/railwayReference';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { evaluateConnection } from '../utils/connectionEngine';

type SortFilter = 'earliestArrival' | 'earliest' | 'lowestWait' | 'fastest';

export const PlanBPage: React.FC = () => {
  const navigate = useNavigate();
  const { journeys, activeJourneyId } = useFogModeStore();
  const { t, lang } = useTranslation();
  const [sortBy, setSortBy] = useState<SortFilter>('earliestArrival');

  const savedJourney =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  // Use mock MISSED journey fallback when no trip is saved yet so Plan B can be explored right away
  const journey = savedJourney ?? {
    ...MOCK_MONITORED_JOURNEY,
    trainA: {
      ...MOCK_MONITORED_JOURNEY.trainA,
      expectedDelayMinutes: 45,
      runningStatus: 'DELAYED' as const,
    },
  };

  const evalRes = evaluateConnection(journey);

  const planData = useMemo(() => {
    return buildPlanBForJourney(
      journey,
      evalRes.predictedArrivalA,
      evalRes.requiredTransferTotalMinutes
    );
  }, [journey, evalRes.predictedArrivalA, evalRes.requiredTransferTotalMinutes]);

  const sortedTrains = useMemo(() => {
    const valid = planData.availableTrains.filter((tr) => tr.runningStatus !== 'CANCELLED');
    return [...valid].sort((a, b) => {
      if (sortBy === 'earliestArrival') {
        return a.arrivalOffsetMinutes - b.arrivalOffsetMinutes;
      }
      if (sortBy === 'lowestWait') return a.waitingMinutes - b.waitingMinutes;
      if (sortBy === 'earliest') return a.departureTime.localeCompare(b.departureTime);
      return a.travelDurationMinutes - b.travelDurationMinutes;
    });
  }, [planData, sortBy]);

  const mostSuitable = sortedTrains[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#757982] flex-wrap">
            <span>
              {journey.connectingStation} → {journey.trainB.toStation}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{journey.journeyDate}</span>
            <span aria-hidden="true">·</span>
            <DataSourceTag source="SCHEDULED" label="Mock Timetable Data" />
            <RiskStatus status={evalRes.status} lang={lang} size="sm" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E2022] mt-1">{t.planB.title}</h1>
          <p className="text-sm text-[#757982] mt-1">{t.planB.subtitle}</p>
        </div>

        {/* Filters: Earliest arrival (default) | Lowest waiting time | Earliest departure | Fastest */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-white border border-[#E3E5EA] self-start sm:self-auto flex-wrap">
          {(
            [
              { id: 'earliestArrival', label: t.planB.earliestArrival },
              { id: 'lowestWait', label: t.planB.lowestWait },
              { id: 'earliest', label: t.planB.earliest },
              { id: 'fastest', label: t.planB.fastest },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSortBy(f.id)}
              className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                sortBy === f.id
                  ? 'bg-[#F06A54] text-white font-semibold'
                  : 'text-[#52565E] hover:text-[#1E2022]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notice: Criteria & Cancelled trains excluded */}
      <div className="p-3.5 rounded-lg bg-white border border-[#E3E5EA] flex items-center justify-between gap-3 flex-wrap text-xs text-[#52565E]">
        <span className="inline-flex items-center gap-2">
          <Info className="w-4 h-4 text-[#EB5E4C] shrink-0" />
          <span>
            {t.planB.cancelledExcluded}{' '}
            {planData.cancelledTrains.length > 0 && (
              <strong className="text-[#B8281B]">
                ({planData.cancelledTrains.length} cancelled excluded:{' '}
                {planData.cancelledTrains.map((c) => c.trainNumber).join(', ')})
              </strong>
            )}
          </span>
        </span>
        <span className="font-mono-tabular text-[#1E73BE] font-semibold">
          Arrives {evalRes.predictedArrivalA} + {evalRes.requiredTransferTotalMinutes}m transfer
        </span>
      </div>

      {/* Empty State if no qualifying train exists */}
      {sortedTrains.length === 0 ? (
        <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#FDF0ED] border border-[#F5C6BD] text-[#EB5E4C] flex items-center justify-center mx-auto">
            <Train className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-[#1E2022]">{t.planB.emptyTitle}</h2>
          <p className="text-sm text-[#757982] max-w-xl mx-auto leading-relaxed">
            {t.planB.emptySubtitle}
          </p>
          <div className="pt-2 flex items-center justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => navigate('/escape-plan')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>{t.features.escapePlan.title}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/refund')}
              className="px-4 py-2.5 min-h-[42px] rounded-lg border border-[#E3E5EA] hover:bg-[#F6F4F0] text-xs font-semibold text-[#1E2022] cursor-pointer"
            >
              {t.features.refundAssistant.title}
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          {mostSuitable && (
            <PlanBCard
              option={mostSuitable}
              rank={1}
              highlight
              actionLabel={t.features.escapePlan.title}
              onSelectAction={() => navigate('/escape-plan')}
            />
          )}

          {sortedTrains.length > 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sortedTrains.slice(1).map((opt, idx) => (
                <PlanBCard key={opt.id} option={opt} rank={idx + 2} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Alternative Bus & Road Transport Options */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#1E2022]">{t.planB.roadTitle}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {planData.roadOptions.map((road) => {
            const Icon =
              road.mode === 'CAB'
                ? Car
                : road.mode === 'METRO'
                  ? TrainFront
                  : Bus;
            return (
              <div
                key={road.id}
                className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-4 flex items-start gap-3.5"
              >
                <div className="w-10 h-10 rounded-lg bg-[#FDF0ED] border border-[#F5C6BD] text-[#EB5E4C] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 space-y-1">
                  <h3 className="text-sm font-bold text-[#1E2022]">{road.title}</h3>
                  <p className="text-xs text-[#757982]">
                    {road.operatorHint} · {road.departureNote}
                  </p>
                  <p className="text-xs text-[#52565E]">{road.suitabilityNote}</p>
                  <p className="text-xs font-mono-tabular font-semibold text-[#1E73BE] pt-1">
                    {road.estimatedFareRange} · ~{Math.round(road.durationMinutes / 60)}h{' '}
                    {road.durationMinutes % 60}m
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
