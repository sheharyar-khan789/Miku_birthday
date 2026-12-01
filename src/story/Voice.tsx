import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { MEDIA_ASSETS } from '../config/assets';
import { SECTION_08_VOICE } from '../config/birthdayContent';
import { getAssetsManifest } from '../utils/assetsManifest';
import { pianoAudio } from '../utils/pianoAudio';
import { NextButton } from './Letter';

const fmt = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

export function Voice({ onNext }: { onNext: () => void }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [has, setHas] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [d, setD] = useState(0);

  useEffect(() => {
    void getAssetsManifest().then((m) => setHas(m.personalVoice));
  }, []);

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) {
      pianoAudio.pause();
      void a.play();
    } else a.pause();
  };

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-7 text-center">
      <p className="text-[10px] tracking-[0.34em] text-[#e8c27a]">A VOICE NOTE</p>
      <h2 className="mt-3 text-[30px] leading-tight font-semibold max-w-[300px]">{SECTION_08_VOICE.heading}</h2>
      <p className="mt-2 text-[13px] text-white/60 max-w-[280px]">{SECTION_08_VOICE.subtitle}</p>

      <div className="glass mt-9 w-full max-w-[340px] rounded-[28px] p-6">
        {has && <audio ref={audio} src={MEDIA_ASSETS.personalVoiceUrl} preload="metadata"
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setD(e.currentTarget.duration)} />}
        <div className="flex items-end justify-center gap-[3px] h-14">
          {Array.from({ length: 34 }).map((_, i) => (
            <span key={i} className="w-[3px] rounded-full bg-gradient-to-t from-[#c99a45] to-[#ffd6e2] origin-bottom"
              style={{
                height: `${22 + ((i * 37) % 70)}%`,
                transform: playing ? undefined : 'scaleY(.3)',
                animation: playing ? `bars ${0.7 + (i % 5) * 0.14}s ease-in-out ${(i % 7) * 0.06}s infinite` : undefined,
              }} />
          ))}
        </div>
        <div className="mt-4 h-1 rounded-full bg-white/15 overflow-hidden">
          <div className="h-full bg-[#e8c27a]" style={{ width: d ? `${(t / d) * 100}%` : '0%' }} />
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] text-white/50"><span>{fmt(t)}</span><span>{fmt(d)}</span></div>
        <motion.button
          onClick={toggle}
          disabled={!has}
          whileTap={{ scale: 0.94 }}
          className="mt-4 mx-auto h-16 w-16 rounded-full flex items-center justify-center text-2xl text-[#2a1a22] disabled:opacity-40"
          style={{ background: 'linear-gradient(135deg,#f9e3b0,#e0b768 55%,#c99a45)' }}
          aria-label={playing ? 'Pause' : 'Play'}
        >
          {playing ? '❚❚' : '▶'}
        </motion.button>
        {has === false && <p className="mt-4 text-[12px] text-white/50">Voice note abhi aa raha hai… 🎙️</p>}
      </div>

      <div className="mt-8"><NextButton onClick={onNext} label="Aakhri cheez  →" /></div>
    </div>
  );
}
