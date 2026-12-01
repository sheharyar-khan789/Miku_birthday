import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { UltraHDRLoader } from 'three/addons/loaders/UltraHDRLoader.js';
import { GENERATED_ARTWORK } from '../config/assets';
import type { ExperienceStage } from '../config/birthdayContent';
import { detectQualitySettings, type QualitySettings } from './qualityProfile';
import { createProceduralTexturePack } from './proceduralTextures';
import { createLuxuryMaterialLibrary } from './materials';
import { createGiftBoxAssembly, type GiftBoxAssembly } from './builders/GiftBoxAssembly';
import { createRoseGardenZone, type RoseGardenZone } from './builders/RoseGardenZone';
import { createLetterEnvelope3D, type LetterEnvelope3D } from './builders/LetterEnvelope3D';
import { createWishUniverseZone, type WishUniverseZone } from './builders/WishUniverseZone';
import { createMemoryGalleryZone, type MemoryGalleryZone } from './builders/MemoryGalleryZone';
import { createBirthdayCake3D, type BirthdayCake3D } from './builders/BirthdayCake3D';
import {
  collideBox,
  collideCylinder,
  collideFloor,
  sampleWindTurbulence,
} from './particlePhysics';

export interface WorldCallbacks {
  onGiftClicked?: () => void;
  onGardenFountainClicked?: () => void;
  onLetterEnvelopeClicked?: () => void;
  onWishSelected?: (wishId: number) => void;
  onGalleryFrameClicked?: (index: number) => void;
  onCandleBlown?: (candleId: number, allOut: boolean) => void;
  onWishHovered?: (wishId: number | null) => void;
}

interface FinaleSanctuaryZone {
  root: THREE.Group;
  dispose: () => void;
}

interface Disposable {
  dispose: () => void;
}

type BackdropKey =
  | 'skyAtelierIvory'
  | 'skyRoseConservatory'
  | 'skyCelestialTwilight'
  | 'skyCandlelitSalon'
  | 'finaleNightBloom';

interface StagePreset {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  skyColor: THREE.Color;
  fogDensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  keyIntensity: number;
  floorTint: THREE.Color;
  starOpacity: number;
  softboxIntensity: number;
  backdropKey: BackdropKey;
  backdropTint: THREE.Color;
}

const STAGE_PRESETS: Record<ExperienceStage, StagePreset> = {
  intro: {
    pos: new THREE.Vector3(1.38, 2.38, 6.25),
    look: new THREE.Vector3(0, 1.32, 0),
    skyColor: new THREE.Color('#E8DAD1'),
    fogDensity: 0.0046,
    hemiSky: new THREE.Color('#FFF8F4'),
    hemiGround: new THREE.Color('#A87F8E'),
    hemiIntensity: 0.42,
    keyIntensity: 1.24,
    floorTint: new THREE.Color('#F7EFEA'),
    starOpacity: 0.04,
    softboxIntensity: 0.42,
    backdropKey: 'skyAtelierIvory',
    backdropTint: new THREE.Color('#FFFFFF'),
  },
  reveal: {
    pos: new THREE.Vector3(0.75, 2.65, 5.25),
    look: new THREE.Vector3(0, 1.95, 0),
    skyColor: new THREE.Color('#E6D7CE'),
    fogDensity: 0.0048,
    hemiSky: new THREE.Color('#FFF8F4'),
    hemiGround: new THREE.Color('#A87F8E'),
    hemiIntensity: 0.42,
    keyIntensity: 1.2,
    floorTint: new THREE.Color('#F5EDE7'),
    starOpacity: 0.05,
    softboxIntensity: 0.4,
    backdropKey: 'skyAtelierIvory',
    backdropTint: new THREE.Color('#FAF2EC'),
  },
  garden: {
    pos: new THREE.Vector3(0, 2.28, 7.6),
    look: new THREE.Vector3(0, 1.48, -2.1),
    skyColor: new THREE.Color('#EAE0D7'),
    fogDensity: 0.0042,
    hemiSky: new THREE.Color('#FFF9F5'),
    hemiGround: new THREE.Color('#9F867E'),
    hemiIntensity: 0.46,
    keyIntensity: 1.28,
    floorTint: new THREE.Color('#F5EBE4'),
    starOpacity: 0.04,
    softboxIntensity: 0.36,
    backdropKey: 'skyRoseConservatory',
    backdropTint: new THREE.Color('#FFFFFF'),
  },
  letter: {
    pos: new THREE.Vector3(0.35, 2.35, 5.35),
    look: new THREE.Vector3(0, 1.72, 0),
    skyColor: new THREE.Color('#E7D9D0'),
    fogDensity: 0.0046,
    hemiSky: new THREE.Color('#FFF8F4'),
    hemiGround: new THREE.Color('#AB8892'),
    hemiIntensity: 0.42,
    keyIntensity: 1.22,
    floorTint: new THREE.Color('#F7EFE9'),
    starOpacity: 0.05,
    softboxIntensity: 0.38,
    backdropKey: 'skyAtelierIvory',
    backdropTint: new THREE.Color('#FFFFFF'),
  },
  wishes: {
    pos: new THREE.Vector3(0, 2.75, 8.75),
    look: new THREE.Vector3(0, 2.22, -0.75),
    skyColor: new THREE.Color('#160F22'),
    fogDensity: 0.0052,
    hemiSky: new THREE.Color('#E6C3D8'),
    hemiGround: new THREE.Color('#241428'),
    hemiIntensity: 0.48,
    keyIntensity: 1.08,
    floorTint: new THREE.Color('#47334F'),
    starOpacity: 0.96,
    softboxIntensity: 0.16,
    backdropKey: 'skyCelestialTwilight',
    backdropTint: new THREE.Color('#FFFFFF'),
  },
  gallery: {
    pos: new THREE.Vector3(0, 2.25, 8.95),
    look: new THREE.Vector3(0, 2.0, -2.0),
    skyColor: new THREE.Color('#E8DBD2'),
    fogDensity: 0.0044,
    hemiSky: new THREE.Color('#FFF9F5'),
    hemiGround: new THREE.Color('#AA8993'),
    hemiIntensity: 0.44,
    keyIntensity: 1.22,
    floorTint: new THREE.Color('#F7EFE9'),
    starOpacity: 0.06,
    softboxIntensity: 0.36,
    backdropKey: 'skyAtelierIvory',
    backdropTint: new THREE.Color('#FFFFFF'),
  },
  cake: {
    pos: new THREE.Vector3(0.32, 3.55, 6.75),
    look: new THREE.Vector3(0, 2.42, 0),
    skyColor: new THREE.Color('#21131D'),
    fogDensity: 0.0054,
    hemiSky: new THREE.Color('#FFE5EE'),
    hemiGround: new THREE.Color('#3B2130'),
    hemiIntensity: 0.46,
    keyIntensity: 1.08,
    floorTint: new THREE.Color('#9C7976'),
    starOpacity: 0.4,
    softboxIntensity: 0.22,
    backdropKey: 'skyCandlelitSalon',
    backdropTint: new THREE.Color('#FFF5EE'),
  },
  voice: {
    pos: new THREE.Vector3(0, 2.45, 6.9),
    look: new THREE.Vector3(0, 2.05, -1.2),
    skyColor: new THREE.Color('#170E1A'),
    fogDensity: 0.0056,
    hemiSky: new THREE.Color('#EEC9D8'),
    hemiGround: new THREE.Color('#281624'),
    hemiIntensity: 0.46,
    keyIntensity: 0.96,
    floorTint: new THREE.Color('#573E4E'),
    starOpacity: 0.86,
    softboxIntensity: 0.18,
    backdropKey: 'finaleNightBloom',
    backdropTint: new THREE.Color('#FFFFFF'),
  },
  finale: {
    pos: new THREE.Vector3(0, 2.65, 8.75),
    look: new THREE.Vector3(0, 2.25, -1.5),
    skyColor: new THREE.Color('#150C18'),
    fogDensity: 0.0052,
    hemiSky: new THREE.Color('#ECC6D8'),
    hemiGround: new THREE.Color('#201120'),
    hemiIntensity: 0.46,
    keyIntensity: 0.96,
    floorTint: new THREE.Color('#4B3444'),
    starOpacity: 0.98,
    softboxIntensity: 0.18,
    backdropKey: 'finaleNightBloom',
    backdropTint: new THREE.Color('#FFFFFF'),
  },
};

// Real photographic HDRI environments (CC0). Used for BOTH the visible background and PBR reflections/lighting.
type HdriKey = 'sunrise' | 'venice' | 'night';

// Files ending in .hdr.jpg are Ultra HDR JPEGs (small download, real HDR range); .hdr are Radiance files.
const HDRI_FILES = (highTier: boolean): Record<HdriKey, string> => ({
  sunrise: highTier
    ? '/assets/hdri/spruit_sunrise_4k.hdr.jpg'
    : '/assets/hdri/spruit_sunrise_2k.hdr.jpg',
  venice: '/assets/hdri/venice_sunset_1k.hdr',
  night: '/assets/hdri/moonless_golf_2k.hdr.jpg',
});

interface StageHdri {
  key: HdriKey;
  bg: number; // background brightness
  env: number; // lighting / reflection strength
  rotY: number; // rotate the panorama so the pretty part sits behind the scene
}

const SUN_ROT = 2.45;

