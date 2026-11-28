import * as THREE from 'three';

export interface ProceduralTexturePack {
  silkBumpMap: THREE.CanvasTexture;
  velvetNormalMap: THREE.DataTexture;
  velvetRoughnessMap: THREE.DataTexture;
  limestoneNormalMap: THREE.DataTexture;
  travertineColorMap: THREE.CanvasTexture;
  foliageNormalMap: THREE.DataTexture;
  waterRippleNormalMap: THREE.DataTexture;
  buttercreamNormalMap: THREE.DataTexture;
  lanternSilkMap: THREE.CanvasTexture;
  candleFlameTexture: THREE.CanvasTexture;
  pearlFloorMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  sparkleSprite: THREE.CanvasTexture;
  glowHaloSprite: THREE.CanvasTexture;
  petalTexture: THREE.CanvasTexture;
  paperGrainMap: THREE.CanvasTexture;
  butterflyWingMap: THREE.CanvasTexture;
  dispose: () => void;
}

function buildNormalMapFromHeights(
  heights: Float32Array,
  size: number,
  strength: number,
  repeat: number,
  maxAnisotropy: number
): THREE.DataTexture {
  const normData = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dX = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dY = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const len = Math.hypot(-dX, -dY, 1.0);
      const idx = (y * size + x) * 4;
      normData[idx] = Math.round(((-dX / len) * 0.5 + 0.5) * 255);
      normData[idx + 1] = Math.round(((-dY / len) * 0.5 + 0.5) * 255);
      normData[idx + 2] = Math.round(((1.0 / len) * 0.5 + 0.5) * 255);
      normData[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(normData, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = Math.min(maxAnisotropy, 4);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTexturePack(maxAnisotropy: number): ProceduralTexturePack {
  // 1. Fine silk-weave micro bump texture (256x256, linear)
  const silkCanvas = document.createElement('canvas');
  silkCanvas.width = 256;
  silkCanvas.height = 256;
  const sCtx = silkCanvas.getContext('2d')!;
  sCtx.fillStyle = '#808080';
  sCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    sCtx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)';
    sCtx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 2) {
    sCtx.fillStyle = x % 4 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    sCtx.fillRect(x, 0, 1, 256);
  }
  const silkBumpMap = new THREE.CanvasTexture(silkCanvas);
  silkBumpMap.wrapS = silkBumpMap.wrapT = THREE.RepeatWrapping;
  silkBumpMap.repeat.set(4, 4);
  silkBumpMap.anisotropy = Math.min(maxAnisotropy, 4);

  // 1b. Tactile Crushed Blush-Velvet Tangent-Space Normal Map + Pile Roughness Map (256x256, linear)
  const velSize = 256;
  const velHeights = new Float32Array(velSize * velSize);
  const velRoughData = new Uint8Array(velSize * velSize * 4);

  // Deterministic tileable multi-octave velvet pile heightfield & soft crush variation
  for (let y = 0; y < velSize; y++) {
    const ty = (y / velSize) * Math.PI * 2;
    for (let x = 0; x < velSize; x++) {
      const tx = (x / velSize) * Math.PI * 2;
      // Soft macro fabric crush waves (tileable)
      const crush =
        0.5 * Math.sin(tx * 2 + Math.cos(ty * 2)) +
        0.35 * Math.cos(ty * 3 - Math.sin(tx * 2)) +
        0.25 * Math.sin(tx * 5 + ty * 4);
      // High-frequency anisotropic velvet fiber tufts (deterministic pseudo-noise)
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const micro = (hash - Math.floor(hash)) * 2 - 1;
      const twill = Math.sin(tx * 32 + ty * 16) * 0.22;

      const h = crush * 0.35 + twill * 0.3 + micro * 0.45;
      velHeights[y * velSize + x] = h;

      // Roughness mapped tightly to 0.74..0.92 (189..235) for plush matte velvet core + soft crush sheen
      const rByte = Math.round(212 + crush * 14 + micro * 10);
      const clamped = Math.max(185, Math.min(238, rByte));
      const idx = (y * velSize + x) * 4;
      velRoughData[idx] = clamped;
      velRoughData[idx + 1] = clamped;
      velRoughData[idx + 2] = clamped;
      velRoughData[idx + 3] = 255;
    }
  }

  const velNormData = new Uint8Array(velSize * velSize * 4);
  const strength = 2.15;
  for (let y = 0; y < velSize; y++) {
    const ym = (y - 1 + velSize) % velSize;
    const yp = (y + 1) % velSize;
    for (let x = 0; x < velSize; x++) {
      const xm = (x - 1 + velSize) % velSize;
      const xp = (x + 1) % velSize;
      const dX = (velHeights[y * velSize + xp] - velHeights[y * velSize + xm]) * strength;
      const dY = (velHeights[yp * velSize + x] - velHeights[ym * velSize + x]) * strength;
      const len = Math.hypot(-dX, -dY, 1.0);
      const nx = -dX / len;
      const ny = -dY / len;
      const nz = 1.0 / len;
      const idx = (y * velSize + x) * 4;
      velNormData[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      velNormData[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      velNormData[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      velNormData[idx + 3] = 255;
    }
  }

  const velvetNormalMap = new THREE.DataTexture(velNormData, velSize, velSize, THREE.RGBAFormat);
  velvetNormalMap.wrapS = velvetNormalMap.wrapT = THREE.RepeatWrapping;
  velvetNormalMap.repeat.set(5, 5);
  velvetNormalMap.anisotropy = Math.min(maxAnisotropy, 4);
  velvetNormalMap.needsUpdate = true;

  const velvetRoughnessMap = new THREE.DataTexture(
    velRoughData,
    velSize,
    velSize,
    THREE.RGBAFormat
  );
  velvetRoughnessMap.wrapS = velvetRoughnessMap.wrapT = THREE.RepeatWrapping;
  velvetRoughnessMap.repeat.set(4, 4);
  velvetRoughnessMap.anisotropy = Math.min(maxAnisotropy, 4);
  velvetRoughnessMap.needsUpdate = true;

  // 1c. Architectural Travertine Limestone Normal Map (128x128, tileable)
  const stoneSize = 128;
  const stoneH = new Float32Array(stoneSize * stoneSize);
  const folH = new Float32Array(stoneSize * stoneSize);
  const waterH = new Float32Array(stoneSize * stoneSize);

  for (let y = 0; y < stoneSize; y++) {
    const ty = (y / stoneSize) * Math.PI * 2;
    for (let x = 0; x < stoneSize; x++) {
      const tx = (x / stoneSize) * Math.PI * 2;
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const grain = (hash - Math.floor(hash)) * 2 - 1;

      // Travertine strata + subtle mineral pitting
      const vein = Math.sin(ty * 4 + Math.sin(tx * 2) * 1.4) * 0.45 + Math.cos(tx * 3 - ty * 2) * 0.2;
      stoneH[y * stoneSize + x] = vein * 0.5 + grain * 0.28;

      // Botanical leaf-vein & cluster relief
      const cluster =
        Math.sin(tx * 6 + Math.cos(ty * 5)) * 0.42 +
        Math.cos(ty * 7 - Math.sin(tx * 6)) * 0.36;
      folH[y * stoneSize + x] = cluster + grain * 0.25;

      // Concentric + capillary water surface ripples
      const dx = x / stoneSize - 0.5;
      const dy = y / stoneSize - 0.5;
      const dist = Math.hypot(dx, dy) * Math.PI * 14;
      const capillary =
        Math.sin(dist) * 0.38 +
        Math.sin(tx * 5 + ty * 3) * 0.22 +
        Math.cos(tx * 4 - ty * 6) * 0.2;
      waterH[y * stoneSize + x] = capillary;
    }
  }

  const limestoneNormalMap = buildNormalMapFromHeights(stoneH, stoneSize, 1.15, 3, maxAnisotropy);
  const foliageNormalMap = buildNormalMapFromHeights(folH, stoneSize, 1.6, 3, maxAnisotropy);
  const waterRippleNormalMap = buildNormalMapFromHeights(waterH, stoneSize, 0.9, 2, maxAnisotropy);

  // Warm sculpted architectural travertine / limestone color map (512x512, sRGB)
  const travCanvas = document.createElement('canvas');
  travCanvas.width = 512;
  travCanvas.height = 512;
  const tCtx = travCanvas.getContext('2d')!;
  const tGrad = tCtx.createLinearGradient(0, 0, 0, 512);
  tGrad.addColorStop(0, '#EBE0D6');
  tGrad.addColorStop(0.5, '#E2D4C8');
  tGrad.addColorStop(1, '#D8C7BA');
  tCtx.fillStyle = tGrad;
  tCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 36; i++) {
    const y = (i / 36) * 512;
    tCtx.beginPath();
    tCtx.moveTo(0, y);
    for (let x = 32; x <= 512; x += 32) {
      tCtx.lineTo(x, y + Math.sin(i * 1.7 + x * 0.025) * 6);
    }
    tCtx.lineWidth = i % 4 === 0 ? 2.2 : 1.1;
    tCtx.strokeStyle =
      i % 3 === 0 ? 'rgba(176, 152, 134, 0.22)' : 'rgba(255, 250, 245, 0.2)';
    tCtx.stroke();
  }
  for (let i = 0; i < 650; i++) {
    const px = (i * 197) % 512;
    const py = (i * 313) % 512;
    tCtx.fillStyle = i % 2 === 0 ? 'rgba(148, 124, 108, 0.08)' : 'rgba(255, 252, 248, 0.08)';
    tCtx.fillRect(px, py, (i % 3) + 1, 1.5);
  }
  const travertineColorMap = new THREE.CanvasTexture(travCanvas);
  travertineColorMap.colorSpace = THREE.SRGBColorSpace;
  travertineColorMap.wrapS = travertineColorMap.wrapT = THREE.RepeatWrapping;
  travertineColorMap.repeat.set(2, 2);
  travertineColorMap.anisotropy = Math.min(maxAnisotropy, 8);

  // Whipped artisan buttercream frosting micro-ridges & vanilla-bean texture
  const butterH = new Float32Array(stoneSize * stoneSize);
  for (let y = 0; y < stoneSize; y++) {
    const ty = (y / stoneSize) * Math.PI * 2;
    for (let x = 0; x < stoneSize; x++) {
      const tx = (x / stoneSize) * Math.PI * 2;
      const hash = Math.sin(x * 19.13 + y * 57.71) * 43758.5453;
      const crumb = (hash - Math.floor(hash)) * 2 - 1;
      const spatulaSwirl = Math.sin(ty * 8 + Math.sin(tx * 2) * 0.65) * 0.52;
      butterH[y * stoneSize + x] = spatulaSwirl + crumb * 0.18;
    }
  }
  const buttercreamNormalMap = buildNormalMapFromHeights(
    butterH,
    stoneSize,
    0.72,
    2,
    maxAnisotropy
  );

  // 1e. Realistic Organic Teardrop Candle Flame Texture (blue wick base -> amber -> incandescent core)
  const flCanvas = document.createElement('canvas');
  flCanvas.width = 128;
  flCanvas.height = 192;
  const flCtx = flCanvas.getContext('2d')!;
  flCtx.clearRect(0, 0, 128, 192);

  // Outer soft golden aura
  const outerGlow = flCtx.createRadialGradient(64, 124, 6, 64, 114, 60);
  outerGlow.addColorStop(0, 'rgba(255, 226, 130, 0.92)');
  outerGlow.addColorStop(0.45, 'rgba(255, 168, 64, 0.45)');
  outerGlow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  flCtx.fillStyle = outerGlow;
  flCtx.fillRect(0, 0, 128, 192);

  // Teardrop flame silhouette
  flCtx.save();
  flCtx.beginPath();
  flCtx.moveTo(64, 16);
  flCtx.bezierCurveTo(96, 78, 98, 146, 64, 166);
  flCtx.bezierCurveTo(30, 146, 32, 78, 64, 16);
  flCtx.closePath();
  const bodyGrad = flCtx.createLinearGradient(64, 16, 64, 166);
  bodyGrad.addColorStop(0, 'rgba(255, 210, 95, 0.85)');
  bodyGrad.addColorStop(0.45, 'rgba(255, 196, 84, 0.98)');
  bodyGrad.addColorStop(0.82, 'rgba(255, 152, 58, 0.92)');
  bodyGrad.addColorStop(1, 'rgba(110, 160, 255, 0.7)');
  flCtx.fillStyle = bodyGrad;
  flCtx.fill();

  // Bright inner incandescent core
  flCtx.beginPath();
  flCtx.moveTo(64, 54);
  flCtx.bezierCurveTo(80, 98, 80, 144, 64, 154);
  flCtx.bezierCurveTo(48, 144, 48, 98, 64, 54);
  flCtx.closePath();
  const coreGrad = flCtx.createRadialGradient(64, 118, 2, 64, 116, 44);
  coreGrad.addColorStop(0, 'rgba(255, 255, 250, 1)');
  coreGrad.addColorStop(0.55, 'rgba(255, 245, 200, 0.92)');
  coreGrad.addColorStop(1, 'rgba(255, 210, 110, 0)');
  flCtx.fillStyle = coreGrad;
  flCtx.fill();
  flCtx.restore();

  const candleFlameTexture = new THREE.CanvasTexture(flCanvas);
  candleFlameTexture.colorSpace = THREE.SRGBColorSpace;

  // 1d. Warm Handcrafted Silk Sky-Lantern Texture with Bamboo Ribs & Inner Candle Gradient
  const lnCanvas = document.createElement('canvas');
  lnCanvas.width = 256;
  lnCanvas.height = 256;
  const lnCtx = lnCanvas.getContext('2d')!;
  const lnGrad = lnCtx.createLinearGradient(0, 256, 0, 0);
  lnGrad.addColorStop(0, '#FFE4A0'); // Warm flame glow near base
  lnGrad.addColorStop(0.32, '#FFCAAD'); // Peach-gold mid belly
  lnGrad.addColorStop(0.72, '#F7BED2'); // Soft blush silk
  lnGrad.addColorStop(1, '#E8A3BE'); // Deeper rose crown
  lnCtx.fillStyle = lnGrad;
  lnCtx.fillRect(0, 0, 256, 256);

  // Delicate silk fiber cross-hatch
  lnCtx.strokeStyle = 'rgba(255, 250, 240, 0.14)';
  lnCtx.lineWidth = 1;
  for (let i = 0; i < 256; i += 6) {
    lnCtx.beginPath();
    lnCtx.moveTo(i, 0);
    lnCtx.lineTo(i, 256);
    lnCtx.stroke();
  }
  // Fine horizontal bamboo structure ribs
  [52, 118, 184].forEach((ry) => {
    lnCtx.strokeStyle = 'rgba(138, 92, 46, 0.35)';
    lnCtx.lineWidth = 2.5;
    lnCtx.beginPath();
    lnCtx.moveTo(0, ry);
    lnCtx.lineTo(256, ry);
    lnCtx.stroke();
  });
  const lanternSilkMap = new THREE.CanvasTexture(lnCanvas);
  lanternSilkMap.colorSpace = THREE.SRGBColorSpace;
  lanternSilkMap.wrapS = THREE.RepeatWrapping;
  lanternSilkMap.anisotropy = Math.min(maxAnisotropy, 4);

  // 2. Sculpted Calacatta Warm-Travertine Terrace Medallion with Gold Inlay Rings (512x512, sRGB)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fCtx = floorCanvas.getContext('2d')!;
  const fGrad = fCtx.createRadialGradient(256, 256, 20, 256, 256, 260);
  fGrad.addColorStop(0, '#E9DDD4');
  fGrad.addColorStop(0.42, '#DDD0C6');
  fGrad.addColorStop(0.78, '#CEC0B5');
  fGrad.addColorStop(1, '#BCA99D');
  fCtx.fillStyle = fGrad;
  fCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 22; i++) {
    fCtx.beginPath();
    let x = (i * 41) % 512;
    let y = 0;
    fCtx.moveTo(x, y);
    for (let s = 0; s < 12; s++) {
      x += Math.sin(i * 1.3 + s * 0.85) * 28;
      y += 46;
      fCtx.lineTo(x, y);
    }
    fCtx.lineWidth = i % 3 === 0 ? 1.8 : 1.0;
    fCtx.strokeStyle =
      i % 3 === 0 ? 'rgba(182, 138, 66, 0.34)' : 'rgba(122, 98, 90, 0.2)';
    fCtx.stroke();
  }

  // Subtle radial architectural pavilion stone tile joints
  fCtx.strokeStyle = 'rgba(120, 96, 86, 0.16)';
  fCtx.lineWidth = 1;
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    fCtx.beginPath();
    fCtx.moveTo(256 + Math.cos(ang) * 76, 256 + Math.sin(ang) * 76);
    fCtx.lineTo(256 + Math.cos(ang) * 252, 256 + Math.sin(ang) * 252);
    fCtx.stroke();
  }

  [76, 132, 198, 242].forEach((r, idx) => {
    fCtx.beginPath();
    fCtx.arc(256, 256, r, 0, Math.PI * 2);
    fCtx.lineWidth = idx === 1 || idx === 3 ? 2.2 : 1.2;
    fCtx.strokeStyle = 'rgba(184, 142, 68, 0.42)';
    fCtx.stroke();
  });

  const pearlFloorMap = new THREE.CanvasTexture(floorCanvas);
  pearlFloorMap.colorSpace = THREE.SRGBColorSpace;
  pearlFloorMap.anisotropy = Math.min(maxAnisotropy, 8);

  // 3. Soft radial contact shadow (128x128)
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d')!;
  const shGrad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(56, 36, 46, 0.44)');
  shGrad.addColorStop(0.55, 'rgba(56, 36, 46, 0.18)');
  shGrad.addColorStop(1, 'rgba(56, 36, 46, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shCanvas);

  // 4. Soft warm champagne-gold sparkle particle sprite
  const spCanvas = document.createElement('canvas');
  spCanvas.width = 64;
  spCanvas.height = 64;
  const spCtx = spCanvas.getContext('2d')!;
  const spGrad = spCtx.createRadialGradient(32, 32, 1, 32, 32, 30);
  spGrad.addColorStop(0, 'rgba(255, 253, 245, 1)');
  spGrad.addColorStop(0.28, 'rgba(252, 228, 168, 0.88)');
  spGrad.addColorStop(0.65, 'rgba(222, 180, 102, 0.24)');
  spGrad.addColorStop(1, 'rgba(222, 180, 102, 0)');
  spCtx.fillStyle = spGrad;
  spCtx.fillRect(0, 0, 64, 64);
  const sparkleSprite = new THREE.CanvasTexture(spCanvas);
  sparkleSprite.colorSpace = THREE.SRGBColorSpace;

  // 5. Warm golden radial halo sprite
  const hlCanvas = document.createElement('canvas');
  hlCanvas.width = 128;
  hlCanvas.height = 128;
  const hlCtx = hlCanvas.getContext('2d')!;
  const hlGrad = hlCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  hlGrad.addColorStop(0, 'rgba(255, 249, 224, 0.96)');
  hlGrad.addColorStop(0.32, 'rgba(255, 214, 134, 0.50)');
  hlGrad.addColorStop(0.68, 'rgba(235, 186, 122, 0.14)');
  hlGrad.addColorStop(1, 'rgba(235, 186, 122, 0)');
  hlCtx.fillStyle = hlGrad;
  hlCtx.fillRect(0, 0, 128, 128);
  const glowHaloSprite = new THREE.CanvasTexture(hlCanvas);
  glowHaloSprite.colorSpace = THREE.SRGBColorSpace;

  // 6. Delicate natural blush & ivory rose petal silhouette
  const ptCanvas = document.createElement('canvas');
  ptCanvas.width = 64;
  ptCanvas.height = 64;
  const ptCtx = ptCanvas.getContext('2d')!;
  ptCtx.translate(32, 32);
  ptCtx.beginPath();
  ptCtx.moveTo(0, -24);
  ptCtx.bezierCurveTo(22, -22, 24, 12, 0, 25);
  ptCtx.bezierCurveTo(-24, 12, -22, -22, 0, -24);
  const ptGrad = ptCtx.createLinearGradient(0, -24, 0, 25);
  ptGrad.addColorStop(0, '#FFFDFB');
  ptGrad.addColorStop(0.55, '#F6D6E1');
  ptGrad.addColorStop(1, '#DF9CB5');
  ptCtx.fillStyle = ptGrad;
  ptCtx.fill();
  const petalTexture = new THREE.CanvasTexture(ptCanvas);
  petalTexture.colorSpace = THREE.SRGBColorSpace;

  // 7. Handmade ivory cotton paper texture
  const ppCanvas = document.createElement('canvas');
  ppCanvas.width = 128;
  ppCanvas.height = 128;
  const ppCtx = ppCanvas.getContext('2d')!;
  ppCtx.fillStyle = '#FFFDF9';
  ppCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 240; i++) {
    const x = (i * 59) % 128;
    const y = (i * 83) % 128;
    ppCtx.fillStyle = i % 2 === 0 ? 'rgba(216,183,123,0.06)' : 'rgba(175,148,140,0.05)';
    ppCtx.fillRect(x, y, 2, 2);
  }
  const paperGrainMap = new THREE.CanvasTexture(ppCanvas);
  paperGrainMap.colorSpace = THREE.SRGBColorSpace;
  paperGrainMap.wrapS = paperGrainMap.wrapT = THREE.RepeatWrapping;

  // 8. Painted iridescent pearlescent butterfly wing with delicate gold filigree veins
  const bfCanvas = document.createElement('canvas');
  bfCanvas.width = 128;
  bfCanvas.height = 128;
  const bfCtx = bfCanvas.getContext('2d')!;
  bfCtx.clearRect(0, 0, 128, 128);
  bfCtx.save();
  bfCtx.translate(10, 64);

  bfCtx.beginPath();
  bfCtx.moveTo(0, 0);
  bfCtx.bezierCurveTo(36, -56, 108, -42, 100, -4);
  bfCtx.bezierCurveTo(88, 16, 40, 16, 0, 4);
  bfCtx.closePath();
  const uwGrad = bfCtx.createLinearGradient(0, -48, 100, 10);
  uwGrad.addColorStop(0, 'rgba(255, 248, 242, 0.95)');
  uwGrad.addColorStop(0.55, 'rgba(244, 200, 216, 0.88)');
  uwGrad.addColorStop(1, 'rgba(222, 180, 108, 0.92)');
  bfCtx.fillStyle = uwGrad;
  bfCtx.fill();
  bfCtx.lineWidth = 2;
  bfCtx.strokeStyle = 'rgba(216, 175, 104, 0.85)';
  bfCtx.stroke();

  bfCtx.beginPath();
  bfCtx.moveTo(0, 4);
  bfCtx.bezierCurveTo(46, 8, 86, 26, 62, 50);
  bfCtx.bezierCurveTo(36, 56, 12, 34, 0, 8);
  bfCtx.closePath();
  bfCtx.fillStyle = uwGrad;
  bfCtx.fill();
  bfCtx.stroke();

  bfCtx.strokeStyle = 'rgba(206, 164, 92, 0.55)';
  bfCtx.lineWidth = 1.2;
  [
    [0, 0, 76, -24],
    [0, 0, 82, -8],
    [0, 4, 54, 32],
  ].forEach(([x0, y0, x1, y1]) => {
    bfCtx.beginPath();
    bfCtx.moveTo(x0, y0);
    bfCtx.lineTo(x1, y1);
    bfCtx.stroke();
  });
  bfCtx.restore();

  const butterflyWingMap = new THREE.CanvasTexture(bfCanvas);
  butterflyWingMap.colorSpace = THREE.SRGBColorSpace;

  return {
    silkBumpMap,
    velvetNormalMap,
    velvetRoughnessMap,
    limestoneNormalMap,
    travertineColorMap,
    foliageNormalMap,
    waterRippleNormalMap,
    buttercreamNormalMap,
    lanternSilkMap,
    candleFlameTexture,
    pearlFloorMap,
    contactShadowMap,
    sparkleSprite,
    glowHaloSprite,
    petalTexture,
    paperGrainMap,
    butterflyWingMap,
    dispose: () => {
      silkBumpMap.dispose();
      velvetNormalMap.dispose();
      velvetRoughnessMap.dispose();
      limestoneNormalMap.dispose();
      travertineColorMap.dispose();
      foliageNormalMap.dispose();
      waterRippleNormalMap.dispose();
      buttercreamNormalMap.dispose();
      lanternSilkMap.dispose();
      candleFlameTexture.dispose();
      pearlFloorMap.dispose();
      contactShadowMap.dispose();
      sparkleSprite.dispose();
      glowHaloSprite.dispose();
      petalTexture.dispose();
      paperGrainMap.dispose();
      butterflyWingMap.dispose();
    },
  };
}
