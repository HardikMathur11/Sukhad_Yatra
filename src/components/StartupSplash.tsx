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
    new THREE.MeshStandardMaterial({ color: 0x176b52, roughness: 0.34, metalness: 0.16 })
  );
  const forestDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f4938, roughness: 0.42, metalness: 0.18 })
  );
  const lhbRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.32, metalness: 0.18 })
  );
  const lhbDarkRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8e1b1b, roughness: 0.4, metalness: 0.18 })
  );
  const railBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b5698, roughness: 0.32, metalness: 0.18 })
  );
  const railDarkBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x123b6b, roughness: 0.4, metalness: 0.18 })
  );
  const whiteBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.26, metalness: 0.12 })
  );
  const silverRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6e9e6, roughness: 0.42, metalness: 0.28 })
  );
  const chassisMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e2529, roughness: 0.65, metalness: 0.45 })
  );
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c878e, roughness: 0.3, metalness: 0.86 })
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x101e2b,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })
  );
  const headlampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffe082,
      emissiveIntensity: 2.0,
      roughness: 0.15,
    })
  );

  const coachLength = 7.4;
  const coachStep = 7.95;
  const locoLength = 8.4;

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

  // 1. Lead WAP-7 Electric Locomotive (White shell, Crimson Red belt + Blue & Green accents)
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

  // Classic Red lower band + Blue mid stripe + Forest Green roof crown stripe
  const locoRedBelt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(locoLength - 0.44, 0.44, 2.86)),
    lhbRedMat
  );
  locoRedBelt.position.y = 1.14;
  loco.add(locoRedBelt);

  const locoBlueStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(locoLength - 0.44, 0.14, 2.87)),
    railBlueMat
  );
  locoBlueStripe.position.y = 1.44;
  loco.add(locoBlueStripe);

  const locoGreenStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(locoLength - 0.48, 0.12, 2.85)),
    forestGreenMat
  );
  locoGreenStripe.position.y = 2.82;
  loco.add(locoGreenStripe);

  // Slanted Aerodynamic Cabs
  const cabGeo = trackGeo(new THREE.BoxGeometry(0.65, 1.88, 2.74));
  const windshieldGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.58, 2.12));
  for (const endSign of [-1, 1]) {
    const cab = new THREE.Mesh(cabGeo, whiteBodyMat);
    cab.position.set(endSign * (locoLength / 2 - 0.34), 1.86, 0);
    cab.rotation.z = endSign * -0.09;
    cab.castShadow = true;
    loco.add(cab);

    const glass = new THREE.Mesh(windshieldGeo, glassMat);
    glass.position.set(endSign * (locoLength / 2 - 0.04), 2.32, 0);
    glass.rotation.z = endSign * -0.09;
    loco.add(glass);
  }

  // Twin Warm LED Headlamps + Crimson Buffer Beam
  const leadX = locoLength / 2 + 0.02;
  const lampGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14));
  lampGeo.rotateZ(Math.PI / 2);
  for (const zOff of [-0.54, 0.54]) {
    const lamp = new THREE.Mesh(lampGeo, headlampMat);
    lamp.position.set(leadX, 1.46, zOff);
    loco.add(lamp);
  }
  const upperLamp = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.22, 0.42)),
    headlampMat
  );
  upperLamp.position.set(leadX - 0.05, 2.74, 0);
  loco.add(upperLamp);

  const cattleGuard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.36, 2.76)),
    lhbDarkRedMat
  );
  cattleGuard.position.set(locoLength / 2 + 0.04, 0.6, 0);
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
      const win = new THREE.Mesh(windowStripGeo, glassMat);
      win.position.set(wx, 2.1, 0);
      coach.add(win);
    }

    const gangway = new THREE.Mesh(gangwayGeo, chassisMat);
    gangway.position.set(coachLength / 2 + 0.28, 1.8, 0);
    coach.add(gangway);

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

