import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Flame,
  MailOpen,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BIRTHDAY_META,
  EXPERIENCE_STAGES,
  SECTION_01_INTRO,
  SECTION_02_REVEAL,
  SECTION_03_LETTER,
  SECTION_04_WISHES_HEADER,
  SECTION_05_GALLERY_HEADER,
  SECTION_07_CAKE,
  SECTION_09_FINALE,
  SECTION_GARDEN,
  WISHES_LIST,
  type ExperienceStage,
} from '../config/birthdayContent';
import { GALLERY_PHOTOS, GENERATED_ARTWORK } from '../config/assets';
import type { AudioStateSnapshot } from '../utils/pianoAudio';
import { TheatreVideoPanel } from './TheatreVideoPanel';
import { VoiceMessagePanel } from './VoiceMessagePanel';

interface ChapterHudProps {
  stage: ExperienceStage;
  isTransitioning: boolean;
  isUnlocked: boolean;
  isGiftAnimating: boolean;
  isLetterOpen: boolean;
  selectedWishId: number | null;
  openedWishIds: number[];
  focusedGalleryIndex: number | null;
  isBlowingCandles: boolean;
  cakeCelebrated: boolean;
  candlesRemaining: number;
  audioState: AudioStateSnapshot;
  onOpenGift: () => void;
  onSelectStage: (stage: ExperienceStage) => void;
  onGardenBloom: () => void;
  onToggleLetter: (open: boolean) => void;
  onSelectWish: (id: number | null) => void;
  onReleaseAllWishes: () => void;
  onFocusGallery: (index: number | null) => void;
  onOpenLightbox: (index: number) => void;
  onCakeMakeAWish: () => void;
  onCakeRelight: () => void;
  onReplay: () => void;
  onToggleAudioPlay: () => void;
  onToggleAudioMute: () => void;
  onVolumeChange: (val: number) => void;
  onPauseBackgroundAudio: () => void;
}

const EVENING_STAGES: ReadonlySet<ExperienceStage> = new Set([
  'wishes',
  'video',
  'cake',
  'voice',
  'finale',
]);

