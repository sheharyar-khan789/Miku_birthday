import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SECTION_04_WISHES_HEADER, WISHES_LIST } from '../config/birthdayContent';
import { NextButton } from './Letter';

// hand-placed so the sky feels natural, not like a grid
const SPOTS = [
  { x: 14, y: 24, s: 1.0 }, { x: 52, y: 17, s: 1.15 }, { x: 84, y: 28, s: 0.9 },
  { x: 30, y: 40, s: 0.85 }, { x: 68, y: 44, s: 1.05 }, { x: 12, y: 58, s: 1.1 },
  { x: 46, y: 62, s: 0.95 }, { x: 82, y: 64, s: 1.0 }, { x: 28, y: 78, s: 0.9 }, { x: 64, y: 80, s: 1.1 },
];

/** Night-sky lanterns: tap each one to light it and read the dua inside. */
export function Wishes({ onNext }: { onNext: () => void }) {
  const wishes = useMemo(() => WISHES_LIST.filter((w) => w.text), []);
  const [lit, setLit] = useState<Set<number>>(new Set());
  const [open, setOpen] = useState<number | null>(null);
  const all = lit.size >= wishes.length;

  const tap = (i: number) => {
    setLit((s) => new Set(s).add(i));
    setOpen(i);
  };

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{ backgroundImage: 'url(/assets/hdri/moonless_golf_2k.hdr.jpg)', backgroundSize: 'auto 100%', backgroundPosition: '62% 100%', filter: 'brightness(1.7) saturate(1.2)' }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#05030a] via-[#0a0610]/60 to-[#0d070b]/40" />
      {Array.from({ length: 46 }).map((_, i) => (
        <span key={i} className="absolute rounded-full bg-white" style={{
          left: `${(i * 37) % 100}%`, top: `${(i * 53) % 55}%`, width: 1 + (i % 3) * 0.7, height: 1 + (i % 3) * 0.7,
          opacity: 0.35 + (i % 5) * 0.12, animation: `bars ${2 + (i % 4)}s ease-in-out ${(i % 7) * 0.3}s infinite`,
        }} />
      ))}

      <div className="absolute inset-x-0 top-12 z-20 text-center px-6">
        <h2 className="text-[clamp(20px,6.2vw,26px)] font-semibold whitespace-nowrap">{SECTION_04_WISHES_HEADER.title}</h2>
        <p className="mt-1.5 text-[12px] text-white/65">Har lantern ko tap karke roshan karo 🏮</p>
        <p className="mt-2 text-[11px] tracking-[0.3em] text-[#e8c27a]">{lit.size} / {wishes.length}</p>
      </div>

      <div className="absolute inset-x-0 top-[150px] bottom-[84px]">
      {wishes.map((w, i) => {
        const sp = SPOTS[i % SPOTS.length];
        const on = lit.has(i);
        return (
          <motion.button
            key={w.id}
            onClick={() => tap(i)}
            aria-label={`Open ${w.title}`}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2 outline-none"
            style={{ left: `${sp.x}%`, top: `${6 + ((sp.y - 17) / 63) * 86}%` }}
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: [0, -10, 0] }}
            transition={{ opacity: { delay: 0.3 + i * 0.12, duration: 1.2 }, y: { duration: 4 + (i % 4), repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 } }}
            whileTap={{ scale: 0.92 }}
          >
            <Lantern on={on} scale={sp.s} />
          </motion.button>
        );
      })}
      </div>

      <div className="absolute inset-x-0 bottom-9 z-20 flex justify-center">
        <AnimatePresence mode="wait">
          {all ? (
            <motion.div key="go" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}><NextButton onClick={onNext} label="Cake  🎂" /></motion.div>
          ) : (
            <motion.button key="skip" onClick={onNext} className="text-[12px] text-white/50 underline underline-offset-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              Aage chalein
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {open !== null && (
          <motion.div
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 px-6 backdrop-blur-[3px]"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
          >
            <motion.div
              className="glass w-full max-w-[350px] rounded-[28px] px-7 py-9 text-center shadow-[0_0_80px_rgba(255,180,90,.35)]"
              initial={{ scale: 0.7, y: 40, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 22 }}
            >
              <p className="text-[11px] tracking-[0.34em] text-[#e8c27a]">{wishes[open].title.toUpperCase()}</p>
              <div className="mx-auto my-4 h-px w-12 bg-[#e8c27a]/60" />
              <p className="text-[22px] leading-[1.5] italic font-[family-name:var(--font-serif)] font-medium">{wishes[open].text}</p>
              <p className="mt-6 text-[11px] text-white/45">Tap karke band karein</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Lantern({ on, scale }: { on: boolean; scale: number }) {
  return (
    <div style={{ transform: `scale(${scale})` }} className="relative">
      <div
        className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity duration-1000"
        style={{ background: 'radial-gradient(circle, rgba(255,170,70,.75), rgba(255,140,40,.25) 45%, transparent 70%)', opacity: on ? 1 : 0.28 }}
      />
      <svg width="54" height="76" viewBox="0 0 54 76" className="relative">
        <defs>
          <linearGradient id={`lb${on}`} x1="0" x2="1">
            <stop offset="0" stopColor={on ? '#ff9a3c' : '#6f3a2a'} />
            <stop offset=".5" stopColor={on ? '#ffe19a' : '#a8663f'} />
            <stop offset="1" stopColor={on ? '#ff8a2a' : '#5e2f22'} />
          </linearGradient>
        </defs>
        <line x1="27" y1="0" x2="27" y2="10" stroke="#d9b36a" strokeWidth="1.5" />
        <rect x="14" y="8" width="26" height="6" rx="3" fill="#d9b36a" />
        <path d="M14 14 Q2 40 14 62 L40 62 Q52 40 40 14Z" fill={`url(#lb${on})`} />
        <path d="M18 18 Q10 40 19 58" stroke="#fff" strokeOpacity={on ? 0.5 : 0.18} strokeWidth="2" fill="none" />
        <rect x="14" y="62" width="26" height="6" rx="3" fill="#d9b36a" />
        <line x1="27" y1="68" x2="27" y2="76" stroke="#d9b36a" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
