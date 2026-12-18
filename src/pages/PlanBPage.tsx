import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bus,
  Car,
  CheckCircle2,
  Compass,
  Info,
  Train,
  TrainFront,
} from 'lucide-react';
import { DataSourceTag } from '../components/DataSourceTag';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { buildPlanBForJourney } from '../data/railwayReference';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { evaluateConnection } from '../utils/connectionEngine';

type SortFilter = 'lowestWait' | 'earliest' | 'fastest';

export const PlanBPage: React.FC = () => {
  const navigate = useNavigate();
  const { journeys, activeJourneyId } = useFogModeStore();
  const { t } = useTranslation();
  const [sortBy, setSortBy] = useState<SortFilter>('lowestWait');

  const journey =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  const evalRes = journey ? evaluateConnection(journey) : null;

  const planData = useMemo(() => {
    if (!journey || !evalRes) return null;
    return buildPlanBForJourney(journey, evalRes.predictedArrivalA);
  }, [journey, evalRes]);

  const sortedTrains = useMemo(() => {
    if (!planData) return [];
    const valid = planData.availableTrains.filter((tr) => tr.runningStatus !== 'CANCELLED');
    return [...valid].sort((a, b) => {
      if (sortBy === 'lowestWait') return a.waitingMinutes - b.waitingMinutes;
      if (sortBy === 'earliest') return a.departureTime.localeCompare(b.departureTime);
      return a.travelDurationMinutes - b.travelDurationMinutes;
    });
  }, [planData, sortBy]);

  if (!journey || !evalRes || !planData) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-[#1E2022]">{t.planB.title}</h1>
        <EmptyConnectionState />
      </div>
    );
  }

  const mostSuitable =
    sortedTrains.find((tr) => tr.isMostSuitable) ?? sortedTrains[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#757982]">
            <span>
              {journey.connectingStation} → {journey.trainB.toStation}
            </span>
            <span aria-hidden="true">·</span>
            <DataSourceTag source="SCHEDULED" label="Reference Schedule Options" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E2022] mt-1">{t.planB.title}</h1>
          <p className="text-sm text-[#757982] mt-1">{t.planB.subtitle}</p>
        </div>

        {/* Filters: Fastest | Earliest departure | Lowest waiting time */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-white border border-[#E3E5EA] self-start sm:self-auto">
          {(
            [
              { id: 'fastest', label: t.planB.fastest },
              { id: 'earliest', label: t.planB.earliest },
              { id: 'lowestWait', label: t.planB.lowestWait },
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

      {/* Notice: Cancelled trains excluded */}
      <div className="p-3.5 rounded-lg bg-white border border-[#E3E5EA] flex items-center justify-between gap-3 flex-wrap text-xs text-[#52565E]">
        <span className="inline-flex items-center gap-2">
          <Info className="w-4 h-4 text-[#EB5E4C] shrink-0" />
          <span>{t.planB.cancelledExcluded}</span>
        </span>
        <span className="font-mono-tabular text-[#1E73BE] font-semibold">
          Train A {t.common.expected}: {evalRes.predictedArrivalA}
        </span>
      </div>

      {/* Most Suitable Option Highlight */}
      {mostSuitable && (
        <section className="bg-white border-2 border-[#EB5E4C] shadow-[0_1px_6px_rgba(235,94,76,0.12)] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#EB5E4C]">
              <CheckCircle2 className="w-4 h-4 text-[#1D8A4E]" />
              <span>{t.planB.mostSuitable}</span>
            </span>
            <span className="text-xs font-semibold text-[#1D8A4E]">
              {mostSuitable.suitabilityLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
            <div className="md:col-span-2">
              <p className="text-lg font-bold text-[#1E2022]">
                <span className="font-mono-tabular text-[#EB5E4C]">{mostSuitable.trainNumber}</span>{' '}
                {mostSuitable.trainName}
              </p>
              <p className="text-xs text-[#757982] mt-1">
                {mostSuitable.fromStation} → {mostSuitable.toStation}
              </p>
              <p className="text-xs text-[#1E2022] mt-2 font-medium">
                {mostSuitable.suitabilityReason}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono-tabular">
              <div>
                <span className="text-[#757982] font-sans block">Departure</span>
                <strong className="text-base text-[#1E2022]">{mostSuitable.departureTime}</strong>
              </div>
              <div>
                <span className="text-[#757982] font-sans block">Arrival</span>
                <strong className="text-base text-[#1E2022]">{mostSuitable.arrivalTime}</strong>
              </div>
              <div>
                <span className="text-[#757982] font-sans block">Wait Time</span>
                <strong className="text-[#EB5E4C]">{mostSuitable.waitingMinutes}m</strong>
              </div>
              <div>
                <span className="text-[#757982] font-sans block">Est. Fare</span>
                <strong className="text-[#1E2022]">{mostSuitable.estimatedFareInr ?? 'N/A'}</strong>
              </div>
            </div>

            <div className="flex md:justify-end">
              <button
                type="button"
                onClick={() => navigate('/escape-plan')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{t.features.escapePlan.title}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Available Alternative Trains */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sortedTrains.map((opt) => (
          <article
            key={opt.id}
            className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-mono-tabular font-bold text-[#EB5E4C]">
                  <Train className="w-3.5 h-3.5" />
                  {opt.trainNumber}
                </span>
                <h2 className="text-sm font-bold text-[#1E2022] mt-0.5">{opt.trainName}</h2>
              </div>
              <span
                className={`text-xs font-semibold ${
                  opt.runningStatus === 'ON_TIME' ? 'text-[#1D8A4E]' : 'text-[#E07A22]'
                }`}
              >
                {opt.runningStatus === 'ON_TIME'
                  ? 'On Time'
                  : `+${opt.expectedDelayMinutes}m ${t.common.delay}`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-[#F6F4F0] border border-[#E5E2DC] text-xs font-mono-tabular">
              <div>
                <span className="text-[#757982] font-sans block">Dep</span>
                <strong className="text-[#1E2022]">{opt.departureTime}</strong>
              </div>
              <div>
                <span className="text-[#757982] font-sans block">Arr</span>
                <strong className="text-[#1E2022]">{opt.arrivalTime}</strong>
              </div>
              <div>
                <span className="text-[#757982] font-sans block">Wait</span>
                <strong className="text-[#EB5E4C]">{opt.waitingMinutes}m</strong>
              </div>
            </div>

            <div className="text-xs space-y-1">
              <div className="flex items-center justify-between text-[#52565E]">
                <span>Suitability:</span>
                <strong className="text-[#1E2022]">{opt.suitabilityLabel}</strong>
              </div>
              {opt.estimatedFareInr && (
                <div className="flex items-center justify-between text-[#52565E]">
                  <span>Est. Fare:</span>
                  <strong className="font-mono-tabular text-[#1E2022]">
                    {opt.estimatedFareInr}
                  </strong>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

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
