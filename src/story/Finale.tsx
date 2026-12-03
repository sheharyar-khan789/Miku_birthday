import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import type { GalleryPhotoItem } from '../config/assets';
import { BIRTHDAY_META, SECTION_09_FINALE, SECTION_KEEPSAKE } from '../config/birthdayContent';
import { Fireworks } from './Fx';
import { saveKeepsakeCard } from './keepsake';
import { haptic, sfxTada } from './sfx';

export function Finale({ photos, onReplay }: { photos: GalleryPhotoItem[]; onReplay: () => void }) {
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => {
      sfxTada();
      haptic([40, 80, 40, 80, 120]);
    }, 900);
    return () => window.clearTimeout(t);
  }, []);
  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await saveKeepsakeCard('/assets/photos/home.jpg');
    } finally {
      setSaving(false);
    }
  };
  const cols = [0, 1, 2].map((c) => photos.filter((_, i) => i % 3 === c));
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0d070b]">
      <div className="absolute inset-0 flex gap-2 px-2 opacity-50">
        {cols.map((col, ci) => (
          <div key={ci} className="flex-1 overflow-hidden">
            <div
              className="flex flex-col gap-2 will-change-transform"
              style={{ animation: `${ci === 1 ? 'colDown' : 'colUp'} ${46 + ci * 9}s linear infinite` }}
            >
              {[...col, ...col].map((p, i) => (
                <img key={i} src={p.src} alt="" draggable={false} className="w-full aspect-[3/4] object-cover rounded-xl" />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-[#0d070b]/85 via-[#0d070b]/65 to-[#0d070b]/92" />
      <Fireworks />

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-7">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4, duration: 1 }}
          className="text-[10px] tracking-[0.34em] text-[#e8c27a]">{SECTION_09_FINALE.heading}</motion.p>
        <motion.h1 initial={{ opacity: 0, y: 20, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.9, duration: 1.3, ease: [0.2, 0.8, 0.2, 1] }}
          className="mt-4 text-[46px] leading-[1.02] font-semibold drop-shadow-[0_6px_30px_rgba(0,0,0,.7)]">
          Happy Birthday,<br /><span className="italic text-[#ffd6e2]">{BIRTHDAY_META.recipientFullName}!</span>
        </motion.h1>
        {SECTION_09_FINALE.paragraphs.map((p, i) => (
          <motion.p key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.8 + i * 0.7, duration: 1 }}
            className="mt-4 text-[15px] leading-relaxed text-white/80 max-w-[300px] whitespace-pre-line">{p}</motion.p>
        ))}
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.6, duration: 1 }}
          className="mt-7 font-script text-[28px] text-[#e8c27a]">With warm wishes, {BIRTHDAY_META.senderName} ❤️</motion.p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 4.4 }}
          className="mt-7 flex flex-col items-center gap-3">
          <button onClick={() => void save()} disabled={saving}
            className="px-6 py-3 rounded-full text-[12px] font-semibold tracking-[0.14em] text-[#2a1a22] shadow-[0_10px_40px_rgba(232,194,122,.3)] disabled:opacity-70"
            style={{ background: 'linear-gradient(135deg,#f9e3b0,#e0b768 55%,#c99a45)' }}>
            {saving ? SECTION_KEEPSAKE.savingLabel : SECTION_KEEPSAKE.buttonLabel}
          </button>
          <button onClick={onReplay} className="glass px-6 py-2.5 rounded-full text-[12px] tracking-[0.2em]">
            ↻ REPLAY
          </button>
        </motion.div>
      </div>
    </div>
  );
}
