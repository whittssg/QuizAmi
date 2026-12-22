import { readFileSync } from 'node:fs';
import path from 'node:path';
import { type Request, type Response, Router } from 'express';
import { requireAuth } from '../middleware';

type QuestionOrigin = 'builtin' | 'custom';

interface BankQuestion {
  category: string;
  difficulty: string;
  type: string;
  text: string;
  /** Whether the question came with the original project or was added later. */
  origin?: QuestionOrigin;
  /** Multiple choice and true/false only. */
  correct?: string;
  correctFr?: string;
  incorrect?: string[];
  incorrectFr?: string[];
  /** Map questions only. */
  textFr?: string;
  geo?: { lat: number; lng: number };
  spaceZoomMode?: 'speed' | 'first_correct';
  /** Optional rich tags (topic, neighborhood, era, etc.). */
  tags?: string[];
  /** Optional media & progressive reveal fields. */
  imageUrl?: string;
  imageReveal?: 'blur' | 'tiles' | 'zoom';
  imageRevealSec?: number;
  imageRevealTiles?: number;
  imageRevealIntensity?: 'light' | 'medium' | 'intense';
  mediaUrl?: string;
  mediaType?: 'audio' | 'video';
  soundEffect?: import('../types').QuestionSoundEffect;
  /** Optional ordering / matching / multi_select / closest_to fields. */
  options?: string[];
  optionsFr?: string[];
  matches?: string[];
  matchesFr?: string[];
  correctIndices?: number[];
  rangeMin?: number;
  rangeMax?: number;
}

interface BankSource {
  source: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
}

interface BankFile extends BankSource {
  questions: BankQuestion[];
}

interface Bank {
  sources: BankSource[];
  questions: BankQuestion[];
}

const ASSETS_DIR = path.join(__dirname, '..', '..', 'assets');
/** Packs that shipped with the original project. */
const BUILTIN_BANK_FILES = new Set(['opentdb.json', 'geo-bank.json']);
const BANK_FILES = [
  'opentdb.json',
  'geo-bank.json',
  'quebec-bank.json',
  'canada-bank.json',
  'usa-bank.json',
  'europe-bank.json',
  'world-bank.json',
  'media-bank.json',
  'brands-bank.json',
  'movies-tv-bank.json',
  'animals-nature-bank.json',
  'interactive-bank.json',
  'maths-bank.json',
  'space-bank.json',
  'earth-bank.json',
  'computers-bank.json',
  'video-games-classic-bank.json',
  'video-games-modern-bank.json',
  'music-bank.json',
  'film-tv-bank.json',
  'space-zoom-bank.json',
  'geography-master-bank.json',
  'health-bank.json',
  'music-audio-bank.json',
  'reverse-space-zoom-bank.json',
];
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 200;

let bank: Bank | null = null;

/** Read on first use: most server runs never open the bank. */
function loadBank(): Bank | null {
  if (bank) return bank;
  try {
    const files = BANK_FILES.map((name) => {
      const parsed = JSON.parse(readFileSync(path.join(ASSETS_DIR, name), 'utf8')) as BankFile;
      const origin: QuestionOrigin = BUILTIN_BANK_FILES.has(name) ? 'builtin' : 'custom';
      return {
        ...parsed,
        questions: parsed.questions.map((q) => ({ ...q, origin })),
      };
    });
    bank = {
      sources: files.map(({ source, sourceUrl, license, licenseUrl }) => ({
        source,
        sourceUrl,
        license,
        licenseUrl,
      })),
      questions: files.flatMap((file) => file.questions),
    };
  } catch {
    return null;
  }
  return bank;
}

let bilingualIndex: { enToFr: Map<string, string>; frToEn: Map<string, string> } | null = null;

function getBilingualIndex() {
  if (bilingualIndex) return bilingualIndex;
  const enToFr = new Map<string, string>();
  const frToEn = new Map<string, string>();
  const data = loadBank();
  if (data) {
    for (const q of data.questions) {
      if (q.text?.trim() && q.textFr?.trim()) {
        const en = q.text.trim();
        const fr = q.textFr.trim();
        enToFr.set(en.toLowerCase(), fr);
        frToEn.set(fr.toLowerCase(), en);
      }
    }
  }
  bilingualIndex = { enToFr, frToEn };
  return bilingualIndex;
}

/** Look up an automatic EN <-> FR translation from the built-in/added question banks. */
export function lookupBankTranslation(text: string, targetLocale: string): string | null {
  const norm = text.trim().toLowerCase();
  if (!norm) return null;
  const idx = getBilingualIndex();
  const base = targetLocale.toLowerCase();
  if (base.startsWith('fr')) return idx.enToFr.get(norm) ?? null;
  if (base.startsWith('en')) return idx.frToEn.get(norm) ?? null;
  return null;
}

/** Returns true if this question text exists in a bilingual EN/FR question bank pair. */
export function hasBankBilingualMatch(text: string): boolean {
  const norm = text.trim().toLowerCase();
  if (!norm) return false;
  const idx = getBilingualIndex();
  return idx.enToFr.has(norm) || idx.frToEn.has(norm);
}

function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function questionBucket(q: BankQuestion): string {
  if (q.mediaType === 'video') return 'video';
  if (q.mediaType === 'audio') return 'audio';
  if (q.imageReveal) return 'reveal';
  if (q.imageUrl) return 'picture';
  return q.type;
}

