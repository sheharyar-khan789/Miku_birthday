export type QualityTier = 'high' | 'medium' | 'low';

export interface QualitySettings {
  tier: QualityTier;
  isSoftwareGl: boolean;
  isMobile: boolean;
  dpr: number;
  antialias: boolean;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  rectAreaLightsEnabled: boolean;
  petalCount: number;
  dustCount: number;
  starCount: number;
  fountainCount: number;
  confettiCount: number;
  roseCount: number;
  butterflyCount: number;
}

export function detectQualitySettings(): QualitySettings {
  const isMobile =
    window.innerWidth < 768 ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  const isSoftwareGl = (() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  })();

  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 4;

  let tier: QualityTier = 'high';
  if (isSoftwareGl || cores <= 2 || mem <= 2) {
    tier = 'low';
  } else if (isMobile || cores <= 4 || mem <= 4) {
    tier = 'medium';
  }

  if (tier === 'low') {
    return {
      tier,
      isSoftwareGl,
      isMobile,
      dpr: 1,
      antialias: false,
      shadowsEnabled: false,
      shadowMapSize: 512,
      rectAreaLightsEnabled: false,
      petalCount: 12,
      dustCount: 36,
      starCount: 90,
      fountainCount: 60,
      confettiCount: 48,
      roseCount: 10,
      butterflyCount: 3,
    };
  }

  if (tier === 'medium') {
    return {
      tier,
      isSoftwareGl,
      isMobile,
      dpr: Math.min(window.devicePixelRatio || 1, 1.85),
      antialias: true,
      shadowsEnabled: true,
      shadowMapSize: 1024,
      rectAreaLightsEnabled: false,
      petalCount: 16,
      dustCount: 56,
      starCount: 130,
      fountainCount: 84,
      confettiCount: 68,
      roseCount: 14,
      butterflyCount: 4,
    };
  }

  return {
    tier,
    isSoftwareGl,
    isMobile,
    dpr: Math.min(window.devicePixelRatio || 1, 2.0),
    antialias: true,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    rectAreaLightsEnabled: true,
    petalCount: 24,
    dustCount: 96,
    starCount: 200,
    fountainCount: 120,
    confettiCount: 96,
    roseCount: 18,
    butterflyCount: 5,
  };
}
