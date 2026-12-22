import { Check, Flame, Heart, MapPin, Sparkles, Target, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ClosestGuessesList, LeaderboardList, TeamStandings } from '@/components/game/LeaderboardList';
import { QuestionDistribution } from '@/components/game/QuestionDistribution';
import { sound } from '@/lib/sound';
import { cn } from '@/lib/utils';
import type { LeaderboardEntry, QuestionResults } from '../../../types';

interface Props {
  results: QuestionResults;
  playerId: number;
  autoAdvanceLeft: number;
  onReveal?: () => void;
}

function AdvanceHint({
  autoAdvanceSec,
  autoAdvanceLeft,
}: {
  autoAdvanceSec: number;
  autoAdvanceLeft: number;
}) {
  return (
    <div className="mt-2 flex justify-center">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-[var(--surface2)]/90 px-4 py-1.5 text-xs font-bold text-muted-foreground shadow-xs backdrop-blur-md">
        {autoAdvanceSec > 0 ? (
          <>
            Next question in{' '}
            <strong className="text-primary tabular-nums">{autoAdvanceLeft}s</strong>
          </>
        ) : (
          'Waiting for host to continue…'
        )}
      </span>
    </div>
  );
}

function YourAnswerCompact({
  entry,
  results,
}: {
  entry: LeaderboardEntry;
  results: QuestionResults;
}) {
  const opts = results.options;
  let body: React.ReactNode;
  switch (results.questionType) {
    case 'open_text':
      body = entry.chosenText ? entry.chosenText : <em>No answer</em>;
      break;
    case 'fill_blank': {
      const b = entry.chosenBlanks ?? [];
      body = b.length ? b.map((x) => x || '—').join(' · ') : <em>No answer</em>;
      break;
    }
    case 'ordering': {
      const o = entry.chosenOrder ?? [];
      body = o.length ? o.join(' → ') : <em>No answer</em>;
      break;
    }
    case 'geo':
      body =
        entry.chosenPoint != null ? (
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" />
            {entry.distance != null
              ? `${Math.round(entry.distance).toLocaleString()} km away`
              : 'Pin placed'}
          </span>
        ) : (
          <em>No pin</em>
        );
      break;
    case 'multi_select': {
      const idxs = entry.chosenIndices ?? [];
      body = idxs.length ? idxs.map((i) => opts[i]).join(', ') : <em>No answer</em>;
      break;
    }
    case 'matching': {
      const pairs = entry.chosenPairs ?? [];
      const correct = results.correctPairs ?? [];
      const rightCount = pairs.filter(
        (p, i) => p.right !== null && p.right === correct[i]?.right,
      ).length;
      body = pairs.length ? `${rightCount} / ${pairs.length} pairs matched` : <em>No answer</em>;
      break;
    }
    default:
      body =
        entry.chosenIndex != null && entry.chosenIndex >= 0 ? (
          opts[entry.chosenIndex]
        ) : (
          <em>No answer</em>
        );
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl border border-border/60 bg-muted/45 px-3.5 py-2 text-xs">
      <span className="font-bold tracking-wide text-muted-foreground uppercase">Your pick</span>
      <span className={cn('truncate font-bold', entry.isCorrect ? 'text-ok' : 'text-foreground')}>
        {body}
      </span>
    </div>
  );
}

