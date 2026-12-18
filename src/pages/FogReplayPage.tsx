import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Train } from 'lucide-react';
import { DataSourceTag } from '../components/DataSourceTag';
import { StatusBadge } from '../components/StatusBadge';
import { SIMULATION_SCENARIOS } from '../data/railwayReference';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { fogApiClient } from '../services/fogApiClient';
import { ConnectionJourney } from '../types/fogMode';
import { evaluateConnection, getStatusMeta } from '../utils/connectionEngine';

export const FogReplayPage: React.FC = () => {
  const { journeys, activeJourneyId } = useFogModeStore();
  const { t, lang } = useTranslation();

  const activeUserJourney =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  const [scenarioId, setScenarioId] = useState(SIMULATION_SCENARIOS[1].id);
  const [minuteOffset, setMinuteOffset] = useState(0);
  const [playing, setPlaying] = useState(false);

  const scenario =
    SIMULATION_SCENARIOS.find((s) => s.id === scenarioId) ?? SIMULATION_SCENARIOS[0];

  useEffect(() => {
    if (!activeUserJourney) return;
    const mapped =
      scenarioId.includes('GAP') || scenarioId.includes('UNCERTAIN')
        ? 'DATA_GAP'
        : scenarioId.includes('MISS')
          ? 'MISSED_55'
          : scenarioId.includes('JUMP')
            ? 'SUDDEN_JUMP'
            : 'RISKY_30';
    void fogApiClient.simulate(activeUserJourney.id, mapped).catch(() => {});
  }, [activeUserJourney?.id, scenarioId]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setMinuteOffset((prev) => {
        if (prev + 4 >= 120) {
          setPlaying(false);
          return 120;
        }
        return prev + 4;
      });
    }, 500);
    return () => window.clearInterval(timer);
  }, [playing]);

  let keyframe = scenario.keyframes[0];
  for (const frame of scenario.keyframes) {
    if (minuteOffset >= frame.minuteOffset) {
      keyframe = frame;
    }
  }

  const simUpdatedIso = new Date(Date.now() - keyframe.dataAgeMinutes * 60000).toISOString();

  const simJourney: ConnectionJourney = {
    id: 'sim-sandbox',
    label: activeUserJourney?.label ?? 'Simulated Junction Connection (Sandbox)',
    journeyDate: activeUserJourney?.journeyDate ?? new Date().toISOString().slice(0, 10),
    trainA: {
      trainNumberOrName: activeUserJourney?.trainA.trainNumberOrName ?? 'Train A (Simulated)',
      fromStation: activeUserJourney?.trainA.fromStation ?? 'Origin Station',
      toStation: activeUserJourney?.connectingStation ?? 'Connecting Junction',
      scheduledTime: activeUserJourney?.trainA.scheduledTime ?? '15:50',
      expectedDelayMinutes: keyframe.trainADelay,
      lastUpdated: simUpdatedIso,
      platform: keyframe.platformA ?? activeUserJourney?.trainA.platform ?? 'Platform 5',
      runningStatus: keyframe.trainADelay > 0 ? 'DELAYED' : 'ON_TIME',
    },
    trainB: {
      trainNumberOrName: activeUserJourney?.trainB.trainNumberOrName ?? 'Train B (Simulated)',
      fromStation: activeUserJourney?.connectingStation ?? 'Connecting Junction',
      toStation: activeUserJourney?.trainB.toStation ?? 'Final Destination',
      scheduledTime: activeUserJourney?.trainB.scheduledTime ?? '17:05',
      expectedDelayMinutes: keyframe.trainBDelay,
      lastUpdated: simUpdatedIso,
      platform: activeUserJourney?.trainB.platform ?? 'Platform 3',
      runningStatus: keyframe.trainBDelay > 0 ? 'DELAYED' : 'ON_TIME',
    },
    connectingStation: activeUserJourney?.connectingStation ?? 'Connecting Junction',
    transferProfile: activeUserJourney?.transferProfile ?? 'normal',
    transferMinutes: activeUserJourney?.transferMinutes ?? 15,
    winterBufferMinutes: activeUserJourney?.winterBufferMinutes ?? 10,
    safetyMarginMinutes: activeUserJourney?.safetyMarginMinutes ?? 5,
    platformWalkMinutes: activeUserJourney?.platformWalkMinutes ?? 5,
    footbridgeMinutes: keyframe.footbridgeMinutes ?? activeUserJourney?.footbridgeMinutes ?? 5,
    inAppAlerts: false,
    emailAlerts: false,
    emailAddress: '',
    ticketRelationship: 'SEPARATE',
    dataSource: 'SIMULATED',
    dataUnavailable: Boolean(keyframe.dataUnavailable),
    lastUpdatedMinutesAgo: keyframe.dataAgeMinutes,
    lastUpdatedAtIso: new Date().toISOString(),
    shareToken: 'sim',
    protectionActive: true,
    createdAt: '',
  };

  const simEval = evaluateConnection(simJourney);
  const meta = getStatusMeta(simEval.status, lang);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#757982] flex-wrap">
            <span className="px-2 py-0.5 rounded bg-[#FEF3C7] border border-[#F59E0B]/45 text-[10px] font-bold text-[#B45309]">
              SIMULATED
            </span>
            <DataSourceTag source="SIMULATED" label="Interactive 2D Simulation Mode (Sandbox)" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E2022] mt-1">{t.features.fogReplay.title}</h1>
          <p className="text-sm text-[#757982] mt-1">{t.features.fogReplay.desc}</p>
        </div>
        <StatusBadge status={simEval.status} lang={lang} />
      </div>

      {/* 8 Scenarios */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {SIMULATION_SCENARIOS.map((sc) => {
          const active = sc.id === scenarioId;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                setScenarioId(sc.id);
                setMinuteOffset(0);
                setPlaying(true);
              }}
              className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                active
                  ? 'border-[#EB5E4C] bg-[#FDF0ED]'
                  : 'border-[#E3E5EA] bg-white hover:bg-[#F6F4F0]'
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

      {/* Playback Bar + 2D Timeline Reaction */}
      <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold cursor-pointer"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{playing ? t.common.pause : t.common.play}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setMinuteOffset(0);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E3E5EA] hover:bg-[#F6F4F0] text-xs font-medium text-[#1E2022] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.common.restart}</span>
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono-tabular">
            <span>
              T+<strong>{minuteOffset}m</strong>
            </span>
            <span>
              Train A Delay: <strong>+{keyframe.trainADelay}m</strong>
            </span>
            <span>
              Slack: <strong style={{ color: meta.color }}>{simEval.availableSlackMinutes}m</strong>
            </span>
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={120}
          value={minuteOffset}
          onChange={(e) => setMinuteOffset(Number(e.target.value))}
          className="w-full accent-[#EB5E4C]"
        />

        <div className="p-4 rounded-xl bg-[#F6F4F0] border border-[#E5E2DC] space-y-3">
          <p className="text-sm font-semibold text-[#1E2022]">{keyframe.noteKey}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-white border border-[#E3E5EA]">
              <span className="inline-flex items-center gap-1 text-[#757982]">
                <Train className="w-3.5 h-3.5 text-[#EB5E4C]" />
                {t.common.trainA}
              </span>
              <p className="font-mono-tabular font-bold text-[#1E2022] mt-1">
                {simEval.predictedArrivalA} ({simJourney.trainA.platform})
              </p>
            </div>
            <div className="p-3 rounded-lg bg-white border border-[#E3E5EA]">
              <span className="text-[#757982]">{t.protection.requiredTransferTime}</span>
              <p className="font-mono-tabular font-bold text-[#1E2022] mt-1">
                {simEval.requiredTransferTotalMinutes} {t.common.mins}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-white border border-[#E3E5EA]">
              <span className="text-[#757982]">{t.protection.availableSlack}</span>
              <p className="font-mono-tabular font-bold mt-1" style={{ color: meta.color }}>
                {simEval.availableSlackMinutes} {t.common.mins} ({meta.label})
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