/**
 * Pick `size` random questions with balanced variety across question types and
 * media formats (video, audio, reveal, picture, geo, ordering, matching,
 * closest_to, boolean, multiple). Round-robins across shuffled buckets, then
 * shuffles the final selection so playback order stays unpredictable.
 */
function pickBalancedRandom<T extends BankQuestion>(matches: T[], size: number): T[] {
  const buckets = new Map<string, T[]>();
  for (const q of matches) {
    const key = questionBucket(q);
    let list = buckets.get(key);
    if (!list) {
      list = [];
      buckets.set(key, list);
    }
    list.push(q);
  }
  const queues = shuffled([...buckets.values()].map((list) => shuffled(list)));
  const picked: T[] = [];
  let round = 0;
  while (picked.length < size) {
    let addedInRound = false;
    for (const queue of queues) {
      if (picked.length >= size) break;
      if (round < queue.length) {
        picked.push(queue[round]);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }
  return shuffled(picked);
}

export const questionBankRouter = Router();

function summarizeFacets(questions: BankQuestion[]) {
  const counts = new Map<string, number>();
  const tagCounts = new Map<string, number>();
  for (const q of questions) {
    counts.set(q.category, (counts.get(q.category) ?? 0) + 1);
    if (q.tags) {
      for (const raw of q.tags) {
        const tag = raw.trim().toLowerCase();
        if (tag) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
      }
    }
  }
  return {
    categories: [...counts]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    tags: [...tagCounts]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 60),
  };
}

questionBankRouter.get('/meta', requireAuth, (_req: Request, res: Response) => {
  const data = loadBank();
  if (!data) {
    res.status(503).json({ error: 'Question bank is not available' });
    return;
  }
  const builtinQuestions = data.questions.filter((q) => q.origin === 'builtin');
  const customQuestions = data.questions.filter((q) => q.origin !== 'builtin');
  const allFacets = summarizeFacets(data.questions);
  res.json({
    sources: data.sources,
    total: data.questions.length,
    originCounts: { builtin: builtinQuestions.length, custom: customQuestions.length },
    categories: allFacets.categories,
    tags: allFacets.tags,
    metaByOrigin: {
      builtin: summarizeFacets(builtinQuestions),
      custom: summarizeFacets(customQuestions),
    },
  });
});

questionBankRouter.get('/', requireAuth, (req: Request, res: Response) => {
  const data = loadBank();
  if (!data) {
    res.status(503).json({ error: 'Question bank is not available' });
    return;
  }
  const { category, categories, difficulty, type, tag, media, lang, source, search, random, limit } =
    req.query;
  const selectedCategories = new Set<string>();
  if (typeof category === 'string' && category.trim()) {
    for (const c of category.split(',')) {
      const clean = c.trim();
      if (clean) selectedCategories.add(clean);
    }
  } else if (Array.isArray(category)) {
    for (const c of category) {
      if (typeof c === 'string' && c.trim()) selectedCategories.add(c.trim());
    }
  }
  if (typeof categories === 'string' && categories.trim()) {
    for (const c of categories.split(',')) {
      const clean = c.trim();
      if (clean) selectedCategories.add(clean);
    }
  }
  const needle = typeof search === 'string' ? search.trim().toLowerCase() : '';
  const tagNeedle = typeof tag === 'string' ? tag.trim().toLowerCase() : '';
  const langFilter = typeof lang === 'string' ? lang.trim().toLowerCase() : '';
  const sourceFilter = typeof source === 'string' ? source.trim().toLowerCase() : '';
  const selectedDifficulties = new Set(
    typeof difficulty === 'string'
      ? difficulty
          .split(',')
          .map((d) => d.trim().toLowerCase())
          .filter(Boolean)
      : [],
  );
  const selectedTypes = new Set(
    typeof type === 'string'
      ? type
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean)
      : [],
  );
  const selectedMedia = new Set(
    typeof media === 'string'
      ? media
          .split(',')
          .map((m) => m.trim().toLowerCase())
          .filter(Boolean)
      : [],
  );
  const matches = data.questions
    .map((q, id) => ({ id, ...q }))
    .filter(
      (q) =>
        (!sourceFilter || q.origin === sourceFilter) &&
        (selectedCategories.size === 0 || selectedCategories.has(q.category)) &&
        (selectedDifficulties.size === 0 || selectedDifficulties.has(q.difficulty.toLowerCase())) &&
        (selectedTypes.size === 0 || selectedTypes.has(q.type.toLowerCase())) &&
        (!langFilter ||
          (langFilter === 'bilingual' && Boolean(q.textFr?.trim())) ||
          (langFilter === 'en' && !q.textFr?.trim())) &&
        (selectedMedia.size === 0 ||
          (selectedMedia.has('image') && Boolean(q.imageUrl)) ||
          (selectedMedia.has('reveal') && Boolean(q.imageReveal)) ||
          (selectedMedia.has('video') && q.mediaType === 'video') ||
          (selectedMedia.has('audio') && q.mediaType === 'audio')) &&
        (!tagNeedle || (q.tags?.some((t) => t.trim().toLowerCase() === tagNeedle) ?? false)) &&
        (!needle ||
          q.text.toLowerCase().includes(needle) ||
          (q.textFr?.toLowerCase().includes(needle) ?? false) ||
          (q.tags?.some((t) => t.toLowerCase().includes(needle)) ?? false)),
    );
  const size = Math.min(Math.max(Number(limit) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  const selected = random === '1' ? pickBalancedRandom(matches, size) : matches.slice(0, size);
  res.json({ total: matches.length, questions: selected });
});
