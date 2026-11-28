import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Maximize, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { GENERATED_ARTWORK, MEDIA_ASSETS } from '../config/assets';
import { SECTION_06_VIDEO_HEADER, VIDEO_STORYBOARD } from '../config/birthdayContent';
import { getAssetsManifest } from '../utils/assetsManifest';

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export function TheatreVideoPanel() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [hasRealVideo, setHasRealVideo] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState<number>(SECTION_06_VIDEO_HEADER.totalDurationSec);

  useEffect(() => {
    let active = true;
    void (async () => {
      const manifest = await getAssetsManifest();
      if (active) setHasRealVideo(manifest.video);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (hasRealVideo !== false || !isPlaying) return;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + 0.25 >= duration) {
          setIsPlaying(false);
          return duration;
        }
        return prev + 0.25;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [hasRealVideo, isPlaying, duration]);

  const togglePlay = () => {
    if (hasRealVideo && videoRef.current) {
      if (videoRef.current.paused) {
        void videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    if (currentTime >= duration) setCurrentTime(0);
    setIsPlaying((prev) => !prev);
  };

  const handleRestart = () => {
    if (hasRealVideo && videoRef.current) {
      videoRef.current.currentTime = 0;
      void videoRef.current.play();
      setIsPlaying(true);
    } else {
      setCurrentTime(0);
      setIsPlaying(true);
    }
  };

  const handleSeek = (value: number) => {
    setCurrentTime(value);
    if (hasRealVideo && videoRef.current) {
      videoRef.current.currentTime = value;
    }
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  };

  const handleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (el.requestFullscreen) {
      void el.requestFullscreen();
    } else if (videoRef.current && 'webkitEnterFullscreen' in videoRef.current) {
      (videoRef.current as HTMLVideoElement & { webkitEnterFullscreen: () => void }).webkitEnterFullscreen();
    }
  };

  const activeBeat =
    VIDEO_STORYBOARD.find((b) => currentTime >= b.startSec && currentTime < b.endSec) ??
    VIDEO_STORYBOARD[VIDEO_STORYBOARD.length - 1];

  return (
    <div className="w-full max-w-3xl mx-auto space-y-4">
      <div className="text-center space-y-1.5">
        <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#FFFDFB]">
          {SECTION_06_VIDEO_HEADER.title}
        </h2>
        <p className="text-xs sm:text-sm text-[#F8EAF0]/80">
          {SECTION_06_VIDEO_HEADER.subtitle}
        </p>
      </div>

      <div
        ref={containerRef}
        className="rounded-2xl bg-[#1A1017] border border-[#D8B77B]/55 shadow-[0_24px_70px_rgba(0,0,0,0.65)] overflow-hidden"
      >
        <div className="relative aspect-video w-full bg-[#120B10] overflow-hidden">
          {hasRealVideo ? (
            <video
              ref={videoRef}
              src={MEDIA_ASSETS.videoUrl}
              poster={GENERATED_ARTWORK.videoBackdrop}
              playsInline
              onLoadedMetadata={(e) => {
                const vid = e.currentTarget;
                if (vid.duration && !Number.isNaN(vid.duration)) {
                  setDuration(vid.duration);
                }
              }}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onEnded={() => setIsPlaying(false)}
              onError={() => setHasRealVideo(false)}
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <div className="relative w-full h-full flex items-center justify-center">
              <motion.img
                src={GENERATED_ARTWORK.videoBackdrop}
                alt="Atmospheric floral film backdrop"
                referrerPolicy="no-referrer"
                animate={
                  isPlaying
                    ? { scale: [1, 1.07], opacity: [0.6, 0.78] }
                    : { scale: 1.02, opacity: 0.62 }
                }
                transition={{ duration: 12, repeat: Infinity, repeatType: 'reverse' }}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#140B11]/92 via-[#1F121B]/55 to-[#140B11]/65"
                aria-hidden="true"
              />

              <div className="relative z-10 px-6 sm:px-12 text-center max-w-xl">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeBeat.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.55 }}
                    className="space-y-2"
                  >
                    <p className="text-[11px] tracking-[0.22em] uppercase text-[#E8CFA0] tabular-nums">
                      {activeBeat.label}
                    </p>
                    <h3 className="font-display text-xl sm:text-3xl font-semibold text-[#FFFDFB]">
                      “{activeBeat.caption}”
                    </h3>
                    {activeBeat.subcaption && (
                      <p className="text-xs sm:text-sm text-[#F8EAF0]/80">
                        {activeBeat.subcaption}
                      </p>
                    )}
                  </motion.div>
                </AnimatePresence>

                {!isPlaying && currentTime === 0 && (
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="mt-5 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl gold-ribbon-gradient text-[#493641] font-semibold text-sm shadow-lg cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Play Screening</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Theatre Controls */}
        <div className="px-4 py-3 bg-[#1E121A] border-t border-[#D8B77B]/25 space-y-2.5">
          <div className="flex items-center gap-3">
            <span className="text-xs text-[#F8EAF0]/80 tabular-nums w-10">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration}
              step={0.25}
              value={currentTime}
              aria-label="Film progress"
              onChange={(e) => handleSeek(Number(e.target.value))}
              className="w-full accent-[#D8B77B] cursor-pointer h-1.5 rounded-lg"
            />
            <span className="text-xs text-[#F8EAF0]/80 tabular-nums w-10 text-right">
              {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl bg-[#D8B77B] text-[#493641] font-medium text-xs sm:text-sm hover:bg-[#E8CFA0] transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRestart}
                aria-label="Restart film"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-[#F8EAF0]/20 text-[#F8EAF0] hover:bg-[#F8EAF0]/10 flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>

              {hasRealVideo && (
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Unmute film' : 'Mute film'}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[#F8EAF0]/20 text-[#F8EAF0] hover:bg-[#F8EAF0]/10 flex items-center justify-center cursor-pointer"
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleFullscreen}
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl border border-[#F8EAF0]/20 text-[#F8EAF0] hover:bg-[#F8EAF0]/10 text-xs font-medium cursor-pointer"
            >
              <Maximize className="w-4 h-4" aria-hidden="true" />
              <span>Fullscreen</span>
            </button>
          </div>
        </div>
      </div>

      {/* Compact Storyboard Beat Selector */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {VIDEO_STORYBOARD.map((beat) => {
          const isCurrent = activeBeat.id === beat.id;
          return (
            <button
              key={beat.id}
              type="button"
              onClick={() => handleSeek(beat.startSec)}
              className={`min-h-[40px] px-2.5 py-2 rounded-xl text-left border transition-colors cursor-pointer ${
                isCurrent
                  ? 'bg-[rgba(216,183,123,0.22)] border-[#D8B77B] text-[#FFFDFB]'
                  : 'bg-[rgba(30,18,26,0.82)] border-[#F8EAF0]/15 text-[#F8EAF0]/75 hover:border-[#D8B77B]/50'
              }`}
            >
              <p className="text-[10px] font-medium text-[#E8CFA0] tabular-nums">
                {beat.label}
              </p>
              <p className="text-[11px] truncate mt-0.5">{beat.caption}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