export const StartupSplash: React.FC = () => {
  const [phase, setPhase] = useState<'active' | 'exiting' | 'done'>(() =>
    hasCompletedInitialIntro ? 'done' : 'active'
  );
  const [webglReady, setWebglReady] = useState(true);
  const canvasHostRef = useRef<HTMLDivElement>(null);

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
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Bright Morning Sky + Subtle Blue-Ivory Atmospheric Horizon
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf4f7f9);
    scene.fog = new THREE.Fog(0xf4f7f9, 44, 118);

    const isMobile = width < 640;
    const camera = new THREE.PerspectiveCamera(isMobile ? 44 : 35, width / height, 0.2, 180);
    camera.position.set(8.5, isMobile ? 4.4 : 3.5, isMobile ? 21 : 15.5);
    camera.lookAt(0, 1.85, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0xd8e0e6, 1.3);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffaf2, 2.1);
    sun.position.set(18, 24, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 85;
    sun.shadow.camera.left = -35;
    sun.shadow.camera.right = 35;
    sun.shadow.camera.top = 15;
    sun.shadow.camera.bottom = -15;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xe6eff8, 0.7);
    fill.position.set(-14, 8, -12);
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

    // Ground & Ballast Embankment
    const groundMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0xecf1eb, roughness: 0.96, metalness: 0 })
    );
    const ground = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(240, 120)), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const ballastMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0xdce1dc, roughness: 0.92, metalness: 0.04 })
    );
    const ballast = new THREE.Mesh(regGeo(new THREE.BoxGeometry(190, 0.16, 4.4)), ballastMat);
    ballast.position.y = 0.04;
    ballast.receiveShadow = true;
    scene.add(ballast);

    const sleeperMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0xbcc4be, roughness: 0.85, metalness: 0.05 })
    );
    const sleeperGeo = regGeo(new THREE.BoxGeometry(0.32, 0.12, 2.7));
    const sleeperCount = 130;
    const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
    sleepers.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < sleeperCount; i++) {
      dummy.position.set(-78 + i * 1.2, 0.11, 0);
      dummy.updateMatrix();
      sleepers.setMatrixAt(i, dummy.matrix);
    }
    scene.add(sleepers);

    // Polished 3D Steel Rails
    const railMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0x6f7b84, roughness: 0.2, metalness: 0.9 })
    );
    const railGeo = regGeo(new THREE.BoxGeometry(190, 0.12, 0.1));
    for (const rz of [-0.95, 0.95]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(0, 0.2, rz);
      rail.castShadow = true;
      scene.add(rail);
    }

    // 3D OHE Catenary Masts & Overhead Wire
    const mastMat = regMat(
      new THREE.MeshStandardMaterial({ color: 0x3b4d58, roughness: 0.42, metalness: 0.68 })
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
    const wireGeo = regGeo(new THREE.CylinderGeometry(0.018, 0.018, 190, 6));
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
      regGeo(new THREE.SphereGeometry(0.11, 12, 12)),
      regMat(
        new THREE.MeshStandardMaterial({
          color: 0x16a36a,
          emissive: 0x16a36a,
          emissiveIntensity: 2.2,
        })
      )
    );
    sigGreenLight.position.set(14, 4.3, -3.0);
    scene.add(sigGreenLight);

    // Build Multi-Color 3D Express Train
    const train = createSukhadYatra3DTrain();
    const startX = -36;
    const endX = 74;
    train.root.position.set(startX, 0.14, 0);
    scene.add(train.root);

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      train.root.position.x = 6;
      renderer.render(scene, camera);
    }

    let rafId = 0;
    const startTs = performance.now();
    const delayMs = 420;
    const travelMs = 2450;

    const animate = (now: number) => {
      const elapsed = now - startTs;
      const tNorm = Math.max(0, Math.min(1, (elapsed - delayMs) / travelMs));
      const eased = -(Math.cos(Math.PI * tNorm) - 1) / 2;

      const xPos = startX + (endX - startX) * eased;
      train.root.position.x = xPos;

      const wheelRot = -(xPos - startX) / 0.36;
      for (const w of train.wheels) {
        w.rotation.z = wheelRot;
      }

      const camOffset = (eased - 0.5) * 4.5;
      camera.position.x = 7.5 + camOffset;
      camera.lookAt(camOffset * 0.45, 1.85, 0);

      renderer?.render(scene, camera);
      if (elapsed < 3900) {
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
      camera.fov = w < 640 ? 44 : 35;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      train.dispose();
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
      className={`fixed inset-0 z-[100] w-screen h-screen overflow-hidden select-none bg-[#F4F7F9] transition-opacity duration-500 ${
        phase === 'exiting' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="sy-env-in relative w-full h-full">
        {webglReady ? (
          <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#F4F7F9] via-[#FFFFFF] to-[#E5ECE8]"
          />
        )}

        {/* Centered Sukhad Yatra Branding with Synchronized Green / Blue / Red Rail Accent */}
        <div className="sy-brand-reveal pointer-events-none relative z-20 flex flex-col items-center justify-center text-center px-6 pt-[12vh] sm:pt-[14vh]">
          <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-[0.14em] text-[#14231D] uppercase">
            SUKHAD <span className="text-[#176B52]">YATRA</span>
          </h1>
          <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
            <span className="h-[3px] w-7 rounded-full bg-[#176B52]" />
            <span className="h-[3px] w-7 rounded-full bg-[#1B5698]" />
            <span className="h-[3px] w-7 rounded-full bg-[#C62828]" />
          </div>
          <p className="mt-3 text-xs sm:text-base font-medium tracking-[0.08em] text-[#1B5698]">
            Smarter Journeys. Safer Connections.
          </p>
        </div>
      </div>
    </div>
  );
};
