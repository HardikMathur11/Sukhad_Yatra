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
    <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1E2022] text-white text-[10px] font-bold uppercase tracking-wide">
              <ShieldAlert className="w-3 h-3 text-[#F39848]" />
              Admin Only
            </span>
            <span className="px-2 py-0.5 rounded bg-[#FEF3C7] border border-[#F59E0B]/45 text-[10px] font-bold text-[#B45309]">
              SIMULATED REPLAY
            </span>
          </div>
          <h3 className="text-sm sm:text-base font-bold text-[#1E2022]">
            Fog Replay Simulator (5 Scenarios)
          </h3>
          <p className="text-xs text-[#757982]">
            Updates the monitoring dashboard automatically to demonstrate SAFE, RISKY, MISSED, and
            UNCERTAIN states.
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
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg border text-xs font-semibold cursor-pointer self-start sm:self-auto ${
            adminUnlocked
              ? 'bg-[#FDF0ED] border-[#EB5E4C] text-[#D94E38]'
              : 'bg-[#F6F4F0] border-[#E5E2DC] text-[#1E2022] hover:bg-[#FDF0ED]'
          }`}
        >
          {adminUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          <span>{adminUnlocked ? 'Lock Admin Simulator' : 'Unlock Admin Controls'}</span>
        </button>
      </div>

      {adminUnlocked && (
        <div className="space-y-4 pt-2 border-t border-[#E3E5EA]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {ADMIN_REPLAY_SCENARIOS.map((sc) => {
              const active = sc.id === scenarioId;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => startScenario(sc.id)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#EB5E4C] bg-[#FDF0ED]'
                      : 'border-[#E3E5EA] bg-[#F6F4F0] hover:bg-white'
                  }`}
                >
                  <p className={`text-xs font-bold ${active ? 'text-[#D94E38]' : 'text-[#1E2022]'}`}>
                    {sc.title}
                  </p>
                  <p className="text-[11px] text-[#757982] mt-1 line-clamp-2">{sc.subtitle}</p>
                </button>
              );
            })}
          </div>

          <div className="p-3.5 rounded-xl bg-[#FEF3C7]/60 border border-[#F59E0B]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-1.5 py-0.5 rounded bg-[#B45309] text-white text-[10px] font-bold">
                  SIMULATED
                </span>
                <strong className="text-[#1E2022]">
                  Step {frameIndex + 1}/{scenario.keyframes.length} · Train A +{currentFrame.trainADelay}m · Age {currentFrame.dataAgeMinutes}m
                </strong>
              </div>
              <p className="text-[#52565E]">{currentFrame.noteKey}</p>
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold cursor-pointer"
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
                className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#F6F4F0] text-xs font-medium text-[#1E2022] cursor-pointer"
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
