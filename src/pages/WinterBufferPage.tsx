import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Snowflake } from 'lucide-react';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { RiskStatus } from '../components/RiskStatus';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { evaluateConnection, isPeakWinterMonth } from '../utils/connectionEngine';

const WINTER_OPTIONS = [0, 10, 15, 20, 30] as const;
const MARGIN_OPTIONS = [0, 5, 10, 15] as const;

export const WinterBufferPage: React.FC = () => {
  const navigate = useNavigate();
  const { journeys, activeJourneyId, updateDelaysAndBuffers } = useFogModeStore();
  const { t, lang } = useTranslation();

  const journey =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  if (!journey) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.winterBuffer.title}</h1>
        <EmptyConnectionState />
      </div>
    );
  }

  const evalRes = evaluateConnection(journey);
  const peakWinter = isPeakWinterMonth(journey.journeyDate);
  const winterEnabled = journey.winterBufferEnabled !== false && journey.winterBufferMinutes > 0;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.winterBuffer.title}</h1>
          <p className="text-sm text-[#757982] mt-1">{t.features.winterBuffer.desc}</p>
        </div>
        <RiskStatus status={evalRes.status} lang={lang} />
      </div>

      <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 sm:p-6 space-y-6">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E3E5EA] flex-wrap">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#FDF0ED] border border-[#F5C6BD] text-[#EB5E4C] flex items-center justify-center shrink-0">
              <Snowflake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1E2022]">{journey.label}</h2>
              <p className="text-xs text-[#757982] mt-0.5">
                Default winter safety margin is <strong>20 minutes</strong>, with an optional{' '}
                <strong>30 minutes</strong> cushion for December and January fog corridors.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E2022] cursor-pointer">
            <input
              type="checkbox"
              checked={winterEnabled}
              onChange={(e) =>
                updateDelaysAndBuffers(journey.id, {
                  winterBufferEnabled: e.target.checked,
                  winterBufferMinutes: e.target.checked
                    ? journey.winterBufferMinutes > 0
                      ? journey.winterBufferMinutes
                      : 20
                    : 0,
                })
              }
              className="accent-[#EB5E4C] w-4 h-4"
            />
            <span>Winter Margin Active</span>
          </label>
        </div>

        {peakWinter && (
          <div className="p-3.5 rounded-xl bg-[#FDF0ED] border border-[#F5C6BD] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <span className="text-[#1E2022]">
              <strong>December / January Travel Detected ({journey.journeyDate}):</strong> Heavy
              North &amp; East India fog is common. Optional <strong>30-minute</strong> winter
              margin recommended.
            </span>
            {journey.winterBufferMinutes !== 30 && (
              <button
                type="button"
                onClick={() =>
                  updateDelaysAndBuffers(journey.id, {
                    winterBufferEnabled: true,
                    winterBufferMinutes: 30,
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white font-semibold whitespace-nowrap cursor-pointer"
              >
                Use 30m Dec–Jan Margin
              </button>
            )}
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-[#1E2022]">
            {t.wizard.winterBuffer}
          </label>
          <p className="text-xs text-[#757982]">{t.wizard.winterBufferHelp}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {WINTER_OPTIONS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() =>
                  updateDelaysAndBuffers(journey.id, {
                    winterBufferEnabled: m > 0,
                    winterBufferMinutes: m,
                  })
                }
                className={`px-4 py-2 min-h-[42px] rounded-lg border text-xs font-semibold font-mono-tabular cursor-pointer ${
                  journey.winterBufferMinutes === m
                    ? 'bg-[#F06A54] border-[#F06A54] text-white'
                    : 'bg-white border-[#E3E5EA] text-[#1E2022] hover:bg-[#FDF0ED]'
                }`}
              >
                {m === 0
                  ? '0m (Off)'
                  : m === 20
                    ? '20 mins (Default)'
                    : m === 30
                      ? '30 mins (Dec–Jan)'
                      : `${m} ${t.common.mins}`}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-[#1E2022]">
            {t.wizard.safetyMargin}
          </label>
          <p className="text-xs text-[#757982]">{t.wizard.safetyMarginHelp}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {MARGIN_OPTIONS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() =>
                  updateDelaysAndBuffers(journey.id, { safetyMarginMinutes: m })
                }
                className={`px-4 py-2 min-h-[42px] rounded-lg border text-xs font-semibold font-mono-tabular cursor-pointer ${
                  journey.safetyMarginMinutes === m
                    ? 'bg-[#F06A54] border-[#F06A54] text-white'
                    : 'bg-white border-[#E3E5EA] text-[#1E2022] hover:bg-[#FDF0ED]'
                }`}
              >
                {m} {t.common.mins}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#F6F4F0] border border-[#E5E2DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs space-y-1">
            <p className="text-[#52565E]">
              {t.protection.requiredTransferTime}:{' '}
              <strong className="font-mono-tabular text-[#1E2022]">
                {evalRes.requiredTransferTotalMinutes} {t.common.mins}
              </strong>
            </p>
            <p className="text-[#52565E]">
              {t.protection.availableSlack}:{' '}
              <strong className="font-mono-tabular text-[#EB5E4C]">
                {evalRes.availableSlackMinutes} {t.common.mins}
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/protection')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{t.features.connectionProtection.title}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
