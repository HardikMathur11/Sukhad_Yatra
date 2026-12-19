import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Snowflake } from 'lucide-react';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { RiskStatus } from '../components/RiskStatus';
import { Badge, Button, Card } from '../components/ui';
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
      <div className="space-y-6 fm-animate-page">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
          {t.features.winterBuffer.title}
        </h1>
        <EmptyConnectionState />
      </div>
    );
  }

  const evalRes = evaluateConnection(journey);
  const peakWinter = isPeakWinterMonth(journey.journeyDate);
  const winterEnabled = journey.winterBufferEnabled !== false && journey.winterBufferMinutes > 0;

  return (
    <div className="space-y-6 fm-animate-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Badge tone="blue">Fog Corridor Cushion</Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
            {t.features.winterBuffer.title}
          </h1>
          <p className="text-sm text-[var(--fm-text-secondary)]">
            {t.features.winterBuffer.desc}
          </p>
        </div>
        <RiskStatus status={evalRes.status} lang={lang} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card padding="md" className="lg:col-span-8 space-y-6 border-t-2 border-t-[#1B5698]">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--fm-border)] flex-wrap">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1B5698]/10 border border-[#1B5698]/25 text-[#1B5698] flex items-center justify-center shrink-0">
              <Snowflake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--fm-text)]">{journey.label}</h2>
              <p className="text-xs text-[var(--fm-text-secondary)] mt-0.5">
                Default winter safety margin is <strong>20 minutes</strong>, with an optional{' '}
                <strong>30 minutes</strong> cushion for December and January fog corridors.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--fm-text)] cursor-pointer">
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
              className="accent-[#1B5698] w-4 h-4"
            />
            <span>Winter Margin Active</span>
          </label>
        </div>

        {peakWinter && (
          <div className="p-3.5 rounded-xl bg-[#1B5698]/8 border border-[#1B5698]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <span className="text-[var(--fm-text)]">
              <strong className="text-[#1B5698]">
                December / January Travel Detected ({journey.journeyDate}):
              </strong>{' '}
              Heavy North &amp; East India fog is common. Optional <strong>30-minute</strong>{' '}
              winter margin recommended.
            </span>
            {journey.winterBufferMinutes !== 30 && (
              <Button
                size="sm"
                onClick={() =>
                  updateDelaysAndBuffers(journey.id, {
                    winterBufferEnabled: true,
                    winterBufferMinutes: 30,
                  })
                }
              >
                Use 30m Dec–Jan Margin
              </Button>
            )}
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-[var(--fm-text)]">
            {t.wizard.winterBuffer}
          </label>
          <p className="text-xs text-[var(--fm-text-secondary)]">{t.wizard.winterBufferHelp}</p>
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
                className={`px-4 py-2 min-h-[42px] rounded-xl border text-xs font-semibold font-mono-tabular cursor-pointer transition-colors ${
                  journey.winterBufferMinutes === m
                    ? 'bg-[#1B5698] border-[#1B5698] text-white'
                    : 'bg-[var(--fm-surface)] border-[var(--fm-border)] text-[var(--fm-text)] hover:border-[#1B5698]/40'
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
          <label className="block text-sm font-semibold text-[var(--fm-text)]">
            {t.wizard.safetyMargin}
          </label>
          <p className="text-xs text-[var(--fm-text-secondary)]">{t.wizard.safetyMarginHelp}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {MARGIN_OPTIONS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() =>
                  updateDelaysAndBuffers(journey.id, { safetyMarginMinutes: m })
                }
                className={`px-4 py-2 min-h-[42px] rounded-xl border text-xs font-semibold font-mono-tabular cursor-pointer transition-colors ${
                  journey.safetyMarginMinutes === m
                    ? 'bg-[#176B52] border-[#176B52] text-white'
                    : 'bg-[var(--fm-surface)] border-[var(--fm-border)] text-[var(--fm-text)] hover:border-[#176B52]/40'
                }`}
              >
                {m} {t.common.mins}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-[var(--fm-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[var(--fm-text-secondary)]">
            Changes update your Connection Check immediately.
          </p>

          <Button
            onClick={() => navigate('/protection')}
            leftIcon={<ShieldCheck className="w-4 h-4" />}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            {t.features.connectionProtection.title}
          </Button>
        </div>
      </Card>

      {/* Desktop Side Panel: Clear Breakdown */}
      <Card padding="md" className="lg:col-span-4 space-y-4 border-t-2 border-t-[#176B52]">
        <h3 className="text-base font-bold text-[var(--fm-text)]">Live Buffer Summary</h3>
        <div className="space-y-2.5 text-xs">
          <div className="flex justify-between py-2 border-b border-[var(--fm-border)]">
            <span className="text-[var(--fm-text-secondary)]">Walking time</span>
            <strong className="font-mono-tabular text-[var(--fm-text)]">
              {journey.transferMinutes}m
            </strong>
          </div>
          <div className="flex justify-between py-2 border-b border-[var(--fm-border)]">
            <span className="text-[var(--fm-text-secondary)]">Winter fog cushion</span>
            <strong className="font-mono-tabular text-[#1B5698]">
              +{journey.winterBufferMinutes}m
            </strong>
          </div>
          <div className="flex justify-between py-2 border-b border-[var(--fm-border)]">
            <span className="text-[var(--fm-text-secondary)]">Safety margin</span>
            <strong className="font-mono-tabular text-[#176B52]">
              +{journey.safetyMarginMinutes}m
            </strong>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-[var(--fm-text-secondary)]">Platform &amp; bridge</span>
            <strong className="font-mono-tabular text-[var(--fm-text)]">
              +{journey.platformWalkMinutes + journey.footbridgeMinutes}m
            </strong>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-[var(--fm-text-secondary)]">
              {t.protection.requiredTransferTime}
            </span>
            <strong className="font-mono-tabular text-[var(--fm-text)]">
              {evalRes.requiredTransferTotalMinutes} {t.common.mins}
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--fm-text-secondary)]">{t.protection.availableSlack}</span>
            <strong
              className={`font-mono-tabular ${
                evalRes.status === 'SAFE'
                  ? 'text-[#16865D]'
                  : evalRes.status === 'RISKY'
                    ? 'text-[#D98218]'
                    : evalRes.status === 'MISSED'
                      ? 'text-[#C62828]'
                      : 'text-[#1B5698]'
              }`}
            >
              {evalRes.availableSlackMinutes} {t.common.mins}
            </strong>
          </div>
        </div>
      </Card>
    </div>
    </div>
  );
};
