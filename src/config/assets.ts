import galleryFloralKeepsake from '../assets/images/gallery_floral_keepsake_1795764360893.jpg';
import videoPosterDream from '../assets/images/video_poster_dream_1795764361474.jpg';
import letterFloralAccent from '../assets/images/letter_floral_accent_1795764361354.jpg';
import finaleNightBloom from '../assets/images/finale_night_bloom_1795764362124.jpg';
import skyAtelierIvory from '../assets/images/sky_atelier_ivory_1795770606521.jpg';
import skyRoseConservatory from '../assets/images/sky_rose_conservatory_1795770606831.jpg';
import skyCelestialTwilight from '../assets/images/sky_celestial_twilight_1795770607377.jpg';
import skyCandlelitSalon from '../assets/images/sky_candlelit_salon_1795770608550.jpg';

export interface GalleryPhotoItem {
  id: number;
  src: string;
  caption: string;
  slotLabel: string;
  tiltDeg: number;
}

/**
 * Generated luxury editorial & panoramic 3D environment artworks
 * bundled statically for reliable dev and production loading.
 */
export const GENERATED_ARTWORK = {
  galleryKeepsake: galleryFloralKeepsake,
  videoBackdrop: videoPosterDream,
  letterFloralAccent: letterFloralAccent,
  finaleNightBloom: finaleNightBloom,
  skyAtelierIvory: skyAtelierIvory,
  skyRoseConservatory: skyRoseConservatory,
  skyCelestialTwilight: skyCelestialTwilight,
  skyCandlelitSalon: skyCandlelitSalon,
} as const;

/**
 * Replaceable media locations inside public/assets/.
 * See ASSETS-GUIDE.md for step-by-step instructions on adding real photos, video, and audio.
 */
export const MEDIA_ASSETS = {
  videoUrl: '/assets/video/miku-birthday.mp4',
  backgroundPianoUrl: '/assets/audio/background-piano.mp3',
  personalVoiceUrl: '/assets/audio/personal-voice.mp3',
} as const;

/**
 * 12 replaceable Polaroid photograph slots.
 * Place real images in public/assets/photos/miku-01.jpg ... miku-12.jpg,
 * add their slot numbers to public/assets/assets-manifest.json,
 * and update any captions below as desired.
 */
export const GALLERY_PHOTOS: GalleryPhotoItem[] = [
  {
    id: 1,
    src: '/assets/photos/miku-01.jpg',
    caption: 'Woh subah jab muskurahat sab kuch keh deti hai 🌸',
    slotLabel: 'Memory 01 · Morning Light',
    tiltDeg: -1.4,
  },
  {
    id: 2,
    src: '/assets/photos/miku-02.jpg',
    caption: 'Chhoti chhoti yaadein jo hamesha dil mein rehti hain 🤍',
    slotLabel: 'Memory 02 · Keepsake',
    tiltDeg: 1.2,
  },
  {
    id: 3,
    src: '/assets/photos/miku-03.jpg',
    caption: 'Halki si dhoop aur ek sukoon bhara lamha ✨',
    slotLabel: 'Memory 03 · Soft Sunlight',
    tiltDeg: -0.8,
  },
  {
    id: 4,
    src: '/assets/photos/miku-04.jpg',
    caption: 'Grace aur nafasat har ek ada mein 🌷',
    slotLabel: 'Memory 04 · Pure Grace',
    tiltDeg: 1.5,
  },
  {
    id: 5,
    src: '/assets/photos/miku-05.jpg',
    caption: 'Sukoon aur khamoshi ki ek khoobsurat tasveer 🕊️',
    slotLabel: 'Memory 05 · Quiet Calm',
    tiltDeg: -1.1,
  },
  {
    id: 6,
    src: '/assets/photos/miku-06.jpg',
    caption: 'Sada se din jo bohot khaas ban jaate hain 💝',
    slotLabel: 'Memory 06 · Special Day',
    tiltDeg: 0.9,
  },
  {
    id: 7,
    src: '/assets/photos/miku-07.jpg',
    caption: 'Golden hour ki tarah roshan yaad ✨',
    slotLabel: 'Memory 07 · Golden Hour',
    tiltDeg: -1.3,
  },
  {
    id: 8,
    src: '/assets/photos/miku-08.jpg',
    caption: 'Hansi jo waqt mein qaid ho gayi 😊🌸',
    slotLabel: 'Memory 08 · Captured Smile',
    tiltDeg: 1.1,
  },
  {
    id: 9,
    src: '/assets/photos/miku-09.jpg',
    caption: 'Dil ko chhoone wali ek shaam 🌙',
    slotLabel: 'Memory 09 · Evening Glow',
    tiltDeg: -0.7,
  },
  {
    id: 10,
    src: '/assets/photos/miku-10.jpg',
    caption: 'Sirf tumhare naam, Malaika 🎀',
    slotLabel: 'Memory 10 · For Malaika',
    tiltDeg: 1.4,
  },
  {
    id: 11,
    src: '/assets/photos/miku-11.jpg',
    caption: 'Narmi, khuloos aur izzat ke saath 🫶🏻',
    slotLabel: 'Memory 11 · Warmth',
    tiltDeg: -1.0,
  },
  {
    id: 12,
    src: '/assets/photos/miku-12.jpg',
    caption: 'December 6, 2026 — hamesha yaadgar rahe 🎂✨',
    slotLabel: 'Memory 12 · Dec 6, 2026',
    tiltDeg: 0.8,
  },
];
