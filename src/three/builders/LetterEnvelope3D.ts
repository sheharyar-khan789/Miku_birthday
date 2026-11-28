import * as THREE from 'three';
import { GENERATED_ARTWORK } from '../../config/assets';
import type { LuxuryMaterialLibrary } from '../materials';
import type { ProceduralTexturePack } from '../proceduralTextures';

export interface LetterEnvelope3D {
  root: THREE.Group;
  envelopeGroup: THREE.Group;
  flapPivot: THREE.Group;
  letterSheet: THREE.Mesh;
  hitTarget: THREE.Mesh;
  setOpenState: (open: boolean) => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

interface Disposable {
  dispose: () => void;
}

const _dummy = new THREE.Object3D();

function createSculptedLetterPedestal(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(1.42, 0),
    new THREE.Vector2(1.36, 0.08),
    new THREE.Vector2(1.18, 0.14),
    new THREE.Vector2(1.06, 0.24),
    new THREE.Vector2(0.96, 0.56),
    new THREE.Vector2(1.04, 0.72),
    new THREE.Vector2(1.16, 0.82),
    new THREE.Vector2(1.12, 0.88),
    new THREE.Vector2(0, 0.87),
  ];
  const geo = new THREE.LatheGeometry(pts, 44);
  geo.computeVertexNormals();
  return geo;
}

