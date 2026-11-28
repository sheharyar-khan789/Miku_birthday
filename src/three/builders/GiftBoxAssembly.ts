import * as THREE from 'three';
import type { LuxuryMaterialLibrary } from '../materials';
import type { ProceduralTexturePack } from '../proceduralTextures';

export interface GiftBoxAssembly {
  root: THREE.Group;
  lidPivot: THREE.Group;
  bowGroup: THREE.Group;
  ribbonStraps: THREE.Mesh[];
  glowSprite: THREE.Sprite;
  glowSpriteMat: THREE.SpriteMaterial;
  lightBeamCone: THREE.Mesh;
  lightBeamMaterial: THREE.MeshBasicMaterial;
  envelopeGroup: THREE.Group;
  envelopeFlapPivot: THREE.Group;
  envelopeCardMesh: THREE.Mesh;
  hitTarget: THREE.Mesh;
  update: (elapsed: number, isOpening: boolean) => void;
  reset: () => void;
  dispose: () => void;
}

interface Disposable {
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _p = new THREE.Vector3();
const _pNext = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _side = new THREE.Vector3();
const _normal = new THREE.Vector3();

function createRoundedBoxGeometry(
  w: number,
  h: number,
  d: number,
  r: number
): THREE.ExtrudeGeometry {
  const hw = w / 2 - r;
  const hd = d / 2 - r;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd - r);
  shape.lineTo(hw, -hd - r);
  shape.quadraticCurveTo(hw + r, -hd - r, hw + r, -hd);
  shape.lineTo(hw + r, hd);
  shape.quadraticCurveTo(hw + r, hd + r, hw, hd + r);
  shape.lineTo(-hw, hd + r);
  shape.quadraticCurveTo(-hw - r, hd + r, -hw - r, hd);
  shape.lineTo(-hw - r, -hd);
  shape.quadraticCurveTo(-hw - r, -hd - r, -hw, -hd - r);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.042,
    bevelSegments: 5,
    curveSegments: 12,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createCouturePlinthGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(2.38, 0),
    new THREE.Vector2(2.32, 0.08),
    new THREE.Vector2(2.05, 0.14),
    new THREE.Vector2(1.96, 0.24),
    new THREE.Vector2(1.88, 0.34),
    new THREE.Vector2(1.94, 0.4),
    new THREE.Vector2(1.84, 0.44),
    new THREE.Vector2(0, 0.43),
  ];
  const geo = new THREE.LatheGeometry(pts, 56);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sweeps a flat, cambered satin ribbon strip along a 3D curve with pinched-pleat ends
 * or flared swallowtail notched ends. Produces an indexed BufferGeometry with UVs + tangents.
 */
function createSweptRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  options: {
    segments: number;
    baseHalfWidth: number;
    thickness: number;
    pinchEnds?: boolean;
    swallowtailNotch?: number;
    pleatStrength?: number;
    twistRoll?: (t: number) => number;
  }
): THREE.BufferGeometry {
  const {
    segments,
    baseHalfWidth,
    thickness,
    pinchEnds = false,
    swallowtailNotch = 0,
    pleatStrength = 0.014,
    twistRoll,
  } = options;

  // Cross-section across ribbon width: 7 samples (s from -1 to +1) on top & bottom = 14 verts per ring
  const widthSteps = 6;
  const ringCount = widthSteps + 1; // 7 across width
  const vertsPerSlice = ringCount * 2; // top + bottom face

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, _p);

    const tNext = Math.min(1, t + 0.004);
    const tPrev = Math.max(0, t - 0.004);
    curve.getPointAt(tNext, _pNext);
    curve.getPointAt(tPrev, _tangent);
    _tangent.subVectors(_pNext, _tangent).normalize();

    // Stabilize frame relative to world Y (or Z fallback when near vertical)
    if (Math.abs(_tangent.y) > 0.94) {
      _side.set(1, 0, 0);
    } else {
      _side.crossVectors(_up, _tangent).normalize();
    }
    _normal.crossVectors(_tangent, _side).normalize();

    if (twistRoll) {
      const roll = twistRoll(t);
      if (Math.abs(roll) > 1e-5) {
        const c = Math.cos(roll);
        const s = Math.sin(roll);
        const sx = _side.x;
        const sy = _side.y;
        const sz = _side.z;
        const nx = _normal.x;
        const ny = _normal.y;
        const nz = _normal.z;
        _side.set(sx * c + nx * s, sy * c + ny * s, sz * c + nz * s).normalize();
        _normal.set(nx * c - sx * s, ny * c - sy * s, nz * c - sz * s).normalize();
      }
    }

    // Width profile: either pinched florist loop or gently flared tail
    let widthScale = 1.0;
    if (pinchEnds) {
      // Smooth bell from tight gathered pleat at t=0/1 (0.18) to lush petal flare at mid (1.0)
      const bell = Math.sin(Math.PI * t);
      widthScale = 0.18 + 0.82 * Math.pow(bell, 0.72);
    } else if (swallowtailNotch > 0) {
      widthScale = 0.36 + 0.64 * Math.pow(t, 0.45);
    }

    const halfW = baseHalfWidth * widthScale;

    for (let face = 0; face < 2; face++) {
      const sign = face === 0 ? 1 : -1;
      for (let j = 0; j < ringCount; j++) {
        const u = j / widthSteps; // 0..1
        const s = u * 2 - 1; // -1..+1

        // Subtle satin camber + center pleat fold + subtle raised woven hem edge
        const camber = (1 - s * s) * thickness * 0.55;
        const hemLip = Math.pow(Math.abs(s), 4) * thickness * 0.25;
        const pleat = pinchEnds
          ? Math.cos(s * Math.PI * 1.5) * pleatStrength * (1 - Math.sin(Math.PI * t) * 0.55)
          : 0;

        // V-notch swallowtail cut inward at the end of tails
        let notchPullback = 0;
        if (swallowtailNotch > 0 && t > 0.72) {
          const endRamp = (t - 0.72) / 0.28;
          notchPullback = (1 - Math.abs(s)) * swallowtailNotch * endRamp;
        }

        const localSide = s * halfW;
        const localNormal = sign * (thickness * 0.5 + camber + hemLip) + pleat;

        const vx =
          _p.x +
          _side.x * localSide +
          _normal.x * localNormal -
          _tangent.x * notchPullback;
        const vy =
          _p.y +
          _side.y * localSide +
          _normal.y * localNormal -
          _tangent.y * notchPullback;
        const vz =
          _p.z +
          _side.z * localSide +
          _normal.z * localNormal -
          _tangent.z * notchPullback;

        positions.push(vx, vy, vz);
        uvs.push(t * 3, u);
      }
    }
  }

  for (let i = 0; i < segments; i++) {
    const rowA = i * vertsPerSlice;
    const rowB = (i + 1) * vertsPerSlice;

    // Top face quads
    for (let j = 0; j < widthSteps; j++) {
      const a = rowA + j;
      const b = rowA + j + 1;
      const c = rowB + j;
      const d = rowB + j + 1;
      indices.push(a, c, b, b, c, d);
    }

    // Bottom face quads (reversed winding)
    const botOffset = ringCount;
    for (let j = 0; j < widthSteps; j++) {
      const a = rowA + botOffset + j;
      const b = rowA + botOffset + j + 1;
      const c = rowB + botOffset + j;
      const d = rowB + botOffset + j + 1;
      indices.push(a, b, c, b, d, c);
    }

    // Left & right woven selvedge edge stitch
    const leftTopA = rowA;
    const leftTopB = rowB;
    const leftBotA = rowA + botOffset;
    const leftBotB = rowB + botOffset;
    indices.push(leftTopA, leftBotA, leftTopB, leftBotA, leftBotB, leftTopB);

    const rightTopA = rowA + widthSteps;
    const rightTopB = rowB + widthSteps;
    const rightBotA = rowA + botOffset + widthSteps;
    const rightBotB = rowB + botOffset + widthSteps;
    indices.push(rightTopA, rightTopB, rightBotA, rightBotA, rightTopB, rightBotB);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeTangents();
  return geo;
}

/**
 * Builds a precision contoured satin strap hugging a rounded box perimeter cleanly.
 */
