import * as THREE from 'three';
import type { ProceduralTexturePack } from './proceduralTextures';

export interface LuxuryMaterialLibrary {
  blushVelvet: THREE.MeshPhysicalMaterial;
  blushLidVelvet: THREE.MeshPhysicalMaterial;
  champagneGold: THREE.MeshPhysicalMaterial;
  champagneSatinRibbon: THREE.MeshPhysicalMaterial;
  ivoryCottonPaper: THREE.MeshPhysicalMaterial;
  waxSealGold: THREE.MeshPhysicalMaterial;
  iridescentCrystal: THREE.MeshPhysicalMaterial;
  pearlStudioFloor: THREE.MeshStandardMaterial;
  ivoryPorcelain: THREE.MeshPhysicalMaterial;
  buttercreamPink: THREE.MeshStandardMaterial;
  buttercreamIvory: THREE.MeshStandardMaterial;
  rosePetalPink: THREE.MeshPhysicalMaterial;
  rosePetalIvory: THREE.MeshPhysicalMaterial;
  leafSage: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createLuxuryMaterialLibrary(
  textures: ProceduralTexturePack
): LuxuryMaterialLibrary {
  // True Physical PBR Rose-Velvet (deep plush dielectric core + controlled grazing-angle Charlie sheen)
  const blushVelvet = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#B44D6E'),
    roughness: 0.88,
    roughnessMap: textures.velvetRoughnessMap,
    metalness: 0.0,
    sheen: 0.72,
    sheenRoughness: 0.44,
    sheenColor: new THREE.Color('#F8C4D6'),
    normalMap: textures.velvetNormalMap,
    normalScale: new THREE.Vector2(0.48, 0.48),
    specularIntensity: 0.14,
    envMapIntensity: 0.32,
  });

  // Coordinating Rose-Petal Blush Velvet Lid
  const blushLidVelvet = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#C76887'),
    roughness: 0.84,
    roughnessMap: textures.velvetRoughnessMap,
    metalness: 0.0,
    sheen: 0.76,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color('#FCE0EA'),
    normalMap: textures.velvetNormalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    specularIntensity: 0.16,
    envMapIntensity: 0.36,
  });

  // Crisp Anisotropic Brushed 18k Champagne Gold
  const champagneGold = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#D2A34C'),
    emissive: new THREE.Color('#2A1A04'),
    emissiveIntensity: 0.02,
    metalness: 0.94,
    roughness: 0.19,
    anisotropy: 0.85,
    clearcoat: 0.52,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.15,
  });

  // Woven 18k Champagne-Gold Satin Ribbon with crisp metallic weave & silk sheen
  const champagneSatinRibbon = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#DFB35C'),
    emissive: new THREE.Color('#281A05'),
    emissiveIntensity: 0.02,
    metalness: 0.72,
    roughness: 0.22,
    anisotropy: 0.78,
    sheen: 0.65,
    sheenRoughness: 0.3,
    sheenColor: new THREE.Color('#FFF0CC'),
    bumpMap: textures.silkBumpMap,
    bumpScale: 0.008,
    clearcoat: 0.42,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.05,
    side: THREE.DoubleSide,
  });

  const ivoryCottonPaper = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F5EDE5'),
    map: textures.paperGrainMap,
    roughness: 0.78,
    metalness: 0.0,
    sheen: 0.28,
    sheenColor: new THREE.Color('#FFFBF7'),
    envMapIntensity: 0.44,
    side: THREE.DoubleSide,
  });

  const waxSealGold = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#C9963D'),
    emissive: new THREE.Color('#2E1C04'),
    emissiveIntensity: 0.04,
    metalness: 0.84,
    roughness: 0.2,
    clearcoat: 0.85,
    clearcoatRoughness: 0.15,
    envMapIntensity: 1.1,
  });

  // Iridescent Rose-Quartz / Pearl Glass
  const iridescentCrystal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F0C8DB'),
    emissive: new THREE.Color('#CC8AA6'),
    emissiveIntensity: 0.08,
    metalness: 0.06,
    roughness: 0.12,
    transparent: true,
    opacity: 0.86,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    iridescence: 0.9,
    iridescenceIOR: 1.38,
    envMapIntensity: 1.05,
  });

  // Grounded Warm Travertine & Calacatta Terrace Floor
  const pearlStudioFloor = new THREE.MeshStandardMaterial({
    map: textures.pearlFloorMap,
    normalMap: textures.limestoneNormalMap,
    normalScale: new THREE.Vector2(0.08, 0.08),
    roughness: 0.42,
    metalness: 0.04,
    envMapIntensity: 0.42,
  });

  // Warm Carved Italian Travertine Limestone for Plinths, Fountain, Pedestals & Cake Stand
  const ivoryPorcelain = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#EFE8E1'),
    map: textures.travertineColorMap,
    normalMap: textures.limestoneNormalMap,
    normalScale: new THREE.Vector2(0.14, 0.14),
    roughness: 0.38,
    metalness: 0.02,
    clearcoat: 0.42,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.45,
  });

  const buttercreamPink = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#DF98B0'),
    normalMap: textures.buttercreamNormalMap,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughness: 0.64,
    metalness: 0.01,
    envMapIntensity: 0.38,
  });

  const buttercreamIvory = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F3E4D8'),
    normalMap: textures.buttercreamNormalMap,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughness: 0.6,
    metalness: 0.01,
    envMapIntensity: 0.4,
  });

  const rosePetalPink = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#D8688C'),
    emissive: new THREE.Color('#300E18'),
    emissiveIntensity: 0.02,
    bumpMap: textures.silkBumpMap,
    bumpScale: 0.005,
    roughness: 0.48,
    metalness: 0.0,
    sheen: 0.74,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color('#FFEBF2'),
    envMapIntensity: 0.46,
    side: THREE.DoubleSide,
  });

  const rosePetalIvory = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F5DFD8'),
    emissive: new THREE.Color('#241812'),
    emissiveIntensity: 0.02,
    bumpMap: textures.silkBumpMap,
    bumpScale: 0.005,
    roughness: 0.46,
    metalness: 0.0,
    sheen: 0.7,
    sheenRoughness: 0.36,
    sheenColor: new THREE.Color('#FFF9F4'),
    envMapIntensity: 0.46,
    side: THREE.DoubleSide,
  });

  const leafSage = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#45664B'),
    normalMap: textures.foliageNormalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.54,
    metalness: 0.02,
    envMapIntensity: 0.44,
    side: THREE.DoubleSide,
  });

  const all = [
    blushVelvet,
    blushLidVelvet,
    champagneGold,
    champagneSatinRibbon,
    ivoryCottonPaper,
    waxSealGold,
    iridescentCrystal,
    pearlStudioFloor,
    ivoryPorcelain,
    buttercreamPink,
    buttercreamIvory,
    rosePetalPink,
    rosePetalIvory,
    leafSage,
  ];

  return {
    blushVelvet,
    blushLidVelvet,
    champagneGold,
    champagneSatinRibbon,
    ivoryCottonPaper,
    waxSealGold,
    iridescentCrystal,
    pearlStudioFloor,
    ivoryPorcelain,
    buttercreamPink,
    buttercreamIvory,
    rosePetalPink,
    rosePetalIvory,
    leafSage,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}
