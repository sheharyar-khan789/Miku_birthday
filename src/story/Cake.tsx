import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SECTION_07_CAKE } from '../config/birthdayContent';
import { pianoAudio } from '../utils/pianoAudio';
import { Confetti } from './Fx';
import { NextButton } from './Letter';

const CANDLES = 6;

/**
 * Detects blowing into the microphone.
 * 1) calibrates the room noise for ~0.7s, 2) a blow = sustained level well above that floor,
 * 3) every ~150ms of blowing puts out one more candle (a long blow clears them all).
 */
function useBlowDetector(active: boolean, onBlow: () => void) {
  const cb = useRef(onBlow);
  cb.current = onBlow;
  const [micState, setMicState] = useState<'idle' | 'starting' | 'on' | 'denied'>('idle');
  const [level, setLevel] = useState(0);
  const stop = useRef<(() => void) | null>(null);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicState('denied');
      return;
    }
    setMicState('starting');
    try {
      const AC: typeof AudioContext = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      void ctx.resume(); // keep inside the user gesture (iOS / Chrome autoplay rules)
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      await ctx.resume();
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser();
      an.fftSize = 1024;
      src.connect(an);
      const buf = new Float32Array(an.fftSize);
      let raf = 0;
      let last = performance.now();
      let calib = 0;
      let floor = 0;
      let calibN = 0;
      let blowMs = 0;
      let smooth = 0;
      let uiT = 0;
      const loop = (t: number) => {
        const dt = Math.min(64, t - last);
        last = t;
        an.getFloatTimeDomainData(buf);
        let mean = 0;
        for (let i = 0; i < buf.length; i++) mean += buf[i];
        mean /= buf.length;
        let sum = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = buf[i] - mean;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / buf.length);
        smooth = smooth * 0.6 + rms * 0.4;

        if (calib < 700) {
          calib += dt;
          floor += smooth;
          calibN++;
        } else {
          const base = Math.min(0.04, floor / Math.max(1, calibN));
          const thr = Math.max(0.03, base * 2.6 + 0.018);
          if (smooth > thr) blowMs += dt;
          else blowMs = Math.max(0, blowMs - dt * 1.5);
          if (blowMs > 150) {
            blowMs -= 150;
            cb.current();
          }
          uiT += dt;
          if (uiT > 70) {
            uiT = 0;
            setLevel(Math.min(1, smooth / (thr * 2)));
          }
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      stop.current = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((tr) => tr.stop());
        void ctx.close();
      };
      setMicState('on');
    } catch {
      setMicState('denied');
    }
  }, []);

  useEffect(() => {
    if (!active) {
      stop.current?.();
      stop.current = null;
      setLevel(0);
      setMicState((m) => (m === 'on' || m === 'starting' ? 'idle' : m));
    }
  }, [active]);
  useEffect(() => () => stop.current?.(), []);

  return { micState, start, level };
}

