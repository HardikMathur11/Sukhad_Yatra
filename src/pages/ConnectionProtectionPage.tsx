import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Box,
  Clock,
  Compass,
  Edit3,
  Share2,
  ShieldCheck,
  Train,
} from 'lucide-react';
import { DataSourceTag } from '../components/DataSourceTag';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { ProtectionPromiseSection } from '../components/ProtectionPromiseSection';
import { StatusBadge } from '../components/StatusBadge';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { evaluateConnection, getStatusMeta } from '../utils/connectionEngine';

export const ConnectionProtectionPage: React.FC = () => {
  const navigate = useNavigate();
  const { journeys, activeJourneyId, setActiveJourney, updateDelaysAndBuffers } =
    useFogModeStore();
  const { t, lang } = useTranslation();

  const journey =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  if (!journey) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-[#1E2022]">{t.protection.title}</h1>
        <EmptyConnectionState />
        <ProtectionPromiseSection />
      </div>
    );
  }

  const evalRes = evaluateConnection(journey);
  const meta = getStatusMeta(evalRes.status, lang);

  return (
    <div className="space-y-6">
      {/* Header + Journey Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#757982]">
            <span className="font-mono-tabular">{journey.journeyDate}</span>
            <span aria-hidden="true">·</span>
            <DataSourceTag source={journey.dataSource} />
          </div>
          <h1 className="text-2xl font-bold text-[#1E2022] mt-1">{t.protection.title}</h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {journeys.length > 1 && (
            <select
              aria-label="Select Journey"
              value={journey.id}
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
          <button
            type="button"
            onClick={() => navigate(`/edit-connection/${journey.id}`)}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#F6F4F0] text-xs font-medium text-[#1E2022] cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{t.common.edit}</span>
          </button>
        </div>
      </div>

      {/* Prominent Connection Protection Card */}
      <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E3E5EA]">
          <div>
            <p className="text-xs font-semibold text-[#EB5E4C]">
              {t.protection.monitoringState}: {t.protectionState[evalRes.protectionState]}
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-[#1E2022] mt-1">{journey.label}</h2>
          </div>
          <StatusBadge status={evalRes.status} lang={lang} />
        </div>

        {/* Clear Status Explanation Banner */}
        <div
          className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${meta.bgSoft} ${meta.borderSoft}`}
        >
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#1E2022]">{t.statusSummary[evalRes.status]}</p>
            <p className="text-xs text-[#52565E]">
              {t.protection.disclaimer}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => navigate('/plan-b')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <span>{t.protection.viewPlanB}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/escape-plan')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#F6F4F0] text-xs font-semibold text-[#1E2022] whitespace-nowrap cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-[#EB5E4C]" />
              <span>{t.features.escapePlan.title}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/coach-3d')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#FDF0ED] text-xs font-semibold text-[#1E2022] whitespace-nowrap cursor-pointer"
            >
              <Box className="w-3.5 h-3.5 text-[#1E73BE]" />
              <span>{t.features.coach3d.title}</span>
            </button>
          </div>
        </div>

        {/* Core Required Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">{t.protection.availableSlack}</p>
            <p
              className="text-2xl font-bold font-mono-tabular mt-1"
              style={{ color: meta.color }}
            >
              {evalRes.availableSlackMinutes}m
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">{t.protection.timeRemaining}</p>
            <p className="text-xl font-bold font-mono-tabular text-[#1E2022] mt-1">
              {evalRes.timeRemainingToTrainBMinutes}m
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">{t.protection.trainAExpectedArrival}</p>
            <p className="text-xl font-bold font-mono-tabular text-[#1E2022] mt-1">
              {evalRes.predictedArrivalA}
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">{t.protection.trainBExpectedDeparture}</p>
            <p className="text-xl font-bold font-mono-tabular text-[#1E2022] mt-1">
              {evalRes.expectedDepartureB}
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">{t.protection.requiredTransferTime}</p>
            <p className="text-xl font-bold font-mono-tabular text-[#1E2022] mt-1">
              {evalRes.requiredTransferTotalMinutes}m
            </p>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E5E2DC] bg-[#F6F4F0]">
            <p className="text-[11px] text-[#757982]">{t.protection.latestUpdate}</p>
            <p className="text-sm font-bold font-mono-tabular text-[#1E2022] mt-1.5">
              {journey.dataUnavailable
                ? 'Unavailable'
                : journey.lastUpdatedMinutesAgo === 0
                  ? 'Just now'
                  : `${journey.lastUpdatedMinutesAgo}m ago`}
            </p>
          </div>
        </div>

        {/* Visual 2D Journey Timeline: Train A -> Connecting Station -> Train B */}
        <div className="p-4 rounded-xl bg-[#F6F4F0] border border-[#E5E2DC] space-y-4">
          <div className="flex items-center justify-between text-xs flex-wrap gap-2">
            <span className="font-semibold text-[#1E2022]">
              2D Connection Timeline
            </span>
            <span className="text-[#757982] font-mono-tabular">
              Transfer {journey.transferMinutes}m + Winter {journey.winterBufferMinutes}m + Safety{' '}
              {journey.safetyMarginMinutes}m + Walk{' '}
              {journey.platformWalkMinutes + journey.footbridgeMinutes}m ={' '}
              <strong className="text-[#1E2022]">{evalRes.requiredTransferTotalMinutes}m</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            {/* Train A Node */}
            <div className="bg-white border border-[#E3E5EA] rounded-lg p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs text-[#757982]">
                <span className="inline-flex items-center gap-1 font-semibold text-[#EB5E4C]">
                  <Train className="w-3.5 h-3.5" />
                  {t.common.trainA}
                </span>
                <span className="font-mono-tabular">{journey.trainA.platform}</span>
              </div>
              <p className="text-sm font-bold text-[#1E2022]">{journey.trainA.trainNumberOrName}</p>
              <p className="text-xs text-[#757982]">{journey.trainA.fromStation}</p>
              <p className="text-xs font-mono-tabular text-[#1E2022] pt-1">
                {t.common.scheduled} {journey.trainA.scheduledTime} · {t.common.delay} +
                {journey.trainA.expectedDelayMinutes}m → <strong>{evalRes.predictedArrivalA}</strong>
              </p>
            </div>

            {/* Connecting Station Interchange Bar */}
            <div className="bg-white border border-[#E3E5EA] rounded-lg p-3.5 text-center space-y-1.5">
              <p className="text-xs font-bold text-[#1E2022]">{journey.connectingStation}</p>
              <div className="h-2 rounded-full bg-[#E3E5EA] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width:
                      evalRes.status === 'MISSED'
                        ? '100%'
                        : evalRes.status === 'RISKY'
                          ? '72%'
                          : '45%',
                    backgroundColor: meta.color,
                  }}
                />
              </div>
              <p className="text-xs font-mono-tabular" style={{ color: meta.color }}>
                {t.protection.availableSlack}: <strong>{evalRes.availableSlackMinutes}m</strong>
              </p>
            </div>

            {/* Train B Node */}
            <div className="bg-white border border-[#E3E5EA] rounded-lg p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs text-[#757982]">
                <span className="inline-flex items-center gap-1 font-semibold text-[#EB5E4C]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {t.common.trainB}
                </span>
                <span className="font-mono-tabular">{journey.trainB.platform}</span>
              </div>
              <p className="text-sm font-bold text-[#1E2022]">{journey.trainB.trainNumberOrName}</p>
              <p className="text-xs text-[#757982]">{journey.trainB.toStation}</p>
              <p className="text-xs font-mono-tabular text-[#1E2022] pt-1">
                {t.common.scheduled} {journey.trainB.scheduledTime} · {t.common.delay} +
                {journey.trainB.expectedDelayMinutes}m → <strong>{evalRes.expectedDepartureB}</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Dynamic Delay & Freshness Controls */}
        <div className="border-t border-[#E3E5EA] pt-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-sm font-bold text-[#1E2022]">
              Update Train Delays or Test Data Availability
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
                onChange={(e) =>
                  updateDelaysAndBuffers(journey.id, { delayA: Number(e.target.value) })
                }
                className="w-full accent-[#EB5E4C]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-[#1E2022]">Train B {t.common.delay}</span>
                <span className="font-mono-tabular font-bold text-[#EB5E4C]">
                  +{journey.trainB.expectedDelayMinutes} {t.common.mins}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={120}
                value={journey.trainB.expectedDelayMinutes}
                onChange={(e) =>
                  updateDelaysAndBuffers(journey.id, { delayB: Number(e.target.value) })
                }
                className="w-full accent-[#EB5E4C]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                updateDelaysAndBuffers(journey.id, {
                  delayA: journey.trainA.expectedDelayMinutes + 15,
                })
              }
              className="px-3 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#F6F4F0] text-xs font-medium text-[#1E2022] cursor-pointer"
            >
              +15m Train A Delay
            </button>
            <button
              type="button"
              onClick={() =>
                updateDelaysAndBuffers(journey.id, {
                  dataAgeMinutes: journey.lastUpdatedMinutesAgo > 15 ? 0 : 22,
                  dataUnavailable: false,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#F6F4F0] text-xs font-medium text-[#1E2022] cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-[#757982]" />
              <span>
                {journey.lastUpdatedMinutesAgo > 15
                  ? 'Restore Fresh Data'
                  : 'Test Stale Data (UNCERTAIN)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                updateDelaysAndBuffers(journey.id, {
                  delayA: 0,
                  delayB: 0,
                  dataAgeMinutes: 0,
                  dataUnavailable: false,
                  dataSource: 'SCHEDULED',
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#F6F4F0] text-xs font-medium text-[#1E2022] cursor-pointer"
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
