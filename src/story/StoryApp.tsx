import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { pianoAudio, type AudioStateSnapshot } from '../utils/pianoAudio';
import { usePhotos, usePreloadReady } from './data';
import { Atmosphere, Dust } from './Fx';
import { Gift } from './Gift';
import { PhotoReel } from './PhotoReel';
import { Letter } from './Letter';
import { Reveal } from './Reveal';
import { Garden } from './Garden';
import { MemoryWall } from './MemoryWall';
import { Wishes } from './Wishes';
import { Cake } from './Cake';
import { Voice } from './Voice';
import { Finale } from './Finale';
import { Balloons } from './Balloons';
import { Scratch } from './Scratch';
import { Fortune } from './Fortune';
import { getAssetsManifest } from '../utils/assetsManifest';
import { haptic } from './sfx';

type Phase =
  | 'gift' | 'reveal' | 'balloons' | 'reel' | 'wall' | 'garden' | 'letter'
  | 'wishes' | 'cake' | 'scratch' | 'fortune' | 'voice' | 'finale';
const FULL_ORDER: Phase[] = [
  'gift', 'reveal', 'balloons', 'reel', 'wall', 'garden', 'letter',
  'wishes', 'cake', 'scratch', 'fortune', 'voice', 'finale',
];
/** Scenes that don't show the back button / progress dots (full-bleed or intro). */
const NO_CHROME: Phase[] = ['gift', 'reveal', 'reel', 'finale'];