export function Cake({ onNext }: { onNext: () => void }) {
  const [lit, setLit] = useState<boolean[]>(Array(CANDLES).fill(true));
  const [fire, setFire] = useState(0);
  const [smoke, setSmoke] = useState<number[]>([]);
  const allOut = lit.every((l) => !l);
  const litCount = lit.filter(Boolean).length;
  const sung = useRef(false);

  const litRef = useRef<boolean[]>(Array(CANDLES).fill(true));
  const lastSound = useRef(0);

  const snuff = useCallback((which?: number) => {
    const cur = litRef.current;
    const i = which ?? cur.findIndex(Boolean);
    if (i < 0 || !cur[i]) return;
    const next = [...cur];
    next[i] = false;
    litRef.current = next;
    setLit(next);
    setSmoke((sm) => [...sm, i]);
    const now = performance.now();
    if (now - lastSound.current > 350) {
      lastSound.current = now;
      pianoAudio.playCandleBlowSound();
    }
  }, []);

  const { micState, start, level } = useBlowDetector(!allOut, () => snuff());

  useEffect(() => {
    if (allOut && !sung.current) {
      sung.current = true;
      window.setTimeout(() => {
        setFire((f) => f + 1);
        pianoAudio.playHappyBirthdaySong();
      }, 500);
    }
  }, [allOut]);

  const relight = () => {
    sung.current = false;
    pianoAudio.stopCelebrationSong();
    litRef.current = Array(CANDLES).fill(true);
    setLit(litRef.current);
    setSmoke([]);
  };

  return (
    <div className="absolute inset-0 flex flex-col items-center px-6 pt-14 pb-9">
      <div className="text-center z-10">
        <h2 className="text-[28px] font-semibold">{SECTION_07_CAKE.title}</h2>
        <AnimatePresence mode="wait">
          <motion.p
            key={allOut ? 'a' : 'b'}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-2 text-[13px] text-white/65 max-w-[300px] mx-auto"
          >
            {allOut ? SECTION_07_CAKE.finalText : 'Dil se ek dua maango, phir mic mein phoonk maaro ya candles par tap karo 🕯️'}
          </motion.p>
        </AnimatePresence>
      </div>

      <div className="relative flex-1 w-full flex items-center justify-center">
        <div className="absolute w-[120%] aspect-square rounded-full pointer-events-none transition-opacity duration-1000"
          style={{ background: 'radial-gradient(circle, rgba(255,176,90,.42), transparent 58%)', opacity: allOut ? 0.06 : 1 }} />
        <svg viewBox="0 70 340 330" className="h-full w-full max-w-[360px] overflow-visible">
          <defs>
            <linearGradient id="wax" x1="0" x2="1">
              <stop offset="0" stopColor="#cdb89c" /><stop offset=".3" stopColor="#fff6e6" />
              <stop offset=".62" stopColor="#f3e2c6" /><stop offset="1" stopColor="#b79f82" />
            </linearGradient>
            <linearGradient id="waxP" x1="0" x2="1">
              <stop offset="0" stopColor="#c98aa2" /><stop offset=".3" stopColor="#ffe3ec" />
              <stop offset=".62" stopColor="#f2bfd0" /><stop offset="1" stopColor="#a8697f" />
            </linearGradient>
            <linearGradient id="plate" x1="0" x2="1">
              <stop offset="0" stopColor="#6d5126" /><stop offset=".5" stopColor="#f0d58f" /><stop offset="1" stopColor="#6d5126" />
            </linearGradient>
            <linearGradient id="pinkSide" x1="0" x2="1">
              <stop offset="0" stopColor="#a8445e" /><stop offset=".22" stopColor="#ee9ab3" />
              <stop offset=".5" stopColor="#ffd6e1" /><stop offset=".78" stopColor="#ec8fab" /><stop offset="1" stopColor="#9a3b54" />
            </linearGradient>
            <linearGradient id="creamSide" x1="0" x2="1">
              <stop offset="0" stopColor="#c9b18b" /><stop offset=".25" stopColor="#fbeed6" />
              <stop offset=".5" stopColor="#fffaf0" /><stop offset=".8" stopColor="#ecd8b6" /><stop offset="1" stopColor="#ad9370" />
            </linearGradient>
            <linearGradient id="chocSide" x1="0" x2="1">
              <stop offset="0" stopColor="#2a140b" /><stop offset=".35" stopColor="#5b3220" />
              <stop offset=".55" stopColor="#6e3d27" /><stop offset="1" stopColor="#25110a" />
            </linearGradient>
            <radialGradient id="chocTop" cx=".5" cy=".4" r=".7">
              <stop offset="0" stopColor="#7a4630" /><stop offset="1" stopColor="#35190d" />
            </radialGradient>
            <radialGradient id="pinkTop" cx=".5" cy=".5" r=".7">
              <stop offset="0" stopColor="#ffeaf0" /><stop offset="1" stopColor="#f3b3c6" />
            </radialGradient>
            <linearGradient id="gold" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="#f9e29b" /><stop offset=".5" stopColor="#cf9f3e" /><stop offset="1" stopColor="#f3d78a" />
            </linearGradient>
            <radialGradient id="rose" cx=".38" cy=".32" r=".8">
              <stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#f2d9c8" />
            </radialGradient>
            <radialGradient id="berry" cx=".35" cy=".3" r=".9">
              <stop offset="0" stopColor="#ff6b7f" /><stop offset=".6" stopColor="#d81f3f" /><stop offset="1" stopColor="#8f0f28" />
            </radialGradient>
            <radialGradient id="warm" cx=".5" cy="0" r="1">
              <stop offset="0" stopColor="#ffb457" stopOpacity=".55" /><stop offset="1" stopColor="#ffb457" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="fl" cx=".5" cy=".78" r=".62">
              <stop offset="0" stopColor="#fffbe8" /><stop offset=".28" stopColor="#ffe08a" />
              <stop offset=".62" stopColor="#ff9d2e" /><stop offset="1" stopColor="#ff6a10" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="core" cx=".5" cy=".5" r=".5">
              <stop offset="0" stopColor="#7fa6ff" stopOpacity=".9" /><stop offset="1" stopColor="#7fa6ff" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="gl"><stop offset="0" stopColor="#ffc46b" stopOpacity=".85" /><stop offset="1" stopColor="#ffb04a" stopOpacity="0" /></radialGradient>
            <radialGradient id="floor"><stop offset="0" stopColor="#ffc46b" stopOpacity=".55" /><stop offset="1" stopColor="#ffc46b" stopOpacity="0" /></radialGradient>
            <filter id="soft"><feGaussianBlur stdDeviation="1" /></filter>
            <filter id="blur6"><feGaussianBlur stdDeviation="6" /></filter>
          </defs>

          {/* table glow + plate */}
          <ellipse cx="170" cy="372" rx="175" ry="30" fill="url(#floor)" opacity={litCount / CANDLES} style={{ transition: 'opacity .6s' }} />
          <ellipse cx="170" cy="362" rx="164" ry="28" fill="url(#plate)" />
          <ellipse cx="170" cy="357" rx="156" ry="25" fill="#f6e3b1" />
          <ellipse cx="170" cy="356" rx="149" ry="22" fill="#f3e9d6" />
          <ellipse cx="170" cy="356" rx="142" ry="24" fill="#000" opacity=".35" filter="url(#blur6)" />

          {/* bottom tier — strawberry cream */}
          <path d="M35 262 V352 A135 24 0 0 0 305 352 V262 Z" fill="url(#pinkSide)" />
          <path d="M35 296 A135 24 0 0 0 305 296 V301 A135 24 0 0 1 35 301 Z" fill="#fff4f6" opacity=".95" />
          <path d="M35 301 A135 24 0 0 0 305 301 V306 A135 24 0 0 1 35 306 Z" fill="#c2314f" />
          <path d="M35 262 V352 A135 24 0 0 0 305 352 V262 Z" fill="url(#warm)" opacity={litCount / CANDLES * 0.5} />
          <ellipse cx="170" cy="262" rx="135" ry="24" fill="url(#pinkTop)" />
          {/* piping rosettes at the base */}
          {Array.from({ length: 17 }, (_, k) => {
            const th = (Math.PI * (6 + k * 10.5)) / 180;
            const x = 170 + 126 * Math.cos(th);
            const y = 352 + 21 * Math.sin(th);
            return (
              <g key={`r${k}`}>
                <circle cx={x} cy={y} r="7.4" fill="url(#rose)" />
                <circle cx={x} cy={y} r="4.2" fill="none" stroke="#e6c9b6" strokeWidth="1.1" />
                <circle cx={x - 1} cy={y - 1.2} r="1.4" fill="#fff" />
              </g>
            );
          })}
          {/* gold name plaque */}
          <rect x="122" y="312" width="96" height="30" rx="9" fill="url(#gold)" stroke="#8a5f1a" strokeWidth="1" />
          <rect x="126" y="316" width="88" height="22" rx="6" fill="none" stroke="#fff3c7" strokeOpacity=".7" strokeWidth=".8" />
          <text x="170" y="334" textAnchor="middle" className="font-script" fontSize="21" fill="#5a3a0c">Miku ♥</text>

          {/* top tier — vanilla with chocolate ganache */}
          <path d="M82 190 V262 A88 15 0 0 0 258 262 V190 Z" fill="url(#creamSide)" />
          <path d="M82 190 V262 A88 15 0 0 0 258 262 V190 Z" fill="url(#warm)" opacity={litCount / CANDLES * 0.7} />
          <path d="M82 232 A88 15 0 0 0 258 232 V237 A88 15 0 0 1 82 237 Z" fill="#e7a8b8" opacity=".9" />
          <path d="M82 190 A88 15 0 0 0 258 190 V199 A88 15 0 0 1 82 199 Z" fill="url(#chocSide)" />
          {[-74, -56, -38, -18, 2, 22, 42, 60, 76].map((dx, k) => {
            const len = [16, 30, 14, 36, 20, 30, 12, 26, 14][k];
            const ey = 190 + 15 * Math.sqrt(1 - (dx / 88) ** 2);
            const x = 170 + dx;
            return <path key={`d${k}`} d={`M${x - 5} ${ey - 1} v${len} a5 5 0 0 0 10 0 v${-len} Z`} fill="url(#chocSide)" />;
          })}
          <ellipse cx="170" cy="190" rx="88" ry="15" fill="url(#chocTop)" />
          <ellipse cx="146" cy="186" rx="34" ry="4" fill="#fff" opacity=".12" />
          {/* gold pearls on the ganache */}
          {[-62, -40, 40, 62].map((dx, k) => (
            <circle key={`p${k}`} cx={170 + dx} cy={190 + 5 * Math.cos((dx / 88) * 1.4) + (k % 2 ? 1 : 3)} r="2.4" fill="url(#gold)" />
          ))}

          {/* strawberries around the lower tier */}
          {[14, 40, 66, 114, 140, 166].map((deg, k) => {
            const th = (deg * Math.PI) / 180;
            const x = 170 + 113 * Math.cos(th);
            const y = 262 + 17 * Math.sin(th);
            return (
              <g key={`s${k}`} transform={`translate(${x} ${y})`}>
                <ellipse cx="0" cy="8" rx="7" ry="2.2" fill="#000" opacity=".18" />
                <path d="M0 -7 C7 -7 9 -1 0 8 C-9 -1 -7 -7 0 -7Z" fill="url(#berry)" />
                <path d="M-5 -6.5 L0 -10.5 L5 -6.5 L1.5 -5 L0 -7 L-1.5 -5Z" fill="#3f9a45" />
                {[[-2.6, -1], [2.6, -1], [0, 1.8], [-1.8, 4], [1.8, 4]].map(([sx, sy], q) => (
                  <ellipse key={q} cx={sx} cy={sy} rx=".7" ry="1" fill="#ffe9a8" />
                ))}
                <ellipse cx="-2.6" cy="-3" rx="1.4" ry="2" fill="#fff" opacity=".35" />
              </g>
            );
          })}

          {/* candles on the top tier */}
          {[115, 137, 159, 181, 203, 225].map((c, i) => {
            const base = [186, 192, 196, 196, 192, 186][i];
            const h = [44, 56, 48, 58, 46, 54][i];
            const top = base - h;
            const x = c - 4.5;
            const pink = i % 2 === 1;
            return (
              <g key={i} onClick={() => lit[i] && snuff(i)} style={{ cursor: lit[i] ? 'pointer' : 'default' }}>
                <ellipse cx={c} cy={base + 1} rx="15" ry="4.5" fill="url(#floor)" opacity={lit[i] ? 1 : 0} style={{ transition: 'opacity .8s' }} />
                <ellipse cx={c + 2} cy={base + 1.5} rx="6" ry="2" fill="#000" opacity=".35" />
                <rect x={x} y={top} width="9" height={h} rx="2.4" fill={pink ? 'url(#waxP)' : 'url(#wax)'} />
                <ellipse cx={c} cy={top} rx="4.5" ry="1.6" fill={pink ? '#ffd2e0' : '#fff2da'} />
                <ellipse cx={c} cy={top + 0.3} rx="2.4" ry="0.9" fill={lit[i] ? '#ffcf7a' : '#d9c4a4'} />
                <rect x={x + 1.6} y={top + 4} width="1.2" height={h - 9} rx=".6" fill="#fff" opacity=".4" />
                {[0.25, 0.5, 0.75].map((f) => (
                  <path key={f} d={`M${x} ${top + h * f} l9 -5`} stroke={pink ? '#fff' : '#e58aa5'} strokeOpacity=".55" strokeWidth="1.4" />
                ))}
                <rect x={c - 0.8} y={top - 6} width="1.6" height="6" rx=".6" fill="#2a1a16" />
                <rect x={c - 12} y={top - 38} width="24" height={h + 38} fill="transparent" />

                <AnimatePresence>
                  {lit[i] && (
                    <motion.g exit={{ opacity: 0, scale: 0.3 }} transition={{ duration: 0.22 }} style={{ transformOrigin: `${c}px ${top - 6}px` }}>
                      <circle cx={c} cy={top - 16} r="36" fill="url(#gl)" opacity=".55" />
                      <g className="flame">
                        <ellipse cx={c} cy={top - 15} rx="5.8" ry="12.5" fill="url(#fl)" filter="url(#soft)" />
                        <ellipse cx={c} cy={top - 11} rx="2.3" ry="5.6" fill="url(#core)" />
                        <ellipse cx={c} cy={top - 10.5} rx="1.3" ry="3.6" fill="#fffef2" opacity=".95" />
                      </g>
                    </motion.g>
                  )}
                </AnimatePresence>
                {smoke.includes(i) && (
                  <motion.path
                    d={`M${c} ${top - 6} q-6 -10 0 -19 q6 -9 0 -18`}
                    fill="none" stroke="#f2ece8" strokeWidth="2" strokeLinecap="round"
                    initial={{ opacity: 0.55, pathLength: 0.15, y: 0 }}
                    animate={{ opacity: 0, pathLength: 1, y: -30 }}
                    transition={{ duration: 2.8 }}
                    style={{ filter: 'blur(1.4px)' }}
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="z-10 flex flex-col items-center gap-3 min-h-[100px] justify-end">
        <AnimatePresence mode="wait">
          {!allOut ? (
            <motion.div key="blow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-2.5">
              {(micState === 'idle' || micState === 'denied') && (
                <NextButton onClick={() => void start()} label="🎤  Mic se phoonk maaro" />
              )}
              {micState === 'starting' && <p className="text-[13px] text-white/70">Mic on ho raha hai…</p>}
              {micState === 'on' && (
                <div className="flex flex-col items-center gap-2">
                  <p className="text-[13px] text-[#e8c27a] animate-pulse">Ab zor se phoonk maaro… 💨</p>
                  <div className="h-1.5 w-40 rounded-full bg-white/15 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#ffd98a] to-[#ff9d4a]" style={{ width: `${Math.round(level * 100)}%`, transition: 'width .08s linear' }} />
                  </div>
                </div>
              )}
              <button onClick={() => snuff()} className="text-[12px] text-white/60 underline underline-offset-4">
                {micState === 'denied' ? 'Mic allow nahi hua — yahan tap karo' : 'ya yahan tap karo'}
              </button>
            </motion.div>
          ) : (
            <motion.div key="done" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-3">
              <p className="font-script text-[28px] text-[#ffd6e2]">{SECTION_07_CAKE.celebrationHeadline.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}</p>
              <NextButton onClick={onNext} label="Ek aur surprise  →" />
              <button onClick={relight} className="text-[12px] text-white/50 underline underline-offset-4">{SECTION_07_CAKE.relightLabel}</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <Confetti fire={fire} />
    </div>
  );
}
