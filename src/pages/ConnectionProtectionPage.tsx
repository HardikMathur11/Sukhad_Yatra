import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Box,
  Compass,
  Edit3,
  Languages,
  MapPin,
  PlusCircle,
  RefreshCw,
} from 'lucide-react';
import { AdminFogSimulator } from '../components/AdminFogSimulator';
import { DataFreshnessIndicator } from '../components/DataFreshnessIndicator';
import { DataSourceTag } from '../components/DataSourceTag';
import { PlanBCard } from '../components/PlanBCard';
import { ProtectionPromiseSection } from '../components/ProtectionPromiseSection';
import { RiskStatus } from '../components/RiskStatus';
import { TrainTwin3D } from '../components/TrainTwin3D';
import { ConnectionSummaryMetrics } from '../components/protection/ConnectionSummaryMetrics';
import { ConnectionTimeline } from '../components/protection/ConnectionTimeline';
import { DelayTestControls } from '../components/protection/DelayTestControls';
import { Badge, Button, Card } from '../components/ui';
import { buildPlanBForJourney, MOCK_MONITORED_JOURNEY } from '../data/railwayReference';
import { useTranslation } from '../hooks/useTranslation';
import { formatBilingualExplanation } from '../i18n/translations';
import { buildSmartAlert } from '../services/alertService';
import { useFogModeStore } from '../store/useFogModeStore';
import {
  ConnectionJourney,
  ConnectionStatus,
  SimulationKeyframe,
  TransferProfileId,
} from '../types/fogMode';
import {
  evaluateConnection,
  getStatusMeta,
  TRANSFER_PROFILE_MINUTES,
} from '../utils/connectionEngine';