const STAGE_HDRI: Record<ExperienceStage, StageHdri> = {
  intro: { key: 'sunrise', bg: 1.0, env: 0.6, rotY: SUN_ROT },
  reveal: { key: 'sunrise', bg: 1.0, env: 0.6, rotY: SUN_ROT },
  letter: { key: 'sunrise', bg: 1.0, env: 0.6, rotY: SUN_ROT },
  gallery: { key: 'sunrise', bg: 1.0, env: 0.6, rotY: SUN_ROT },
  garden: { key: 'sunrise', bg: 1.0, env: 0.6, rotY: SUN_ROT },
  cake: { key: 'venice', bg: 1.4, env: 1.2, rotY: 0.0 },
  wishes: { key: 'night', bg: 2.0, env: 1.4, rotY: 0.0 },
  voice: { key: 'night', bg: 2.0, env: 1.4, rotY: 0.0 },
  finale: { key: 'night', bg: 2.0, env: 1.4, rotY: 0.0 },
};

// Pre-allocated math helpers (Zero GC inside animation loop)
const _vecA = new THREE.Vector3();
const _windVec = new THREE.Vector3();
const _sparklePos = new THREE.Vector3();
const _sparkleVel = new THREE.Vector3();
const _dummy = new THREE.Object3D();

interface PetalPhysicsState {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  phase: number;
  mass: number;
  scale: number;
  restTimer: number;
}

export class CinematicWorldEngine {
  private container: HTMLElement;
  private quality: QualitySettings;
  private renderer: THREE.WebGLRenderer;
  private maxAnisotropy: number;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private softFillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private softboxKey: THREE.RectAreaLight | null = null;

  private reducedMotion: boolean;
  private destroyed = false;
  private isPaused = false;
  private isLoopRunning = false;
  private loopGeneration = 0;
  private rafId: number | null = null;
  private timeoutId: number | null = null;
  private preloadTimerId: number | null = null;
  private clock = new THREE.Clock();

  private callbacksRef: { current: WorldCallbacks };
  private currentStage: ExperienceStage = 'intro';

  // Camera & mood interpolation targets (dual-stage critical damping for silky crane glides)
  private desiredCamPos = new THREE.Vector3().copy(STAGE_PRESETS.intro.pos);
  private smoothedCamPos = new THREE.Vector3().copy(STAGE_PRESETS.intro.pos);
  private desiredLookAt = new THREE.Vector3().copy(STAGE_PRESETS.intro.look);
  private currentLookAt = new THREE.Vector3().copy(STAGE_PRESETS.intro.look);
  private desiredSkyColor = new THREE.Color().copy(STAGE_PRESETS.intro.skyColor);
  private desiredFogDensity = STAGE_PRESETS.intro.fogDensity;
  private desiredHemiSky = new THREE.Color().copy(STAGE_PRESETS.intro.hemiSky);
  private desiredHemiGround = new THREE.Color().copy(STAGE_PRESETS.intro.hemiGround);
  private desiredHemiIntensity = STAGE_PRESETS.intro.hemiIntensity;
  private desiredKeyIntensity = STAGE_PRESETS.intro.keyIntensity;
  private desiredFloorTint = new THREE.Color().copy(STAGE_PRESETS.intro.floorTint);
  private desiredStarOpacity = STAGE_PRESETS.intro.starOpacity;
  private desiredSoftboxIntensity = STAGE_PRESETS.intro.softboxIntensity;
  private desiredBackdropTint = new THREE.Color().copy(STAGE_PRESETS.intro.backdropTint);

  private cameraAutoPilot = true;
  private activeTimeline: gsap.core.Timeline | null = null;
  private giftOpeningRunning = false;

  // Panoramic curved cyclorama sky/salon backdrop + dual-texture crossfade shader
  private textureLoader = new THREE.TextureLoader();
  private backdropTextures: Partial<Record<BackdropKey, THREE.Texture>> = {};
  private activeBackdropKey: BackdropKey = 'skyAtelierIvory';
  private backdropFallbackTex: THREE.DataTexture;
  private backdropMat: THREE.ShaderMaterial;
  private backdropMesh: THREE.Mesh;
  private backdropBlend = 1;
  private transitionExposureBoost = 0;

  // Shared texture/material packs + lazy on-demand stage dioramas
  private textures: ReturnType<typeof createProceduralTexturePack>;
  private mats: ReturnType<typeof createLuxuryMaterialLibrary>;
  private giftBox: GiftBoxAssembly | null = null;
  private roseGarden: RoseGardenZone | null = null;
  private letterEnv: LetterEnvelope3D | null = null;
  private wishUniverse: WishUniverseZone | null = null;
  private memoryGallery: MemoryGalleryZone | null = null;
  private cake: BirthdayCake3D | null = null;
  private finaleSanctuary: FinaleSanctuaryZone | null = null;

  // Ambient particles & petals
  private petalsMesh: THREE.InstancedMesh;
  private petalStates: PetalPhysicsState[] = [];
  private goldPoints: THREE.Points;
  private fountainPoints: THREE.Points;
  private fountainVelocities: Float32Array;
  private fountainActive = false;
  private cakeCelebrated = false;
  private starPoints: THREE.Points;
  private starMat: THREE.PointsMaterial;

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private lastHoverCheck = 0;
  private pointerDownPos = { x: 0, y: 0 };

  private disposables = new Set<Disposable>();

