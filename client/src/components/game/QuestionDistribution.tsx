import { Check, Star } from 'lucide-react';
import { useMemo } from 'react';
import { QuadGlyph } from '@/components/game/QuadGlyph';
import { QuestionReveal } from '@/components/game/QuestionReveal';
import { OptionText } from '@/components/OptionText';
import { QuestionExplanation } from '@/components/QuestionExplanation';
import { quadColor } from '@/helpers';
import type { LeaderboardEntry, QuestionResults } from '@/types';

interface Props {
  results: QuestionResults;
  /** Player view: highlight the option this player chose */
  myChosenIndex?: number | null;
  myChosenIndices?: number[] | null;
  /** Player view: where this player dropped their pin, for geo questions */
  myChosenPoint?: { lat: number; lng: number } | null;
  /** Player view: submitted order for slot-by-slot comparison */
  myChosenOrder?: string[] | null;
  /** Player view: submitted matching pairs for pair-by-pair comparison */
  myChosenPairs?: Array<{ left: string; right: string | null }> | null;
}

/** Tally per-option votes from the leaderboard (fallback when the server omits it). */
function distributionFromLeaderboard(
  leaderboard: LeaderboardEntry[],
  optionCount: number,
  isMultiSelect: boolean,
): number[] {
  const dist = new Array<number>(optionCount).fill(0);
  for (const e of leaderboard) {
    if (isMultiSelect) {
      for (const i of e.chosenIndices ?? []) {
        if (i >= 0 && i < optionCount) dist[i]++;
      }
    } else if (e.chosenIndex != null && e.chosenIndex >= 0 && e.chosenIndex < optionCount) {
      dist[e.chosenIndex]++;
    }
  }
  return dist;
}

/**
 * Color-Quadrants results reveal — correct-answer pill + per-option vote
 * distribution bars with geometric glyphs. Falls back to the option-grid
 * reveal for open-text / closest-to questions (no per-option votes).
 */
