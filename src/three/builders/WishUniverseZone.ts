import * as THREE from 'three';
import { WISHES_LIST } from '../../config/birthdayContent';
import type { LuxuryMaterialLibrary } from '../materials';
import type { ProceduralTexturePack } from '../proceduralTextures';

export interface WishOrbNode {
  id: number;
  basePos: THREE.Vector3;
  curY: number;
  curX: number;
  curZ: number;
  baseRotY: number;
  scale: number;
  liftProgress: number;
  haloOpacity: number;
  halo: THREE.Sprite;
  haloMat: THREE.SpriteMaterial;
  hitTarget: THREE.Mesh;
}

export interface WishUniverseZone {
  root: THREE.Group;
  orbs: WishOrbNode[];
  hitTargets: THREE.Mesh[];
  getOrbWorldPosition: (id: number, target: THREE.Vector3) => THREE.Vector3;
  setSelectedOrb: (id: number | null) => void;
  setHoveredOrb: (id: number | null) => void;
  setOpenedWishes: (ids: number[]) => void;
  update: (elapsed: number, delta?: number) => void;
  dispose: () => void;
}

interface Disposable {
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _lotusPivot = new THREE.Object3D();
const _petalChild = new THREE.Object3D();
_lotusPivot.add(_petalChild);
const _tint = new THREE.Color();
const _colorDefault = new THREE.Color('#FADCE6');
const _colorOpened = new THREE.Color('#FFF1C7');
const _colorHovered = new THREE.Color('#FFEFF4');
const _colorSelected = new THREE.Color('#FFFFFF');

function createSilkLanternCanopyGeometry(): THREE.LatheGeometry {
  // Couture tapered sky-lantern profile (open bottom gallery -> rounded silk belly -> crowned dome)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.14, -0.34),
    new THREE.Vector2(0.18, -0.26),
    new THREE.Vector2(0.28, -0.05),
    new THREE.Vector2(0.35, 0.18),
    new THREE.Vector2(0.32, 0.38),
    new THREE.Vector2(0.21, 0.51),
    new THREE.Vector2(0.09, 0.56),
    new THREE.Vector2(0.0, 0.58),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

function createPoolRimProfileGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(4.75, 0.0),
    new THREE.Vector2(5.45, 0.0),
    new THREE.Vector2(5.4, 0.14),
    new THREE.Vector2(5.18, 0.2),
    new THREE.Vector2(4.85, 0.18),
    new THREE.Vector2(4.75, 0.06),
  ];
  const geo = new THREE.LatheGeometry(pts, 64);
  geo.computeVertexNormals();
  return geo;
}

