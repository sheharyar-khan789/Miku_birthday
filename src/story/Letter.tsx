import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SECTION_03_LETTER } from '../config/birthdayContent';
import { haptic, sfxChime } from './sfx';

export function Letter({ onNext }: { onNext: () => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<'sealed' | 'opening' | 'read'>('sealed');

  const open = () => {
    if (stage !== 'sealed') return;
    setStage('opening');
    haptic(20);
    sfxChime(2);
    window.setTimeout(() => setStage('read'), 1500);
  };

  if (stage !== 'read') return <Envelope opening={stage === 'opening'} onOpen={open} />;

  return (
    <div className="absolute inset-0 flex flex-col">
      <div ref={scroller} className="flex-1 overflow-y-auto no-scrollbar px-5 pt-14 pb-10">
        <motion.div
          className="mx-auto max-w-[400px] rounded-[22px] px-7 py-9 text-[#3b2530] shadow-[0_30px_80px_rgba(0,0,0,.55)] relative"
          style={{
            background:
              'linear-gradient(180deg,#fffaf3,#f8ecdc), repeating-linear-gradient(0deg,transparent 0 31px,rgba(150,110,80,.07) 31px 32px)',
          }}
          initial={{ opacity: 0, y: 40, rotate: -1.2 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <p className="text-[10px] tracking-[0.34em] text-[#a67a2e] text-center">{SECTION_03_LETTER.kicker.toUpperCase()}</p>
          <h2 className="mt-2 mb-6 text-center text-[30px] font-semibold leading-tight">{SECTION_03_LETTER.heading}</h2>
          {SECTION_03_LETTER.paragraphs.map((t, i) => (
            <motion.p
              key={i}
              className="mb-4 text-[16px] leading-[1.7] font-[family-name:var(--font-serif)] font-medium"
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, root: scroller, amount: 0.4 }}
              transition={{ duration: 0.8 }}
            >
              {t}
            </motion.p>
          ))}
          <motion.p
            className="mt-6 text-right font-script text-[26px] text-[#8e3453]"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, root: scroller }}
            transition={{ duration: 1 }}
          >
            {SECTION_03_LETTER.signature}
          </motion.p>
        </motion.div>
        <div className="mt-8 flex justify-center">
          <NextButton onClick={onNext} label="Duas dekhein  →" />
        </div>
      </div>
    </div>
  );
}

export function NextButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <motion.button
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      className="px-7 py-3.5 rounded-full text-[13px] font-semibold tracking-[0.18em] text-[#2a1a22] shadow-[0_10px_40px_rgba(232,194,122,.3)]"
      style={{ background: 'linear-gradient(135deg,#f9e3b0,#e0b768 55%,#c99a45)' }}
    >
      {label.toUpperCase()}
    </motion.button>
  );
}

/** Sealed envelope with a wax seal: tap it, the flap opens and the letter rises out. */
function Envelope({ opening, onOpen }: { opening: boolean; onOpen: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
      <motion.div animate={{ opacity: opening ? 0 : 1, y: opening ? -20 : 0 }} transition={{ duration: 0.5 }}>
        <p className="text-[10px] tracking-[0.4em] text-[#e8c27a]">{SECTION_03_LETTER.kicker.toUpperCase()}</p>
        <h2 className="mt-2 text-[clamp(26px,8vw,32px)] font-semibold">Ek khat, sirf tumhare liye ✉️</h2>
      </motion.div>

      <motion.button
        onClick={onOpen}
        aria-label="Open the letter"
        className="relative mt-24 h-[210px] w-[min(320px,84vw)] outline-none [perspective:900px]"
        initial={{ opacity: 0, y: 40, rotate: -3 }}
        animate={opening ? { opacity: 1, y: 40, rotate: 0 } : { opacity: 1, y: [0, -6, 0], rotate: [-1.5, 1.5, -1.5] }}
        transition={opening ? { duration: 1.2, ease: 'easeInOut' } : { duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        {/* back */}
        <div className="absolute inset-0 z-0 rounded-[10px] bg-gradient-to-b from-[#e9d2b6] to-[#d8b993] shadow-[0_30px_70px_rgba(0,0,0,.55)]" />
        {/* letter rising */}
        <motion.div
          className="absolute inset-x-5 top-3 z-[2] h-[180px] rounded-md px-4 pt-5 text-left"
          style={{ background: 'linear-gradient(180deg,#fffaf3,#f8ecdc)' }}
          animate={opening ? { y: -150 } : { y: 0 }}
          transition={{ delay: 0.55, duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <p className="font-script text-[22px] text-[#8e3453]">Dear Miku,</p>
          <div className="mt-2 space-y-2">
            {[90, 75, 84, 60].map((w, i) => <div key={i} className="h-[3px] rounded bg-[#3b2530]/15" style={{ width: `${w}%` }} />)}
          </div>
        </motion.div>
        {/* front pocket */}
        <div
          className="absolute inset-0 z-[3] rounded-[10px]"
          style={{ background: 'linear-gradient(160deg,#f3e1c9,#e2c39c)', clipPath: 'polygon(0 30%, 50% 68%, 100% 30%, 100% 100%, 0 100%)' }}
        />
        {/* flap */}
        <motion.div
          className="absolute inset-x-0 top-0 h-[62%] origin-top"
          style={{ background: 'linear-gradient(180deg,#ecd5b6,#d9b88d)', clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
          initial={{ zIndex: 4 }}
          animate={opening ? { rotateX: 180, zIndex: 1 } : { rotateX: 0, zIndex: 4 }}
          transition={{ duration: 0.6, ease: 'easeInOut', zIndex: { delay: 0.3, duration: 0 } }}
        />
        {/* wax seal */}
        <AnimatePresence>
          {!opening && (
            <motion.div
              className="absolute left-1/2 top-[52%] z-[5] flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-[family-name:var(--font-serif)] text-[26px] font-semibold italic text-[#ffd9d9] shadow-[0_6px_16px_rgba(80,10,20,.5)]"
              style={{ background: 'radial-gradient(circle at 35% 30%, #c4405a, #8e1f35 60%, #651426)' }}
              exit={{ scale: 1.4, opacity: 0, rotate: 25 }}
              transition={{ duration: 0.3 }}
            >
              {SECTION_03_LETTER.envelopeSealText}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      <motion.p
        className="mt-14 text-[12px] tracking-[0.2em] text-white/60"
        animate={{ opacity: opening ? 0 : [0.4, 1, 0.4] }}
        transition={{ duration: 2, repeat: opening ? 0 : Infinity }}
      >
        {SECTION_03_LETTER.openPrompt.toUpperCase()} · TAP
      </motion.p>
    </div>
  );
}
