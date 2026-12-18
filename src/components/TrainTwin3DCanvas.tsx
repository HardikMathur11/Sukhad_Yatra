import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { ConnectionStatus } from '../types/fogMode';

export interface TrainTwinSceneProps {
  riskState: ConnectionStatus;
  trainALabel: string;
  trainBLabel: string;
  stationName: string;
  predictedArrivalA: string;
  expectedDepartureB: string;
  dataAgeLabel: string;
  isMobile: boolean;
}

const RISK_SCENE_CONFIG: Record<
  ConnectionStatus,
  {
    trainColor: string;
    stripeColor: string;
    signalColor: string;
    skyColor: string;
    fogColor: string;
    fogNear: number;
    fogFar: number;
    speed: number;
    label: string;
  }
> = {
  SAFE: {
    trainColor: '#1D8A4E',
    stripeColor: '#E8F7EE',
    signalColor: '#22C55E',
    skyColor: '#E6F1FA',
    fogColor: '#E6F1FA',
    fogNear: 38,
    fogFar: 90,
    speed: 2.2,
    label: 'SAFE · Smooth Approach',
  },
  RISKY: {
    trainColor: '#D97706',
    stripeColor: '#FEF3C7',
    signalColor: '#F59E0B',
    skyColor: '#E8E4DA',
    fogColor: '#E8E4DA',
    fogNear: 11,
    fogFar: 34,
    speed: 0.78,
    label: 'RISKY · Slowed by Light Fog',
  },
  MISSED: {
    trainColor: '#D93829',
    stripeColor: '#FEE2E2',
    signalColor: '#EF4444',
    skyColor: '#EFE7E6',
    fogColor: '#EFE7E6',
    fogNear: 18,
    fogFar: 46,
    speed: 0,
    label: 'MISSED · Halted (Plan B Needed)',
  },
  UNCERTAIN: {
    trainColor: '#64748B',
    stripeColor: '#E2E8F0',
    signalColor: '#94A3B8',
    skyColor: '#DCE2E8',
    fogColor: '#DCE2E8',
    fogNear: 14,
    fogFar: 38,
    speed: 0,
    label: 'UNCERTAIN · Frozen Telemetry',
  },
};

interface LowPolyTrainProps {
  bodyColor: string;
  stripeColor: string;
  headlightColor?: string;
  coachCount?: number;
  facing?: 1 | -1;
}

const LowPolyTrain: React.FC<LowPolyTrainProps> = React.memo(
  ({ bodyColor, stripeColor, headlightColor = '#FFF3C4', coachCount = 3, facing = 1 }) => {
    const coachIndices = useMemo(
      () => Array.from({ length: coachCount }, (_, i) => i),
      [coachCount]
    );

    return (
      <group scale={[facing, 1, 1]}>
        {/* Low-poly Electric Locomotive Engine at x = +3.1 */}
        <group position={[3.1, 0, 0]}>
          {/* Chassis */}
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[2.5, 0.22, 1.08]} />
            <meshStandardMaterial color="#272C33" roughness={0.7} />
          </mesh>
          {/* Main Engine Body */}
          <RoundedBox args={[2.3, 0.85, 1.02]} radius={0.08} smoothness={2} position={[0, 0.8, 0]}>
            <meshStandardMaterial color={bodyColor} roughness={0.45} metalness={0.15} />
          </RoundedBox>
          {/* Nose / Cab Windshield */}
          <mesh position={[0.92, 0.92, 0]}>
            <boxGeometry args={[0.5, 0.34, 0.88]} />
            <meshStandardMaterial color="#1E293B" roughness={0.2} metalness={0.3} />
          </mesh>
          {/* Accent Waist Stripe */}
          <mesh position={[0, 0.65, 0]}>
            <boxGeometry args={[2.34, 0.12, 1.04]} />
            <meshStandardMaterial color={stripeColor} roughness={0.4} />
          </mesh>
          {/* Headlight */}
          <mesh position={[1.17, 0.62, 0]}>
            <boxGeometry args={[0.06, 0.16, 0.32]} />
            <meshStandardMaterial
              color={headlightColor}
              emissive={headlightColor}
              emissiveIntensity={1.2}
            />
          </mesh>
          {/* Pantograph */}
          <mesh position={[-0.3, 1.32, 0]}>
            <boxGeometry args={[0.55, 0.16, 0.5]} />
            <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
          </mesh>
          {/* Wheels */}
          {[-0.75, 0, 0.75].map((wx) => (
            <mesh key={wx} position={[wx, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.16, 0.16, 1.12, 10]} />
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
            </mesh>
          ))}
        </group>

        {/* Coupled Passenger Coaches */}
        {coachIndices.map((idx) => {
          const x = 0.55 - idx * 2.45;
          return (
            <group key={idx} position={[x, 0, 0]}>
              {/* Coupler */}
              <mesh position={[1.18, 0.34, 0]}>
                <boxGeometry args={[0.24, 0.1, 0.22]} />
                <meshStandardMaterial color="#1E293B" />
              </mesh>
              {/* Underframe */}
              <mesh position={[0, 0.28, 0]}>
                <boxGeometry args={[2.22, 0.18, 1.02]} />
                <meshStandardMaterial color="#272C33" roughness={0.75} />
              </mesh>
              {/* Coach Shell */}
              <RoundedBox
                args={[2.2, 0.78, 0.98]}
                radius={0.06}
                smoothness={2}
                position={[0, 0.76, 0]}
              >
                <meshStandardMaterial color={bodyColor} roughness={0.48} metalness={0.12} />
              </RoundedBox>
              {/* Window Band */}
              <mesh position={[0, 0.85, 0]}>
                <boxGeometry args={[2.02, 0.26, 1.0]} />
                <meshStandardMaterial color="#1E293B" roughness={0.25} />
              </mesh>
              {/* Lower Cream/White Stripe */}
              <mesh position={[0, 0.56, 0]}>
                <boxGeometry args={[2.22, 0.1, 1.0]} />
                <meshStandardMaterial color={stripeColor} roughness={0.45} />
              </mesh>
              {/* Bogie Wheels */}
              {[-0.72, 0.72].map((wx) => (
                <mesh key={wx} position={[wx, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.15, 0.15, 1.06, 10]} />
                  <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.4} />
                </mesh>
              ))}
            </group>
          );
        })}
      </group>
    );
  }
);

