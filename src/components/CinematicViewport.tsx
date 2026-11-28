import { useEffect, useRef, useState } from 'react';
import { CinematicWorldEngine, type WorldCallbacks } from '../three/CinematicWorldEngine';
import { GENERATED_ARTWORK } from '../config/assets';

interface CinematicViewportProps {
  callbacks: WorldCallbacks;
  onEngineReady: (engine: CinematicWorldEngine) => void;
}

export function CinematicViewport({ callbacks, onEngineReady }: CinematicViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef<WorldCallbacks>(callbacks);
  const [contextLost, setContextLost] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let engine: CinematicWorldEngine | null = null;

    try {
      engine = new CinematicWorldEngine(container, callbacksRef, reducedMotion);
      onEngineReady(engine);
    } catch {
      setWebglFailed(true);
      return;
    }

    const canvas = container.querySelector('canvas');
    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => {
      setContextLost(false);
    };

    canvas?.addEventListener('webglcontextlost', handleLost);
    canvas?.addEventListener('webglcontextrestored', handleRestored);

    return () => {
      canvas?.removeEventListener('webglcontextlost', handleLost);
      canvas?.removeEventListener('webglcontextrestored', handleRestored);
      engine?.dispose();
    };
    // Mount WebGL canvas strictly once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div
        ref={mountRef}
        className="fixed inset-0 z-0 w-full h-full bg-[#F7E3EC]"
        aria-label="Interactive 3D birthday universe"
      />

      {(webglFailed || contextLost) && (
        <div className="fixed inset-0 z-0 flex items-center justify-center bg-[#F7E3EC]">
          <img
            src={GENERATED_ARTWORK.finaleNightBloom}
            alt="Blush rose and champagne gold backdrop"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-[#F8EAF0]/55" />
        </div>
      )}
    </>
  );
}
