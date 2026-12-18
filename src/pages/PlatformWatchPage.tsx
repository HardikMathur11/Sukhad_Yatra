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
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.platformWatch.title}</h1>
        <EmptyConnectionState />
      </div>
    );
  }

  const evalRes = evaluateConnection(journey);
  const samePlatform = journey.trainA.platform === journey.trainB.platform;
  const coachA = journey.trainA.coachPosition ?? 'B2';
  const coachB = journey.trainB.coachPosition ?? 'B1';

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E2022]">{t.features.platformWatch.title}</h1>
          <p className="text-sm text-[#757982] mt-1">{t.features.platformWatch.desc}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/coach-3d')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E3E5EA] bg-white hover:bg-[#FDF0ED] text-xs font-semibold text-[#1E2022] cursor-pointer"
          >
            <Box className="w-3.5 h-3.5 text-[#EB5E4C]" />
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

      <div className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2 pb-4 border-b border-[#E3E5EA]">
          <div>
            <p className="text-xs text-[#757982]">{journey.connectingStation}</p>
            <h2 className="text-base font-bold text-[#1E2022]">{journey.label}</h2>
          </div>
          <span className="text-xs font-mono-tabular font-semibold text-[#EB5E4C]">
            {t.protection.availableSlack}: {evalRes.availableSlackMinutes} {t.common.mins}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Train A Arrival Platform & Coach */}
          <div className="p-4 rounded-xl bg-[#F6F4F0] border border-[#E5E2DC] space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#EB5E4C]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                <span>{t.common.trainA} Platform & Coach</span>
              </span>
              <span className="font-mono-tabular font-bold text-[#1E2022]">Coach {coachA}</span>
            </div>
            <p className="text-lg font-bold text-[#1E2022]">{journey.trainA.platform}</p>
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
                  className={`px-2.5 py-1.5 rounded-md border text-xs font-medium cursor-pointer ${
                    journey.trainA.platform === pf
                      ? 'bg-[#F06A54] border-[#F06A54] text-white'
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
                      ? 'bg-[#F06A54] border-[#F06A54] text-white'
                      : 'bg-white border-[#E3E5EA] text-[#1E2022]'
                  }`}
                >
                  {spec.code}
                </button>
              ))}
            </div>
          </div>

          {/* Train B Departure Platform & Coach */}
          <div className="p-4 rounded-xl bg-[#F6F4F0] border border-[#E5E2DC] space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#1E73BE]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                <span>{t.common.trainB} Platform & Coach</span>
              </span>
              <span className="font-mono-tabular font-bold text-[#1E2022]">Coach {coachB}</span>
            </div>
            <p className="text-lg font-bold text-[#1E2022]">{journey.trainB.platform}</p>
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
                  className={`px-2.5 py-1.5 rounded-md border text-xs font-medium cursor-pointer ${
                    journey.trainB.platform === pf
                      ? 'bg-[#1E73BE] border-[#1E73BE] text-white'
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
                  onClick={() => updateDelaysAndBuffers(journey.id, { coachB: spec.code })}
                  className={`px-2 py-1 rounded border text-[11px] font-bold font-mono-tabular cursor-pointer ${
                    coachB === spec.code
                      ? 'bg-[#1E73BE] border-[#1E73BE] text-white'
                      : 'bg-white border-[#E3E5EA] text-[#1E2022]'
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
              <span className="font-semibold text-[#1E2022]">{t.wizard.platformWalk}</span>
              <span className="font-mono-tabular font-bold text-[#EB5E4C]">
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
              className="w-full accent-[#EB5E4C]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-[#1E2022]">{t.wizard.footbridgeTime}</span>
              <span className="font-mono-tabular font-bold text-[#EB5E4C]">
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
              className="w-full accent-[#EB5E4C]"
            />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#FDF0ED] border border-[#F5C6BD] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="text-[#1E2022]">
            {samePlatform
              ? 'Same-platform connection detected — footbridge walk time set to 0 mins.'
              : `Cross-platform transfer (${journey.trainA.platform} → ${journey.trainB.platform}) adds ${journey.platformWalkMinutes + journey.footbridgeMinutes} mins walking time.`}
          </span>
          <button
            type="button"
            onClick={() => navigate('/protection')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white font-semibold whitespace-nowrap cursor-pointer"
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
