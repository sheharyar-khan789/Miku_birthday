export interface WishItem {
  id: number;
  title: string;
  text: string;
  revealStyle: 'unfold' | 'bloom' | 'flip' | 'glide' | 'ribbon';
}

export interface StoryboardBeat {
  id: number;
  startSec: number;
  endSec: number;
  label: string;
  caption: string;
  subcaption?: string;
}

export type ExperienceStage =
  | 'intro'
  | 'reveal'
  | 'garden'
  | 'letter'
  | 'wishes'
  | 'gallery'
  | 'cake'
  | 'voice'
  | 'finale';

export interface StageDefinition {
  id: ExperienceStage;
  shortLabel: string;
  chapterLabel: string;
}

export const EXPERIENCE_STAGES: StageDefinition[] = [
  { id: 'intro', shortLabel: 'Gift', chapterLabel: '01 · The Gift' },
  { id: 'reveal', shortLabel: 'Reveal', chapterLabel: '02 · From Shaharyar' },
  { id: 'garden', shortLabel: 'Garden', chapterLabel: '03 · Rose Garden' },
  { id: 'letter', shortLabel: 'Letter', chapterLabel: '04 · Birthday Letter' },
  { id: 'wishes', shortLabel: 'Wishes', chapterLabel: '05 · 10 Wishes' },
  { id: 'gallery', shortLabel: 'Gallery', chapterLabel: '06 · Memories' },
  { id: 'cake', shortLabel: 'Cake', chapterLabel: '07 · Make A Wish' },
  { id: 'voice', shortLabel: 'Voice', chapterLabel: '08 · Voice Note' },
  { id: 'finale', shortLabel: 'Finale', chapterLabel: '09 · Starlight Finale' },
];

export const BIRTHDAY_META = {
  projectTitle: 'For Miku, With Love',
  recipientFullName: 'Malaika',
  recipientNickname: 'Miku',
  birthdayDate: 'December 6, 2026',
  senderName: 'Shaharyar',
} as const;

export const SECTION_01_INTRO = {
  eyebrow: 'A LITTLE WORLD CREATED JUST FOR YOU',
  heading: 'Hey Miku! ❤️',
  subtitle: 'Someone has prepared an enchanted little universe especially for your birthday.',
  primaryCta: 'OPEN YOUR GIFT',
} as const;

export const SECTION_02_REVEAL = {
  revealEyebrow: 'A SPECIAL SURPRISE FROM',
  revealSender: 'SHAHARYAR',
  supportingText: 'Because your special day deserves something more than an ordinary wish.',
  cardMainHeading: 'HAPPY BIRTHDAY, MALAIKA! ❤️',
  cardSecondaryHeading: 'MY DEAR MIKU ✨',
  cardMessage:
    'Today is all about you. May this new chapter of your life bring endless happiness, beautiful memories, peace, and countless reasons to smile.',
  ctaLabel: 'ENTER THE ROSE GARDEN',
} as const;

export const SECTION_GARDEN = {
  quote: 'Kuch log sirf apne hone se hi kisi ki poori duniya ko thoda aur khoobsurat bana dete hain.',
  subtitle: 'Tap the marble rose fountain or send a petal breeze 🌸 before opening your letter.',
  bloomButtonLabel: 'Send Petal Breeze ✨',
  ctaLabel: 'CONTINUE TO YOUR LETTER',
} as const;

export const SECTION_03_LETTER = {
  kicker: 'Written From The Heart',
  heading: 'A Letter For You, Miku',
  envelopeSealText: 'M',
  openPrompt: 'Unfold Your Letter',
  paragraphs: [
    'Happy Birthday 🎂❤️ Meri Jaan 🥹💝',
    'Allah Pak tumhari life mein bohttttttt sari khushiyan, sukoon, barkat aur kamyabi ata farmaye 🤲🏻❤️🩹✨ Tum hamesha khush raho, muskurati raho aur Allah tumhari har woh dua qabool kare jo tumne kabhi dil se maangi ho. 🥺🤲🏻🌸',
    'I genuinely pray ke tumhari aany wali life bohat beautiful ho tumhy hamesha izzat mohabbat care aur sakoon mile. ❤️✨ Allah tumhare future ko har buri nazar aur har mushkil se mehfooz rakhe, aur tumhari zindagi ke har naye safar ko apni rehmat se asaan kare. 🤲🏻🕊️💫',
    'Aur Meri jasi bala ko bhul jao aap😖',
    'Jo bhi tha, jo bhi raha... uski apni ek special jagah hamesha rahegi. ❤️🩹 Kuch cheezein shayad lafzon mein explain nahi hoti, bas dil mein reh jaati hain. 🥹❤️ Aur aaj ke din meri taraf se tumhare liye sirf dua, respect aur bohat saara pyaar hai. 🫶🏻🌸',
    'May you always be happy, may you always be loved 😊😊 and may your future be even more beautiful than you ever imagined. 🤍✨💝',
    '😖',
    'Once again, Happy Birthday! 🎂💝',
    'Allah Pak hamesha tumhein apni hifazat mein rakhe. Ameen summa Ameen 🤲🏻❤️🩹🌷',
  ],
  signature: 'With all my prayers & respect — Shaharyar',
} as const;

