import * as THREE from 'three';
import type { LuxuryMaterialLibrary } from '../materials';
import type { ProceduralTexturePack } from '../proceduralTextures';
import type { QualitySettings } from '../qualityProfile';
import {
  collideCylinder,
  collideFloor,
  sampleWindTurbulence,
} from '../particlePhysics';

interface SmokePuff {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  delay: number;
  driftSign: number;
}

export interface CandleRig {
  id: number;
  x: number;
  z: number;
  baseY: number;
  isLit: boolean;
  flameGroup: THREE.Group;
  flameScale: number;
  windLean: number;
  haloMat: THREE.SpriteMaterial;
  emberMesh: THREE.Mesh;
  emberMat: THREE.MeshBasicMaterial;
  emberLife: number;
  smokeAge: number;
  smokePuffs: SmokePuff[];
  hitTarget: THREE.Mesh;
}

export interface CandleBlowResult {
  extinguished: boolean;
  remaining: number;
  allOut: boolean;
}

export interface BirthdayCake3D {
  root: THREE.Group;
  candles: CandleRig[];
  hitTargets: THREE.Mesh[];
  blowOutCandle: (id: number, onCelebrationReady?: () => void) => CandleBlowResult;
  blowOutAllWithSequence: (
    onComplete: () => void,
    onCandleStep?: (remaining: number) => void
  ) => void;
  relightAll: () => void;
  update: (elapsed: number, delta: number) => void;
  dispose: () => void;
}

interface ConfettiParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  phase: number;
  scaleX: number;
  scaleY: number;
  settled: boolean;
}

interface Disposable {
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _windVec = new THREE.Vector3();

function createRoundedTierGeometry(radius: number, height: number): THREE.LatheGeometry {
  const bevel = 0.085;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius - bevel, 0),
    new THREE.Vector2(radius, bevel),
    new THREE.Vector2(radius - 0.012, height - bevel),
    new THREE.Vector2(radius - bevel, height),
    new THREE.Vector2(0, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 44);
  geo.computeVertexNormals();
  return geo;
}

function createGanacheDripGeometry(
  radius: number,
  dripCount: number,
  maxDrop: number
): THREE.BufferGeometry {
  // Top glaze disc + organic sinusoidal drip skirt around outer perimeter
  const radialSegs = 64;
  const heightSegs = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Ring 0..heightSegs along drip skirt + center cap
  for (let h = 0; h <= heightSegs; h++) {
    const v = h / heightSegs;
    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const angle = u * Math.PI * 2;
      const wave =
        0.5 +
        0.35 * Math.sin(angle * dripCount + 0.4) +
        0.15 * Math.cos(angle * (dripCount * 2 - 1));
      const dropLen = (0.07 + wave * maxDrop) * v;
      const r = h === 0 ? radius * 0.96 : radius + 0.016 - v * 0.008;
      const y = h === 0 ? 0.018 : -dropLen;
      positions.push(Math.cos(angle) * r, y, Math.sin(angle) * r);
      uvs.push(u, v);
    }
  }

  const stride = radialSegs + 1;
  for (let h = 0; h < heightSegs; h++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = h * stride + s;
      const b = a + 1;
      const c = (h + 1) * stride + s;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  // Flat top cap vertex
  const centerIdx = positions.length / 3;
  positions.push(0, 0.022, 0);
  uvs.push(0.5, 0.5);
  for (let s = 0; s < radialSegs; s++) {
    indices.push(centerIdx, s + 1, s);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createPorcelainStandGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(1.42, 0),
    new THREE.Vector2(1.36, 0.12),
    new THREE.Vector2(0.56, 0.25),
    new THREE.Vector2(0.32, 0.56),
    new THREE.Vector2(0.44, 0.78),
    new THREE.Vector2(2.18, 0.86),
    new THREE.Vector2(2.26, 0.94),
    new THREE.Vector2(2.16, 1.0),
    new THREE.Vector2(0, 0.98),
  ];
  const geo = new THREE.LatheGeometry(pts, 44);
  geo.computeVertexNormals();
  return geo;
}

