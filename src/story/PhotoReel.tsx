import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { GalleryPhotoItem } from '../config/assets';
import { eyebrowOf } from './data';

const DURATION = 5400;

export function PhotoReel({
  photos,
  onDone,
  onBackdrop,
}: {
  photos: GalleryPhotoItem[];
  onDone: () => void;
  onBackdrop: (src: string) => void;
}) {
  const n = photos.length;
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const idxRef = useRef(0);
  const pRef = useRef(0);
  const pausedRef = useRef(false);
  const bars = useRef<(HTMLDivElement | null)[]>([]);
  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);

  const paint = useCallback(() => {
    bars.current.forEach((b, i) => {
      if (!b) return;
      const v = i < idxRef.current ? 1 : i === idxRef.current ? pRef.current : 0;
      b.style.transform = `scaleX(${v})`;
    });
  }, []);

  const go = useCallback(
    (to: number) => {
      if (to >= n) {
        onDone();
        return;
      }
      const next = Math.max(0, to);
      idxRef.current = next;
      pRef.current = 0;
      setIdx(next);
      paint();
    },
    [n, onDone, paint]
  );

  useEffect(() => {
    if (!n) return;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(t - last, 60);
      last = t;
      if (!pausedRef.current) {
        pRef.current += dt / DURATION;
        if (pRef.current >= 1) go(idxRef.current + 1);
      }
      paint();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [n, go, paint]);

  useEffect(() => {
    if (photos[idx]) onBackdrop(photos[idx].src);
  }, [idx, photos, onBackdrop]);

  const setHold = (v: boolean) => {
    pausedRef.current = v;
    setPaused(v);
  };

  const onDown = () => {
    held.current = false;
    holdTimer.current = window.setTimeout(() => {
      held.current = true;
      setHold(true);
    }, 220);
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    if (held.current) {
      setHold(false);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    go(x < 0.33 ? idxRef.current - 1 : idxRef.current + 1);
  };

  if (!n) return null;
  const photo = photos[idx];

  return (
    <div
      className="absolute inset-0 select-none touch-none"
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerLeave={() => {
        if (holdTimer.current) window.clearTimeout(holdTimer.current);
        if (held.current) setHold(false);
      }}
    >
      <AnimatePresence>
        <motion.div
          key={photo.id}
          className="absolute inset-0 overflow-hidden"
          initial={{ opacity: 0, filter: 'blur(14px)' }}
          animate={{ opacity: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, filter: 'blur(6px)' }}
          transition={{ duration: 1.1, ease: 'easeInOut' }}
        >
          <img
            src={photo.src}
            alt=""
            draggable={false}
            className={`kb kb-${idx % 4} absolute inset-0 w-full h-full object-cover`}
            style={{ animationPlayState: paused ? 'paused' : 'running', objectPosition: '50% 30%' }}
          />
        </motion.div>
      </AnimatePresence>

      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/60 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-[#0d070b] via-[#0d070b]/70 to-transparent pointer-events-none" />

      {/* story bars */}
      <div className="absolute top-3 inset-x-3 flex gap-1 z-20">
        {photos.map((p, i) => (
          <div key={p.id} className="h-[3px] flex-1 rounded-full bg-white/25 overflow-hidden">
            <div
              ref={(el) => {
                bars.current[i] = el;
              }}
              className="h-full w-full bg-white origin-left"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`cap-${photo.id}`}
          className="absolute inset-x-0 bottom-0 px-7 pb-12 pointer-events-none z-10"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, delay: 0.35 }}
        >
          <p className="text-[10px] tracking-[0.34em] text-[#e8c27a] mb-2">
            {String(idx + 1).padStart(2, '0')} / {String(n).padStart(2, '0')} · {eyebrowOf(photo.slotLabel).toUpperCase()}
          </p>
          <p className="text-[27px] leading-[1.15] italic font-medium text-white drop-shadow-[0_2px_16px_rgba(0,0,0,.7)] font-[family-name:var(--font-serif)]">
            {photo.caption}
          </p>
          <p className="mt-4 text-[11px] text-white/45">Tap sides to move · hold to pause</p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