export const SECTION_04_WISHES_HEADER = {
  title: '10 Duas & Wishes For You ✨',
  subtitle: 'Har glowing silk lantern mein ek dil se nikli dua hai — tap karein aur roshan karein 🏮🤲🏻',
} as const;

export const WISHES_LIST: WishItem[] = [
  {
    id: 1,
    title: 'Dua 01',
    text: 'Miku, tumhari yeh pyari si muskurahat kabhi kam na ho, aur dil hamesha khush aur mutmain rahe 😊🌸✨',
    revealStyle: 'unfold',
  },
  {
    id: 2,
    title: 'Dua 02',
    text: 'Allah Pak tumhare dil ki har naik khwahish aur har woh dua qubool farmaye jo tumne kabhi khamoshi se maangi ho 🤲🏻💫',
    revealStyle: 'bloom',
  },
  {
    id: 3,
    title: 'Dua 03',
    text: 'Tumhari aany wali zindagi mein sukoon, izzat, barkat aur be-shumar khushiyan likhi hon, Ameen 🤍🌷',
    revealStyle: 'flip',
  },
  {
    id: 4,
    title: 'Dua 04',
    text: 'Jahan bhi jao, log tumhari qadr karein aur tumhein hamesha asli aur mukhlis rishtay milein 🫶🏻✨',
    revealStyle: 'glide',
  },
  {
    id: 5,
    title: 'Dua 05',
    text: 'Har mushkil, har udaasi aur har buri nazar se Allah Pak tumhein apni hifazat mein rakhe 🕊️🤲🏻',
    revealStyle: 'ribbon',
  },
  {
    id: 6,
    title: 'Dua 06',
    text: 'Tumhari har mehnat aur har khwab itni khoobsurti se poora ho ke tum khud muskura utho 🌟💖',
    revealStyle: 'unfold',
  },
  {
    id: 7,
    title: 'Dua 07',
    text: 'Zindagi ke har naye safar mein Allah apni rehmat se tumhare raaste asaan aur roshan kare 🌙✨',
    revealStyle: 'bloom',
  },
  {
    id: 8,
    title: 'Dua 08',
    text: 'Malaika, tum hamesha safe, respected, valued aur dil se khush raho — yahi sab se badi dua hai 💝🌷',
    revealStyle: 'flip',
  },
  {
    id: 9,
    title: 'Dua 09',
    text: 'Kabhi kisi cheez ki kami mehsoos na ho, har subah ek nayi umeed aur sukoon le kar aaye ☀️🌸',
    revealStyle: 'glide',
  },
  {
    id: 10,
    title: 'Dua 10',
    text: 'Tumhara aane wala kal tumhari soch se bhi zyada khoobsurat aur khushiyon bhara ho, InshaAllah 🎂✨🤲🏻',
    revealStyle: 'ribbon',
  },
];

export const SECTION_05_GALLERY_HEADER = {
  title: 'Little Moments, Beautiful Memories',
  subtitle: 'Orbit or tap any floating gold-framed keepsake in the gallery arc to view it full screen.',
} as const;

export const SECTION_06_VIDEO_HEADER = {
  title: 'A Little Birthday Film For You',
  subtitle: 'A quiet 85-second cinematic tribute inside your private screening room.',
  totalDurationSec: 85,
} as const;

export const VIDEO_STORYBOARD: StoryboardBeat[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 8,
    label: '0:00 – 0:08',
    caption: 'Some days are special...',
    subcaption: 'December 6, 2026',
  },
  {
    id: 2,
    startSec: 8,
    endSec: 18,
    label: '0:08 – 0:18',
    caption: 'And some people make them even more beautiful.',
    subcaption: 'For Malaika',
  },
  {
    id: 3,
    startSec: 18,
    endSec: 35,
    label: '0:18 – 0:35',
    caption: 'Har chhoti si yaad, har muskurahat, ek anmol tohfa hai.',
    subcaption: 'Collected moments & keepsakes 🌸',
  },
  {
    id: 4,
    startSec: 35,
    endSec: 50,
    label: '0:35 – 0:50',
    caption: 'Zindagi tumhein hamesha muskurane ki wajah de.',
    subcaption: 'Sukoon, izzat aur khushiyan 🤍',
  },
  {
    id: 5,
    startSec: 50,
    endSec: 70,
    label: '0:50 – 1:10',
    caption: 'Tumhari har dua qubool ho aur khushiyan hamesha tumhare saath rahein.',
    subcaption: 'Every prayer for your tomorrow 🤲🏻✨',
  },
  {
    id: 6,
    startSec: 70,
    endSec: 85,
    label: '1:10 – 1:25',
    caption: 'Happy Birthday, Miku! 🎂❤️',
    subcaption: 'With warm wishes, Shaharyar',
  },
];