  // Optional cinematic post-processing (bloom + vignette); null on low-end devices
  // HDRI state
  private pmrem: THREE.PMREMGenerator | null = null;
  private hdriTextures: Partial<Record<HdriKey, { bg: THREE.Texture; env: THREE.Texture }>> = {};
  private hdriLoading = new Set<HdriKey>();
  private activeHdriKey: HdriKey | null = null;
  private shownHdriKey: HdriKey | null = null;
  private hdriFade = { bg: 0 };
  private desiredEnvIntensity = 1.4;
  private desiredBgIntensity = 1.7;
  private bgColor = new THREE.Color();
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  constructor(
    container: HTMLElement,
    callbacksRef: { current: WorldCallbacks },
    reducedMotion: boolean
  ) {
    this.container = container;
    this.callbacksRef = callbacksRef;
    this.reducedMotion = reducedMotion;
    this.quality = detectQualitySettings();

    // 1. Single Shared Crisp Renderer (No white-out bloom pass; native 60fps performance)
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(height, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: this.quality.antialias,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.quality.dpr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.9;
    this.renderer.shadowMap.enabled = this.quality.shadowsEnabled;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 2. Scene, Sky, Fog & Calibrated Studio Environment Reflection
    this.scene = new THREE.Scene();
    this.bgColor.copy(STAGE_PRESETS.intro.skyColor);
    this.scene.background = this.bgColor;
    this.scene.fog = new THREE.FogExp2(
      STAGE_PRESETS.intro.skyColor.getHex(),
      STAGE_PRESETS.intro.fogDensity
    );

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const pmremGenerator = this.pmrem;
    const roomEnv = new RoomEnvironment();
    const envTex = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    this.scene.environment = envTex;
    this.disposables.add(envTex);

    // 3. Camera & OrbitControls with responsive portrait framing
    this.camera = new THREE.PerspectiveCamera(
      width < 768 ? 50 : 42,
      aspect,
      0.1,
      140
    );
    this.applyStageCameraForViewport('intro', aspect);
    this.smoothedCamPos.copy(this.desiredCamPos);
    this.camera.position.set(
      this.desiredCamPos.x + 0.3,
      this.desiredCamPos.y + 0.4,
      this.desiredCamPos.z + 1.15
    );

    this.setupPostProcessing(width, height);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.currentLookAt.copy(this.desiredLookAt);
    this.controls.target.copy(this.desiredLookAt);
    this.controls.enableDamping = !this.quality.isSoftwareGl;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.8;
    this.controls.maxDistance = 14.5;
    this.controls.minPolarAngle = Math.PI * 0.16;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.addEventListener('start', () => {
      if (!this.giftOpeningRunning) {
        this.cameraAutoPilot = false;
      }
    });

    // 4. Fast Studio Lighting Rig (Key + Analytic Rose Fill + Rim Sheen + Desktop Softbox)
    this.hemiLight = new THREE.HemisphereLight(
      STAGE_PRESETS.intro.hemiSky,
      STAGE_PRESETS.intro.hemiGround,
      STAGE_PRESETS.intro.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF3E0', STAGE_PRESETS.intro.keyIntensity);
    this.keyLight.position.set(5.4, 9.6, 5.8);
    this.keyLight.castShadow = this.quality.shadowsEnabled;
    if (this.quality.shadowsEnabled) {
      this.keyLight.shadow.mapSize.width = this.quality.shadowMapSize;
      this.keyLight.shadow.mapSize.height = this.quality.shadowMapSize;
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 32;
      this.keyLight.shadow.camera.left = -9;
      this.keyLight.shadow.camera.right = 9;
      this.keyLight.shadow.camera.top = 9;
      this.keyLight.shadow.camera.bottom = -9;
      this.keyLight.shadow.radius = 2.5;
      this.keyLight.shadow.bias = -0.0004;
      this.keyLight.shadow.normalBias = 0.018;
    }
    this.scene.add(this.keyLight);

    // Lightweight analytic wrap fill for zero-lag mobile & mid-tier GPUs
    this.softFillLight = new THREE.DirectionalLight('#FFEAF2', 0.24);
    this.softFillLight.position.set(-5.4, 4.6, 5.2);
    this.scene.add(this.softFillLight);

    // Back/rim light illuminates blush velvet Charlie sheen halo & satin edges
    this.rimLight = new THREE.DirectionalLight('#FFE4F0', 0.52);
    this.rimLight.position.set(-6.8, 6.4, -7.2);
    this.scene.add(this.rimLight);

    if (this.quality.rectAreaLightsEnabled && !this.quality.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      this.softboxKey = new THREE.RectAreaLight(
        '#FFF4E4',
        STAGE_PRESETS.intro.softboxIntensity,
        6.0,
        4.5
      );
      this.softboxKey.position.set(-4.8, 4.4, 4.6);
      this.softboxKey.lookAt(0, 1.4, 0);
      this.scene.add(this.softboxKey);
    }

    // 5. Procedural Textures & Shared Luxury Material Library
    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTexturePack(this.maxAnisotropy);
    this.mats = createLuxuryMaterialLibrary(this.textures);

    // 6. Crisp Proportion-Balanced Panoramic Cyclorama Backdrop with Subtle Horizon Feather
    const backdropGeo = new THREE.CylinderGeometry(
      32,
      32,
      38,
      60,
      1,
      true,
      Math.PI * 0.52,
      Math.PI * 0.96
    );
    const fallbackData = new Uint8Array([245, 234, 227, 255]);
    this.backdropFallbackTex = new THREE.DataTexture(fallbackData, 1, 1, THREE.RGBAFormat);
    this.backdropFallbackTex.colorSpace = THREE.SRGBColorSpace;
    this.backdropFallbackTex.needsUpdate = true;

    this.backdropMat = new THREE.ShaderMaterial({
      uniforms: {
        uTexPrev: { value: this.backdropFallbackTex },
        uTexNext: { value: this.backdropFallbackTex },
        uBlend: { value: 1.0 },
        uTint: { value: new THREE.Color('#FFFFFF') },
        uSkyColor: { value: new THREE.Color().copy(STAGE_PRESETS.intro.skyColor) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexPrev;
        uniform sampler2D uTexNext;
        uniform float uBlend;
        uniform vec3 uTint;
        uniform vec3 uSkyColor;
        varying vec2 vUv;
        void main() {
          vec2 uv = vec2(1.0 - vUv.x, vUv.y);
          vec4 c0 = texture2D(uTexPrev, uv);
          vec4 c1 = texture2D(uTexNext, uv);
          float t = smoothstep(0.0, 1.0, clamp(uBlend, 0.0, 1.0));
          vec3 panRgb = mix(c0.rgb, c1.rgb, t) * uTint;
          // Preserve crisp lower floor/garden artwork while gently feathering only extreme edges
          float hBlend = smoothstep(0.0, 0.09, vUv.y);
          float sideFade = smoothstep(0.0, 0.045, vUv.x) * smoothstep(1.0, 0.955, vUv.x);
          vec3 finalRgb = mix(uSkyColor, panRgb, hBlend * sideFade);
          gl_FragColor = vec4(finalRgb, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      side: THREE.BackSide,
      fog: false,
      transparent: false,
      depthWrite: false,
    });
    this.backdropMesh = new THREE.Mesh(backdropGeo, this.backdropMat);
    this.backdropMesh.position.set(0, 11.4, 2.0);
    this.backdropMesh.renderOrder = -2;
    this.scene.add(this.backdropMesh);
    this.disposables.add(backdropGeo);
    this.disposables.add(this.backdropFallbackTex);
    this.disposables.add(this.backdropMat);
    this.applyBackdrop('skyAtelierIvory');

    // 7. Sculpted Architectural Travertine Terrace Dais + Gold Medallion Trim + Open-Vista Wing Columns
    const terraceGeo = new THREE.CylinderGeometry(11.4, 11.8, 0.28, 72);
    const terraceMesh = new THREE.Mesh(terraceGeo, this.mats.pearlStudioFloor);
    terraceMesh.position.set(0, -0.14, 0);
    terraceMesh.receiveShadow = this.quality.shadowsEnabled;
    this.scene.add(terraceMesh);
    this.disposables.add(terraceGeo);

    // Soft contact-shadow blob under the central gift box / cake so objects feel grounded
    this.addContactShadow(0, 0, 2.5, 0.38);

    const floorEdgeGeo = new THREE.TorusGeometry(11.4, 0.052, 12, 84);
    floorEdgeGeo.rotateX(Math.PI / 2);
    const floorEdgeMesh = new THREE.Mesh(floorEdgeGeo, this.mats.champagneGold);
    floorEdgeMesh.position.y = 0.015;
    this.scene.add(floorEdgeMesh);
    this.disposables.add(floorEdgeGeo);

    const innerInlayGeo = new THREE.TorusGeometry(8.2, 0.024, 8, 72);
    innerInlayGeo.rotateX(Math.PI / 2);
    const innerInlayMesh = new THREE.Mesh(innerInlayGeo, this.mats.champagneGold);
    innerInlayMesh.position.y = 0.012;
    this.scene.add(innerInlayMesh);
    this.disposables.add(innerInlayGeo);

    // 8 slender wing colonnade pillars framing the sides without obstructing the panoramic vista center
    const colCount = 8;
    const rotColGeo = new THREE.CylinderGeometry(0.22, 0.28, 4.9, 14);
    const rotBaseGeo = new THREE.BoxGeometry(0.78, 0.36, 0.78);
    const rotCapGeo = new THREE.BoxGeometry(0.76, 0.24, 0.76);
    const rotColInst = new THREE.InstancedMesh(rotColGeo, this.mats.ivoryPorcelain, colCount);
    const rotBaseInst = new THREE.InstancedMesh(rotBaseGeo, this.mats.ivoryPorcelain, colCount);
    const rotCapInst = new THREE.InstancedMesh(rotCapGeo, this.mats.champagneGold, colCount);
    rotColInst.castShadow = this.quality.shadowsEnabled;
    rotColInst.receiveShadow = this.quality.shadowsEnabled;
    const wingAngles = [
      Math.PI * 0.05,
      Math.PI * 0.13,
      Math.PI * 0.21,
      Math.PI * 0.29,
      Math.PI * 0.71,
      Math.PI * 0.79,
      Math.PI * 0.87,
      Math.PI * 0.95,
    ];
    const rotRadius = 11.15;
    for (let i = 0; i < colCount; i++) {
      const ang = wingAngles[i];
      const rx = Math.cos(ang) * rotRadius;
      const rz = -Math.sin(ang) * rotRadius + 0.6;
      _dummy.position.set(rx, 0.18, rz);
      _dummy.rotation.set(0, ang, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      rotBaseInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(rx, 2.63, rz);
      _dummy.updateMatrix();
      rotColInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(rx, 5.18, rz);
      _dummy.updateMatrix();
      rotCapInst.setMatrixAt(i, _dummy.matrix);
    }
    this.scene.add(rotBaseInst, rotColInst, rotCapInst);
    this.disposables.add(rotColGeo);
    this.disposables.add(rotBaseGeo);
    this.disposables.add(rotCapGeo);
    this.disposables.add(rotColInst);
    this.disposables.add(rotBaseInst);
    this.disposables.add(rotCapInst);

    // 8. Adaptive Local-Stage Petals, Golden Dust, Fountain & Twilight Starfield
    const petalCount = this.quality.petalCount;
    const petalGeo = new THREE.PlaneGeometry(0.22, 0.26);
    const petalMat = new THREE.MeshBasicMaterial({
      map: this.textures.petalTexture,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.petalsMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
    this.petalsMesh.frustumCulled = false;
    this.scene.add(this.petalsMesh);
    this.disposables.add(petalGeo);
    this.disposables.add(petalMat);
    this.disposables.add(this.petalsMesh);

    for (let i = 0; i < petalCount; i++) {
      this.petalStates.push({
        pos: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          0.8 + Math.random() * 6.5,
          (Math.random() - 0.5) * 14
        ),
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.45,
          -0.25 - Math.random() * 0.35,
          (Math.random() - 0.5) * 0.45
        ),
        rot: new THREE.Euler(
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2
        ),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 2.2,
          (Math.random() - 0.5) * 1.8,
          (Math.random() - 0.5) * 2.1
        ),
        phase: Math.random() * Math.PI * 2,
        mass: 0.72 + Math.random() * 0.45,
        scale: 0.78 + Math.random() * 0.44,
        restTimer: 0,
      });
    }

    const dustCount = this.quality.dustCount;
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 16;
      dustPos[i * 3 + 1] = 0.5 + Math.random() * 6.5;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.2,
      map: this.textures.sparkleSprite,
      color: new THREE.Color('#E8BD68'),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.goldPoints = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.goldPoints);
    this.disposables.add(dustGeo);
    this.disposables.add(dustMat);

    const fountainCount = this.quality.fountainCount;
    const fGeo = new THREE.BufferGeometry();
    const fPos = new Float32Array(fountainCount * 3);
    this.fountainVelocities = new Float32Array(fountainCount * 3);
    fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
    const fMat = new THREE.PointsMaterial({
      size: 0.26,
      map: this.textures.sparkleSprite,
      color: new THREE.Color('#FFD98C'),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.fountainPoints = new THREE.Points(fGeo, fMat);
    this.fountainPoints.visible = false;
    this.scene.add(this.fountainPoints);
    this.disposables.add(fGeo);
    this.disposables.add(fMat);

    const starCount = this.quality.starCount;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 44;
      starPos[i * 3 + 1] = 3.5 + Math.random() * 16;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 38 - 6;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({
      size: 0.24,
      map: this.textures.sparkleSprite,
      color: new THREE.Color('#FFF4DA'),
      transparent: true,
      opacity: STAGE_PRESETS.intro.starOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starPoints = new THREE.Points(starGeo, this.starMat);
    this.scene.add(this.starPoints);
    this.disposables.add(starGeo);
    this.disposables.add(this.starMat);

    // 9. Lazily construct ONLY the initial stage diorama ('intro')
    this.syncZonesForStage('intro');
    this.scheduleBackdropPreload();
    this.applyStageHdri('intro');
    window.setTimeout(() => {
      (['venice', 'night'] as HdriKey[]).forEach((k) => this.loadHdri(k));
    }, 1200);

    this.raycaster.layers.set(1);
    this.bindEvents();
    this.startLoop();
  }

  private getViewportAspect(): number {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    return w / Math.max(h, 1);
  }

  private applyStageCameraForViewport(stage: ExperienceStage, aspect = this.getViewportAspect()) {
    const preset = STAGE_PRESETS[stage];
    const portraitScale = aspect < 0.78 ? 1.24 : aspect < 1.0 ? 1.12 : 1.0;
    this.desiredCamPos.set(
      preset.pos.x * (aspect < 0.78 ? 0.92 : 1),
      preset.pos.y + (aspect < 0.78 ? 0.25 : 0),
      preset.pos.z * portraitScale
    );
    this.desiredLookAt.copy(preset.look);
  }

  private scheduleBackdropPreload() {
    const keys: BackdropKey[] = [
      'skyRoseConservatory',
      'skyCelestialTwilight',
      'skyCandlelitSalon',
      'finaleNightBloom',
    ];
    this.preloadTimerId = window.setTimeout(() => {
      if (this.destroyed) return;
      keys.forEach((key) => {
        if (!this.backdropTextures[key]) {
          this.loadBackdropTexture(key);
        }
      });
    }, 550);
  }

  private loadBackdropTexture(key: BackdropKey) {
    const src = GENERATED_ARTWORK[key];
    this.textureLoader.load(src, (tex) => {
      if (this.destroyed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = Math.min(8, this.maxAnisotropy);
      this.backdropTextures[key] = tex;
      if (this.activeBackdropKey === key) {
        this.transitionToBackdropTexture(tex);
      }
    });
  }

  private transitionToBackdropTexture(tex: THREE.Texture) {
    const uniforms = this.backdropMat.uniforms;
    const prevTex =
      uniforms.uTexNext.value === this.backdropFallbackTex
        ? tex
        : this.backdropBlend >= 0.5
          ? (uniforms.uTexNext.value as THREE.Texture)
          : (uniforms.uTexPrev.value as THREE.Texture);

    if (uniforms.uTexNext.value === tex) return;

    uniforms.uTexPrev.value = prevTex;
    uniforms.uTexNext.value = tex;
    this.backdropBlend = prevTex === tex ? 1 : 0;
    uniforms.uBlend.value = this.backdropBlend;
  }

  private applyBackdrop(key: BackdropKey) {
    this.activeBackdropKey = key;
    const cached = this.backdropTextures[key];
    if (cached) {
      this.transitionToBackdropTexture(cached);
      return;
    }
    this.loadBackdropTexture(key);
  }

  private buildFinaleSanctuary(): FinaleSanctuaryZone {
    const localDisposables = new Set<Disposable>();
    const track = (...items: Disposable[]) => items.forEach((d) => localDisposables.add(d));
    const finaleGroup = new THREE.Group();

    const shadowGeo = new THREE.PlaneGeometry(8.2, 3.8);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.56,
    });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.015, -1.5);
    finaleGroup.add(shadow);
    track(shadowGeo, shadowMat);

    // Double-ribbed 18k Champagne-Gold Sanctuary Arch + Fluted Marble Pedestal Columns
    const outerArchGeo = new THREE.TorusGeometry(3.48, 0.065, 14, 56, Math.PI);
    const outerArch = new THREE.Mesh(outerArchGeo, this.mats.champagneGold);
    outerArch.position.set(0, 1.38, -1.5);
    finaleGroup.add(outerArch);

    const innerArchGeo = new THREE.TorusGeometry(3.26, 0.036, 12, 56, Math.PI);
    const innerArch = new THREE.Mesh(innerArchGeo, this.mats.champagneGold);
    innerArch.position.set(0, 1.38, -1.5);
    finaleGroup.add(innerArch);

    const colGeo = new THREE.CylinderGeometry(0.13, 0.19, 1.42, 20);
    const colInstanced = new THREE.InstancedMesh(colGeo, this.mats.ivoryPorcelain, 2);
    const capGeo = new THREE.TorusGeometry(0.16, 0.025, 10, 24);
    capGeo.rotateX(Math.PI / 2);
    const capInstanced = new THREE.InstancedMesh(capGeo, this.mats.champagneGold, 2);

    [-3.37, 3.37].forEach((x, idx) => {
      _dummy.position.set(x, 0.71, -1.5);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      colInstanced.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(x, 1.4, -1.5);
      _dummy.updateMatrix();
      capInstanced.setMatrixAt(idx, _dummy.matrix);
    });
    colInstanced.instanceMatrix.needsUpdate = true;
    capInstanced.instanceMatrix.needsUpdate = true;
    colInstanced.computeBoundingSphere();
    capInstanced.computeBoundingSphere();
    finaleGroup.add(colInstanced, capInstanced);
    track(outerArchGeo, innerArchGeo, colGeo, capGeo, colInstanced, capInstanced);

    // Sculpted Blush-Pearl & Ivory Rose Blossoms + Glowing Halo Sconces Arching Overhead
    const bloomOuterGeo = new THREE.SphereGeometry(0.22, 12, 10);
    bloomOuterGeo.scale(1.12, 0.85, 1.05);
    const bloomInnerGeo = new THREE.SphereGeometry(0.14, 10, 8);
    const leafGeo = new THREE.SphereGeometry(0.16, 8, 6);
    leafGeo.scale(1.4, 0.4, 0.8);

    const roseCount = 13;
    const bloomOuterInst = new THREE.InstancedMesh(bloomOuterGeo, this.mats.rosePetalPink, roseCount);
    const bloomInnerInst = new THREE.InstancedMesh(bloomInnerGeo, this.mats.rosePetalIvory, roseCount);
    const leafInst = new THREE.InstancedMesh(leafGeo, this.mats.leafSage, roseCount);

    const haloMat = new THREE.SpriteMaterial({
      map: this.textures.glowHaloSprite,
      color: new THREE.Color('#FFDFA8'),
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    for (let i = 0; i < roseCount; i++) {
      const a = (i / (roseCount - 1)) * Math.PI;
      const bx = Math.cos(a) * 3.37;
      const by = 1.38 + Math.sin(a) * 3.37;

      _dummy.position.set(bx, by, -1.42);
      _dummy.rotation.set(0, 0, a - Math.PI / 2);
      _dummy.scale.setScalar(i % 2 === 0 ? 1.15 : 0.88);
      _dummy.updateMatrix();
      bloomOuterInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(bx, by, -1.36);
      _dummy.updateMatrix();
      bloomInnerInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(bx * 1.04, by + 0.04, -1.52);
      _dummy.rotation.set(0.2, 0, a);
      _dummy.scale.setScalar(1.05);
      _dummy.updateMatrix();
      leafInst.setMatrixAt(i, _dummy.matrix);

      if (i % 2 === 0) {
        const sp = new THREE.Sprite(haloMat);
        sp.position.set(bx, by, -1.35);
        sp.scale.set(1.9, 1.9, 1);
        finaleGroup.add(sp);
      }
    }
    bloomOuterInst.instanceMatrix.needsUpdate = true;
    bloomInnerInst.instanceMatrix.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
    bloomOuterInst.computeBoundingSphere();
    bloomInnerInst.computeBoundingSphere();
    leafInst.computeBoundingSphere();
    finaleGroup.add(leafInst, bloomOuterInst, bloomInnerInst);
    track(
      bloomOuterGeo,
      bloomInnerGeo,
      leafGeo,
      haloMat,
      bloomOuterInst,
      bloomInnerInst,
      leafInst
    );

    return {
      root: finaleGroup,
      dispose: () => {
        localDisposables.forEach((d) => d.dispose());
        localDisposables.clear();
      },
    };
  }

  private syncZonesForStage(stage: ExperienceStage) {
    const needGift = stage === 'intro' || stage === 'reveal';
    const needGarden = stage === 'garden';
    const needLetter = stage === 'letter';
    const needWishes = stage === 'wishes';
    const needGallery = stage === 'gallery';
    const needCake = stage === 'cake';
    const needFinale = stage === 'voice' || stage === 'finale';

    let mountedNew = false;

    if (needGift && !this.giftBox) {
      this.giftBox = createGiftBoxAssembly(this.mats, this.textures);
      this.scene.add(this.giftBox.root);
      mountedNew = true;
    }
    if (needGarden && !this.roseGarden) {
      this.roseGarden = createRoseGardenZone(this.mats, this.textures, this.quality);
      this.scene.add(this.roseGarden.root);
      mountedNew = true;
    }
    if (needLetter && !this.letterEnv) {
      this.letterEnv = createLetterEnvelope3D(this.mats, this.textures);
      this.scene.add(this.letterEnv.root);
      mountedNew = true;
    }
    if (needWishes && !this.wishUniverse) {
      this.wishUniverse = createWishUniverseZone(this.mats, this.textures);
      this.scene.add(this.wishUniverse.root);
      mountedNew = true;
    }
    if (needGallery && !this.memoryGallery) {
      this.memoryGallery = createMemoryGalleryZone(
        this.mats,
        this.textures,
        this.maxAnisotropy
      );
      this.scene.add(this.memoryGallery.root);
      mountedNew = true;
    }
    if (needCake && !this.cake) {
      this.cake = createBirthdayCake3D(this.mats, this.textures, this.quality);
      this.scene.add(this.cake.root);
      mountedNew = true;
    }
    if (needFinale && !this.finaleSanctuary) {
      this.finaleSanctuary = this.buildFinaleSanctuary();
      this.scene.add(this.finaleSanctuary.root);
      mountedNew = true;
    }

    // Toggle visibility of cached zones for zero-hitch chapter revisiting
    if (this.giftBox) this.giftBox.root.visible = needGift;
    if (this.roseGarden) this.roseGarden.root.visible = needGarden;
    if (this.letterEnv) this.letterEnv.root.visible = needLetter;
    if (this.wishUniverse) this.wishUniverse.root.visible = needWishes;
    if (this.memoryGallery) this.memoryGallery.root.visible = needGallery;
    if (this.cake) this.cake.root.visible = needCake;
    if (this.finaleSanctuary) this.finaleSanctuary.root.visible = needFinale;

    this.petalsMesh.visible = true;

    if (mountedNew && !this.quality.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    // Flush delta spike from first-visit compile so camera glide starts smoothly
    this.clock.getDelta();
  }

  private getActiveClickableTargets(): THREE.Object3D[] {
    if (this.currentStage === 'intro' && this.giftBox) {
      return [this.giftBox.hitTarget];
    }
    if (this.currentStage === 'garden' && this.roseGarden) {
      return this.roseGarden.hitTargets;
    }
    if (this.currentStage === 'letter' && this.letterEnv) {
      return [this.letterEnv.hitTarget];
    }
    if (this.currentStage === 'wishes' && this.wishUniverse) {
      return this.wishUniverse.hitTargets;
    }
    if (this.currentStage === 'gallery' && this.memoryGallery) {
      return this.memoryGallery.hitTargets;
    }
    if (this.currentStage === 'cake' && this.cake) {
      return this.cake.hitTargets;
    }
    return [];
  }

  private updatePointer(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 64) return;

    const targets = this.getActiveClickableTargets();
    if (targets.length === 0) return;

    this.updatePointer(e.clientX, e.clientY);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length === 0) return;

    const { interactiveType, interactiveId } = hits[0].object.userData as {
      interactiveType: string;
      interactiveId: number | string;
    };

    if (interactiveType === 'giftBox') {
      this.callbacksRef.current.onGiftClicked?.();
    } else if (interactiveType === 'gardenFountain') {
      this.roseGarden?.triggerGardenBloom();
      this.callbacksRef.current.onGardenFountainClicked?.();
    } else if (interactiveType === 'letterEnvelope') {
      this.callbacksRef.current.onLetterEnvelopeClicked?.();
    } else if (interactiveType === 'wishOrb') {
      this.callbacksRef.current.onWishSelected?.(Number(interactiveId));
    } else if (interactiveType === 'galleryFrame') {
      this.callbacksRef.current.onGalleryFrameClicked?.(Number(interactiveId));
    } else if (interactiveType === 'cakeCandle' && this.cake) {
      const id = Number(interactiveId);
      const res = this.cake.blowOutCandle(id, () => {
        this.callbacksRef.current.onCandleBlown?.(id, true);
      });
      if (res.extinguished) {
        this.callbacksRef.current.onCandleBlown?.(id, false);
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 55) return;
    this.lastHoverCheck = now;

    const targets = this.getActiveClickableTargets();
    if (targets.length === 0) {
      this.renderer.domElement.style.cursor = 'grab';
      return;
    }

    this.updatePointer(e.clientX, e.clientY);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      this.renderer.domElement.style.cursor = 'pointer';
      const { interactiveType, interactiveId } = hits[0].object.userData;
      if (interactiveType === 'wishOrb' && this.wishUniverse) {
        this.wishUniverse.setHoveredOrb(Number(interactiveId));
        this.callbacksRef.current.onWishHovered?.(Number(interactiveId));
      } else {
        this.wishUniverse?.setHoveredOrb(null);
        this.callbacksRef.current.onWishHovered?.(null);
      }
    } else {
      this.renderer.domElement.style.cursor = 'grab';
      this.wishUniverse?.setHoveredOrb(null);
      this.callbacksRef.current.onWishHovered?.(null);
    }
  };

  private loadHdri(key: HdriKey, onReady?: () => void) {
    if (this.hdriTextures[key]) {
      onReady?.();
      return;
    }
    if (this.hdriLoading.has(key) || !this.pmrem) return;
    this.hdriLoading.add(key);
    const url = HDRI_FILES(this.quality.tier === 'high')[key];
    const loader: { load: HDRLoader['load'] } = url.endsWith('.hdr.jpg')
      ? (new UltraHDRLoader().setDataType(THREE.HalfFloatType) as unknown as { load: HDRLoader['load'] })
      : new HDRLoader();
    loader.load(
      url,
      (tex: THREE.Texture) => {
        this.hdriLoading.delete(key);
        if (this.destroyed || !this.pmrem) {
          tex.dispose();
          return;
        }
        tex.mapping = THREE.EquirectangularReflectionMapping;
        const env = this.pmrem.fromEquirectangular(tex).texture;
        this.hdriTextures[key] = { bg: tex, env };
        onReady?.();
      },
      undefined,
      () => {
        // Network/file problem: keep the existing artwork backdrop as a safe fallback.
        this.hdriLoading.delete(key);
      }
    );
  }

  private applyStageHdri(stage: ExperienceStage) {
    const cfg = STAGE_HDRI[stage];
    this.activeHdriKey = cfg.key;
    this.desiredEnvIntensity = cfg.env;
    this.desiredBgIntensity = cfg.bg;

    const show = () => {
      if (this.destroyed || this.activeHdriKey !== cfg.key) return;
      const pack = this.hdriTextures[cfg.key];
      if (!pack) return;
      if (this.shownHdriKey === cfg.key) {
        gsap.to(this.hdriFade, { bg: this.desiredBgIntensity, duration: 0.6, overwrite: true });
        return;
      }
      const swap = () => {
        if (this.destroyed) return;
        this.scene.background = pack.bg;
        this.scene.environment = pack.env;
        this.scene.backgroundBlurriness = 0.015;
        this.scene.backgroundRotation.y = cfg.rotY;
        this.scene.environmentRotation.y = cfg.rotY;
        this.backdropMesh.visible = false; // real HDRI replaces the painted cyclorama
        if (this.shownHdriKey === null) {
          this.scene.environmentIntensity = this.desiredEnvIntensity;
        }
        this.shownHdriKey = cfg.key;
        gsap.to(this.hdriFade, {
          bg: this.desiredBgIntensity,
          duration: this.reducedMotion ? 0.1 : 0.9,
          ease: 'power2.out',
          overwrite: true,
        });
      };
      if (this.shownHdriKey === null) {
        this.hdriFade.bg = 0;
        swap();
      } else {
        gsap.to(this.hdriFade, {
          bg: 0,
          duration: this.reducedMotion ? 0.05 : 0.38,
          ease: 'power2.in',
          overwrite: true,
          onComplete: swap,
        });
      }
    };

    this.loadHdri(cfg.key, show);
  }

  private setupPostProcessing(width: number, height: number) {
    // Software GL and low-end devices keep the plain single-pass render for performance.
    if (this.quality.tier === 'low' || this.quality.isSoftwareGl) return;

    const composer = new EffectComposer(this.renderer);
    composer.setPixelRatio(this.quality.dpr);
    composer.setSize(width, height);
    composer.addPass(new RenderPass(this.scene, this.camera));

    const isHigh = this.quality.tier === 'high';
    // Bloom at reduced resolution; high threshold so only highlights (gold, candles, sparkles) glow.
    const bloomRes = new THREE.Vector2(
      Math.round(width * (isHigh ? 0.5 : 0.35)),
      Math.round(height * (isHigh ? 0.5 : 0.35))
    );
    this.bloomPass = new UnrealBloomPass(bloomRes, isHigh ? 0.22 : 0.16, 0.55, 0.88);
    composer.addPass(this.bloomPass);

    // Soft vignette to focus the eye on the centre of the scene
    composer.addPass(
      new ShaderPass({
        uniforms: { tDiffuse: { value: null }, uStrength: { value: 0.28 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `
          uniform sampler2D tDiffuse; uniform float uStrength; varying vec2 vUv;
          void main(){
            vec4 c = texture2D(tDiffuse, vUv);
            float d = distance(vUv, vec2(0.5));
            float v = smoothstep(0.35, 0.85, d);
            c.rgb *= 1.0 - v * uStrength;
            gl_FragColor = c;
          }`,
      })
    );

    // OutputPass applies the renderer's ACES tone mapping + sRGB conversion once, at the end.
    composer.addPass(new OutputPass());
    this.composer = composer;
  }

  private addContactShadow(x: number, z: number, radius: number, opacity: number) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(40,20,30,1)');
    g.addColorStop(0.45, 'rgba(40,20,30,0.55)');
    g.addColorStop(1, 'rgba(40,20,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
      fog: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 0.012, z);
    mesh.renderOrder = -1;
    this.scene.add(mesh);
    this.disposables.add(geo);
    this.disposables.add(mat);
    this.disposables.add(tex);
  }

  private onResize = () => {
    if (this.destroyed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / Math.max(h, 1);
    this.camera.aspect = aspect;
    this.camera.fov = w < 768 ? 50 : 42;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
    if (this.cameraAutoPilot && !this.giftOpeningRunning) {
      this.applyStageCameraForViewport(this.currentStage, aspect);
    }
  };

  private onVisibilityChange = () => {
    if (this.destroyed) return;
    if (document.hidden) {
      this.isPaused = true;
      this.stopLoop();
    } else if (this.isPaused) {
      this.isPaused = false;
      this.clock.getDelta();
      this.startLoop();
    }
  };

  private bindEvents() {
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onPointerDown);
    el.addEventListener('pointerup', this.onPointerUp);
    el.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  public setStage(stage: ExperienceStage) {
    const stageChanged = this.currentStage !== stage;
    if (stageChanged && this.activeTimeline) {
      this.activeTimeline.kill();
      this.activeTimeline = null;
      this.giftOpeningRunning = false;
    }

    this.currentStage = stage;
    this.syncZonesForStage(stage);
    if (stageChanged && !this.reducedMotion) {
      this.transitionExposureBoost = -0.05;
    }

    if (stage !== 'intro' && stage !== 'reveal' && stage !== 'cake' && this.fountainActive) {
      this.fountainActive = false;
      this.fountainPoints.visible = false;
    }

    const preset = STAGE_PRESETS[stage];
    this.applyStageCameraForViewport(stage);
    if (stage === 'cake' && this.cakeCelebrated) {
      const portraitBoost = this.getViewportAspect() < 0.78 ? 1.22 : 1;
      this.desiredLookAt.set(0, 3.05, 0);
      this.desiredCamPos.set(0.08, 3.75, 6.65 * portraitBoost);
    }
    this.desiredSkyColor.copy(preset.skyColor);
    this.desiredFogDensity = preset.fogDensity;
    this.desiredHemiSky.copy(preset.hemiSky);
    this.desiredHemiGround.copy(preset.hemiGround);
    this.desiredHemiIntensity = preset.hemiIntensity;
    this.desiredKeyIntensity = preset.keyIntensity;
    this.desiredFloorTint.copy(preset.floorTint);
    this.desiredStarOpacity = preset.starOpacity;
    this.desiredSoftboxIntensity = preset.softboxIntensity;
    this.desiredBackdropTint.copy(preset.backdropTint);
    this.applyBackdrop(preset.backdropKey);
    this.applyStageHdri(stage);
    this.cameraAutoPilot = true;

    if (stage !== 'wishes') {
      this.wishUniverse?.setSelectedOrb(null);
    }
  }

  public focusWishOrb(wishId: number | null) {
    this.wishUniverse?.setSelectedOrb(wishId);
    if (wishId === null || !this.wishUniverse) {
      this.applyStageCameraForViewport('wishes');
    } else {
      const orbWorld = this.wishUniverse.getOrbWorldPosition(wishId, _vecA);
      this.desiredLookAt.copy(orbWorld);
      const portraitBoost = this.getViewportAspect() < 0.78 ? 1.22 : 1;
      this.desiredCamPos.set(
        orbWorld.x * 0.65,
        orbWorld.y + 0.12,
        orbWorld.z + 3.55 * portraitBoost
      );
    }
    this.cameraAutoPilot = true;
  }

  public setOpenedWishes(ids: number[]) {
    this.wishUniverse?.setOpenedWishes(ids);
  }

  public triggerGardenBloom() {
    this.roseGarden?.triggerGardenBloom();
  }

  public focusGalleryFrame(index: number | null) {
    if (index === null || !this.memoryGallery) {
      this.applyStageCameraForViewport('gallery');
    } else {
      this.memoryGallery.getFrameFocusPosition(index, this.desiredCamPos, this.desiredLookAt);
    }
    this.cameraAutoPilot = true;
  }

  public setLetterOpen(open: boolean) {
    this.letterEnv?.setOpenState(open);
    if (open) {
      const portraitBoost = this.getViewportAspect() < 0.78 ? 1.18 : 1;
      this.desiredCamPos.set(0, 2.55, 4.45 * portraitBoost);
      this.desiredLookAt.set(0, 2.05, 0);
    } else {
      this.applyStageCameraForViewport('letter');
    }
    this.cameraAutoPilot = true;
  }

  public triggerCakeMakeAWish(
    onComplete: () => void,
    onCandleStep?: (remaining: number) => void
  ) {
    this.syncZonesForStage('cake');
    this.cameraAutoPilot = true;
    this.activeTimeline?.kill();
    const portraitBoost = this.getViewportAspect() < 0.78 ? 1.22 : 1;
    this.desiredLookAt.set(0, 2.72, 0);
    const tl = gsap.timeline();
    this.activeTimeline = tl;
    tl.to(this.desiredCamPos, {
      x: 2.15,
      y: 3.95,
      z: 5.55 * portraitBoost,
      duration: 1.5,
      ease: 'power2.inOut',
    }).to(this.desiredCamPos, {
      x: 0.1,
      y: 3.65,
      z: 6.45 * portraitBoost,
      duration: 1.9,
      ease: 'power2.out',
    });

    this.cake?.blowOutAllWithSequence(onComplete, onCandleStep);
  }

  public setCakeCelebrated(celebrated: boolean) {
    if (this.cakeCelebrated === celebrated) return;
    this.cakeCelebrated = celebrated;

    if (celebrated && this.currentStage === 'cake') {
      this.launchCakeCelebrationSparkles();
      this.cameraAutoPilot = true;
      const portraitBoost = this.getViewportAspect() < 0.78 ? 1.22 : 1;
      this.activeTimeline?.kill();
      const tl = gsap.timeline();
      this.activeTimeline = tl;
      tl.to(
        this.desiredLookAt,
        { x: 0, y: 3.05, z: 0, duration: 1.25, ease: 'power2.out' },
        0
      ).to(
        this.desiredCamPos,
        { x: 0.08, y: 3.75, z: 6.65 * portraitBoost, duration: 1.35, ease: 'power2.out' },
        0
      );
    } else if (!celebrated && this.currentStage === 'cake') {
      this.fountainActive = false;
      this.fountainPoints.visible = false;
    }
  }

  public relightCakeCandles() {
    this.cakeCelebrated = false;
    this.fountainActive = false;
    this.fountainPoints.visible = false;
    this.cake?.relightAll();
    this.applyStageCameraForViewport('cake');
    this.cameraAutoPilot = true;
  }

  private launchCakeCelebrationSparkles() {
    this.fountainActive = true;
    this.fountainPoints.visible = true;
    const posAttr = this.fountainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const count = posAttr.count;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.25 + Math.random() * 0.75;
      posAttr.setXYZ(i, Math.cos(a) * r, 3.55 + Math.random() * 0.35, Math.sin(a) * r);
      const spread = 0.7 + Math.random() * 1.9;
      this.fountainVelocities[i * 3] = Math.cos(a) * spread;
      this.fountainVelocities[i * 3 + 1] = 2.0 + Math.random() * 2.8;
      this.fountainVelocities[i * 3 + 2] = Math.sin(a) * spread;
    }
    posAttr.needsUpdate = true;
  }

  private launchGiftBurstFountain() {
    this.fountainActive = true;
    this.fountainPoints.visible = true;
    const posAttr = this.fountainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const count = posAttr.count;
    for (let i = 0; i < count; i++) {
      posAttr.setXYZ(
        i,
        (Math.random() - 0.5) * 1.0,
        1.2 + Math.random() * 0.4,
        (Math.random() - 0.5) * 1.0
      );
      const angle = Math.random() * Math.PI * 2;
      const spread = 0.5 + Math.random() * 2.0;
      this.fountainVelocities[i * 3] = Math.cos(angle) * spread;
      this.fountainVelocities[i * 3 + 1] = 2.4 + Math.random() * 3.4;
      this.fountainVelocities[i * 3 + 2] = Math.sin(angle) * spread;
    }
    posAttr.needsUpdate = true;
  }

  public playGiftOpeningSequence(onComplete: () => void) {
    if (this.giftOpeningRunning) return;
    this.syncZonesForStage('intro');
    if (!this.giftBox) return;

    this.giftOpeningRunning = true;
    this.cameraAutoPilot = true;
    this.activeTimeline?.kill();

    const gb = this.giftBox;
    gb.envelopeGroup.visible = true;
    const portraitBoost = this.getViewportAspect() < 0.78 ? 1.2 : 1;

    const tl = gsap.timeline({
      onComplete: () => {
        this.giftOpeningRunning = false;
        onComplete();
      },
    });
    this.activeTimeline = tl;

    tl.to(this.desiredCamPos, {
      x: 0.25,
      y: 2.55,
      z: 5.15 * portraitBoost,
      duration: 0.95,
      ease: 'power2.inOut',
    });

    tl.to(
      gb.bowGroup.position,
      { y: 1.45, duration: 0.75, ease: 'power2.out' },
      '-=0.35'
    );
    tl.to(
      gb.bowGroup.rotation,
      { y: Math.PI * 0.45, duration: 0.75, ease: 'power2.out' },
      '<'
    );
    tl.to(
      gb.bowGroup.scale,
      {
        x: 0.001,
        y: 0.001,
        z: 0.001,
        duration: 0.55,
        ease: 'power2.in',
        onComplete: () => {
          gb.bowGroup.visible = false;
        },
      },
      '-=0.4'
    );

    gb.ribbonStraps.forEach((strap) => {
      tl.to(
        strap.scale,
        {
          y: 0.01,
          duration: 0.5,
          ease: 'power2.in',
          onComplete: () => {
            strap.visible = false;
          },
        },
        '<'
      );
    });

    tl.to(gb.lidPivot.rotation, {
      x: -Math.PI * 0.62,
      duration: 1.05,
      ease: 'power3.out',
    });

    tl.to(
      gb.glowSpriteMat,
      {
        opacity: 0.8,
        duration: 0.85,
        ease: 'power2.out',
        onStart: () => this.launchGiftBurstFountain(),
      },
      '-=0.7'
    );
    tl.to(gb.glowSprite.scale, { x: 4.5, y: 4.5, duration: 0.9, ease: 'power2.out' }, '<');
    tl.to(gb.lightBeamMaterial, { opacity: 0.2, duration: 0.9, ease: 'power2.out' }, '<');

    tl.to(
      gb.envelopeGroup.position,
      { y: 2.72, z: 0.48, duration: 1.15, ease: 'power2.out' },
      '-=0.3'
    );
    tl.to(
      gb.envelopeGroup.scale,
      { x: 1.15, y: 1.15, z: 1.15, duration: 1.1, ease: 'power2.out' },
      '<'
    );
    tl.to(
      this.desiredLookAt,
      { y: 2.45, z: 0.3, duration: 1.05, ease: 'power2.inOut' },
      '<'
    );

    tl.to(gb.envelopeFlapPivot.rotation, {
      x: -Math.PI * 0.82,
      duration: 0.75,
      ease: 'power2.out',
    });
    tl.to(
      gb.envelopeCardMesh.position,
      { y: 0.62, z: 0.12, duration: 0.75, ease: 'power2.out' },
      '-=0.45'
    );
    tl.to(gb.lightBeamMaterial, { opacity: 0.08, duration: 0.7 }, '<');
  }

  public resetExperience() {
    this.activeTimeline?.kill();
    this.activeTimeline = null;
    this.giftOpeningRunning = false;
    this.cakeCelebrated = false;
    this.fountainActive = false;
    this.fountainPoints.visible = false;
    this.giftBox?.reset();
    this.letterEnv?.setOpenState(false);
    this.cake?.relightAll();
    this.wishUniverse?.setSelectedOrb(null);
    this.setStage('intro');
  }

  private stopLoop() {
    this.loopGeneration++;
    this.isLoopRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  private afterDraw(cb: () => void, gen: number) {
    if (this.destroyed || this.isPaused || gen !== this.loopGeneration) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.timeoutId = window.setTimeout(() => {
        this.timeoutId = null;
        if (gen === this.loopGeneration) cb();
      }, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      this.timeoutId = null;
      if (this.destroyed || this.isPaused || gen !== this.loopGeneration) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.timeoutId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.timeoutId = window.setTimeout(() => {
          this.timeoutId = null;
          if (gen === this.loopGeneration) cb();
        }, 80);
      }
    };
    this.timeoutId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    if (this.destroyed || this.isPaused || this.isLoopRunning) return;
    this.isLoopRunning = true;
    const gen = ++this.loopGeneration;

    const tick = () => {
      this.rafId = null;
      if (this.destroyed || this.isPaused || gen !== this.loopGeneration) return;

      const delta = Math.min(this.clock.getDelta(), 0.034);
      const elapsed = this.clock.getElapsedTime();

      // 1. Dual-Stage Critically Damped Cinema Camera Glide (ease-in & ease-out, zero OrbitControls conflict)
      if (this.cameraAutoPilot) {
        const leadAlpha = 1 - Math.exp(-(this.reducedMotion ? 18 : 5.2) * delta);
        const followAlpha = 1 - Math.exp(-(this.reducedMotion ? 18 : 3.9) * delta);
        if (!this.reducedMotion && !this.giftOpeningRunning) {
          _vecA.set(
            this.desiredCamPos.x + Math.sin(elapsed * 0.34) * 0.14,
            this.desiredCamPos.y + Math.sin(elapsed * 0.48) * 0.045,
            this.desiredCamPos.z
          );
        } else {
          _vecA.copy(this.desiredCamPos);
        }
        this.smoothedCamPos.lerp(_vecA, leadAlpha);
        this.camera.position.lerp(this.smoothedCamPos, followAlpha);
        this.currentLookAt.lerp(this.desiredLookAt, followAlpha);
        this.controls.target.copy(this.currentLookAt);
        this.camera.lookAt(this.currentLookAt);
      } else {
        this.smoothedCamPos.copy(this.camera.position);
        this.controls.update();
      }

      const moodAlpha = 1 - Math.exp(-(this.reducedMotion ? 14 : 4.8) * delta);
      const fog = this.scene.fog as THREE.FogExp2;
      fog.color.lerp(this.desiredSkyColor, moodAlpha);
      this.bgColor.lerp(this.desiredSkyColor, moodAlpha);
      if (this.shownHdriKey) {
        this.scene.backgroundIntensity = this.hdriFade.bg;
        this.scene.environmentIntensity +=
          (this.desiredEnvIntensity - this.scene.environmentIntensity) * moodAlpha;
      }
      fog.density += (this.desiredFogDensity - fog.density) * moodAlpha;

      this.hemiLight.color.lerp(this.desiredHemiSky, moodAlpha);
      this.hemiLight.groundColor.lerp(this.desiredHemiGround, moodAlpha);
      this.hemiLight.intensity += (this.desiredHemiIntensity - this.hemiLight.intensity) * moodAlpha;
      this.keyLight.intensity += (this.desiredKeyIntensity - this.keyLight.intensity) * moodAlpha;
      this.softFillLight.intensity +=
        (this.desiredSoftboxIntensity * 0.42 - this.softFillLight.intensity) * moodAlpha;
      if (this.softboxKey) {
        this.softboxKey.intensity +=
          (this.desiredSoftboxIntensity - this.softboxKey.intensity) * moodAlpha;
      }
      this.mats.pearlStudioFloor.color.lerp(this.desiredFloorTint, moodAlpha);
      this.starMat.opacity += (this.desiredStarOpacity - this.starMat.opacity) * moodAlpha;

      // Smoothly cross-dissolve panoramic backdrop, horizon fog-blend, & optical cinema exposure
      const uTint = this.backdropMat.uniforms.uTint.value as THREE.Color;
      uTint.lerp(this.desiredBackdropTint, moodAlpha);
      (this.backdropMat.uniforms.uSkyColor.value as THREE.Color).copy(fog.color);
      if (this.backdropBlend < 1) {
        this.backdropBlend = Math.min(1, this.backdropBlend + delta * (this.reducedMotion ? 8 : 2.1));
        this.backdropMat.uniforms.uBlend.value = this.backdropBlend;
      }
      if (Math.abs(this.transitionExposureBoost) > 0.001) {
        this.transitionExposureBoost = THREE.MathUtils.damp(this.transitionExposureBoost, 0, 5.5, delta);
        this.renderer.toneMappingExposure = 0.9 + this.transitionExposureBoost;
      } else {
        this.renderer.toneMappingExposure = 0.9;
      }

      if (!this.reducedMotion) {
        this.starPoints.rotation.y += delta * 0.012;
      }

      // 2. Update ONLY the currently active 3D diorama
      if ((this.currentStage === 'intro' || this.currentStage === 'reveal') && this.giftBox) {
        this.giftBox.update(elapsed, this.giftOpeningRunning);
      } else if (this.currentStage === 'garden' && this.roseGarden) {
        this.roseGarden.update(elapsed, delta);
      } else if (this.currentStage === 'letter' && this.letterEnv) {
        this.letterEnv.update(elapsed);
      } else if (this.currentStage === 'wishes' && this.wishUniverse) {
        this.wishUniverse.update(elapsed, delta);
      } else if (this.currentStage === 'gallery' && this.memoryGallery) {
        this.memoryGallery.update(elapsed);
      } else if (this.currentStage === 'cake' && this.cake) {
        this.cake.update(elapsed, delta);
      }

      // 3. Drifting Rose Petals with 3D Wind Turbulence, Flutter & Stage-Aware Collisions
      if (!this.reducedMotion) {
        const petalDrag = Math.exp(-1.75 * delta);
        const isGarden = this.currentStage === 'garden';
        const isCake = this.currentStage === 'cake';

        for (let i = 0; i < this.petalStates.length; i++) {
          const p = this.petalStates[i];

          if (p.restTimer > 0) {
            p.restTimer -= delta;
            if (p.restTimer <= 0) {
              // Respawn cleanly into upper breeze stream
              p.pos.set(
                (Math.random() - 0.5) * 13.5,
                6.8 + Math.random() * 1.6,
                (Math.random() - 0.5) * 13.5 - (isGarden ? 1.5 : 0)
              );
              p.vel.set(
                (Math.random() - 0.5) * 0.4,
                -0.18 - Math.random() * 0.28,
                (Math.random() - 0.5) * 0.4
              );
              p.rotVel.set(
                (Math.random() - 0.5) * 2.2,
                (Math.random() - 0.5) * 1.8,
                (Math.random() - 0.5) * 2.1
              );
              p.restTimer = 0;
            }
          } else {
            sampleWindTurbulence(p.pos.x, p.pos.y, p.pos.z, elapsed, _windVec, isGarden ? 1.55 : 1.25);

            // Stage-specific atmospheric air currents (fountain mist updraft / warm candle thermal)
            if (isGarden) {
              const fDistSq = p.pos.x * p.pos.x + (p.pos.z + 6.0) * (p.pos.z + 6.0);
              if (fDistSq < 3.6 && p.pos.y < 3.4) {
                p.vel.y += 1.45 * delta;
              }
            } else if (isCake && !this.cakeCelebrated) {
              const cDistSq = p.pos.x * p.pos.x + p.pos.z * p.pos.z;
              if (cDistSq < 1.35 && p.pos.y > 3.1 && p.pos.y < 5.2) {
                p.vel.y += 1.65 * delta;
                p.vel.x += p.pos.x * 0.9 * delta;
                p.vel.z += p.pos.z * 0.9 * delta;
              }
            }

            // Aerodynamic flutter lift coupled to petal tilt
            const tiltLift = 0.28 + 0.48 * Math.abs(Math.cos(p.rot.x));
            const netGravity = -0.92 * p.mass + tiltLift * 0.52;
            p.vel.x = (p.vel.x + _windVec.x * delta) * petalDrag;
            p.vel.z = (p.vel.z + _windVec.z * delta) * petalDrag;
            p.vel.y = (p.vel.y + (netGravity + _windVec.y * 0.85) * delta) * Math.exp(-0.9 * delta);

            p.pos.addScaledVector(p.vel, delta);

            // Keep within stage perimeter envelope
            if (p.pos.x > 8.5) p.pos.x = -8.2;
            else if (p.pos.x < -8.5) p.pos.x = 8.2;
            if (p.pos.z > 8.5) p.pos.z = -9.5;
            else if (p.pos.z < -9.8) p.pos.z = 8.2;

            let hitSurface = false;
            if (isGarden) {
              if (collideCylinder(p.pos, p.vel, 0, -6.0, 1.54, 0, 0.38, 0.26, 0.84)) hitSurface = true;
              if (collideCylinder(p.pos, p.vel, 0, -6.0, 0.82, 0.38, 1.12, 0.26, 0.84)) hitSurface = true;
              if (collideCylinder(p.pos, p.vel, 0, -6.0, 0.42, 1.12, 1.98, 0.26, 0.84)) hitSurface = true;
              if (collideBox(p.pos, p.vel, -5.25, -2.05, 0, 0.52, -6.35, 3.35, 0.22, 0.82)) hitSurface = true;
              if (collideBox(p.pos, p.vel, 2.05, 5.25, 0, 0.52, -6.35, 3.35, 0.22, 0.82)) hitSurface = true;
              collideCylinder(p.pos, p.vel, -2.54, 1.0, 0.24, 0, 1.72, 0.32, 0.88);
              collideCylinder(p.pos, p.vel, 2.54, 1.0, 0.24, 0, 1.72, 0.32, 0.88);
              collideCylinder(p.pos, p.vel, -2.54, -4.6, 0.24, 0, 1.72, 0.32, 0.88);
              collideCylinder(p.pos, p.vel, 2.54, -4.6, 0.24, 0, 1.72, 0.32, 0.88);
            } else if (isCake) {
              if (collideCylinder(p.pos, p.vel, 0, 0, 0.88, 2.64, 3.32, 0.22, 0.8)) hitSurface = true;
              if (collideCylinder(p.pos, p.vel, 0, 0, 1.29, 1.88, 2.66, 0.22, 0.8)) hitSurface = true;
              if (collideCylinder(p.pos, p.vel, 0, 0, 1.76, 1.0, 1.9, 0.22, 0.8)) hitSurface = true;
              if (collideCylinder(p.pos, p.vel, 0, 0, 2.28, 0.0, 1.0, 0.24, 0.82)) hitSurface = true;
            }

            if (collideFloor(p.pos, p.vel, 0.035, 0.22, 0.8)) {
              hitSurface = true;
            }

            if (hitSurface && Math.abs(p.vel.y) < 0.06) {
              p.rotVel.multiplyScalar(0.84);
              p.rot.x = THREE.MathUtils.damp(p.rot.x, Math.PI * 0.5, 6.5, delta);
              if (p.vel.lengthSq() < 0.015) {
                p.restTimer = 1.1 + Math.random() * 1.1;
              }
            } else {
              p.rot.x += (p.rotVel.x + Math.sin(elapsed * 2.8 + p.phase) * 0.75) * delta;
              p.rot.y += (p.rotVel.y + _windVec.x * 0.35) * delta;
              p.rot.z += (p.rotVel.z + Math.cos(elapsed * 2.4 + p.phase) * 0.65) * delta;
            }
          }

          const fadeScale =
            p.restTimer > 0 ? p.scale * Math.min(1, p.restTimer * 1.8) : p.scale;
          _dummy.position.copy(p.pos);
          _dummy.rotation.copy(p.rot);
          _dummy.scale.setScalar(Math.max(0.01, fadeScale));
          _dummy.updateMatrix();
          this.petalsMesh.setMatrixAt(i, _dummy.matrix);
        }
        this.petalsMesh.instanceMatrix.needsUpdate = true;
        this.goldPoints.position.set(
          Math.cos(elapsed * 0.24) * 0.16,
          Math.sin(elapsed * 0.35) * 0.2,
          Math.sin(elapsed * 0.21) * 0.14
        );
      }

      // 4. Celebration / Gift Burst Fountain with Air Drag, Turbulence & Floor Bounce
      if (this.fountainActive) {
        const posAttr = this.fountainPoints.geometry.getAttribute(
          'position'
        ) as THREE.BufferAttribute;
        const sparkleDrag = Math.exp(-0.55 * delta);
        const isCake = this.currentStage === 'cake';
        for (let i = 0; i < posAttr.count; i++) {
          const ix = i * 3;
          _sparklePos.set(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
          _sparkleVel.set(
            this.fountainVelocities[ix],
            this.fountainVelocities[ix + 1],
            this.fountainVelocities[ix + 2]
          );

          sampleWindTurbulence(_sparklePos.x, _sparklePos.y, _sparklePos.z, elapsed, _windVec, 0.85);
          _sparkleVel.x = (_sparkleVel.x + _windVec.x * delta) * sparkleDrag;
          _sparkleVel.z = (_sparkleVel.z + _windVec.z * delta) * sparkleDrag;
          _sparkleVel.y = (_sparkleVel.y - 1.95 * delta) * sparkleDrag;

          _sparklePos.addScaledVector(_sparkleVel, delta);
          if (isCake) {
            collideCylinder(_sparklePos, _sparkleVel, 0, 0, 0.88, 2.64, 3.32, 0.42, 0.9);
            collideCylinder(_sparklePos, _sparkleVel, 0, 0, 1.76, 1.0, 1.9, 0.42, 0.9);
            collideCylinder(_sparklePos, _sparkleVel, 0, 0, 2.28, 0.0, 1.0, 0.42, 0.9);
          }
          collideFloor(_sparklePos, _sparkleVel, 0.04, 0.45, 0.88);

          posAttr.setXYZ(i, _sparklePos.x, _sparklePos.y, _sparklePos.z);
          this.fountainVelocities[ix] = _sparkleVel.x;
          this.fountainVelocities[ix + 1] = _sparkleVel.y;
          this.fountainVelocities[ix + 2] = _sparkleVel.z;
        }
        posAttr.needsUpdate = true;
      }

      // 5. Crisp Single-Pass Render
      if (this.composer) {
        this.composer.render(delta);
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      if (gen !== this.loopGeneration || this.destroyed || this.isPaused) return;
      if (this.quality.isSoftwareGl) {
        this.afterDraw(tick, gen);
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };

    if (this.quality.isSoftwareGl) {
      this.afterDraw(tick, gen);
    } else {
      this.rafId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.destroyed = true;
    this.stopLoop();
    if (this.preloadTimerId !== null) {
      window.clearTimeout(this.preloadTimerId);
      this.preloadTimerId = null;
    }
    this.activeTimeline?.kill();
    this.activeTimeline = null;

    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onPointerDown);
    el.removeEventListener('pointerup', this.onPointerUp);
    el.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);

    this.controls.dispose();
    this.giftBox?.dispose();
    this.roseGarden?.dispose();
    this.letterEnv?.dispose();
    this.wishUniverse?.dispose();
    this.memoryGallery?.dispose();
    this.cake?.dispose();
    this.finaleSanctuary?.dispose();

    Object.values(this.backdropTextures).forEach((tex) => tex?.dispose());
    this.backdropTextures = {};

    this.mats.dispose();
    this.textures.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.disposables.clear();
    this.composer?.dispose();
    this.composer = null;
    Object.values(this.hdriTextures).forEach((p) => {
      p?.bg.dispose();
      p?.env.dispose();
    });
    this.hdriTextures = {};
    this.pmrem?.dispose();
    this.pmrem = null;
    this.renderer.renderLists.dispose();
    this.renderer.dispose();

    if (el.parentNode) {
      el.parentNode.removeChild(el);
    }
  }
}
