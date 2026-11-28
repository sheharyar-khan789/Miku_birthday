import * as THREE from 'three';
import type { LuxuryMaterialLibrary } from '../materials';
import type { ProceduralTexturePack } from '../proceduralTextures';
import type { QualitySettings } from '../qualityProfile';
import {
  collideBox,
  collideCylinder,
  collideFloor,
  sampleWindTurbulence,
} from '../particlePhysics';

export interface ButterflyRig {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  basePos: THREE.Vector3;
  phase: number;
  speed: number;
  radius: number;
}

export interface RoseGardenZone {
  root: THREE.Group;
  butterflies: ButterflyRig[];
  hitTargets: THREE.Mesh[];
  triggerGardenBloom: () => void;
  update: (elapsed: number, delta?: number) => void;
  dispose: () => void;
}

interface Disposable {
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _tintColor = new THREE.Color();
const _windVec = new THREE.Vector3();

const ROSE_PETAL_RINGS = [
  { count: 7, radius: 0.145, tilt: 0.78, scale: 1.08, y: 0.02 },
  { count: 5, radius: 0.095, tilt: 0.5, scale: 0.86, y: 0.06 },
  { count: 4, radius: 0.045, tilt: 0.25, scale: 0.62, y: 0.095 },
];

const CLIMBING_OFFSETS = [
  { x: 0, y: 0, z: 0, s: 1.05, ivory: false },
  { x: -0.22, y: 0.14, z: 0.09, s: 0.84, ivory: true },
  { x: 0.24, y: 0.1, z: -0.07, s: 0.88, ivory: false },
  { x: 0.04, y: -0.16, z: 0.11, s: 0.78, ivory: true },
];

function createMarbleUrnGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.28, 0.08),
    new THREE.Vector2(0.14, 0.18),
    new THREE.Vector2(0.18, 0.34),
    new THREE.Vector2(0.4, 0.56),
    new THREE.Vector2(0.46, 0.74),
    new THREE.Vector2(0.49, 0.8),
    new THREE.Vector2(0.38, 0.8),
    new THREE.Vector2(0, 0.72),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

function createGardenFountainGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(1.48, 0),
    new THREE.Vector2(1.42, 0.16),
    new THREE.Vector2(1.32, 0.34),
    new THREE.Vector2(1.22, 0.34),
    new THREE.Vector2(1.16, 0.2),
    new THREE.Vector2(0.42, 0.2),
    new THREE.Vector2(0.32, 0.48),
    new THREE.Vector2(0.26, 0.84),
    new THREE.Vector2(0.76, 0.96),
    new THREE.Vector2(0.78, 1.06),
    new THREE.Vector2(0.68, 1.08),
    new THREE.Vector2(0.18, 1.02),
    new THREE.Vector2(0.14, 1.46),
    new THREE.Vector2(0.34, 1.56),
    new THREE.Vector2(0.3, 1.64),
    new THREE.Vector2(0.08, 1.72),
    new THREE.Vector2(0.0, 1.92),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.computeVertexNormals();
  return geo;
}

