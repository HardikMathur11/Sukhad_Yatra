import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  Box,
  Clock,
  Compass,
  Edit3,
  Footprints,
  Languages,
  MapPin,
  PlusCircle,
  RefreshCw,
  Share2,
  ShieldCheck,
  Timer,
  Train,
  WifiOff,
} from 'lucide-react';
import { AdminFogSimulator } from '../components/AdminFogSimulator';
import { DataFreshnessIndicator } from '../components/DataFreshnessIndicator';
import { DataSourceTag } from '../components/DataSourceTag';
import { PlanBCard } from '../components/PlanBCard';
import { ProtectionPromiseSection } from '../components/ProtectionPromiseSection';
import { RiskStatus } from '../components/RiskStatus';
import { TrainTwin3D } from '../components/TrainTwin3D';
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

const PROFILE_OPTIONS: { id: Exclude<TransferProfileId, 'wheelchair' | 'custom'>; label: string; minutes: number }[] = [
  { id: 'fast', label: 'Fast', minutes: 10 },
  { id: 'normal', label: 'Normal', minutes: 15 },
  { id: 'luggage', label: 'Luggage', minutes: 20 },
  { id: 'elderly', label: 'Elderly/Wheelchair', minutes: 25 },
];

const PROFILE_LABELS: Record<TransferProfileId, string> = {
  fast: 'Fast',
  normal: 'Normal',
  luggage: 'Luggage',
  elderly: 'Elderly/Wheelchair',
  wheelchair: 'Wheelchair',
  custom: 'Custom',
};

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

  // Tick every 30s so dataAge and >15m staleness update accurately over time
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const savedJourney =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;
  const isMockMode = !savedJourney;
  const journey = savedJourney ?? mockJourney;

  // Poll backend for live RailRadar delay updates immediately and every 60s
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
    if (evalRes.status !== 'MISSED') return null;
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

        const delayA = patch.delayA !== undefined ? patch.delayA : prev.trainA.expectedDelayMinutes;
        const delayB = patch.delayB !== undefined ? patch.delayB : prev.trainB.expectedDelayMinutes;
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
            lastUpdated:
              patch.lastUpdatedA !== undefined ? patch.lastUpdatedA : ageIso,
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
            lastUpdated:
              patch.lastUpdatedB !== undefined ? patch.lastUpdatedB : ageIso,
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

  const timelineBarWidth =
    evalRes.status === 'MISSED'
      ? '100%'
      : evalRes.status === 'RISKY'
        ? '76%'
        : evalRes.status === 'UNCERTAIN'
          ? '55%'
          : '42%';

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
    <div className="space-y-6">
      {/* Header + Journey Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#757982] flex-wrap">
            <span className="font-mono-tabular">{journey.journeyDate}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#1E2022]">
              <MapPin className="w-3.5 h-3.5 text-[#EB5E4C]" />
              {journey.connectingStation}
            </span>
            <span aria-hidden="true">·</span>
            <DataSourceTag
              source={evalRes.isStaleOrUnavailable ? 'UNAVAILABLE' : journey.dataSource}
              label={
                journey.dataSource === 'SIMULATED'
                  ? `SIMULATED (${evalRes.dataAgeLabel})`
                  : evalRes.isStale
                    ? `Stale Reading (${evalRes.dataAgeLabel})`
                    : evalRes.freshnessState === 'UNAVAILABLE'
                      ? 'Feed Unavailable'
                      : evalRes.freshnessState === 'MISSING'
                        ? 'Missing Telemetry'
                        : isMockMode
                          ? 'Mock Fresh Feed'
                          : undefined
              }
            />
            {journey.dataSource === 'SIMULATED' && (
              <span className="px-2 py-0.5 rounded bg-[#FEF3C7] border border-[#F59E0B]/45 text-[10px] font-bold text-[#B45309]">
                SIMULATED
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-[#1E2022] mt-1">{t.protection.title}</h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Quick English / Hindi Explanation Toggle */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white border border-[#E3E5EA]">
            <Languages className="w-3.5 h-3.5 text-[#EB5E4C] ml-1.5" />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                lang === 'en' ? 'bg-[#F06A54] text-white' : 'text-[#52565E] hover:text-[#1E2022]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                lang === 'hi' ? 'bg-[#F06A54] text-white' : 'text-[#52565E] hover:text-[#1E2022]'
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
              className="px-3 py-2 min-h-[40px] text-xs font-medium border border-[#E3E5EA] rounded-lg bg-white text-[#1E2022]"
            >
              {journeys.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.label}
                </option>
              ))}
            </select>
          )}

          {isMockMode ? (
            <button
              type="button"
              onClick={() => navigate('/add-connection')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{t.features.addConnection.title}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate(`/edit-connection/${journey.id}`)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#F6F4F0] text-xs font-medium text-[#1E2022] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{t.common.edit}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mock Preview Notice */}
      {isMockMode && (
        <div className="p-3.5 sm:p-4 rounded-xl bg-[#FDF0ED] border border-[#F5C6BD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#52565E] leading-relaxed">
            <strong className="text-[#1E2022]">Mock Telemetry Mode:</strong> Use the presets below
            to test fresh, stale (&gt;15m), missing delay, and API-failure states, or add your own
            connection.
          </p>
          <button
            type="button"
            onClick={() => {
              addJourney({
                ...mockJourney,
                id: `conn-${Date.now()}`,
                dataSource: 'USER_REPORTED',
              });
            }}
            className="px-3 py-2 min-h-[38px] rounded-lg border border-[#EB5E4C] bg-white hover:bg-[#FDF0ED] text-xs font-semibold text-[#D94E38] whitespace-nowrap cursor-pointer"
          >
            Save as My Trip
          </button>
        </div>
      )}

      {/* Main Connection Monitoring Card */}
      <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 sm:p-6 space-y-5">
        {/* Top Bar: Journey Title & Reusable RiskStatus */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E3E5EA]">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#EB5E4C]">
              {t.protection.monitoringState}: {t.protectionState[evalRes.protectionState]}
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-[#1E2022] mt-0.5 break-words">
              {journey.label}
            </h2>
          </div>
          <RiskStatus status={evalRes.status} lang={lang} size="lg" />
        </div>

        {/* Honest Data Freshness Indicator */}
        <DataFreshnessIndicator
          evaluation={evalRes}
          trainALastUpdated={journey.trainA.lastUpdated}
          trainBLastUpdated={journey.trainB.lastUpdated}
          apiError={journey.apiError}
          nowMs={nowMs}
          lang={lang}
        />

        {/* Reusable RiskStatus Reason Card (Bilingual English / Hindi) + Recovery Actions */}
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

          <div className="flex flex-wrap lg:flex-col justify-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/plan-b')}
              className="flex-1 lg:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <span>{t.protection.viewPlanB}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <div className="flex gap-2 flex-1 lg:flex-initial">
              <button
                type="button"
                onClick={() => navigate('/escape-plan')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#F6F4F0] text-xs font-semibold text-[#1E2022] whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-[#EB5E4C]" />
                <span>{t.features.escapePlan.title}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/coach-3d')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#FDF0ED] text-xs font-semibold text-[#1E2022] whitespace-nowrap cursor-pointer"
              >
                <Box className="w-3.5 h-3.5 text-[#1E73BE]" />
                <span>3D Map</span>
              </button>
            </div>
          </div>
        </div>

        {/* Core Required Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">{t.protection.availableSlack}</p>
            <p
              className="text-2xl font-bold font-mono-tabular mt-1"
              style={{ color: meta.color }}
            >
              {evalRes.isDataMissingOrUnavailable
                ? '--'
                : evalRes.isStale
                  ? `${evalRes.availableSlackMinutes}m*`
                  : `${evalRes.availableSlackMinutes}m`}
            </p>
            <p className="text-[10px] text-[#757982] mt-0.5">
              {evalRes.isStale
                ? '*Last known (not live)'
                : evalRes.isDataMissingOrUnavailable
                  ? 'Telemetry incomplete'
                  : `${evalRes.timeRemainingToTrainBMinutes}m gap before buffers`}
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">Decision deadline</p>
            <p className="text-xl font-bold font-mono-tabular text-[#1E2022] mt-1 inline-flex items-center gap-1">
              <Timer className="w-4 h-4 text-[#EB5E4C] shrink-0" />
              <span>{evalRes.decisionDeadline}</span>
            </p>
            <p className="text-[10px] text-[#757982] mt-0.5">
              {evalRes.isDataMissingOrUnavailable
                ? 'Verify station timing'
                : evalRes.availableSlackMinutes < 0
                  ? 'Cutoff exceeded'
                  : 'Latest safe arrival'}
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">{t.protection.trainAExpectedArrival}</p>
            <p className="text-xl font-bold font-mono-tabular text-[#1E2022] mt-1">
              {evalRes.predictedArrivalA}
            </p>
            <p className="text-[10px] text-[#757982] mt-0.5 font-mono-tabular">
              Sched {journey.trainA.scheduledTime} ({delayAText})
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">{t.protection.trainBExpectedDeparture}</p>
            <p className="text-xl font-bold font-mono-tabular text-[#1E2022] mt-1">
              {evalRes.expectedDepartureB}
            </p>
            <p className="text-[10px] text-[#757982] mt-0.5 font-mono-tabular">
              Sched {journey.trainB.scheduledTime} ({delayBText})
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">Personal transfer time</p>
            <p className="text-xl font-bold font-mono-tabular text-[#1E2022] mt-1">
              {journey.transferMinutes}m
            </p>
            <p className="text-[10px] text-[#757982] mt-0.5">
              {PROFILE_LABELS[journey.transferProfile]} · {evalRes.requiredTransferTotalMinutes}m total
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">Data freshness</p>
            <p className="text-sm font-bold font-mono-tabular text-[#1E2022] mt-1.5">
              {evalRes.dataAgeLabel}
            </p>
            <p className="text-[10px] text-[#757982] mt-0.5">
              {evalRes.freshnessState === 'FRESH' ? 'Within 15m live window' : 'Not live telemetry'}
            </p>
          </div>
        </div>

        {/* Visual Connection Timeline: Train A arrival -> Platform transfer -> Train B departure */}
        <div className="p-4 sm:p-5 rounded-xl bg-[#F6F4F0] border border-[#E5E2DC] space-y-4">
          <div className="flex items-center justify-between text-xs flex-wrap gap-2">
            <span className="font-bold text-[#1E2022]">
              Connection Timeline: Train A arrival → Platform transfer → Train B departure
            </span>
            <span className="text-[#757982] font-mono-tabular">
              {journey.transferMinutes}m pace + {journey.winterBufferMinutes}m winter +{' '}
              {journey.safetyMarginMinutes}m margin +{' '}
              {journey.platformWalkMinutes + journey.footbridgeMinutes}m walk ={' '}
              <strong className="text-[#1E2022]">{evalRes.requiredTransferTotalMinutes}m</strong>
            </span>
          </div>

          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            {/* Stage 1: Train A Arrival */}
            <div className="flex-1 bg-white border border-[#E3E5EA] rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#EB5E4C]">
                  <Train className="w-3.5 h-3.5" />
                  1. Train A Arrival
                </span>
                <span className="font-mono-tabular text-[#757982]">{journey.trainA.platform}</span>
              </div>
              <p className="text-sm font-bold text-[#1E2022]">{journey.trainA.trainNumberOrName}</p>
              <p className="text-xs text-[#757982]">
                From {journey.trainA.fromStation} → {journey.connectingStation}
              </p>
              <div className="pt-1 flex items-center justify-between gap-2 text-xs font-mono-tabular">
                <span className="text-[#52565E]">
                  Delay: <strong className="text-[#EB5E4C]">{delayAText}</strong>
                </span>
                <span className="font-bold text-[#1E2022]">
                  {evalRes.isStale ? 'Last known ' : 'Arrives '}
                  {evalRes.predictedArrivalA}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center shrink-0 text-[#8C9199]">
              <ArrowDown className="w-4 h-4 md:hidden" />
              <ArrowRight className="w-5 h-5 hidden md:block" />
            </div>

            {/* Stage 2: Platform Transfer */}
            <div className="flex-1 bg-white border border-[#E3E5EA] rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#1E2022]">
                  <Footprints className="w-3.5 h-3.5 text-[#EB5E4C]" />
                  2. Platform Transfer
                </span>
                <span className="font-mono-tabular font-semibold text-[#1E73BE]">
                  {evalRes.requiredTransferTotalMinutes}m needed
                </span>
              </div>
              <p className="text-xs font-semibold text-[#52565E]">{journey.connectingStation}</p>
              <div className="h-2.5 rounded-full bg-[#E3E5EA] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: timelineBarWidth,
                    backgroundColor: meta.color,
                  }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                <span style={{ color: meta.color }} className="font-bold">
                  {evalRes.isDataMissingOrUnavailable
                    ? 'Slack: Unavailable'
                    : `Slack: ${evalRes.availableSlackMinutes}m`}
                </span>
                <span className="text-[#52565E]">Decide by {evalRes.decisionDeadline}</span>
              </div>
            </div>

            <div className="flex items-center justify-center shrink-0 text-[#8C9199]">
              <ArrowDown className="w-4 h-4 md:hidden" />
              <ArrowRight className="w-5 h-5 hidden md:block" />
            </div>

            {/* Stage 3: Train B Departure */}
            <div className="flex-1 bg-white border border-[#E3E5EA] rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#1E73BE]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  3. Train B Departure
                </span>
                <span className="font-mono-tabular text-[#757982]">{journey.trainB.platform}</span>
              </div>
              <p className="text-sm font-bold text-[#1E2022]">{journey.trainB.trainNumberOrName}</p>
              <p className="text-xs text-[#757982]">
                {journey.connectingStation} → {journey.trainB.toStation}
              </p>
              <div className="pt-1 flex items-center justify-between gap-2 text-xs font-mono-tabular">
                <span className="text-[#52565E]">
                  Delay: <strong>{delayBText}</strong>
                </span>
                <span className="font-bold text-[#1E2022]">
                  {evalRes.isStale ? 'Last known ' : 'Departs '}
                  {evalRes.expectedDepartureB}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Immediate Transfer Time Recalculation + Delays & Freshness Demo Controls */}
        <div className="border-t border-[#E3E5EA] pt-5 space-y-5">
          {/* Quick Transfer Profile Switcher */}
          <div className="space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-[#1E2022]">
                Personal Transfer Pace (recalculates immediately)
              </span>
              <span className="text-xs font-mono-tabular text-[#757982]">
                Current: {PROFILE_LABELS[journey.transferProfile]} ({journey.transferMinutes}m)
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PROFILE_OPTIONS.map((opt) => {
                const active = journey.transferProfile === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      handlePatch({
                        transferProfile: opt.id,
                        transferMinutes: opt.minutes,
                      })
                    }
                    className={`px-3 py-1.5 min-h-[36px] rounded-lg border text-xs font-semibold cursor-pointer ${
                      active
                        ? 'bg-[#F06A54] border-[#F06A54] text-white'
                        : 'bg-white border-[#E3E5EA] text-[#1E2022] hover:bg-[#FDF0ED]'
                    }`}
                  >
                    {opt.label}: {opt.minutes}m
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-sm font-bold text-[#1E2022]">
              Simulate Delays, Freshness & Honest Uncertainty
            </h3>
            <button
              type="button"
              onClick={() => navigate('/pickup')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E73BE] hover:underline cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t.features.pickupMode.title}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-[#1E2022]">Train A {t.common.delay}</span>
                <span className="font-mono-tabular font-bold text-[#EB5E4C]">
                  {delayAText}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={180}
                value={journey.trainA.expectedDelayMinutes ?? 0}
                onChange={(e) =>
                  handlePatch({
                    delayA: Number(e.target.value),
                    delayB: journey.trainB.expectedDelayMinutes ?? 0,
                    dataAgeMinutes: 0,
                    dataUnavailable: false,
                    apiError: null,
                  })
                }
                className="w-full accent-[#EB5E4C]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-[#1E2022]">Train B {t.common.delay}</span>
                <span className="font-mono-tabular font-bold text-[#1E73BE]">
                  {delayBText}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={120}
                value={journey.trainB.expectedDelayMinutes ?? 0}
                onChange={(e) =>
                  handlePatch({
                    delayA: journey.trainA.expectedDelayMinutes ?? 0,
                    delayB: Number(e.target.value),
                    dataAgeMinutes: 0,
                    dataUnavailable: false,
                    apiError: null,
                  })
                }
                className="w-full accent-[#1E73BE]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                handlePatch({
                  delayA: 0,
                  delayB: 0,
                  dataAgeMinutes: 2,
                  dataUnavailable: false,
                  apiError: null,
                  dataSource: 'SCHEDULED',
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-[#1D8A4E]/35 bg-[#1D8A4E]/10 hover:bg-[#1D8A4E]/15 text-xs font-semibold text-[#166E3E] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Fresh SAFE (2m ago)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                handlePatch({
                  delayA: 15,
                  delayB: 0,
                  dataAgeMinutes: 2,
                  dataUnavailable: false,
                  apiError: null,
                  dataSource: 'SIMULATED',
                })
              }
              className="px-3 py-2 min-h-[38px] rounded-lg border border-[#F59E0B]/50 bg-[#FEF3C7] hover:bg-[#FDE68A] text-xs font-semibold text-[#B45309] cursor-pointer"
            >
              Fresh RISKY (+15m)
            </button>
            <button
              type="button"
              onClick={() =>
                handlePatch({
                  delayA: 45,
                  delayB: 0,
                  dataAgeMinutes: 2,
                  dataUnavailable: false,
                  apiError: null,
                  dataSource: 'SIMULATED',
                })
              }
              className="px-3 py-2 min-h-[38px] rounded-lg border border-[#D93829]/35 bg-[#D93829]/10 hover:bg-[#D93829]/15 text-xs font-semibold text-[#B8281B] cursor-pointer"
            >
              Fresh MISSED (+45m)
            </button>
            <button
              type="button"
              onClick={() =>
                handlePatch({
                  delayA: journey.trainA.expectedDelayMinutes ?? 15,
                  delayB: journey.trainB.expectedDelayMinutes ?? 0,
                  dataAgeMinutes: 22,
                  dataUnavailable: false,
                  apiError: null,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-[#64748B]/35 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-xs font-semibold text-[#475569] cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Mock Stale (22m ago → UNCERTAIN)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                handlePatch({
                  delayA: null,
                  dataAgeMinutes: 1,
                  dataUnavailable: false,
                  apiError: null,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-[#64748B]/35 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-xs font-semibold text-[#475569] cursor-pointer"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Mock Missing Delay</span>
            </button>
            <button
              type="button"
              onClick={() =>
                handlePatch({
                  dataUnavailable: true,
                  apiError: 'NTES status timeout (503)',
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-[#D93829]/35 bg-[#D93829]/10 hover:bg-[#D93829]/15 text-xs font-semibold text-[#B8281B] cursor-pointer"
            >
              <WifiOff className="w-3.5 h-3.5" />
              <span>Simulate API Failure</span>
            </button>
          </div>
        </div>
      </section>

      {/* Fog Mode 3D Train Twin connected to single riskState */}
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

      {/* Admin-Only Fog Replay Simulator (5 Scenarios driving dashboard live) */}
      <AdminFogSimulator onApplyFrame={handleApplySimulatorFrame} />

      {/* Automatic Plan B Suggestions when connection is MISSED */}
      {evalRes.status === 'MISSED' && missedPlanB && (
        <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#1E2022]">{t.planB.title}</h2>
              <p className="text-xs text-[#757982]">{t.planB.cancelledExcluded}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/plan-b')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E73BE] hover:underline cursor-pointer"
            >
              <span>View all Plan B & road options</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {missedPlanB.availableTrains.length === 0 ? (
            <div className="p-5 rounded-xl bg-[#F6F4F0] border border-[#E5E2DC] space-y-2 text-center">
              <p className="text-sm font-bold text-[#1E2022]">{t.planB.emptyTitle}</p>
              <p className="text-xs text-[#52565E]">{t.planB.emptySubtitle}</p>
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
        </section>
      )}

      {/* Dedicated How Fog Mode Protects Your Connection Section */}
      <ProtectionPromiseSection
        protectionState={evalRes.protectionState}
        dataSource={journey.dataSource}
      />
    </div>
  );
};
