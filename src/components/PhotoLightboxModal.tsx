import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GALLERY_PHOTOS, GENERATED_ARTWORK } from '../config/assets';
import { getAssetsManifest } from '../utils/assetsManifest';

interface PhotoLightboxModalProps {
  selectedIndex: number | null;
  onSelectIndex: (index: number | null) => void;
}

export function PhotoLightboxModal({
  selectedIndex,
  onSelectIndex,
}: PhotoLightboxModalProps) {
  const [availablePhotos, setAvailablePhotos] = useState<number[]>([]);
  const [failedIds, setFailedIds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    let active = true;
    void (async () => {
      const manifest = await getAssetsManifest();
      if (active) setAvailablePhotos(manifest.photos);
    })();
    return () => {
      active = false;
    };
  }, []);

  const photo = selectedIndex !== null ? GALLERY_PHOTOS[selectedIndex] : null;
  const hasRealPhoto =
    photo !== null && availablePhotos.includes(photo.id) && !failedIds[photo.id];

  const handlePrev = () => {
    if (selectedIndex === null) return;
    onSelectIndex((selectedIndex - 1 + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length);
  };

  const handleNext = () => {
    if (selectedIndex === null) return;
    onSelectIndex((selectedIndex + 1) % GALLERY_PHOTOS.length);
  };

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSelectIndex(null);
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <AnimatePresence>
      {photo && selectedIndex !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={`Viewing ${photo.caption}`}
          onClick={() => onSelectIndex(null)}
          className="fixed inset-0 z-50 bg-[rgba(20,10,16,0.92)] flex items-center justify-center p-4 sm:p-8"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full bg-[#FFFDFB] rounded-2xl p-4 sm:p-6 border border-[#D8B77B]/60 shadow-2xl text-[#493641]"
          >
            <div className="flex items-center justify-between gap-4 pb-3 mb-3 border-b border-[#E9C8D6]">
              <p className="text-xs sm:text-sm font-medium text-[#493641]/75 tabular-nums">
                {String(selectedIndex + 1).padStart(2, '0')} / {GALLERY_PHOTOS.length} ·{' '}
                {photo.slotLabel}
              </p>
              <button
                type="button"
                onClick={() => onSelectIndex(null)}
                aria-label="Close photo viewer"
                className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-[#F8EAF0] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="relative w-full h-[64vh] max-h-[640px] rounded-xl overflow-hidden bg-[#F8EAF0]">
              {hasRealPhoto ? (
                <img
                  src={photo.src}
                  alt={photo.caption}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedIds((prev) => ({ ...prev, [photo.id]: true }))
                  }
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="relative w-full h-full">
                  <img
                    src={GENERATED_ARTWORK.galleryKeepsake}
                    alt={photo.caption}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#493641]/85 via-[#493641]/25 to-transparent flex flex-col items-center justify-end p-6 text-center">
                    <p className="font-display text-xl sm:text-2xl text-[#FFFDFB]">
                      Reserved Keepsake Frame {String(photo.id).padStart(2, '0')}
                    </p>
                    <p className="text-xs sm:text-sm text-[#F8EAF0]/85 mt-1">
                      Add <code className="font-mono">public/assets/photos/miku-{String(photo.id).padStart(2, '0')}.jpg</code> &amp; register in <code className="font-mono">assets-manifest.json</code>
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[#E9C8D6] hover:bg-[#F8EAF0] text-sm font-medium cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Previous</span>
              </button>

              <p className="font-script text-2xl text-[#493641] text-center hidden sm:block">
                {photo.caption}
              </p>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[#E9C8D6] hover:bg-[#F8EAF0] text-sm font-medium cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
