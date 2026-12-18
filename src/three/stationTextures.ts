import * as THREE from 'three';

export interface CoachLiveryOptions {
  coachCode: string;
  classLabel: string;
  livery: 'LHB_RED' | 'UTKRISHT_BLUE' | 'TEJAS_GOLD';
  isSelected: boolean;
  accentHex?: string;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createCoachLiveryTexture(
  opts: CoachLiveryOptions,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 160);

  const primary =
    opts.livery === 'LHB_RED'
      ? '#B72B27'
      : opts.livery === 'TEJAS_GOLD'
        ? '#D9821E'
        : '#1E4C8A';
  const upperBand = opts.livery === 'LHB_RED' ? '#DCDFE4' : '#E7ECF2';
  const stripe = opts.livery === 'LHB_RED' ? '#8E1D19' : '#133461';

  // Base body
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 512, 160);

  // Upper light grey/cream window band
  ctx.fillStyle = upperBand;
  ctx.fillRect(0, 26, 512, 74);

  // Dark horizontal waist stripe
  ctx.fillStyle = stripe;
  ctx.fillRect(0, 100, 512, 8);

  // Window frames (9 passenger bays + 2 end doors)
  for (let i = 0; i < 9; i++) {
    const x = 52 + i * 45;
    ctx.fillStyle = '#1E2733';
    ctx.fillRect(x, 38, 34, 44);
    ctx.fillStyle = '#475D73';
    ctx.fillRect(x + 2, 40, 30, 12);
  }

  // Vestibule doors at both ends
  ctx.fillStyle = '#2B333D';
  ctx.fillRect(10, 24, 24, 128);
  ctx.fillRect(478, 24, 24, 128);
  ctx.fillStyle = '#718499';
  ctx.fillRect(16, 40, 12, 32);
  ctx.fillRect(484, 40, 12, 32);

  // Subtle vertical corrugation ribs
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 1;
  for (let x = 40; x < 474; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 108);
    ctx.lineTo(x, 152);
    ctx.stroke();
  }

  // Selection highlight border or badge
  if (opts.isSelected) {
    const ring = opts.accentHex ?? '#F06A54';
    ctx.fillStyle = ring;
    ctx.fillRect(0, 0, 512, 12);
    ctx.fillRect(0, 148, 512, 12);
  }

  // Coach Position Plaque (center)
  ctx.fillStyle = opts.isSelected ? (opts.accentHex ?? '#F06A54') : '#1E2022';
  ctx.fillRect(216, 108, 80, 36);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.strokeRect(218, 110, 76, 32);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.coachCode, 256, 126);

  // Side class label near left door
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(opts.classLabel, 44, 130);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createCoachIndicatorBoardTexture(
  coachCode: string,
  trainTag: 'A' | 'B',
  isHighlighted: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128);

  // Metallic dark casing
  ctx.fillStyle = isHighlighted ? (trainTag === 'A' ? '#D94E38' : '#1E73BE') : '#1D2229';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = isHighlighted ? '#FFFFFF' : '#555E6B';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 116);

  // Inner LED screen
  ctx.fillStyle = '#101419';
  ctx.fillRect(16, 28, 224, 82);

  // Top train label strip
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`TRAIN ${trainTag} POSITION`, 128, 18);

  // Glowing LED coach code
  ctx.fillStyle = isHighlighted ? '#FFD166' : '#F39848';
  ctx.font = 'bold 54px monospace';
  ctx.fillText(coachCode, 128, 72);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createStationSignBoardTexture(
  stationName: string,
  platformLabel: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 192);

  // Classic Indian Railway station yellow sign
  ctx.fillStyle = '#F5BA26';
  ctx.fillRect(0, 0, 512, 192);

  // Outer dark border
  ctx.strokeStyle = '#1D2126';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 172);

  // Station name
  const displayName = (stationName || 'JUNCTION').toUpperCase().slice(0, 22);
  ctx.fillStyle = '#1B1E22';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayName, 256, 76);

  // Platform pill band
  ctx.fillStyle = '#1B1E22';
  ctx.fillRect(106, 118, 300, 44);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(platformLabel.toUpperCase(), 256, 141);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createPlatformDeckTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);

  // Warm concrete platform stone
  ctx.fillStyle = '#C9C4BA';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle tile grid lines
  ctx.strokeStyle = 'rgba(85, 80, 72, 0.25)';
  ctx.lineWidth = 2;
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let x = 0; x <= 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  // Subtle granite aggregate noise
  for (let i = 0; i < 420; i++) {
    const px = (i * 73) % 256;
    const py = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(60,55,48,0.14)';
    ctx.fillRect(px, py, 2, 2);
  }

  return finalizeColorTexture(canvas, maxAnisotropy, 18, 2);
}

export function createBallastTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#5F5B55';
  ctx.fillRect(0, 0, 256, 256);

  // Crushed stone speckles
  const shades = ['#49453F', '#726E67', '#847F77', '#3B3834'];
  for (let i = 0; i < 1600; i++) {
    const x = (i * 47 + (i % 13) * 19) % 256;
    const y = (i * 89 + (i % 7) * 31) % 256;
    const size = 2 + (i % 4);
    ctx.fillStyle = shades[i % shades.length];
    ctx.fillRect(x, y, size, size);
  }

  return finalizeColorTexture(canvas, maxAnisotropy, 32, 3);
}
