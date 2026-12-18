import * as THREE from 'three';
import {
  createBallastTexture,
  createCoachIndicatorBoardTexture,
  createPlatformDeckTexture,
  createStationSignBoardTexture,
} from './stationTextures';
import {
  buildCoachGroup,
  buildLocomotiveGroup,
  COACH_FORMATION,
  getCoachIndexByCode,
  getCoachXPosition,
} from './trainBuilders';

export interface StationSceneConfig {
  stationName: string;
  trainAName: string;
  trainBName: string;
  platformA: string;
  platformB: string;
  coachA: string;
  coachB: string;
  maxAnisotropy: number;
}

export interface StationTransferMetrics {
  isSamePlatform: boolean;
  distanceMeters: number;
  estimatedWalkMinutes: number;
  estimatedFobMinutes: number;
  coachACenter: THREE.Vector3;
  coachBCenter: THREE.Vector3;
  fobCenter: THREE.Vector3;
}

export interface BuiltStationScene {
  root: THREE.Group;
  metrics: StationTransferMetrics;
  clickableMeshes: THREE.Object3D[];
}

const CORRIDOR_HALF_LEN = 50; // 100m total track diorama
const PLATFORM_LEN = 90;
const PLATFORM_TOP_Y = 1.05;
const RAIL_TOP_Y = 0.24;
const FOB_X = 4.0;
const FOB_DECK_Y = 5.65;

function parsePlatformNumber(label: string): number {
  const m = label.match(/\d+/);
  return m ? Number(m[0]) : 1;
}

function buildRailTrack(
  zPos: number,
  ballastTex: THREE.CanvasTexture
): THREE.Group {
  const track = new THREE.Group();
  track.name = `Track_${zPos}`;

  // 1. Crushed stone ballast bed
  const ballast = new THREE.Mesh(
    new THREE.BoxGeometry(CORRIDOR_HALF_LEN * 2, 0.18, 3.4),
    new THREE.MeshStandardMaterial({
      map: ballastTex,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  ballast.position.set(0, 0.04, zPos);
  ballast.receiveShadow = true;
  track.add(ballast);

  // 2. Concrete sleepers via InstancedMesh
  const sleeperGeo = new THREE.BoxGeometry(0.28, 0.12, 2.35);
  const sleeperMat = new THREE.MeshStandardMaterial({
    color: 0x8e8b84,
    roughness: 0.88,
    metalness: 0.05,
  });
  const sleeperSpacing = 0.85;
  const count = Math.floor((CORRIDOR_HALF_LEN * 2 - 2) / sleeperSpacing);
  const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, count);
  sleepers.receiveShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const x = -CORRIDOR_HALF_LEN + 1 + i * sleeperSpacing;
    dummy.position.set(x, 0.14, zPos);
    dummy.updateMatrix();
    sleepers.setMatrixAt(i, dummy.matrix);
  }
  sleepers.instanceMatrix.needsUpdate = true;
  sleepers.computeBoundingSphere();
  track.add(sleepers);

  // 3. Two continuous steel rails
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x777f8a,
    roughness: 0.34,
    metalness: 0.88,
  });
  for (const railZ of [-0.84, 0.84]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(CORRIDOR_HALF_LEN * 2, 0.1, 0.09),
      railMat
    );
    rail.position.set(0, RAIL_TOP_Y - 0.02, zPos + railZ);
    track.add(rail);
  }

  return track;
}

