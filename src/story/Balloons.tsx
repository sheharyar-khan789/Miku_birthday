import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SECTION_BALLOONS } from '../config/birthdayContent';
import { Confetti } from './Fx';
import { NextButton } from './Letter';
import { haptic, sfxChime, sfxPop, sfxTada } from './sfx';

const COLORS = [
  ['#ff8fb1', '#d94c7a'],
  ['#ffe08a', '#d9a53b'],
  ['#ffc2d4', '#e27a9b'],
  ['#c9a2ff', '#8a5ad6'],
  ['#ffb48a', '#e0703f'],
  ['#9fe3d3', '#3fa98d'],
  ['#ff9d9d', '#d64c4c'],
  ['#a9d1ff', '#4f8fd9'],
];

// hand-placed spots (%), so it looks like a real bunch, not a grid
const SPOTS = [
  { x: 20, y: 22 }, { x: 52, y: 14 }, { x: 81, y: 25 }, { x: 34, y: 46 },
  { x: 68, y: 49 }, { x: 16, y: 70 }, { x: 50, y: 74 }, { x: 83, y: 72 },
];

/** Pop every balloon: each one hides a letter of her name. */
export function Balloons({ onNext }: { onNext: () => void }) {
  const letters = useMemo(() => SECTION_BALLOONS.word.split(''), []);
  const [popped, setPopped] = useState<Set<number>>(new Set());
  const [fire, setFire] = useState(0);
  const done = popped.size >= letters.length;

  const pop = (i: number) => {
    if (popped.has(i)) return;
    sfxPop();
    haptic(18);
    const next = new Set(popped).add(i);
    setPopped(next);
    window.setTimeout(() => sfxChime(next.size), 140);
    if (next.size >= letters.length) {
      window.setTimeout(() => {
        sfxTada();
        haptic([30, 60, 30]);
        setFire((f) => f + 1);
      }, 420);
    }
  };

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#2a1320]/70 via-[#1a0c14]/40 to-[#0d070b]/85" />

      <div className="relative z-20 px-6 pt-16 text-center">
        <p className="text-[10px] tracking-[0.4em] text-[#e8c27a]">{SECTION_BALLOONS.eyebrow}</p>
        <h2 className="mt-2 text-[clamp(26px,8vw,32px)] font-semibold">{SECTION_BALLOONS.title}</h2>
        <p className="mt-1.5 text-[12px] text-white/65">{SECTION_BALLOONS.subtitle}</p>

        {/* name slots */}
        <div className="mt-5 flex justify-center gap-1.5">
          {letters.map((l, i) => (
            <div
              key={i}
              className={`relative flex h-11 w-9 items-center justify-center rounded-xl border transition-colors duration-500 ${
                popped.has(i) ? 'border-[#e8c27a]/70 bg-[#e8c27a]/15' : 'border-white/20 bg-white/5'
              }`}
            >
              <AnimatePresence>
                {popped.has(i) && (
                  <motion.span
                    className="font-[family-name:var(--font-serif)] text-[26px] font-semibold text-[#ffe6b0]"
                    initial={{ y: 40, scale: 0.2, opacity: 0, rotate: -30 }}
                    animate={{ y: 0, scale: done ? [1, 1.25, 1] : 1, opacity: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 14, scale: { delay: done ? 0.4 + i * 0.07 : 0, duration: 0.5 } }}
                  >
                    {l}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {/* balloons */}
      <div className="absolute inset-x-0 top-[230px] bottom-[110px]">
        {letters.map((_, i) => {
          const sp = SPOTS[i % SPOTS.length];
          const [c1, c2] = COLORS[i % COLORS.length];
          const isPopped = popped.has(i);
          return (
            <div key={i} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${sp.x}%`, top: `${sp.y}%` }}>
              <AnimatePresence>
                {!isPopped && (
                  <motion.button
                    aria-label={`Pop balloon ${i + 1}`}
                    onPointerDown={() => pop(i)}
                    className="relative block outline-none touch-none"
                    initial={{ y: 400, opacity: 0 }}
                    animate={{ y: [0, -14, 0], rotate: [-4, 4, -4], opacity: 1 }}
                    exit={{ scale: 1.6, opacity: 0, transition: { duration: 0.12 } }}
                    transition={{
                      y: { duration: 3.2 + (i % 3) * 0.6, repeat: Infinity, ease: 'easeInOut', delay: i * 0.15 },
                      rotate: { duration: 4 + (i % 2), repeat: Infinity, ease: 'easeInOut' },
                      opacity: { duration: 0.8, delay: i * 0.12 },
                    }}
                  >
                    <BalloonSvg c1={c1} c2={c2} id={i} />
                  </motion.button>
                )}
              </AnimatePresence>
              {isPopped && <Burst color={c1} />}
            </div>
          );
        })}
      </div>

      <div className="absolute inset-x-0 bottom-9 z-20 flex flex-col items-center gap-3 px-6 text-center">
        <AnimatePresence mode="wait">
          {done ? (
            <motion.div key="done" className="flex flex-col items-center gap-4" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
              <p className="font-script text-[26px] text-[#ffd0de]">{SECTION_BALLOONS.doneText}</p>
              <NextButton onClick={onNext} label={SECTION_BALLOONS.ctaLabel} />
            </motion.div>
          ) : (
            <motion.p key="count" className="text-[11px] tracking-[0.3em] text-white/50" exit={{ opacity: 0 }}>
              {popped.size} / {letters.length} POPPED
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <Confetti fire={fire} />
    </div>
  );
}

function BalloonSvg({ c1, c2, id }: { c1: string; c2: string; id: number }) {
  return (
    <svg width="74" height="128" viewBox="0 0 74 128" className="drop-shadow-[0_10px_18px_rgba(0,0,0,.35)]">
      <defs>
        <radialGradient id={`bg${id}`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff" stopOpacity=".85" />
          <stop offset=".18" stopColor={c1} />
          <stop offset="1" stopColor={c2} />
        </radialGradient>
      </defs>
      <path d="M37 88 Q33 100 39 110 Q45 120 36 128" stroke="rgba(255,240,220,.6)" strokeWidth="1.2" fill="none" />
      <ellipse cx="37" cy="44" rx="33" ry="40" fill={`url(#bg${id})`} />
      <path d="M32 83 L42 83 L37 90Z" fill={c2} />
      <ellipse cx="25" cy="27" rx="7" ry="11" fill="#fff" opacity=".35" transform="rotate(-25 25 27)" />
    </svg>
  );
}

function Burst({ color }: { color: string }) {
  return (
    <div className="pointer-events-none absolute left-1/2 top-[34%]">
      {Array.from({ length: 12 }).map((_, k) => {
        const a = (k / 12) * Math.PI * 2;
        return (
          <motion.span
            key={k}
            className="absolute h-2.5 w-1.5 rounded-sm"
            style={{ background: k % 3 ? color : '#fff3d6' }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
            animate={{ x: Math.cos(a) * 70, y: Math.sin(a) * 70 + 30, opacity: 0, rotate: 200 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          />
        );
      })}
    </div>
  );
}