export function QuestionDistribution({
  results,
  myChosenIndex,
  myChosenIndices,
  myChosenPoint,
  myChosenOrder,
  myChosenPairs,
}: Props) {
  const isOptionBased =
    results.questionType === 'multiple_choice' ||
    results.questionType === 'multi_select' ||
    results.questionType === 'true_false' ||
    results.questionType === 'poll';
  const isPoll = results.questionType === 'poll';
  const isMultiSelect = results.questionType === 'multi_select';

  // Memoized: a new array would rebuild the Leaflet map on every parent render.
  const mapGuesses = useMemo(
    () =>
      results.leaderboard.flatMap((e) =>
        e.chosenPoint
          ? [
              {
                playerId: e.playerId,
                username: e.username,
                avatar: e.avatar,
                point: e.chosenPoint,
                distanceKm: e.distance,
                isMine:
                  e.chosenPoint.lat === myChosenPoint?.lat &&
                  e.chosenPoint.lng === myChosenPoint?.lng,
              },
            ]
          : [],
      ),
    [results.leaderboard, myChosenPoint?.lat, myChosenPoint?.lng],
  );

  const dist =
    isOptionBased && results.options.length > 0
      ? (results.answerDistribution ??
        distributionFromLeaderboard(results.leaderboard, results.options.length, isMultiSelect))
      : null;

  if (!dist) {
    return (
      <QuestionReveal
        results={results}
        myChosenIndex={myChosenIndex}
        myChosenIndices={myChosenIndices}
        myChosenPoint={myChosenPoint}
        myChosenOrder={myChosenOrder}
        myChosenPairs={myChosenPairs}
        mapGuesses={mapGuesses}
        animate
      />
    );
  }

  const isCorrect = (i: number) =>
    !isPoll &&
    (isMultiSelect ? (results.correctIndices ?? []).includes(i) : i === results.correctIndex);

  const totalVotes = dist.reduce((a, b) => a + b, 0);
  const maxVotes = Math.max(1, ...dist);
  const correctVotes = isPoll
    ? 0
    : results.options.reduce((sum, _, i) => sum + (isCorrect(i) ? (dist[i] ?? 0) : 0), 0);
  const correctPct = totalVotes > 0 ? Math.round((correctVotes / totalVotes) * 100) : 0;
  const correctText = results.options.filter((_, i) => isCorrect(i)).join(', ');
  // Reveal drama: bars grow one after another; the correct bar(s) land last.
  const stagger = 0.12;
  const lastDelay = (results.options.length - 1) * stagger + 0.25;

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-lg font-extrabold tracking-tight sm:text-xl">
            {isPoll ? 'Room Votes' : 'Answer Breakdown'}
          </span>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground tabular-nums">
            {totalVotes} vote{totalVotes === 1 ? '' : 's'}
            {!isPoll && totalVotes > 0 ? ` · ${correctPct}% right` : ''}
          </span>
        </div>
        {!isPoll && (
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold text-white shadow-sm sm:text-sm"
            style={{ background: 'color-mix(in srgb, var(--success) 90%, #000)' }}
          >
            <Check className="size-4 stroke-[3]" /> {correctText}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2.5">
        {results.options.map((opt, i) => {
          const correct = isCorrect(i);
          const votes = dist[i] ?? 0;
          const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
          const width = totalVotes > 0 ? (votes / maxVotes) * 100 : 0;
          const mine =
            (myChosenIndex != null && myChosenIndex === i) || !!myChosenIndices?.includes(i);
          const hasMultiPicks = isMultiSelect && myChosenIndices !== undefined && myChosenIndices !== null;
          const isMissed = hasMultiPicks && correct && !mine;
          const isWrongPick = !isPoll && mine && !correct;
          const barColor = isPoll
            ? quadColor(i)
            : correct
              ? 'var(--success)'
              : isWrongPick
                ? 'var(--warn)'
                : 'color-mix(in srgb, var(--foreground) 22%, transparent)';
          return (
            <div
              key={String.fromCharCode(65 + i)}
              className={`flex items-center gap-3 rounded-2xl border p-2.5 transition-all ${
                isMissed || correct || isWrongPick
                  ? 'shadow-2xs'
                  : isPoll
                    ? 'border-border/60 bg-card/80'
                    : 'border-border/40 bg-muted/35 opacity-65'
              }`}
              style={
                isMissed
                  ? {
                      borderColor: 'color-mix(in srgb, var(--success) 55%, transparent)',
                      background: 'color-mix(in srgb, var(--success) 8%, transparent)',
                    }
                  : correct
                    ? {
                        borderColor: 'color-mix(in srgb, var(--success) 45%, transparent)',
                        background: 'color-mix(in srgb, var(--success) 12%, transparent)',
                      }
                    : isWrongPick
                      ? {
                          borderColor: 'color-mix(in srgb, var(--warn) 45%, transparent)',
                          background: 'color-mix(in srgb, var(--warn) 10%, transparent)',
                        }
                      : undefined
              }
            >
              <span
                className="flex size-9 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                style={{ background: quadColor(i) }}
                aria-hidden="true"
              >
                <QuadGlyph index={i} size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span
                    className={`flex min-w-0 items-center gap-1.5 truncate ${
                      correct ? 'font-extrabold text-foreground' : 'font-semibold text-foreground/85'
                    }`}
                  >
                    <OptionText value={opt} imgClassName="option-img-sm" />
                    {correct && mine && (
                      <span
                        className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold text-white shadow-2xs"
                        style={{ background: 'color-mix(in srgb, var(--success) 90%, #000)' }}
                      >
                        <Check className="size-3 stroke-[3]" /> Nailed it!
                      </span>
                    )}
                    {isMissed && (
                      <span
                        className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold"
                        style={{
                          background: 'color-mix(in srgb, var(--success) 16%, transparent)',
                          color: 'var(--success)',
                        }}
                      >
                        <Star className="size-3 fill-current" /> Also right
                      </span>
                    )}
                    {isWrongPick && (
                      <span
                        className="inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-extrabold"
                        style={{
                          background: 'color-mix(in srgb, var(--warn) 18%, transparent)',
                          color: 'var(--warn)',
                        }}
                      >
                        Your pick
                      </span>
                    )}
                    {isPoll && mine && (
                      <span className="inline-flex shrink-0 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-extrabold text-primary">
                        You
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 font-mono text-xs font-extrabold text-muted-foreground tabular-nums">
                    {votes} <span className="opacity-70">({pct}%)</span>
                  </span>
                </div>
                <div className={`dist-bar${correct ? ' correct-glow' : ''}`}>
                  <div
                    className="dist-bar-fill"
                    style={{
                      width: `${width}%`,
                      background: barColor,
                      animationDelay: `${correct ? lastDelay : i * stagger}s`,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <QuestionExplanation explanation={results.explanation} />
    </>
  );
}
