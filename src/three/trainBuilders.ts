import * as THREE from 'three';
import { createCoachLiveryTexture } from './stationTextures';

export interface CoachSpec {
  code: string;
  classLabel: string;
  livery: 'LHB_RED' | 'UTKRISHT_BLUE' | 'TEJAS_GOLD';
  isAC: boolean;
}

export const COACH_FORMATION: CoachSpec[] = [
  { code: 'SLR', classLabel: 'Guard & Divyangjan', livery: 'LHB_RED', isAC: false },
  { code: 'GEN', classLabel: 'Unreserved General', livery: 'UTKRISHT_BLUE', isAC: false },
  { code: 'S1', classLabel: 'Sleeper Class', livery: 'UTKRISHT_BLUE', isAC: false },
  { code: 'S2', classLabel: 'Sleeper Class', livery: 'UTKRISHT_BLUE', isAC: false },
  { code: 'S3', classLabel: 'Sleeper Class', livery: 'UTKRISHT_BLUE', isAC: false },
  { code: 'B1', classLabel: '3AC Economy / 3A', livery: 'LHB_RED', isAC: true },
  { code: 'B2', classLabel: '3AC Tier', livery: 'LHB_RED', isAC: true },
  { code: 'B3', classLabel: '3AC Tier', livery: 'LHB_RED', isAC: true },
  { code: 'A1', classLabel: '2AC Tier', livery: 'LHB_RED', isAC: true },
  { code: 'H1', classLabel: '1AC Executive', livery: 'TEJAS_GOLD', isAC: true },
];

export const COACH_LENGTH = 7.4;
export const COACH_STEP = 8.05;
export const LOCO_LENGTH = 8.2;

export function getCoachXPosition(coachIndex: number): number {
  // Center the 10 coaches + loco cleanly around x = 0:
  // Index -1 = Locomotive at left (-44.275m), Coaches 0..9 from -36.225m to +36.225m
  return (coachIndex - 4.5) * COACH_STEP;
}

export function getCoachIndexByCode(code: string | undefined): number {
  if (!code) return 6; // Default B2
  const idx = COACH_FORMATION.findIndex(
    (c) => c.code.toUpperCase() === code.trim().toUpperCase()
  );
  return idx >= 0 ? idx : 6;
}