export function ResultsScreen({ results, playerId, autoAdvanceLeft, onReveal }: Props) {
  const myIndex = results.leaderboard.findIndex((e) => e.playerId === playerId);
  const myEntry = myIndex >= 0 ? results.leaderboard[myIndex] : undefined;
  const myRank = myIndex >= 0 ? myIndex + 1 : null;
  const isClosestTo = results.questionType === 'closest_to';
  const isPoll = results.questionType === 'poll';
  const closestList = results.closestRanking ?? [];

  const [revealed, setRevealed] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per question (keyed on questionId); myEntry is stable within a round
  useEffect(() => {
    sound.play('heartbeat');
    const t = setTimeout(() => {
      setRevealed(true);
      onReveal?.();
      if (myEntry && !isPoll) sound.play(myEntry.isCorrect ? 'correct' : 'wrong');
    }, 1200);
    return () => clearTimeout(t);
  }, [results.questionId]);

  if (!revealed) {
    return (
      <div className="flex min-h-dvh flex-1 flex-col items-center justify-center px-4">
        <div className="pre-reveal">
          <Heart className="pre-reveal-heart" fill="currentColor" />
          <span>Revealing…</span>
        </div>
      </div>
    );
  }

  const isWin = Boolean(myEntry?.isCorrect);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[640px] flex-col gap-3 px-3 py-3 sm:gap-4 sm:px-5 sm:py-5">
      {/* 1. THEME-NATIVE HERO VERDICT BANNER AT THE VERY TOP — zero scrolling needed! */}
      {myEntry && (
        <div
          className={cn(
            'relative overflow-hidden rounded-[24px] p-4 shadow-[0_16px_40px_-14px_rgba(15,23,42,0.25)] sm:p-5',
            !isPoll && isWin && 'result-flash-correct',
          )}
          style={
            !isPoll && isWin
              ? {
                  background:
                    'linear-gradient(135deg, color-mix(in srgb, var(--success) 90%, #000) 0%, color-mix(in srgb, var(--success) 75%, var(--accent)) 100%)',
                  color: '#ffffff',
                }
              : {
                  background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
                  color: 'var(--primary-foreground)',
                }
          }
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
                {isPoll ? (
                  <Flame className="size-6" />
                ) : isWin ? (
                  <Check className="size-7 stroke-[2.75]" />
                ) : (
                  <Sparkles className="size-6" />
                )}
              </span>
              <div>
                <div className="text-lg leading-tight font-black tracking-tight sm:text-xl">
                  {isPoll
                    ? 'Vote recorded!'
                    : isClosestTo && isWin
                      ? 'Spot on! Exact match!'
                      : isWin
                        ? 'Nailed it!'
                        : isClosestTo && myEntry.chosenNumber != null
                          ? `Good guess! (${myEntry.chosenNumber})`
                          : 'Nice try — you’ll get the next one!'}
                </div>
                <div className="mt-0.5 text-xs font-bold opacity-90 sm:text-sm">
                  {myRank ? `Rank #${myRank}` : ''}
                  {myRank ? ' · ' : ''}
                  {myEntry.totalScore.toLocaleString()} pts total
                </div>
              </div>
            </div>
            {myEntry.questionScore > 0 && (
              <div className="score-pop rounded-2xl bg-white/20 px-3.5 py-1.5 text-right backdrop-blur-xs">
                <div className="text-lg font-black tabular-nums sm:text-xl">
                  +{myEntry.questionScore}
                </div>
                <div className="text-[10px] font-bold tracking-wider uppercase opacity-90">pts</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. COMPACT ANSWER RECAP */}
      <div className="rounded-[24px] border border-border/60 bg-[var(--surface2)]/95 p-4 shadow-[0_12px_32px_-14px_rgba(15,23,42,0.14)] backdrop-blur-md sm:p-5">
        <p className="mb-2.5 line-clamp-2 text-xs font-bold text-muted-foreground sm:text-sm">
          {results.questionText}
        </p>
        <QuestionDistribution
          results={results}
          myChosenIndex={myEntry?.chosenIndex}
          myChosenIndices={myEntry?.chosenIndices}
          myChosenPoint={myEntry?.chosenPoint}
          myChosenOrder={myEntry?.chosenOrder}
          myChosenPairs={myEntry?.chosenPairs}
        />
        {myEntry &&
          !isClosestTo &&
          !isPoll &&
          results.questionType !== 'multi_select' &&
          results.questionType !== 'ordering' &&
          results.questionType !== 'matching' && (
            <div className="mt-3">
              <YourAnswerCompact entry={myEntry} results={results} />
            </div>
          )}
      </div>

      {/* 3. CLOSEST GUESSES (when applicable) */}
      {isClosestTo && closestList.length > 0 && (
        <div className="rounded-[24px] border border-border/60 bg-[var(--surface2)]/95 p-4 shadow-sm backdrop-blur-md">
          <h2 className="mb-3 flex items-center justify-center gap-1.5 text-sm font-extrabold">
            <Target className="size-4 text-primary" /> Closest Guesses
          </h2>
          <ClosestGuessesList entries={closestList} highlightPlayerId={playerId} animate />
        </div>
      )}

      {/* 4. COMPACT STANDINGS */}
      {results.showLeaderboard !== false && (
        <div className="rounded-[24px] border border-border/60 bg-[var(--surface2)]/95 p-4 shadow-sm backdrop-blur-md">
          <h2 className="mb-3 flex items-center justify-center gap-1.5 text-sm font-extrabold">
            <Trophy className="size-4 text-amber-500" /> Standings
          </h2>
          <TeamStandings teams={results.teamLeaderboard} />
          <LeaderboardList
            entries={results.leaderboard}
            limit={6}
            highlightPlayerId={playerId}
            showQuestionScore={!isPoll}
            animate
          />
        </div>
      )}

      <AdvanceHint autoAdvanceSec={results.autoAdvanceSec} autoAdvanceLeft={autoAdvanceLeft} />
    </div>
  );
}
