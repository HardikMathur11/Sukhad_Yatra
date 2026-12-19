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
    <div className="space-y-6 fm-animate-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[var(--fm-text-secondary)] flex-wrap">
            <span className="px-2 py-0.5 rounded-md bg-[#1B5698]/10 border border-[#1B5698]/25 text-[10px] font-bold text-[#1B5698]">
              SIMULATED
            </span>
            <DataSourceTag source="SIMULATED" label="Interactive 2D Simulation Mode (Sandbox)" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)] mt-1">
            {t.features.fogReplay.title}
          </h1>
          <p className="text-sm text-[var(--fm-text-secondary)] mt-1">{t.features.fogReplay.desc}</p>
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
                  ? 'border-[#1B5698] bg-[#1B5698]/8'
                  : 'border-[var(--fm-border)] bg-[var(--fm-surface)] hover:bg-[var(--fm-surface-subtle)]'
              }`}
            >
              <p className={`text-xs font-bold ${active ? 'text-[#1B5698]' : 'text-[var(--fm-text)]'}`}>
                {sc.title}
              </p>
              <p className="text-[11px] text-[var(--fm-text-secondary)] mt-1 line-clamp-2">
                {sc.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Playback Bar + 2D Timeline Reaction */}
      <section className="bg-[var(--fm-surface)] border border-[var(--fm-border)] shadow-sm rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-[#176B52] hover:bg-[#104C3B] text-white text-xs font-semibold cursor-pointer transition-colors"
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
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[var(--fm-border)] bg-[var(--fm-surface)] hover:bg-[var(--fm-surface-subtle)] text-xs font-medium text-[var(--fm-text)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.common.restart}</span>
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono-tabular">
            <span>
              T+<strong className="text-[#1B5698]">{minuteOffset}m</strong>
            </span>
            <span>
              Train A Delay: <strong className="text-[#C62828]">+{keyframe.trainADelay}m</strong>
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
          className="w-full accent-[#1B5698]"
        />

        <div className="p-4 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-3">
          <p className="text-sm font-semibold text-[var(--fm-text)]">{keyframe.noteKey}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[var(--fm-surface)] border border-[var(--fm-border)]">
              <span className="inline-flex items-center gap-1 text-[#C62828] font-semibold">
                <Train className="w-3.5 h-3.5 text-[#C62828]" />
                {t.common.trainA}
              </span>
              <p className="font-mono-tabular font-bold text-[var(--fm-text)] mt-1">
                {simEval.predictedArrivalA} ({simJourney.trainA.platform})
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[var(--fm-surface)] border border-[var(--fm-border)]">
              <span className="text-[#1B5698] font-semibold">{t.protection.requiredTransferTime}</span>
              <p className="font-mono-tabular font-bold text-[var(--fm-text)] mt-1">
                {simEval.requiredTransferTotalMinutes} {t.common.mins}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[var(--fm-surface)] border border-[var(--fm-border)]">
              <span className="text-[var(--fm-text-secondary)]">{t.protection.availableSlack}</span>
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