export function buildLocomotiveGroup(facingSign: 1 | -1): THREE.Group {
  const loco = new THREE.Group();
  loco.name = 'WAP7_Locomotive';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xd9dce2,
    roughness: 0.36,
    metalness: 0.2,
  });
  const redStripeMat = new THREE.MeshStandardMaterial({
    color: 0xb72b27,
    roughness: 0.42,
    metalness: 0.12,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x272c33,
    roughness: 0.65,
    metalness: 0.45,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x16222f,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 0.9,
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    roughness: 0.4,
    metalness: 0.85,
  });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffd56b,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const pantoMat = new THREE.MeshStandardMaterial({
    color: 0x454c57,
    roughness: 0.4,
    metalness: 0.75,
  });

  // 1. Heavy steel chassis & buffer beams
  const underframe = new THREE.Mesh(
    new THREE.BoxGeometry(LOCO_LENGTH, 0.36, 2.74),
    chassisMat
  );
  underframe.position.y = 0.76;
  underframe.castShadow = true;
  loco.add(underframe);

  for (const endSign of [-1, 1]) {
    const bufferBeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.42, 2.8),
      redStripeMat
    );
    bufferBeam.position.set(endSign * (LOCO_LENGTH / 2 - 0.08), 0.72, 0);
    loco.add(bufferBeam);
  }

  // 2. Two 3-axle bogies (12 wheels total)
  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.16, 18);
  wheelGeo.rotateX(Math.PI / 2);
  for (const bogieX of [-2.35, 2.35]) {
    const bogieFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 0.26, 2.2),
      chassisMat
    );
    bogieFrame.position.set(bogieX, 0.45, 0);
    loco.add(bogieFrame);

    for (const axleOffset of [-0.9, 0, 0.9]) {
      for (const sideZ of [-1.05, 1.05]) {
        const wheel = new THREE.Mesh(wheelGeo, wheelMat);
        wheel.position.set(bogieX + axleOffset, 0.38, sideZ);
        loco.add(wheel);
      }
    }
  }

  // 3. Main WAP-7 shell + red lower waist band
  const mainBody = new THREE.Mesh(
    new THREE.BoxGeometry(LOCO_LENGTH - 0.5, 2.05, 2.82),
    bodyMat
  );
  mainBody.position.y = 1.96;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  loco.add(mainBody);

  const waistBand = new THREE.Mesh(
    new THREE.BoxGeometry(LOCO_LENGTH - 0.46, 0.46, 2.86),
    redStripeMat
  );
  waistBand.position.y = 1.18;
  loco.add(waistBand);

  // 4. Beveled aerodynamic cabs at nose & tail
  for (const endSign of [-1, 1]) {
    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 1.9, 2.74),
      bodyMat
    );
    cab.position.set(endSign * (LOCO_LENGTH / 2 - 0.32), 1.9, 0);
    cab.rotation.z = endSign * -0.06;
    loco.add(cab);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.56, 2.1),
      glassMat
    );
    windshield.position.set(endSign * (LOCO_LENGTH / 2 - 0.04), 2.34, 0);
    loco.add(windshield);
  }

  // 5. Front twin LED headlamps on leading face
  const leadX = facingSign * (LOCO_LENGTH / 2 + 0.01);
  for (const zOff of [-0.52, 0.52]) {
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14),
      lampMat
    );
    lamp.rotation.z = Math.PI / 2;
    lamp.position.set(leadX, 1.48, zOff);
    loco.add(lamp);
  }
  const upperHeadlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.24, 0.44),
    lampMat
  );
  upperHeadlight.position.set(leadX, 2.78, 0);
  loco.add(upperHeadlight);

  // 6. Roof equipment & diamond pantograph
  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(LOCO_LENGTH - 1.2, 0.22, 2.2),
    chassisMat
  );
  roofCap.position.y = 3.08;
  loco.add(roofCap);

  const pantoBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.12, 1.2),
    pantoMat
  );
  pantoBase.position.set(-facingSign * 1.4, 3.24, 0);
  loco.add(pantoBase);

  const pantoArm1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.72, 0.07),
    pantoMat
  );
  pantoArm1.position.set(-facingSign * 1.4, 3.55, -0.35);
  pantoArm1.rotation.z = 0.55;
  loco.add(pantoArm1);

  const pantoArm2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.72, 0.07),
    pantoMat
  );
  pantoArm2.position.set(-facingSign * 1.4, 3.55, 0.35);
  pantoArm2.rotation.z = 0.55;
  loco.add(pantoArm2);

  const pantoBow = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.06, 1.45),
    pantoMat
  );
  pantoBow.position.set(-facingSign * 1.4, 3.88, 0);
  loco.add(pantoBow);

  return loco;
}

export interface BuildCoachParams {
  spec: CoachSpec;
  coachIndex: number;
  trainSide: 'A' | 'B';
  isSelected: boolean;
  maxAnisotropy: number;
}