export const SECTION_07_CAKE = {
  title: 'Make A Wish, Miku! 🎂✨',
  subtitle: 'Tap any candle flame or press below — dil se ek dua maango 🕯️🤍',
  buttonLabel: 'MAKE A WISH',
  celebrationHeadline: 'HAPPY BIRTHDAY, MALAIKA!',
  celebrationSubheadline: 'My Dear Miku 🎂✨',
  finalText: 'Ameen! Allah tumhari har pyari dua aur khwab poora kare, Miku. 🤲🏻🌸',
  relightLabel: 'Relight Candles',
} as const;

export const SECTION_08_VOICE = {
  heading: 'Dil Se Ek Chhota Sa Paigham 🎙️',
  subtitle: 'A quiet spoken birthday note saved specially for you, Miku.',
} as const;

export const SECTION_09_FINALE = {
  heading: 'ONE LAST THING, MIKU...',
  paragraphs: [
    'May your life always be filled with happiness, peace, blessings, success, and beautiful moments.',
    'Keep smiling.\nKeep shining.\nAnd never stop believing in the beautiful future waiting for you.',
  ],
  finalGreeting: 'HAPPY BIRTHDAY, MALAIKA!',
  closingSignature: 'WITH WARM WISHES, SHAHARYAR ❤️',
  replayLabel: 'Replay 3D Surprise',
} as const;

/* ===== New fun chapters (edit freely) ===== */

export const SECTION_BALLOONS = {
  eyebrow: 'BALLOON POP',
  title: 'Pehle thodi masti 🎈',
  subtitle: 'Saare balloons phodo — har ek mein ek letter chhupa hai',
  /** Letters hidden in the balloons, in order. */
  word: 'MALAIKA',
  doneText: 'Naam bhi utna hi pyara, jitni tum 🥹✨',
  ctaLabel: 'Yaadein dekhein  →',
} as const;

export const SECTION_SCRATCH = {
  eyebrow: 'SECRET SURPRISE',
  title: 'Scratch karo, Miku 🎟️',
  subtitle: 'Gold card ko ungli se ragdo… andar kuch chhupa hai',
  prizeKicker: 'OFFICIAL BIRTHDAY TITLE 2026',
  prizeTitle: '👑 Queen of Smiles',
  prizeText: 'Is title ke saath: unlimited khushiyan, zero tension, aur saal bhar ki muskurahatein — valid forever ✨',
  ctaLabel: 'Fortune cookie  🥠',
} as const;

export const SECTION_FORTUNE = {
  eyebrow: 'BIRTHDAY FORTUNE',
  title: 'Tumhari qismat kya kehti hai? 🥠',
  subtitle: 'Cookie par tap karke todo',
  againLabel: 'Ek aur cookie',
  ctaLabel: 'Aakhri surprise  ✨',
  fortunes: [
    'Is saal tumhari chai kabhi thandi nahi hogi ☕✨',
    'Ek din bina alarm ke uthogi… aur phir bhi late nahi hogi 😌',
    'Tumhari har selfie ka har angle best angle hoga 📸',
    'Is saal har online order time pe aur sahi size mein aayega 📦😄',
    'Koi tumhara khana nahi churayega… shayad 🍕😏',
    'Tumhari hansi is saal bohat se logon ka din bana degi 😊',
    'Jo dua sab se zyada dil se maangi hai — uski taraf pehla qadam is saal 🤲🏻',
    'Barish tab hogi jab tumhara mood ho 🌧️💛',
    'Tumhari playlist ka har gaana perfect timing pe aayega 🎧',
    'Is saal tumhein utna pyaar milega jitna tum doosron ko deti ho — yaani bohat zyada 💝',
  ],
} as const;

export const SECTION_KEEPSAKE = {
  buttonLabel: '💌 Birthday card save karo',
  savingLabel: 'Card ban raha hai…',
  cardLine: 'May this year be your most beautiful one yet.',
} as const;
