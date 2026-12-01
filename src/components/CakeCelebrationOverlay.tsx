import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';

interface CakeCelebrationOverlayProps {
  visible: boolean;
  cakeCelebrated: boolean;
}

const FLOATING_SUBTITLES = [
  'My Dear Miku 🎂✨',
  'Sweetest Wishes for Mali 💝✨',
  'Keep Shining Always, Miku 🌸✨',
] as const;

type ParticleShape = 'ribbon' | 'petal' | 'sparkle';

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  aspect: number;
  color: string;
  shape: ParticleShape;
  rotation: number;
  rotationSpeed: number;
  tilt: number;
  tiltSpeed: number;
  swayPhase: number;
  swayAmp: number;
  age: number;
  maxAge: number;
}

const CONFETTI_COLORS = [
  '#F6DFB0', // Champagne Gold
  '#D8B77B', // Warm Gold
  '#F2B8CD', // Blush Rose
  '#E9C8D6', // Soft Rose
  '#FFFDFB', // Warm Ivory
  '#E89EB8', // Rose Quartz
] as const;

export function CakeCelebrationOverlay({
  visible,
  cakeCelebrated,
}: CakeCelebrationOverlayProps) {
  const [subtitleIndex, setSubtitleIndex] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hasTriggeredRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const waveTimerRef = useRef<number | null>(null);
  const particlesRef = useRef<ConfettiParticle[]>([]);

  useEffect(() => {
    if (!visible) {
      setSubtitleIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setSubtitleIndex((prev) => (prev + 1) % FLOATING_SUBTITLES.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [visible]);

  useEffect(() => {
    const stopConfetti = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (waveTimerRef.current !== null) {
        window.clearTimeout(waveTimerRef.current);
        waveTimerRef.current = null;
      }
      particlesRef.current = [];
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    if (!cakeCelebrated) {
      hasTriggeredRef.current = false;
      stopConfetti();
      return;
    }

    if (!visible || hasTriggeredRef.current) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    hasTriggeredRef.current = true;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resizeCanvas = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const spawnBurst = (
      originXRatio: number,
      originYRatio: number,
      count: number,
      speedScale: number
    ) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ox = w * originXRatio;
      const oy = h * originYRatio;

      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.15;
        const speed = (180 + Math.random() * 340) * speedScale;
        const roll = Math.random();
        const shape: ParticleShape =
          roll < 0.52 ? 'ribbon' : roll < 0.82 ? 'petal' : 'sparkle';

        particlesRef.current.push({
          x: ox + (Math.random() - 0.5) * 32,
          y: oy + (Math.random() - 0.5) * 18,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: shape === 'sparkle' ? 4 + Math.random() * 4 : 6 + Math.random() * 6,
          aspect: shape === 'ribbon' ? 1.7 + Math.random() * 0.7 : 1.25,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          shape,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 7,
          tilt: Math.random() * Math.PI * 2,
          tiltSpeed: 3 + Math.random() * 5,
          swayPhase: Math.random() * Math.PI * 2,
          swayAmp: 18 + Math.random() * 36,
          age: 0,
          maxAge: 3.6 + Math.random() * 1.6,
        });
      }
    };

    // Wave 1: Triple celebratory fountain (left crest, center crown, right crest)
    spawnBurst(0.24, 0.28, 34, 0.95);
    spawnBurst(0.5, 0.22, 42, 1.05);
    spawnBurst(0.76, 0.28, 34, 0.95);

    // Wave 2: Gentle shimmering second gold & petal shower
    waveTimerRef.current = window.setTimeout(() => {
      waveTimerRef.current = null;
      spawnBurst(0.38, 0.2, 26, 0.85);
      spawnBurst(0.62, 0.2, 26, 0.85);
    }, 440);

    let lastTime = performance.now();
    const startTime = lastTime;

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.04);
      const elapsed = (now - startTime) / 1000;
      lastTime = now;

      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const list = particlesRef.current;
      const horizDrag = Math.exp(-1.45 * dt);

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.age += dt;
        if (p.age >= p.maxAge) {
          list.splice(i, 1);
          continue;
        }

        const tumble = Math.cos(p.tilt);
        const flatArea = 0.25 + 0.75 * Math.abs(tumble);

        // Multi-octave 2D spatial wind turbulence + eddy gusts
        const nx = p.x * 0.0045;
        const ny = p.y * 0.0045;
        const gustX =
          Math.sin(elapsed * 0.95 + ny * 2.2) * 85 +
          Math.cos(nx * 2.6 - elapsed * 1.7 + p.swayPhase * 0.2) * 48;
        const gustY =
          Math.cos(elapsed * 1.15 + nx * 2.4) * 34 +
          Math.sin(ny * 2.8 + elapsed * 1.6) * 22;

        // Aerodynamic flutter lift + variable drag by tilt angle
        const flutterGlide = Math.sin(p.tilt) * p.swayAmp * 1.45;
        const verticalDrag = Math.exp(-(0.75 + flatArea * 1.55) * dt);

        p.vx = (p.vx + (gustX + flutterGlide) * dt) * horizDrag;
        p.vy = (p.vy + (255 - flatArea * 55 + gustY) * dt) * verticalDrag;

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Soft horizontal viewport boundary bounce
        if (p.x < 10) {
          p.x = 10;
          if (p.vx < 0) p.vx = -p.vx * 0.45;
        } else if (p.x > w - 10) {
          p.x = w - 10;
          if (p.vx > 0) p.vx = -p.vx * 0.45;
        }

        // Soft floor bounce & surface slide friction before fading out
        if (p.y >= h - 14) {
          p.y = h - 14;
          if (p.vy > 28) {
            p.vy = -p.vy * 0.28;
          } else {
            p.vy = 0;
          }
          p.vx *= 0.86;
          p.rotationSpeed *= 0.88;
          p.tiltSpeed *= 0.85;
        } else {
          p.rotation += (p.rotationSpeed + gustX * 0.018) * dt;
          p.tilt += p.tiltSpeed * dt;
        }

        const lifeProgress = p.age / p.maxAge;
        const fadeIn = Math.min(1, p.age * 8);
        const fadeOut = lifeProgress > 0.72 ? Math.max(0, 1 - (lifeProgress - 0.72) / 0.28) : 1;
        const alpha = fadeIn * fadeOut * 0.92;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'ribbon') {
          const rw = p.size * p.aspect;
          const rh = p.size * Math.max(0.24, Math.abs(tumble));
          ctx.fillRect(-rw * 0.5, -rh * 0.5, rw, rh);
        } else if (p.shape === 'petal') {
          ctx.beginPath();
          ctx.ellipse(
            0,
            0,
            p.size * 0.62,
            p.size * 0.38 * Math.max(0.3, Math.abs(tumble)),
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
        } else {
          // 4-point star glint
          const r = p.size * (0.65 + 0.35 * Math.abs(tumble));
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.quadraticCurveTo(0, 0, r, 0);
          ctx.quadraticCurveTo(0, 0, 0, r);
          ctx.quadraticCurveTo(0, 0, -r, 0);
          ctx.quadraticCurveTo(0, 0, 0, -r);
          ctx.fill();
        }
        ctx.restore();
      }

      if (list.length > 0) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      stopConfetti();
    };
  }, [cakeCelebrated, visible]);

  return (
    <AnimatePresence>
      {visible && (
        <div
          key="cake-celebration-root"
          className="pointer-events-none fixed inset-0 z-25 overflow-hidden"
          aria-live="polite"
        >
          {/* Particle Confetti Canvas Layer */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none fixed inset-0 w-full h-full z-25"
            aria-hidden="true"
          />

          {/* Floating Typography Overlay Above Cake */}
          <motion.div
            key="cake-celebration-overlay"
            initial={{ opacity: 0, y: 24, scale: 0.86 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 210, damping: 18 }}
            className="pointer-events-none fixed inset-x-0 top-15 sm:top-18 z-30 flex justify-center px-3"
          >
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
              className="relative max-w-xl w-full text-center px-5 sm:px-9 py-3 sm:py-3.5 rounded-3xl bg-[radial-gradient(ellipse_at_center,rgba(36,16,32,0.88)_0%,rgba(22,10,20,0.68)_65%,rgba(22,10,20,0.22)_100%)] border border-[#E8C582]/60 shadow-[0_18px_50px_rgba(223,190,126,0.28)]"
            >
              <div className="flex items-center justify-center gap-2.5 mb-1">
                <span className="h-px w-8 bg-[#DFBE7E]/75" aria-hidden="true" />
                <Sparkles className="w-3.5 h-3.5 text-[#F6DFB0]" aria-hidden="true" />
                <span className="text-[10px] sm:text-[11px] tracking-[0.26em] uppercase font-semibold text-[#E8CFA0]">
                  Make A Wish Come True
                </span>
                <Sparkles className="w-3.5 h-3.5 text-[#F6DFB0]" aria-hidden="true" />
                <span className="h-px w-8 bg-[#DFBE7E]/75" aria-hidden="true" />
              </div>

              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-wide text-[#F9E4B7] drop-shadow-[0_3px_14px_rgba(216,183,123,0.5)]">
                HAPPY BIRTHDAY, MALAIKA!
              </h2>

              <div className="h-7 sm:h-8 flex items-center justify-center overflow-hidden mt-0.5">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={subtitleIndex}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.4, ease: 'easeOut' }}
                    className="font-display italic text-lg sm:text-2xl text-[#FFFDF9]"
                  >
                    {FLOATING_SUBTITLES[subtitleIndex]}
                  </motion.p>
                </AnimatePresence>
              </div>

              <p className="text-[11px] tracking-[0.22em] uppercase text-[#E8CFA0]/85 mt-0.5">
                Malaika · Mali · Miku
              </p>
            </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