function createContouredBoxStrapGeometry(
  spanLen: number,
  height: number,
  bandWidth: number,
  bandThickness: number,
  cornerRadius: number,
  axis: 'z' | 'x'
): THREE.BufferGeometry {
  const halfSpan = spanLen / 2;
  const r = cornerRadius;
  const pts: THREE.Vector3[] = [];

  // Bottom-front -> up front face -> bevel curve -> across top -> bevel curve -> down back face
  const yTop = height;
  const yKnee = height - r * 0.45;
  const innerSpan = halfSpan - r * 0.45;

  if (axis === 'z') {
    pts.push(
      new THREE.Vector3(0, 0.02, halfSpan),
      new THREE.Vector3(0, height * 0.5, halfSpan),
      new THREE.Vector3(0, yKnee, halfSpan),
      new THREE.Vector3(0, yTop, innerSpan),
      new THREE.Vector3(0, yTop, 0),
      new THREE.Vector3(0, yTop, -innerSpan),
      new THREE.Vector3(0, yKnee, -halfSpan),
      new THREE.Vector3(0, height * 0.5, -halfSpan),
      new THREE.Vector3(0, 0.02, -halfSpan)
    );
  } else {
    pts.push(
      new THREE.Vector3(halfSpan, 0.02, 0),
      new THREE.Vector3(halfSpan, height * 0.5, 0),
      new THREE.Vector3(halfSpan, yKnee, 0),
      new THREE.Vector3(innerSpan, yTop, 0),
      new THREE.Vector3(0, yTop, 0),
      new THREE.Vector3(-innerSpan, yTop, 0),
      new THREE.Vector3(-halfSpan, yKnee, 0),
      new THREE.Vector3(-halfSpan, height * 0.5, 0),
      new THREE.Vector3(-halfSpan, 0.02, 0)
    );
  }

  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.25);
  return createSweptRibbonGeometry(curve, {
    segments: 44,
    baseHalfWidth: bandWidth / 2,
    thickness: bandThickness,
    pinchEnds: false,
  });
}

