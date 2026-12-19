import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Box, MapPin, ShieldCheck } from 'lucide-react';
import { EmptyConnectionState } from '../components/EmptyConnectionState';
import { StatusBadge } from '../components/StatusBadge';
import { COACH_FORMATION, TrainCoach3DViewer } from '../components/TrainCoach3DViewer';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { evaluateConnection } from '../utils/connectionEngine';

const SAMPLE_PLATFORMS = ['Platform 1', 'Platform 3', 'Platform 5', 'Platform 9', 'Platform 14'];

export const PlatformWatchPage: React.FC = () => {
  const navigate = useNavigate();
  const { journeys, activeJourneyId, updateDelaysAndBuffers } = useFogModeStore();
  const { t, lang } = useTranslation();

  const journey =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  if (!journey) {
    return (
      <div className="space-y-6 fm-animate-page">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
          {t.features.platformWatch.title}
        </h1>
        <EmptyConnectionState />
      </div>
    );
  }

  const evalRes = evaluateConnection(journey);
  const samePlatform = journey.trainA.platform === journey.trainB.platform;
  const coachA = journey.trainA.coachPosition ?? 'B2';
  const coachB = journey.trainB.coachPosition ?? 'B1';

  return (
    <div className="max-w-5xl mx-auto space-y-6 fm-animate-page">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--fm-text)]">
            {t.features.platformWatch.title}
          </h1>
          <p className="text-sm text-[var(--fm-text-secondary)] mt-1">
            {t.features.platformWatch.desc}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/coach-3d')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--fm-border)] bg-[var(--fm-surface)] hover:bg-[var(--fm-surface-subtle)] text-xs font-semibold text-[var(--fm-text)] cursor-pointer transition-colors"
          >
            <Box className="w-3.5 h-3.5 text-[#1B5698]" />
            <span>Full 3D View</span>
          </button>
          <StatusBadge status={evalRes.status} lang={lang} />
        </div>
      </div>

      {/* Live 3D Station, Coach Position & FOB Transfer Map */}
      <TrainCoach3DViewer
        stationName={journey.connectingStation}
        trainAName={journey.trainA.trainNumberOrName}
        trainBName={journey.trainB.trainNumberOrName}
        platformA={journey.trainA.platform}
        platformB={journey.trainB.platform}
        coachA={coachA}
        coachB={coachB}
        onSelectCoach={(side, code) =>
          updateDelaysAndBuffers(
            journey.id,
            side === 'A' ? { coachA: code } : { coachB: code }
          )
        }
        heightClassName="h-[360px] sm:h-[420px]"
      />

      <div className="bg-[var(--fm-surface)] border border-[var(--fm-border)] rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2 pb-4 border-b border-[var(--fm-border)]">
          <div>
            <p className="text-xs text-[var(--fm-text-secondary)]">{journey.connectingStation}</p>
            <h2 className="text-base font-bold text-[var(--fm-text)]">{journey.label}</h2>
          </div>
          <span className="text-xs font-mono-tabular font-semibold text-[#176B52]">
            {t.protection.availableSlack}: {evalRes.availableSlackMinutes} {t.common.mins}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Train A Arrival Platform & Coach */}
          <div className="p-4 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#C62828]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                <span>{t.common.trainA} Platform &amp; Coach</span>
              </span>
              <span className="font-mono-tabular font-bold text-[var(--fm-text)]">Coach {coachA}</span>
            </div>
            <p className="text-lg font-bold text-[var(--fm-text)]">{journey.trainA.platform}</p>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_PLATFORMS.map((pf) => (
                <button
                  key={pf}
                  type="button"
                  onClick={() => {
                    const same = pf === journey.trainB.platform;
                    updateDelaysAndBuffers(journey.id, {
                      platformA: pf,
                      footbridgeMinutes: same ? 0 : 8,
                    });
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                    journey.trainA.platform === pf
                      ? 'bg-[#C62828] border-[#C62828] text-white'
                      : 'bg-white border-[#E3E5EA] text-[#1E2022]'
                  }`}
                >
                  {pf}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1 pt-1">
              {COACH_FORMATION.map((spec) => (
                <button
                  key={spec.code}
                  type="button"
                  onClick={() => updateDelaysAndBuffers(journey.id, { coachA: spec.code })}
                  className={`px-2 py-1 rounded border text-[11px] font-bold font-mono-tabular cursor-pointer ${
                    coachA === spec.code
                      ? 'bg-[#C62828] border-[#C62828] text-white'
                      : 'bg-white border-[#E3E5EA] text-[#1E2022]'
                  }`}
                >
                  {spec.code}
                </button>
              ))}
            </div>
          </div>

          {/* Train B Departure Platform & Coach */}
          <div className="p-4 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#1B5698]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                <span>{t.common.trainB} Platform &amp; Coach</span>
              </span>
              <span className="font-mono-tabular font-bold text-[var(--fm-text)]">Coach {coachB}</span>
            </div>
            <p className="text-lg font-bold text-[var(--fm-text)]">{journey.trainB.platform}</p>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_PLATFORMS.map((pf) => (
                <button
                  key={pf}
                  type="button"
                  onClick={() => {
                    const same = journey.trainA.platform === pf;
                    updateDelaysAndBuffers(journey.id, {
                      platformB: pf,
                      footbridgeMinutes: same ? 0 : 8,
                    });
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                    journey.trainB.platform === pf
                      ? 'bg-[#1B5698] border-[#1B5698] text-white'
                      : 'bg-[var(--fm-surface)] border-[var(--fm-border)] text-[var(--fm-text)]'
                  }`}
                >
                  {pf}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1 pt-1">
              {COACH_FORMATION.map((spec) => (
                <button
                  key={spec.code}
                  type="button"
                  onClick={() => updateDelaysAndBuffers(journey.id, { coachB: spec.code })}
                  className={`px-2 py-1 rounded border text-[11px] font-bold font-mono-tabular cursor-pointer ${
                    coachB === spec.code
                      ? 'bg-[#1B5698] border-[#1B5698] text-white'
                      : 'bg-[var(--fm-surface)] border-[var(--fm-border)] text-[var(--fm-text)]'
                  }`}
                >
                  {spec.code}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Walking & Footbridge Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-[var(--fm-text)]">{t.wizard.platformWalk}</span>
              <span className="font-mono-tabular font-bold text-[#176B52]">
                {journey.platformWalkMinutes} {t.common.mins}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              value={journey.platformWalkMinutes}
              onChange={(e) =>
                updateDelaysAndBuffers(journey.id, { platformWalkMinutes: Number(e.target.value) })
              }
              className="w-full accent-[#176B52]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-[var(--fm-text)]">{t.wizard.footbridgeTime}</span>
              <span className="font-mono-tabular font-bold text-[#176B52]">
                {journey.footbridgeMinutes} {t.common.mins}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={30}
              value={journey.footbridgeMinutes}
              onChange={(e) =>
                updateDelaysAndBuffers(journey.id, { footbridgeMinutes: Number(e.target.value) })
              }
              className="w-full accent-[#176B52]"
            />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="text-[#1E2022]">
            {samePlatform
              ? 'Same-platform connection detected — footbridge walk time set to 0 mins.'
              : `Cross-platform transfer (${journey.trainA.platform} → ${journey.trainB.platform}) adds ${journey.platformWalkMinutes + journey.footbridgeMinutes} mins walking time.`}
          </span>
          <button
            type="button"
            onClick={() => navigate('/protection')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#176B52] hover:bg-[#104C3B] text-white font-semibold whitespace-nowrap cursor-pointer transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t.features.connectionProtection.title}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
