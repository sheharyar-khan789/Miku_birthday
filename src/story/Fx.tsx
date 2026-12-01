import { useEffect, useRef } from 'react';

/** Floating golden dust motes: very cheap, adds depth to every scene. */
export function Dust({ count = 36 }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext('2d')!;
    let raf = 0;
    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ps = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.8,
      s: 0.012 + Math.random() * 0.03,
      p: Math.random() * 6.28,
    }));
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.y -= p.s * dt;
        p.p += dt;
        if (p.y < -0.05) {
          p.y = 1.05;
          p.x = Math.random();
        }
        const a = 0.25 + 0.35 * Math.sin(p.p * 1.7);
        const x = (p.x + Math.sin(p.p * 0.6) * 0.012) * w;
        const g = ctx.createRadialGradient(x, p.y * h, 0, x, p.y * h, p.r * 4);
        g.addColorStop(0, `rgba(255,224,160,${Math.max(a, 0.05)})`);
        g.addColorStop(1, 'rgba(255,224,160,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - p.r * 4, p.y * h - p.r * 4, p.r * 8, p.r * 8);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [count]);
  return <canvas ref={ref} className="absolute inset-0 w-full h-full pointer-events-none" />;
}

/** Confetti / sparkle burst. Increase `fire` to launch a new burst. */
export function Confetti({ fire, from = 0.5 }: { fire: number; from?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const parts = useRef<
    { x: number; y: number; vx: number; vy: number; r: number; rot: number; vr: number; c: string; life: number }[]
  >([]);
  const raf = useRef(0);

  useEffect(() => {
    if (!fire) return;
    const c = ref.current!;
    const ctx = c.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = c.clientWidth;
    const h = c.clientHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ['#f6d98f', '#f4a6bf', '#ffffff', '#e87fa1', '#c99a45', '#ffd6e2'];
    for (let i = 0; i < 110; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const sp = 380 + Math.random() * 620;
      parts.current.push({
        x: w * from,
        y: h * 0.62,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 3 + Math.random() * 5,
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 12,
        c: colors[(Math.random() * colors.length) | 0],
        life: 1,
      });
    }
    cancelAnimationFrame(raf.current);
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.04);
      last = t;
      ctx.clearRect(0, 0, w, h);
      parts.current = parts.current.filter((p) => p.life > 0 && p.y < h + 40);
      for (const p of parts.current) {
        p.vy += 780 * dt;
        p.vx *= 0.992;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.life -= dt * 0.28;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(Math.min(p.life * 1.6, 1), 0);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
        ctx.restore();
      }
      if (parts.current.length) raf.current = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, w, h);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [fire, from]);

  return <canvas ref={ref} className="absolute inset-0 w-full h-full pointer-events-none z-30" />;
}

/** Looping fireworks for the finale. */
export function Fireworks() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = c.clientWidth;
    const h = c.clientHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    type P = { x: number; y: number; vx: number; vy: number; life: number; c: string };
    let sparks: P[] = [];
    const rockets: { x: number; y: number; vy: number; ty: number; c: string }[] = [];
    const palette = ['#ffd98a', '#ff9db9', '#ffffff', '#ffb36b', '#d9a0ff'];
    let nextLaunch = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      if (t > nextLaunch) {
        nextLaunch = t + 700 + Math.random() * 900;
        rockets.push({
          x: w * (0.15 + Math.random() * 0.7),
          y: h,
          vy: -(520 + Math.random() * 180),
          ty: h * (0.12 + Math.random() * 0.3),
          c: palette[(Math.random() * palette.length) | 0],
        });
      }
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy * dt;
        ctx.fillStyle = r.c;
        ctx.fillRect(r.x - 1, r.y, 2, 8);
        if (r.y <= r.ty) {
          for (let k = 0; k < 46; k++) {
            const a = (k / 46) * Math.PI * 2;
            const sp = 90 + Math.random() * 140;
            sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: r.c });
          }
          rockets.splice(i, 1);
        }
      }
      sparks = sparks.filter((s) => s.life > 0);
      for (const s of sparks) {
        s.vy += 90 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.985;
        s.life -= dt * 0.7;
        ctx.globalAlpha = Math.max(s.life, 0);
        ctx.fillStyle = s.c;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 1.8, 0, 6.3);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="absolute inset-0 w-full h-full pointer-events-none" />;
}

export function Atmosphere() {
  return (
    <>
      <div className="vignette" />
      <div className="film-grain" />
    </>
  );
}

/** Falling rose petals with 3D-style flutter. `burst` > 0 releases an extra gust. */
export function Petals({ burst = 0, density = 26 }: { burst?: number; density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const extra = useRef(0);
  useEffect(() => {
    if (burst) extra.current += 38;
  }, [burst]);

  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = c.clientWidth;
    const h = c.clientHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    type P = { x: number; y: number; s: number; vy: number; ph: number; sw: number; rot: number; vr: number; hue: number };
    const make = (fromTop: boolean): P => ({
      x: Math.random() * w,
      y: fromTop ? -20 - Math.random() * 80 : Math.random() * h,
      s: 7 + Math.random() * 11,
      vy: 26 + Math.random() * 38,
      ph: Math.random() * 6.28,
      sw: 18 + Math.random() * 40,
      rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 2.4,
      hue: Math.random(),
    });
    const ps: P[] = Array.from({ length: density }, () => make(false));
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.05);
      last = t;
      while (extra.current > 0) {
        ps.push(make(true));
        extra.current -= 1;
      }
      ctx.clearRect(0, 0, w, h);
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.ph += dt * 1.6;
        p.y += p.vy * dt * (ps.length > density ? 1.6 : 1);
        p.x += Math.sin(p.ph) * p.sw * dt;
        p.rot += p.vr * dt;
        if (p.y > h + 30) {
          if (ps.length > density) ps.splice(i, 1);
          else Object.assign(p, make(true));
          continue;
        }
        const flip = Math.cos(p.ph * 1.3); // fake 3D flutter
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, 0.35 + Math.abs(flip) * 0.65);
        const g = ctx.createRadialGradient(0, -p.s * 0.2, 1, 0, 0, p.s);
        const light = flip > 0 ? [255, 190, 205] : [226, 112, 148];
        g.addColorStop(0, `rgb(${light[0]},${light[1]},${light[2]})`);
        g.addColorStop(1, `rgb(${Math.round(light[0] * 0.62)},${Math.round(light[1] * 0.4)},${Math.round(light[2] * 0.5)})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, -p.s);
        ctx.bezierCurveTo(p.s * 0.95, -p.s * 0.7, p.s * 0.85, p.s * 0.55, 0, p.s);
        ctx.bezierCurveTo(-p.s * 0.85, p.s * 0.55, -p.s * 0.95, -p.s * 0.7, 0, -p.s);
        ctx.fill();
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [density]);
  return <canvas ref={ref} className="absolute inset-0 w-full h-full pointer-events-none z-20" />;
}
