import type {
  AmbientEffect,
  BgStyle,
  DbQuestion,
  ImageRevealIntensity,
  ImageRevealMode,
  QuestionSoundEffect,
  SpaceZoomMode,
  ThemeId,
} from './types';

/** SQLite may return is_banned as number or string — treat 1 as banned. */
export function isUserBanned(is_banned: unknown): boolean {
  return Number(is_banned) === 1;
}

export function normalizeImageUrl(url?: string | null): string | undefined {
  const trimmed = url?.trim();
  return trimmed || undefined;
}

const VALID_IMAGE_REVEALS: readonly ImageRevealMode[] = ['blur', 'tiles', 'zoom'];

export function normalizeImageReveal(mode?: string | null): ImageRevealMode | null {
  if (!mode) return null;
  return (VALID_IMAGE_REVEALS as readonly string[]).includes(mode)
    ? (mode as ImageRevealMode)
    : null;
}

export function normalizeImageRevealSec(sec?: number | string | null): number | null {
  if (sec === null || sec === undefined || sec === '') return null;
  const n = Math.round(Number(sec));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.max(1, Math.min(120, n));
}

export function normalizeImageRevealTiles(size?: number | string | null): number | null {
  const n = Math.round(Number(size));
  return n === 3 || n === 4 || n === 6 ? n : null;
}

const VALID_INTENSITIES: readonly ImageRevealIntensity[] = ['light', 'medium', 'intense'];

export function normalizeImageRevealIntensity(
  intensity?: string | null,
): ImageRevealIntensity | null {
  if (!intensity) return null;
  return (VALID_INTENSITIES as readonly string[]).includes(intensity)
    ? (intensity as ImageRevealIntensity)
    : null;
}

const VALID_SOUND_EFFECTS: readonly QuestionSoundEffect[] = [
  'heartbeat',
  'drumroll',
  'fanfare',
  'doublePoints',
  'countdown',
  'go',
  'whoosh',
  'timesUp',
  'streak',
  'joker',
  'extend',
  'slide',
  'podiumStep',
  'award',
  'pop',
  'lock',
  'correct',
  'wrong',
];

export function normalizeSoundEffect(effect?: string | null): QuestionSoundEffect | null {
  if (!effect) return null;
  return (VALID_SOUND_EFFECTS as readonly string[]).includes(effect)
    ? (effect as QuestionSoundEffect)
    : null;
}

export function normalizeSpaceZoomMode(mode?: string | null): SpaceZoomMode {
  return mode === 'first_correct' ? 'first_correct' : 'speed';
}

const VALID_THEMES: readonly ThemeId[] = [
  'indigo-light',
  'slate-dark',
  'olive-light',
  'sunset',
  'emerald',
  'christmas',
  'halloween',
  'ocean',
  'neon',
  'retro',
];

export function normalizeThemeId(theme?: string | null): ThemeId | null {
  if (!theme) return null;
  return (VALID_THEMES as readonly string[]).includes(theme) ? (theme as ThemeId) : null;
}

const VALID_BG_STYLES: readonly BgStyle[] = ['solid', 'gradient', 'dots', 'grid'];

export function normalizeBgStyle(style?: string | null): BgStyle | null {
  if (!style) return null;
  return (VALID_BG_STYLES as readonly string[]).includes(style) ? (style as BgStyle) : null;
}

const VALID_AMBIENT_EFFECTS: readonly AmbientEffect[] = ['none', 'snow', 'sparkles', 'embers'];

export function normalizeAmbientEffect(effect?: string | null): AmbientEffect | null {
  if (!effect) return null;
  return (VALID_AMBIENT_EFFECTS as readonly string[]).includes(effect)
    ? (effect as AmbientEffect)
    : null;
}

export function normalizeOptionalText(text?: string | null): string | undefined {
  const trimmed = text?.trim();
  return trimmed || undefined;
}

/** Extract the 11-char video id from any common YouTube URL (or a bare id). */
export function parseYouTubeId(url?: string | null): string | null {
  if (!url) return null;
  const s = url.trim();
  const m = s.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/,
  );
  if (m) return m[1];
  if (/^[\w-]{11}$/.test(s)) return s;
  return null;
}

/**
 * Validate a question's media pair before persisting. Only YouTube-backed
 * audio/video is supported — the client picker enforces this, but JSON import
 * and direct API calls bypass it, so garbage would otherwise be stored and
 * pushed to every player as silently-blank media.
 */
export function normalizeQuestionMedia(
  mediaType?: string | null,
  mediaUrl?: string | null,
): { mediaUrl: string | null; mediaType: string | null } {
  if ((mediaType === 'audio' || mediaType === 'video') && mediaUrl && parseYouTubeId(mediaUrl)) {
    return { mediaUrl: mediaUrl.trim(), mediaType };
  }
  return { mediaUrl: null, mediaType: null };
}

/** Clean a tag list → trimmed, non-empty, de-duped, capped — stored as a JSON string. */
export function normalizeTags(tags?: string[] | null): string | null {
  if (!Array.isArray(tags)) return null;
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of tags) {
    const t = String(raw).trim().slice(0, 24);
    const key = t.toLowerCase();
    if (t && !seen.has(key)) {
      seen.add(key);
      cleaned.push(t);
    }
    if (cleaned.length >= 12) break;
  }
  return cleaned.length ? JSON.stringify(cleaned) : null;
}

/** Parse a question DB row's JSON-string columns for API responses. */
export function parseQuestionRow(q: DbQuestion) {
  return {
    ...q,
    options: JSON.parse(q.options),
    correct_indices: q.correct_indices ? JSON.parse(q.correct_indices) : null,
    blanks: q.blanks ? JSON.parse(q.blanks) : null,
    geo: q.geo ? JSON.parse(q.geo) : null,
    matches: q.matches ? JSON.parse(q.matches) : null,
    tags: q.tags ? JSON.parse(q.tags) : null,
  };
}
