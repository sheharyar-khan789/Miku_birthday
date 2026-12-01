# Realism upgrade — what changed

1. **Real HDRI backgrounds + lighting** (`public/assets/hdri/`, CC0 Poly Haven photos): golden-hour meadow (gift/letter/gallery/garden),
   Venice sunset (video/cake), real night sky (wishes/voice/finale). They drive BOTH the visible background and the reflections on
   gold/velvet, so lighting and background finally match. The old painted cyclorama is only a fallback if an HDRI fails to load.
2. **Cinematic post-processing**: subtle bloom + vignette (high/medium devices only; low-end phones keep the fast plain render).
3. **Contact shadow** under the gift box/cake so objects sit on the floor.
4. Smoother floor (reduced noisy normal map) so the terrace no longer sparkles/pixelates in sunlight.

Tuning knobs: `STAGE_HDRI` (bg/env brightness, rotation) and `UnrealBloomPass(...)` strength in `src/three/CinematicWorldEngine.ts`.
Still to add yourself for full realism: your real photos, voice note, film and piano (see ASSETS-GUIDE.md).

## Update 2 — photos, no film
- 15 real photos added as gallery frames (`public/assets/photos/miku-01..15.jpg`, listed in `assets-manifest.json`, captions in `src/config/assets.ts`).
  Frames are now **portrait**, and the lightbox shows tall photos properly (before, portrait photos were center-cropped into 4:3).
- Two photos had black letterbox bars (cropped) and a small corner AI watermark (bottom 4.5% cropped).
- **Birthday Film chapter removed** (stage, nav tab, panel and 3D scene preset). Chapters renumbered 01–09.
- Voice note chapter is unchanged: drop `personal-voice.mp3` into `public/assets/audio/` and set `"personalVoice": true` in `assets-manifest.json`.
- Marble/limestone normal map softened (less sparkle noise).

## Update 3 — new photo-first cinematic experience (default)
New design in `src/story/`: gift opening (light burst + confetti) → Stories-style photo reel (Ken Burns, tap/hold, film grain, dust) →
paper letter → 10 duas deck (swipe) → cake with **microphone blow-out** (tap fallback) → voice note player → fireworks finale over a scrolling photo collage.
CSS/transform based, so it runs smoothly on any phone. The previous 3D version is still available at `/?3d=1`.

Update 4/5: home screen = full photo (public/assets/photos/home.jpg) with title + one button, no illustration; light-bloom opening. Cake scene replaced with realistic candles (mic blow-out kept).

## Update 6 — everything back, in the new style
Chapters now: Home → Reveal (From Shaharyar) → Photo reel → **Rose Garden** (real golden-hour meadow panorama + drifting petals, "Send Petal Breeze") → Letter → **Lantern duas** (night sky, tap each of the 10 glowing lanterns) → Candles (mic blow-out) → Voice note → Finale.

## Update 7 — final polish
Memory Wall (polaroid photos, tap to enlarge, swipe), preload screen, responsive fixes for small phones (360px), lantern layout fix,
warm candle-lit backgrounds, safe-area support, dark page background, favicon/theme-color/meta, README with run + GitHub commands.
