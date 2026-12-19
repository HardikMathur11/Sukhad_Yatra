import React, { Component, Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Box, Clock, CloudFog, Layers, Train } from 'lucide-react';
import { ConnectionStatus, Language } from '../types/fogMode';
import { RiskStatus } from './RiskStatus';

const LazyTrainTwin3DCanvas = React.lazy(() =>
  import('./TrainTwin3DCanvas').then((m) => ({ default: m.TrainTwin3DCanvas }))
);

export interface TrainTwin3DProps {
  riskState: ConnectionStatus;
  lastKnownStatus?: Exclude<ConnectionStatus, 'UNCERTAIN'> | null;
  trainALabel: string;
  trainBLabel: string;
  stationName: string;
  predictedArrivalA: string;
  expectedDepartureB: string;
  dataAgeLabel: string;
  lang?: Language;
}

interface DeviceCheck {
  webglSupported: boolean;
  isWeakDevice: boolean;
  isMobile: boolean;
  reason: string | null;
}

function detectDeviceCapability(): DeviceCheck {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { webglSupported: false, isWeakDevice: true, isMobile: false, reason: 'SSR environment' };
  }

  const isMobile = window.innerWidth < 768;
  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency ?? 4 : 4;
  const mem =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4
      : 4;

  let webglSupported = false;
  let isSoftwareRenderer = false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (gl) {
      webglSupported = true;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
        isSoftwareRenderer = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
      }
    }
  } catch {
    webglSupported = false;
  }

  if (!webglSupported) {
    return {
      webglSupported: false,
      isWeakDevice: true,
      isMobile,
      reason: 'WebGL unavailable — switched to 2D schematic twin.',
    };
  }
  if (isSoftwareRenderer || cores <= 2 || mem <= 2 || prefersReducedMotion) {
    return {
      webglSupported: true,
      isWeakDevice: true,
      isMobile,
      reason: 'Low-power device or reduced-motion detected — using lightweight 2D twin.',
    };
  }
  return { webglSupported: true, isWeakDevice: false, isMobile, reason: null };
}