function buildPlatformBlock(
  zCenter: number,
  width: number,
  deckTex: THREE.CanvasTexture,
  tactileSides: ('left' | 'right')[],
  stationName: string,
  platformLabel: string,
  maxAnisotropy: number
): THREE.Group {
  const pf = new THREE.Group();
  pf.name = `Platform_${platformLabel}`;

  // Concrete apron body
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(PLATFORM_LEN, PLATFORM_TOP_Y - 0.08, width),
    new THREE.MeshStandardMaterial({ color: 0x99958d, roughness: 0.88 })
  );
  body.position.set(0, (PLATFORM_TOP_Y - 0.08) / 2, zCenter);
  body.receiveShadow = true;
  pf.add(body);

  // Top paver slab
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(PLATFORM_LEN, 0.08, width),
    new THREE.MeshStandardMaterial({
      map: deckTex,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  deck.position.set(0, PLATFORM_TOP_Y - 0.04, zCenter);
  deck.receiveShadow = true;
  pf.add(deck);

  // Tactile yellow safety edge strips
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xe6ac19,
    roughness: 0.65,
  });
  for (const side of tactileSides) {
    const offsetZ = side === 'left' ? -width / 2 + 0.35 : width / 2 - 0.35;
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(PLATFORM_LEN - 0.5, 0.02, 0.32),
      yellowMat
    );
    strip.position.set(0, PLATFORM_TOP_Y + 0.01, zCenter + offsetZ);
    pf.add(strip);
  }

  // Platform shelter canopy along middle 56m
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x454e59,
    roughness: 0.45,
    metalness: 0.65,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x5d728a,
    roughness: 0.48,
    metalness: 0.4,
  });

  const canopyWidth = Math.max(2.6, width - 1.5);
  const canopyRoof = new THREE.Mesh(
    new THREE.BoxGeometry(58, 0.14, canopyWidth),
    roofMat
  );
  canopyRoof.position.set(0, PLATFORM_TOP_Y + 3.55, zCenter);
  canopyRoof.castShadow = true;
  pf.add(canopyRoof);

  for (let px = -24; px <= 24; px += 12) {
    // Skip column right inside FOB stairs if near x=4
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 3.55, 10),
      pillarMat
    );
    pillar.position.set(px, PLATFORM_TOP_Y + 1.77, zCenter);
    pillar.castShadow = true;
    pf.add(pillar);

    // Waiting bench near column
    if (px !== 0) {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.45, 0.65),
        new THREE.MeshStandardMaterial({ color: 0xeb5e4c, roughness: 0.55 })
      );
      bench.position.set(px + 2.2, PLATFORM_TOP_Y + 0.24, zCenter);
      bench.castShadow = true;
      pf.add(bench);
    }
  }

  // Classic yellow Indian Railway station board at two spots
  const signTex = createStationSignBoardTexture(stationName, platformLabel, maxAnisotropy);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.42,
  });
  const signFrameMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f36,
    roughness: 0.5,
    metalness: 0.5,
  });

  for (const sx of [-26, 26]) {
    const signGroup = new THREE.Group();
    signGroup.position.set(sx, PLATFORM_TOP_Y, zCenter);

    for (const postX of [-1.45, 1.45]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 2.35, 8),
        signFrameMat
      );
      post.position.set(postX, 1.18, 0);
      signGroup.add(post);
    }

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.25, 0.14),
      [signFrameMat, signFrameMat, signFrameMat, signFrameMat, signMat, signMat]
    );
    board.position.set(0, 2.05, 0);
    board.castShadow = true;
    signGroup.add(board);

    pf.add(signGroup);
  }

  return pf;
}

function buildCoachIndicatorsAlongPlatform(
  zEdge: number,
  trainTag: 'A' | 'B',
  selectedCoachCode: string,
  maxAnisotropy: number
): THREE.Group {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    roughness: 0.5,
    metalness: 0.55,
  });

  COACH_FORMATION.forEach((spec, idx) => {
    const x = getCoachXPosition(idx);
    const isSelected = spec.code.toUpperCase() === selectedCoachCode.toUpperCase();
    const boardTex = createCoachIndicatorBoardTexture(
      spec.code,
      trainTag,
      isSelected,
      maxAnisotropy
    );
    const boardMat = new THREE.MeshStandardMaterial({
      map: boardTex,
      roughness: 0.35,
      emissive: isSelected ? new THREE.Color(trainTag === 'A' ? 0x3b120b : 0x0b223b) : new THREE.Color(0x000000),
    });

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.055, 2.8, 8),
      postMat
    );
    pole.position.set(x, PLATFORM_TOP_Y + 1.4, zEdge);
    group.add(pole);

    const ledBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.78, 0.18),
      [postMat, postMat, postMat, postMat, boardMat, boardMat]
    );
    ledBox.position.set(x, PLATFORM_TOP_Y + 2.85, zEdge);
    ledBox.castShadow = true;
    group.add(ledBox);
  });

  return group;
}

