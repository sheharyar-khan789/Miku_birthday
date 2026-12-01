import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { GalleryPhotoItem } from '../config/assets';
import { eyebrowOf } from './data';
import { NextButton } from './Letter';

const TILT = [-3.2, 2.4, -1.4, 3.1, -2.2, 1.6, -3, 2.8];

/** Polaroid memory wall: tap a photo to bring it forward, swipe to flip through. */
export function MemoryWall({ photos, onNext }: { photos: GalleryPhotoItem[]; onNext: () => void }) {
  const [open, setOpen] = useState<number | null>(null);

  const step = (d: number) => setOpen((o) => (o === null ? o : (o + d + photos.length) % photos.length));

  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 overflow-y-auto no-scrollbar px-4 pb-32 pt-24">
        <div className="mb-7 text-center">
          <p className="text-[10px] tracking-[0.4em] text-[#e8c27a]">MEMORY WALL</p>
          <h2 className="mt-2 text-[clamp(24px,7.4vw,30px)] font-semibold">Yaadon ki deewar 📸</h2>
          <p className="mt-1.5 text-[12px] text-white/60">Kisi bhi photo par tap karo</p>
        </div>

        <div className="mx-auto grid max-w-[420px] grid-cols-2 gap-x-3 gap-y-6">
          {photos.map((p, i) => (
            <motion.button
              key={p.id}
              onClick={() => setOpen(i)}
              aria-label={`Open photo ${i + 1}`}
              className={`bg-[#fffaf3] p-2 pb-9 text-left shadow-[0_14px_30px_rgba(0,0,0,.5)] outline-none ${i % 2 ? 'mt-6' : ''}`}
              initial={{ opacity: 0, y: 60, rotate: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, y: 0, rotate: TILT[i % TILT.length], scale: 1 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ type: 'spring', stiffness: 120, damping: 16, delay: (i % 2) * 0.12 }}
              whileTap={{ scale: 0.96 }}
            >
              <motion.img layoutId={`wall-${p.id}`} src={p.src} alt="" draggable={false} loading="lazy"
                className="aspect-[3/4] w-full rounded-[2px] object-cover" />
              <span className="absolute bottom-2 left-3 right-3 truncate font-script text-[19px] leading-none text-[#5a3a46]">
                {eyebrowOf(p.slotLabel)}
              </span>
            </motion.button>
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0d070b] via-[#0d070b]/80 to-transparent" />
      <div className="absolute inset-x-0 bottom-8 flex justify-center"><NextButton onClick={onNext} label="Rose garden  →" /></div>

      <AnimatePresence>
        {open !== null && photos[open] && (
          <motion.div
            className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/80 px-5 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
          >
            <motion.div
              key={photos[open].id}
              className="w-full max-w-[340px] bg-[#fffaf3] p-3 pb-12 shadow-[0_30px_90px_rgba(0,0,0,.7)] relative"
              drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.6}
              onDragEnd={(_, info) => { if (info.offset.x < -60) step(1); else if (info.offset.x > 60) step(-1); }}
              onClick={(e) => e.stopPropagation()}
              initial={{ rotate: 2 }} animate={{ rotate: 0 }}
            >
              <motion.img layoutId={`wall-${photos[open].id}`} src={photos[open].src} alt="" draggable={false}
                className="aspect-[3/4] max-h-[62vh] w-full rounded-[2px] object-cover" />
              <p className="absolute inset-x-4 bottom-3 text-center font-script text-[22px] leading-tight text-[#5a3a46]">
                {photos[open].caption}
              </p>
            </motion.div>
            <p className="mt-5 text-[11px] tracking-[0.3em] text-white/50">{open + 1} / {photos.length} · SWIPE ↔</p>
            <div className="mt-4 flex gap-3" onClick={(e) => e.stopPropagation()}>
              <button onClick={() => step(-1)} className="glass h-11 w-11 rounded-full text-lg" aria-label="Previous">‹</button>
              <button onClick={() => setOpen(null)} className="glass h-11 rounded-full px-5 text-[12px] tracking-[0.18em]">CLOSE</button>
              <button onClick={() => step(1)} className="glass h-11 w-11 rounded-full text-lg" aria-label="Next">›</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
