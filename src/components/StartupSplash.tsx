import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * Module-scoped guard: plays on every fresh page open or browser refresh,
 * while preventing React re-renders or route changes from restarting it.
 */
let hasCompletedInitialIntro = false;

interface Built3DTrain {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  dispose: () => void;
}

function createSukhadYatra3DTrain(): Built3DTrain {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Authentic Multi-Color Indian Railways Liveries (Green, Blue, Red + White/Steel)
  const forestGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x176b52, roughness: 0.3, metalness: 0.18 })
  );
  const forestDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f4938, roughness: 0.38, metalness: 0.2 })
  );
  const lhbRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.28, metalness: 0.2 })
  );
  const lhbDarkRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8e1b1b, roughness: 0.36, metalness: 0.2 })
  );
  const railBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b5698, roughness: 0.28, metalness: 0.2 })
  );
  const railDarkBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x123b6b, roughness: 0.36, metalness: 0.2 })
  );
  const whiteBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.14 })
  );
  const silverRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6eae7, roughness: 0.38, metalness: 0.34 })
  );
  const chassisMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d2428, roughness: 0.6, metalness: 0.48 })
  );
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x859098, roughness: 0.26, metalness: 0.88 })
  );
  const cabGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0d1b26,
      roughness: 0.06,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })
  );
  const coachWindowMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1c2b36,
      emissive: 0xffd180,
      emissiveIntensity: 0.32,
      roughness: 0.1,
      metalness: 0.15,
      clearcoat: 1.0,
    })
  );
  const headlampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffe082,
      emissiveIntensity: 2.5,
      roughness: 0.12,
    })
  );
  const tailLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff4d4d,
      emissive: 0xe53935,
      emissiveIntensity: 2.2,
      roughness: 0.18,
    })
  );
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
    })
  );

  const coachLength = 7.4;
  const coachStep = 7.95;
  const locoLength = 8.5;

  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 18));
  wheelGeo.rotateX(Math.PI / 2);
  const hubGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.07, 0.16));

  const addWheelWithSpoke = (parent: THREE.Group, x: number, y: number, z: number) => {
    const axlePivot = new THREE.Group();
    axlePivot.position.set(x, y, z);
    const wheel = new THREE.Mesh(wheelGeo, steelMat);
    const spoke = new THREE.Mesh(hubGeo, chassisMat);
    axlePivot.add(wheel, spoke);
    parent.add(axlePivot);
    wheels.push(axlePivot);
  };

  // 1. Lead WAP-7 Electric Locomotive (White shell, Crimson Red belt + Blue & Green stripes)
  const loco = new THREE.Group();
  const locoUnderframe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(locoLength, 0.34, 2.74)),
    chassisMat
  );
  locoUnderframe.position.y = 0.72;
  locoUnderframe.castShadow = true;
  loco.add(locoUnderframe);

  const locoBogieGeo = trackGeo(new THREE.BoxGeometry(2.75, 0.24, 2.15));
  for (const bx of [-2.4, 2.4]) {
    const bogie = new THREE.Mesh(locoBogieGeo, chassisMat);
    bogie.position.set(bx, 0.44, 0);
    loco.add(bogie);
    for (const ax of [-0.9, 0, 0.9]) {
      addWheelWithSpoke(loco, bx + ax, 0.36, 1.04);
      addWheelWithSpoke(loco, bx + ax, 0.36, -1.04);
    }
  }

  const locoShell = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(locoLength - 0.5, 2.02, 2.82)),
    whiteBodyMat
  );
  locoShell.position.y = 1.9;
  locoShell.castShadow = true;
  locoShell.receiveShadow = true;
  loco.add(locoShell);

  const locoRedBelt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(locoLength - 0.42, 0.44, 2.86)),
    lhbRedMat
  );
  locoRedBelt.position.y = 1.14;
  loco.add(locoRedBelt);

  const locoBlueStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(locoLength - 0.42, 0.15, 2.87)),
    railBlueMat
  );
  locoBlueStripe.position.y = 1.44;
  loco.add(locoBlueStripe);

  const locoGreenStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(locoLength - 0.46, 0.13, 2.85)),
    forestGreenMat
  );
  locoGreenStripe.position.y = 2.82;
  loco.add(locoGreenStripe);

  // Slanted Aerodynamic Cabs
  const cabGeo = trackGeo(new THREE.BoxGeometry(0.68, 1.88, 2.74));
  const windshieldGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.58, 2.12));
  for (const endSign of [-1, 1]) {
    const cab = new THREE.Mesh(cabGeo, whiteBodyMat);
    cab.position.set(endSign * (locoLength / 2 - 0.34), 1.86, 0);
    cab.rotation.z = endSign * -0.09;
    cab.castShadow = true;
    loco.add(cab);

    const glass = new THREE.Mesh(windshieldGeo, cabGlassMat);
    glass.position.set(endSign * (locoLength / 2 - 0.04), 2.32, 0);
    glass.rotation.z = endSign * -0.09;
    loco.add(glass);
  }

  // Twin Warm LED Headlamps + Volumetric Beam Cone + Crimson Buffer Beam
  const leadX = locoLength / 2 + 0.02;
  const lampGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14));
  lampGeo.rotateZ(Math.PI / 2);
  for (const zOff of [-0.54, 0.54]) {
    const lamp = new THREE.Mesh(lampGeo, headlampMat);
    lamp.position.set(leadX, 1.46, zOff);
    loco.add(lamp);
  }
  const upperLamp = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.22, 0.44)),
    headlampMat
  );
  upperLamp.position.set(leadX - 0.05, 2.74, 0);
  loco.add(upperLamp);

  const beamGeo = trackGeo(new THREE.ConeGeometry(2.1, 9.5, 20, 1, true));
  beamGeo.rotateZ(Math.PI / 2);
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(leadX + 4.75, 1.42, 0);
  loco.add(beam);

  const cattleGuard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.34, 0.36, 2.76)),
    lhbDarkRedMat
  );
  cattleGuard.position.set(locoLength / 2 + 0.06, 0.6, 0);
  loco.add(cattleGuard);

  // Curved Roof + Raised Diamond Pantograph
  const locoRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(locoLength - 1.1, 0.22, 2.25)),
    silverRoofMat
  );
  locoRoof.position.y = 3.0;
  loco.add(locoRoof);

  const pantoBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.95, 0.12, 1.25)),
    lhbRedMat
  );
  pantoBase.position.set(-1.3, 3.16, 0);
  loco.add(pantoBase);

  const pantoArmGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.8, 0.06));
  for (const zArm of [-0.36, 0.36]) {
    const arm = new THREE.Mesh(pantoArmGeo, steelMat);
    arm.position.set(-1.3, 3.52, zArm);
    arm.rotation.z = 0.52;
    loco.add(arm);
  }
  const pantoBow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.06, 1.5)),
    steelMat
  );
  pantoBow.position.set(-1.3, 3.88, 0);
  loco.add(pantoBow);

  root.add(loco);

  // 2. Four Multi-Color Indian Railways Coaches (Red LHB -> Blue Express -> Green -> Red LHB)
  const coachShellGeo = trackGeo(new THREE.BoxGeometry(coachLength, 1.98, 2.84));
  const coachStripeGeo = trackGeo(new THREE.BoxGeometry(coachLength + 0.02, 0.3, 2.87));
  const coachUnderGeo = trackGeo(new THREE.BoxGeometry(coachLength, 0.26, 2.68));
  const coachBatteryGeo = trackGeo(new THREE.BoxGeometry(2.0, 0.34, 1.92));
  const coachBogieGeo = trackGeo(new THREE.BoxGeometry(1.9, 0.24, 2.12));
  const coachRoofGeo = trackGeo(
    new THREE.CylinderGeometry(1.42, 1.42, coachLength - 0.08, 16, 1, false, 0, Math.PI)
  );
  coachRoofGeo.rotateZ(Math.PI / 2);
  coachRoofGeo.rotateX(-Math.PI / 2);

  const acPodGeo = trackGeo(new THREE.BoxGeometry(1.3, 0.16, 1.5));
  const windowStripGeo = trackGeo(new THREE.BoxGeometry(0.58, 0.48, 2.88));
  const doorGeo = trackGeo(new THREE.BoxGeometry(0.62, 1.54, 2.87));
  const gangwayGeo = trackGeo(new THREE.BoxGeometry(0.65, 1.82, 1.32));

  const coachLiveries = [
    { shell: lhbRedMat, door: lhbDarkRedMat, stripe: silverRoofMat },
    { shell: railBlueMat, door: railDarkBlueMat, stripe: whiteBodyMat },
    { shell: forestGreenMat, door: forestDarkMat, stripe: whiteBodyMat },
    { shell: lhbRedMat, door: lhbDarkRedMat, stripe: silverRoofMat },
  ];

  for (let i = 0; i < coachLiveries.length; i++) {
    const livery = coachLiveries[i];
    const coach = new THREE.Group();
    const cx = -(locoLength / 2 + 0.4 + coachLength / 2 + i * coachStep);
    coach.position.x = cx;

    const under = new THREE.Mesh(coachUnderGeo, chassisMat);
    under.position.y = 0.76;
    under.castShadow = true;
    coach.add(under);

    const battery = new THREE.Mesh(coachBatteryGeo, chassisMat);
    battery.position.y = 0.52;
    coach.add(battery);

    for (const bx of [-2.3, 2.3]) {
      const bogie = new THREE.Mesh(coachBogieGeo, chassisMat);
      bogie.position.set(bx, 0.44, 0);
      coach.add(bogie);
      addWheelWithSpoke(coach, bx - 0.6, 0.36, 1.02);
      addWheelWithSpoke(coach, bx + 0.6, 0.36, 1.02);
      addWheelWithSpoke(coach, bx - 0.6, 0.36, -1.02);
      addWheelWithSpoke(coach, bx + 0.6, 0.36, -1.02);
    }

    const shell = new THREE.Mesh(coachShellGeo, livery.shell);
    shell.position.y = 1.88;
    shell.castShadow = true;
    shell.receiveShadow = true;
    coach.add(shell);

    const stripe = new THREE.Mesh(coachStripeGeo, livery.stripe);
    stripe.position.y = 1.54;
    coach.add(stripe);

    const roof = new THREE.Mesh(coachRoofGeo, silverRoofMat);
    roof.scale.set(1, 1, 0.22);
    roof.position.y = 2.87;
    roof.castShadow = true;
    coach.add(roof);

    for (const acX of [-2.1, 2.1]) {
      const acPod = new THREE.Mesh(acPodGeo, silverRoofMat);
      acPod.position.set(acX, 3.12, 0);
      coach.add(acPod);
    }

    for (const doorX of [-3.15, 3.15]) {
      const door = new THREE.Mesh(doorGeo, livery.door);
      door.position.set(doorX, 1.78, 0);
      coach.add(door);
    }

    for (let w = 0; w < 7; w++) {
      const wx = -2.28 + w * 0.76;
      const win = new THREE.Mesh(windowStripGeo, coachWindowMat);
      win.position.set(wx, 2.1, 0);
      coach.add(win);
    }

    const gangway = new THREE.Mesh(gangwayGeo, chassisMat);
    gangway.position.set(coachLength / 2 + 0.28, 1.8, 0);
    coach.add(gangway);

    // Rear tail lamp marker on last coach
    if (i === coachLiveries.length - 1) {
      const tailMarker = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.14, 10, 10)),
        tailLampMat
      );
      tailMarker.position.set(-coachLength / 2 - 0.04, 1.55, 0.75);
      coach.add(tailMarker);
    }

    root.add(coach);
  }

  return {
    root,
    wheels,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

function createSunriseSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#D4E4F4');
    grad.addColorStop(0.48, '#EAF2F8');
    grad.addColorStop(0.78, '#FBF1E3');
    grad.addColorStop(1, '#F6DFC6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const StartupSplash: React.FC = () => {
  const [phase, setPhase] = useState<'active' | 'exiting' | 'done'>(() =>
    hasCompletedInitialIntro ? 'done' : 'active'
  );
  const [webglReady, setWebglReady] = useState(true);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const handleSkipIntro = () => {
    hasCompletedInitialIntro = true;
    setPhase('exiting');
    window.setTimeout(() => setPhase('done'), 260);
  };

  useEffect(() => {
    if (phase === 'done') return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const exitDelay = prefersReduced ? 450 : 3450;
    const doneDelay = prefersReduced ? 700 : 3950;

    const exitTimer = window.setTimeout(() => setPhase('exiting'), exitDelay);
    const doneTimer = window.setTimeout(() => {
      hasCompletedInitialIntro = true;
      document.body.style.overflow = prevOverflow;
      setPhase('done');
    }, doneDelay);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [phase]);

  useEffect(() => {
    if (phase === 'done') return;
    const container = canvasHostRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Golden-Morning Atmospheric Horizon + Soft Sunrise Sky Gradient
    const scene = new THREE.Scene();
    const skyTexture = createSunriseSkyTexture();
    scene.background = skyTexture;
    scene.fog = new THREE.Fog(0xf5ece2, 48, 130);

    const isMobile = width < 640;
    const camera = new THREE.PerspectiveCamera(isMobile ? 43 : 33, width / height, 0.2, 190);
    camera.position.set(8.2, isMobile ? 3.5 : 2.75, isMobile ? 19.5 : 13.8);
    camera.lookAt(0, 1.85, 0);

    const hemi = new THREE.HemisphereLight(0xfff9ee, 0xd0ddd6, 1.38);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffeed4, 2.45);
    sun.position.set(22, 20, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 90;
    sun.shadow.camera.left = -38;
    sun.shadow.camera.right = 38;
    sun.shadow.camera.top = 16;
    sun.shadow.camera.bottom = -16;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xd5e8fb, 0.85);
    fill.position.set(-16, 9, -12);
    scene.add(fill);

    const envGeos: THREE.BufferGeometry[] = [];
    const envMats: THREE.Material[] = [];
    const regGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      envGeos.push(g);
      return g;
    };
    const regMat = <T extends THREE.Material>(m: T): T => {
      envMats.push(m);
      return m;
    };

    // Soft Glowing Morning Sun Disc over Distant Horizon
    const sunDisc = new THREE.Mesh(
      regGeo(new THREE.CircleGeometry(7.5, 32)),
      regMat(
        new THREE.MeshBasicMaterial({
          color: 0xffe4b5,
          transparent: true,
          opacity: 0.55,
          fog: false,
        })
      )
    );
    sunDisc.position.set(34, 13, -72);
    scene.add(sunDisc);

    // Subtle Drifting Morning Mist Particles
    const mistCount = 90;
    const mistPositions = new Float32Array(mistCount * 3);
    for (let i = 0; i < mistCount; i++) {
      mistPositions[i * 3] = (Math.random() - 0.5) * 84;
      mistPositions[i * 3 + 1] = 0.45 + Math.random() * 4.5;
      mistPositions[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }
    const mistGeo = regGeo(new THREE.BufferGeometry());
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
    const mistMat = regMat(
      new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.24,
        transparent: true,
        opacity: 0.45,
      })
    );
    const mistPoints = new THREE.Points(mistGeo, mistMat);
    scene.add(mistPoints);

    // Ground, Ballast & Foreground Green Meadow
    const groundMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0xe6efe6, roughness: 0.96, metalness: 0 })
    );
    const ground = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(260, 140)), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Distant Rolling Hills Silhouette for Sense of Travel & Landscape Depth
    const hillMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0xd4e1dc, roughness: 0.95 })
    );
    for (const hCfg of [
      { x: -34, z: -42, rx: 28, ry: 7.5 },
      { x: 6, z: -46, rx: 32, ry: 9.2 },
      { x: 44, z: -40, rx: 26, ry: 6.8 },
    ]) {
      const hillGeo = regGeo(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2));
      const hill = new THREE.Mesh(hillGeo, hillMat);
      hill.position.set(hCfg.x, 0, hCfg.z);
      hill.scale.set(hCfg.rx, hCfg.ry, 12);
      scene.add(hill);
    }

    const ballastMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0xd8ddd9, roughness: 0.92, metalness: 0.04 })
    );
    const ballast = new THREE.Mesh(regGeo(new THREE.BoxGeometry(200, 0.16, 4.5)), ballastMat);
    ballast.position.y = 0.04;
    ballast.receiveShadow = true;
    scene.add(ballast);

    const sleeperMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0xb4bdb6, roughness: 0.85, metalness: 0.05 })
    );
    const sleeperGeo = regGeo(new THREE.BoxGeometry(0.32, 0.12, 2.7));
    const sleeperCount = 140;
    const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
    sleepers.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < sleeperCount; i++) {
      dummy.position.set(-84 + i * 1.2, 0.11, 0);
      dummy.updateMatrix();
      sleepers.setMatrixAt(i, dummy.matrix);
    }
    scene.add(sleepers);

    // Polished 3D Steel Rails
    const railMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0x6f7b84, roughness: 0.18, metalness: 0.92 })
    );
    const railGeo = regGeo(new THREE.BoxGeometry(200, 0.12, 0.1));
    for (const rz of [-0.95, 0.95]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(0, 0.2, rz);
      rail.castShadow = true;
      scene.add(rail);
    }

    // Trackside Stylized Trees & Bushes Passing in Depth
    const trunkMat = regMat(new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.9 }));
    const foliageMat = regMat(new THREE.MeshStandardMaterial({ color: 0x2d7a5c, roughness: 0.8 }));
    const foliageAltMat = regMat(new THREE.MeshStandardMaterial({ color: 0x176b52, roughness: 0.82 }));
    const trunkGeo = regGeo(new THREE.CylinderGeometry(0.12, 0.18, 1.4, 8));
    const crownGeo = regGeo(new THREE.DodecahedronGeometry(1.1, 0));

    for (let tx = -68; tx <= 68; tx += 17) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 0.7;
      trunk.castShadow = true;
      const crown = new THREE.Mesh(crownGeo, tx % 34 === 0 ? foliageMat : foliageAltMat);
      crown.position.y = 1.95;
      crown.scale.set(1.05, 1.25, 1.05);
      crown.castShadow = true;
      tree.add(trunk, crown);
      tree.position.set(tx, 0, -7.8 - (Math.abs(tx) % 5));
      scene.add(tree);
    }

    // Indian Railways Yellow Milestone Post
    const milestone = new THREE.Group();
    const stonePost = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.45, 0.95, 0.22)),
      regMat(new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.65 }))
    );
    stonePost.position.y = 0.48;
    stonePost.castShadow = true;
    const stoneBase = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(0.48, 0.25, 0.24)),
      regMat(new THREE.MeshStandardMaterial({ color: 0x1e2529, roughness: 0.8 }))
    );
    stoneBase.position.y = 0.12;
    milestone.add(stonePost, stoneBase);
    milestone.position.set(-4, 0, 2.7);
    scene.add(milestone);

    // 3D OHE Catenary Masts & Overhead Wire
    const mastMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0x3b4d58, roughness: 0.4, metalness: 0.7 })
    );
    const postGeo = regGeo(new THREE.BoxGeometry(0.18, 4.6, 0.18));
    const armGeo = regGeo(new THREE.BoxGeometry(0.1, 0.1, 2.7));
    for (let mx = -64; mx <= 64; mx += 16) {
      const post = new THREE.Mesh(postGeo, mastMat);
      post.position.set(mx, 2.3, -2.4);
      post.castShadow = true;
      scene.add(post);

      const arm = new THREE.Mesh(armGeo, mastMat);
      arm.position.set(mx, 4.25, -1.1);
      scene.add(arm);
    }
    const wireGeo = regGeo(new THREE.CylinderGeometry(0.018, 0.018, 200, 6));
    wireGeo.rotateZ(Math.PI / 2);
    const wire = new THREE.Mesh(wireGeo, mastMat);
    wire.position.set(0, 4.02, 0);
    scene.add(wire);

    // Trackside Railway Signal Aspect (Green Proceed Light)
    const sigPost = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 10)),
      mastMat
    );
    sigPost.position.set(14, 2.2, -3.2);
    sigPost.castShadow = true;
    scene.add(sigPost);

    const sigHeadMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0x1e2529, roughness: 0.5 })
    );
    const sigHead = new THREE.Mesh(regGeo(new THREE.BoxGeometry(0.35, 0.95, 0.35)), sigHeadMat);
    sigHead.position.set(14, 4.1, -3.2);
    scene.add(sigHead);

    const sigGreenLight = new THREE.Mesh(
      regGeo(new THREE.SphereGeometry(0.12, 12, 12)),
      regMat(
        new THREE.MeshStandardMaterial({
          color: 0x16a36a,
          emissive: 0x16a36a,
          emissiveIntensity: 2.6,
        })
      )
    );
    sigGreenLight.position.set(14, 4.3, -3.0);
    scene.add(sigGreenLight);

    // Foreground Station Platform Edge with Yellow Safety Tactile Strip
    const platformEdge = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(64, 0.55, 2.2)),
      regMat(new THREE.MeshStandardMaterial({ color: 0xe2e5df, roughness: 0.85 }))
    );
    platformEdge.position.set(8, 0.24, -3.5);
    platformEdge.receiveShadow = true;
    scene.add(platformEdge);

    const safetyLine = new THREE.Mesh(
      regGeo(new THREE.BoxGeometry(64, 0.04, 0.16)),
      regMat(new THREE.MeshStandardMaterial({ color: 0xf4b400, roughness: 0.55 }))
    );
    safetyLine.position.set(8, 0.52, -2.56);
    scene.add(safetyLine);

    // Warm Platform Lamp Posts
    const poleMat = regMat(new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.6 }));
    const lampBulbMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffd54f, emissiveIntensity: 2.0 })
    );
    for (const lx of [-10, 6, 22]) {
      const pole = new THREE.Mesh(regGeo(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8)), poleMat);
      pole.position.set(lx, 2.25, -4.1);
      scene.add(pole);
      const bulb = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.16, 10, 10)), lampBulbMat);
      bulb.position.set(lx, 4.05, -3.95);
      scene.add(bulb);
    }

    // Build Multi-Color 3D Express Train
    const train = createSukhadYatra3DTrain();
    const startX = -26;
    const endX = 56;
    train.root.position.set(startX, 0.14, 0);
    scene.add(train.root);

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      train.root.position.x = 6;
      renderer.render(scene, camera);
    }

    let rafId = 0;
    const startTs = performance.now();
    const delayMs = 260;
    const travelMs = 2850;

    const animate = (now: number) => {
      const elapsed = now - startTs;
      const tNorm = Math.max(0, Math.min(1, (elapsed - delayMs) / travelMs));
      const eased = -(Math.cos(Math.PI * tNorm) - 1) / 2;

      const xPos = startX + (endX - startX) * eased;
      const railBounce = tNorm > 0 && tNorm < 1 ? Math.sin(xPos * 1.45) * 0.012 : 0;
      train.root.position.set(xPos, 0.14 + railBounce, 0);

      const wheelRot = -(xPos - startX) / 0.36;
      for (const w of train.wheels) {
        w.rotation.z = wheelRot;
      }

      mistPoints.position.x = -tNorm * 6;

      const camOffset = (eased - 0.5) * 5.2;
      camera.position.x = 7.6 + camOffset;
      camera.position.y = (isMobile ? 3.5 : 2.75) - tNorm * 0.2;
      camera.lookAt(camOffset * 0.48, 1.85, 0);

      renderer?.render(scene, camera);
      if (elapsed < 3950) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    if (!prefersReduced) {
      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    }

    const onResize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.fov = w < 640 ? 44 : 34;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      train.dispose();
      skyTexture.dispose();
      envGeos.forEach((g) => g.dispose());
      envMats.forEach((m) => m.dispose());
      renderer?.dispose();
    };
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div
      role="status"
      aria-label="Sukhad Yatra — Smarter Journeys. Safer Connections."
      className={`fixed inset-0 z-[100] w-screen h-screen overflow-hidden select-none bg-[#F1F6F9] transition-opacity duration-500 ${
        phase === 'exiting' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="sy-env-in relative w-full h-full">
        {webglReady ? (
          <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#EAF2F7] via-[#FFFFFF] to-[#E5ECE8]"
          />
        )}

        {/* Centered Glass-Backed Sukhad Yatra Branding */}
        <div className="sy-brand-reveal pointer-events-none relative z-20 flex flex-col items-center justify-center text-center px-6 pt-[9vh] sm:pt-[11vh]">
          <div className="px-7 py-5 sm:px-10 sm:py-7 rounded-2xl bg-white/80 backdrop-blur-md border border-white shadow-[0_16px_44px_rgba(20,35,29,0.12)]">
            <p className="text-[10px] sm:text-xs font-bold tracking-[0.2em] text-[#1B5698] uppercase mb-2">
              Indian Railways Journey Companion
            </p>
            <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-[0.12em] text-[#14231D] uppercase">
              SUKHAD <span className="text-[#176B52]">YATRA</span>
            </h1>
            <div className="mt-3.5 flex items-center justify-center gap-1.5" aria-hidden="true">
              <span className="h-[3px] w-8 rounded-full bg-[#176B52]" />
              <span className="h-[3px] w-8 rounded-full bg-[#1B5698]" />
              <span className="h-[3px] w-8 rounded-full bg-[#C62828]" />
            </div>
            <p className="mt-3 text-xs sm:text-base font-semibold tracking-[0.06em] text-[#14231D]/80">
              Smarter Journeys. Safer Connections.
            </p>
            <div className="mt-4 w-40 mx-auto h-1 rounded-full bg-[#176B52]/15 overflow-hidden">
              <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#176B52] via-[#1B5698] to-[#C62828] sy-track-glide" />
            </div>
          </div>
        </div>

        {/* Unobtrusive Skip Intro Button */}
        <button
          type="button"
          onClick={handleSkipIntro}
          className="fixed bottom-6 right-6 z-30 px-3.5 py-1.5 rounded-full bg-white/85 hover:bg-white border border-[#E2E6DE] shadow-sm text-xs font-semibold text-[#14231D] cursor-pointer transition-colors"
        >
          Skip →
        </button>
      </div>
    </div>
  );
};