function buildFootOverBridge(zStart: number, zEnd: number): THREE.Group {
  const fob = new THREE.Group();
  fob.name = 'FootOverBridge';

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x4b5868,
    roughness: 0.45,
    metalness: 0.68,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x74777d,
    roughness: 0.85,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x2e6496,
    roughness: 0.42,
    metalness: 0.35,
  });

  const spanLength = Math.abs(zEnd - zStart);
  const centerZ = (zStart + zEnd) / 2;

  // Main elevated walkway deck
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.24, spanLength + 1.4),
    deckMat
  );
  deck.position.set(FOB_X, FOB_DECK_Y, centerZ);
  deck.castShadow = true;
  deck.receiveShadow = true;
  fob.add(deck);

  // Side steel truss beams & railings
  for (const sideX of [-1.35, 1.35]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.1, spanLength + 1.4),
      steelMat
    );
    rail.position.set(FOB_X + sideX, FOB_DECK_Y + 0.65, centerZ);
    fob.add(rail);
  }

  // FOB arched canopy roof
  const fobRoof = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 0.14, spanLength + 1.8),
    roofMat
  );
  fobRoof.position.set(FOB_X, FOB_DECK_Y + 2.45, centerZ);
  fobRoof.castShadow = true;
  fob.add(fobRoof);

  // Support steel columns on both platforms
  for (const pz of [zStart, zEnd]) {
    for (const sideX of [-1.35, 1.35]) {
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, FOB_DECK_Y - PLATFORM_TOP_Y + 2.45, 0.22),
        steelMat
      );
      col.position.set(
        FOB_X + sideX,
        PLATFORM_TOP_Y + (FOB_DECK_Y - PLATFORM_TOP_Y + 2.45) / 2,
        pz
      );
      col.castShadow = true;
      fob.add(col);
    }

    // Stepped ramp / staircase descending along +X from FOB down onto platform
    const stairSteps = 12;
    const stairRunX = 5.6;
    const stairRise = FOB_DECK_Y - PLATFORM_TOP_Y;
    for (let s = 0; s < stairSteps; s++) {
      const frac = (s + 0.5) / stairSteps;
      const stepMesh = new THREE.Mesh(
        new THREE.BoxGeometry(stairRunX / stairSteps + 0.08, 0.22, 2.2),
        deckMat
      );
      stepMesh.position.set(
        FOB_X + 1.3 + frac * stairRunX,
        FOB_DECK_Y - frac * stairRise,
        pz
      );
      stepMesh.castShadow = true;
      fob.add(stepMesh);
    }

    // Handrails flanking stairs
    const diagLen = Math.hypot(stairRunX, stairRise);
    const angle = Math.atan2(stairRise, stairRunX);
    for (const railZ of [-1.1, 1.1]) {
      const stringer = new THREE.Mesh(
        new THREE.BoxGeometry(diagLen, 0.12, 0.1),
        steelMat
      );
      stringer.position.set(
        FOB_X + 1.3 + stairRunX / 2,
        PLATFORM_TOP_Y + stairRise / 2 + 0.55,
        pz + railZ
      );
      stringer.rotation.z = -angle;
      fob.add(stringer);
    }
  }

  return fob;
}

function buildTransferPathTube(points: THREE.Vector3[], isSamePlatform: boolean): THREE.Group {
  const pathGroup = new THREE.Group();
  pathGroup.name = 'TransferRoute';

  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.15);
  const tubeGeo = new THREE.TubeGeometry(curve, 72, 0.19, 10, false);
  const color = isSamePlatform ? 0x1d8a4e : 0xf06a54;
  const tubeMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  pathGroup.add(tube);

  // Start & end landing pads
  const startPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 0.08, 20),
    new THREE.MeshStandardMaterial({ color: 0xf06a54, emissive: 0xf06a54, emissiveIntensity: 0.4 })
  );
  startPad.position.copy(points[0]);
  pathGroup.add(startPad);

  const endPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 0.08, 20),
    new THREE.MeshStandardMaterial({ color: 0x1e73be, emissive: 0x1e73be, emissiveIntensity: 0.4 })
  );
  endPad.position.copy(points[points.length - 1]);
  pathGroup.add(endPad);

  return pathGroup;
}