export function createLetterEnvelope3D(
  mats: LuxuryMaterialLibrary,
  textures: ProceduralTexturePack
): LetterEnvelope3D {
  const disposables = new Set<Disposable>();
  const track = (...items: Disposable[]) => items.forEach((d) => disposables.add(d));
  const root = new THREE.Group();

  // 1. Soft contact shadow under pedestal
  const shadowGeo = new THREE.PlaneGeometry(4.2, 4.2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.015;
  root.add(shadowMesh);
  track(shadowGeo, shadowMat);

  // 2. Sculpted Lathe Travertine Pedestal with 18k Champagne-Gold Rings & Pearl Beading
  const pedGeo = createSculptedLetterPedestal();
  const pedMesh = new THREE.Mesh(pedGeo, mats.ivoryPorcelain);
  pedMesh.receiveShadow = true;
  pedMesh.castShadow = true;
  root.add(pedMesh);
  track(pedGeo);

  const baseRingGeo = new THREE.TorusGeometry(1.18, 0.022, 10, 48);
  baseRingGeo.rotateX(Math.PI / 2);
  const baseRingMesh = new THREE.Mesh(baseRingGeo, mats.champagneGold);
  baseRingMesh.position.y = 0.14;
  root.add(baseRingMesh);

  const collarRingGeo = new THREE.TorusGeometry(1.14, 0.026, 12, 48);
  collarRingGeo.rotateX(Math.PI / 2);
  const collarRingMesh = new THREE.Mesh(collarRingGeo, mats.champagneGold);
  collarRingMesh.position.y = 0.855;
  root.add(collarRingMesh);

  // Pearl beading ring around pedestal collar
  const beadGeo = new THREE.SphereGeometry(0.026, 8, 7);
  const beadCount = 26;
  const beads = new THREE.InstancedMesh(beadGeo, mats.rosePetalIvory, beadCount);
  for (let i = 0; i < beadCount; i++) {
    const a = (i / beadCount) * Math.PI * 2;
    _dummy.position.set(Math.cos(a) * 1.13, 0.885, Math.sin(a) * 1.13);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    beads.setMatrixAt(i, _dummy.matrix);
  }
  beads.instanceMatrix.needsUpdate = true;
  beads.computeBoundingSphere();
  root.add(beads);
  track(baseRingGeo, collarRingGeo, beadGeo, beads);

  // 3. Two Sculpted Champagne-Gold Votives with Feathered Teardrop Flames
  const votiveGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.18, 18);
  const votiveInst = new THREE.InstancedMesh(votiveGeo, mats.champagneGold, 2);
  const flamePlaneGeo = new THREE.PlaneGeometry(0.12, 0.18);
  flamePlaneGeo.translate(0, 0.08, 0);
  const flameMat = new THREE.MeshBasicMaterial({
    map: textures.candleFlameTexture,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const haloMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: new THREE.Color('#FFDCA0'),
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flameGroups: THREE.Group[] = [];
  const votiveHalos: THREE.Sprite[] = [];

  [-1.52, 1.52].forEach((vx, idx) => {
    _dummy.position.set(vx, 0.09, 0.35);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    votiveInst.setMatrixAt(idx, _dummy.matrix);

    const flameGrp = new THREE.Group();
    flameGrp.position.set(vx, 0.18, 0.35);
    const fA = new THREE.Mesh(flamePlaneGeo, flameMat);
    const fB = new THREE.Mesh(flamePlaneGeo, flameMat);
    fB.rotation.y = Math.PI / 2;
    flameGrp.add(fA, fB);
    root.add(flameGrp);
    flameGroups.push(flameGrp);

    const halo = new THREE.Sprite(haloMat);
    halo.position.set(vx, 0.27, 0.35);
    halo.scale.set(0.65, 0.65, 1);
    root.add(halo);
    votiveHalos.push(halo);
  });
  votiveInst.castShadow = true;
  votiveInst.instanceMatrix.needsUpdate = true;
  votiveInst.computeBoundingSphere();
  root.add(votiveInst);
  track(votiveGeo, flamePlaneGeo, flameMat, haloMat, votiveInst);

  // 4. Subtle golden radial aura behind envelope
  const auraMat = new THREE.SpriteMaterial({
    map: textures.glowHaloSprite,
    color: new THREE.Color('#FFE9C2'),
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auraSprite = new THREE.Sprite(auraMat);
  auraSprite.position.set(0, 1.98, -0.35);
  auraSprite.scale.set(4.1, 3.3, 1);
  root.add(auraSprite);
  track(auraMat);

  // 5. Floating Cotton-Paper Envelope Assembly with Gold Trim & Wax Seal
  const envelopeGroup = new THREE.Group();
  envelopeGroup.position.set(0, 1.9, 0);
  root.add(envelopeGroup);

  const bodyGeo = new THREE.BoxGeometry(2.26, 1.42, 0.075);
  const bodyMesh = new THREE.Mesh(bodyGeo, mats.ivoryCottonPaper);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  envelopeGroup.add(bodyMesh);

  const borderGeo = new THREE.BoxGeometry(2.34, 1.5, 0.045);
  const borderMesh = new THREE.Mesh(borderGeo, mats.champagneGold);
  borderMesh.position.z = -0.022;
  borderMesh.castShadow = true;
  envelopeGroup.add(borderMesh);
  track(bodyGeo, borderGeo);

  // Hinged Triangular Envelope Flap
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 0.71, 0.042);
  envelopeGroup.add(flapPivot);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-1.12, 0);
  flapShape.lineTo(1.12, 0);
  flapShape.lineTo(0, -0.78);
  flapShape.closePath();

  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  const flapMesh = new THREE.Mesh(flapGeo, mats.ivoryCottonPaper);
  flapMesh.castShadow = true;
  flapPivot.add(flapMesh);

  // Embossed Champagne-Gold Wax Seal with Pearl Inner Rim
  const sealGeo = new THREE.CylinderGeometry(0.185, 0.2, 0.036, 28);
  sealGeo.rotateX(Math.PI / 2);
  const sealMesh = new THREE.Mesh(sealGeo, mats.waxSealGold);
  sealMesh.position.set(0, -0.63, 0.03);
  sealMesh.castShadow = true;
  flapPivot.add(sealMesh);

  const sealRimGeo = new THREE.TorusGeometry(0.145, 0.014, 8, 28);
  const sealRimMesh = new THREE.Mesh(sealRimGeo, mats.champagneGold);
  sealRimMesh.position.set(0, -0.63, 0.05);
  flapPivot.add(sealRimMesh);
  track(flapGeo, sealGeo, sealRimGeo);

  // Emerging Cotton Letter Sheet + Photorealistic Floral Keepsake Face
  const sheetGeo = new THREE.BoxGeometry(1.98, 1.24, 0.025);
  const letterSheet = new THREE.Mesh(sheetGeo, mats.ivoryCottonPaper);
  letterSheet.position.set(0, 0, 0.014);
  letterSheet.castShadow = true;
  envelopeGroup.add(letterSheet);

  const cardArtGeo = new THREE.PlaneGeometry(1.88, 1.14);
  const cardArtMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FAF3EC'),
    roughness: 0.65,
    metalness: 0.02,
  });
  const cardArtMesh = new THREE.Mesh(cardArtGeo, cardArtMat);
  cardArtMesh.position.set(0, 0, 0.014);
  letterSheet.add(cardArtMesh);
  track(sheetGeo, cardArtGeo, cardArtMat);

  let disposed = false;
  const loader = new THREE.TextureLoader();
  loader.load(GENERATED_ARTWORK.letterFloralAccent, (tex) => {
    if (disposed) {
      tex.dispose();
      return;
    }
    tex.colorSpace = THREE.SRGBColorSpace;
    cardArtMat.map = tex;
    cardArtMat.color.set('#FFFFFF');
    cardArtMat.needsUpdate = true;
    disposables.add(tex);
  });

  // Raycast proxy
  const hitGeo = new THREE.BoxGeometry(2.65, 1.9, 0.7);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitTarget = new THREE.Mesh(hitGeo, hitMat);
  hitTarget.layers.enable(1);
  hitTarget.userData = { interactiveType: 'letterEnvelope', interactiveId: 'main' };
  envelopeGroup.add(hitTarget);
  track(hitGeo, hitMat);

  let targetOpen = 0;
  let currentOpen = 0;

  const setOpenState = (open: boolean) => {
    targetOpen = open ? 1 : 0;
  };

  const update = (elapsed: number) => {
    currentOpen += (targetOpen - currentOpen) * 0.09;
    flapPivot.rotation.x = -currentOpen * Math.PI * 0.85;
    letterSheet.position.y = currentOpen * 0.88;
    letterSheet.position.z = 0.014 + currentOpen * 0.14;
    envelopeGroup.position.y = 1.9 + Math.sin(elapsed * 1.35) * 0.055;
    envelopeGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.05;
    auraMat.opacity = 0.22 + currentOpen * 0.22;

    for (let i = 0; i < flameGroups.length; i++) {
      const flick = Math.sin(elapsed * 7.2 + i * 2.1) * 0.08 + Math.cos(elapsed * 11.4 + i) * 0.05;
      flameGroups[i].scale.set(1 - flick * 0.35, 1 + flick, 1 - flick * 0.35);
      flameGroups[i].rotation.z = Math.sin(elapsed * 5.2 + i) * 0.06;
      votiveHalos[i].scale.setScalar(0.65 + flick * 0.25);
    }
  };

  return {
    root,
    envelopeGroup,
    flapPivot,
    letterSheet,
    hitTarget,
    setOpenState,
    update,
    dispose: () => {
      disposed = true;
      disposables.forEach((d) => d.dispose());
      disposables.clear();
    },
  };
}
