import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { WISHES_LIST, type ExperienceStage } from './config/birthdayContent';
import type { CinematicWorldEngine, WorldCallbacks } from './three/CinematicWorldEngine';
import { CinematicViewport } from './components/CinematicViewport';
import { ChapterHud } from './components/ChapterHud';
import { CakeCelebrationOverlay } from './components/CakeCelebrationOverlay';
import { PhotoLightboxModal } from './components/PhotoLightboxModal';
import { pianoAudio, type AudioStateSnapshot } from './utils/pianoAudio';

export default function App() {
  const engineRef = useRef<CinematicWorldEngine | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const transitionEndTimerRef = useRef<number | null>(null);

  const [stage, setStage] = useState<ExperienceStage>('intro');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isGiftAnimating, setIsGiftAnimating] = useState(false);
  const [isLetterOpen, setIsLetterOpen] = useState(false);

  const [selectedWishId, setSelectedWishId] = useState<number | null>(null);
  const [openedWishIds, setOpenedWishIds] = useState<number[]>([]);

  const [focusedGalleryIndex, setFocusedGalleryIndex] = useState<number | null>(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const [candlesRemaining, setCandlesRemaining] = useState(6);
  const [isBlowingCandles, setIsBlowingCandles] = useState(false);
  const [cakeCelebrated, setCakeCelebrated] = useState(false);
  const [showCakeOverlay, setShowCakeOverlay] = useState(false);
  const prevCakeCelebratedRef = useRef(false);

  const [audioState, setAudioState] = useState<AudioStateSnapshot>({
    isPlaying: false,
    volume: 0.65,
    isMuted: false,
  });

  useEffect(() => {
    const unsub = pianoAudio.subscribe(setAudioState);
    return () => {
      unsub();
      if (transitionTimerRef.current !== null) window.clearTimeout(transitionTimerRef.current);
      if (transitionEndTimerRef.current !== null) window.clearTimeout(transitionEndTimerRef.current);
    };
  }, []);

  // Coordinate 3D celebration sparkles/camera, Happy Birthday chime song & overlay on false -> true
  useEffect(() => {
    const wasCelebrated = prevCakeCelebratedRef.current;
    prevCakeCelebratedRef.current = cakeCelebrated;

    if (!wasCelebrated && cakeCelebrated) {
      engineRef.current?.setCakeCelebrated(true);
      setShowCakeOverlay(true);
      pianoAudio.playHappyBirthdaySong();
    } else if (wasCelebrated && !cakeCelebrated) {
      engineRef.current?.setCakeCelebrated(false);
      setShowCakeOverlay(false);
      pianoAudio.stopCelebrationSong();
    }
  }, [cakeCelebrated]);

  const handleSelectStage = useCallback(
    (nextStage: ExperienceStage) => {
      if (nextStage === stage) return;

      if (transitionTimerRef.current !== null) window.clearTimeout(transitionTimerRef.current);
      if (transitionEndTimerRef.current !== null) window.clearTimeout(transitionEndTimerRef.current);

      setIsTransitioning(true);

      // Silky cinema cross-dissolve synced with 3D backdrop & camera glide
      transitionTimerRef.current = window.setTimeout(() => {
        setStage(nextStage);
        engineRef.current?.setStage(nextStage);
        if (nextStage === 'wishes') {
          engineRef.current?.setOpenedWishes(openedWishIds);
        }
        if (nextStage !== 'letter') {
          setIsLetterOpen(false);
          engineRef.current?.setLetterOpen(false);
        }
        if (nextStage !== 'wishes') {
          setSelectedWishId(null);
        }
        if (nextStage !== 'cake') {
          setIsBlowingCandles(false);
          pianoAudio.stopCelebrationSong();
        }

        transitionEndTimerRef.current = window.setTimeout(() => {
          setIsTransitioning(false);
        }, 145);
      }, 115);
    },
    [openedWishIds, stage]
  );

  const handleOpenGift = useCallback(() => {
    if (isGiftAnimating || isUnlocked) return;
    setIsGiftAnimating(true);

    if (!audioState.isMuted && !pianoAudio.isPlaying()) {
      void pianoAudio.play();
    }

    if (engineRef.current) {
      engineRef.current.playGiftOpeningSequence(() => {
        setIsGiftAnimating(false);
        setIsUnlocked(true);
        setStage('reveal');
        engineRef.current?.setStage('reveal');
      });
    } else {
      setIsGiftAnimating(false);
      setIsUnlocked(true);
      setStage('reveal');
    }
  }, [audioState.isMuted, isGiftAnimating, isUnlocked]);

  const handleGardenBloom = useCallback(() => {
    engineRef.current?.triggerGardenBloom();
  }, []);

  const handleToggleLetter = useCallback((open: boolean) => {
    setIsLetterOpen(open);
    engineRef.current?.setLetterOpen(open);
  }, []);

  const handleSelectWish = useCallback((wishId: number | null) => {
    setSelectedWishId(wishId);
    engineRef.current?.focusWishOrb(wishId);
    if (wishId !== null) {
      setOpenedWishIds((prev) => {
        const next = prev.includes(wishId) ? prev : [...prev, wishId];
        engineRef.current?.setOpenedWishes(next);
        return next;
      });
    }
  }, []);

  const handleReleaseAllWishes = useCallback(() => {
    const allIds = WISHES_LIST.map((w) => w.id);
    setOpenedWishIds(allIds);
    setSelectedWishId(null);
    engineRef.current?.setOpenedWishes(allIds);
    engineRef.current?.focusWishOrb(null);
  }, []);

  const handleFocusGallery = useCallback((idx: number | null) => {
    setFocusedGalleryIndex(idx);
    engineRef.current?.focusGalleryFrame(idx);
  }, []);

  const handleCakeMakeAWish = useCallback(() => {
    if (cakeCelebrated || isBlowingCandles) return;
    setIsBlowingCandles(true);
    pianoAudio.playCandleBlowSound();
    if (engineRef.current) {
      engineRef.current.triggerCakeMakeAWish(
        () => {
          setIsBlowingCandles(false);
          setCandlesRemaining(0);
          setCakeCelebrated(true);
        },
        (remaining) => {
          setCandlesRemaining(remaining);
        }
      );
    } else {
      setIsBlowingCandles(false);
      setCandlesRemaining(0);
      setCakeCelebrated(true);
    }
  }, [cakeCelebrated, isBlowingCandles]);

  const handleCakeRelight = useCallback(() => {
    setIsBlowingCandles(false);
    setCakeCelebrated(false);
    setCandlesRemaining(6);
    pianoAudio.stopCelebrationSong();
    engineRef.current?.relightCakeCandles();
  }, []);

  const handleReplay = useCallback(() => {
    if (transitionTimerRef.current !== null) window.clearTimeout(transitionTimerRef.current);
    if (transitionEndTimerRef.current !== null) window.clearTimeout(transitionEndTimerRef.current);

    pianoAudio.stopCelebrationSong();
    setIsTransitioning(true);
    transitionTimerRef.current = window.setTimeout(() => {
      setIsUnlocked(false);
      setIsGiftAnimating(false);
      setIsLetterOpen(false);
      setSelectedWishId(null);
      setOpenedWishIds([]);
      setFocusedGalleryIndex(0);
      setLightboxIndex(null);
      setIsBlowingCandles(false);
      setCakeCelebrated(false);
      setCandlesRemaining(6);
      setStage('intro');
      engineRef.current?.resetExperience();

      transitionEndTimerRef.current = window.setTimeout(() => {
        setIsTransitioning(false);
      }, 95);
    }, 95);
  }, []);

  const worldCallbacks = useMemo<WorldCallbacks>(
    () => ({
      onGiftClicked: () => {
        if (stage === 'intro') {
          handleOpenGift();
        }
      },
      onLetterEnvelopeClicked: () => {
        if (stage === 'letter') {
          handleToggleLetter(!isLetterOpen);
        }
      },
      onWishSelected: (wishId) => {
        if (stage !== 'wishes') {
          setStage('wishes');
          engineRef.current?.setStage('wishes');
        }
        handleSelectWish(wishId);
      },
      onGalleryFrameClicked: (idx) => {
        if (stage !== 'gallery') {
          setStage('gallery');
          engineRef.current?.setStage('gallery');
        }
        handleFocusGallery(idx);
        setLightboxIndex(idx);
      },
      onCandleBlown: (_candleId, allOut) => {
        pianoAudio.playCandleBlowSound();
        setCandlesRemaining((prev) => Math.max(0, prev - 1));
        if (allOut) {
          setCandlesRemaining(0);
          setCakeCelebrated(true);
        }
      },
    }),
    [
      handleFocusGallery,
      handleOpenGift,
      handleSelectWish,
      handleToggleLetter,
      isLetterOpen,
      stage,
    ]
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative w-full h-[100dvh] overflow-hidden bg-[#EFE5DE] select-none">
        <CinematicViewport
          callbacks={worldCallbacks}
          onEngineReady={(engine) => {
            engineRef.current = engine;
            engine.setStage('intro');
          }}
        />

        <ChapterHud
          stage={stage}
          isTransitioning={isTransitioning}
          isUnlocked={isUnlocked}
          isGiftAnimating={isGiftAnimating}
          isLetterOpen={isLetterOpen}
          selectedWishId={selectedWishId}
          openedWishIds={openedWishIds}
          focusedGalleryIndex={focusedGalleryIndex}
          isBlowingCandles={isBlowingCandles}
          cakeCelebrated={cakeCelebrated}
          candlesRemaining={candlesRemaining}
          audioState={audioState}
          onOpenGift={handleOpenGift}
          onSelectStage={handleSelectStage}
          onGardenBloom={handleGardenBloom}
          onToggleLetter={handleToggleLetter}
          onSelectWish={handleSelectWish}
          onReleaseAllWishes={handleReleaseAllWishes}
          onFocusGallery={handleFocusGallery}
          onOpenLightbox={(idx) => setLightboxIndex(idx)}
          onCakeMakeAWish={handleCakeMakeAWish}
          onCakeRelight={handleCakeRelight}
          onReplay={handleReplay}
          onToggleAudioPlay={() => {
            void pianoAudio.toggle();
          }}
          onToggleAudioMute={() => pianoAudio.toggleMute()}
          onVolumeChange={(v) => pianoAudio.setVolume(v)}
          onPauseBackgroundAudio={() => pianoAudio.pause()}
        />

        <CakeCelebrationOverlay
          visible={stage === 'cake' && showCakeOverlay}
          cakeCelebrated={cakeCelebrated}
        />

        <PhotoLightboxModal
          selectedIndex={lightboxIndex}
          onSelectIndex={setLightboxIndex}
        />
      </div>
    </MotionConfig>
  );
}
