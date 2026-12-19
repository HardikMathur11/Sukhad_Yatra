import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, CloudFog, Eye, Footprints, RotateCcw } from 'lucide-react';
import { buildStationScene, StationTransferMetrics } from '../three/stationSceneBuilder';
import { COACH_FORMATION, disposeObject3D } from '../three/trainBuilders';

export type CameraPreset = 'overview' | 'trainA' | 'fob' | 'trainB' | 'top';
export type FogVisibilityMode = 'CLEAR' | 'MIST' | 'DENSE';

export interface TrainCoach3DViewerProps {
  stationName: string;
  trainAName: string;
  trainBName: string;
  platformA: string;
  platformB: string;
  coachA: string;
  coachB: string;
  onSelectCoach?: (side: 'A' | 'B', coachCode: string) => void;
  onMetricsComputed?: (metrics: StationTransferMetrics) => void;
  heightClassName?: string;
  isPreviewMode?: boolean;
}

interface CameraGoal {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

export const TrainCoach3DViewer: React.FC<TrainCoach3DViewerProps> = ({
  stationName,
  trainAName,
  trainBName,
  platformA,
  platformB,
  coachA,
  coachB,
  onSelectCoach,
  onMetricsComputed,
  heightClassName = 'h-[440px] sm:h-[520px]',
  isPreviewMode = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onSelectCoachRef = useRef(onSelectCoach);
  const onMetricsRef = useRef(onMetricsComputed);
  onSelectCoachRef.current = onSelectCoach;
  onMetricsRef.current = onMetricsComputed;

  const [preset, setPreset] = useState<CameraPreset>('overview');
  const [fogMode, setFogMode] = useState<FogVisibilityMode>('CLEAR');
  const [controlsOpen, setControlsOpen] = useState(true);
  const [metrics, setMetrics] = useState<StationTransferMetrics | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  // Refs for imperative Three.js handles
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const stationGroupRef = useRef<THREE.Group | null>(null);
  const clickableRef = useRef<THREE.Object3D[]>([]);
  const metricsRef = useRef<StationTransferMetrics | null>(null);
  const cameraGoalRef = useRef<CameraGoal | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const isSoftwareGlRef = useRef(false);

  // 1. Initialize WebGLRenderer, Camera, Controls, Lighting & RoomEnvironment ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const gl = renderer.getContext();
    let rendererStr = '';
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      rendererStr = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
        : String(gl.getParameter(gl.RENDERER));
    } catch {
      rendererStr = '';
    }
    const isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      rendererStr
    );
    isSoftwareGlRef.current = isSoftware;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftware;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe4ebf2);
    scene.fog = new THREE.FogExp2(0xe4ebf2, 0.0018);
    sceneRef.current = scene;

    // RoomEnvironment for realistic metallic rails, bogies & glass reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xcfe0f5, 0x9b9286, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4e2, 2.05);
    sunLight.position.set(28, 36, 22);
    if (!isSoftware) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 4;
      sunLight.shadow.camera.far = 110;
      sunLight.shadow.camera.left = -48;
      sunLight.shadow.camera.right = 48;
      sunLight.shadow.camera.top = 30;
      sunLight.shadow.camera.bottom = -30;
      sunLight.shadow.bias = -0.0004;
    }
    scene.add(sunLight);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.3, 280);
    camera.position.set(22, 24, 34);
    cameraRef.current = camera;
    renderer.setSize(width, height, false);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 8;
    controls.maxDistance = 96;
    controls.maxPolarAngle = Math.PI * 0.475;
    controls.target.set(0, 1.5, 0);
    controls.update();
    controlsRef.current = controls;

    // Coalesced render-on-demand loop
    let rafId = 0;
    let lastTime = performance.now();

    const drawFrame = () => {
      rafId = 0;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      let needsMore = false;

      // Smooth damped camera preset glide
      const goal = cameraGoalRef.current;
      if (goal) {
        const lambda = 7.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.pos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.pos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.pos.z, lambda, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, goal.target.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, goal.target.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, goal.target.z, lambda, dt);

        if (
          camera.position.distanceTo(goal.pos) < 0.09 &&
          controls.target.distanceTo(goal.target) < 0.09
        ) {
          camera.position.copy(goal.pos);
          controls.target.copy(goal.target);
          cameraGoalRef.current = null;
        } else {
          needsMore = true;
        }
      }

      if (controls.update()) {
        needsMore = true;
      }

      renderer.render(scene, camera);

      if (isSoftwareGlRef.current) {
        try {
          renderer.getContext().finish();
        } catch {
          // ignore
        }
      }

      if (needsMore) {
        requestRender();
      }
    };

    const requestRender = () => {
      if (rafId !== 0) return;
      rafId = requestAnimationFrame(drawFrame);
    };
    requestRenderRef.current = requestRender;

    const handleControlStart = () => {
      cameraGoalRef.current = null;
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', requestRender);

    // Raycaster coach click & hover cursor
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const getHitCoach = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableRef.current, false);
      if (hits.length === 0) return null;
      const data = hits[0].object.userData;
      if (!data?.clickableCoach) return null;
      return data as { trainSide: 'A' | 'B'; coachCode: string };
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;
      const hit = getHitCoach(e.clientX, e.clientY);
      if (hit && onSelectCoachRef.current) {
        onSelectCoachRef.current(hit.trainSide, hit.coachCode);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = getHitCoach(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // ResizeObserver for crisp responsive viewport
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.round(entry.contentRect.width), 280);
        const h = Math.max(Math.round(entry.contentRect.height), 220);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    requestRender();

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      if (stationGroupRef.current) {
        scene.remove(stationGroupRef.current);
        disposeObject3D(stationGroupRef.current);
        stationGroupRef.current = null;
      }
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, []);

  // 2. Rebuild station, trains, coaches & walking route whenever inputs change
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene || !renderer) return;

    if (stationGroupRef.current) {
      scene.remove(stationGroupRef.current);
      disposeObject3D(stationGroupRef.current);
      stationGroupRef.current = null;
    }

    const built = buildStationScene({
      stationName,
      trainAName,
      trainBName,
      platformA,
      platformB,
      coachA,
      coachB,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    });

    scene.add(built.root);
    stationGroupRef.current = built.root;
    clickableRef.current = built.clickableMeshes;
    metricsRef.current = built.metrics;
    setMetrics(built.metrics);
    onMetricsRef.current?.(built.metrics);

    requestRenderRef.current();
  }, [stationName, trainAName, trainBName, platformA, platformB, coachA, coachB]);

  // 3. Apply atmospheric fog density changes cleanly
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const skyColor =
      fogMode === 'DENSE' ? 0xc8d0da : fogMode === 'MIST' ? 0xd7dfe7 : 0xe4ebf2;
    const density =
      fogMode === 'DENSE' ? 0.0155 : fogMode === 'MIST' ? 0.0072 : 0.0018;
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.FogExp2(skyColor, density);
    requestRenderRef.current();
  }, [fogMode]);

  // 4. Camera preset transitions
  const applyPreset = (nextPreset: CameraPreset) => {
    setPreset(nextPreset);
    const m = metricsRef.current;
    if (!m) return;

    let goal: CameraGoal;
    if (nextPreset === 'trainA') {
      goal = {
        pos: new THREE.Vector3(m.coachACenter.x + 8, 6.2, m.coachACenter.z - 12.5),
        target: new THREE.Vector3(m.coachACenter.x, 1.8, m.coachACenter.z + 1.5),
      };
    } else if (nextPreset === 'trainB') {
      goal = {
        pos: new THREE.Vector3(m.coachBCenter.x + 8, 6.2, m.coachBCenter.z + 12.5),
        target: new THREE.Vector3(m.coachBCenter.x, 1.8, m.coachBCenter.z - 1.5),
      };
    } else if (nextPreset === 'fob') {
      goal = {
        pos: new THREE.Vector3(m.fobCenter.x + 17, 11.5, 16),
        target: new THREE.Vector3(m.fobCenter.x, 2.8, 0),
      };
    } else if (nextPreset === 'top') {
      goal = {
        pos: new THREE.Vector3(0, 60, 8),
        target: new THREE.Vector3(0, 0, 0),
      };
    } else {
      goal = {
        pos: new THREE.Vector3(22, 24, 34),
        target: new THREE.Vector3(0, 1.5, 0),
      };
    }

    cameraGoalRef.current = goal;
    requestRenderRef.current();
  };

  if (webglUnavailable) {
    return (
      <div className="rounded-xl border border-[var(--fm-border)] bg-[var(--fm-surface-subtle)] p-6 text-center space-y-2">
        <p className="text-sm font-bold text-[var(--fm-text)]">3D Platform View Unavailable</p>
        <p className="text-xs text-[var(--fm-text-secondary)]">
          WebGL graphics could not be initialized on this browser. Please use the 2D Platform Watch controls above.
        </p>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${heightClassName} rounded-xl border border-[var(--fm-border)] bg-[#E4EBF2] overflow-hidden select-none`}>
      {/* Isolated empty WebGL mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Compact HUD: Station, Train A & B Coach + Walk Metrics */}
      <div className="absolute top-3 left-3 max-w-[320px] sm:max-w-[380px] bg-[var(--fm-surface)]/95 border border-[var(--fm-border)] shadow-md rounded-xl p-3 space-y-2 pointer-events-auto">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[var(--fm-text)] truncate">
            {stationName || 'Connecting Station'}
          </span>
          {isPreviewMode && (
            <span className="px-2 py-0.5 rounded-md bg-[#D98218]/10 border border-[#D98218]/25 text-[11px] font-semibold text-[#B45309] whitespace-nowrap">
              Preview
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="px-2.5 py-1.5 rounded-lg bg-[#C62828]/8 border border-[#C62828]/25">
            <p className="text-[11px] text-[var(--fm-text-secondary)] truncate">
              {trainAName || 'First Train'}
            </p>
            <p className="font-bold text-[#C62828]">
              {platformA} · Coach {coachA}
            </p>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-[#1B5698]/8 border border-[#1B5698]/25">
            <p className="text-[11px] text-[var(--fm-text-secondary)] truncate">
              {trainBName || 'Second Train'}
            </p>
            <p className="font-bold text-[#1B5698]">
              {platformB} · Coach {coachB}
            </p>
          </div>
        </div>

        {metrics && (
          <div className="flex items-center justify-between gap-2 pt-0.5 text-xs text-[var(--fm-text-secondary)]">
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--fm-text)]">
              <Footprints className="w-3.5 h-3.5 text-[#C62828]" />
              {metrics.distanceMeters}m walk
            </span>
            <span className="font-mono-tabular font-semibold text-[#16865D]">
              {metrics.isSamePlatform
                ? `Same Platform (~${metrics.estimatedWalkMinutes}m)`
                : `Bridge + Walk (~${metrics.estimatedWalkMinutes + metrics.estimatedFobMinutes}m)`}
            </span>
          </div>
        )}
      </div>

      {/* Top-Right Compact Hint & Reset Button */}
      <div className="absolute top-3 right-3 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={() => applyPreset('overview')}
          title="Reset 3D Camera"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/95 hover:bg-[#FDF0ED] border border-[#E3E5EA] text-[11px] font-semibold text-[#1E2022] shadow-[0_2px_8px_rgba(0,0,0,0.08)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#EB5E4C]" />
          <span className="hidden sm:inline">Reset View</span>
        </button>
      </div>

      {/* Collapsible Bottom Control Dock (Camera Presets + Fog Toggle + Coach Tip) */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-col items-center pointer-events-none">
        <div className="pointer-events-auto max-w-full bg-white/95 border border-[#E3E5EA] shadow-[0_3px_12px_rgba(0,0,0,0.1)] rounded-xl overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#E3E5EA] bg-[#F6F4F0]">
            <span className="text-[11px] font-semibold text-[#52565E]">
              Click any 3D coach to move your berth · Drag to orbit
            </span>
            <button
              type="button"
              onClick={() => setControlsOpen((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1E73BE] cursor-pointer whitespace-nowrap"
            >
              <span>{controlsOpen ? 'Hide Controls' : 'Show Controls'}</span>
              {controlsOpen ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {controlsOpen && (
            <div className="p-2.5 flex flex-wrap items-center justify-center gap-2">
              {/* Camera Views */}
              <div className="flex items-center gap-1 flex-wrap justify-center">
                <Eye className="w-3.5 h-3.5 text-[#757982] mr-0.5 hidden sm:inline" />
                {(
                  [
                    { id: 'overview', label: 'Overview' },
                    { id: 'trainA', label: `Train A (${coachA})` },
                    { id: 'fob', label: metrics?.isSamePlatform ? 'Island Path' : 'FOB Bridge' },
                    { id: 'trainB', label: `Train B (${coachB})` },
                    { id: 'top', label: 'Top Map' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => applyPreset(item.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                      preset === item.id
                        ? 'bg-[#F06A54] border-[#F06A54] text-white'
                        : 'bg-white border-[#E3E5EA] text-[#1E2022] hover:bg-[#FDF0ED]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <span className="hidden md:inline-block w-px h-5 bg-[#E3E5EA]" />

              {/* Winter Fog Visibility Switcher */}
              <div className="flex items-center gap-1">
                <CloudFog className="w-3.5 h-3.5 text-[#1E73BE] mr-0.5" />
                {(['CLEAR', 'MIST', 'DENSE'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFogMode(mode)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                      fogMode === mode
                        ? 'bg-[#1E73BE] border-[#1E73BE] text-white'
                        : 'bg-white border-[#E3E5EA] text-[#52565E] hover:bg-[#F6F4F0]'
                    }`}
                  >
                    {mode === 'CLEAR' ? 'Clear' : mode === 'MIST' ? 'Mist' : 'Dense Fog'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export { COACH_FORMATION };