LowPolyTrain.displayName = 'LowPolyTrain';

const StationTwinWorld: React.FC<TrainTwinSceneProps> = ({
  riskState,
  trainALabel,
  trainBLabel,
  stationName,
  predictedArrivalA,
  expectedDepartureB,
  dataAgeLabel,
}) => {
  const cfg = RISK_SCENE_CONFIG[riskState];
  const trainARef = useRef<THREE.Group | null>(null);
  const trainBRef = useRef<THREE.Group | null>(null);
  const progressRef = useRef<number>(0.25);

  useFrame((_, delta) => {
    const trainA = trainARef.current;
    const trainB = trainBRef.current;
    if (!trainA || !trainB) return;

    if (riskState === 'UNCERTAIN') {
      // Frozen animation: hold Train A steady on approach and Train B stationary
      trainA.position.x = -5.5;
      trainB.position.x = 1.5;
      return;
    }

    if (riskState === 'MISSED') {
      // Halted Train A short of the station; Train B pulls away / Plan B needed
      trainA.position.x = -7.2;
      progressRef.current = (progressRef.current + delta * 0.65) % 1;
      trainB.position.x = 2.0 + Math.sin(progressRef.current * Math.PI) * 1.4;
      return;
    }

    // SAFE or RISKY: Train A glides smoothly (or slowly under light fog) into the station
    const clampedDelta = Math.min(delta, 0.05);
    progressRef.current = (progressRef.current + clampedDelta * (cfg.speed * 0.09)) % 1;
    // Approach from x = -11.5 to x = -0.8
    trainA.position.x = -11.5 + progressRef.current * 10.7;
    trainB.position.x = 1.2;
  });

  return (
    <>
      <color attach="background" args={[cfg.skyColor]} />
      <fog attach="fog" args={[cfg.fogColor, cfg.fogNear, cfg.fogFar]} />

      {/* Lightweight, mobile-friendly 3-light rig */}
      <ambientLight intensity={0.85} />
      <hemisphereLight args={['#FFFFFF', '#CBD5E1', 0.65]} />
      <directionalLight position={[10, 14, 10]} intensity={1.15} />

      {/* Ground Slab */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[56, 26]} />
        <meshStandardMaterial color="#D8DEE6" roughness={0.95} />
      </mesh>

      {/* Track 1 (Train A Approaching) & Track 2 (Train B Waiting) */}
      {[-2.2, 2.2].map((trackZ) => (
        <group key={trackZ} position={[0, 0, trackZ]}>
          {/* Ballast bed */}
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[38, 0.06, 1.8]} />
            <meshStandardMaterial color="#948F86" roughness={0.95} />
          </mesh>
          {/* Steel Rails */}
          {[-0.45, 0.45].map((rz) => (
            <mesh key={rz} position={[0, 0.08, rz]}>
              <boxGeometry args={[38, 0.05, 0.07]} />
              <meshStandardMaterial color="#64748B" metalness={0.8} roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Central Island Station Platform */}
      <group position={[1.2, 0, 0]}>
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[15, 0.44, 2.3]} />
          <meshStandardMaterial color="#ECE7DF" roughness={0.88} />
        </mesh>
        {/* Tactile yellow edge strips */}
        {[-1.08, 1.08].map((ez) => (
          <mesh key={ez} position={[0, 0.445, ez]}>
            <boxGeometry args={[15, 0.02, 0.12]} />
            <meshStandardMaterial color="#FACC15" roughness={0.6} />
          </mesh>
        ))}
        {/* Station Canopy */}
        <mesh position={[0, 2.15, 0]}>
          <boxGeometry args={[9.5, 0.12, 2.1]} />
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>
        {[-3.6, 0, 3.6].map((px) => (
          <mesh key={px} position={[px, 1.28, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 1.75, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.4} />
          </mesh>
        ))}

        {/* Station Signal Mast tied to riskState */}
        <group position={[-6.8, 0.44, 0]}>
          <mesh position={[0, 1.1, 0]}>
            <cylinderGeometry args={[0.06, 0.08, 2.2, 8]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, 2.15, 0]}>
            <boxGeometry args={[0.26, 0.42, 0.24]} />
            <meshStandardMaterial color="#1E293B" />
          </mesh>
          <mesh position={[-0.14, 2.18, 0]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial
              color={cfg.signalColor}
              emissive={cfg.signalColor}
              emissiveIntensity={1.6}
            />
          </mesh>
        </group>

        {/* Station Label */}
        <Html position={[0, 2.85, 0]} center distanceFactor={18}>
          <div className="px-2.5 py-1 rounded-md bg-white/95 border border-[#E3E5EA] shadow-sm text-[11px] font-bold text-[#1E2022] whitespace-nowrap pointer-events-none">
            {stationName}
          </div>
        </Html>
      </group>

      {/* Train A: Approaching on Track 1 (z = -2.2) */}
      <group ref={trainARef} position={[-5.5, 0.08, -2.2]}>
        <LowPolyTrain
          bodyColor={cfg.trainColor}
          stripeColor={cfg.stripeColor}
          headlightColor={riskState === 'UNCERTAIN' ? '#CBD5E1' : '#FFF3C4'}
          coachCount={3}
          facing={1}
        />
        <Html position={[1.2, 1.85, 0]} center distanceFactor={18}>
          <div className="px-2 py-0.5 rounded bg-[#1E2022]/90 text-white text-[10px] font-semibold whitespace-nowrap pointer-events-none">
            Train A · {trainALabel} ({predictedArrivalA})
          </div>
        </Html>
      </group>

      {/* Train B: Waiting at Connecting Station on Track 2 (z = +2.2) */}
      <group ref={trainBRef} position={[1.2, 0.08, 2.2]}>
        <LowPolyTrain
          bodyColor="#1E73BE"
          stripeColor="#E0F2FE"
          headlightColor="#FFF3C4"
          coachCount={3}
          facing={1}
        />
        <Html position={[1.2, 1.85, 0]} center distanceFactor={18}>
          <div className="px-2 py-0.5 rounded bg-[#1E73BE]/95 text-white text-[10px] font-semibold whitespace-nowrap pointer-events-none">
            Train B · {trainBLabel} ({expectedDepartureB})
          </div>
        </Html>
      </group>

      {/* Plan B Indication Marker in 3D when MISSED */}
      {riskState === 'MISSED' && (
        <Html position={[-3.2, 2.6, 0]} center distanceFactor={16}>
          <div className="px-2.5 py-1 rounded-md bg-[#D93829] text-white text-[11px] font-bold shadow-md whitespace-nowrap pointer-events-none">
            HALTED · CHECK PLAN B
          </div>
        </Html>
      )}

      {/* Frozen Update Marker in 3D when UNCERTAIN */}
      {riskState === 'UNCERTAIN' && (
        <Html position={[-3.2, 2.6, 0]} center distanceFactor={16}>
          <div className="px-2.5 py-1 rounded-md bg-[#475569] text-white text-[11px] font-bold shadow-md whitespace-nowrap pointer-events-none">
            FROZEN · Updated {dataAgeLabel}
          </div>
        </Html>
      )}

      <OrbitControls
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        maxPolarAngle={Math.PI / 2.15}
        minPolarAngle={0.3}
        minDistance={8}
        maxDistance={26}
        target={[-1.2, 0.7, 0]}
      />
    </>
  );
};

export const TrainTwin3DCanvas: React.FC<TrainTwinSceneProps> = (props) => {
  return (
    <Canvas
      dpr={props.isMobile ? [1, 1.25] : [1, 1.5]}
      frameloop={props.riskState === 'UNCERTAIN' ? 'demand' : 'always'}
      camera={{ position: props.isMobile ? [0, 7.5, 16] : [0, 6.2, 13.5], fov: 44 }}
      gl={{ antialias: !props.isMobile, powerPreference: 'high-performance', alpha: false }}
    >
      <StationTwinWorld {...props} />
    </Canvas>
  );
};
