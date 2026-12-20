// Simulated watermark logic.
// Real SynthID-Text uses a cryptographic hash of the secret key + previous tokens
// to partition the vocabulary into "green" and "red" lists at each position.
// We simulate that here with a seeded PRNG.

// simple seeded PRNG (mulberry32)
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// hash a string into a 32-bit seed
function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  }
  return h;
}

const SECRET_KEY = 'anthropic-watermark-2026';

/**
 * Given a context string (previous words) and a secret key,
 * determine if a word is "green" or "red".
 * Returns true for green (favored), false for red.
 */
export function isGreen(word, context, key = SECRET_KEY) {
  const seed = hashStr(key + ':' + context);
  const rng = mulberry32(seed);
  // hash the word to decide its bucket
  const wordHash = hashStr(word.toLowerCase());
  // use rng to set a threshold, then word hash to place it
  const threshold = rng();
  const placement = ((wordHash >>> 0) % 1000) / 1000;
  return placement < threshold === false ? placement > 0.5 : placement <= 0.5;
}

/**
 * Split an array of synonym options into green and red lists
 * based on context.
 */
export function splitGreenRed(words, context, key = SECRET_KEY) {
  const seed = hashStr(key + ':' + context);
  const rng = mulberry32(seed);
  // partition: each word gets assigned based on its own hash vs rng
  const green = [];
  const red = [];
  const cutoff = 0.5; // roughly half green, half red
  for (const w of words) {
    const wSeed = hashStr(w.toLowerCase());
    const wRng = mulberry32(seed ^ wSeed);
    if (wRng() < cutoff) {
      green.push(w);
    } else {
      red.push(w);
    }
  }
  // make sure both lists have at least one entry
  if (green.length === 0 && red.length > 1) green.push(red.pop());
  if (red.length === 0 && green.length > 1) red.push(green.pop());
  return { green, red };
}

/**
 * For a full text, compute green-word fraction.
 * We treat each word's "context" as the previous 2 words joined.
 * Returns { total, greenCount, redCount, fraction, words }
 * where words is an array of { word, green: bool }
 */
export function scoreText(text, key = SECRET_KEY) {
  const tokens = text
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z'-]/g, ''))
    .filter((w) => w.length > 0);

  const words = [];
  let greenCount = 0;

  for (let i = 0; i < tokens.length; i++) {
    const context = tokens
      .slice(Math.max(0, i - 2), i)
      .join(' ')
      .toLowerCase();
    const seed = hashStr(key + ':' + context);
    const wSeed = hashStr(tokens[i].toLowerCase());
    const rng = mulberry32(seed ^ wSeed);
    const g = rng() < 0.5;
    words.push({ word: tokens[i], green: g });
    if (g) greenCount++;
  }

  return {
    total: tokens.length,
    greenCount,
    redCount: tokens.length - greenCount,
    fraction: tokens.length > 0 ? greenCount / tokens.length : 0.5,
    words,
  };
}

/**
 * Generate a paragraph by picking from synonym sets,
 * biased toward green words when watermarked.
 */
export function generateParagraph(template, watermarked, key = SECRET_KEY) {
  const result = [];
  let context = '';

  for (const slot of template) {
    if (typeof slot === 'string') {
      // fixed word
      result.push({ word: slot, green: null, fixed: true });
      context = (context + ' ' + slot).trim().split(/\s+/).slice(-2).join(' ');
    } else {
      // array of synonyms to pick from
      const { green, red } = splitGreenRed(slot, context, key);
      let pick;
      if (watermarked && green.length > 0) {
        pick = green[Math.floor(Math.random() * green.length)];
      } else {
        // pick uniformly from all options
        pick = slot[Math.floor(Math.random() * slot.length)];
      }
      const isG =
        green.includes(pick);
      result.push({ word: pick, green: isG, fixed: false });
      context = (context + ' ' + pick).trim().split(/\s+/).slice(-2).join(' ');
    }
  }

  return result;
}

// paragraph templates: arrays where strings are fixed words
// and arrays are synonym choices
export const TEMPLATES = [
  [
    'The',
    ['research', 'study', 'investigation', 'analysis'],
    ['shows', 'demonstrates', 'reveals', 'indicates'],
    'that',
    ['large', 'big', 'substantial', 'significant'],
    ['language', 'text', 'writing'],
    ['models', 'systems', 'programs'],
    ['can', 'are able to'],
    ['produce', 'generate', 'create', 'write'],
    ['text', 'content', 'writing', 'prose'],
    'that',
    ['looks', 'appears', 'seems'],
    ['very', 'quite', 'remarkably', 'extremely'],
    ['similar', 'close', 'comparable', 'alike'],
    'to',
    ['human', 'person', 'people'],
    ['writing', 'text', 'prose', 'output'],
  ],
  [
    'The',
    ['method', 'technique', 'approach', 'system'],
    ['works', 'operates', 'functions', 'runs'],
    'by',
    ['slightly', 'subtly', 'gently', 'quietly'],
    ['changing', 'adjusting', 'modifying', 'shifting'],
    'which',
    ['words', 'terms', 'tokens'],
    'the',
    ['model', 'system', 'AI', 'program'],
    ['picks', 'selects', 'chooses', 'uses'],
    'when',
    ['several', 'multiple', 'many', 'various'],
    ['options', 'choices', 'alternatives', 'candidates'],
    ['would', 'could'],
    ['work', 'fit', 'sound', 'read'],
    ['equally', 'just as'],
    ['well', 'fine', 'naturally', 'smoothly'],
  ],
  [
    ['Detecting', 'Finding', 'Spotting', 'Identifying'],
    'the',
    ['watermark', 'signal', 'pattern', 'mark'],
    ['requires', 'needs', 'takes', 'demands'],
    ['counting', 'tallying', 'checking', 'measuring'],
    'how',
    ['many', 'often'],
    ['words', 'tokens', 'terms'],
    ['fall', 'land', 'end up', 'appear'],
    'on',
    'the',
    ['green', 'favored', 'preferred', 'chosen'],
    ['list', 'side', 'set', 'group'],
    'across',
    ['enough', 'sufficient', 'adequate'],
    ['text', 'writing', 'content', 'words'],
    'to',
    ['be', 'become', 'appear'],
    ['statistically', 'mathematically', 'provably'],
    ['significant', 'meaningful', 'confident', 'certain'],
  ],
];