export function createBirthdayCake3D(
  mats: LuxuryMaterialLibrary,
  textures: ProceduralTexturePack,
  quality: QualitySettings
): BirthdayCake3D {
  const disposables = new Set<Disposable>();
  const track = (...items: Disposable[]) => items.forEach((d) => disposables.add(d));
  const pendingTimeouts = new Set<number>();
  const root = new THREE.Group();

  const clearPendingTimeouts = () => {
    pendingTimeouts.forEach((id) => window.clearTimeout(id));
    pendingTimeouts.clear();
  };

  // Contact shadow + subtle warm lower stand glow
  const shadowGeo = new THREE.PlaneGeometry(5.2, 5.2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.74,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.015;
  root.add(shadowMesh);

  const tableGlowMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: new THREE.Color('#FFDCA0'),
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const tableGlow = new THREE.Sprite(tableGlowMat);
  tableGlow.position.set(0, 1.45, -1.1);
  tableGlow.scale.set(4.6, 3.6, 1);
  root.add(tableGlow);
  track(shadowGeo, shadowMat, tableGlowMat);

  // Real dynamic warm candlelight illuminating ganache gloss, berries & icing
  const candleLight = new THREE.PointLight('#FFD088', 2.4, 12, 1.35);
  candleLight.position.set(0, 4.45, 0.45);
  root.add(candleLight);

  // 1. Sculpted Lathe Ivory-Porcelain Cake Stand + Gold Rim + Lace Doily Trim
  const standGeo = createPorcelainStandGeometry();
  const standMesh = new THREE.Mesh(standGeo, mats.ivoryPorcelain);
  standMesh.castShadow = true;
  standMesh.receiveShadow = true;
  root.add(standMesh);
  disposables.add(standGeo);

  const plateRimGeo = new THREE.TorusGeometry(2.22, 0.036, 10, 48);
  plateRimGeo.rotateX(Math.PI / 2);
  const plateRim = new THREE.Mesh(plateRimGeo, mats.champagneGold);
  plateRim.position.y = 0.96;
  root.add(plateRim);
  disposables.add(plateRimGeo);

  // 2. Six Surrounding Golden Tea-Light Votives Grounding the Celebration Table
  const votiveCupGeo = new THREE.CylinderGeometry(0.11, 0.085, 0.14, 16);
  const votiveCupInstanced = new THREE.InstancedMesh(votiveCupGeo, mats.champagneGold, 6);
  const votiveFlameGeo = new THREE.PlaneGeometry(0.11, 0.17);
  const votiveFlameMat = new THREE.MeshBasicMaterial({
    map: textures.candleFlameTexture,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const votiveFlameInstanced = new THREE.InstancedMesh(votiveFlameGeo, votiveFlameMat, 6);
  const votiveHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: new THREE.Color('#FFD68A'),
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const vx = Math.cos(a) * 2.72;
    const vz = Math.sin(a) * 2.72;
    _dummy.position.set(vx, 0.07, vz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    votiveCupInstanced.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(vx, 0.19, vz);
    _dummy.rotation.set(0, -a, 0);
    _dummy.updateMatrix();
    votiveFlameInstanced.setMatrixAt(i, _dummy.matrix);

    const sp = new THREE.Sprite(votiveHaloMat);
    sp.position.set(vx, 0.18, vz);
    sp.scale.set(0.7, 0.7, 1);
    root.add(sp);
  }
  votiveCupInstanced.instanceMatrix.needsUpdate = true;
  votiveFlameInstanced.instanceMatrix.needsUpdate = true;
  votiveCupInstanced.computeBoundingSphere();
  votiveFlameInstanced.computeBoundingSphere();
  root.add(votiveCupInstanced, votiveFlameInstanced);
  track(
    votiveCupGeo,
    votiveCupInstanced,
    votiveFlameGeo,
    votiveFlameMat,
    votiveFlameInstanced,
    votiveHaloMat
  );

  // 3. Three Whipped Buttercream Couture Tiers + Glossy Mirror-Glaze Ganache Drips
  const roseGlazeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#DE89A6'),
    roughness: 0.1,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.25,
  });
  const champagneGlazeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#E8C073'),
    roughness: 0.12,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.35,
  });
  track(roseGlazeMat, champagneGlazeMat);

  const tiers = [
    {
      radius: 1.72,
      height: 0.88,
      y: 1.0,
      mat: mats.buttercreamIvory,
      dripMat: roseGlazeMat,
      drips: 14,
      maxDrop: 0.34,
    },
    {
      radius: 1.25,
      height: 0.76,
      y: 1.88,
      mat: mats.buttercreamPink,
      dripMat: champagneGlazeMat,
      drips: 11,
      maxDrop: 0.28,
    },
    {
      radius: 0.84,
      height: 0.66,
      y: 2.64,
      mat: mats.buttercreamIvory,
      dripMat: roseGlazeMat,
      drips: 9,
      maxDrop: 0.24,
    },
  ];

  tiers.forEach((t) => {
    const tGeo = createRoundedTierGeometry(t.radius, t.height);
    const tMesh = new THREE.Mesh(tGeo, t.mat);
    tMesh.position.y = t.y;
    tMesh.castShadow = true;
    tMesh.receiveShadow = true;
    root.add(tMesh);
    disposables.add(tGeo);

    const dripGeo = createGanacheDripGeometry(t.radius, t.drips, t.maxDrop);
    const dripMesh = new THREE.Mesh(dripGeo, t.dripMat);
    dripMesh.position.y = t.y + t.height - 0.015;
    dripMesh.castShadow = true;
    root.add(dripMesh);
    disposables.add(dripGeo);

    const bandGeo = new THREE.TorusGeometry(t.radius - 0.01, 0.026, 10, 44);
    bandGeo.rotateX(Math.PI / 2);
    const band = new THREE.Mesh(bandGeo, mats.champagneGold);
    band.position.y = t.y + 0.038;
    root.add(band);
    disposables.add(bandGeo);
  });

  // 4. Piped Whipped Cream Rosette Swirls + Glazed Berries + Champagne Pearls (InstancedMesh)
  const rosetteGeo = new THREE.TorusKnotGeometry(0.052, 0.022, 24, 6, 2, 3);
  const rosetteCount = 46;
  const rosettes = new THREE.InstancedMesh(rosetteGeo, mats.buttercreamIvory, rosetteCount);
  let rIdx = 0;
  [
    { r: 1.72, y: 1.05, count: 22 },
    { r: 1.25, y: 1.92, count: 14 },
    { r: 0.84, y: 2.68, count: 10 },
  ].forEach((ring) => {
    for (let i = 0; i < ring.count && rIdx < rosetteCount; i++) {
      const a = (i / ring.count) * Math.PI * 2;
      _dummy.position.set(Math.cos(a) * ring.r, ring.y, Math.sin(a) * ring.r);
      _dummy.rotation.set(Math.PI / 2, a, 0);
      _dummy.scale.setScalar(1.0);
      _dummy.updateMatrix();
      rosettes.setMatrixAt(rIdx++, _dummy.matrix);
    }
  });
  rosettes.instanceMatrix.needsUpdate = true;
  rosettes.computeBoundingSphere();
  root.add(rosettes);
  track(rosetteGeo, rosettes);

  const berryGeo = new THREE.SphereGeometry(0.068, 12, 10);
  berryGeo.scale(0.92, 1.15, 0.92);
  const berryMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#A61C3C'),
    roughness: 0.14,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.2,
  });
  const berryCount = 16;
  const berries = new THREE.InstancedMesh(berryGeo, berryMat, berryCount);
  let bIdx = 0;
  [
    { r: 1.46, y: 1.93, count: 8 },
    { r: 1.02, y: 2.69, count: 8 },
  ].forEach((ring, ri) => {
    for (let i = 0; i < ring.count && bIdx < berryCount; i++) {
      const a = (i / ring.count) * Math.PI * 2 + ri * 0.35;
      _dummy.position.set(Math.cos(a) * ring.r, ring.y, Math.sin(a) * ring.r);
      _dummy.rotation.set(0.25, a, 0.15);
      _dummy.scale.setScalar(0.9 + (i % 2) * 0.16);
      _dummy.updateMatrix();
      berries.setMatrixAt(bIdx++, _dummy.matrix);
    }
  });
  berries.instanceMatrix.needsUpdate = true;
  berries.computeBoundingSphere();
  root.add(berries);
  track(berryGeo, berryMat, berries);

  // Gold pearls along upper rim ledges
  const pearlGeo = new THREE.SphereGeometry(0.036, 8, 7);
  const pearlCount = 36;
  const pearls = new THREE.InstancedMesh(pearlGeo, mats.champagneGold, pearlCount);
  let pIdx = 0;
  [
    { r: 1.66, y: 1.91, count: 16 },
    { r: 1.2, y: 2.67, count: 12 },
    { r: 0.8, y: 3.32, count: 8 },
  ].forEach((ring) => {
    for (let i = 0; i < ring.count && pIdx < pearlCount; i++) {
      const a = (i / ring.count) * Math.PI * 2 + 0.18;
      _dummy.position.set(Math.cos(a) * ring.r, ring.y, Math.sin(a) * ring.r);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      pearls.setMatrixAt(pIdx++, _dummy.matrix);
    }
  });
  pearls.instanceMatrix.needsUpdate = true;
  pearls.computeBoundingSphere();
  root.add(pearls);
  track(pearlGeo, pearls);

  // 5. Sculpted Sugar Rose Centerpiece + Champagne-Gold Filigree Crown Halo
  const sugarPetalGeo = new THREE.SphereGeometry(
    0.13,
    9,
    8,
    0,
    Math.PI * 0.88,
    0,
    Math.PI * 0.65
  );
  const sugarPetals = new THREE.InstancedMesh(sugarPetalGeo, mats.rosePetalPink, 14);
  let spIdx = 0;
  [
    { count: 8, r: 0.125, tilt: 0.74, y: 3.36, s: 1.08 },
    { count: 6, r: 0.055, tilt: 0.36, y: 3.41, s: 0.8 },
  ].forEach((ring, rIdx) => {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + rIdx * 0.5;
      _dummy.position.set(Math.cos(a) * ring.r, ring.y, Math.sin(a) * ring.r);
      _dummy.rotation.set(ring.tilt, -a + Math.PI / 2, 0, 'YXZ');
      _dummy.scale.setScalar(ring.s);
      _dummy.updateMatrix();
      sugarPetals.setMatrixAt(spIdx++, _dummy.matrix);
    }
  });
  sugarPetals.instanceMatrix.needsUpdate = true;
  sugarPetals.computeBoundingSphere();
  root.add(sugarPetals);
  track(sugarPetalGeo, sugarPetals);

  const topperArchGeo = new THREE.TorusGeometry(0.42, 0.016, 8, 32, Math.PI * 1.15);
  const topperArch = new THREE.Mesh(topperArchGeo, mats.champagneGold);
  topperArch.position.set(0, 3.68, -0.18);
  topperArch.rotation.z = -Math.PI * 0.075;
  root.add(topperArch);
  disposables.add(topperArchGeo);

  // 6. Six Sculpted Tapered Candles with Realistic Feathered Teardrop Flames
  const candleCount = 6;
  const candleBodyGeo = new THREE.CylinderGeometry(0.038, 0.048, 0.58, 14);
  candleBodyGeo.translate(0, 0.29, 0);
  const candleRingGeo = new THREE.TorusGeometry(0.046, 0.01, 6, 16);
  candleRingGeo.rotateX(Math.PI / 2);
  const wickGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.055, 6);
  const wickMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#2B1D24') });

  // Crossed teardrop flame planes for realistic volumetric 360-degree glow (zero hard cone edges!)
  const flamePlaneGeo = new THREE.PlaneGeometry(0.18, 0.27);
  flamePlaneGeo.translate(0, 0.125, 0);
  const flameMat = new THREE.MeshBasicMaterial({
    map: textures.candleFlameTexture,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const emberGeo = new THREE.SphereGeometry(0.014, 8, 6);
  const smokeGeo = new THREE.SphereGeometry(0.056, 8, 7);
  const hitGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.98, 8);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  const candleBodyInstanced = new THREE.InstancedMesh(
    candleBodyGeo,
    mats.ivoryPorcelain,
    candleCount
  );
  const candleRingInstanced = new THREE.InstancedMesh(
    candleRingGeo,
    mats.champagneGold,
    candleCount
  );
  const wickInstanced = new THREE.InstancedMesh(wickGeo, wickMat, candleCount);

  root.add(candleBodyInstanced, candleRingInstanced, wickInstanced);
  track(
    candleBodyInstanced,
    candleRingInstanced,
    wickInstanced,
    candleBodyGeo,
    candleRingGeo,
    wickGeo,
    wickMat,
    flamePlaneGeo,
    flameMat,
    emberGeo,
    smokeGeo,
    hitGeo,
    hitMat
  );

  const candles: CandleRig[] = [];
  const hitTargets: THREE.Mesh[] = [];

  for (let i = 0; i < candleCount; i++) {
    const a = (i / candleCount) * Math.PI * 2 + Math.PI * 0.12;
    const x = Math.cos(a) * 0.56;
    const z = Math.sin(a) * 0.56;
    const baseY = 3.31;

    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);

    _dummy.position.set(x, baseY, z);
    _dummy.updateMatrix();
    candleBodyInstanced.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(x, baseY + 0.08, z);
    _dummy.updateMatrix();
    candleRingInstanced.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(x, baseY + 0.59, z);
    _dummy.updateMatrix();
    wickInstanced.setMatrixAt(i, _dummy.matrix);

    const flameGroup = new THREE.Group();
    flameGroup.position.set(x, baseY + 0.6, z);
    root.add(flameGroup);

    const fPlaneA = new THREE.Mesh(flamePlaneGeo, flameMat);
    const fPlaneB = new THREE.Mesh(flamePlaneGeo, flameMat);
    fPlaneB.rotation.y = Math.PI / 2;
    flameGroup.add(fPlaneA, fPlaneB);

    const haloMat = new THREE.SpriteMaterial({
      map: textures.glowHaloSprite,
      color: new THREE.Color('#FFD98E'),
      transparent: true,
      opacity: 0.64,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloSprite = new THREE.Sprite(haloMat);
    haloSprite.position.y = 0.11;
    haloSprite.scale.set(0.62, 0.62, 1);
    flameGroup.add(haloSprite);
    disposables.add(haloMat);

    // Glowing orange ember on wick tip when blown out
    const emberMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#FF7A28'),
      transparent: true,
      opacity: 0,
    });
    const emberMesh = new THREE.Mesh(emberGeo, emberMat);
    emberMesh.position.set(x, baseY + 0.62, z);
    root.add(emberMesh);
    disposables.add(emberMat);

    // 3 staggered curling smoke puffs per candle
    const smokePuffs: SmokePuff[] = [];
    for (let s = 0; s < 3; s++) {
      const smokeMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#F2E4EC'),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const smokeMesh = new THREE.Mesh(smokeGeo, smokeMat);
      smokeMesh.position.set(x, baseY + 0.65, z);
      root.add(smokeMesh);
      disposables.add(smokeMat);
      smokePuffs.push({
        mesh: smokeMesh,
        mat: smokeMat,
        delay: s * 0.22,
        driftSign: s % 2 === 0 ? 1 : -1,
      });
    }

    const hitTarget = new THREE.Mesh(hitGeo, hitMat);
    hitTarget.position.set(x, baseY + 0.45, z);
    hitTarget.layers.enable(1);
    hitTarget.userData = { interactiveType: 'cakeCandle', interactiveId: i };
    root.add(hitTarget);
    hitTargets.push(hitTarget);

    candles.push({
      id: i,
      x,
      z,
      baseY,
      isLit: true,
      flameGroup,
      flameScale: 1,
      windLean: 0,
      haloMat,
      emberMesh,
      emberMat,
      emberLife: 0,
      smokeAge: -1,
      smokePuffs,
      hitTarget,
    });
  }

  [candleBodyInstanced, candleRingInstanced, wickInstanced].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  });

  // 7. Confetti Celebration Burst (InstancedMesh)
  const confettiCount = quality.confettiCount;
  const confettiGeo = new THREE.PlaneGeometry(0.11, 0.17);
  const confettiMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
  });
  const confettiInstanced = new THREE.InstancedMesh(confettiGeo, confettiMat, confettiCount);
  confettiInstanced.visible = false;
  confettiInstanced.frustumCulled = false;
  root.add(confettiInstanced);
  track(confettiGeo, confettiMat, confettiInstanced);

  const confettiParticles: ConfettiParticle[] = [];
  const palette = [
    new THREE.Color('#F3D492'),
    new THREE.Color('#F0B3C8'),
    new THREE.Color('#FFFDFB'),
    new THREE.Color('#E9C8D6'),
    new THREE.Color('#E8BD68'),
  ];

  for (let i = 0; i < confettiCount; i++) {
    confettiInstanced.setColorAt(i, palette[i % palette.length]);
    confettiParticles.push({
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      rot: new THREE.Euler(),
      rotVel: new THREE.Vector3(),
      phase: i * 0.67,
      scaleX: 0.72 + (i % 4) * 0.16,
      scaleY: 0.75 + ((i * 3) % 5) * 0.14,
      settled: false,
    });
  }
  if (confettiInstanced.instanceColor) {
    confettiInstanced.instanceColor.needsUpdate = true;
  }

  // 8. Golden Celebration Halo Ring on Blowout Finale
  const celebRingGeo = new THREE.TorusGeometry(0.95, 0.028, 10, 48);
  celebRingGeo.rotateX(Math.PI / 2);
  const celebRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFE299'),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const celebRing = new THREE.Mesh(celebRingGeo, celebRingMat);
  celebRing.position.set(0, 3.6, 0);
  celebRing.visible = false;
  root.add(celebRing);
  track(celebRingGeo, celebRingMat);

  let celebRingAge = -1;
  let confettiActive = false;
  const launchConfetti = () => {
    confettiActive = true;
    confettiInstanced.visible = true;
    celebRingAge = 0;
    celebRing.visible = true;
    for (let i = 0; i < confettiCount; i++) {
      const p = confettiParticles[i];
      const angle = Math.random() * Math.PI * 2;
      const radialOffset = Math.random() * 0.45;
      const speed = 1.2 + Math.random() * 3.1;
      p.pos.set(
        Math.cos(angle) * radialOffset,
        3.62 + Math.random() * 0.35,
        Math.sin(angle) * radialOffset
      );
      p.vel.set(Math.cos(angle) * speed, 2.8 + Math.random() * 3.8, Math.sin(angle) * speed);
      p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.rotVel.set(
        (Math.random() - 0.5) * 8.5,
        (Math.random() - 0.5) * 7.5,
        (Math.random() - 0.5) * 8.5
      );
      p.settled = false;
    }
  };

  let breezeIntensity = 0;
  let targetBreezeIntensity = 0;

  const blowOutCandle = (id: number, onCelebrationReady?: () => void): CandleBlowResult => {
    const c = candles[id];
    if (!c || !c.isLit) {
      const remaining = candles.filter((item) => item.isLit).length;
      return { extinguished: false, remaining, allOut: remaining === 0 };
    }
    c.isLit = false;
    c.emberLife = 1.0;
    c.smokeAge = 0;

    const remaining = candles.filter((item) => item.isLit).length;
    const allOut = remaining === 0;
    if (allOut) {
      const confId = window.setTimeout(() => {
        pendingTimeouts.delete(confId);
        launchConfetti();
        onCelebrationReady?.();
      }, 420);
      pendingTimeouts.add(confId);
    }
    return { extinguished: true, remaining, allOut };
  };

  const blowOutAllWithSequence = (
    onComplete: () => void,
    onCandleStep?: (remaining: number) => void
  ) => {
    clearPendingTimeouts();
    targetBreezeIntensity = 1.0;

    const startSweepId = window.setTimeout(() => {
      pendingTimeouts.delete(startSweepId);
      const litCandles = candles.filter((c) => c.isLit);
      if (litCandles.length === 0) {
        launchConfetti();
        onComplete();
        return;
      }

      litCandles.forEach((c, stepIdx) => {
        const stepId = window.setTimeout(() => {
          pendingTimeouts.delete(stepId);
          c.isLit = false;
          c.emberLife = 1.0;
          c.smokeAge = 0;

          const remaining = candles.filter((item) => item.isLit).length;
          onCandleStep?.(remaining);

          if (stepIdx === litCandles.length - 1) {
            targetBreezeIntensity = 0;
            const celebId = window.setTimeout(() => {
              pendingTimeouts.delete(celebId);
              launchConfetti();
              const doneId = window.setTimeout(() => {
                pendingTimeouts.delete(doneId);
                onComplete();
              }, 220);
              pendingTimeouts.add(doneId);
            }, 400);
            pendingTimeouts.add(celebId);
          }
        }, stepIdx * 340);
        pendingTimeouts.add(stepId);
      });
    }, 680);
    pendingTimeouts.add(startSweepId);
  };

  const relightAll = () => {
    clearPendingTimeouts();
    targetBreezeIntensity = 0;
    breezeIntensity = 0;
    confettiActive = false;
    confettiInstanced.visible = false;
    celebRingAge = -1;
    celebRing.visible = false;
    celebRingMat.opacity = 0;
    candles.forEach((c) => {
      c.isLit = true;
      c.flameScale = 1;
      c.windLean = 0;
      c.flameGroup.visible = true;
      c.emberLife = 0;
      c.emberMat.opacity = 0;
      c.smokeAge = -1;
      c.smokePuffs.forEach((p) => {
        p.mat.opacity = 0;
      });
    });
  };

  const update = (elapsed: number, delta: number) => {
    const dt = Math.min(delta, 0.05);
    breezeIntensity = THREE.MathUtils.damp(breezeIntensity, targetBreezeIntensity, 4.5, dt);

    let litCount = 0;
    for (let i = 0; i < candles.length; i++) {
      const c = candles[i];
      if (c.isLit) litCount++;

      const targetScale = c.isLit ? 1.0 + breezeIntensity * 0.16 : 0;
      c.flameScale = THREE.MathUtils.damp(c.flameScale, targetScale, c.isLit ? 8 : 11, dt);

      const targetLean = c.isLit
        ? breezeIntensity * 0.28 + Math.sin(elapsed * 8 + i) * 0.06
        : 0.48;
      c.windLean = THREE.MathUtils.damp(c.windLean, targetLean, 9, dt);

      if (c.flameScale > 0.02) {
        c.flameGroup.visible = true;
        const flicker = 1 + Math.sin(elapsed * 14 + i * 2.1) * 0.11;
        c.flameGroup.scale.set(
          c.flameScale * (1 + Math.cos(elapsed * 11 + i) * 0.06),
          c.flameScale * flicker,
          c.flameScale
        );
        c.flameGroup.rotation.z = c.windLean;
        c.haloMat.opacity = c.flameScale * (0.58 + Math.sin(elapsed * 12 + i) * 0.1);
      } else {
        c.flameGroup.visible = false;
      }

      if (c.emberLife > 0.01) {
        c.emberLife = Math.max(0, c.emberLife - dt * 0.65);
        c.emberMat.opacity = c.emberLife * 0.95;
        c.emberMesh.scale.setScalar(0.6 + c.emberLife * 0.6);
      } else {
        c.emberMat.opacity = 0;
      }

      if (c.smokeAge >= 0 && c.smokeAge < 2.6) {
        c.smokeAge += dt;
        for (let s = 0; s < c.smokePuffs.length; s++) {
          const puff = c.smokePuffs[s];
          const localAge = c.smokeAge - puff.delay;
          if (localAge <= 0 || localAge >= 2.1) {
            puff.mat.opacity = 0;
            continue;
          }
          const p = localAge / 2.1;
          const curlX = Math.sin(localAge * 4.2 + i + s) * 0.14 * puff.driftSign * p;
          const curlZ = Math.cos(localAge * 3.4 + i) * 0.1 * p;
          puff.mesh.position.set(
            c.x + curlX + p * 0.16,
            c.baseY + 0.64 + p * 1.15,
            c.z + curlZ
          );
          puff.mesh.scale.setScalar(0.75 + p * 2.35);
          puff.mat.opacity = Math.sin(p * Math.PI) * 0.4;
        }
      } else if (c.smokeAge >= 2.6) {
        for (let s = 0; s < c.smokePuffs.length; s++) {
          c.smokePuffs[s].mat.opacity = 0;
        }
      }
    }

    const targetLightIntensity =
      (litCount / candleCount) * (2.35 + Math.sin(elapsed * 13) * 0.15);
    candleLight.intensity = THREE.MathUtils.damp(candleLight.intensity, targetLightIntensity, 7, dt);
    tableGlowMat.opacity = 0.06 + (litCount / candleCount) * 0.16;

    if (celebRingAge >= 0 && celebRingAge < 1.8) {
      celebRingAge += dt;
      const p = celebRingAge / 1.8;
      celebRing.position.y = 3.55 + p * 1.45;
      celebRing.scale.setScalar(0.8 + p * 2.4);
      celebRingMat.opacity = Math.sin(p * Math.PI) * 0.78;
    } else if (celebRingAge >= 1.8) {
      celebRing.visible = false;
      celebRingMat.opacity = 0;
    }

    if (confettiActive) {
      const horizDrag = Math.exp(-2.15 * dt);
      for (let i = 0; i < confettiCount; i++) {
        const p = confettiParticles[i];
        if (!p.settled) {
          sampleWindTurbulence(p.pos.x, p.pos.y, p.pos.z, elapsed, _windVec, 1.9);

          // Aerodynamic paper flutter: flat angle slows fall & induces gentle lateral glide
          const flatArea = 0.25 + 0.75 * Math.abs(Math.cos(p.rot.x));
          const verticalDrag = Math.exp(-(1.2 + flatArea * 2.1) * dt);
          const flutterLift = Math.sin(p.rot.z) * 0.85;

          p.vel.x = p.vel.x * horizDrag + (_windVec.x + flutterLift) * dt;
          p.vel.z = p.vel.z * horizDrag + (_windVec.z + Math.cos(p.rot.y) * 0.45) * dt;
          p.vel.y = (p.vel.y + (-3.15 + _windVec.y * 0.95) * dt) * verticalDrag;
          p.pos.addScaledVector(p.vel, dt);

          // 3D Collisions against all 3 cake tiers, porcelain cake stand, and marble floor
          const hitTopTier = collideCylinder(p.pos, p.vel, 0, 0, 0.88, 2.64, 3.32, 0.24, 0.78);
          const hitMidTier = collideCylinder(p.pos, p.vel, 0, 0, 1.29, 1.88, 2.66, 0.24, 0.78);
          const hitBotTier = collideCylinder(p.pos, p.vel, 0, 0, 1.76, 1.0, 1.9, 0.24, 0.78);
          const hitStand = collideCylinder(p.pos, p.vel, 0, 0, 2.28, 0.0, 1.0, 0.26, 0.8);
          const hitFloor = collideFloor(p.pos, p.vel, 0.035, 0.24, 0.78);

          const touchingSurface = hitFloor || ((hitTopTier || hitMidTier || hitBotTier || hitStand) && Math.abs(p.vel.y) < 0.05);
          if (touchingSurface) {
            p.rotVel.multiplyScalar(0.82);
            p.rot.x = THREE.MathUtils.damp(p.rot.x, Math.PI * 0.5, 8, dt);
            if (p.vel.lengthSq() < 0.0025) {
              p.vel.set(0, 0, 0);
              p.settled = true;
            }
          } else {
            p.rot.x += (p.rotVel.x + Math.sin(elapsed * 5.2 + p.phase) * 1.1) * dt;
            p.rot.y += (p.rotVel.y + _windVec.x * 0.6) * dt;
            p.rot.z += (p.rotVel.z + Math.cos(elapsed * 4.6 + p.phase) * 0.9) * dt;
          }
        }

        _dummy.position.copy(p.pos);
        _dummy.rotation.copy(p.rot);
        _dummy.scale.set(p.scaleX, p.scaleY, 1);
        _dummy.updateMatrix();
        confettiInstanced.setMatrixAt(i, _dummy.matrix);
      }
      confettiInstanced.instanceMatrix.needsUpdate = true;
    }
  };

  return {
    root,
    candles,
    hitTargets,
    blowOutCandle,
    blowOutAllWithSequence,
    relightAll,
    update,
    dispose: () => {
      clearPendingTimeouts();
      disposables.forEach((d) => d.dispose());
      disposables.clear();
    },
  };
}
