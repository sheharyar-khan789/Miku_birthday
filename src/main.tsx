import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import StoryApp from './story/StoryApp.tsx';
import './index.css';

// The original 3D version is still available at  /?3d=1
const Legacy3D = lazy(() => import('./App.tsx'));
const useLegacy = new URLSearchParams(window.location.search).has('3d');

createRoot(document.getElementById('root')!).render(
  useLegacy ? (
    <Suspense fallback={null}>
      <Legacy3D />
    </Suspense>
  ) : (
    <StoryApp />
  )
);
