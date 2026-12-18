import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Box,
  Check,
  Footprints,
  MapPin,
  PlusCircle,
  ShieldCheck,
  Train,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { COACH_FORMATION, TrainCoach3DViewer } from '../components/TrainCoach3DViewer';
import { useTranslation } from '../hooks/useTranslation';
import { useFogModeStore } from '../store/useFogModeStore';
import { StationTransferMetrics } from '../three/stationSceneBuilder';
import { evaluateConnection } from '../utils/connectionEngine';

const PLATFORMS = ['Platform 1', 'Platform 2', 'Platform 3', 'Platform 5', 'Platform 9'];

export const CoachPlatform3DPage: React.FC = () => {
  const navigate = useNavigate();
  const { journeys, activeJourneyId, setActiveJourney, updateDelaysAndBuffers } =
    useFogModeStore();
  const { t, lang } = useTranslation();

  const journey =
    journeys.find((j) => j.id === activeJourneyId) ?? journeys[0] ?? null;

  // Preview state when no journey is saved yet (no fake PNR or status)
  const [previewPlatformA, setPreviewPlatformA] = useState('Platform 1');
  const [previewPlatformB, setPreviewPlatformB] = useState('Platform 3');
  const [previewCoachA, setPreviewCoachA] = useState('B2');
  const [previewCoachB, setPreviewCoachB] = useState('A1');
  const [computedMetrics, setComputedMetrics] = useState<StationTransferMetrics | null>(null);
  const [appliedToast, setAppliedToast] = useState(false);

  const stationName = journey ? journey.connectingStation : 'Station Layout Preview';
  const trainAName = journey ? journey.trainA.trainNumberOrName : 'Arriving Train (A)';
  const trainBName = journey ? journey.trainB.trainNumberOrName : 'Connecting Train (B)';
  const platformA = journey ? journey.trainA.platform : previewPlatformA;
  const platformB = journey ? journey.trainB.platform : previewPlatformB;
  const coachA = journey ? journey.trainA.coachPosition ?? 'B2' : previewCoachA;
  const coachB = journey ? journey.trainB.coachPosition ?? 'B1' : previewCoachB;

  const evalRes = journey ? evaluateConnection(journey) : null;

  const handleSelectCoach = (side: 'A' | 'B', code: string) => {
    if (journey) {
      updateDelaysAndBuffers(
        journey.id,
        side === 'A' ? { coachA: code } : { coachB: code }
      );
    } else if (side === 'A') {
      setPreviewCoachA(code);
    } else {
      setPreviewCoachB(code);
    }
  };

  const handleSelectPlatform = (side: 'A' | 'B', pf: string) => {
    if (journey) {
      const otherPf = side === 'A' ? journey.trainB.platform : journey.trainA.platform;
      const same = pf === otherPf;
      updateDelaysAndBuffers(journey.id, {
        ...(side === 'A' ? { platformA: pf } : { platformB: pf }),
        footbridgeMinutes: same ? 0 : Math.max(4, journey.footbridgeMinutes || 8),
      });
    } else if (side === 'A') {
      setPreviewPlatformA(pf);
    } else {
      setPreviewPlatformB(pf);
    }
  };

  const handleApplyWalkEstimate = () => {
    if (!journey || !computedMetrics) return;
    updateDelaysAndBuffers(journey.id, {
      platformWalkMinutes: computedMetrics.estimatedWalkMinutes,
      footbridgeMinutes: computedMetrics.estimatedFobMinutes,
    });
    setAppliedToast(true);
    window.setTimeout(() => setAppliedToast(false), 2400);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EB5E4C]">
            <Box className="w-3.5 h-3.5" />
            <span>Interactive 3D Station & Rake Position</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1E2022] mt-0.5">
            {t.features.coach3d.title}
          </h1>
          <p className="text-sm text-[#757982] mt-0.5">{t.features.coach3d.desc}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {journeys.length > 1 && journey && (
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
          {evalRes && <StatusBadge status={evalRes.status} lang={lang} />}
        </div>
      </div>

      {/* Preview Mode Prompt if user hasn't added a connection yet */}
      {!journey && (
        <div className="bg-[#FDF0ED] border border-[#F5C6BD] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-[#1E2022]">
              Interactive Layout Preview — Add a connection to bind your trains
            </p>
            <p className="text-xs text-[#52565E] mt-0.5">
              Test same-platform island transfers vs cross-platform Foot Over Bridge routes and click any 3D coach to inspect walking distance.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/add-connection')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t.empty.cta}</span>
          </button>
        </div>
      )}

      {/* Main 3D Interactive Viewport */}
      <TrainCoach3DViewer
        stationName={stationName}
        trainAName={trainAName}
        trainBName={trainBName}
        platformA={platformA}
        platformB={platformB}
        coachA={coachA}
        coachB={coachB}
        onSelectCoach={handleSelectCoach}
        onMetricsComputed={setComputedMetrics}
        isPreviewMode={!journey}
        heightClassName="h-[440px] sm:h-[520px]"
      />

      {/* Coach Position Selector & Platform Switcher Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Train A Coach & Platform Selector */}
        <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E3E5EA]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#FDF0ED] border border-[#F5C6BD] flex items-center justify-center text-[#D94E38]">
                <Train className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#D94E38]">{t.common.trainA}</p>
                <h2 className="text-sm font-bold text-[#1E2022]">{trainAName}</h2>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-[#F6F4F0] border border-[#E5E2DC] text-xs font-mono-tabular font-bold text-[#1E2022]">
              {platformA} · {coachA}
            </span>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#757982] flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#EB5E4C]" />
              <span>Arrival Platform</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORMS.map((pf) => (
                <button
                  key={pf}
                  type="button"
                  onClick={() => handleSelectPlatform('A', pf)}
                  className={`px-2.5 py-1.5 rounded-md border text-xs font-medium cursor-pointer ${
                    platformA === pf
                      ? 'bg-[#F06A54] border-[#F06A54] text-white'
                      : 'bg-[#F6F4F0] border-[#E5E2DC] text-[#1E2022] hover:bg-white'
                  }`}
                >
                  {pf}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#757982]">
              Your Arriving Coach Position (Rake Order: Loco → Rear)
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {COACH_FORMATION.map((spec) => (
                <button
                  key={spec.code}
                  type="button"
                  onClick={() => handleSelectCoach('A', spec.code)}
                  title={spec.classLabel}
                  className={`py-2 px-1 rounded-lg border text-xs font-bold font-mono-tabular cursor-pointer transition-colors ${
                    coachA === spec.code
                      ? 'bg-[#F06A54] border-[#F06A54] text-white'
                      : 'bg-white border-[#E3E5EA] text-[#1E2022] hover:bg-[#FDF0ED]'
                  }`}
                >
                  {spec.code}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Train B Coach & Platform Selector */}
        <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E3E5EA]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#EEF5FC] border border-[#C6DDF4] flex items-center justify-center text-[#1E73BE]">
                <Train className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#1E73BE]">{t.common.trainB}</p>
                <h2 className="text-sm font-bold text-[#1E2022]">{trainBName}</h2>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-[#F6F4F0] border border-[#E5E2DC] text-xs font-mono-tabular font-bold text-[#1E2022]">
              {platformB} · {coachB}
            </span>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#757982] flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#1E73BE]" />
              <span>Departure Platform</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PLATFORMS.map((pf) => (
                <button
                  key={pf}
                  type="button"
                  onClick={() => handleSelectPlatform('B', pf)}
                  className={`px-2.5 py-1.5 rounded-md border text-xs font-medium cursor-pointer ${
                    platformB === pf
                      ? 'bg-[#1E73BE] border-[#1E73BE] text-white'
                      : 'bg-[#F6F4F0] border-[#E5E2DC] text-[#1E2022] hover:bg-white'
                  }`}
                >
                  {pf}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#757982]">
              Your Boarding Coach Position (Rake Order: Rear → Loco)
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {COACH_FORMATION.map((spec) => (
                <button
                  key={spec.code}
                  type="button"
                  onClick={() => handleSelectCoach('B', spec.code)}
                  title={spec.classLabel}
                  className={`py-2 px-1 rounded-lg border text-xs font-bold font-mono-tabular cursor-pointer transition-colors ${
                    coachB === spec.code
                      ? 'bg-[#1E73BE] border-[#1E73BE] text-white'
                      : 'bg-white border-[#E3E5EA] text-[#1E2022] hover:bg-[#EEF5FC]'
                  }`}
                >
                  {spec.code}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Transfer Summary & Sync to Connection Protection */}
      {computedMetrics && (
        <section className="bg-white border border-[#E3E5EA] shadow-[0_1px_4px_rgba(0,0,0,0.05)] rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F6F4F0] border border-[#E5E2DC] flex items-center justify-center shrink-0">
              <Footprints className="w-5 h-5 text-[#EB5E4C]" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-[#1E2022]">
                {computedMetrics.isSamePlatform
                  ? `Same Island Platform Transfer (${platformA})`
                  : `Cross-Platform FOB Transfer (${platformA} → ${platformB})`}
              </h3>
              <p className="text-xs text-[#757982]">
                Estimated walking distance{' '}
                <strong className="text-[#1E2022] font-mono-tabular">
                  {computedMetrics.distanceMeters} m
                </strong>{' '}
                from Coach <strong className="text-[#D94E38]">{coachA}</strong> to Coach{' '}
                <strong className="text-[#1E73BE]">{coachB}</strong> · Platform walk ~
                <strong className="text-[#1E2022]">{computedMetrics.estimatedWalkMinutes}m</strong>
                {!computedMetrics.isSamePlatform && (
                  <>
                    {' '}
                    + Foot Over Bridge ~
                    <strong className="text-[#1E2022]">{computedMetrics.estimatedFobMinutes}m</strong>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {journey && (
              <>
                <button
                  type="button"
                  onClick={handleApplyWalkEstimate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-lg border border-[#E3E5EA] bg-[#F6F4F0] hover:bg-[#FDF0ED] hover:border-[#F5C6BD] text-xs font-semibold text-[#1E2022] cursor-pointer"
                >
                  {appliedToast ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1D8A4E]" />
                      <span className="text-[#1D8A4E]">Walk Time Applied</span>
                    </>
                  ) : (
                    <span>
                      Apply {computedMetrics.estimatedWalkMinutes + computedMetrics.estimatedFobMinutes}m to Connection
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/protection')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-lg bg-[#F06A54] hover:bg-[#E05943] text-white text-xs font-semibold cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t.features.connectionProtection.title}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