export function buildStationScene(config: StationSceneConfig): BuiltStationScene {
  const root = new THREE.Group();
  root.name = 'IndianRailwayStationRoot';
  const clickableMeshes: THREE.Object3D[] = [];

  const isSamePlatform =
    config.platformA.trim().toLowerCase() === config.platformB.trim().toLowerCase();

  // Base station terrain
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 260),
    new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.96, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  ground.receiveShadow = true;
  root.add(ground);

  const ballastTex = createBallastTexture(config.maxAnisotropy);
  const deckTex = createPlatformDeckTexture(config.maxAnisotropy);

  const trackAZ = isSamePlatform ? -5.4 : -10.2;
  const trackBZ = isSamePlatform ? 5.4 : 10.2;
  const pfAZ = isSamePlatform ? 0 : -5.4;
  const pfBZ = isSamePlatform ? 0 : 5.4;

  // Tracks
  root.add(buildRailTrack(trackAZ, ballastTex));
  if (!isSamePlatform) {
    // Express through-track in center between Platform A & B
    root.add(buildRailTrack(0, ballastTex));
  }
  root.add(buildRailTrack(trackBZ, ballastTex));

  // Platforms
  if (isSamePlatform) {
    root.add(
      buildPlatformBlock(
        0,
        7.0,
        deckTex,
        ['left', 'right'],
        config.stationName,
        `${config.platformA} (Island)`,
        config.maxAnisotropy
      )
    );
    root.add(
      buildCoachIndicatorsAlongPlatform(-2.85, 'A', config.coachA, config.maxAnisotropy)
    );
    root.add(
      buildCoachIndicatorsAlongPlatform(2.85, 'B', config.coachB, config.maxAnisotropy)
    );
  } else {
    root.add(
      buildPlatformBlock(
        pfAZ,
        5.8,
        deckTex,
        ['left'],
        config.stationName,
        config.platformA,
        config.maxAnisotropy
      )
    );
    root.add(
      buildPlatformBlock(
        pfBZ,
        5.8,
        deckTex,
        ['right'],
        config.stationName,
        config.platformB,
        config.maxAnisotropy
      )
    );
    root.add(
      buildCoachIndicatorsAlongPlatform(pfAZ - 2.35, 'A', config.coachA, config.maxAnisotropy)
    );
    root.add(
      buildCoachIndicatorsAlongPlatform(pfBZ + 2.35, 'B', config.coachB, config.maxAnisotropy)
    );
    root.add(buildFootOverBridge(pfAZ, pfBZ));
  }

  // OHE 25kV electrification masts along outer track edges
  const mastMat = new THREE.MeshStandardMaterial({
    color: 0x5c6470,
    roughness: 0.5,
    metalness: 0.7,
  });
  for (let mx = -40; mx <= 40; mx += 20) {
    for (const mz of [trackAZ - 2.6, trackBZ + 2.6]) {
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.8, 0.18), mastMat);
      mast.position.set(mx, 2.9, mz);
      root.add(mast);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 2.8), mastMat);
      arm.position.set(mx, 4.9, mz + (mz < 0 ? 1.3 : -1.3));
      root.add(arm);
    }
  }

  // Build Train A (Track A)
  const trainAGroup = new THREE.Group();
  trainAGroup.name = 'TrainA';
  trainAGroup.position.set(0, RAIL_TOP_Y, trackAZ);

  const locoA = buildLocomotiveGroup(-1);
  locoA.position.set(getCoachXPosition(-1), 0, 0);
  trainAGroup.add(locoA);

  COACH_FORMATION.forEach((spec, idx) => {
    const isSel = spec.code.toUpperCase() === config.coachA.toUpperCase();
    const coach = buildCoachGroup({
      spec,
      coachIndex: idx,
      trainSide: 'A',
      isSelected: isSel,
      maxAnisotropy: config.maxAnisotropy,
    });
    coach.position.set(getCoachXPosition(idx), 0, 0);
    trainAGroup.add(coach);
    coach.traverse((child) => {
      if (child.userData?.clickableCoach) {
        clickableMeshes.push(child);
      }
    });
  });
  root.add(trainAGroup);

  // Build Train B (Track B)
  const trainBGroup = new THREE.Group();
  trainBGroup.name = 'TrainB';
  trainBGroup.position.set(0, RAIL_TOP_Y, trackBZ);

  const locoB = buildLocomotiveGroup(1);
  locoB.position.set(getCoachXPosition(COACH_FORMATION.length), 0, 0);
  trainBGroup.add(locoB);

  COACH_FORMATION.forEach((spec, idx) => {
    const isSel = spec.code.toUpperCase() === config.coachB.toUpperCase();
    const coach = buildCoachGroup({
      spec,
      coachIndex: idx,
      trainSide: 'B',
      isSelected: isSel,
      maxAnisotropy: config.maxAnisotropy,
    });
    coach.position.set(getCoachXPosition(idx), 0, 0);
    trainBGroup.add(coach);
    coach.traverse((child) => {
      if (child.userData?.clickableCoach) {
        clickableMeshes.push(child);
      }
    });
  });
  root.add(trainBGroup);

  // Transfer path geometry & live metrics
  const coachAIdx = getCoachIndexByCode(config.coachA);
  const coachBIdx = getCoachIndexByCode(config.coachB);
  const coachAX = getCoachXPosition(coachAIdx);
  const coachBX = getCoachXPosition(coachBIdx);

  const pathPoints: THREE.Vector3[] = isSamePlatform
    ? [
        new THREE.Vector3(coachAX, PLATFORM_TOP_Y + 0.16, -2.5),
        new THREE.Vector3((coachAX + coachBX) / 2, PLATFORM_TOP_Y + 0.16, 0),
        new THREE.Vector3(coachBX, PLATFORM_TOP_Y + 0.16, 2.5),
      ]
    : [
        new THREE.Vector3(coachAX, PLATFORM_TOP_Y + 0.16, pfAZ - 1.6),
        new THREE.Vector3(FOB_X + 6.9, PLATFORM_TOP_Y + 0.16, pfAZ),
        new THREE.Vector3(FOB_X + 1.3, FOB_DECK_Y + 0.25, pfAZ),
        new THREE.Vector3(FOB_X, FOB_DECK_Y + 0.25, 0),
        new THREE.Vector3(FOB_X + 1.3, FOB_DECK_Y + 0.25, pfBZ),
        new THREE.Vector3(FOB_X + 6.9, PLATFORM_TOP_Y + 0.16, pfBZ),
        new THREE.Vector3(coachBX, PLATFORM_TOP_Y + 0.16, pfBZ + 1.6),
      ];

  root.add(buildTransferPathTube(pathPoints, isSamePlatform));

  // Calculate realistic Indian railway transfer distance & walk estimate
  let sceneDist = 0;
  for (let i = 1; i < pathPoints.length; i++) {
    sceneDist += pathPoints[i].distanceTo(pathPoints[i - 1]);
  }
  // 1 unit in coach diorama ≈ 2.65 real meters (22m actual LHB coach / 8.05m diorama step)
  const distanceMeters = Math.round(sceneDist * 2.65);
  const estimatedWalkMinutes = Math.max(1, Math.round(distanceMeters / 58));
  const pfDiff = Math.abs(
    parsePlatformNumber(config.platformA) - parsePlatformNumber(config.platformB)
  );
  const estimatedFobMinutes = isSamePlatform ? 0 : Math.min(10, 4 + pfDiff);

  return {
    root,
    clickableMeshes,
    metrics: {
      isSamePlatform,
      distanceMeters,
      estimatedWalkMinutes,
      estimatedFobMinutes,
      coachACenter: new THREE.Vector3(coachAX, 1.9, trackAZ),
      coachBCenter: new THREE.Vector3(coachBX, 1.9, trackBZ),
      fobCenter: new THREE.Vector3(FOB_X, FOB_DECK_Y, 0),
    },
  };
}
