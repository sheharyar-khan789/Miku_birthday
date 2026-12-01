import { useRef } from 'react';
import { motion } from 'motion/react';
import { SECTION_03_LETTER } from '../config/birthdayContent';

export function Letter({ onNext }: { onNext: () => void }) {
  const scroller = useRef<HTMLDivElement>(null);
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
