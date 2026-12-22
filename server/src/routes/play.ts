import { type Request, type Response, Router } from 'express';
import { db } from '../db';
import type { DbSession } from '../types';
import { hasBankBilingualMatch } from './questionBank';

export const playRouter = Router();

/** Normalize accidental multi-code strings like "fr.en" / "fr,en" into a clean base locale. */
function normalizeBaseLocale(raw: string | null | undefined): string {
  const cleaned = (raw ?? '').trim().toLowerCase();
  if (!cleaned) return 'en';
  const first = cleaned.split(/[.,/\s]+/)[0];
  return first || cleaned;
}

/**
 * Public, unauthenticated: lets the join screen populate a language selector
 * before the player has joined the socket session. Never distinguishes a bad
 * PIN from a quiz with no translations — both just return an empty list, and
 * `player:join` already owns PIN-validity error UX.
 */
playRouter.get('/sessions/:pin/locales', async (req: Request, res: Response) => {
  const session = await db.get<DbSession & { language: string }>(
    'SELECT s.quiz_id, q.language FROM sessions s JOIN quizzes q ON q.id = s.quiz_id WHERE s.pin = ?',
    [req.params.pin],
  );
  if (!session) return res.json({ baseLocale: null, locales: [] });

  const baseLocale = normalizeBaseLocale(session.language);
  const localeSet = new Set<string>();

  const rows = await db.all<Array<{ locale: string }>>(
    'SELECT DISTINCT locale FROM question_translations WHERE quiz_id = ?',
    session.quiz_id,
  );
  for (const r of rows) {
    if (r.locale && r.locale !== baseLocale) localeSet.add(r.locale);
  }

  // If the quiz contains questions from our bilingual EN/FR Question Bank packs
  // (or the host wrote a combined tag like "fr.en"), offer both English and French automatically.
  const rawLower = (session.language ?? '').toLowerCase();
  const multiHint = rawLower.includes('fr') && rawLower.includes('en');
  if (multiHint) {
    if (baseLocale !== 'en') localeSet.add('en');
    if (baseLocale !== 'fr') localeSet.add('fr');
  } else {
    const qRows = await db.all<Array<{ text: string }>>(
      'SELECT text FROM questions WHERE quiz_id = ?',
      session.quiz_id,
    );
    if (qRows.some((q) => hasBankBilingualMatch(q.text))) {
      if (baseLocale !== 'en') localeSet.add('en');
      if (baseLocale !== 'fr') localeSet.add('fr');
    }
  }

  res.json({ baseLocale, locales: [...localeSet] });
});