export function createWishUniverseZone(
  mats: LuxuryMaterialLibrary,
  textures: ProceduralTexturePack
): WishUniverseZone {
  const disposables = new Set<Disposable>();
  const track = (...items: Disposable[]) => items.forEach((d) => disposables.add(d));
  const root = new THREE.Group();

  const orbCount = WISHES_LIST.length;

  // 1. Grounded Moonlit Wishing Pool & Sculpted Marble Balustrade Rim
  const poolShadowGeo = new THREE.PlaneGeometry(12.2, 12.2);
  const poolShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });
  const poolShadow = new THREE.Mesh(poolShadowGeo, poolShadowMat);
  poolShadow.rotation.x = -Math.PI / 2;
  poolShadow.position.set(0, 0.012, -0.8);
  root.add(poolShadow);

  const poolWaterGeo = new THREE.CircleGeometry(4.82, 56);
  poolWaterGeo.rotateX(-Math.PI / 2);
  const poolWaterMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1B1022'),
    normalMap: textures.waterRippleNormalMap,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughness: 0.05,
    metalness: 0.56,
    envMapIntensity: 1.35,
  });
  const poolWater = new THREE.Mesh(poolWaterGeo, poolWaterMat);
  poolWater.position.set(0, 0.045, -0.8);
  poolWater.receiveShadow = true;
  root.add(poolWater);

  const poolCurbGeo = createPoolRimProfileGeometry();
  const poolCurb = new THREE.Mesh(poolCurbGeo, mats.ivoryPorcelain);
  poolCurb.position.set(0, 0.015, -0.8);
  poolCurb.receiveShadow = true;
  root.add(poolCurb);

  const poolGoldCopingGeo = new THREE.TorusGeometry(4.88, 0.032, 10, 64);
  poolGoldCopingGeo.rotateX(Math.PI / 2);
  const poolGoldCoping = new THREE.Mesh(poolGoldCopingGeo, mats.champagneGold);
  poolGoldCoping.position.set(0, 0.19, -0.8);
  root.add(poolGoldCoping);

  // Expanding golden ripple rings on the wishing pool surface
  const rippleGeo = new THREE.RingGeometry(0.95, 1.0, 48);
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMats: THREE.MeshBasicMaterial[] = [];
  const rippleMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const rMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E8C57B'),
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rMesh = new THREE.Mesh(rippleGeo, rMat);
    rMesh.position.set(0, 0.055, -0.8);
    root.add(rMesh);
    rippleMats.push(rMat);
    rippleMeshes.push(rMesh);
    disposables.add(rMat);
  }

  track(
    poolShadowGeo,
    poolShadowMat,
    poolWaterGeo,
    poolWaterMat,
    poolCurbGeo,
    poolGoldCopingGeo,
    rippleGeo
  );

  // 1b. Four Classical Marble Brazier Columns Framing the Wishing Pool Perimeter
  const colPlinthGeo = new THREE.BoxGeometry(0.56, 0.24, 0.56);
  const colShaftGeo = new THREE.CylinderGeometry(0.14, 0.18, 1.45, 16);
  const colBowlGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.24, 0.04),
      new THREE.Vector2(0.32, 0.14),
      new THREE.Vector2(0.28, 0.22),
      new THREE.Vector2(0.0, 0.16),
    ],
    20
  );
  const brazierCoreGeo = new THREE.SphereGeometry(0.11, 10, 8);
  brazierCoreGeo.scale(1.1, 0.72, 1.1);
  const brazierCoreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFD88A') });

  const brazierAngles = [Math.PI * 0.22, Math.PI * 0.78, Math.PI * 1.24, Math.PI * 1.76];
  const brazierRadius = 5.75;
  const colPlinthInst = new THREE.InstancedMesh(colPlinthGeo, mats.ivoryPorcelain, 4);
  const colShaftInst = new THREE.InstancedMesh(colShaftGeo, mats.ivoryPorcelain, 4);
  const colBowlInst = new THREE.InstancedMesh(colBowlGeo, mats.champagneGold, 4);
  const brazierCoreInst = new THREE.InstancedMesh(brazierCoreGeo, brazierCoreMat, 4);
  colShaftInst.castShadow = true;
  colPlinthInst.receiveShadow = true;

  const brazierHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: new THREE.Color('#FFD68A'),
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  brazierAngles.forEach((ang, idx) => {
    const bx = Math.cos(ang) * brazierRadius;
    const bz = -0.8 + Math.sin(ang) * brazierRadius;
    _dummy.position.set(bx, 0.12, bz);
    _dummy.rotation.set(0, ang, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    colPlinthInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(bx, 0.96, bz);
    _dummy.updateMatrix();
    colShaftInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(bx, 1.69, bz);
    _dummy.updateMatrix();
    colBowlInst.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(bx, 1.88, bz);
    _dummy.updateMatrix();
    brazierCoreInst.setMatrixAt(idx, _dummy.matrix);

    const haloSp = new THREE.Sprite(brazierHaloMat);
    haloSp.position.set(bx, 1.94, bz);
    haloSp.scale.set(1.9, 1.9, 1);
    root.add(haloSp);
  });

  [colPlinthInst, colShaftInst, colBowlInst, brazierCoreInst].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    root.add(mesh);
    disposables.add(mesh);
  });
  track(
    colPlinthGeo,
    colShaftGeo,
    colBowlGeo,
    brazierCoreGeo,
    brazierCoreMat,
    brazierHaloMat
  );

  // 2. Sculpted Multi-Petal 3D Candlelit Water Lotuses on Lily Pads (InstancedMesh)
  const waterLotusCount = 14;
  const petalsPerLotus = 10; // 6 outer wide petals + 4 inner upright petals
  const lotusPadGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.015, 16, 1, false, 0, Math.PI * 1.86);
  const lotusPadMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#355340'),
    normalMap: textures.foliageNormalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.62,
    metalness: 0.02,
  });

  const lotusPetalGeo = new THREE.PlaneGeometry(0.085, 0.16, 2, 3);
  const lpPos = lotusPetalGeo.attributes.position;
  for (let vi = 0; vi < lpPos.count; vi++) {
    const px = lpPos.getX(vi);
    const py = lpPos.getY(vi) + 0.08; // pivot at bottom base (0..0.16)
    const frac = py / 0.16;
    const widthScale = Math.sin(frac * Math.PI * 0.92);
    lpPos.setX(vi, px * Math.max(0.28, widthScale));
    lpPos.setY(vi, py);
    lpPos.setZ(vi, Math.sin(frac * Math.PI) * 0.024 - px * px * 1.4);
  }
  lotusPetalGeo.computeVertexNormals();

  const lotusPetalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F7C8D8'),
    emissive: new THREE.Color('#421C2A'),
    emissiveIntensity: 0.25,
    roughness: 0.42,
    sheen: 0.85,
    sheenColor: new THREE.Color('#FFF5F9'),
    side: THREE.DoubleSide,
  });

  const lotusFlameGeo = new THREE.SphereGeometry(0.028, 8, 6);
  lotusFlameGeo.scale(0.85, 1.45, 0.85);
  const lotusFlameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFE8AC') });

  const lotusPadInst = new THREE.InstancedMesh(lotusPadGeo, lotusPadMat, waterLotusCount);
  const lotusPetalInst = new THREE.InstancedMesh(
    lotusPetalGeo,
    lotusPetalMat,
    waterLotusCount * petalsPerLotus
  );
  const lotusFlameInst = new THREE.InstancedMesh(lotusFlameGeo, lotusFlameMat, waterLotusCount);
  const lotusStates: Array<{ angle: number; radius: number; phase: number }> = [];

  for (let i = 0; i < waterLotusCount; i++) {
    const angle = (i / waterLotusCount) * Math.PI * 2 + (i % 2) * 0.22;
    const radius = 1.9 + (i % 4) * 0.68;
    lotusStates.push({ angle, radius, phase: i * 0.9 });
  }
  lotusPadInst.frustumCulled = false;
  lotusPetalInst.frustumCulled = false;
  lotusFlameInst.frustumCulled = false;
  root.add(lotusPadInst, lotusPetalInst, lotusFlameInst);
  track(
    lotusPadGeo,
    lotusPadMat,
    lotusPetalGeo,
    lotusPetalMat,
    lotusFlameGeo,
    lotusFlameMat,
    lotusPadInst,
    lotusPetalInst,
    lotusFlameInst
  );

  // 3. Ten Handcrafted Floating Blush-Silk & Champagne-Gold Wishing Lanterns
  const canopyGeo = createSilkLanternCanopyGeometry();
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFE8EE'),
    map: textures.lanternSilkMap,
    emissive: new THREE.Color('#FFB878'),
    emissiveMap: textures.lanternSilkMap,
    emissiveIntensity: 0.96,
    roughness: 0.62,
    metalness: 0.02,
    sheen: 0.78,
    sheenColor: new THREE.Color('#FFF5EC'),
    bumpMap: textures.silkBumpMap,
    bumpScale: 0.005,
    side: THREE.DoubleSide,
  });

  const baseRimGeo = new THREE.TorusGeometry(0.16, 0.018, 8, 28);
  baseRimGeo.rotateX(Math.PI / 2);
  baseRimGeo.translate(0, -0.32, 0);

  const crownRimGeo = new THREE.TorusGeometry(0.1, 0.016, 8, 24);
  crownRimGeo.rotateX(Math.PI / 2);
  crownRimGeo.translate(0, 0.57, 0);

  const flameCoreGeo = new THREE.SphereGeometry(0.088, 12, 10);
  flameCoreGeo.scale(0.85, 1.35, 0.85);
  flameCoreGeo.translate(0, -0.24, 0);
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFF2C8'),
  });

  const tasselGeo = new THREE.ConeGeometry(0.042, 0.22, 10);
  tasselGeo.rotateX(Math.PI);
  tasselGeo.translate(0, -0.48, 0);

  const hitGeo = new THREE.SphereGeometry(0.76, 10, 8);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  const canopyInstanced = new THREE.InstancedMesh(canopyGeo, canopyMat, orbCount);
  const baseRimInstanced = new THREE.InstancedMesh(baseRimGeo, mats.champagneGold, orbCount);
  const crownRimInstanced = new THREE.InstancedMesh(crownRimGeo, mats.champagneGold, orbCount);
  const flameInstanced = new THREE.InstancedMesh(flameCoreGeo, flameCoreMat, orbCount);
  const tasselInstanced = new THREE.InstancedMesh(tasselGeo, mats.champagneGold, orbCount);

  [
    canopyInstanced,
    baseRimInstanced,
    crownRimInstanced,
    flameInstanced,
    tasselInstanced,
  ].forEach((mesh) => {
    mesh.frustumCulled = false;
    root.add(mesh);
    disposables.add(mesh);
  });

  track(
    canopyGeo,
    canopyMat,
    baseRimGeo,
    crownRimGeo,
    flameCoreGeo,
    flameCoreMat,
    tasselGeo,
    hitGeo,
    hitMat
  );

  const orbs: WishOrbNode[] = [];
  const hitTargets: THREE.Mesh[] = [];

  // Sweeping celestial crescent above the twilight wishing pool
  WISHES_LIST.forEach((wish, idx) => {
    const t = idx / (orbCount - 1);
    const angle = (t - 0.5) * Math.PI * 0.86;
    const depthWave = idx % 2 === 0 ? 4.05 : 5.15;
    const x = Math.sin(angle) * depthWave;
    const z = -Math.cos(angle) * depthWave + 2.35;
    const y = 1.65 + (idx % 3) * 0.42 + Math.sin(t * Math.PI) * 0.35;
    const baseRotY = -angle * 0.55;

    const haloMat = new THREE.SpriteMaterial({
      map: textures.glowHaloSprite,
      color: new THREE.Color('#FFD992'),
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.add(haloMat);
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(x, y, z - 0.14);
    halo.scale.set(2.3, 2.3, 1);
    root.add(halo);

    const hitTarget = new THREE.Mesh(hitGeo, hitMat);
    hitTarget.position.set(x, y + 0.08, z);
    hitTarget.layers.enable(1);
    hitTarget.userData = { interactiveType: 'wishOrb', interactiveId: wish.id };
    root.add(hitTarget);
    hitTargets.push(hitTarget);

    canopyInstanced.setColorAt(idx, _colorDefault);

    orbs.push({
      id: wish.id,
      basePos: new THREE.Vector3(x, y, z),
      curX: x,
      curY: y,
      curZ: z,
      baseRotY,
      scale: 1,
      liftProgress: 0,
      haloOpacity: 0.46,
      halo,
      haloMat,
      hitTarget,
    });
  });

  if (canopyInstanced.instanceColor) canopyInstanced.instanceColor.needsUpdate = true;

  // 3b. Rising Warm Golden Lantern Ember Sparks
  const emberCount = 44;
  const emberGeo = new THREE.BufferGeometry();
  const emberPos = new Float32Array(emberCount * 3);
  const emberData: Array<{ orbIdx: number; phase: number; speed: number; radial: number; ang: number }> = [];
  for (let i = 0; i < emberCount; i++) {
    const orbIdx = i % orbs.length;
    const o = orbs[orbIdx];
    emberPos[i * 3] = o.basePos.x;
    emberPos[i * 3 + 1] = o.basePos.y;
    emberPos[i * 3 + 2] = o.basePos.z;
    emberData.push({
      orbIdx,
      phase: (i / emberCount) * 3.2,
      speed: 0.28 + (i % 4) * 0.08,
      radial: 0.06 + (i % 3) * 0.05,
      ang: i * 1.7,
    });
  }
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = new THREE.PointsMaterial({
    size: 0.14,
    map: textures.sparkleSprite,
    color: new THREE.Color('#FFD584'),
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  emberPoints.frustumCulled = false;
  root.add(emberPoints);
  track(emberGeo, emberMat);

  let selectedId: number | null = null;
  let hoveredId: number | null = null;
  const openedSet = new Set<number>();

  const setSelectedOrb = (id: number | null) => {
    selectedId = id;
  };

  const setHoveredOrb = (id: number | null) => {
    hoveredId = id;
  };

  const setOpenedWishes = (ids: number[]) => {
    openedSet.clear();
    ids.forEach((id) => openedSet.add(id));
  };

  const getOrbWorldPosition = (id: number, target: THREE.Vector3): THREE.Vector3 => {
    const orb = orbs.find((o) => o.id === id);
    if (!orb) return target.set(0, 2.2, 0);
    return target.set(orb.curX, orb.curY + 0.15, orb.curZ).add(root.position);
  };

  const update = (elapsed: number, delta = 0.016) => {
    const dt = Math.min(delta, 0.05);

    // Subtle shimmering ripples across twilight wishing pool
    textures.waterRippleNormalMap.offset.set(
      Math.cos(elapsed * 0.18) * 0.05,
      elapsed * 0.028
    );

    // Animate water ripples expanding serenely from pool center
    for (let r = 0; r < rippleMeshes.length; r++) {
      const cycle = ((elapsed * 0.24 + r / rippleMeshes.length) % 1);
      const scale = 0.6 + cycle * 4.1;
      rippleMeshes[r].scale.set(scale, 1, scale);
      rippleMats[r].opacity = Math.sin(cycle * Math.PI) * 0.22;
    }

  // Animate floating multi-petal water lotuses
    let petalIdx = 0;

    for (let i = 0; i < lotusStates.length; i++) {
      const l = lotusStates[i];
      const a = l.angle + elapsed * 0.024;
      const lx = Math.cos(a) * l.radius;
      const lz = -0.8 + Math.sin(a) * l.radius;
      const ly = 0.055 + Math.sin(elapsed * 1.4 + l.phase) * 0.01;
      const lScale = 0.88 + (i % 3) * 0.12;

      _lotusPivot.position.set(lx, ly, lz);
      _lotusPivot.rotation.set(0, -a + l.phase, Math.sin(elapsed + l.phase) * 0.04);
      _lotusPivot.scale.setScalar(lScale);
      _lotusPivot.updateMatrixWorld(true);

      lotusPadInst.setMatrixAt(i, _lotusPivot.matrixWorld);

      // 6 outer petals
      for (let p = 0; p < 6; p++) {
        const pAng = (p / 6) * Math.PI * 2;
        _petalChild.position.set(Math.cos(pAng) * 0.045, 0.012, Math.sin(pAng) * 0.045);
        _petalChild.rotation.set(0.86, -pAng + Math.PI / 2, 0, 'YXZ');
        _petalChild.scale.setScalar(1.0);
        _petalChild.updateMatrix();
        _petalChild.matrixWorld.multiplyMatrices(_lotusPivot.matrixWorld, _petalChild.matrix);
        lotusPetalInst.setMatrixAt(petalIdx++, _petalChild.matrixWorld);
      }

      // 4 inner petals
      for (let p = 0; p < 4; p++) {
        const pAng = (p / 4) * Math.PI * 2 + 0.4;
        _petalChild.position.set(Math.cos(pAng) * 0.025, 0.02, Math.sin(pAng) * 0.025);
        _petalChild.rotation.set(0.48, -pAng + Math.PI / 2, 0, 'YXZ');
        _petalChild.scale.setScalar(0.76);
        _petalChild.updateMatrix();
        _petalChild.matrixWorld.multiplyMatrices(_lotusPivot.matrixWorld, _petalChild.matrix);
        lotusPetalInst.setMatrixAt(petalIdx++, _petalChild.matrixWorld);
      }

      _dummy.position.set(lx, ly + 0.052, lz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(0.95 + Math.sin(elapsed * 7 + l.phase) * 0.14);
      _dummy.updateMatrix();
      lotusFlameInst.setMatrixAt(i, _dummy.matrix);
    }
    lotusPadInst.instanceMatrix.needsUpdate = true;
    lotusPetalInst.instanceMatrix.needsUpdate = true;
    lotusFlameInst.instanceMatrix.needsUpdate = true;

    // Animate sky wishing lanterns with smooth exponential damping
    for (let i = 0; i < orbs.length; i++) {
      const o = orbs[i];
      const isSelected = selectedId === o.id;
      const isHovered = hoveredId === o.id;
      const isOpened = openedSet.has(o.id);

      const targetLift = isOpened ? 1 : 0;
      o.liftProgress = THREE.MathUtils.damp(o.liftProgress, targetLift, 2.4, dt);

      const targetScale = isSelected ? 1.24 : isHovered ? 1.13 : 1.0;
      o.scale = THREE.MathUtils.damp(o.scale, targetScale, 7.0, dt);

      const swayX = Math.sin(elapsed * 0.62 + i * 1.1) * 0.11;
      const bobY = Math.sin(elapsed * 1.05 + i * 0.85) * 0.11;
      const swayZ = Math.cos(elapsed * 0.52 + i * 0.9) * 0.08;

      o.curX = o.basePos.x + swayX;
      o.curY = o.basePos.y + bobY + o.liftProgress * 0.82;
      o.curZ = o.basePos.z + swayZ;

      o.hitTarget.position.set(o.curX, o.curY + 0.08, o.curZ);
      o.hitTarget.scale.setScalar(o.scale);

      o.halo.position.set(o.curX, o.curY + 0.08, o.curZ - 0.12);
      const haloSize = (isOpened ? 2.6 : 2.15) * o.scale;
      o.halo.scale.set(haloSize, haloSize, 1);

      const targetHalo = isSelected ? 0.88 : isHovered ? 0.68 : isOpened ? 0.62 : 0.42;
      o.haloOpacity = THREE.MathUtils.damp(o.haloOpacity, targetHalo, 6.5, dt);
      o.haloMat.opacity = o.haloOpacity;

      const tiltX = Math.sin(elapsed * 0.9 + i) * 0.045;
      const tiltZ = Math.cos(elapsed * 0.8 + i) * 0.045;

      _dummy.position.set(o.curX, o.curY, o.curZ);
      _dummy.rotation.set(tiltX, o.baseRotY + elapsed * 0.18 + i * 0.4, tiltZ);
      _dummy.scale.setScalar(o.scale);
      _dummy.updateMatrix();

      canopyInstanced.setMatrixAt(i, _dummy.matrix);
      baseRimInstanced.setMatrixAt(i, _dummy.matrix);
      crownRimInstanced.setMatrixAt(i, _dummy.matrix);
      tasselInstanced.setMatrixAt(i, _dummy.matrix);

      // Flickering flame core inside lantern
      const flicker = 1 + Math.sin(elapsed * 11 + i * 2.3) * 0.14;
      _dummy.scale.set(o.scale, o.scale * flicker, o.scale);
      _dummy.updateMatrix();
      flameInstanced.setMatrixAt(i, _dummy.matrix);

      if (isSelected) _tint.copy(_colorSelected);
      else if (isHovered) _tint.copy(_colorHovered);
      else if (isOpened) _tint.copy(_colorOpened);
      else _tint.copy(_colorDefault);
      canopyInstanced.setColorAt(i, _tint);
    }

    canopyInstanced.instanceMatrix.needsUpdate = true;
    baseRimInstanced.instanceMatrix.needsUpdate = true;
    crownRimInstanced.instanceMatrix.needsUpdate = true;
    flameInstanced.instanceMatrix.needsUpdate = true;
    tasselInstanced.instanceMatrix.needsUpdate = true;
    if (canopyInstanced.instanceColor) canopyInstanced.instanceColor.needsUpdate = true;

    // Gentle rising warm golden ember sparks above glowing sky lanterns
    const eAttr = emberGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < emberCount; i++) {
      const ed = emberData[i];
      const o = orbs[ed.orbIdx];
      const cycle = (elapsed * ed.speed + ed.phase) % 1;
      const driftAngle = ed.ang + elapsed * 0.85;
      eAttr.setXYZ(
        i,
        o.curX + Math.cos(driftAngle) * (ed.radial + cycle * 0.18),
        o.curY + 0.52 + cycle * 1.45,
        o.curZ + Math.sin(driftAngle) * (ed.radial + cycle * 0.18)
      );
    }
    eAttr.needsUpdate = true;
  };

  update(0, 0.016);

  return {
    root,
    orbs,
    hitTargets,
    getOrbWorldPosition,
    setSelectedOrb,
    setHoveredOrb,
    setOpenedWishes,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      disposables.clear();
    },
  };
}