export function buildCoachGroup(params: BuildCoachParams): THREE.Group {
  const { spec, coachIndex, trainSide, isSelected, maxAnisotropy } = params;
  const group = new THREE.Group();
  group.name = `Coach_${trainSide}_${spec.code}`;

  const accentHex = trainSide === 'A' ? '#F06A54' : '#1E73BE';
  const accentColor = trainSide === 'A' ? 0xf06a54 : 0x1e73be;

  const sideTex = createCoachLiveryTexture(
    {
      coachCode: spec.code,
      classLabel: spec.classLabel,
      livery: spec.livery,
      isSelected,
      accentHex,
    },
    maxAnisotropy
  );

  const sideMat = new THREE.MeshStandardMaterial({
    map: sideTex,
    roughness: 0.38,
    metalness: 0.14,
  });

  const endMat = new THREE.MeshStandardMaterial({
    color: spec.livery === 'LHB_RED' ? 0x9b2420 : spec.livery === 'TEJAS_GOLD' ? 0xb56b17 : 0x183d70,
    roughness: 0.5,
    metalness: 0.18,
  });

  const roofMat = new THREE.MeshStandardMaterial({
    color: isSelected ? accentColor : 0x7b838e,
    roughness: 0.48,
    metalness: 0.25,
  });

  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f37,
    roughness: 0.68,
    metalness: 0.4,
  });

  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x414854,
    roughness: 0.38,
    metalness: 0.85,
  });

  const userData = {
    clickableCoach: true,
    trainSide,
    coachCode: spec.code,
    coachIndex,
    classLabel: spec.classLabel,
  };

  // 1. Underframe & battery/AC underslung boxes
  const underframe = new THREE.Mesh(
    new THREE.BoxGeometry(COACH_LENGTH, 0.26, 2.7),
    chassisMat
  );
  underframe.position.y = 0.78;
  underframe.userData = userData;
  group.add(underframe);

  const batteryBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.34, 1.9),
    chassisMat
  );
  batteryBox.position.set(0, 0.52, 0);
  group.add(batteryBox);

  // 2. Two 2-axle bogies (8 wheels)
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.14, 16);
  wheelGeo.rotateX(Math.PI / 2);
  for (const bogieX of [-2.35, 2.35]) {
    const bogieFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.24, 2.15),
      chassisMat
    );
    bogieFrame.position.set(bogieX, 0.44, 0);
    group.add(bogieFrame);

    for (const axleOff of [-0.6, 0.6]) {
      for (const sideZ of [-1.02, 1.02]) {
        const wheel = new THREE.Mesh(wheelGeo, wheelMat);
        wheel.position.set(bogieX + axleOff, 0.35, sideZ);
        group.add(wheel);
      }
    }
  }

  // 3. Main LHB coach body (+Z and -Z get full side livery texture)
  const bodyMaterials = [
    endMat, // +X
    endMat, // -X
    roofMat, // +Y
    chassisMat, // -Y
    sideMat, // +Z
    sideMat, // -Z
  ];
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(COACH_LENGTH, 2.02, 2.86),
    bodyMaterials
  );
  shell.position.y = 1.92;
  shell.castShadow = true;
  shell.receiveShadow = true;
  shell.userData = userData;
  group.add(shell);

  // 4. Curved coach roof crown
  const roofCrown = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.42, COACH_LENGTH - 0.1, 16, 1, false, 0, Math.PI),
    roofMat
  );
  roofCrown.rotation.z = Math.PI / 2;
  roofCrown.rotation.x = -Math.PI / 2;
  roofCrown.scale.set(1, 1, 0.22);
  roofCrown.position.y = 2.93;
  roofCrown.userData = userData;
  group.add(roofCrown);

  // 5. Vestibule rubber gangway connector at +X end
  const gangway = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 1.85, 1.35),
    chassisMat
  );
  gangway.position.set(COACH_LENGTH / 2 + 0.32, 1.82, 0);
  group.add(gangway);

  // 6. Roof AC units for AC coaches
  if (spec.isAC) {
    for (const acX of [-2.0, 2.0]) {
      const acPod = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 0.24, 1.45),
        new THREE.MeshStandardMaterial({ color: 0xc8ced6, roughness: 0.42, metalness: 0.25 })
      );
      acPod.position.set(acX, 3.24, 0);
      group.add(acPod);
    }
  }

  // 7. Highlighted selection floating beacon ring above roof when passenger's coach
  if (isSelected) {
    const beaconMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });
    const beaconRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.1, 12, 28),
      beaconMat
    );
    beaconRing.rotation.x = Math.PI / 2;
    beaconRing.position.set(0, 3.88, 0);
    beaconRing.userData = userData;
    group.add(beaconRing);

    const beaconPin = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 0.75, 16),
      beaconMat
    );
    beaconPin.rotation.x = Math.PI;
    beaconPin.position.set(0, 4.45, 0);
    beaconPin.userData = userData;
    group.add(beaconPin);
  }

  return group;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        // Dispose any CanvasTexture maps attached to material
        const anyMat = m as unknown as Record<string, unknown>;
        for (const key of ['map', 'roughnessMap', 'bumpMap', 'emissiveMap']) {
          const val = anyMat[key];
          if (val && val instanceof THREE.Texture) {
            val.dispose();
          }
        }
        m.dispose();
      }
    }
  });
}
