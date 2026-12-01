import * as THREE from 'three';
import { GALLERY_PHOTOS, GENERATED_ARTWORK } from '../../config/assets';
import { getAssetsManifest } from '../../utils/assetsManifest';
import type { LuxuryMaterialLibrary } from '../materials';
import type { ProceduralTexturePack } from '../proceduralTextures';

export interface GalleryFrameNode {
  index: number;
  group: THREE.Group;
  basePos: THREE.Vector3;
  baseRotY: number;
}

export interface MemoryGalleryZone {
  root: THREE.Group;
  frames: GalleryFrameNode[];
  hitTargets: THREE.Mesh[];
  getFrameFocusPosition: (
    index: number,
    camTarget: THREE.Vector3,
    lookTarget: THREE.Vector3
  ) => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

interface Disposable {
  dispose: () => void;
}

const ROMAN_NUMERALS = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
];

const _axisY = new THREE.Vector3(0, 1, 0);
const _forward = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function createEditorialKeepsakeTexture(
  slotNum: number,
  caption: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 1024, 768);
  bg.addColorStop(0, '#FFFDFB');
  bg.addColorStop(0.55, '#FBF4EE');
  bg.addColorStop(1, '#F3E5DE');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 768);

  // Double museum gold filigree matting border
  ctx.strokeStyle = 'rgba(208, 168, 94, 0.85)';
  ctx.lineWidth = 5;
  ctx.strokeRect(44, 44, 936, 680);
  ctx.strokeStyle = 'rgba(208, 168, 94, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(64, 64, 896, 640);

  // Delicate corner flourishes
  [
    [64, 64, 1, 1],
    [960, 64, -1, 1],
    [64, 704, 1, -1],
    [960, 704, -1, -1],
  ].forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 36);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 36, cy);
    ctx.strokeStyle = 'rgba(194, 152, 78, 0.9)';
    ctx.lineWidth = 4.5;
    ctx.stroke();
  });

  // Medallion emblem
  ctx.beginPath();
  ctx.arc(512, 296, 116, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 253, 250, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(208, 168, 94, 0.8)';
  ctx.lineWidth = 4;
  ctx.stroke();

  const roman = ROMAN_NUMERALS[slotNum - 1] ?? String(slotNum);
  ctx.fillStyle = '#8E6B30';
  ctx.font = 'italic 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(roman, 512, 318);

  ctx.fillStyle = '#3D2A36';
  ctx.font = 'italic 44px Georgia, serif';
  ctx.fillText(caption.slice(0, 36), 512, 532);

  ctx.fillStyle = '#9A7738';
  ctx.font = '600 24px Georgia, serif';
  ctx.fillText('DECEMBER 6, 2026', 512, 612);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFittedPhotoTexture(
  img: HTMLImageElement,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1216;
  const ctx = canvas.getContext('2d')!;

  const targetRatio = 768 / 1216;
  const srcW = img.naturalWidth || img.width || 1024;
  const srcH = img.naturalHeight || img.height || 768;
  const srcRatio = srcW / srcH;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (srcRatio > targetRatio) {
    sw = srcH * targetRatio;
    sx = (srcW - sw) * 0.5;
  } else if (srcRatio < targetRatio) {
    sh = srcW / targetRatio;
    sy = (srcH - sh) * 0.3; // keep the upper part of tall/landscape shots
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 768, 1216);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  return tex;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

export function createMemoryGalleryZone(
  mats: LuxuryMaterialLibrary,
  textures: ProceduralTexturePack,
  maxAnisotropy: number
): MemoryGalleryZone {
  const disposables = new Set<Disposable>();
  const track = (...items: Disposable[]) => items.forEach((d) => disposables.add(d));
  const activeTextures = new Set<THREE.Texture>();
  const root = new THREE.Group();

  const total = GALLERY_PHOTOS.length;

  const frameOuterGeo = new THREE.BoxGeometry(1.56, 2.3, 0.085);
  const matBoardGeo = new THREE.BoxGeometry(1.38, 2.12, 0.05);
  matBoardGeo.translate(0, 0, 0.03);
  const photoPlaneGeo = new THREE.PlaneGeometry(1.2, 1.9);
  const stanchionGeo = new THREE.CylinderGeometry(0.025, 0.035, 1.8, 10);
  const stanchionBaseGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.055, 18);
  const pictureLightGeo = new THREE.BoxGeometry(0.68, 0.045, 0.14);
  pictureLightGeo.translate(0, 1.24, 0.16);

  const hitGeo = new THREE.BoxGeometry(1.62, 2.36, 0.35);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const shadowGeo = new THREE.PlaneGeometry(1.5, 1.15);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.42,
  });
  const sconceGlowMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: new THREE.Color('#FFE8C4'),
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // InstancedMesh batches across all 12 museum easels
  const frameInstanced = new THREE.InstancedMesh(frameOuterGeo, mats.champagneGold, total);
  frameInstanced.castShadow = true;
  frameInstanced.frustumCulled = false;

  const matInstanced = new THREE.InstancedMesh(matBoardGeo, mats.ivoryPorcelain, total);
  matInstanced.frustumCulled = false;

  const lightBarInstanced = new THREE.InstancedMesh(pictureLightGeo, mats.champagneGold, total);
  lightBarInstanced.frustumCulled = false;

  const stanchionInstanced = new THREE.InstancedMesh(stanchionGeo, mats.champagneGold, total);
  const stanchionBaseInstanced = new THREE.InstancedMesh(
    stanchionBaseGeo,
    mats.ivoryPorcelain,
    total
  );
  const shadowInstanced = new THREE.InstancedMesh(shadowGeo, shadowMat, total);

  root.add(
    frameInstanced,
    matInstanced,
    lightBarInstanced,
    stanchionInstanced,
    stanchionBaseInstanced,
    shadowInstanced
  );
  track(
    frameInstanced,
    matInstanced,
    lightBarInstanced,
    stanchionInstanced,
    stanchionBaseInstanced,
    shadowInstanced,
    frameOuterGeo,
    matBoardGeo,
    photoPlaneGeo,
    stanchionGeo,
    stanchionBaseGeo,
    pictureLightGeo,
    hitGeo,
    hitMat,
    shadowGeo,
    shadowMat,
    sconceGlowMat
  );

  const frames: GalleryFrameNode[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const photoMaterials: THREE.MeshStandardMaterial[] = [];

  GALLERY_PHOTOS.forEach((photo, idx) => {
    const t = idx / Math.max(1, total - 1);
    const arcAngle = (t - 0.5) * (Math.PI * 0.95);
    const arcRadius = 8.4;

    const x = Math.sin(arcAngle) * arcRadius;
    const z = -Math.cos(arcAngle) * arcRadius + 4.4;
    const y = idx % 2 === 0 ? 1.85 : 2.35;
    const baseRotY = -arcAngle * 0.96;

    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = baseRotY;
    root.add(group);

    // Grounded museum stanchion post & marble foot
    _dummy.position.set(x, y * 0.5, z);
    _dummy.rotation.set(0, baseRotY, 0);
    _dummy.scale.set(1, y / 1.8, 1);
    _dummy.updateMatrix();
    stanchionInstanced.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(x, 0.028, z);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    stanchionBaseInstanced.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(x, 0.015, z);
    _dummy.rotation.set(-Math.PI / 2, 0, baseRotY);
    _dummy.updateMatrix();
    shadowInstanced.setMatrixAt(idx, _dummy.matrix);

    const sconce = new THREE.Sprite(sconceGlowMat);
    sconce.position.set(0, 1.32, 0.14);
    sconce.scale.set(2.0, 1.2, 1);
    group.add(sconce);

    const placeholderTex = createEditorialKeepsakeTexture(photo.id, photo.caption);
    placeholderTex.anisotropy = Math.min(maxAnisotropy, 8);
    activeTextures.add(placeholderTex);

    const photoMat = new THREE.MeshPhysicalMaterial({
      map: placeholderTex,
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.4,
      clearcoatRoughness: 0.14,
      envMapIntensity: 0.55,
    });
    disposables.add(photoMat);
    photoMaterials.push(photoMat);

    const photoPlane = new THREE.Mesh(photoPlaneGeo, photoMat);
    photoPlane.position.z = 0.058;
    group.add(photoPlane);

    const hitTarget = new THREE.Mesh(hitGeo, hitMat);
    hitTarget.layers.enable(1);
    hitTarget.userData = { interactiveType: 'galleryFrame', interactiveId: idx };
    group.add(hitTarget);
    hitTargets.push(hitTarget);

    frames.push({
      index: idx,
      group,
      basePos: new THREE.Vector3(x, y, z),
      baseRotY,
    });
  });

  [stanchionInstanced, stanchionBaseInstanced, shadowInstanced].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  });

  let disposed = false;
  void (async () => {
    const manifest = await getAssetsManifest();
    if (disposed) return;

    const editorialArtSources = [
      GENERATED_ARTWORK.galleryKeepsake,
      GENERATED_ARTWORK.letterFloralAccent,
      GENERATED_ARTWORK.videoBackdrop,
      GENERATED_ARTWORK.skyRoseConservatory,
      GENERATED_ARTWORK.finaleNightBloom,
    ];
    const editorialTextures: THREE.CanvasTexture[] = [];
    for (const artSrc of editorialArtSources) {
      if (disposed) break;
      try {
        const img = await loadHtmlImage(artSrc);
        if (!disposed) {
          const artTex = createFittedPhotoTexture(img, maxAnisotropy);
          activeTextures.add(artTex);
          editorialTextures.push(artTex);
        }
      } catch {
        // Ignore individual preload failure
      }
    }

    for (let i = 0; i < GALLERY_PHOTOS.length; i++) {
      if (disposed) break;
      const photo = GALLERY_PHOTOS[i];
      const mat = photoMaterials[i];

      if (manifest.photos.includes(photo.id)) {
        try {
          const img = await loadHtmlImage(photo.src);
          if (!disposed) {
            const prevTex = mat.map;
            const realTex = createFittedPhotoTexture(img, maxAnisotropy);
            activeTextures.add(realTex);
            mat.map = realTex;
            mat.needsUpdate = true;
            if (prevTex && !editorialTextures.includes(prevTex as THREE.CanvasTexture)) {
              prevTex.dispose();
              activeTextures.delete(prevTex);
            }
          }
          continue;
        } catch {
          // Fall back cleanly
        }
      }

      if (editorialTextures.length > 0 && !disposed) {
        const fallbackTex = editorialTextures[i % editorialTextures.length];
        const prevTex = mat.map;
        mat.map = fallbackTex;
        mat.needsUpdate = true;
        if (prevTex && !editorialTextures.includes(prevTex as THREE.CanvasTexture)) {
          prevTex.dispose();
          activeTextures.delete(prevTex);
        }
      }
    }
  })();

  const getFrameFocusPosition = (
    index: number,
    camTarget: THREE.Vector3,
    lookTarget: THREE.Vector3
  ) => {
    const f = frames[index];
    if (!f) return;
    lookTarget.copy(f.basePos).add(root.position);
    _forward.set(0, 0, 3.25).applyAxisAngle(_axisY, f.baseRotY);
    camTarget.copy(lookTarget).add(_forward);
  };

  const update = (elapsed: number) => {
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const curY = f.basePos.y + Math.sin(elapsed * 0.85 + i * 0.5) * 0.035;
      f.group.position.y = curY;

      _dummy.position.set(f.basePos.x, curY, f.basePos.z);
      _dummy.rotation.set(0, f.baseRotY, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      frameInstanced.setMatrixAt(i, _dummy.matrix);
      matInstanced.setMatrixAt(i, _dummy.matrix);
      lightBarInstanced.setMatrixAt(i, _dummy.matrix);
    }
    frameInstanced.instanceMatrix.needsUpdate = true;
    matInstanced.instanceMatrix.needsUpdate = true;
    lightBarInstanced.instanceMatrix.needsUpdate = true;
  };

  update(0);

  return {
    root,
    frames,
    hitTargets,
    getFrameFocusPosition,
    update,
    dispose: () => {
      disposed = true;
      activeTextures.forEach((tex) => tex.dispose());
      activeTextures.clear();
      disposables.forEach((d) => d.dispose());
      disposables.clear();
    },
  };
}
