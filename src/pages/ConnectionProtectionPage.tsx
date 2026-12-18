import React, { useState } from 'react';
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
  MapPin,
  PlusCircle,
  Share2,
  ShieldCheck,
  Timer,
  Train,
} from 'lucide-react';
import { DataSourceTag } from '../components/DataSourceTag';
import { ProtectionPromiseSection } from '../components/ProtectionPromiseSection';
import { RiskStatus } from '../components/RiskStatus';
import { MOCK_MONITORED_JOURNEY } from '../data/railwayReference';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { ConnectionJourney, TransferProfileId } from '../types/fogMode';
import { evaluateConnection, getStatusMeta } from '../utils/connectionEngine';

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
    updateDelaysAndBuffers,
  } = useFogModeStore();
  const { t, lang } = useTranslation();

  const [mockJourney, setMockJourney] = useState<ConnectionJourney>(MOCK_MONITORED_JOURNEY);

  const savedJourney =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;
  const isMockMode = !savedJourney;
  const journey = savedJourney ?? mockJourney;

  const evalRes = evaluateConnection(journey);
  const meta = getStatusMeta(evalRes.status, lang);

  const handlePatch = (patch: {
    delayA?: number;
    delayB?: number;
    dataAgeMinutes?: number;
    dataUnavailable?: boolean;
    dataSource?: ConnectionJourney['dataSource'];
  }) => {
    if (savedJourney) {
      updateDelaysAndBuffers(savedJourney.id, patch);
      return;
    }

    setMockJourney((prev) => {
      const delayA = patch.delayA ?? prev.trainA.expectedDelayMinutes;
      const delayB = patch.delayB ?? prev.trainB.expectedDelayMinutes;
      return {
        ...prev,
        trainA: {
          ...prev.trainA,
          expectedDelayMinutes: Math.max(0, delayA),
          runningStatus: delayA > 0 ? 'DELAYED' : 'ON_TIME',
        },
        trainB: {
          ...prev.trainB,
          expectedDelayMinutes: Math.max(0, delayB),
          runningStatus: delayB > 0 ? 'DELAYED' : 'ON_TIME',
        },
        lastUpdatedMinutesAgo: patch.dataAgeMinutes ?? 0,
        dataUnavailable: patch.dataUnavailable ?? false,
        dataSource: patch.dataSource ?? 'SIMULATED',
        lastUpdatedAtIso: new Date().toISOString(),
      };
    });
  };

  const timelineBarWidth =
    evalRes.status === 'MISSED'
      ? '100%'
      : evalRes.status === 'RISKY'
        ? '76%'
        : evalRes.status === 'UNCERTAIN'
          ? '55%'
          : '42%';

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
              source={journey.dataSource}
              label={isMockMode ? 'Mock Monitoring Data' : undefined}
            />
          </div>
          <h1 className="text-2xl font-bold text-[#1E2022] mt-1">{t.protection.title}</h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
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

      {/* Mock Preview Notice when no user trip is saved yet */}
      {isMockMode && (
        <div className="p-3.5 sm:p-4 rounded-xl bg-[#FDF0ED] border border-[#F5C6BD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#52565E] leading-relaxed">
            <strong className="text-[#1E2022]">Previewing with Mock Journey Data:</strong> Use the
            controls below to test <strong className="text-[#166E3E]">SAFE</strong>,{' '}
            <strong className="text-[#B45309]">RISKY</strong>,{' '}
            <strong className="text-[#B8281B]">MISSED</strong>, and{' '}
            <strong className="text-[#475569]">UNCERTAIN</strong> states, or add your own trip.
          </p>
          <button
            type="button"
            onClick={() => {
              addJourney({
                ...mockJourney,
                id: `conn-${Date.now()}`,
                dataSource: 'USER_REPORTED',
                lastUpdatedMinutesAgo: 0,
                lastUpdatedAtIso: new Date().toISOString(),
              });
            }}
            className="px-3 py-2 min-h-[38px] rounded-lg border border-[#EB5E4C] bg-white hover:bg-[#FDF0ED] text-xs font-semibold text-[#D94E38] whitespace-nowrap cursor-pointer"
          >
            Save as My Trip
          </button>
        </div>
      )}

      {/* Main Connection Monitoring Card */}
      <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 sm:p-6 space-y-6">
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

        {/* Reusable RiskStatus Summary Card + Quick Recovery Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          <div className="lg:col-span-2">
            <RiskStatus
              status={evalRes.status}
              lang={lang}
              variant="card"
              subtitle={`${t.statusSummary[evalRes.status]} ${t.protection.disclaimer}`}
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
              {evalRes.status === 'UNCERTAIN' ? '--' : `${evalRes.availableSlackMinutes}m`}
            </p>
            <p className="text-[10px] text-[#757982] mt-0.5">
              {evalRes.timeRemainingToTrainBMinutes}m gap before buffers
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">Decision deadline</p>
            <p className="text-xl font-bold font-mono-tabular text-[#1E2022] mt-1 inline-flex items-center gap-1">
              <Timer className="w-4 h-4 text-[#EB5E4C] shrink-0" />
              <span>{evalRes.decisionDeadline}</span>
            </p>
            <p className="text-[10px] text-[#757982] mt-0.5">
              {evalRes.availableSlackMinutes < 0 ? 'Cutoff exceeded' : 'Latest safe arrival'}
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">{t.protection.trainAExpectedArrival}</p>
            <p className="text-xl font-bold font-mono-tabular text-[#1E2022] mt-1">
              {evalRes.predictedArrivalA}
            </p>
            <p className="text-[10px] text-[#757982] mt-0.5 font-mono-tabular">
              Sched {journey.trainA.scheduledTime} (+{journey.trainA.expectedDelayMinutes}m)
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">{t.protection.trainBExpectedDeparture}</p>
            <p className="text-xl font-bold font-mono-tabular text-[#1E2022] mt-1">
              {evalRes.expectedDepartureB}
            </p>
            <p className="text-[10px] text-[#757982] mt-0.5 font-mono-tabular">
              Sched {journey.trainB.scheduledTime} (+{journey.trainB.expectedDelayMinutes}m)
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
            <p className="text-[11px] text-[#757982]">Connecting station</p>
            <p className="text-sm font-bold text-[#1E2022] mt-1.5 leading-snug">
              {journey.connectingStation}
            </p>
            <p className="text-[10px] text-[#757982] mt-0.5 font-mono-tabular">
              {journey.dataUnavailable
                ? 'Feed unavailable'
                : journey.lastUpdatedMinutesAgo === 0
                  ? 'Updated just now'
                  : `Updated ${journey.lastUpdatedMinutesAgo}m ago`}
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
                  Delay: <strong className="text-[#EB5E4C]">+{journey.trainA.expectedDelayMinutes}m</strong>
                </span>
                <span className="font-bold text-[#1E2022]">
                  Arrives {evalRes.predictedArrivalA}
                </span>
              </div>
            </div>

            {/* Arrow Connector 1 */}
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
                  Slack: {evalRes.status === 'UNCERTAIN' ? 'Uncertain' : `${evalRes.availableSlackMinutes}m`}
                </span>
                <span className="text-[#52565E]">Decide by {evalRes.decisionDeadline}</span>
              </div>
            </div>

            {/* Arrow Connector 2 */}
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
                  Delay: <strong>+{journey.trainB.expectedDelayMinutes}m</strong>
                </span>
                <span className="font-bold text-[#1E2022]">
                  Departs {evalRes.expectedDepartureB}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Delay & Risk-State Simulation Controls */}
        <div className="border-t border-[#E3E5EA] pt-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-sm font-bold text-[#1E2022]">
              Simulate Delays & Inspect All 4 Risk States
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
                  +{journey.trainA.expectedDelayMinutes} {t.common.mins}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={180}
                value={journey.trainA.expectedDelayMinutes}
                onChange={(e) => handlePatch({ delayA: Number(e.target.value), dataAgeMinutes: 0, dataUnavailable: false })}
                className="w-full accent-[#EB5E4C]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-[#1E2022]">Train B {t.common.delay}</span>
                <span className="font-mono-tabular font-bold text-[#1E73BE]">
                  +{journey.trainB.expectedDelayMinutes} {t.common.mins}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={120}
                value={journey.trainB.expectedDelayMinutes}
                onChange={(e) => handlePatch({ delayB: Number(e.target.value), dataAgeMinutes: 0, dataUnavailable: false })}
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
                  dataAgeMinutes: 0,
                  dataUnavailable: false,
                  dataSource: 'SCHEDULED',
                })
              }
              className="px-3 py-2 min-h-[38px] rounded-lg border border-[#1D8A4E]/35 bg-[#1D8A4E]/10 hover:bg-[#1D8A4E]/15 text-xs font-semibold text-[#166E3E] cursor-pointer"
            >
              Test SAFE (On Time)
            </button>
            <button
              type="button"
              onClick={() =>
                handlePatch({
                  delayA: 20,
                  delayB: 0,
                  dataAgeMinutes: 2,
                  dataUnavailable: false,
                  dataSource: 'SIMULATED',
                })
              }
              className="px-3 py-2 min-h-[38px] rounded-lg border border-[#F59E0B]/50 bg-[#FEF3C7] hover:bg-[#FDE68A] text-xs font-semibold text-[#B45309] cursor-pointer"
            >
              Test RISKY (+20m)
            </button>
            <button
              type="button"
              onClick={() =>
                handlePatch({
                  delayA: 45,
                  delayB: 0,
                  dataAgeMinutes: 2,
                  dataUnavailable: false,
                  dataSource: 'SIMULATED',
                })
              }
              className="px-3 py-2 min-h-[38px] rounded-lg border border-[#D93829]/35 bg-[#D93829]/10 hover:bg-[#D93829]/15 text-xs font-semibold text-[#B8281B] cursor-pointer"
            >
              Test MISSED (+45m)
            </button>
            <button
              type="button"
              onClick={() =>
                handlePatch({
                  dataAgeMinutes: 22,
                  dataUnavailable: false,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-[#64748B]/35 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-xs font-semibold text-[#475569] cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Test UNCERTAIN (Stale 22m)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                handlePatch({
                  delayA: 0,
                  delayB: 0,
                  dataAgeMinutes: 0,
                  dataUnavailable: false,
                  dataSource: 'SCHEDULED',
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#F6F4F0] text-xs font-medium text-[#1E2022] cursor-pointer"
            >
              <AlertCircle className="w-3.5 h-3.5 text-[#757982]" />
              <span>{t.common.reset}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Dedicated How Fog Mode Protects Your Connection Section */}
      <ProtectionPromiseSection
        protectionState={evalRes.protectionState}
        dataSource={journey.dataSource}
      />
    </div>
  );
};