export function createRoseGardenZone(
  mats: LuxuryMaterialLibrary,
  textures: ProceduralTexturePack,
  quality: QualitySettings
): RoseGardenZone {
  const disposables = new Set<Disposable>();
  const track = (...items: Disposable[]) => items.forEach((d) => disposables.add(d));
  const root = new THREE.Group();

  // 1. Sculpted Limestone Planter Beds, Dark Garden Soil & Instanced Botanical Shrubbery
  const planterBaseGeo = new THREE.BoxGeometry(3.1, 0.24, 9.6);
  const planterTrimGeo = new THREE.BoxGeometry(3.22, 0.05, 9.72);
  const soilBedGeo = new THREE.BoxGeometry(2.76, 0.06, 9.2);
  const soilMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3B2C26'),
    normalMap: textures.foliageNormalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.92,
    metalness: 0.0,
  });

  // Layered curved botanical rosebush leaf-blade geometry (replaces smooth oval blobs)
  const leafBladeGeo = new THREE.PlaneGeometry(0.46, 0.32, 3, 2);
  const posAttr = leafBladeGeo.attributes.position;
  for (let vi = 0; vi < posAttr.count; vi++) {
    const lx = posAttr.getX(vi);
    const ly = posAttr.getY(vi);
    // Taper tip & arch upward naturally like a real rose leaf sprig
    const taper = Math.max(0.25, 1 - Math.abs(lx) * 1.45);
    posAttr.setY(vi, ly * taper);
    posAttr.setZ(vi, -lx * lx * 0.42 + Math.abs(ly) * 0.16);
  }
  leafBladeGeo.computeVertexNormals();

  const foliageBedMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FFFFFF'),
    normalMap: textures.foliageNormalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.62,
    metalness: 0.02,
    envMapIntensity: 0.58,
    side: THREE.DoubleSide,
  });

  const bedShadowGeo = new THREE.PlaneGeometry(4.4, 10.6);
  const bedShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.36,
  });

  const bedShadowInstanced = new THREE.InstancedMesh(bedShadowGeo, bedShadowMat, 2);
  const curbInstanced = new THREE.InstancedMesh(planterBaseGeo, mats.ivoryPorcelain, 2);
  curbInstanced.receiveShadow = true;
  curbInstanced.castShadow = true;
  const trimInstanced = new THREE.InstancedMesh(planterTrimGeo, mats.champagneGold, 2);
  const soilInstanced = new THREE.InstancedMesh(soilBedGeo, soilMat, 2);

  // 2 sides x 36 bush sites x 3 angled leaf-blade sprigs per bush = 216 rich botanical leaf sprigs
  const shrubSitesPerSide = 36;
  const sprigsPerSite = 3;
  const shrubCount = 2 * shrubSitesPerSide * sprigsPerSite;
  const shrubInstanced = new THREE.InstancedMesh(leafBladeGeo, foliageBedMat, shrubCount);
  shrubInstanced.receiveShadow = true;

  let bedIdx = 0;
  let shrubIdx = 0;
  [-3.65, 3.65].forEach((sideX, sSide) => {
    _dummy.position.set(sideX, 0.012, -1.5);
    _dummy.rotation.set(-Math.PI / 2, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    bedShadowInstanced.setMatrixAt(bedIdx, _dummy.matrix);

    _dummy.position.set(sideX, 0.12, -1.5);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    curbInstanced.setMatrixAt(bedIdx, _dummy.matrix);

    _dummy.position.set(sideX, 0.24, -1.5);
    _dummy.updateMatrix();
    trimInstanced.setMatrixAt(bedIdx, _dummy.matrix);

    _dummy.position.set(sideX, 0.235, -1.5);
    _dummy.updateMatrix();
    soilInstanced.setMatrixAt(bedIdx, _dummy.matrix);

    for (let k = 0; k < shrubSitesPerSide; k++) {
      const zFrac = k / (shrubSitesPerSide - 1);
      const sz = 2.85 - zFrac * 8.7;
      const sx = sideX + ((k % 3) - 1) * 0.68 + Math.sin(k * 2.1 + sSide) * 0.2;
      const syBase = 0.34 + (k % 2) * 0.08;
      const baseScale = 0.82 + ((k * 3) % 5) * 0.12;

      for (let sp = 0; sp < sprigsPerSite; sp++) {
        const yaw = (k * 1.15 + sp * (Math.PI * 2) / sprigsPerSite) % (Math.PI * 2);
        const pitch = -0.52 - sp * 0.18 + Math.sin(k + sp) * 0.14;
        const roll = (sp - 1) * 0.26;
        _dummy.position.set(
          sx + Math.cos(yaw) * 0.16,
          syBase + sp * 0.055,
          sz + Math.sin(yaw) * 0.16
        );
        _dummy.rotation.set(pitch, yaw, roll);
        _dummy.scale.set(
          baseScale * (0.9 + sp * 0.1),
          baseScale * (0.85 + ((k + sp) % 3) * 0.1),
          baseScale
        );
        _dummy.updateMatrix();
        shrubInstanced.setMatrixAt(shrubIdx, _dummy.matrix);

        // Rich forest-to-sage rosebush greens (#3D5B42 -> #5F7E5B)
        const shadeMix = ((k + sp) % 5) / 4;
        _tintColor.set('#3D5B42').lerp(new THREE.Color('#5F7E5B'), shadeMix);
        shrubInstanced.setColorAt(shrubIdx, _tintColor);
        shrubIdx++;
      }
    }

    bedIdx++;
  });

  if (shrubInstanced.instanceColor) shrubInstanced.instanceColor.needsUpdate = true;

  [bedShadowInstanced, curbInstanced, trimInstanced, soilInstanced, shrubInstanced].forEach(
    (mesh) => {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      root.add(mesh);
      disposables.add(mesh);
    }
  );
  track(
    planterBaseGeo,
    planterTrimGeo,
    soilBedGeo,
    soilMat,
    leafBladeGeo,
    foliageBedMat,
    bedShadowGeo,
    bedShadowMat
  );

  // 2. Sculpted Classical Marble Urns & Warm Golden Garden Lantern Posts
  const urnGeo = createMarbleUrnGeometry();
  const urnInstanced = new THREE.InstancedMesh(urnGeo, mats.ivoryPorcelain, 4);
  urnInstanced.castShadow = true;

  const postGeo = new THREE.CylinderGeometry(0.032, 0.048, 1.48, 10);
  postGeo.translate(0, 0.74, 0);
  const lanternCageGeo = new THREE.CylinderGeometry(0.14, 0.11, 0.26, 6);
  const lanternGlowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFE8B6'),
    transparent: true,
    opacity: 0.92,
  });
  const lanternPositions = [
    { x: -1.75, z: 3.4 },
    { x: 1.75, z: 3.4 },
    { x: -1.85, z: -1.2 },
    { x: 1.85, z: -1.2 },
    { x: -1.75, z: -5.4 },
    { x: 1.75, z: -5.4 },
  ];
  const postInstanced = new THREE.InstancedMesh(
    postGeo,
    mats.champagneGold,
    lanternPositions.length
  );
  const globeInstanced = new THREE.InstancedMesh(
    lanternCageGeo,
    lanternGlowMat,
    lanternPositions.length
  );
  const lanternHaloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: new THREE.Color('#FFD98F'),
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  [
    { x: -3.2, z: 3.7 },
    { x: 3.2, z: 3.7 },
    { x: -3.2, z: -6.4 },
    { x: 3.2, z: -6.4 },
  ].forEach((u, idx) => {
    _dummy.position.set(u.x, 0.0, u.z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1.05);
    _dummy.updateMatrix();
    urnInstanced.setMatrixAt(idx, _dummy.matrix);
  });

  lanternPositions.forEach((lp, idx) => {
    _dummy.position.set(lp.x, 0, lp.z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    postInstanced.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(lp.x, 1.56, lp.z);
    _dummy.updateMatrix();
    globeInstanced.setMatrixAt(idx, _dummy.matrix);

    const sp = new THREE.Sprite(lanternHaloMat);
    sp.position.set(lp.x, 1.58, lp.z);
    sp.scale.set(1.5, 1.5, 1);
    root.add(sp);
  });

  [urnInstanced, postInstanced, globeInstanced].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    root.add(mesh);
    disposables.add(mesh);
  });
  track(urnGeo, postGeo, lanternCageGeo, lanternGlowMat, lanternHaloMat);

  // 3. Winding Pearl Stepping Stones & Double Champagne-Gold Walkway Borders
  const pathPointsL: THREE.Vector3[] = [];
  const pathPointsR: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const z = 5.8 - t * 13.8;
    const waveX = Math.sin(t * Math.PI * 1.35) * 0.58;
    pathPointsL.push(new THREE.Vector3(waveX - 1.28, 0.04, z));
    pathPointsR.push(new THREE.Vector3(waveX + 1.28, 0.04, z));
  }

  const railCurveL = new THREE.CatmullRomCurve3(pathPointsL);
  const railCurveR = new THREE.CatmullRomCurve3(pathPointsR);
  const railGeoL = new THREE.TubeGeometry(railCurveL, 32, 0.042, 8, false);
  const railGeoR = new THREE.TubeGeometry(railCurveR, 32, 0.042, 8, false);
  root.add(new THREE.Mesh(railGeoL, mats.champagneGold));
  root.add(new THREE.Mesh(railGeoR, mats.champagneGold));
  track(railGeoL, railGeoR);

  const stepGeo = new THREE.CylinderGeometry(0.68, 0.74, 0.07, 28);
  const stepRimGeo = new THREE.TorusGeometry(0.7, 0.022, 8, 32);
  stepRimGeo.rotateX(Math.PI / 2);

  const stepInstanced = new THREE.InstancedMesh(stepGeo, mats.ivoryPorcelain, 8);
  stepInstanced.receiveShadow = true;
  const stepRimInstanced = new THREE.InstancedMesh(stepRimGeo, mats.champagneGold, 8);

  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8;
    const z = 5.4 - t * 12.8;
    const x = Math.sin(t * Math.PI * 1.35) * 0.58;

    _dummy.position.set(x, 0.035, z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1.08, 1, 0.92);
    _dummy.updateMatrix();
    stepInstanced.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(x, 0.065, z);
    _dummy.updateMatrix();
    stepRimInstanced.setMatrixAt(i, _dummy.matrix);
  }
  [stepInstanced, stepRimInstanced].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    root.add(mesh);
    disposables.add(mesh);
  });
  track(stepGeo, stepRimGeo);

  // 4. Two Ornate Double-Ribbed Conservatory Gazebo Archways
  const archOuterGeo = new THREE.TorusGeometry(2.68, 0.075, 12, 42, Math.PI);
  const archInnerGeo = new THREE.TorusGeometry(2.38, 0.04, 10, 38, Math.PI);
  const colGeo = new THREE.CylinderGeometry(0.12, 0.16, 1.65, 16);
  const colCapGeo = new THREE.CylinderGeometry(0.2, 0.13, 0.14, 16);
  const shadowGeo = new THREE.PlaneGeometry(1.05, 1.05);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.5,
  });
  const archGlowMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: new THREE.Color('#FFF2DA'),
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const archZPositions = [-4.6, 1.0];
  const archFractions = [0.22, 0.38, 0.5, 0.62, 0.78];

  const archOuterInstanced = new THREE.InstancedMesh(archOuterGeo, mats.champagneGold, 2);
  const archInnerInstanced = new THREE.InstancedMesh(archInnerGeo, mats.ivoryPorcelain, 2);
  const colInstanced = new THREE.InstancedMesh(colGeo, mats.ivoryPorcelain, 4);
  colInstanced.castShadow = true;
  const colCapInstanced = new THREE.InstancedMesh(colCapGeo, mats.champagneGold, 4);
  const colShadowInstanced = new THREE.InstancedMesh(shadowGeo, shadowMat, 4);

  let colIdx = 0;
  archZPositions.forEach((zPos, aIdx) => {
    _dummy.position.set(0, 1.62, zPos);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    archOuterInstanced.setMatrixAt(aIdx, _dummy.matrix);
    archInnerInstanced.setMatrixAt(aIdx, _dummy.matrix);

    [-2.54, 2.54].forEach((xSide) => {
      _dummy.position.set(xSide, 0.82, zPos);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      colInstanced.setMatrixAt(colIdx, _dummy.matrix);

      _dummy.position.set(xSide, 1.64, zPos);
      _dummy.updateMatrix();
      colCapInstanced.setMatrixAt(colIdx, _dummy.matrix);

      _dummy.position.set(xSide, 0.015, zPos);
      _dummy.rotation.set(-Math.PI / 2, 0, 0);
      _dummy.updateMatrix();
      colShadowInstanced.setMatrixAt(colIdx, _dummy.matrix);

      colIdx++;
    });

    const crestGlow = new THREE.Sprite(archGlowMat);
    crestGlow.position.set(0, 4.3, zPos);
    crestGlow.scale.set(3.4, 3.4, 1);
    root.add(crestGlow);
  });

  [
    archOuterInstanced,
    archInnerInstanced,
    colInstanced,
    colCapInstanced,
    colShadowInstanced,
  ].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    root.add(mesh);
    disposables.add(mesh);
  });
  track(
    archOuterGeo,
    archInnerGeo,
    colGeo,
    colCapGeo,
    shadowGeo,
    shadowMat,
    archGlowMat
  );

  // 5. Lush Multi-Petal English Rose Bushes & Cascading Archway Garlands (InstancedMesh)
  const roseCount = quality.roseCount;
  let ivoryRoseCount = 0;
  let pinkRoseCount = 0;
  for (let i = 0; i < roseCount; i++) {
    if (i % 3 === 0) ivoryRoseCount++;
    else pinkRoseCount++;
  }

  const petalsPerRose = 16;
  const clusterCount = archZPositions.length * archFractions.length; // 10
  const climbingBloomsPerCluster = CLIMBING_OFFSETS.length; // 4
  const petalsPerClimbRose = 5;

  const stemGeo = new THREE.CylinderGeometry(0.022, 0.032, 0.72, 7);
  stemGeo.translate(0, 0.36, 0);
  const leafGeo = new THREE.SphereGeometry(0.155, 9, 7);
  leafGeo.scale(1.45, 0.14, 0.65);
  const petalGeo = new THREE.SphereGeometry(0.175, 9, 8, 0, Math.PI * 0.9, 0, Math.PI * 0.65);
  const centerGeo = new THREE.SphereGeometry(0.048, 8, 7);

  const totalLeafInstances = roseCount * 2 + clusterCount * climbingBloomsPerCluster;
  const totalClimbPink = clusterCount * 2 * petalsPerClimbRose;
  const totalClimbIvory = clusterCount * 2 * petalsPerClimbRose;

  const stemInstanced = new THREE.InstancedMesh(stemGeo, mats.leafSage, roseCount);
  const leafInstanced = new THREE.InstancedMesh(leafGeo, mats.leafSage, totalLeafInstances);
  const centerInstanced = new THREE.InstancedMesh(centerGeo, mats.champagneGold, roseCount);
  const pinkPetalInstanced = new THREE.InstancedMesh(
    petalGeo,
    mats.rosePetalPink,
    Math.max(1, pinkRoseCount * petalsPerRose)
  );
  const ivoryPetalInstanced = new THREE.InstancedMesh(
    petalGeo,
    mats.rosePetalIvory,
    Math.max(1, ivoryRoseCount * petalsPerRose)
  );
  const climbPinkInstanced = new THREE.InstancedMesh(
    petalGeo,
    mats.rosePetalPink,
    totalClimbPink
  );
  const climbIvoryInstanced = new THREE.InstancedMesh(
    petalGeo,
    mats.rosePetalIvory,
    totalClimbIvory
  );

  const rosePivot = new THREE.Object3D();
  const roseHead = new THREE.Object3D();
  const childObj = new THREE.Object3D();
  roseHead.position.y = 0.72;
  rosePivot.add(roseHead);
  roseHead.add(childObj);

  let leafIdx = 0;
  let pinkPetalIdx = 0;
  let ivoryPetalIdx = 0;

  for (let i = 0; i < roseCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const row = Math.floor(i / 2);
    const t = row / Math.max(1, roseCount / 2 - 1);
    const z = 4.9 - t * 11.4;
    const waveX = Math.sin(t * Math.PI * 1.35) * 0.58;
    const x = waveX + side * (2.25 + (i % 3) * 0.58);
    const scale = 0.92 + (i % 4) * 0.14;
    const rotY = (i * 1.35) % (Math.PI * 2);
    const isIvory = i % 3 === 0;

    rosePivot.position.set(x, 0.28, z);
    rosePivot.rotation.set(0, rotY, 0);
    rosePivot.scale.setScalar(scale);
    rosePivot.updateMatrixWorld(true);

    stemInstanced.setMatrixAt(i, rosePivot.matrixWorld);

    [-1, 1].forEach((dir, idx) => {
      _dummy.position.set(dir * 0.14, 0.3 + idx * 0.14, 0);
      _dummy.rotation.set(0, 0, dir * 0.48);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      _dummy.matrixWorld.multiplyMatrices(rosePivot.matrixWorld, _dummy.matrix);
      leafInstanced.setMatrixAt(leafIdx++, _dummy.matrixWorld);
    });

    childObj.position.set(0, 0.11, 0);
    childObj.rotation.set(0, 0, 0);
    childObj.scale.setScalar(1);
    childObj.updateMatrix();
    childObj.matrixWorld.multiplyMatrices(roseHead.matrixWorld, childObj.matrix);
    centerInstanced.setMatrixAt(i, childObj.matrixWorld);

    _tintColor.setHex(0xffffff).offsetHSL(0, 0, ((i % 5) - 2) * 0.014);
    for (let rIdx = 0; rIdx < ROSE_PETAL_RINGS.length; rIdx++) {
      const ring = ROSE_PETAL_RINGS[rIdx];
      for (let p = 0; p < ring.count; p++) {
        const angle = (p / ring.count) * Math.PI * 2 + rIdx * 0.55;
        childObj.position.set(
          Math.cos(angle) * ring.radius,
          ring.y,
          Math.sin(angle) * ring.radius
        );
        childObj.rotation.set(ring.tilt, -angle + Math.PI / 2, 0, 'YXZ');
        childObj.scale.setScalar(ring.scale);
        childObj.updateMatrix();
        childObj.matrixWorld.multiplyMatrices(roseHead.matrixWorld, childObj.matrix);

        if (isIvory) {
          ivoryPetalInstanced.setMatrixAt(ivoryPetalIdx, childObj.matrixWorld);
          ivoryPetalInstanced.setColorAt(ivoryPetalIdx, _tintColor);
          ivoryPetalIdx++;
        } else {
          pinkPetalInstanced.setMatrixAt(pinkPetalIdx, childObj.matrixWorld);
          pinkPetalInstanced.setColorAt(pinkPetalIdx, _tintColor);
          pinkPetalIdx++;
        }
      }
    }
  }

  let cPinkIdx = 0;
  let cIvoryIdx = 0;
  archZPositions.forEach((zPos) => {
    archFractions.forEach((frac) => {
      const a = frac * Math.PI;
      rosePivot.position.set(Math.cos(a) * 2.55, 1.62 + Math.sin(a) * 2.55, zPos);
      rosePivot.rotation.set(0, 0, 0);
      rosePivot.scale.setScalar(0.9);
      rosePivot.updateMatrixWorld(true);

      CLIMBING_OFFSETS.forEach((o, idx) => {
        // Sculpted 5-petal 3D arch rose instead of spherical blobs
        for (let p = 0; p < petalsPerClimbRose; p++) {
          const pAngle = (p / petalsPerClimbRose) * Math.PI * 2 + idx * 0.5;
          _dummy.position.set(
            o.x + Math.cos(pAngle) * 0.085 * o.s,
            o.y + 0.02,
            o.z + Math.sin(pAngle) * 0.085 * o.s
          );
          _dummy.rotation.set(0.72, -pAngle + Math.PI / 2, 0, 'YXZ');
          _dummy.scale.setScalar(o.s * 0.85);
          _dummy.updateMatrix();
          _dummy.matrixWorld.multiplyMatrices(rosePivot.matrixWorld, _dummy.matrix);
          if (o.ivory) {
            climbIvoryInstanced.setMatrixAt(cIvoryIdx++, _dummy.matrixWorld);
          } else {
            climbPinkInstanced.setMatrixAt(cPinkIdx++, _dummy.matrixWorld);
          }
        }

        _dummy.position.set(o.x * 1.2, o.y - 0.1, o.z - 0.08);
        _dummy.rotation.set(0, 0, idx % 2 === 0 ? 0.45 : -0.45);
        _dummy.scale.setScalar(0.95);
        _dummy.updateMatrix();
        _dummy.matrixWorld.multiplyMatrices(rosePivot.matrixWorld, _dummy.matrix);
        leafInstanced.setMatrixAt(leafIdx++, _dummy.matrixWorld);
      });
    });
  });

  [
    stemInstanced,
    leafInstanced,
    centerInstanced,
    pinkPetalInstanced,
    ivoryPetalInstanced,
    climbPinkInstanced,
    climbIvoryInstanced,
  ].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    root.add(mesh);
    disposables.add(mesh);
  });
  track(stemGeo, leafGeo, petalGeo, centerGeo);

  // 6. Delicate Gold-Veined Blush Butterflies (fast MeshStandardMaterial)
  const wingMat = new THREE.MeshStandardMaterial({
    map: textures.butterflyWingMap,
    emissive: new THREE.Color('#42252C'),
    emissiveIntensity: 0.16,
    transparent: true,
    alphaTest: 0.05,
    roughness: 0.28,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const bfBodyGeo = new THREE.CapsuleGeometry(0.015, 0.14, 4, 8);
  bfBodyGeo.rotateX(Math.PI / 2);
  const bfWingGeo = new THREE.PlaneGeometry(0.32, 0.34);
  bfWingGeo.translate(0.16, 0, 0);
  track(wingMat, bfBodyGeo, bfWingGeo);

  const butterflies: ButterflyRig[] = [];
  const bfCount = quality.butterflyCount;
  for (let i = 0; i < bfCount; i++) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(bfBodyGeo, mats.champagneGold);
    group.add(body);

    const leftWing = new THREE.Group();
    const leftMesh = new THREE.Mesh(bfWingGeo, wingMat);
    leftMesh.rotation.x = -Math.PI / 2;
    leftWing.add(leftMesh);
    group.add(leftWing);

    const rightWing = new THREE.Group();
    const rightMesh = new THREE.Mesh(bfWingGeo, wingMat);
    rightMesh.rotation.x = -Math.PI / 2;
    rightMesh.scale.x = -1;
    rightWing.add(rightMesh);
    group.add(rightWing);

    const basePos = new THREE.Vector3(
      (i % 2 === 0 ? -1 : 1) * (0.95 + (i % 3) * 0.65),
      1.48 + (i % 3) * 0.38,
      3.4 - i * 1.85
    );
    group.position.copy(basePos);
    group.scale.setScalar(0.95 + (i % 2) * 0.18);
    root.add(group);
    butterflies.push({
      group,
      leftWing,
      rightWing,
      basePos,
      phase: i * 1.2,
      speed: 0.68 + (i % 3) * 0.18,
      radius: 0.5 + (i % 2) * 0.28,
    });
  }

  // 7. Special Centerpiece: Tiered Ivory-Marble Rose Fountain Gazebo & Fairy-Light Garlands
  const fountainZ = -6.0;
  const fountainGeo = createGardenFountainGeometry();
  const fountainMesh = new THREE.Mesh(fountainGeo, mats.ivoryPorcelain);
  fountainMesh.position.set(0, 0.02, fountainZ);
  fountainMesh.castShadow = true;
  fountainMesh.receiveShadow = true;
  root.add(fountainMesh);

  const fWaterGeo = new THREE.CircleGeometry(1.2, 32);
  fWaterGeo.rotateX(-Math.PI / 2);
  const fWaterMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#B89EAD'),
    normalMap: textures.waterRippleNormalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.05,
    metalness: 0.44,
    envMapIntensity: 1.25,
  });
  const fWaterMesh = new THREE.Mesh(fWaterGeo, fWaterMat);
  fWaterMesh.position.set(0, 0.25, fountainZ);
  root.add(fWaterMesh);

  const fGoldRimGeo = new THREE.TorusGeometry(1.36, 0.032, 8, 40);
  fGoldRimGeo.rotateX(Math.PI / 2);
  const fGoldRim = new THREE.Mesh(fGoldRimGeo, mats.champagneGold);
  fGoldRim.position.set(0, 0.34, fountainZ);
  root.add(fGoldRim);

  const fCrownGeo = new THREE.SphereGeometry(0.11, 12, 10);
  const fCrown = new THREE.Mesh(fCrownGeo, mats.champagneGold);
  fCrown.position.set(0, 1.98, fountainZ);
  root.add(fCrown);

  // Glistening arcing fountain water droplets (InstancedMesh)
  const dropCount = 24;
  const dropGeo = new THREE.SphereGeometry(0.032, 6, 5);
  const dropMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFF8F2'),
    transparent: true,
    opacity: 0.85,
  });
  const dropInstanced = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  dropInstanced.frustumCulled = false;
  root.add(dropInstanced);

  // Twinkling warm golden fairy lights strung along both conservatory arches + overhead festoons
  const bulbPerArch = 11;
  const festoonCount = 3;
  const bulbsPerFestoon = 9;
  const bulbGeo = new THREE.SphereGeometry(0.042, 7, 6);
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FFE5A3') });
  const bulbInstanced = new THREE.InstancedMesh(
    bulbGeo,
    bulbMat,
    archZPositions.length * bulbPerArch + festoonCount * bulbsPerFestoon
  );
  let bIdx = 0;
  archZPositions.forEach((zPos) => {
    for (let i = 0; i < bulbPerArch; i++) {
      const frac = 0.12 + (i / (bulbPerArch - 1)) * 0.76;
      const a = frac * Math.PI;
      const sag = Math.sin((i % 2) * Math.PI * 0.5) * 0.08;
      _dummy.position.set(
        Math.cos(a) * 2.48,
        1.56 + Math.sin(a) * 2.48 - sag,
        zPos + 0.06
      );
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      bulbInstanced.setMatrixAt(bIdx++, _dummy.matrix);
    }
  });

  // Overhead golden fairy-light festoon cables spanning between the two conservatory archways
  const festoonAngles = [Math.PI * 0.28, Math.PI * 0.5, Math.PI * 0.72];
  festoonAngles.forEach((ang) => {
    const fx = Math.cos(ang) * 2.55;
    const fy = 1.62 + Math.sin(ang) * 2.55;
    const cablePts: THREE.Vector3[] = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const fz = THREE.MathUtils.lerp(1.0, -4.6, t);
      const sag = Math.sin(t * Math.PI) * 0.34;
      cablePts.push(new THREE.Vector3(fx, fy - sag, fz));
    }
    const cableCurve = new THREE.CatmullRomCurve3(cablePts);
    const cableGeo = new THREE.TubeGeometry(cableCurve, 20, 0.012, 6, false);
    const cableMesh = new THREE.Mesh(cableGeo, mats.champagneGold);
    root.add(cableMesh);
    track(cableGeo);

    for (let bi = 1; bi <= bulbsPerFestoon; bi++) {
      const bt = bi / (bulbsPerFestoon + 1);
      const pos = cableCurve.getPointAt(bt);
      _dummy.position.set(pos.x, pos.y - 0.035, pos.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(0.95);
      _dummy.updateMatrix();
      bulbInstanced.setMatrixAt(bIdx++, _dummy.matrix);
    }
  });

  bulbInstanced.instanceMatrix.needsUpdate = true;
  bulbInstanced.computeBoundingSphere();
  root.add(bulbInstanced);

  // Classical Curved Ivory-Marble Conservatory Balustrade & Garden Benches behind the fountain (z = -8.4)
  const balRadius = 6.2;
  const balCenterZ = -2.6;
  const balPlinthGeo = new THREE.TorusGeometry(balRadius, 0.16, 10, 40, Math.PI * 0.62);
  balPlinthGeo.rotateX(-Math.PI / 2);
  balPlinthGeo.rotateY(Math.PI * 0.19);
  const balPlinth = new THREE.Mesh(balPlinthGeo, mats.ivoryPorcelain);
  balPlinth.position.set(0, 0.12, balCenterZ);
  balPlinth.receiveShadow = true;
  root.add(balPlinth);

  const balRailGeo = new THREE.TorusGeometry(balRadius, 0.11, 10, 40, Math.PI * 0.62);
  balRailGeo.rotateX(-Math.PI / 2);
  balRailGeo.rotateY(Math.PI * 0.19);
  const balRail = new THREE.Mesh(balRailGeo, mats.ivoryPorcelain);
  balRail.position.set(0, 1.04, balCenterZ);
  balRail.castShadow = true;
  root.add(balRail);

  const balGoldTrimGeo = new THREE.TorusGeometry(balRadius - 0.08, 0.024, 8, 40, Math.PI * 0.62);
  balGoldTrimGeo.rotateX(-Math.PI / 2);
  balGoldTrimGeo.rotateY(Math.PI * 0.19);
  const balGoldTrim = new THREE.Mesh(balGoldTrimGeo, mats.champagneGold);
  balGoldTrim.position.set(0, 1.12, balCenterZ);
  root.add(balGoldTrim);

  const balusterCount = 15;
  const balusterGeo = new THREE.CylinderGeometry(0.065, 0.095, 0.86, 12);
  const balusterInst = new THREE.InstancedMesh(balusterGeo, mats.ivoryPorcelain, balusterCount);
  balusterInst.castShadow = true;
  for (let i = 0; i < balusterCount; i++) {
    const ang = Math.PI * 0.19 + (i / (balusterCount - 1)) * Math.PI * 0.62;
    const bx = Math.cos(ang) * balRadius;
    const bz = balCenterZ - Math.sin(ang) * balRadius;
    _dummy.position.set(bx, 0.58, bz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    balusterInst.setMatrixAt(i, _dummy.matrix);
  }
  balusterInst.instanceMatrix.needsUpdate = true;
  balusterInst.computeBoundingSphere();
  root.add(balusterInst);

  // Two carved marble garden benches flanking the fountain vista
  const benchSeatGeo = new THREE.BoxGeometry(1.75, 0.11, 0.52);
  const benchLegGeo = new THREE.BoxGeometry(0.14, 0.42, 0.46);
  const benchSeatInst = new THREE.InstancedMesh(benchSeatGeo, mats.ivoryPorcelain, 2);
  const benchLegInst = new THREE.InstancedMesh(benchLegGeo, mats.ivoryPorcelain, 4);
  benchSeatInst.castShadow = true;
  benchSeatInst.receiveShadow = true;
  [
    { x: -3.4, z: -7.1, ry: 0.48 },
    { x: 3.4, z: -7.1, ry: -0.48 },
  ].forEach((b, idx) => {
    _dummy.position.set(b.x, 0.44, b.z);
    _dummy.rotation.set(0, b.ry, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    benchSeatInst.setMatrixAt(idx, _dummy.matrix);

    [-0.68, 0.68].forEach((lx, lIdx) => {
      _dummy.position.set(
        b.x + Math.cos(-b.ry) * lx,
        0.21,
        b.z + Math.sin(-b.ry) * lx
      );
      _dummy.rotation.set(0, b.ry, 0);
      _dummy.updateMatrix();
      benchLegInst.setMatrixAt(idx * 2 + lIdx, _dummy.matrix);
    });
  });
  benchSeatInst.instanceMatrix.needsUpdate = true;
  benchLegInst.instanceMatrix.needsUpdate = true;
  benchSeatInst.computeBoundingSphere();
  benchLegInst.computeBoundingSphere();
  root.add(benchSeatInst, benchLegInst);

  track(
    balPlinthGeo,
    balRailGeo,
    balGoldTrimGeo,
    balusterGeo,
    balusterInst,
    benchSeatGeo,
    benchLegGeo,
    benchSeatInst,
    benchLegInst
  );

  // Garden Golden Fireflies floating peacefully over the rose beds
  const fireflyCount = 34;
  const ffGeo = new THREE.BufferGeometry();
  const ffPos = new Float32Array(fireflyCount * 3);
  const ffBases: Array<{ x: number; y: number; z: number; phase: number }> = [];
  for (let i = 0; i < fireflyCount; i++) {
    const x = (Math.random() - 0.5) * 7.6;
    const y = 0.65 + Math.random() * 2.6;
    const z = 4.2 - Math.random() * 11.2;
    ffPos[i * 3] = x;
    ffPos[i * 3 + 1] = y;
    ffPos[i * 3 + 2] = z;
    ffBases.push({ x, y, z, phase: i * 0.7 });
  }
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({
    size: 0.16,
    map: textures.sparkleSprite,
    color: new THREE.Color('#FFE094'),
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  root.add(fireflies);

  // Interactive Swirling Rose-Petal Breeze with 3D Wind Turbulence & Obstacle Collisions
  const swirlCount = 46;
  const swirlGeo = new THREE.PlaneGeometry(0.18, 0.22);
  const swirlMat = new THREE.MeshBasicMaterial({
    map: textures.petalTexture,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const swirlMesh = new THREE.InstancedMesh(swirlGeo, swirlMat, swirlCount);
  swirlMesh.visible = false;
  swirlMesh.frustumCulled = false;
  root.add(swirlMesh);

  interface SwirlPetalState {
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    rot: THREE.Euler;
    rotVel: THREE.Vector3;
    phase: number;
    mass: number;
    scale: number;
  }

  const swirlStates: SwirlPetalState[] = Array.from({ length: swirlCount }, (_, i) => ({
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    rot: new THREE.Euler(),
    rotVel: new THREE.Vector3(),
    phase: i * 0.73,
    mass: 0.75 + (i % 5) * 0.14,
    scale: 0.8 + (i % 4) * 0.14,
  }));
  let swirlTimer = -1;

  // Raycast hit proxy on centerpiece fountain
  const fHitGeo = new THREE.CylinderGeometry(1.5, 1.5, 2.2, 10);
  const fHitMat = new THREE.MeshBasicMaterial({ visible: false });
  const fHitTarget = new THREE.Mesh(fHitGeo, fHitMat);
  fHitTarget.position.set(0, 1.1, fountainZ);
  fHitTarget.layers.enable(1);
  fHitTarget.userData = { interactiveType: 'gardenFountain', interactiveId: 'fountain' };
  root.add(fHitTarget);
  const hitTargets = [fHitTarget];

  track(
    fountainGeo,
    fWaterGeo,
    fWaterMat,
    fGoldRimGeo,
    fCrownGeo,
    dropGeo,
    dropMat,
    dropInstanced,
    bulbGeo,
    bulbMat,
    bulbInstanced,
    ffGeo,
    ffMat,
    swirlGeo,
    swirlMat,
    swirlMesh,
    fHitGeo,
    fHitMat
  );

  const triggerGardenBloom = () => {
    swirlTimer = 0;
    swirlMesh.visible = true;
    for (let i = 0; i < swirlCount; i++) {
      const s = swirlStates[i];
      const ang = (i / swirlCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const rad = 1.55 + (i % 4) * 0.42 + Math.random() * 0.3;
      const startY = 0.5 + (i % 6) * 0.34 + Math.random() * 0.25;
      s.pos.set(Math.cos(ang) * rad, startY, fountainZ + Math.sin(ang) * rad);
      const tangSpeed = 2.6 + Math.random() * 1.4;
      s.vel.set(
        -Math.sin(ang) * tangSpeed + (Math.random() - 0.5) * 0.8,
        1.1 + Math.random() * 1.6,
        Math.cos(ang) * tangSpeed + 0.9 + Math.random() * 0.7
      );
      s.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      s.rotVel.set(
        (Math.random() - 0.5) * 4.5,
        (Math.random() - 0.5) * 4.0,
        (Math.random() - 0.5) * 4.2
      );
    }
  };

  const update = (elapsed: number, delta = 0.016) => {
    const dt = Math.min(delta, 0.05);
    const boost = swirlTimer >= 0 ? 1.55 : 1.0;

    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      const t = elapsed * b.speed * boost + b.phase;
      b.group.position.x = b.basePos.x + Math.sin(t) * b.radius;
      b.group.position.y = b.basePos.y + Math.sin(t * 1.6) * 0.24;
      b.group.position.z = b.basePos.z + Math.cos(t * 0.85) * b.radius * 0.65;
      b.group.rotation.y = Math.atan2(Math.cos(t), -Math.sin(t * 0.85));

      const flap = Math.sin(elapsed * 10 * boost + b.phase) * 0.72;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // Subtle shimmering ripples across fountain basin
    textures.waterRippleNormalMap.offset.set(
      Math.sin(elapsed * 0.22) * 0.06,
      elapsed * 0.035
    );

    // Fountain arcing water droplets
    for (let i = 0; i < dropCount; i++) {
      const stream = i % 6;
      const streamAngle = (stream / 6) * Math.PI * 2;
      const cycle = (elapsed * 0.9 + (i / dropCount) * 1.5) % 1;
      const r = 0.08 + cycle * 0.96;
      const y = 1.94 + Math.sin(cycle * Math.PI) * 0.58 - cycle * 1.65;
      _dummy.position.set(
        Math.cos(streamAngle) * r,
        Math.max(0.26, y),
        fountainZ + Math.sin(streamAngle) * r
      );
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1 - cycle * 0.35);
      _dummy.updateMatrix();
      dropInstanced.setMatrixAt(i, _dummy.matrix);
    }
    dropInstanced.instanceMatrix.needsUpdate = true;

    // Fireflies drifting with garden wind turbulence
    const ffAttr = ffGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < fireflyCount; i++) {
      const b = ffBases[i];
      sampleWindTurbulence(b.x, b.y, b.z, elapsed, _windVec, 0.35);
      ffAttr.setXYZ(
        i,
        b.x + Math.sin(elapsed * 0.65 + b.phase) * 0.24 + _windVec.x * 0.4,
        b.y + Math.sin(elapsed * 0.9 + b.phase * 1.3) * 0.18 + _windVec.y * 0.3,
        b.z + Math.cos(elapsed * 0.55 + b.phase) * 0.22 + _windVec.z * 0.4
      );
    }
    ffAttr.needsUpdate = true;

    // Interactive Swirling Petal Breeze with Aerodynamic Drag, Wind Turbulence & 3D Collisions
    if (swirlTimer >= 0) {
      swirlTimer += dt;
      const duration = 5.0;
      const p = swirlTimer / duration;
      if (p >= 1) {
        swirlTimer = -1;
        swirlMesh.visible = false;
        swirlMat.opacity = 0;
      } else {
        const fadeIn = Math.min(1, swirlTimer * 4.0);
        const fadeOut = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
        swirlMat.opacity = fadeIn * fadeOut * 0.92;

        const swirlForceStrength = Math.max(0, 1 - p * 1.15);
        const drag = Math.exp(-1.55 * dt);

        for (let i = 0; i < swirlCount; i++) {
          const s = swirlStates[i];
          sampleWindTurbulence(s.pos.x, s.pos.y, s.pos.z, elapsed, _windVec, 2.3);

          // Early vortex swirl around the fountain axis slowly yielding to natural garden breeze
          if (swirlForceStrength > 0.02) {
            const dx = s.pos.x;
            const dz = s.pos.z - fountainZ;
            const rad = Math.hypot(dx, dz) + 0.001;
            const tx = -dz / rad;
            const tz = dx / rad;
            const vortexAcc = swirlForceStrength * 3.8;
            s.vel.x += (tx * vortexAcc + (dx / rad) * swirlForceStrength * 0.9) * dt;
            s.vel.z += (tz * vortexAcc + 1.35 * swirlForceStrength) * dt;
            s.vel.y += swirlForceStrength * 1.45 * dt;
          }

          // Turbulence + gentle gravity + aerodynamic flutter lift
          const tiltLift = 0.35 + 0.55 * Math.abs(Math.cos(s.rot.x));
          const gravity = -1.65 * s.mass + tiltLift * 0.72;
          s.vel.x += _windVec.x * dt;
          s.vel.y += (gravity + _windVec.y * 1.25) * dt;
          s.vel.z += _windVec.z * dt;

          s.vel.multiplyScalar(drag);
          s.pos.addScaledVector(s.vel, dt);

          // 3D Collisions against Fountain tiers, Raised Rose Planter Beds, Gazebo Columns & Marble Floor
          collideCylinder(s.pos, s.vel, 0, fountainZ, 1.54, 0, 0.38, 0.32, 0.85);
          collideCylinder(s.pos, s.vel, 0, fountainZ, 0.82, 0.38, 1.12, 0.32, 0.85);
          collideCylinder(s.pos, s.vel, 0, fountainZ, 0.42, 1.12, 1.98, 0.32, 0.85);

          // Left & right raised limestone rose planter beds
          collideBox(s.pos, s.vel, -5.25, -2.05, 0, 0.52, -6.35, 3.35, 0.25, 0.82);
          collideBox(s.pos, s.vel, 2.05, 5.25, 0, 0.52, -6.35, 3.35, 0.25, 0.82);

          // Four gazebo archway marble columns
          collideCylinder(s.pos, s.vel, -2.54, 1.0, 0.24, 0, 1.72, 0.35, 0.9);
          collideCylinder(s.pos, s.vel, 2.54, 1.0, 0.24, 0, 1.72, 0.35, 0.9);
          collideCylinder(s.pos, s.vel, -2.54, -4.6, 0.24, 0, 1.72, 0.35, 0.9);
          collideCylinder(s.pos, s.vel, 2.54, -4.6, 0.24, 0, 1.72, 0.35, 0.9);

          const onFloor = collideFloor(s.pos, s.vel, 0.04, 0.24, 0.82);
          if (onFloor) {
            s.rotVel.multiplyScalar(0.86);
            s.rot.x = THREE.MathUtils.damp(s.rot.x, Math.PI * 0.5, 6, dt);
          } else {
            // Aerodynamic flutter tumble coupled to local wind speed
            const speed = s.vel.length();
            s.rot.x += (s.rotVel.x + Math.sin(elapsed * 4.5 + s.phase) * 0.9) * dt;
            s.rot.y += (s.rotVel.y + speed * 0.45) * dt;
            s.rot.z += (s.rotVel.z + Math.cos(elapsed * 3.8 + s.phase) * 0.7) * dt;
          }

          _dummy.position.copy(s.pos);
          _dummy.rotation.copy(s.rot);
          _dummy.scale.setScalar(s.scale);
          _dummy.updateMatrix();
          swirlMesh.setMatrixAt(i, _dummy.matrix);
        }
        swirlMesh.instanceMatrix.needsUpdate = true;
      }
    }
  };

  return {
    root,
    butterflies,
    hitTargets,
    triggerGardenBloom,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      disposables.clear();
    },
  };
}