class CanvasErrorBoundary extends Component<
  { children: React.ReactNode; onError: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const STATE_VISUAL: Record<
  ConnectionStatus,
  {
    colorHex: string;
    bgTint: string;
    borderTint: string;
    behaviorTitle: string;
    trainAPositionClass: string;
  }
> = {
  SAFE: {
    colorHex: '#1D8A4E',
    bgTint: 'bg-[#E6F1FA]',
    borderTint: 'border-[#1D8A4E]/35',
    behaviorTitle: 'Green Train · Smooth Approach · Clear Sky',
    trainAPositionClass: 'left-[48%] sm:left-[56%] transition-all duration-1000',
  },
  RISKY: {
    colorHex: '#D97706',
    bgTint: 'bg-[#E8E4DA]',
    borderTint: 'border-[#F59E0B]/45',
    behaviorTitle: 'Amber Train · Slowed Approach · Light Fog',
    trainAPositionClass: 'left-[28%] sm:left-[34%] transition-all duration-1000',
  },
  MISSED: {
    colorHex: '#D93829',
    bgTint: 'bg-[#EFE7E6]',
    borderTint: 'border-[#D93829]/35',
    behaviorTitle: 'Red Train · Halted Before Junction · Plan B Ready',
    trainAPositionClass: 'left-[10%] sm:left-[14%]',
  },
  UNCERTAIN: {
    colorHex: '#64748B',
    bgTint: 'bg-[#DCE2E8]',
    borderTint: 'border-[#64748B]/35',
    behaviorTitle: 'Grey Train · Frozen Telemetry · Verify Update Age',
    trainAPositionClass: 'left-[22%] sm:left-[26%]',
  },
};

const TrainTwinLoadingFallback: React.FC = () => (
  <div className="h-[280px] sm:h-[340px] rounded-xl border border-[var(--fm-border)] bg-[var(--fm-surface-subtle)] flex flex-col items-center justify-center gap-2.5 p-6 text-center">
    <div className="w-10 h-10 rounded-xl bg-[var(--fm-surface)] border border-[var(--fm-border)] flex items-center justify-center text-[#1B5698]">
      <Box className="w-5 h-5" />
    </div>
    <p className="text-sm font-bold text-[var(--fm-text)]">Loading 3D Train Twin...</p>
    <p className="text-xs text-[var(--fm-text-secondary)]">
      Preparing low-poly engine, coaches, and station diorama
    </p>
  </div>
);

const TrainTwin2DFallback: React.FC<
  TrainTwin3DProps & { fallbackReason: string | null; onPlanBClick: () => void }
> = ({
  riskState,
  lastKnownStatus,
  trainALabel,
  trainBLabel,
  stationName,
  predictedArrivalA,
  expectedDepartureB,
  dataAgeLabel,
  fallbackReason,
  onPlanBClick,
}) => {
  const vis = STATE_VISUAL[riskState];

  return (
    <div
      className={`rounded-xl border border-[#E3E5EA] ${vis.bgTint} p-4 sm:p-5 space-y-4`}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-bold text-[#1E2022]">{vis.behaviorTitle}</span>
        {fallbackReason && (
          <span className="text-[11px] font-medium text-[#52565E]">{fallbackReason}</span>
        )}
      </div>

      {/* Track 1: Train A Approaching */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-[#52565E]">
          <span className="font-semibold">Track 1 · Approaching Train A</span>
          <span className="font-mono-tabular font-bold text-[#1E2022]">
            {trainALabel} · {predictedArrivalA}
          </span>
        </div>
        <div className="relative h-12 rounded-lg bg-white/85 border border-[#E3E5EA] overflow-hidden flex items-center px-3">
          <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 h-1 bg-[#CBD5E1] rounded-full" />
          <div
            className={`relative z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-white text-xs font-bold shadow-sm ${vis.trainAPositionClass}`}
            style={{ backgroundColor: vis.colorHex }}
          >
            <Train className="w-3.5 h-3.5" />
            <span>Train A</span>
          </div>
          {riskState === 'RISKY' && (
            <span className="ml-auto relative z-10 inline-flex items-center gap-1 text-[11px] font-semibold text-[#B45309]">
              <CloudFog className="w-3.5 h-3.5" />
              Light Fog
            </span>
          )}
          {riskState === 'MISSED' && (
            <span className="ml-auto relative z-10 text-[11px] font-bold text-[#B8281B]">
              HALTED
            </span>
          )}
          {riskState === 'UNCERTAIN' && (
            <span className="ml-auto relative z-10 inline-flex items-center gap-1 text-[11px] font-bold text-[#475569]">
              <Clock className="w-3 h-3" />
              Frozen · {dataAgeLabel}
            </span>
          )}
        </div>
      </div>

      {/* Connecting Platform Divider */}
      <div className="px-3 py-2 rounded-lg bg-[#ECE7DF] border border-[#D8D1C5] flex items-center justify-between gap-2 text-xs">
        <span className="font-bold text-[#1E2022]">{stationName} Platform</span>
        {riskState === 'UNCERTAIN' && lastKnownStatus && (
          <span className="text-[11px] text-[#475569] font-semibold">
            Last known: {lastKnownStatus}
          </span>
        )}
        {riskState === 'MISSED' && (
          <button
            type="button"
            onClick={onPlanBClick}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#D93829] text-white text-[11px] font-bold cursor-pointer"
          >
            <span>Open Plan B</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Track 2: Train B Waiting */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-[#52565E]">
          <span className="font-semibold">Track 2 · Waiting Train B</span>
          <span className="font-mono-tabular font-bold text-[#1E2022]">
            {trainBLabel} · {expectedDepartureB}
          </span>
        </div>
        <div className="relative h-12 rounded-lg bg-white/85 border border-[#E3E5EA] overflow-hidden flex items-center justify-end px-3">
          <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 h-1 bg-[#CBD5E1] rounded-full" />
          <div className="relative z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1E73BE] text-white text-xs font-bold shadow-sm">
            <Train className="w-3.5 h-3.5" />
            <span>Train B ({riskState === 'MISSED' ? 'Departed / Missed' : 'Waiting'})</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TrainTwin3D: React.FC<TrainTwin3DProps> = (props) => {
  const navigate = useNavigate();
  const [device, setDevice] = useState<DeviceCheck>(() => detectDeviceCapability());
  const [renderMode, setRenderMode] = useState<'3d' | '2d'>(() =>
    detectDeviceCapability().isWeakDevice ? '2d' : '3d'
  );
  const [canvasFailed, setCanvasFailed] = useState(false);

  useEffect(() => {
    const onResize = () => {
      const mobileNow = window.innerWidth < 768;
      setDevice((prev) => (prev.isMobile === mobileNow ? prev : { ...prev, isMobile: mobileNow }));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const show2D = renderMode === '2d' || !device.webglSupported || canvasFailed;
  const vis = STATE_VISUAL[props.riskState];

  return (
    <section className="bg-[var(--fm-surface)] border border-[var(--fm-border)] shadow-[0_1px_3px_rgba(32,41,35,0.04)] rounded-2xl p-5 sm:p-6 space-y-4">
      {/* Header + 3D/2D Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#176B52]">
              <Box className="w-3.5 h-3.5" />
              <span>Sukhad Yatra 3D Train Twin</span>
            </span>
            <RiskStatus status={props.riskState} lang={props.lang} size="sm" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--fm-text)] mt-1">
            {vis.behaviorTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {device.webglSupported && !canvasFailed && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--fm-surface-subtle)] border border-[var(--fm-border)]">
              <button
                type="button"
                onClick={() => setRenderMode('3d')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  !show2D ? 'bg-[#176B52] text-white' : 'text-[var(--fm-text-secondary)] hover:text-[var(--fm-text)]'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                <span>3D Twin</span>
              </button>
              <button
                type="button"
                onClick={() => setRenderMode('2d')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  show2D ? 'bg-[#176B52] text-white' : 'text-[var(--fm-text-secondary)] hover:text-[var(--fm-text)]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>2D Fallback</span>
              </button>
            </div>
          )}

          {props.riskState === 'MISSED' && (
            <button
              type="button"
              onClick={() => navigate('/plan-b')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-[#D93829] hover:bg-[#B8281B] text-white text-xs font-semibold cursor-pointer"
            >
              <span>View Plan B</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 3D Canvas with Suspense Loading Fallback & ErrorBoundary, or 2D Fallback */}
      {show2D ? (
        <TrainTwin2DFallback
          {...props}
          fallbackReason={
            canvasFailed
              ? '3D WebGL context interrupted — showing 2D fallback.'
              : device.reason
          }
          onPlanBClick={() => navigate('/plan-b')}
        />
      ) : (
        <div className="relative h-[280px] sm:h-[360px] rounded-xl border border-[#E3E5EA] overflow-hidden bg-[#E6F1FA]">
          <CanvasErrorBoundary onError={() => setCanvasFailed(true)}>
            <Suspense fallback={<TrainTwinLoadingFallback />}>
              <LazyTrainTwin3DCanvas
                riskState={props.riskState}
                trainALabel={props.trainALabel}
                trainBLabel={props.trainBLabel}
                stationName={props.stationName}
                predictedArrivalA={props.predictedArrivalA}
                expectedDepartureB={props.expectedDepartureB}
                dataAgeLabel={props.dataAgeLabel}
                isMobile={device.isMobile}
              />
            </Suspense>
          </CanvasErrorBoundary>

          {/* Compact Overlay Legend */}
          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
            <span className="px-2.5 py-1 rounded-md bg-white/90 border border-[#E3E5EA] text-[11px] font-medium text-[#52565E]">
              Drag to orbit · Scroll/pinch to zoom
            </span>
            {props.riskState === 'UNCERTAIN' && (
              <span className="px-2.5 py-1 rounded-md bg-[#475569]/95 text-white text-[11px] font-semibold">
                Frozen · Updated {props.dataAgeLabel}
                {props.lastKnownStatus ? ` · Last known: ${props.lastKnownStatus}` : ''}
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