export function ChapterHud({
  stage,
  isTransitioning,
  isUnlocked,
  isGiftAnimating,
  isLetterOpen,
  selectedWishId,
  openedWishIds,
  focusedGalleryIndex,
  isBlowingCandles,
  cakeCelebrated,
  candlesRemaining,
  audioState,
  onOpenGift,
  onSelectStage,
  onGardenBloom,
  onToggleLetter,
  onSelectWish,
  onReleaseAllWishes,
  onFocusGallery,
  onOpenLightbox,
  onCakeMakeAWish,
  onCakeRelight,
  onReplay,
  onToggleAudioPlay,
  onToggleAudioMute,
  onVolumeChange,
  onPauseBackgroundAudio,
}: ChapterHudProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const stageIndex = EXPERIENCE_STAGES.findIndex((s) => s.id === stage);
  const currentStageMeta = EXPERIENCE_STAGES[stageIndex] ?? EXPERIENCE_STAGES[0];
  const isEvening = EVENING_STAGES.has(stage);

  const goPrev = () => {
    if (stageIndex > 0) {
      onSelectStage(EXPERIENCE_STAGES[stageIndex - 1].id);
    }
  };

  const goNext = () => {
    if (stageIndex < EXPERIENCE_STAGES.length - 1) {
      onSelectStage(EXPERIENCE_STAGES[stageIndex + 1].id);
    }
  };

  const selectedWishIndex =
    selectedWishId !== null
      ? WISHES_LIST.findIndex((w) => w.id === selectedWishId)
      : -1;
  const selectedWish = selectedWishIndex >= 0 ? WISHES_LIST[selectedWishIndex] : null;

  const activeGalleryIdx = focusedGalleryIndex ?? 0;

  const surfaceClass = isEvening
    ? 'bg-[rgba(22,12,20,0.9)] text-[#FFFDF9] border-[#DFBE7E]/38'
    : 'bg-[rgba(255,252,248,0.92)] text-[#3E2C36] border-[#D4AF6A]/48';

  const kickerClass = isEvening ? 'text-[#E8CFA0]' : 'text-[#8C682C]';
  const mutedTextClass = isEvening ? 'text-[#F8EAF0]/80' : 'text-[#493641]/78';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-hidden">
      {/* Silky Film Cross-Dissolve Veil Between Chapter Cuts */}
      <AnimatePresence>
        {isTransitioning && (
          <motion.div
            key="film-crossfade-veil"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.28 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className={`pointer-events-none fixed inset-0 z-30 ${
              isEvening ? 'bg-[#170E19]' : 'bg-[#EFE5DE]'
            }`}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Row 1: Editorial Cinema Title Header */}
      <header
        className={`pointer-events-auto shrink-0 w-full h-13 px-3 sm:px-7 flex items-center justify-between gap-2 sm:gap-4 border-b transition-colors duration-500 ${
          isEvening
            ? 'bg-[rgba(20,11,18,0.88)] border-[#DFBE7E]/25 text-[#FFFDF9]'
            : 'bg-[rgba(255,252,248,0.9)] border-[#D4AF6A]/35 text-[#3E2C36]'
        }`}
      >
        <button
          type="button"
          onClick={() => onSelectStage(isUnlocked ? 'reveal' : 'intro')}
          className="font-display text-base sm:text-xl font-semibold tracking-wide whitespace-nowrap shrink-0 cursor-pointer"
        >
          {BIRTHDAY_META.projectTitle}
        </button>

        <span
          className={`text-[11px] sm:text-[13px] font-medium tracking-[0.06em] truncate ${kickerClass}`}
        >
          {currentStageMeta.chapterLabel}
        </span>

        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          aria-label={dockCollapsed ? 'Show navigation controls' : 'Hide navigation controls'}
          className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 sm:px-3 py-1 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            isEvening
              ? 'border-[#DFBE7E]/38 bg-[rgba(38,22,33,0.92)] hover:bg-[rgba(58,36,50,0.95)] text-[#F8EAF0]'
              : 'border-[#D4AF6A]/50 bg-[#F8F1EC] hover:bg-[#EFE2DA] text-[#3E2C36]'
          }`}
        >
          <Eye className="w-3.5 h-3.5 text-[#C59B52]" aria-hidden="true" />
          <span className="hidden sm:inline">{dockCollapsed ? 'Show HUD' : 'Cinema View'}</span>
        </button>
      </header>

      {/* Row 2: Center Stage Editorial Layer */}
      <div className="relative flex-1 min-h-0 flex flex-col justify-between px-3 sm:px-6 py-2 sm:py-4 overflow-y-auto">
        <AnimatePresence>
          {/* SCENE 01: SECRET GIFT OPENING — Open architectural stage, unobstructed 3D coffret */}
          {stage === 'intro' && (
            <motion.div
              key="stage-intro"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55 }}
              className="flex-1 flex flex-col items-center justify-between text-center py-0.5"
            >
              <div className="space-y-1 max-w-xl mx-auto px-4 pt-1 pb-2 rounded-2xl bg-[rgba(248,239,233,0.72)] border border-[#D4AF6A]/30 shadow-sm">
                <div className="flex items-center justify-center gap-2.5">
                  <span className="h-px w-7 bg-[#C49B53]/80" aria-hidden="true" />
                  <p className="text-[10px] sm:text-xs tracking-[0.24em] uppercase text-[#8C682C] font-semibold">
                    {SECTION_01_INTRO.eyebrow}
                  </p>
                  <span className="h-px w-7 bg-[#C49B53]/80" aria-hidden="true" />
                </div>
                <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#3B2933] tracking-tight">
                  {SECTION_01_INTRO.heading}
                </h1>
                <p className="text-xs sm:text-sm text-[#3B2933]/85 max-w-md mx-auto">
                  {SECTION_01_INTRO.subtitle}
                </p>
              </div>

              <div className="pointer-events-auto pb-1 space-y-1.5">
                {!isGiftAnimating ? (
                  <>
                    <button
                      type="button"
                      onClick={onOpenGift}
                      className="min-h-[46px] px-8 sm:px-9 py-2.5 rounded-xl gold-ribbon-gradient text-[#3B2933] font-semibold tracking-wider text-sm sm:text-base shadow-[0_12px_32px_rgba(164,124,58,0.34)] border border-[#FFFDF9]/90 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                    >
                      {SECTION_01_INTRO.primaryCta}
                    </button>
                    <p className="text-[11px] text-[#785722] font-medium tracking-wide bg-[rgba(248,239,233,0.78)] px-3 py-0.5 rounded-md inline-block">
                      Tap the gift box or press above to begin
                    </p>
                  </>
                ) : (
                  <p className="px-6 py-2.5 rounded-xl bg-[rgba(255,252,248,0.94)] border border-[#D4AF6A]/55 text-sm text-[#3B2933] font-medium shadow-md">
                    Opening your surprise...
                  </p>
                )}
              </div>
            </motion.div>
          )}

          {/* SCENE 02: IDENTITY REVEAL INVITATION CARD */}
          {stage === 'reveal' && (
            <motion.div
              key="stage-reveal"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.6 }}
              className="my-auto max-w-xl w-full mx-auto pointer-events-auto"
            >
              <div className="rounded-3xl bg-[rgba(255,252,248,0.97)] text-[#3E2C36] border border-[#D4AF6A]/65 overflow-hidden text-center shadow-[0_26px_65px_rgba(52,35,44,0.2)]">
                <div className="relative h-20 sm:h-24 w-full overflow-hidden border-b border-[#EAD9CF]">
                  <img
                    src={GENERATED_ARTWORK.letterFloralAccent}
                    alt="Floral stationery crest"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#FFFDF9]/35 to-[#FFFDF9]" />
                </div>

                <div className="px-5 sm:px-9 pb-6 sm:pb-8 pt-2">
                  <p className="text-[11px] sm:text-xs tracking-[0.24em] uppercase text-[#8C682C] font-semibold">
                    {SECTION_02_REVEAL.revealEyebrow}
                  </p>
                  <p className="font-display text-3xl sm:text-5xl font-bold tracking-wider text-[#3E2C36] mt-1 mb-1.5">
                    {SECTION_02_REVEAL.revealSender}
                  </p>
                  <p className="text-xs sm:text-sm text-[#3E2C36]/75 mb-4 sm:mb-5">
                    {SECTION_02_REVEAL.supportingText}
                  </p>

                  <div className="border-t border-b border-[#EAD9CF] py-4 my-4 space-y-1.5">
                    <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#3E2C36]">
                      {SECTION_02_REVEAL.cardMainHeading}
                    </h2>
                    <p className="font-display italic text-lg sm:text-xl text-[#8C682C]">
                      {SECTION_02_REVEAL.cardSecondaryHeading}
                    </p>
                    <p className="text-xs sm:text-base text-[#3E2C36]/85 max-w-md mx-auto pt-1 leading-relaxed">
                      {SECTION_02_REVEAL.cardMessage}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectStage('garden')}
                    className="inline-flex items-center justify-center gap-2 min-h-[46px] px-7 py-2.5 rounded-xl bg-[#3E2C36] hover:bg-[#2F2028] text-[#FFFDF9] text-sm font-medium tracking-wide border border-[#D4AF6A]/50 shadow-md cursor-pointer"
                  >
                    <span>{SECTION_02_REVEAL.ctaLabel}</span>
                    <ChevronRight className="w-4 h-4 text-[#DFBE7E]" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* SCENE 03: ENCHANTED ROSE GARDEN */}
          {stage === 'garden' && (
            <motion.div
              key="stage-garden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              className="flex-1 flex flex-col items-center justify-between text-center py-1"
            >
              <div className="max-w-2xl mx-auto px-4 pt-1">
                <div className="flex items-center justify-center gap-3 mb-1.5">
                  <span className="h-px w-8 bg-[#C49B53]/80" aria-hidden="true" />
                  <span className="text-[11px] tracking-[0.24em] uppercase text-[#8C682C] font-semibold">
                    The Rose Conservatory
                  </span>
                  <span className="h-px w-8 bg-[#C49B53]/80" aria-hidden="true" />
                </div>
                <h2 className="font-display italic text-xl sm:text-3xl font-medium text-[#3B2933] leading-snug">
                  “{SECTION_GARDEN.quote}”
                </h2>
              </div>

              <div className="pointer-events-auto flex flex-col items-center gap-2 pb-1">
                <p className={`text-xs px-4 py-1.5 rounded-lg border shadow-sm ${surfaceClass}`}>
                  {SECTION_GARDEN.subtitle}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={onGardenBloom}
                    className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[rgba(255,252,248,0.94)] hover:bg-[#FFFDF9] text-[#3E2C36] font-semibold text-sm shadow-md border border-[#D4AF6A]/65 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#B6893E]" aria-hidden="true" />
                    <span>{SECTION_GARDEN.bloomButtonLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectStage('letter')}
                    className="inline-flex items-center gap-2 min-h-[46px] px-7 py-2.5 rounded-xl gold-ribbon-gradient text-[#3B2933] font-semibold text-sm shadow-md border border-[#FFFDF9]/85 cursor-pointer"
                  >
                    <span>{SECTION_GARDEN.ctaLabel}</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* SCENE 04: HEARTFELT BIRTHDAY LETTER */}
          {stage === 'letter' && (
            <motion.div
              key="stage-letter"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-between py-1"
            >
              {!isLetterOpen ? (
                <>
                  <div className="text-center max-w-lg mx-auto px-4 pt-1">
                    <p className={`text-[11px] tracking-[0.24em] uppercase font-semibold ${kickerClass}`}>
                      {SECTION_03_LETTER.kicker}
                    </p>
                    <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#3B2933]">
                      {SECTION_03_LETTER.heading}
                    </h2>
                  </div>

                  <div className="pointer-events-auto flex flex-col items-center gap-2 pb-1">
                    <button
                      type="button"
                      onClick={() => onToggleLetter(true)}
                      className="inline-flex items-center gap-2 min-h-[46px] px-7 py-2.5 rounded-xl gold-ribbon-gradient text-[#3B2933] font-semibold text-sm shadow-lg border border-[#FFFDF9]/85 cursor-pointer"
                    >
                      <MailOpen className="w-4 h-4" aria-hidden="true" />
                      <span>{SECTION_03_LETTER.openPrompt}</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="pointer-events-auto my-auto max-w-2xl w-full mx-auto rounded-3xl bg-[rgba(255,253,249,0.98)] text-[#3E2C36] border border-[#D4AF6A]/70 shadow-[0_24px_65px_rgba(52,35,44,0.22)] overflow-hidden">
                  <div className="px-5 sm:px-6 py-3.5 bg-[#F8F1EC] border-b border-[#EAD9CF] flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={GENERATED_ARTWORK.letterFloralAccent}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-xl object-cover border border-[#D4AF6A]/60"
                      />
                      <p className="font-script text-2xl text-[#8C682C]">Dear Miku,</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleLetter(false)}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1 rounded-lg border border-[#D4AF6A]/55 text-xs font-medium text-[#3E2C36] hover:bg-[#FFFDF9] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Close Letter</span>
                    </button>
                  </div>

                  <div className="p-5 sm:p-7 max-h-[48dvh] sm:max-h-[54dvh] overflow-y-auto space-y-4 text-[15px] sm:text-[16px] leading-[1.8]">
                    {SECTION_03_LETTER.paragraphs.map((p, idx) => (
                      <p
                        key={idx}
                        className={
                          idx === 0
                            ? 'font-display text-2xl sm:text-3xl font-semibold text-[#3E2C36]'
                            : ''
                        }
                      >
                        {p}
                      </p>
                    ))}
                    <p className="font-script text-2xl text-[#3E2C36] pt-3 border-t border-[#EAD9CF]">
                      {SECTION_03_LETTER.signature}
                    </p>
                  </div>

                  <div className="px-5 sm:px-6 py-3 bg-[#FFFDF9] border-t border-[#EAD9CF] flex justify-end">
                    <button
                      type="button"
                      onClick={() => onSelectStage('wishes')}
                      className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#3E2C36] text-[#FFFDF9] text-xs sm:text-sm font-medium hover:bg-[#2F2028] cursor-pointer"
                    >
                      <span>Continue to Your Wishes</span>
                      <ChevronRight className="w-4 h-4 text-[#DFBE7E]" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* SCENE 05: TEN WISHES TWILIGHT LANTERN SANCTUARY */}
          {stage === 'wishes' && (
            <motion.div
              key="stage-wishes"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="flex-1 flex flex-col justify-between py-0.5"
            >
              <div className="max-w-lg mx-auto text-center px-4 py-1.5 rounded-xl bg-[rgba(22,12,24,0.68)] border border-[#DFBE7E]/28">
                <h2 className="font-display text-xl sm:text-3xl font-semibold text-[#FFFDF9]">
                  {SECTION_04_WISHES_HEADER.title}
                </h2>
                <p className="text-[11px] sm:text-xs mt-0.5 text-[#F8EAF0]/80">
                  {SECTION_04_WISHES_HEADER.subtitle} · {openedWishIds.length} of{' '}
                  {WISHES_LIST.length} released
                </p>
              </div>

              <div className="space-y-2 pointer-events-auto">
                <AnimatePresence mode="wait">
                  {selectedWish && (
                    <motion.div
                      key={selectedWish.id}
                      initial={{ opacity: 0, y: 12, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="max-w-lg mx-auto rounded-2xl bg-[rgba(255,252,248,0.96)] text-[#3E2C36] border border-[#DFBE7E]/80 px-4 py-3 sm:px-5 sm:py-4 shadow-2xl"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-semibold uppercase tracking-widest text-[#8C682C]">
                          Lantern {String(selectedWish.id).padStart(2, '0')} · {selectedWish.title}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const prevIdx =
                                (selectedWishIndex - 1 + WISHES_LIST.length) %
                                WISHES_LIST.length;
                              onSelectWish(WISHES_LIST[prevIdx].id);
                            }}
                            aria-label="Previous wish"
                            className="min-w-[30px] min-h-[30px] rounded-lg flex items-center justify-center hover:bg-[#F5EBE4] cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextIdx = (selectedWishIndex + 1) % WISHES_LIST.length;
                              onSelectWish(WISHES_LIST[nextIdx].id);
                            }}
                            aria-label="Next wish"
                            className="min-w-[30px] min-h-[30px] rounded-lg flex items-center justify-center hover:bg-[#F5EBE4] cursor-pointer"
                          >
                            <ChevronRight className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectWish(null)}
                            aria-label="Close wish"
                            className="min-w-[30px] min-h-[30px] rounded-lg flex items-center justify-center hover:bg-[#F5EBE4] cursor-pointer"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <p className="font-display text-lg sm:text-2xl font-medium text-[#3E2C36] leading-snug">
                        “{selectedWish.text}”
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className={`max-w-2xl mx-auto flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-2 rounded-2xl border shadow-lg ${surfaceClass}`}>
                  {WISHES_LIST.map((w) => {
                    const isActive = selectedWishId === w.id;
                    const isDiscovered = openedWishIds.includes(w.id);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onSelectWish(isActive ? null : w.id)}
                        className={`min-w-[34px] min-h-[34px] px-2 rounded-xl text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#DFBE7E] text-[#2B1B24] border border-[#FFFDF9]'
                            : isDiscovered
                              ? 'bg-[rgba(223,190,126,0.28)] text-[#FFF2D4] border border-[#DFBE7E]/65'
                              : 'bg-[rgba(255,255,255,0.08)] text-[#F8EAF0]/80 hover:bg-[rgba(255,255,255,0.16)]'
                        }`}
                      >
                        {String(w.id).padStart(2, '0')}
                      </button>
                    );
                  })}
                  {openedWishIds.length < WISHES_LIST.length && (
                    <button
                      type="button"
                      onClick={onReleaseAllWishes}
                      className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-xl gold-ribbon-gradient text-[#3B2933] text-xs font-semibold hover:brightness-105 cursor-pointer ml-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Release All</span>
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* SCENE 06: MEMORY GALLERY EXHIBITION */}
          {stage === 'gallery' && (
            <motion.div
              key="stage-gallery"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col justify-between py-1"
            >
              <div className={`max-w-xl mx-auto text-center px-5 py-2.5 rounded-2xl border shadow-sm ${surfaceClass}`}>
                <h2 className="font-display text-2xl sm:text-4xl font-semibold">
                  {SECTION_05_GALLERY_HEADER.title}
                </h2>
                <p className={`text-xs sm:text-sm mt-0.5 ${mutedTextClass}`}>
                  {SECTION_05_GALLERY_HEADER.subtitle}
                </p>
              </div>

              <div className={`pointer-events-auto max-w-xl mx-auto w-full flex flex-wrap items-center justify-between gap-2.5 px-3 sm:px-4 py-2.5 rounded-2xl border shadow-sm ${surfaceClass}`}>
                <button
                  type="button"
                  onClick={() =>
                    onFocusGallery(
                      (activeGalleryIdx - 1 + GALLERY_PHOTOS.length) %
                        GALLERY_PHOTOS.length
                    )
                  }
                  className="inline-flex items-center gap-1 min-h-[40px] px-2.5 sm:px-3 rounded-xl border border-[#D4AF6A]/50 hover:bg-[#F5EBE4] text-xs font-medium cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Prev</span>
                </button>

                <div className="text-center min-w-0 flex-1">
                  <p className={`text-[11px] font-medium tabular-nums ${kickerClass}`}>
                    Frame {String(activeGalleryIdx + 1).padStart(2, '0')} /{' '}
                    {GALLERY_PHOTOS.length}
                  </p>
                  <p className="font-script text-lg truncate">
                    {GALLERY_PHOTOS[activeGalleryIdx].caption}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenLightbox(activeGalleryIdx)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl gold-ribbon-gradient text-[#3B2933] text-xs font-semibold hover:brightness-105 cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onFocusGallery((activeGalleryIdx + 1) % GALLERY_PHOTOS.length)
                    }
                    className="inline-flex items-center gap-1 min-h-[40px] px-2.5 sm:px-3 rounded-xl border border-[#D4AF6A]/50 hover:bg-[#F5EBE4] text-xs font-medium cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* SCENE 07: PRIVATE CINEMA TRIBUTE */}
          {stage === 'video' && (
            <motion.div
              key="stage-video"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="pointer-events-auto my-auto w-full"
            >
              <TheatreVideoPanel />
            </motion.div>
          )}

          {/* SCENE 08: CANDLELIT BIRTHDAY CAKE (100% unobstructed candle & smoke view) */}
          {stage === 'cake' && (
            <motion.div
              key="stage-cake"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="flex-1 flex flex-col justify-between py-0.5"
            >
              <AnimatePresence mode="wait">
                {!cakeCelebrated ? (
                  <motion.div
                    key="cake-top-prompt"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.28 }}
                    className="max-w-md mx-auto text-center px-3.5 py-1 rounded-xl bg-[rgba(22,12,20,0.62)] border border-[#DFBE7E]/25"
                  >
                    <h2 className="font-display text-lg sm:text-2xl font-semibold text-[#FFFDF9]">
                      {SECTION_07_CAKE.title}
                    </h2>
                    <p className="text-[11px] sm:text-xs text-[#F8EAF0]/80">
                      {SECTION_07_CAKE.subtitle}
                    </p>
                  </motion.div>
                ) : (
                  <div key="cake-top-spacer" className="h-1" aria-hidden="true" />
                )}
              </AnimatePresence>

              <div className="pointer-events-auto flex flex-col items-center gap-1.5 pb-0.5 text-center">
                {!cakeCelebrated ? (
                  isBlowingCandles ? (
                    <div className="px-5 py-2.5 rounded-xl bg-[rgba(22,12,20,0.9)] border border-[#DFBE7E]/55 text-xs sm:text-sm text-[#FFF2D4] font-medium shadow-lg tabular-nums">
                      Close your eyes, Miku... making a wish ({candlesRemaining} candles left)
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={onCakeMakeAWish}
                        className="inline-flex items-center gap-2 min-h-[44px] px-7 py-2.5 rounded-xl gold-ribbon-gradient text-[#3B2933] font-semibold tracking-wider text-sm shadow-[0_10px_28px_rgba(216,183,123,0.38)] border border-[#FFFDF9]/85 cursor-pointer hover:brightness-105"
                      >
                        <Flame className="w-4 h-4" aria-hidden="true" />
                        <span>{SECTION_07_CAKE.buttonLabel}</span>
                      </button>
                      <p className="text-[11px] text-[#F8EAF0]/85 tabular-nums bg-[rgba(22,12,20,0.78)] px-3 py-0.5 rounded-lg border border-[#DFBE7E]/28">
                        {candlesRemaining} of 6 candles lit · tap any candle or press above
                      </p>
                    </>
                  )
                ) : (
                  <div className="px-5 py-3 rounded-2xl bg-[rgba(255,252,248,0.95)] text-[#3E2C36] border border-[#D4AF6A]/70 shadow-2xl space-y-2 max-w-md mx-auto">
                    <p className="font-display text-lg sm:text-2xl font-semibold leading-snug">
                      {SECTION_07_CAKE.finalText}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={onCakeRelight}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1 rounded-xl border border-[#D4AF6A]/60 bg-[#F8F1EC] text-xs font-medium text-[#3E2C36] cursor-pointer hover:bg-[#EFE2DA]"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-[#8C682C]" aria-hidden="true" />
                        <span>{SECTION_07_CAKE.relightLabel}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectStage('voice')}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-4 py-1 rounded-xl bg-[#3E2C36] text-[#FFFDF9] text-xs font-medium cursor-pointer hover:bg-[#2F2028]"
                      >
                        <span>Next Chapter</span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#DFBE7E]" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* SCENE 09: SPOKEN VOICE NOTE */}
          {stage === 'voice' && (
            <motion.div
              key="stage-voice"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="pointer-events-auto my-auto w-full"
            >
              <VoiceMessagePanel onVoicePlayStart={onPauseBackgroundAudio} />
            </motion.div>
          )}

          {/* SCENE 10: STARLIGHT FINALE */}
          {stage === 'finale' && (
            <motion.div
              key="stage-finale"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75 }}
              className="pointer-events-auto my-auto max-w-xl w-full mx-auto rounded-3xl bg-[rgba(22,12,20,0.9)] text-[#FFFDF9] border border-[#DFBE7E]/45 p-6 sm:p-10 text-center shadow-[0_28px_75px_rgba(0,0,0,0.6)]"
            >
              <div className="flex items-center justify-center gap-2.5 mb-2.5">
                <span className="h-px w-6 bg-[#DFBE7E]/65" aria-hidden="true" />
                <p className="text-[11px] sm:text-xs tracking-[0.24em] uppercase text-[#E8CFA0] font-medium">
                  {BIRTHDAY_META.birthdayDate}
                </p>
                <span className="h-px w-6 bg-[#DFBE7E]/65" aria-hidden="true" />
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#FFFDF9] mb-5">
                {SECTION_09_FINALE.heading}
              </h2>

              <div className="space-y-3.5 text-sm sm:text-base text-[#F8EAF0]/90 leading-relaxed whitespace-pre-line mb-6">
                {SECTION_09_FINALE.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>

              <div className="py-4 border-y border-[#DFBE7E]/30 space-y-1.5 mb-6">
                <p className="font-display text-2xl sm:text-4xl font-bold text-[#F2DBA8]">
                  {SECTION_09_FINALE.finalGreeting}
                </p>
                <p className="text-xs sm:text-sm tracking-[0.18em] uppercase text-[#F8EAF0]/85">
                  {SECTION_09_FINALE.closingSignature}
                </p>
              </div>

              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center gap-2 min-h-[48px] px-7 py-3 rounded-xl gold-ribbon-gradient text-[#3B2933] font-semibold text-sm shadow-lg cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{SECTION_09_FINALE.replayLabel}</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Row 3: Collapsible Bottom Editorial Filmstrip Dock */}
      <div className="pointer-events-auto shrink-0 flex flex-col items-center pb-2.5 px-2.5 sm:px-3">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-t-xl border border-b-0 text-[11px] font-medium cursor-pointer transition-colors ${
            isEvening
              ? 'bg-[rgba(22,12,20,0.92)] border-[#DFBE7E]/35 text-[#E8CFA0]'
              : 'bg-[rgba(255,252,248,0.94)] border-[#D4AF6A]/45 text-[#8C682C]'
          }`}
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div
            className={`w-full max-w-[980px] rounded-2xl border px-2.5 sm:px-3 py-2 shadow-[0_14px_38px_rgba(45,28,38,0.18)] flex flex-wrap items-center justify-between gap-2 transition-colors ${
              isEvening
                ? 'bg-[rgba(20,11,18,0.92)] border-[#DFBE7E]/38 text-[#FFFDF9]'
                : 'bg-[rgba(255,252,248,0.94)] border-[#D4AF6A]/48 text-[#3E2C36]'
            }`}
          >
            <div className="flex items-center gap-1 min-w-0 flex-1">
              <button
                type="button"
                onClick={goPrev}
                disabled={stageIndex <= 0}
                aria-label="Previous chapter"
                className={`min-w-[36px] min-h-[36px] rounded-xl border disabled:opacity-30 flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-not-allowed ${
                  isEvening
                    ? 'border-[#F8EAF0]/20 hover:bg-[#F8EAF0]/10'
                    : 'border-[#D4AF6A]/45 hover:bg-[#F5EBE4]'
                }`}
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
                {EXPERIENCE_STAGES.map((item, idx) => {
                  const locked = !isUnlocked && idx > 0;
                  const active = item.id === stage;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={locked}
                      onClick={() => onSelectStage(item.id)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        active
                          ? 'gold-ribbon-gradient text-[#3B2933] font-semibold'
                          : isEvening
                            ? 'text-[#F8EAF0]/80 hover:bg-[#F8EAF0]/10'
                            : 'text-[#3E2C36]/80 hover:bg-[#F5EBE4]'
                      }`}
                    >
                      {item.shortLabel}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={goNext}
                disabled={
                  (!isUnlocked && stageIndex === 0) ||
                  stageIndex >= EXPERIENCE_STAGES.length - 1
                }
                aria-label="Next chapter"
                className={`min-w-[36px] min-h-[36px] rounded-xl border disabled:opacity-30 flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-not-allowed ${
                  isEvening
                    ? 'border-[#F8EAF0]/20 hover:bg-[#F8EAF0]/10'
                    : 'border-[#D4AF6A]/45 hover:bg-[#F5EBE4]'
                }`}
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 pl-2 border-l border-[#D4AF6A]/35 shrink-0">
              <button
                type="button"
                onClick={onToggleAudioPlay}
                aria-label={audioState.isPlaying ? 'Pause piano music' : 'Play piano music'}
                className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 sm:px-3 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  isEvening
                    ? 'border-[#DFBE7E]/42 bg-[rgba(223,190,126,0.16)] hover:bg-[rgba(223,190,126,0.28)] text-[#FFFDF9]'
                    : 'border-[#D4AF6A]/50 bg-[#F8F1EC] hover:bg-[#EFE2DA] text-[#3E2C36]'
                }`}
              >
                {audioState.isPlaying ? (
                  <Pause className="w-3.5 h-3.5 text-[#9A7434]" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-[#9A7434] fill-current" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {audioState.isPlaying ? 'Pause' : 'Piano'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleAudioMute}
                aria-label={audioState.isMuted ? 'Unmute piano' : 'Mute piano'}
                className={`min-w-[34px] min-h-[34px] rounded-xl border flex items-center justify-center cursor-pointer ${
                  isEvening
                    ? 'border-[#F8EAF0]/20 hover:bg-[#F8EAF0]/10'
                    : 'border-[#D4AF6A]/45 hover:bg-[#F5EBE4]'
                }`}
              >
                {audioState.isMuted || audioState.volume === 0 ? (
                  <VolumeX
                    className={`w-4 h-4 ${isEvening ? 'text-[#F8EAF0]/70' : 'text-[#3E2C36]/60'}`}
                    aria-hidden="true"
                  />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#9A7434]" aria-hidden="true" />
                )}
              </button>

              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={audioState.isMuted ? 0 : audioState.volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                aria-label="Piano music volume"
                className="hidden md:block w-20 accent-[#D4AF6A] cursor-pointer h-1.5"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
