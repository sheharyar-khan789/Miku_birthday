import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { BIRTHDAY_META, SECTION_01_INTRO } from '../config/birthdayContent';
import { Confetti } from './Fx';

/** Home screen: the photo IS the hero. No illustration, just light, type and one beautiful button. */
export function Gift({ onOpen }: { onOpen: () => void }) {
  const [opened, setOpened] = useState(false);
  const [fire, setFire] = useState(0);
  const photo = useRef<HTMLDivElement>(null);

  // gentle pointer parallax (desktop) — costs nothing on phones
  useEffect(() => {
    const el = photo.current;
    if (!el) return;
    const move = (e: PointerEvent) => {
      const x = (e.clientX / window.innerWidth - 0.5) * -14;
      const y = (e.clientY / window.innerHeight - 0.5) * -14;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);

  const open = () => {
    if (opened) return;
    setOpened(true);
    window.setTimeout(() => setFire(1), 500);
    window.setTimeout(onOpen, 2100);
  };

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div ref={photo} className="absolute -inset-4 transition-transform duration-300 ease-out">
        <motion.img
          src="/assets/photos/home.jpg"
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover"
          style={{ objectPosition: '50% 30%' }}
          initial={{ scale: 1.18, opacity: 0, filter: 'blur(12px)' }}
          animate={opened ? { scale: 1.42, opacity: 1, filter: 'blur(2px) brightness(1.15)' } : { scale: [1.08, 1.0], opacity: 1, filter: 'blur(0px)' }}
          transition={opened ? { duration: 2.0, ease: 'easeIn' } : { duration: 2.6, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </div>

      {/* cinematic grading */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0d070b]/55 via-transparent via-35% to-[#0d070b] pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-[#0d070b] via-[#0d070b]/80 to-transparent pointer-events-none" />
      <motion.div
        className="absolute -left-1/4 -top-1/4 w-[120%] aspect-square rounded-full mix-blend-screen pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(255,196,120,.38), transparent 60%)' }}
        animate={{ x: [0, 40, 0], y: [0, 24, 0], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.p
        className="absolute top-9 inset-x-0 px-14 text-center text-[9px] leading-relaxed tracking-[0.24em] text-[#f3d9a6]"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: opened ? 0 : 1, y: 0 }}
        transition={{ delay: 0.9, duration: 1.2 }}
      >
        {SECTION_01_INTRO.eyebrow}
      </motion.p>

      <motion.div
        className="absolute inset-x-0 bottom-0 px-8 pb-12 text-center"
        animate={{ opacity: opened ? 0 : 1, y: opened ? 24 : 0 }}
        transition={{ duration: 0.9 }}
      >
        <motion.p
          className="font-script text-[40px] leading-none text-[#ffd0de] drop-shadow-[0_2px_14px_rgba(0,0,0,.7)]"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 1.1 }}
        >
          Hey {BIRTHDAY_META.recipientNickname} ❤️
        </motion.p>
        <motion.h1
          className="mt-2 text-[40px] leading-[1.04] font-semibold drop-shadow-[0_4px_22px_rgba(0,0,0,.75)]"
          initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4, duration: 1.2 }}
        >
          Ek surprise<br />sirf tumhare liye
        </motion.h1>
        <motion.p
          className="mx-auto mt-3 max-w-[280px] text-[13px] leading-relaxed text-white/75"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.9, duration: 1.2 }}
        >
          {SECTION_01_INTRO.subtitle}
        </motion.p>

        <motion.div
          className="relative mx-auto mt-8 w-fit"
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.3, duration: 1 }}
        >
          <span className="absolute -inset-1 rounded-full border border-[#f3d9a6]/50 animate-ping" style={{ animationDuration: '2.6s' }} />
          <button
            onClick={open}
            className="relative px-9 py-4 rounded-full text-[12px] font-semibold tracking-[0.26em] text-[#2a1a22] shadow-[0_12px_50px_rgba(232,194,122,.45)] active:scale-95 transition-transform"
            style={{ background: 'linear-gradient(135deg,#fbe9bd,#e6bf72 55%,#c99a45)' }}
          >
            OPEN YOUR SURPRISE
          </button>
        </motion.div>
      </motion.div>

      {/* light bloom when opening */}
      <motion.div
        className="absolute left-1/2 top-[55%] w-[170%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(255,246,222,1) 0%, rgba(255,214,150,.75) 30%, transparent 64%)' }}
        initial={{ scale: 0, opacity: 0 }}
        animate={opened ? { scale: [0, 1.2, 2.4], opacity: [0, 0.9, 1] } : {}}
        transition={{ duration: 1.9, ease: 'easeIn' }}
      />
      <Confetti fire={fire} />
    </div>
  );
}
