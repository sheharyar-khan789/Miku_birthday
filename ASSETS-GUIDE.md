# Assets & Media Replacement Guide — *For Miku, With Love*

All personal photographs, video, and audio assets are centralized in `src/config/assets.ts`, served from `public/assets/`, and gated cleanly via `public/assets/assets-manifest.json`. Until you add your real files, the site gracefully displays neutral luxury botanical placeholders, an interactive 85-second storyboard film preview, and a gentle synthesized felt-piano accompaniment—so nothing breaks or produces 404 console errors.

---

## Folder Structure

```text
public/
└── assets/
    ├── assets-manifest.json
    ├── photos/
    │   ├── miku-01.jpg
    │   ├── miku-02.jpg
    │   ├── ...
    │   └── miku-12.jpg
    ├── video/
    │   └── miku-birthday.mp4
    └── audio/
        ├── background-piano.mp3
        └── personal-voice.mp3
```

---

## 1. Replacing the Photographs (Chapter 06 — 3D Memory Gallery)

1. Prepare up to 12 photographs (`.jpg` or `.webp` recommended; `4:3` or landscape/portrait up to ~1–2 MB each for fast mobile loading).
2. Save them inside `public/assets/photos/` named:
   - `miku-01.jpg` through `miku-12.jpg`
3. Register the slot numbers you added inside `public/assets/assets-manifest.json`, for example:
   ```json
   {
     "photos": [1, 2, 3, 4],
     "video": false,
     "backgroundPiano": false,
     "personalVoice": false
   }
   ```
4. Open `src/config/assets.ts` if you want to customize the caption under any frame.

---

## 2. Replacing the Birthday Film (Chapter 07 — Cinematic Birthday Film)

1. Export your final birthday film as an H.264 `.mp4` file (`1920×1080` or `1280×720`, `16:9` recommended).
2. Save it at `public/assets/video/miku-birthday.mp4`.
3. Set `"video": true` in `public/assets/assets-manifest.json`.
4. The screening room automatically switches from the interactive storyboard preview to your real video with Play/Pause, scrubbing, mute, and Fullscreen controls.

---

## 3. Replacing the Audio Files

### A. Soft Piano Background Music
- Place a royalty-free soft piano instrumental MP3 at `public/assets/audio/background-piano.mp3`.
- Set `"backgroundPiano": true` in `public/assets/assets-manifest.json`.
- When `false`, the site gently plays a soft browser-synthesized felt-piano chord progression once the visitor opens the gift.

### B. Personal Voice Message (Chapter 09)
- Record your voice message and export/convert it to `.mp3`.
- Save it at `public/assets/audio/personal-voice.mp3`.
- Set `"personalVoice": true` in `public/assets/assets-manifest.json`.
- The voice player automatically enables playback, scrubbing, and duration display. Background piano music automatically pauses when the voice note starts playing.

---

## 4. Deploying to Vercel

1. Push this repository to a private GitHub repository (recommended so personal photos remain private).
2. Import the repository in [Vercel](https://vercel.com/).
3. Use the default Vite settings (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
4. Click **Deploy**. Note that `index.html` already includes `<meta name="robots" content="noindex, nofollow" />` to discourage public search engine indexing.
