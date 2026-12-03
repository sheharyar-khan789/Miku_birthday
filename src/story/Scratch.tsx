import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SECTION_SCRATCH } from '../config/birthdayContent';
import { Confetti } from './Fx';
import { NextButton } from './Letter';
import { haptic, sfxTada } from './sfx';

/** Gold scratch-off card hiding a little birthday "prize". */
export function Scratch({ onNext }: { onNext: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [started, setStarted] = useState(false);
  const [fire, setFire] = useState(0);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = c.clientWidth;
    const h = c.clientHeight;
    c.width = w * dpr;
    c.height = h * dpr;
    ctx.scale(dpr, dpr);

    // brushed gold foil
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#f6dea2');
    g.addColorStop(0.45, '#d6ad5c');
    g.addColorStop(0.7, '#f3d38c');
    g.addColorStop(1, '#b8863a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.12})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
    }
    ctx.strokeStyle = 'rgba(120,80,20,.35)';
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(90,55,15,.75)';
    ctx.textAlign = 'center';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('✦  SCRATCH HERE  ✦', w / 2, h / 2 - 4);
    ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ungli se ragdo', w / 2, h / 2 + 16);

    let down = false;
    let lastPt: { x: number; y: number } | null = null;
    let moves = 0;
    let finished = false;

    const pos = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const scratch = (p: { x: number; y: number }) => {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 52;
      ctx.beginPath();
      ctx.moveTo((lastPt ?? p).x, (lastPt ?? p).y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      lastPt = p;
      if (++moves % 8 === 0) {
        haptic(4);
        check();
      }
    };
    const check = () => {
      if (finished) return;
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      let clear = 0;
      let total = 0;
      for (let i = 3; i < data.length; i += 64) {
        total++;
        if (data[i] < 40) clear++;
      }
      if (clear / total > 0.4) {
        finished = true;
        setRevealed(true);
        setFire((f) => f + 1);
        sfxTada();
        haptic([30, 50, 30]);
      }
    };
    const onDown = (e: PointerEvent) => {
      down = true;
      lastPt = null;
      setStarted(true);
      c.setPointerCapture(e.pointerId);
      scratch(pos(e));
    };
    const onMove = (e: PointerEvent) => down && scratch(pos(e));
    const onUp = () => {
      down = false;
      lastPt = null;
      check();
    };
    c.addEventListener('pointerdown', onDown);
    c.addEventListener('pointermove', onMove);
    c.addEventListener('pointerup', onUp);
    c.addEventListener('pointercancel', onUp);
    return () => {
      c.removeEventListener('pointerdown', onDown);
      c.removeEventListener('pointermove', onMove);
      c.removeEventListener('pointerup', onUp);
      c.removeEventListener('pointercancel', onUp);
    };
  }, []);

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
      <div className="absolute inset-0 bg-gradient-to-b from-[#1d0f14]/90 via-[#2b1612]/80 to-[#0d070b]/95" />
      <div className="relative z-10 flex flex-col items-center">
        <p className="text-[10px] tracking-[0.4em] text-[#e8c27a]">{SECTION_SCRATCH.eyebrow}</p>
        <h2 className="mt-2 text-[clamp(26px,8vw,32px)] font-semibold">{SECTION_SCRATCH.title}</h2>
        <p className="mt-1.5 max-w-[280px] text-[12px] text-white/65">{SECTION_SCRATCH.subtitle}</p>

        <motion.div
          className="relative mt-8 h-[230px] w-[min(330px,86vw)] overflow-hidden rounded-[24px] shadow-[0_30px_80px_rgba(0,0,0,.55),0_0_60px_rgba(232,194,122,.18)]"
          initial={{ opacity: 0, y: 30, rotate: -2 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {/* the prize underneath */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center px-6 text-[#3b2530]"
            style={{ background: 'radial-gradient(circle at 50% 30%, #fffaf3, #f6e4cf)' }}
          >
            <p className="text-[9px] tracking-[0.32em] text-[#a67a2e]">{SECTION_SCRATCH.prizeKicker}</p>
            <p className="mt-2 font-[family-name:var(--font-serif)] text-[27px] font-semibold leading-tight whitespace-nowrap">{SECTION_SCRATCH.prizeTitle}</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-[#5a3a46]">{SECTION_SCRATCH.prizeText}</p>
          </div>
          <motion.canvas
            ref={canvas}
            className="absolute inset-0 h-full w-full cursor-pointer touch-none"
            animate={revealed ? { opacity: 0 } : { opacity: 1 }}
            transition={{ duration: 0.8 }}
            style={{ pointerEvents: revealed ? 'none' : 'auto' }}
          />
          {!started && (
            <motion.div
              className="pointer-events-none absolute bottom-6 left-1/2 text-[30px]"
              animate={{ x: [-50, 40, -50], y: [0, -8, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              👆
            </motion.div>
          )}
        </motion.div>

        <div className="mt-9 h-12">
          <AnimatePresence>
            {revealed && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
                <NextButton onClick={onNext} label={SECTION_SCRATCH.ctaLabel} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <Confetti fire={fire} />
    </div>
  );
}
