import React from 'react';
import { AlertCircle, Clock, RefreshCw, Share2, WifiOff } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { ConnectionJourney, DataSourceType, TransferProfileId } from '../../types/fogMode';
import { TRANSFER_PROFILE_MINUTES } from '../../utils/connectionEngine';

const PROFILE_OPTIONS: { id: TransferProfileId; label: string; minutes: number }[] = [
  { id: 'fast', label: 'Fast Walk', minutes: TRANSFER_PROFILE_MINUTES.fast },
  { id: 'normal', label: 'Normal Walk', minutes: TRANSFER_PROFILE_MINUTES.normal },
  { id: 'luggage', label: 'Heavy Luggage', minutes: TRANSFER_PROFILE_MINUTES.luggage },
  { id: 'elderly', label: 'Elderly / Family', minutes: TRANSFER_PROFILE_MINUTES.elderly },
  { id: 'wheelchair', label: 'Wheelchair Help', minutes: TRANSFER_PROFILE_MINUTES.wheelchair },
];

export interface DelayTestControlsProps {
  journey: ConnectionJourney;
  delayAText: string;
  delayBText: string;
  onPatch: (patch: {
    delayA?: number | null;
    delayB?: number | null;
    transferProfile?: TransferProfileId;
    transferMinutes?: number;
    dataAgeMinutes?: number;
    dataUnavailable?: boolean;
    apiError?: string | null;
    dataSource?: DataSourceType;
  }) => void;
  onOpenPickup: () => void;
}

/**
 * Modular panel for walking speed presets, train delay sliders, and test scenario shortcuts.
 */
export const DelayTestControls: React.FC<DelayTestControlsProps> = ({
  journey,
  delayAText,
  delayBText,
  onPatch,
  onOpenPickup,
}) => {
  const { t } = useTranslation();

  return (
    <div className="border-t border-[var(--fm-border)] pt-6 space-y-6">
      {/* Walking Speed Presets */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-sm font-bold text-[var(--fm-text)]">
            How fast can you change platforms?
          </span>
          <span className="text-xs font-mono-tabular text-[#176B52] font-semibold">
            {PROFILE_OPTIONS.find((p) => p.id === journey.transferProfile)?.label ?? 'Custom'} (
            {journey.transferMinutes}m)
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
                  onPatch({
                    transferProfile: opt.id,
                    transferMinutes: opt.minutes,
                  })
                }
                className={`px-3.5 py-2 min-h-[38px] rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#176B52] border-[#176B52] text-white'
                    : 'bg-[var(--fm-surface)] border-[var(--fm-border)] text-[var(--fm-text)] hover:border-[#176B52]/50'
                }`}
              >
                {opt.label}: {opt.minutes}m
              </button>
            );
          })}
        </div>
      </div>

      {/* Delay Sliders */}
      <div className="p-4 sm:p-5 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-bold text-[var(--fm-text)]">
            Test Different Train Delays
          </h3>
          <button
            type="button"
            onClick={onOpenPickup}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5698] hover:underline cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{t.features.pickupMode.title}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-[#C62828]">First Train {t.common.delay}</span>
              <span className="font-mono-tabular font-bold text-[#C62828]">{delayAText}</span>
            </div>
            <input
              type="range"
              min={0}
              max={180}
              value={journey.trainA.expectedDelayMinutes ?? 0}
              onChange={(e) =>
                onPatch({
                  delayA: Number(e.target.value),
                  delayB: journey.trainB.expectedDelayMinutes ?? 0,
                  dataAgeMinutes: 0,
                  dataUnavailable: false,
                  apiError: null,
                })
              }
              className="w-full accent-[#C62828]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-[#1B5698]">Second Train {t.common.delay}</span>
              <span className="font-mono-tabular font-bold text-[#1B5698]">{delayBText}</span>
            </div>
            <input
              type="range"
              min={0}
              max={120}
              value={journey.trainB.expectedDelayMinutes ?? 0}
              onChange={(e) =>
                onPatch({
                  delayA: journey.trainA.expectedDelayMinutes ?? 0,
                  delayB: Number(e.target.value),
                  dataAgeMinutes: 0,
                  dataUnavailable: false,
                  apiError: null,
                })
              }
              className="w-full accent-[#1B5698]"
            />
          </div>
        </div>

        {/* One-tap Scenario Chips */}
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() =>
              onPatch({
                delayA: 0,
                delayB: 0,
                dataAgeMinutes: 2,
                dataUnavailable: false,
                apiError: null,
                dataSource: 'SCHEDULED',
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-[#16865D]/30 bg-[#16865D]/10 hover:bg-[#16865D]/16 text-xs font-semibold text-[#106646] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Safe (On Time)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onPatch({
                delayA: 15,
                delayB: 0,
                dataAgeMinutes: 2,
                dataUnavailable: false,
                apiError: null,
                dataSource: 'SIMULATED',
              })
            }
            className="px-3 py-2 min-h-[38px] rounded-xl border border-[#D98218]/40 bg-[#D98218]/12 hover:bg-[#D98218]/20 text-xs font-semibold text-[#9E5B08] cursor-pointer"
          >
            Tight (+15m late)
          </button>
          <button
            type="button"
            onClick={() =>
              onPatch({
                delayA: 45,
                delayB: 0,
                dataAgeMinutes: 2,
                dataUnavailable: false,
                apiError: null,
                dataSource: 'SIMULATED',
              })
            }
            className="px-3 py-2 min-h-[38px] rounded-xl border border-[#C62828]/35 bg-[#C62828]/10 hover:bg-[#C62828]/16 text-xs font-semibold text-[#9E1C1C] cursor-pointer"
          >
            Missed (+45m late)
          </button>
          <button
            type="button"
            onClick={() =>
              onPatch({
                delayA: journey.trainA.expectedDelayMinutes ?? 15,
                delayB: journey.trainB.expectedDelayMinutes ?? 0,
                dataAgeMinutes: 22,
                dataUnavailable: false,
                apiError: null,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-[#1B5698]/30 bg-[#1B5698]/10 hover:bg-[#1B5698]/16 text-xs font-semibold text-[#1B5698] cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Old Update (22m ago)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onPatch({
                delayA: null,
                dataAgeMinutes: 1,
                dataUnavailable: false,
                apiError: null,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-[#1B5698]/30 bg-[#1B5698]/10 hover:bg-[#1B5698]/16 text-xs font-semibold text-[#1B5698] cursor-pointer"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Missing Delay</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onPatch({
                dataUnavailable: true,
                apiError: 'Live status timed out',
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-[#C62828]/35 bg-[#C62828]/10 hover:bg-[#C62828]/16 text-xs font-semibold text-[#9E1C1C] cursor-pointer"
          >
            <WifiOff className="w-3.5 h-3.5" />
            <span>Offline Test</span>
          </button>
        </div>
      </div>
    </div>
  );
};
