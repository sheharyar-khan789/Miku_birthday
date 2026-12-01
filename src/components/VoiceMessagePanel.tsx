import { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { GENERATED_ARTWORK, MEDIA_ASSETS } from '../config/assets';
import { SECTION_08_VOICE } from '../config/birthdayContent';
import { getAssetsManifest } from '../utils/assetsManifest';

interface VoiceMessagePanelProps {
  onVoicePlayStart?: () => void;
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const s = Math.floor(seconds);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function VoiceMessagePanel({ onVoicePlayStart }: VoiceMessagePanelProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [hasAudioFile, setHasAudioFile] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    let active = true;
    void (async () => {
      const manifest = await getAssetsManifest();
      if (active) setHasAudioFile(manifest.personalVoice);
    })();
    return () => {
      active = false;
    };
  }, []);

  const togglePlay = () => {
    if (!hasAudioFile || !audioRef.current) return;
    if (audioRef.current.paused) {
      onVoicePlayStart?.();
      void audioRef.current.play();
      setIsPlaying(true);
    } else {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (value: number) => {
    setCurrentTime(value);
    if (audioRef.current) audioRef.current.currentTime = value;
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (audioRef.current) audioRef.current.muted = next;
  };

  return (
    <div className="w-full max-w-xl mx-auto rounded-3xl bg-[rgba(255,253,251,0.96)] text-[#493641] border border-[#D8B77B]/65 p-5 sm:p-8 shadow-[0_24px_65px_rgba(0,0,0,0.42)]">
      {hasAudioFile && (
        <audio
          ref={audioRef}
          src={MEDIA_ASSETS.personalVoiceUrl}
          preload="metadata"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => setIsPlaying(false)}
          onError={() => setHasAudioFile(false)}
        />
      )}

      <div className="text-center space-y-1.5 mb-5">
        <p className="text-[11px] tracking-[0.22em] uppercase text-[#8E6B30] font-semibold">
          Spoken From The Heart
        </p>
        <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#493641]">
          {SECTION_08_VOICE.heading}
        </h2>
        <p className="text-xs sm:text-sm text-[#493641]/75">{SECTION_08_VOICE.subtitle}</p>
      </div>

      <div className="flex items-center gap-3.5 mb-5">
        <div className="relative w-12 h-12 rounded-2xl overflow-hidden border border-[#D8B77B]/60 shrink-0 bg-[#F8EAF0]">
          <img
            src={GENERATED_ARTWORK.letterFloralAccent}
            alt="Floral keepsake emblem"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-[#FFFDFB]/40">
            <Mic className="w-4 h-4 text-[#493641]" aria-hidden="true" />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-semibold text-[#493641] truncate">
            Voice Note from Shaharyar
          </p>
          <p className="text-xs text-[#493641]/70">
            {hasAudioFile
              ? 'Press play whenever you are ready to listen 🎧'
              : 'A quiet note saved for December 6, 2026 🤍'}
          </p>
        </div>
      </div>

      <div
        className="h-11 flex items-center justify-between gap-1 px-2.5 mb-5 rounded-xl bg-[#F8EAF0]/75 border border-[#E9C8D6]"
        aria-hidden="true"
      >
        {[
          28, 44, 70, 52, 84, 48, 76, 90, 62, 44, 78, 56, 86, 64, 46, 74, 52, 84, 60, 40,
        ].map((heightPct, idx) => {
          const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;
          const active = hasAudioFile && (idx / 20) * 100 <= progressPct;
          return (
            <span
              key={idx}
              className={`w-1.5 rounded-full transition-colors ${
                active ? 'bg-[#8E6B30]' : 'bg-[#B989A0]/45'
              }`}
              style={{ height: `${heightPct}%` }}
            />
          );
        })}
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#493641]/75 tabular-nums w-10">
            {formatClock(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={hasAudioFile ? currentTime : 0}
            disabled={!hasAudioFile}
            aria-label="Voice message progress"
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="w-full accent-[#8E6B30] h-2 rounded-lg cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          />
          <span className="text-xs text-[#493641]/75 tabular-nums w-10 text-right">
            {hasAudioFile ? formatClock(duration) : '--:--'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={togglePlay}
            disabled={!hasAudioFile}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#493641] hover:bg-[#3A2933] disabled:bg-[#493641]/45 text-[#FFFDFB] font-medium text-sm border border-[#D8B77B]/45 cursor-pointer disabled:cursor-not-allowed"
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>{hasAudioFile ? 'Play Voice Note' : 'Voice Note Pending'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleMute}
            disabled={!hasAudioFile}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E9C8D6] text-[#493641] hover:bg-[#F8EAF0] disabled:opacity-40 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {!hasAudioFile && (
        <p className="mt-4 pt-3 border-t border-[#E9C8D6] text-xs text-[#493641]/65 text-center">
          Dil se kuch lafz tumhare liye — whenever the audio note is attached, it plays right here. ✨
        </p>
      )}
    </div>
  );
}
