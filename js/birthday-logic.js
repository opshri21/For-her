export const TOTAL_FRAMES = 628;
export const YOUTUBE_TRACK_ID = 'hVibg9iI5jI';

export const HERO_CAPTIONS = [
  {
    id: 'hero-text-1',
    start: 0.0,
    end: 0.17,
    kicker: 'For Afeeza · December 2026',
    title: 'BLOOM',
    variant: 'title',
  },
  {
    id: 'hero-text-2',
    start: 0.21,
    end: 0.35,
    text: 'Some souls arrive quietly, and suddenly the whole world has a center.',
    variant: 'subtitle',
  },
  {
    id: 'hero-text-3',
    start: 0.43,
    end: 0.58,
    text: 'Every petal opens in its own time.',
    variant: 'line',
  },
  {
    id: 'hero-text-4',
    start: 0.65,
    end: 0.80,
    text: 'Happy Birthday, Afeeza.',
    variant: 'line',
  },
  {
    id: 'hero-text-5',
    start: 0.85,
    end: 0.96,
    text: 'Keep scrolling',
    variant: 'cue',
  },
];

export const EDITORIAL_PREFACE = {
  eyebrow: 'A Letter Written For You',
  heading: 'To Afeeza, On Your Birthday',
  leadParagraph:
    'Most people pass through our lives like seasons—bright for a week, gone before we ever truly learn their name. And then, rarely, someone arrives who does not feel like a season at all. You feel like the quiet truth everything before you was trying to lead toward.',
};

export const EDITORIAL_PASSAGES = [
  {
    type: 'chapter',
    roman: 'I',
    title: 'Nobody Can Take Your Place',
    paragraphs: [
      'People spend their whole lives searching for someone who understands the things they never say out loud. With you, even silence feels understood. There is an honesty in your presence that cannot be copied, rushed, or replaced by anyone else on this earth.',
      'You are, you always will be, and nobody can ever take your place in my heart. Not in a crowded room, not in quiet years ahead, not in any version of this life.',
    ],
  },
  {
    type: 'pullquote',
    quote: 'You are, you always will be, and nobody can ever take your place.',
  },
  {
    type: 'chapter',
    roman: 'II',
    title: 'Until My Last Breath',
    paragraphs: [
      'Anyone can promise affection on easy days when the sun is out and everything feels light. Real devotion is quieter and deeper—it is choosing the same soul when life turns heavy, when days grow ordinary, when the years start showing on our hands.',
      'If life gives me the grace, I want to stand beside you, protect your peace, and love you steadily until my very last breath. Not as a fleeting feeling, but as a lifelong vow kept in a thousand small, everyday ways.',
    ],
  },
  {
    type: 'chapter',
    roman: 'III',
    title: 'The Life I Want To Build With You',
    paragraphs: [
      'When I picture the future now, it isn’t lonely or vague anymore. I picture slow mornings, shared laughter over nothing, growing through every storm side by side, and one day standing across from you knowing we made it—that we actually ended up marrying the person we prayed for.',
      'I don’t want you just for a moment in my youth, Afeeza. I want to build a home with you, grow old beside you, and still look at you the exact same way decades from now.',
    ],
  },
  {
    type: 'pullquote',
    quote: 'I want to love you through every quiet ordinary day, end up marrying you, and stay yours until my last breath.',
  },
  {
    type: 'chapter',
    roman: 'IV',
    title: 'Everything I Pray For You Today',
    paragraphs: [
      'On your birthday—and as Christmas light settles over this winter week—I pray your heart never has to carry weight alone again. May your nights be peaceful, your dreams feel within reach, and your smile stay soft and unguarded.',
      'Thank you for being exactly who you are. No matter how many birthdays come and go, my favorite place in the world will always be right next to you.',
    ],
  },
];

export function computeHeroFrameIndex(progress, totalFrames = TOTAL_FRAMES) {
  const clamped = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  return Math.min(totalFrames, Math.max(1, Math.round(clamped * (totalFrames - 1)) + 1));
}

export function createWishState(candleLit = true) {
  return {
    candleLit: Boolean(candleLit),
    wishesMadeCount: candleLit ? 0 : 1,
  };
}

export function blowOutCandle(state) {
  if (!state.candleLit) return state;
  return {
    candleLit: false,
    wishesMadeCount: state.wishesMadeCount + 1,
  };
}

export function relightCandle(state) {
  return {
    ...state,
    candleLit: true,
  };
}
