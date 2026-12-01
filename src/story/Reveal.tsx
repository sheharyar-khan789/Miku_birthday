import { motion } from 'motion/react';
import { SECTION_02_REVEAL } from '../config/birthdayContent';
import { NextButton } from './Letter';

export function Reveal({ onNext }: { onNext: () => void }) {
  const d = (n: number) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { delay: n, duration: 1.1, ease: [0.2, 0.8, 0.2, 1] as const } });
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 pt-8 text-center">
      <motion.p {...d(0.3)} className="text-[10px] tracking-[0.4em] text-[#e8c27a]">{SECTION_02_REVEAL.revealEyebrow}</motion.p>
      <motion.h2 {...d(0.8)} className="mt-3 text-[clamp(34px,12.5vw,54px)] leading-none font-semibold tracking-[0.03em]">{SECTION_02_REVEAL.revealSender}</motion.h2>
      <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.3, duration: 1 }} className="my-5 h-px w-24 bg-[#e8c27a]/70" />
      <motion.p {...d(1.6)} className="max-w-[270px] text-[14px] leading-relaxed text-white/75">{SECTION_02_REVEAL.supportingText}</motion.p>

      <motion.div {...d(2.6)} className="glass mt-9 w-full max-w-[340px] rounded-[28px] px-6 py-8 shadow-[0_30px_80px_rgba(0,0,0,.5)]">
        <p className="text-[19px] font-semibold tracking-[0.06em]">{SECTION_02_REVEAL.cardMainHeading}</p>
        <p className="mt-1 font-script text-[26px] text-[#ffd0de]">{SECTION_02_REVEAL.cardSecondaryHeading.replace('MY DEAR MIKU', 'My Dear Miku')}</p>
        <p className="mt-4 text-[14px] leading-relaxed text-white/80 font-[family-name:var(--font-serif)] italic text-[17px]">{SECTION_02_REVEAL.cardMessage}</p>
      </motion.div>
      <motion.div {...d(3.4)} className="mt-8"><NextButton onClick={onNext} label="Yaadein dekhein  →" /></motion.div>
    </div>
  );
}
