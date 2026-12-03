import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SECTION_FORTUNE } from '../config/birthdayContent';
import { NextButton } from './Letter';
import { haptic, sfxChime, sfxCrack } from './sfx';

/** Crack a fortune cookie, read a playful birthday prediction, crack another. */
export function Fortune({ onNext }: { onNext: () => void }) {
  // shuffled once so cookies never repeat until all are read
  const deck = useMemo(() => [...SECTION_FORTUNE.fortunes].sort(() => Math.random() - 0.5), []);
  const [n, setN] = useState(0);
  const [cracked, setCracked] = useState(false);
  const busy = useRef(false);

  const crack = () => {
    if (cracked || busy.current) return;
    sfxCrack();
    haptic([10, 30, 20]);
    setCracked(true);
    window.setTimeout(() => sfxChime(4), 380);
  };
  const again = () => {
    busy.current = true;
    setCracked(false);
    window.setTimeout(() => {
      setN((x) => x + 1);
      busy.current = false;
    }, 450);
  };

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
      <div className="absolute inset-0 bg-gradient-to-b from-[#1d0f14]/88 via-[#2b1612]/80 to-[#0d070b]/95" />
      <div className="relative z-10 flex w-full flex-col items-center">
        <p className="text-[10px] tracking-[0.4em] text-[#e8c27a]">{SECTION_FORTUNE.eyebrow}</p>
        <h2 className="mt-2 max-w-[320px] text-[clamp(24px,7.4vw,30px)] font-semibold leading-tight">{SECTION_FORTUNE.title}</h2>
        <p className="mt-1.5 text-[12px] text-white/65">{cracked ? `Cookie #${n + 1}` : SECTION_FORTUNE.subtitle}</p>

        <button onClick={crack} aria-label="Crack the fortune cookie" className="relative mt-8 h-[260px] w-[300px] outline-none">
          {/* glow */}
          <div className="absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffb85c]/25 blur-3xl" />

          {/* fortune slip */}
          <AnimatePresence>
            {cracked && (
              <motion.div
                key={`slip-${n}`}
                className="absolute left-1/2 top-[46%] z-20 w-[290px] -translate-x-1/2 -translate-y-1/2 rounded-md px-5 py-4 text-[#3b2530] shadow-[0_12px_40px_rgba(0,0,0,.45)]"
                style={{ background: 'linear-gradient(180deg,#fffaf3,#f4e6d2)' }}
                initial={{ scaleX: 0.05, opacity: 0, y: 30 }}
                animate={{ scaleX: 1, opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: 0.25, type: 'spring', stiffness: 160, damping: 18 }}
              >
                <p className="font-[family-name:var(--font-serif)] text-[19px] font-medium italic leading-snug">{deck[n % deck.length]}</p>
                <p className="mt-2 text-[9px] tracking-[0.3em] text-[#a67a2e]">LUCKY NUMBER · {6 + ((n * 7) % 40)}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* cookie halves */}
          <motion.div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
            animate={cracked ? {} : { rotate: [-3, 3, -3], scale: [1, 1.03, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <div className="relative h-[120px] w-[200px]">
              <motion.div
                className="absolute inset-0"
                style={{ clipPath: 'inset(0 50% 0 0)' }}
                animate={cracked ? { x: -95, y: 60, rotate: -38 } : { x: 0, y: 0, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 140, damping: 14 }}
              >
                <CookieSvg />
              </motion.div>
              <motion.div
                className="absolute inset-0"
                style={{ clipPath: 'inset(0 0 0 50%)' }}
                animate={cracked ? { x: 95, y: 60, rotate: 38 } : { x: 0, y: 0, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 140, damping: 14 }}
              >
                <CookieSvg />
              </motion.div>
            </div>
          </motion.div>
          {cracked &&
            Array.from({ length: 10 }).map((_, k) => (
              <motion.span
                key={`${n}-${k}`}
                className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-[#d9a04e]"
                initial={{ x: 0, y: 0, opacity: 1 }}
                animate={{ x: (k - 5) * 18, y: 90 + (k % 3) * 20, opacity: 0 }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
              />
            ))}
        </button>

        <div className="mt-6 flex h-28 flex-col items-center gap-3">
          {cracked && (
            <motion.div className="flex flex-col items-center gap-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}>
              <button onClick={again} className="glass rounded-full px-5 py-2.5 text-[12px] tracking-[0.14em]">
                🥠 {SECTION_FORTUNE.againLabel}
              </button>
              <NextButton onClick={onNext} label={SECTION_FORTUNE.ctaLabel} />
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

function CookieSvg() {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full drop-shadow-[0_14px_22px_rgba(0,0,0,.45)]">
      <defs>
        <radialGradient id="ck" cx="40%" cy="30%" r="80%">
          <stop offset="0" stopColor="#ffe2a6" />
          <stop offset=".55" stopColor="#e7a955" />
          <stop offset="1" stopColor="#b8732c" />
        </radialGradient>
      </defs>
      <path d="M10 70 Q20 8 100 10 Q180 8 190 70 Q160 58 130 84 Q112 100 100 76 Q88 100 70 84 Q40 58 10 70Z" fill="url(#ck)" />
      <path d="M100 14 Q104 45 100 76" stroke="#b8732c" strokeOpacity=".55" strokeWidth="2" fill="none" />
      <path d="M40 30 Q70 18 96 22" stroke="#fff" strokeOpacity=".4" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}
