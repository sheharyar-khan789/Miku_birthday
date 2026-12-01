import { useState } from 'react';
import { motion } from 'motion/react';
import { SECTION_GARDEN } from '../config/birthdayContent';
import { Petals } from './Fx';
import { NextButton } from './Letter';

/** A real golden-hour meadow panorama (CC0 HDRI) slowly panning, with drifting rose petals. */
export function Garden({ onNext }: { onNext: () => void }) {
  const [burst, setBurst] = useState(0);
  return (
    <div className="absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute inset-0"
        style={{ backgroundImage: 'url(/assets/hdri/spruit_sunrise_2k.hdr.jpg)', backgroundSize: 'auto 112%', backgroundPositionY: '80%', backgroundRepeat: 'no-repeat' }}
        initial={{ backgroundPositionX: '36%', scale: 1.08, opacity: 0 }}
        animate={{ backgroundPositionX: '66%', scale: 1, opacity: 1 }}
        transition={{ backgroundPositionX: { duration: 40, ease: 'linear' }, scale: { duration: 3 }, opacity: { duration: 1.6 } }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0d070b]/55 via-transparent via-40% to-[#0d070b]/90" />
      <div className="absolute -bottom-10 left-1/2 h-[50%] w-[130%] -translate-x-1/2 rounded-[50%] bg-[#ffcf8a]/15 blur-3xl" />
      <Petals burst={burst} />

      <div className="relative z-30 flex h-full flex-col items-center justify-between px-7 pb-12 pt-16 text-center">
        <div>
          <p className="text-[10px] tracking-[0.4em] text-[#f6dfae]">ROSE GARDEN</p>
          <h2 className="mt-2 text-[30px] font-semibold drop-shadow-[0_3px_18px_rgba(0,0,0,.6)]">Phoolon ke beech ek lamha 🌹</h2>
        </div>
        <div className="flex flex-col items-center gap-5">
          <motion.div
            className="glass rounded-[26px] px-6 py-6 max-w-[330px]"
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 1.2 }}
          >
            <p className="text-[19px] leading-relaxed italic font-[family-name:var(--font-serif)] font-medium">“{SECTION_GARDEN.quote}”</p>
          </motion.div>
          <div className="flex flex-col items-center gap-3">
            <button onClick={() => setBurst((b) => b + 1)} className="glass rounded-full px-5 py-2.5 text-[12px] tracking-[0.14em]">
              {SECTION_GARDEN.bloomButtonLabel}
            </button>
            <NextButton onClick={onNext} label="Aapka letter  →" />
          </div>
        </div>
      </div>
    </div>
  );
}
