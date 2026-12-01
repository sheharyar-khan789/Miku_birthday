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
    caption: 'Phoolon wali frock pehni, aur phool khud sharma gaye 🌸',
    slotLabel: 'Memory 01 · Pehli jhalak',
    tiltDeg: -1.4,
  },
  {
    id: 2,
    src: '/assets/photos/miku-02.jpg',
    caption: 'Phool todne gayi thi, dil mera le aayi 🌺',
    slotLabel: 'Memory 02 · Bagh ki rani',
    tiltDeg: 1.2,
  },
  {
    id: 3,
    src: '/assets/photos/miku-03.jpg',
    caption: 'Khajoor ka ped bhi soch raha hai: ye itni cute kaun hai? 🌴',
    slotLabel: 'Memory 03 · Park wali shaam',
    tiltDeg: -0.8,
  },
  {
    id: 4,
    src: '/assets/photos/miku-04.jpg',
    caption: 'Doosri angle se bhi wahi — dil wahin ruk gaya 🌿',
    slotLabel: 'Memory 04 · Dobara dekha',
    tiltDeg: 1.5,
  },
  {
    id: 5,
    src: '/assets/photos/miku-05.jpg',
    caption: 'Cafe ki saari lights tumhare samne phiki lag rahi hain ✨',
    slotLabel: 'Memory 05 · Cafe night',
    tiltDeg: -1.1,
  },
  {
    id: 6,
    src: '/assets/photos/miku-06.jpg',
    caption: 'Jhoola kitna hi ooncha ho, dil usse zyada udta hai 🎡',
    slotLabel: 'Memory 06 · Mela night',
    tiltDeg: 0.9,
  },
  {
    id: 7,
    src: '/assets/photos/miku-07.jpg',
    caption: 'Magenta suit, mirror selfie, aur mera dil — teeno out 💜',
    slotLabel: 'Memory 07 · Mehfil ki jaan',
    tiltDeg: -1.3,
  },
  {
    id: 8,
    src: '/assets/photos/miku-08.jpg',
    caption: 'Aaina bhi bol utha: ‘Mashallah, ye kaun hai?’ 🪞',
    slotLabel: 'Memory 08 · Aaina gawah hai',
    tiltDeg: 1.1,
  },
  {
    id: 9,
    src: '/assets/photos/miku-09.jpg',
    caption: 'Phone se chehra chupa liya, magar noor kahan chupta hai 📱',
    slotLabel: 'Memory 09 · Chupa rustam',
    tiltDeg: -0.7,
  },
  {
    id: 10,
    src: '/assets/photos/miku-10.jpg',
    caption: 'Door se bhi pehchan loon — chaal hi alag hai 😌',
    slotLabel: 'Memory 10 · Door se bhi pyari',
    tiltDeg: 1.4,
  },
  {
    id: 11,
    src: '/assets/photos/miku-11.jpg',
    caption: 'Emoji se chehra dhak liya, par smile ki roshni phir bhi nikal gayi 😊',
    slotLabel: 'Memory 11 · Smile on',
    tiltDeg: -1.0,
  },
  {
    id: 12,
    src: '/assets/photos/miku-12.jpg',
    caption: 'Farishta ban kar aayi, aur cake ne bhi salaam kiya 🪽🎂',
    slotLabel: 'Memory 12 · Birthday queen',
    tiltDeg: 0.8,
  },
  {
    id: 13,
    src: '/assets/photos/miku-13.jpg',
    caption: 'Balloons bhi tumhari ek jhalak ko taras gaye 🎈',
    slotLabel: 'Memory 13 · Gold & white',
    tiltDeg: -0.9,
  },
  {
    id: 14,
    src: '/assets/photos/miku-14.jpg',
    caption: 'Kaali kadhai, laal phool, aur ab nazar utarne ka waqt 🧿',
    slotLabel: 'Memory 14 · Nazar na lage',
    tiltDeg: 1.0,
  },
  {
    id: 15,
    src: '/assets/photos/miku-15.jpg',
    caption: 'Gulabi palazzo bhi pooch raha hai: ye kis ki shehzadi hai? 🌷',
    slotLabel: 'Memory 15 · Gulabi lamha',
    tiltDeg: -1.2,
  },
];
