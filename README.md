# For Miku, With Love ❤️

A cinematic birthday surprise built with React + Vite + Motion.
Chapters: Home → Reveal → 🎈 Balloon pop (spells her name) → Photo reel → Memory wall → Rose garden → ✉️ Letter (wax-sealed envelope) → Lantern duas → Candles (blow with the mic) → 🎟️ Scratch card → 🥠 Fortune cookies → Voice note (only shown once a voice file is added) → Finale (with a downloadable birthday card).

Sound effects and phone vibration are synthesized, no extra files needed.
Preview one chapter while editing: `http://localhost:3000/?at=balloons` (also `scratch`, `fortune`, `letter`, `cake`, `finale`, …).

## Run
```bash
npm install --legacy-peer-deps
npm run dev          # http://localhost:3000  (open on phone via your LAN IP)
npm run build        # production build in /dist
```
The original 3D version is still available at `/?3d=1`.

## Things you can change
| What | Where |
| --- | --- |
| Texts, letter, 10 duas, names | `src/config/birthdayContent.ts` |
| Balloon word, scratch-card prize, fortune cookies, card text | bottom of `src/config/birthdayContent.ts` |
| Photo captions | `src/config/assets.ts` (`GALLERY_PHOTOS`) |
| Photos | `public/assets/photos/` (`miku-01.jpg` … `miku-15.jpg`, `home.jpg`) |
| Voice note | put `personal-voice.mp3` in `public/assets/audio/` and set `"personalVoice": true` in `public/assets/assets-manifest.json` |
| Background music | `public/assets/audio/` + `"backgroundPiano": true` in the manifest (otherwise a built-in soft piano is used) |

## Push to GitHub
```bash
git add .
git commit -m "New cinematic birthday experience"
git push origin main
```
First time on a new folder:
```bash
git init
git branch -M main
git remote add origin https://github.com/sheharyar-khan789/Miku_birthday.git
git add .
git commit -m "New cinematic birthday experience"
git push -u origin main
```
If GitHub says the remote has changes you don't have: `git pull --rebase origin main` and push again.

## Put it online (free)
Netlify or Vercel: import the GitHub repo, build command `npm run build`, output folder `dist`.
Privacy tip: the site contains personal photos. `index.html` already has `noindex`; share the link only with her.