export const ConnectionProtectionPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    journeys,
    activeJourneyId,
    setActiveJourney,
    addJourney,
    syncJourneyWithBackend,
    updateDelaysAndBuffers,
    receiveAlert,
  } = useFogModeStore();
  const { t, lang, setLanguage } = useTranslation();

  const [mockJourney, setMockJourney] = useState<ConnectionJourney>(MOCK_MONITORED_JOURNEY);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const savedJourney =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;
  const isMockMode = !savedJourney;
  const journey = savedJourney ?? mockJourney;

  useEffect(() => {
    if (!savedJourney) return;
    void syncJourneyWithBackend(savedJourney.id);
    const timer = window.setInterval(() => {
      void syncJourneyWithBackend(savedJourney.id);
    }, 60000);
    return () => window.clearInterval(timer);
  }, [savedJourney?.id, syncJourneyWithBackend]);

  const evalRes = evaluateConnection(journey, nowMs);
  const meta = getStatusMeta(evalRes.status, lang);
  const bilingual = formatBilingualExplanation(lang, evalRes, journey);

  const missedPlanB = useMemo(() => {
    if (evalRes.status !== 'MISSED' && evalRes.status !== 'RISKY') return null;
    return buildPlanBForJourney(
      journey,
      evalRes.predictedArrivalA,
      evalRes.requiredTransferTotalMinutes
    );
  }, [evalRes.status, evalRes.predictedArrivalA, evalRes.requiredTransferTotalMinutes, journey]);

  const handlePatch = useCallback(
    (patch: {
      delayA?: number | null;
      delayB?: number | null;
      transferProfile?: TransferProfileId;
      transferMinutes?: number;
      dataAgeMinutes?: number;
      lastUpdatedA?: string | null;
      lastUpdatedB?: string | null;
      dataUnavailable?: boolean;
      apiError?: string | null;
      dataSource?: ConnectionJourney['dataSource'];
    }) => {
      const currentNow = Date.now();
      setNowMs(currentNow);

      if (savedJourney) {
        updateDelaysAndBuffers(savedJourney.id, patch);
        return;
      }

      setMockJourney((prev) => {
        const prevEval = evaluateConnection(prev, currentNow);
        const prevKnown: Exclude<ConnectionStatus, 'UNCERTAIN'> | undefined =
          prevEval.status !== 'UNCERTAIN' ? prevEval.status : prev.lastKnownStatus;

        const delayA =
          patch.delayA !== undefined ? patch.delayA : prev.trainA.expectedDelayMinutes;
        const delayB =
          patch.delayB !== undefined ? patch.delayB : prev.trainB.expectedDelayMinutes;
        const ageIso =
          patch.dataAgeMinutes !== undefined
            ? new Date(currentNow - Math.max(0, patch.dataAgeMinutes) * 60000).toISOString()
            : new Date(currentNow).toISOString();

        const nextProfile = patch.transferProfile ?? prev.transferProfile;
        const nextTransferMins =
          patch.transferMinutes ??
          (patch.transferProfile && patch.transferProfile !== 'custom'
            ? TRANSFER_PROFILE_MINUTES[patch.transferProfile]
            : prev.transferMinutes);

        const isUnavailable = Boolean(patch.dataUnavailable || patch.apiError);

        const next: ConnectionJourney = {
          ...prev,
          trainA: {
            ...prev.trainA,
            expectedDelayMinutes:
              delayA === null || delayA === undefined ? delayA : Math.max(0, delayA),
            lastUpdated: patch.lastUpdatedA !== undefined ? patch.lastUpdatedA : ageIso,
            runningStatus: isUnavailable
              ? 'UNAVAILABLE'
              : (delayA ?? 0) > 0
                ? 'DELAYED'
                : 'ON_TIME',
          },
          trainB: {
            ...prev.trainB,
            expectedDelayMinutes:
              delayB === null || delayB === undefined ? delayB : Math.max(0, delayB),
            lastUpdated: patch.lastUpdatedB !== undefined ? patch.lastUpdatedB : ageIso,
            runningStatus: isUnavailable
              ? 'UNAVAILABLE'
              : (delayB ?? 0) > 0
                ? 'DELAYED'
                : 'ON_TIME',
          },
          transferProfile: nextProfile,
          transferMinutes: nextTransferMins,
          lastUpdatedMinutesAgo: patch.dataAgeMinutes ?? 0,
          lastUpdatedAtIso: ageIso,
          dataUnavailable: patch.dataUnavailable ?? false,
          apiError: patch.apiError !== undefined ? patch.apiError : null,
          lastKnownStatus: prevKnown,
          dataSource: patch.dataSource ?? 'SIMULATED',
        };

        const nextEval = evaluateConnection(next, currentNow);
        if (nextEval.status !== prevEval.status) {
          receiveAlert(
            buildSmartAlert(next, nextEval, {
              prevStatus: prevEval.status,
              lang,
              source: 'MOCK_LOCAL',
            })
          );
        }
        return {
          ...next,
          lastKnownStatus: nextEval.status !== 'UNCERTAIN' ? nextEval.status : prevKnown,
        };
      });
    },
    [savedJourney, updateDelaysAndBuffers, receiveAlert, lang]
  );

  const handleApplySimulatorFrame = useCallback(
    (frame: SimulationKeyframe) => {
      handlePatch({
        delayA: frame.trainADelay,
        delayB: frame.trainBDelay,
        dataAgeMinutes: frame.dataAgeMinutes,
        dataUnavailable: Boolean(frame.dataUnavailable),
        apiError: null,
        dataSource: 'SIMULATED',
      });
    },
    [handlePatch]
  );

  const delayAText =
    journey.trainA.expectedDelayMinutes === null ||
    journey.trainA.expectedDelayMinutes === undefined
      ? 'Missing'
      : `+${journey.trainA.expectedDelayMinutes}m`;

  const delayBText =
    journey.trainB.expectedDelayMinutes === null ||
    journey.trainB.expectedDelayMinutes === undefined
      ? 'Missing'
      : `+${journey.trainB.expectedDelayMinutes}m`;

  return (
    <div className="space-y-8 fm-animate-page">
      {/* Header + Journey Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[var(--fm-text-secondary)] flex-wrap">
            <span className="font-mono-tabular">{journey.journeyDate}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--fm-text)]">
              <MapPin className="w-3.5 h-3.5 text-[#176B52]" />
              {journey.connectingStation}
            </span>
            <span aria-hidden="true">·</span>
            <DataSourceTag
              source={evalRes.isStaleOrUnavailable ? 'UNAVAILABLE' : journey.dataSource}
              label={
                journey.dataSource === 'SIMULATED'
                  ? `Demo Mode (${evalRes.dataAgeLabel})`
                  : evalRes.isStale
                    ? `Old Update (${evalRes.dataAgeLabel})`
                    : evalRes.freshnessState === 'UNAVAILABLE'
                      ? 'Live Status Offline'
                      : evalRes.freshnessState === 'MISSING'
                        ? 'Timing Missing'
                        : isMockMode
                          ? 'Sample Trip'
                          : undefined
              }
            />
            {journey.dataSource === 'SIMULATED' && (
              <Badge tone="blue">DEMO</Badge>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)] mt-1">
            {t.protection.title}
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {savedJourney && (
            <Button
              variant="outline"
              size="sm"
              loading={refreshing}
              onClick={async () => {
                setRefreshing(true);
                await syncJourneyWithBackend(savedJourney.id);
                setNowMs(Date.now());
                setRefreshing(false);
              }}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Sync
            </Button>
          )}

          {/* Quick English / Hindi Explanation Toggle */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)]">
            <Languages className="w-3.5 h-3.5 text-[#176B52] ml-1.5" />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                lang === 'en'
                  ? 'bg-[#176B52] text-white'
                  : 'text-[var(--fm-text-secondary)] hover:text-[var(--fm-text)]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                lang === 'hi'
                  ? 'bg-[#176B52] text-white'
                  : 'text-[var(--fm-text-secondary)] hover:text-[var(--fm-text)]'
              }`}
            >
              हिन्दी
            </button>
          </div>

          {journeys.length > 1 && savedJourney && (
            <select
              aria-label="Select Journey"
              value={savedJourney.id}
              onChange={(e) => setActiveJourney(e.target.value)}
              className="px-3 py-2 min-h-[38px] text-xs font-medium border border-[var(--fm-border)] rounded-xl bg-[var(--fm-surface)] text-[var(--fm-text)]"
            >
              {journeys.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.label}
                </option>
              ))}
            </select>
          )}

          {isMockMode ? (
            <Button
              size="sm"
              onClick={() => navigate('/add-connection')}
              leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
            >
              {t.features.addConnection.title}
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/edit-connection/${journey.id}`)}
              leftIcon={<Edit3 className="w-3.5 h-3.5" />}
            >
              {t.common.edit}
            </Button>
          )}
        </div>
      </div>

      {/* Sample Preview Notice */}
      {isMockMode && (
        <div className="p-4 rounded-xl bg-[#176B52]/8 border border-[#176B52]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[var(--fm-text)] leading-relaxed">
            <strong>Sample Preview:</strong> Try the delay buttons below to see how SAFE, RISKY,
            and MISSED alerts work, or add your own train trip.
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              addJourney({
                ...mockJourney,
                id: `conn-${Date.now()}`,
                dataSource: 'USER_REPORTED',
              });
            }}
          >
            Save as My Trip
          </Button>
        </div>
      )}

      {/* Main Connection Decision Banner */}
      <Card padding="lg" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--fm-border)]">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#176B52]">
              {t.protection.monitoringState}: {t.protectionState[evalRes.protectionState]}
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--fm-text)] mt-0.5 break-words">
              {journey.label}
            </h2>
          </div>
          <RiskStatus status={evalRes.status} lang={lang} size="lg" />
        </div>

        {/* Risk Explanation + Action Stack */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          <div className="lg:col-span-2">
            <RiskStatus
              status={evalRes.status}
              lang={lang}
              variant="card"
              subtitle={`${bilingual.detail} ${bilingual.nextAction}`}
              className="h-full"
            />
          </div>

          <div className="flex flex-wrap lg:flex-col justify-center gap-2.5">
            <Button
              onClick={() => navigate('/plan-b')}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              className="flex-1 lg:flex-initial"
            >
              {t.protection.viewPlanB}
            </Button>
            <div className="flex gap-2 flex-1 lg:flex-initial">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/escape-plan')}
                leftIcon={<Compass className="w-3.5 h-3.5 text-[#D98218]" />}
                className="flex-1"
              >
                {t.features.escapePlan.title}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/coach-3d')}
                leftIcon={<Box className="w-3.5 h-3.5 text-[#1B5698]" />}
                className="flex-1"
              >
                3D Map
              </Button>
            </div>
          </div>
        </div>

        <DataFreshnessIndicator
          evaluation={evalRes}
          trainALastUpdated={journey.trainA.lastUpdated}
          trainBLastUpdated={journey.trainB.lastUpdated}
          apiError={journey.apiError}
          nowMs={nowMs}
          lang={lang}
        />
      </Card>

      {/* Un-nested 4-Tile Metric Strip & Timeline */}
      <ConnectionSummaryMetrics
        journey={journey}
        evaluation={evalRes}
        delayAText={delayAText}
        delayBText={delayBText}
        statusColor={meta.color}
      />

      <ConnectionTimeline
        journey={journey}
        evaluation={evalRes}
        delayAText={delayAText}
        delayBText={delayBText}
        statusColor={meta.color}
      />

      {/* Desktop Side-by-Side Workspace: Delay Controls beside Interactive 3D Train Twin */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <Card padding="lg" className="xl:col-span-5 flex flex-col justify-between">
          <DelayTestControls
            journey={journey}
            delayAText={delayAText}
            delayBText={delayBText}
            onPatch={handlePatch}
            onOpenPickup={() => navigate('/pickup')}
          />
        </Card>

        <div className="xl:col-span-7">
          <TrainTwin3D
            riskState={evalRes.status}
            lastKnownStatus={evalRes.lastKnownStatus}
            trainALabel={journey.trainA.trainNumber || journey.trainA.trainNumberOrName}
            trainBLabel={journey.trainB.trainNumber || journey.trainB.trainNumberOrName}
            stationName={journey.connectingStation}
            predictedArrivalA={evalRes.predictedArrivalA}
            expectedDepartureB={evalRes.expectedDepartureB}
            dataAgeLabel={evalRes.dataAgeLabel}
            lang={lang}
          />
        </div>
      </div>

      {/* Admin-Only Fog Replay Simulator */}
      <AdminFogSimulator onApplyFrame={handleApplySimulatorFrame} />

      {/* Automatic Plan B Suggestions when connection is RISKY or MISSED */}
      {(evalRes.status === 'MISSED' || evalRes.status === 'RISKY') && missedPlanB && (
        <Card padding="md" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[var(--fm-text)]">{t.planB.title}</h2>
              <p className="text-xs text-[var(--fm-text-secondary)]">{t.planB.cancelledExcluded}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/plan-b')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#176B52] hover:underline cursor-pointer"
            >
              <span>View all Plan B &amp; road options</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {missedPlanB.availableTrains.length === 0 ? (
            <div className="p-5 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-2 text-center">
              <p className="text-sm font-bold text-[var(--fm-text)]">{t.planB.emptyTitle}</p>
              <p className="text-xs text-[var(--fm-text-secondary)]">{t.planB.emptySubtitle}</p>
            </div>
          ) : (
            <PlanBCard
              option={missedPlanB.availableTrains[0]}
              rank={1}
              highlight
              actionLabel={t.protection.viewPlanB}
              onSelectAction={() => navigate('/plan-b')}
            />
          )}
        </Card>
      )}

      <ProtectionPromiseSection
        protectionState={evalRes.protectionState}
        dataSource={journey.dataSource}
      />
    </div>
  );
};