export function createGiftBoxAssembly(
  mats: LuxuryMaterialLibrary,
  textures: ProceduralTexturePack
): GiftBoxAssembly {
  const disposables = new Set<Disposable>();
  const track = (...items: Disposable[]) => items.forEach((d) => disposables.add(d));
  const root = new THREE.Group();

  // 1. Soft contact shadow under couture showcase dais
  const shadowGeo = new THREE.PlaneGeometry(5.9, 5.9);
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
  track(shadowGeo, shadowMat);

  // 2. Sculpted Lathe Marble & Champagne-Gold Couture Showcase Plinth
  const plinthGeo = createCouturePlinthGeometry();
  const plinthMesh = new THREE.Mesh(plinthGeo, mats.ivoryPorcelain);
  plinthMesh.receiveShadow = true;
  plinthMesh.castShadow = true;
  root.add(plinthMesh);

  const plinthRingA = new THREE.TorusGeometry(2.04, 0.022, 10, 64);
  plinthRingA.rotateX(Math.PI / 2);
  const ringMeshA = new THREE.Mesh(plinthRingA, mats.champagneGold);
  ringMeshA.position.y = 0.14;
  root.add(ringMeshA);

  const plinthRingB = new THREE.TorusGeometry(1.91, 0.024, 10, 64);
  plinthRingB.rotateX(Math.PI / 2);
  const ringMeshB = new THREE.Mesh(plinthRingB, mats.champagneGold);
  ringMeshB.position.y = 0.415;
  root.add(ringMeshB);

  // Delicate instanced gold pearl beading circling the upper marble plinth
  const beadGeo = new THREE.SphereGeometry(0.032, 8, 7);
  const beadCount = 36;
  const beadInstanced = new THREE.InstancedMesh(beadGeo, mats.champagneGold, beadCount);
  for (let i = 0; i < beadCount; i++) {
    const a = (i / beadCount) * Math.PI * 2;
    _dummy.position.set(Math.cos(a) * 1.98, 0.25, Math.sin(a) * 1.98);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    beadInstanced.setMatrixAt(i, _dummy.matrix);
  }
  beadInstanced.instanceMatrix.needsUpdate = true;
  beadInstanced.computeBoundingSphere();
  root.add(beadInstanced);
  track(plinthGeo, plinthRingA, plinthRingB, beadGeo, beadInstanced);

  const boxOffsetY = 0.44;

  // 3. Haute-Couture Blush-Velvet PBR Coffret Base + Brushed 18k Gold Reveal Collar
  const baseGeo = createRoundedBoxGeometry(2.12, 1.24, 2.12, 0.16);
  const baseMesh = new THREE.Mesh(baseGeo, mats.blushVelvet);
  baseMesh.position.y = boxOffsetY;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  root.add(baseMesh);

  const linerGeo = createRoundedBoxGeometry(1.92, 1.32, 1.92, 0.12);
  const linerMesh = new THREE.Mesh(linerGeo, mats.champagneGold);
  linerMesh.position.y = boxOffsetY + 0.025;
  root.add(linerMesh);

  const baseTrimGeo = createRoundedBoxGeometry(2.19, 0.055, 2.19, 0.17);
  const baseTrimMesh = new THREE.Mesh(baseTrimGeo, mats.champagneGold);
  baseTrimMesh.position.y = boxOffsetY + 0.01;
  root.add(baseTrimMesh);
  track(baseGeo, linerGeo, baseTrimGeo);

  // 4. Sculpted Contoured Champagne-Gold Satin Ribbon Straps hugging the velvet box
  const ribbonStraps: THREE.Mesh[] = [];
  const strapGeoA = createContouredBoxStrapGeometry(2.23, 1.32, 0.26, 0.022, 0.08, 'z');
  const strapA = new THREE.Mesh(strapGeoA, mats.champagneSatinRibbon);
  strapA.position.y = boxOffsetY;
  strapA.castShadow = true;
  strapA.receiveShadow = true;
  root.add(strapA);
  ribbonStraps.push(strapA);

  const strapGeoB = createContouredBoxStrapGeometry(2.24, 1.328, 0.26, 0.022, 0.08, 'x');
  const strapB = new THREE.Mesh(strapGeoB, mats.champagneSatinRibbon);
  strapB.position.y = boxOffsetY;
  strapB.castShadow = true;
  strapB.receiveShadow = true;
  root.add(strapB);
  ribbonStraps.push(strapB);

  // Engraved front jewelry-coffret gold clasp medallion with pearl bezel
  const claspGeo = new THREE.CylinderGeometry(0.165, 0.178, 0.048, 32);
  claspGeo.rotateX(Math.PI / 2);
  const claspMesh = new THREE.Mesh(claspGeo, mats.champagneGold);
  claspMesh.position.set(0, boxOffsetY + 0.86, 1.135);
  root.add(claspMesh);

  const claspRimGeo = new THREE.TorusGeometry(0.19, 0.018, 10, 32);
  const claspRimMesh = new THREE.Mesh(claspRimGeo, mats.champagneGold);
  claspRimMesh.position.set(0, boxOffsetY + 0.86, 1.15);
  root.add(claspRimMesh);
  track(strapGeoA, strapGeoB, claspGeo, claspRimGeo);

  // 5. Hinged Blush-Velvet Lid Pivot at back-top edge
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, boxOffsetY + 1.28, -1.14);
  root.add(lidPivot);

  const lidGeo = createRoundedBoxGeometry(2.28, 0.34, 2.28, 0.17);
  const lidMesh = new THREE.Mesh(lidGeo, mats.blushLidVelvet);
  lidMesh.position.set(0, 0, 1.14);
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidPivot.add(lidMesh);

  const lidTrimGeo = createRoundedBoxGeometry(2.35, 0.048, 2.35, 0.18);
  const lidTrimMesh = new THREE.Mesh(lidTrimGeo, mats.champagneGold);
  lidTrimMesh.position.set(0, -0.01, 1.14);
  lidPivot.add(lidTrimMesh);
  track(lidGeo, lidTrimGeo);

  // Contoured Lid Cross Satin Ribbons
  const lidRibbonGeoA = createContouredBoxStrapGeometry(2.39, 0.435, 0.27, 0.022, 0.08, 'z');
  const lidRibbonA = new THREE.Mesh(lidRibbonGeoA, mats.champagneSatinRibbon);
  lidRibbonA.position.set(0, -0.015, 1.14);
  lidRibbonA.castShadow = true;
  lidPivot.add(lidRibbonA);
  ribbonStraps.push(lidRibbonA);

  const lidRibbonGeoB = createContouredBoxStrapGeometry(2.4, 0.444, 0.27, 0.022, 0.08, 'x');
  const lidRibbonB = new THREE.Mesh(lidRibbonGeoB, mats.champagneSatinRibbon);
  lidRibbonB.position.set(0, -0.015, 1.14);
  lidRibbonB.castShadow = true;
  lidPivot.add(lidRibbonB);
  ribbonStraps.push(lidRibbonB);
  track(lidRibbonGeoA, lidRibbonGeoB);

  // 6. Sculpted Multi-Tiered Florist Satin Bow (pinched loops + draped swallowtail tails)
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 0.435, 1.14);
  lidPivot.add(bowGroup);

  const outerLoopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.03, 0),
    new THREE.Vector3(0.24, 0.24, 0.05),
    new THREE.Vector3(0.58, 0.28, 0.03),
    new THREE.Vector3(0.74, 0.14, 0),
    new THREE.Vector3(0.54, 0.02, -0.03),
    new THREE.Vector3(0, 0.015, 0),
  ]);
  const outerLoopGeo = createSweptRibbonGeometry(outerLoopCurve, {
    segments: 34,
    baseHalfWidth: 0.155,
    thickness: 0.02,
    pinchEnds: true,
    pleatStrength: 0.018,
    twistRoll: (t) => Math.sin(t * Math.PI) * 0.18,
  });

  const midLoopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, 0),
    new THREE.Vector3(0.18, 0.29, 0.04),
    new THREE.Vector3(0.45, 0.34, 0.02),
    new THREE.Vector3(0.54, 0.19, 0),
    new THREE.Vector3(0.36, 0.05, -0.03),
    new THREE.Vector3(0, 0.03, 0),
  ]);
  const midLoopGeo = createSweptRibbonGeometry(midLoopCurve, {
    segments: 30,
    baseHalfWidth: 0.132,
    thickness: 0.018,
    pinchEnds: true,
    pleatStrength: 0.015,
    twistRoll: (t) => -Math.sin(t * Math.PI) * 0.14,
  });

  const crownLoopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.06, 0),
    new THREE.Vector3(0.11, 0.26, 0.03),
    new THREE.Vector3(0.28, 0.29, 0),
    new THREE.Vector3(0.32, 0.17, -0.02),
    new THREE.Vector3(0.18, 0.08, -0.02),
    new THREE.Vector3(0, 0.05, 0),
  ]);
  const crownLoopGeo = createSweptRibbonGeometry(crownLoopCurve, {
    segments: 26,
    baseHalfWidth: 0.105,
    thickness: 0.016,
    pinchEnds: true,
    pleatStrength: 0.012,
  });
  track(outerLoopGeo, midLoopGeo, crownLoopGeo);

  for (let i = 0; i < 4; i++) {
    const mOuter = new THREE.Mesh(outerLoopGeo, mats.champagneSatinRibbon);
    mOuter.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    mOuter.castShadow = true;
    mOuter.receiveShadow = true;
    bowGroup.add(mOuter);

    const mMid = new THREE.Mesh(midLoopGeo, mats.champagneSatinRibbon);
    mMid.rotation.y = (i * Math.PI) / 2;
    mMid.castShadow = true;
    mMid.receiveShadow = true;
    bowGroup.add(mMid);

    const mCrown = new THREE.Mesh(crownLoopGeo, mats.champagneSatinRibbon);
    mCrown.rotation.y = (i * Math.PI) / 2 + Math.PI / 8;
    mCrown.castShadow = true;
    bowGroup.add(mCrown);
  }

  // Draped Swallowtail Satin Ribbon Tails cascading gently over the front lid bevel
  [-1, 1].forEach((dir) => {
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dir * 0.04, 0.04, 0.04),
      new THREE.Vector3(dir * 0.24, 0.045, 0.36),
      new THREE.Vector3(dir * 0.52, 0.015, 0.72),
      new THREE.Vector3(dir * 0.76, -0.08, 1.04),
      new THREE.Vector3(dir * 0.88, -0.26, 1.24),
    ]);
    const tailGeo = createSweptRibbonGeometry(tailCurve, {
      segments: 30,
      baseHalfWidth: 0.128,
      thickness: 0.016,
      swallowtailNotch: 0.16,
      twistRoll: (t) => dir * Math.sin(t * Math.PI * 1.2) * 0.2,
    });
    const tailMesh = new THREE.Mesh(tailGeo, mats.champagneSatinRibbon);
    tailMesh.castShadow = true;
    bowGroup.add(tailMesh);
    track(tailGeo);
  });

  // Gathered Satin Center Knot + Engraved Gold Brooch + Pearl Cabochon
  const knotGeo = new THREE.TorusGeometry(0.11, 0.055, 14, 28);
  knotGeo.scale(1.12, 0.78, 1.12);
  const knotMesh = new THREE.Mesh(knotGeo, mats.champagneSatinRibbon);
  knotMesh.position.y = 0.085;
  knotMesh.rotation.x = Math.PI / 2;
  bowGroup.add(knotMesh);

  const broochGeo = new THREE.CylinderGeometry(0.105, 0.115, 0.05, 24);
  const broochMesh = new THREE.Mesh(broochGeo, mats.champagneGold);
  broochMesh.position.y = 0.115;
  bowGroup.add(broochMesh);

  const pearlGeo = new THREE.SphereGeometry(0.068, 16, 14);
  const pearlMesh = new THREE.Mesh(pearlGeo, mats.ivoryPorcelain);
  pearlMesh.position.y = 0.155;
  bowGroup.add(pearlMesh);
  track(knotGeo, broochGeo, pearlGeo);

  // 7. Delicate Porcelain & Blush Rose Corsage Accents at Plinth Foot
  const petalGeo = new THREE.SphereGeometry(0.09, 8, 7, 0, Math.PI * 0.85, 0, Math.PI * 0.65);
  const leafGeo = new THREE.SphereGeometry(0.1, 8, 6);
  leafGeo.scale(1.4, 0.16, 0.65);
  const corsagePositions = [
    { x: -1.32, z: 1.08, rotY: 0.4, scale: 1.05 },
    { x: 1.36, z: 0.96, rotY: -0.6, scale: 0.95 },
  ];
  const corsagePetals = new THREE.InstancedMesh(petalGeo, mats.rosePetalPink, 16);
  const corsageLeaves = new THREE.InstancedMesh(leafGeo, mats.leafSage, 4);
  let cpIdx = 0;
  let clIdx = 0;
  corsagePositions.forEach((c) => {
    for (let l = 0; l < 2; l++) {
      _dummy.position.set(c.x + (l === 0 ? -0.14 : 0.14), boxOffsetY + 0.02, c.z + 0.04);
      _dummy.rotation.set(0, c.rotY + (l === 0 ? 0.5 : -0.5), 0);
      _dummy.scale.setScalar(c.scale);
      _dummy.updateMatrix();
      corsageLeaves.setMatrixAt(clIdx++, _dummy.matrix);
    }
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      _dummy.position.set(
        c.x + Math.cos(a) * 0.06 * c.scale,
        boxOffsetY + 0.08,
        c.z + Math.sin(a) * 0.06 * c.scale
      );
      _dummy.rotation.set(0.55, -a + Math.PI / 2, 0, 'YXZ');
      _dummy.scale.setScalar(c.scale * (p < 4 ? 1 : 0.72));
      _dummy.updateMatrix();
      corsagePetals.setMatrixAt(cpIdx++, _dummy.matrix);
    }
  });
  corsagePetals.instanceMatrix.needsUpdate = true;
  corsageLeaves.instanceMatrix.needsUpdate = true;
  corsagePetals.computeBoundingSphere();
  corsageLeaves.computeBoundingSphere();
  root.add(corsagePetals, corsageLeaves);
  track(petalGeo, leafGeo, corsagePetals, corsageLeaves);

  // 8. Volumetric Golden Glow Halo Sprite + Additive Light Beam (revealed only on box opening!)
  const glowSpriteMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: new THREE.Color('#FFE4A8'),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowSprite = new THREE.Sprite(glowSpriteMat);
  glowSprite.position.set(0, boxOffsetY + 1.35, 0);
  glowSprite.scale.set(2.8, 2.8, 1);
  root.add(glowSprite);
  track(glowSpriteMat);

  const beamGeo = new THREE.CylinderGeometry(1.95, 0.68, 5.6, 28, 1, true);
  beamGeo.translate(0, 2.8, 0);
  const lightBeamMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFE2A8'),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const lightBeamCone = new THREE.Mesh(beamGeo, lightBeamMaterial);
  lightBeamCone.position.set(0, boxOffsetY + 1.1, 0);
  root.add(lightBeamCone);
  track(beamGeo, lightBeamMaterial);

  // 9. Emerging 3D Birthday Envelope inside Box
  const envelopeGroup = new THREE.Group();
  envelopeGroup.position.set(0, boxOffsetY + 0.82, 0);
  envelopeGroup.scale.setScalar(0.55);
  envelopeGroup.visible = false;
  root.add(envelopeGroup);

  const envBodyGeo = new THREE.BoxGeometry(1.56, 1.0, 0.06);
  const envBody = new THREE.Mesh(envBodyGeo, mats.ivoryCottonPaper);
  envelopeGroup.add(envBody);

  const envTrimGeo = new THREE.BoxGeometry(1.63, 1.07, 0.04);
  const envTrim = new THREE.Mesh(envTrimGeo, mats.champagneGold);
  envTrim.position.z = -0.015;
  envelopeGroup.add(envTrim);

  const envelopeFlapPivot = new THREE.Group();
  envelopeFlapPivot.position.set(0, 0.5, 0.036);
  envelopeGroup.add(envelopeFlapPivot);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-0.78, 0);
  flapShape.lineTo(0.78, 0);
  flapShape.lineTo(0, -0.56);
  flapShape.closePath();
  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  const flapMesh = new THREE.Mesh(flapGeo, mats.ivoryCottonPaper);
  envelopeFlapPivot.add(flapMesh);

  const sealGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.028, 22);
  sealGeo.rotateX(Math.PI / 2);
  const sealMesh = new THREE.Mesh(sealGeo, mats.waxSealGold);
  sealMesh.position.set(0, -0.46, 0.022);
  envelopeFlapPivot.add(sealMesh);

  const cardGeo = new THREE.BoxGeometry(1.36, 0.86, 0.025);
  const envelopeCardMesh = new THREE.Mesh(cardGeo, mats.ivoryCottonPaper);
  envelopeCardMesh.position.set(0, 0, 0.012);
  envelopeGroup.add(envelopeCardMesh);
  track(envBodyGeo, envTrimGeo, flapGeo, sealGeo, cardGeo);

  // Invisible raycast hit proxy
  const hitGeo = new THREE.BoxGeometry(2.7, 2.6, 2.7);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitTarget = new THREE.Mesh(hitGeo, hitMat);
  hitTarget.position.y = boxOffsetY + 0.9;
  hitTarget.layers.enable(1);
  hitTarget.userData = { interactiveType: 'giftBox', interactiveId: 'main' };
  root.add(hitTarget);
  track(hitGeo, hitMat);

  const reset = () => {
    lidPivot.rotation.set(0, 0, 0);
    bowGroup.position.set(0, 0.435, 1.14);
    bowGroup.scale.setScalar(1);
    bowGroup.rotation.set(0, 0, 0);
    bowGroup.visible = true;
    ribbonStraps.forEach((m) => {
      m.scale.setScalar(1);
      m.position.y = m.parent === root ? boxOffsetY : -0.015;
      m.visible = true;
    });
    glowSpriteMat.opacity = 0;
    glowSprite.scale.set(2.8, 2.8, 1);
    lightBeamMaterial.opacity = 0;
    envelopeGroup.visible = false;
    envelopeGroup.position.set(0, boxOffsetY + 0.82, 0);
    envelopeGroup.rotation.set(0, 0, 0);
    envelopeGroup.scale.setScalar(0.55);
    envelopeFlapPivot.rotation.set(0, 0, 0);
    envelopeCardMesh.position.set(0, 0, 0.012);
  };

  const update = (elapsed: number, isOpening: boolean) => {
    if (!isOpening) {
      const shimmer = 0.08 + Math.sin(elapsed * 1.9) * 0.035;
      glowSpriteMat.opacity = Math.max(glowSpriteMat.opacity, shimmer);
      glowSprite.scale.setScalar(2.65 + Math.sin(elapsed * 1.6) * 0.14);
      claspMesh.rotation.z = Math.sin(elapsed * 0.9) * 0.04;
      pearlMesh.position.y = 0.155 + Math.sin(elapsed * 2.1) * 0.004;
    }
  };

  return {
    root,
    lidPivot,
    bowGroup,
    ribbonStraps,
    glowSprite,
    glowSpriteMat,
    lightBeamCone,
    lightBeamMaterial,
    envelopeGroup,
    envelopeFlapPivot,
    envelopeCardMesh,
    hitTarget,
    update,
    reset,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      disposables.clear();
    },
  };
}
