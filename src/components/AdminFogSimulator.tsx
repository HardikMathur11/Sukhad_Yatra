import React, { useEffect, useState } from 'react';
import { Lock, Pause, Play, RotateCcw, ShieldAlert, Unlock } from 'lucide-react';
import { ADMIN_REPLAY_SCENARIOS } from '../data/railwayReference';
import { SimulationKeyframe } from '../types/fogMode';

export interface AdminFogSimulatorProps {
  onApplyFrame: (frame: SimulationKeyframe) => void;
  onStopReset?: () => void;
}

export const AdminFogSimulator: React.FC<AdminFogSimulatorProps> = ({
  onApplyFrame,
  onStopReset,
}) => {
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [scenarioId, setScenarioId] = useState(ADMIN_REPLAY_SCENARIOS[0].id);
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const scenario =
    ADMIN_REPLAY_SCENARIOS.find((s) => s.id === scenarioId) ?? ADMIN_REPLAY_SCENARIOS[0];
  const currentFrame = scenario.keyframes[frameIndex] ?? scenario.keyframes[0];

  useEffect(() => {
    if (!adminUnlocked || !playing) return;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => {
        const nextIdx = prev + 1;
        if (nextIdx >= scenario.keyframes.length) {
          setPlaying(false);
          return prev;
        }
        onApplyFrame(scenario.keyframes[nextIdx]);
        return nextIdx;
      });
    }, 1800);
    return () => window.clearInterval(timer);
  }, [adminUnlocked, playing, scenario, onApplyFrame]);

  const startScenario = (id: string) => {
    const target =
      ADMIN_REPLAY_SCENARIOS.find((s) => s.id === id) ?? ADMIN_REPLAY_SCENARIOS[0];
    setScenarioId(id);
    setFrameIndex(0);
    onApplyFrame(target.keyframes[0]);
    setPlaying(true);
  };

  return (
    <section className="bg-[var(--fm-surface)] border border-[var(--fm-border)] rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#C62828] text-white text-[10px] font-bold uppercase tracking-wide">
              <ShieldAlert className="w-3 h-3" />
              Admin Only
            </span>
            <span className="px-2 py-0.5 rounded-md bg-[#1B5698]/10 border border-[#1B5698]/25 text-[10px] font-bold text-[#1B5698]">
              SIMULATED REPLAY
            </span>
          </div>
          <h3 className="text-sm sm:text-base font-bold text-[var(--fm-text)]">
            Scenario Replay Simulator (5 Scenarios)
          </h3>
          <p className="text-xs text-[var(--fm-text-secondary)]">
            Steps through SAFE, RISKY, MISSED, and UNCERTAIN telemetry scenarios on the dashboard.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (adminUnlocked) {
              setPlaying(false);
              setAdminUnlocked(false);
            } else {
              setAdminUnlocked(true);
            }
          }}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg border text-xs font-semibold cursor-pointer self-start sm:self-auto transition-colors ${
            adminUnlocked
              ? 'bg-[#176B52]/10 border-[#176B52] text-[#104C3B]'
              : 'bg-[var(--fm-surface-subtle)] border-[var(--fm-border)] text-[var(--fm-text)] hover:border-[#176B52]/50'
          }`}
        >
          {adminUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          <span>{adminUnlocked ? 'Lock Admin Simulator' : 'Unlock Admin Controls'}</span>
        </button>
      </div>

      {adminUnlocked && (
        <div className="space-y-4 pt-3 border-t border-[var(--fm-border)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {ADMIN_REPLAY_SCENARIOS.map((sc) => {
              const active = sc.id === scenarioId;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => startScenario(sc.id)}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#176B52] bg-[#176B52]/10'
                      : 'border-[var(--fm-border)] bg-[var(--fm-surface-subtle)] hover:bg-[var(--fm-surface)]'
                  }`}
                >
                  <p className={`text-xs font-bold ${active ? 'text-[#104C3B]' : 'text-[var(--fm-text)]'}`}>
                    {sc.title}
                  </p>
                  <p className="text-[11px] text-[var(--fm-text-secondary)] mt-1 line-clamp-2">
                    {sc.subtitle}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="p-3.5 rounded-lg bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-md bg-[#1B5698] text-white text-[10px] font-bold">
                  SIMULATED
                </span>
                <strong className="text-[var(--fm-text)]">
                  Step {frameIndex + 1}/{scenario.keyframes.length} · Train A +{currentFrame.trainADelay}m · Age {currentFrame.dataAgeMinutes}m
                </strong>
              </div>
              <p className="text-[var(--fm-text-secondary)]">{currentFrame.noteKey}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (!playing && frameIndex >= scenario.keyframes.length - 1) {
                    setFrameIndex(0);
                    onApplyFrame(scenario.keyframes[0]);
                  } else if (!playing && frameIndex === 0) {
                    onApplyFrame(scenario.keyframes[0]);
                  }
                  setPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg bg-[#176B52] hover:bg-[#104C3B] text-white text-xs font-semibold cursor-pointer"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{playing ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setFrameIndex(0);
                  onApplyFrame(scenario.keyframes[0]);
                  onStopReset?.();
                }}
                className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] hover:bg-[var(--fm-surface-subtle)] text-xs font-medium text-[var(--fm-text)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restart</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
