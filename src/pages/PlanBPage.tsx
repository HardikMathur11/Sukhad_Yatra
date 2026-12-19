import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bus, Car, Compass, Info, Train, TrainFront } from 'lucide-react';
import { DataSourceTag } from '../components/DataSourceTag';
import { PlanBCard } from '../components/PlanBCard';
import { RiskStatus } from '../components/RiskStatus';
import { Button, Card, CardSkeleton } from '../components/ui';
import { buildPlanBForJourney, MOCK_MONITORED_JOURNEY } from '../data/railwayReference';
import { useTranslation } from '../hooks/useTranslation';
import { fogApiClient } from '../services/fogApiClient';
import { useFogModeStore } from '../store/useFogModeStore';
import { PlanBOption } from '../types/fogMode';
import { evaluateConnection } from '../utils/connectionEngine';

type SortFilter = 'earliestArrival' | 'earliest' | 'lowestWait' | 'fastest';

export const PlanBPage: React.FC = () => {
  const navigate = useNavigate();
  const { journeys, activeJourneyId } = useFogModeStore();
  const { t, lang } = useTranslation();
  const [sortBy, setSortBy] = useState<SortFilter>('earliestArrival');
  const [loadingApi, setLoadingApi] = useState(false);
  const [apiPlanB, setApiPlanB] = useState<{
    timetable_source?: string;
    ai_explanation?: { en: string; hi: string; source: string };
    alternatives?: any[];
  } | null>(null);

  const savedJourney =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  const journey = savedJourney ?? {
    ...MOCK_MONITORED_JOURNEY,
    trainA: {
      ...MOCK_MONITORED_JOURNEY.trainA,
      expectedDelayMinutes: 45,
      runningStatus: 'DELAYED' as const,
    },
  };

  const evalRes = evaluateConnection(journey);

  useEffect(() => {
    if (!savedJourney) {
      setApiPlanB(null);
      return;
    }
    let cancelled = false;
    setLoadingApi(true);
    fogApiClient
      .getPlanB(savedJourney.id)
      .then((res) => {
        if (!cancelled && res) setApiPlanB(res);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingApi(false);
      });
    return () => {
      cancelled = true;
    };
  }, [savedJourney?.id]);

  const planData = useMemo(() => {
    return buildPlanBForJourney(
      journey,
      evalRes.predictedArrivalA,
      evalRes.requiredTransferTotalMinutes
    );
  }, [journey, evalRes.predictedArrivalA, evalRes.requiredTransferTotalMinutes]);

  const sortedTrains: PlanBOption[] = useMemo(() => {
    const apiTrains: PlanBOption[] | null =
      apiPlanB?.alternatives && apiPlanB.alternatives.length > 0
        ? apiPlanB.alternatives.map((alt: any, idx: number): PlanBOption => {
            const durMin = Number(alt.duration_minutes ?? 240 + idx * 30);
            const durStr = `${Math.floor(durMin / 60)}h ${durMin % 60}m`;
            const isCancelled = Boolean(alt.cancelled);
            const delayMin = Number(alt.delay_minutes ?? 0);
            return {
              id: `api-planb-${alt.train_number || idx}`,
              trainNumber: String(alt.train_number || ''),
              trainName: String(alt.name || 'Express Train'),
              fromStation: journey.connectingStation,
              toStation: journey.trainB.toStation,
              departureTime: alt.next_day
                ? `${alt.scheduled_dep} (+1d)`
                : alt.scheduled_dep || '00:00',
              arrivalTime: alt.scheduled_arr || '00:00',
              arrivalOffsetMinutes: Number(alt.arrival_offset_minutes ?? idx * 30),
              waitingMinutes: Number(alt.waiting_minutes ?? Math.max(15, 20 + idx * 15)),
              travelDurationMinutes: durMin,
              expectedDelayMinutes: delayMin,
              runningStatus: isCancelled
                ? 'CANCELLED'
                : delayMin > 0
                  ? 'DELAYED'
                  : 'ON_TIME',
              cancellationStatus: isCancelled ? 'CANCELLED' : 'NOT_CANCELLED',
              isMostSuitable: idx === 0,
              suitabilityLabel:
                idx === 0 ? 'Earliest Arrival' : String(alt.train_type || 'Express'),
              suitabilityReason: [
                alt.train_type || 'Express',
                `Duration ${durStr}`,
                alt.distance_km ? `${alt.distance_km} km` : null,
                alt.halts_count ? `${alt.halts_count} halts` : null,
                alt.platform && alt.platform !== 'TBD' ? `Platform ${alt.platform}` : null,
                alt.source === 'TIMETABLE_LIVE' ? 'Live RailRadar' : 'Scheduled',
              ]
                .filter(Boolean)
                .join(' · '),
            };
          })
        : null;

    const valid = (apiTrains ?? planData.availableTrains).filter(
      (tr) => tr.runningStatus !== 'CANCELLED'
    );
    return [...valid].sort((a, b) => {
      if (sortBy === 'earliestArrival') {
        return a.arrivalOffsetMinutes - b.arrivalOffsetMinutes;
      }
      if (sortBy === 'lowestWait') return a.waitingMinutes - b.waitingMinutes;
      if (sortBy === 'earliest') return a.departureTime.localeCompare(b.departureTime);
      return a.travelDurationMinutes - b.travelDurationMinutes;
    });
  }, [apiPlanB, planData, sortBy, journey.connectingStation, journey.trainB.toStation]);

  const mostSuitable = sortedTrains[0] ?? null;

  return (
    <div className="space-y-6 fm-animate-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[var(--fm-text-secondary)] flex-wrap">
            <span>
              {journey.connectingStation} → {journey.trainB.toStation}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{journey.journeyDate}</span>
            <span aria-hidden="true">·</span>
            <DataSourceTag
              source={apiPlanB?.timetable_source === 'RAILRADAR_TIMETABLE' ? 'LIVE' : 'SCHEDULED'}
              label={
                apiPlanB?.timetable_source === 'RAILRADAR_TIMETABLE'
                  ? 'RailRadar Timetable'
                  : 'Timetable Fallback'
              }
            />
            <RiskStatus status={evalRes.status} lang={lang} size="sm" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)] mt-1">
            {t.planB.title}
          </h1>
          <p className="text-sm text-[var(--fm-text-secondary)] mt-1">{t.planB.subtitle}</p>
        </div>

        {/* Sort Filters */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)] self-start sm:self-auto flex-wrap">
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
              className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                sortBy === f.id
                  ? 'bg-[#176B52] text-white font-semibold'
                  : 'text-[var(--fm-text-secondary)] hover:text-[var(--fm-text)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Risk Context & Recommended Next Action */}
      <RiskStatus
        status={evalRes.status}
        lang={lang}
        variant="card"
        subtitle={`${evalRes.reason} Earliest ready departure from ${journey.connectingStation}: after ${evalRes.predictedArrivalA} + ${evalRes.requiredTransferTotalMinutes}m transfer.`}
      />

      {/* Backend AI Plan B Summary */}
      {apiPlanB?.ai_explanation && (
        <Card padding="sm" className="bg-[#1B5698]/8 border-[#1B5698]/25 flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#1B5698] text-white flex items-center justify-center shrink-0 mt-0.5">
            <Train className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#1B5698]">
              Plan B Recommendation ({apiPlanB.ai_explanation.source})
            </div>
            <p className="text-sm text-[var(--fm-text)] leading-relaxed">
              {lang === 'hi' ? apiPlanB.ai_explanation.hi : apiPlanB.ai_explanation.en}
            </p>
          </div>
        </Card>
      )}

      {/* Criteria Strip */}
      <div className="p-3.5 rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)] flex items-center justify-between gap-3 flex-wrap text-xs text-[var(--fm-text-secondary)]">
        <span className="inline-flex items-center gap-2">
          <Info className="w-4 h-4 text-[#1B5698] shrink-0" />
          <span>
            {t.planB.cancelledExcluded}{' '}
            {planData.cancelledTrains.length > 0 && (
              <strong className="text-[#C62828]">
                ({planData.cancelledTrains.length} cancelled excluded:{' '}
                {planData.cancelledTrains.map((c) => c.trainNumber).join(', ')})
              </strong>
            )}
          </span>
        </span>
        <span className="font-mono-tabular text-[#176B52] font-semibold">
          Arrives {evalRes.predictedArrivalA} + {evalRes.requiredTransferTotalMinutes}m transfer
        </span>
      </div>

      {/* Loading Skeleton while querying backend */}
      {loadingApi ? (
        <div className="space-y-4">
          <CardSkeleton />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        </div>
      ) : sortedTrains.length === 0 ? (
        <Card padding="lg" className="text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#176B52]/10 border border-[#176B52]/20 text-[#176B52] flex items-center justify-center mx-auto">
            <Train className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-[var(--fm-text)]">{t.planB.emptyTitle}</h2>
          <p className="text-sm text-[var(--fm-text-secondary)] max-w-xl mx-auto leading-relaxed">
            {t.planB.emptySubtitle}
          </p>
          <div className="pt-2 flex items-center justify-center gap-3 flex-wrap">
            <Button
              onClick={() => navigate('/escape-plan')}
              leftIcon={<Compass className="w-4 h-4" />}
            >
              {t.features.escapePlan.title}
            </Button>
            <Button variant="outline" onClick={() => navigate('/refund')}>
              {t.features.refundAssistant.title}
            </Button>
          </div>
        </Card>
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
        <h2 className="text-lg font-bold text-[var(--fm-text)]">{t.planB.roadTitle}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {planData.roadOptions.map((road) => {
            const Icon =
              road.mode === 'CAB' ? Car : road.mode === 'METRO' ? TrainFront : Bus;
            return (
              <Card key={road.id} padding="sm" className="flex items-start gap-3.5">
                <div
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                    road.mode === 'CAB'
                      ? 'bg-[#D98218]/10 border-[#D98218]/25 text-[#B45309]'
                      : road.mode === 'METRO'
                        ? 'bg-[#176B52]/10 border-[#176B52]/25 text-[#176B52]'
                        : 'bg-[#1B5698]/10 border-[#1B5698]/25 text-[#1B5698]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 space-y-1">
                  <h3 className="text-sm font-bold text-[var(--fm-text)]">{road.title}</h3>
                  <p className="text-xs text-[var(--fm-text-secondary)]">
                    {road.operatorHint} · {road.departureNote}
                  </p>
                  <p className="text-xs text-[var(--fm-text-secondary)]">{road.suitabilityNote}</p>
                  <p className="text-xs font-mono-tabular font-semibold text-[#1B5698] pt-1">
                    {road.estimatedFareRange} · ~{Math.round(road.durationMinutes / 60)}h{' '}
                    {road.durationMinutes % 60}m
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
};