export default function StoryApp() {
  const photos = usePhotos();
  const ready = usePreloadReady();
  // preview a single chapter while editing:  /?at=balloons
  const [phase, setPhase] = useState<Phase>(() => {
    const at = new URLSearchParams(window.location.search).get('at') as Phase | null;
    return at && FULL_ORDER.includes(at) ? at : 'gift';
  });
  const [bg, setBg] = useState('/assets/photos/home.jpg');
  const [audio, setAudio] = useState<AudioStateSnapshot>({ isPlaying: false, volume: 0.65, isMuted: false });
  const [hasVoice, setHasVoice] = useState(false);

  useEffect(() => pianoAudio.subscribe(setAudio), []);
  // the voice chapter only appears once a real voice note has been added
  useEffect(() => {
    void getAssetsManifest().then((m) => setHasVoice(m.personalVoice));
  }, []);
  const ORDER = useMemo(() => FULL_ORDER.filter((p) => p !== 'voice' || hasVoice), [hasVoice]);

  const next = useCallback(
    () => setPhase((p) => ORDER[Math.min(ORDER.indexOf(p) + 1, ORDER.length - 1)]),
    [ORDER]
  );
  const back = useCallback(() => {
    haptic(8);
    setPhase((p) => ORDER[Math.max(ORDER.indexOf(p) - 1, 0)]);
  }, [ORDER]);
  const setBackdrop = useCallback((s: string) => setBg(s), []);

  const startMusic = () => {
    if (!pianoAudio.isPlaying()) void pianoAudio.play();
  };

  useEffect(() => {
    if (phase === 'reveal' || phase === 'gift') setBg('/assets/photos/home.jpg');
  }, [phase]);

  const idx = ORDER.indexOf(phase);

  return (
    <div className="story-root fixed inset-0 overflow-hidden" style={{ overflow: 'clip' }}>
      {/* desktop backdrop: blurred current photo */}
      <div
        className="absolute inset-0 scale-125 blur-3xl opacity-50 transition-[background-image] duration-700"
        style={{ backgroundImage: bg ? `url(${bg})` : undefined, backgroundSize: 'cover', backgroundPosition: 'center' }}
      />
      <div className="absolute inset-0 bg-[#0d070b]/55" />

      <div
        className="relative mx-auto h-full w-full max-w-[480px] overflow-hidden bg-[#0d070b] sm:my-0 sm:shadow-[0_0_120px_rgba(0,0,0,.8)]"
        style={{ overflow: 'clip' }}
        onPointerDownCapture={startMusic}
      >
        {/* per-scene blurred photo atmosphere (not on full-bleed reel / finale) */}
        {phase !== 'reel' && phase !== 'finale' && (
          <>
            <div
              className="absolute inset-0 scale-125 blur-2xl opacity-90 saturate-125 transition-[background-image] duration-1000"
              style={{ backgroundImage: bg && phase !== 'gift' ? `url(${bg})` : undefined, backgroundSize: 'cover', backgroundPosition: 'center' }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0d070b]/45 via-[#0d070b]/20 to-[#0d070b]/75" />
            <Dust />
          </>
        )}

        <AnimatePresence mode="sync">
          <motion.div
            key={phase}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeInOut' }}
          >
            {phase === 'gift' && <Gift onOpen={next} />}
            {phase === 'reveal' && <Reveal onNext={next} />}
            {phase === 'balloons' && <Balloons onNext={next} />}
            {phase === 'reel' && <PhotoReel photos={photos} onDone={next} onBackdrop={setBackdrop} />}
            {phase === 'wall' && <MemoryWall photos={photos} onNext={next} />}
            {phase === 'garden' && <Garden onNext={next} />}
            {phase === 'letter' && <Letter onNext={next} />}
            {phase === 'wishes' && <Wishes onNext={next} />}
            {phase === 'cake' && <CakeScene photos={photos} onNext={next} onBackdrop={setBackdrop} />}
            {phase === 'scratch' && <Scratch onNext={next} />}
            {phase === 'fortune' && <Fortune onNext={next} />}
            {phase === 'voice' && (
              <>
                <div className="absolute inset-0 bg-gradient-to-b from-[#1d0f14]/92 via-[#2b1612]/88 to-[#0d070b]/96" />
                <Voice onNext={next} />
              </>
            )}
            {phase === 'finale' && <Finale photos={photos} onReplay={() => { setPhase('gift'); }} />}
          </motion.div>
        </AnimatePresence>

        <Atmosphere />

        <AnimatePresence>
          {!ready && (
            <motion.div
              key="loader"
              className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0d070b]"
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9 }}
            >
              <motion.div
                className="text-[44px]"
                animate={{ scale: [1, 1.18, 1], opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                ❤️
              </motion.div>
              <p className="mt-5 font-script text-[26px] text-[#ffd0de]">Surprise tayyar ho raha hai…</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* controls */}
        <button
          onClick={() => (audio.isPlaying ? pianoAudio.toggleMute() : void pianoAudio.play())}
          className="glass absolute right-3 z-40 h-9 w-9 rounded-full text-[15px]"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 24px)' }}
          aria-label="Music"
        >
          {audio.isPlaying && !audio.isMuted ? '🔊' : '🔇'}
        </button>

        {!NO_CHROME.includes(phase) && (
          <>
            <button
              onClick={back}
              className="glass absolute left-3 z-40 h-9 w-9 rounded-full text-[18px] leading-none"
              style={{ top: 'calc(env(safe-area-inset-top, 0px) + 24px)' }}
              aria-label="Back"
            >
              ‹
            </button>
            <div className="absolute bottom-3 inset-x-0 z-40 flex justify-center gap-1.5 pointer-events-none">
              {ORDER.slice(1).map((p, i) => (
                <span key={p} className={`h-1 rounded-full transition-all duration-500 ${i + 1 === idx ? 'w-5 bg-[#e8c27a]' : 'w-1.5 bg-white/30'}`} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function CakeScene({ photos, onNext, onBackdrop }: { photos: ReturnType<typeof usePhotos>; onNext: () => void; onBackdrop: (s: string) => void }) {
  useEffect(() => {
    const p = photos.find((x) => x.id === 12) ?? photos[0];
    if (p) onBackdrop(p.src);
  }, [photos, onBackdrop]);
  return (
    <>
      {/* warm candle-lit room instead of a flat grey blur */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#1d0f14]/92 via-[#2b1612]/88 to-[#0d070b]/96" />
      <Cake onNext={onNext} />
    </>
  );
}
