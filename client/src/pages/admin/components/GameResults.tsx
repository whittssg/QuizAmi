import { ArrowRight, Flag, Heart, Trophy, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ClosestGuessesList, LeaderboardList, TeamStandings } from '@/components/game/LeaderboardList';
import { ResultCalloutsStrip } from '@/components/game/PartyWidgets';
import { QuestionDistribution } from '@/components/game/QuestionDistribution';
import { MainContent } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { sound } from '@/lib/sound';
import type { NextPreview, QuestionResults } from '../../../types';
import { UpNextCard } from './UpNextCard';

interface Props {
  results: QuestionResults;
  questionIndex: number;
  autoAdvanceLeft: number;
  nextPreview?: NextPreview | null;
  onNextQuestion: () => void;
  onEndGame: () => void;
  onRemovePoints: (playerId: number, questionId: number) => void;
  onOpenPlayerAnswers: (playerId: number) => void;
}

export function GameResults({
  results,
  questionIndex,
  autoAdvanceLeft,
  nextPreview,
  onNextQuestion,
  onEndGame,
  onRemovePoints,
  onOpenPlayerAnswers,
}: Props) {
  const isClosestTo = results.questionType === 'closest_to';
  const closestList = results.closestRanking ?? [];
  const totalPlayers = results.leaderboard.length;
  const rightCount = results.leaderboard.filter((e) => e.isCorrect).length;
  const accuracyPct = totalPlayers > 0 ? Math.round((rightCount / totalPlayers) * 100) : 0;

  // Reveal drama: a brief heartbeat pause before the distribution appears.
  const [revealed, setRevealed] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-runs each question (keyed on questionId)
  useEffect(() => {
    setRevealed(false);
    sound.play('heartbeat');
    const t = setTimeout(() => setRevealed(true), 1200);
    return () => clearTimeout(t);
  }, [results.questionId]);

  return (
    <MainContent>
      {/* Top host control bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border/60 bg-[var(--surface2)]/95 px-5 py-4 shadow-sm backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-black tracking-tight sm:text-2xl">
            Results · Q{questionIndex + 1}
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-extrabold text-secondary-foreground tabular-nums">
            <Users className="size-3.5" /> {totalPlayers} player{totalPlayers === 1 ? '' : 's'}
          </span>
          {results.questionType !== 'poll' && totalPlayers > 0 && (
            <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-extrabold text-emerald-600 tabular-nums dark:text-emerald-400">
              {rightCount}/{totalPlayers} right ({accuracyPct}%)
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="default" onClick={onEndGame}>
            End Game
          </Button>
          <Button
            type="button"
            size="lg"
            onClick={onNextQuestion}
            className="relative min-w-0 sm:min-w-[180px]"
          >
            {results.isLastQuestion ? (
              <span className="flex items-center gap-1.5">
                <Flag className="size-4" /> Final Scores
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                Next <ArrowRight className="size-4" />
              </span>
            )}
            {results.autoAdvanceSec > 0 && (
              <span className="ml-1.5 text-xs opacity-85 tabular-nums">({autoAdvanceLeft}s)</span>
            )}
          </Button>
        </div>
      </div>

      {nextPreview && <UpNextCard preview={nextPreview} />}

      {revealed && <ResultCalloutsStrip callouts={results.callouts} />}

      {/* Widescreen 2-column host results layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,11fr)_minmax(0,10fr)]">
        <div className="flex flex-col gap-5">
          <div className="rounded-[26px] border border-border/60 bg-[var(--surface2)]/95 p-5 shadow-sm backdrop-blur-md sm:p-6">
            <p className="mb-3 text-base font-bold text-foreground sm:text-lg">
              {results.questionText}
            </p>
            {revealed ? (
              <QuestionDistribution results={results} />
            ) : (
              <div className="pre-reveal">
                <Heart className="pre-reveal-heart" fill="currentColor" />
                <span>Revealing…</span>
              </div>
            )}
          </div>

          {isClosestTo && closestList.length > 0 && (
            <div className="rounded-[26px] border border-border/60 bg-[var(--surface2)]/95 p-5 shadow-sm backdrop-blur-md sm:p-6">
              <h2 className="mb-3 text-lg font-black tracking-tight">Closest Guesses</h2>
              <ClosestGuessesList entries={closestList} limit={10} />
            </div>
          )}
        </div>

        {/* Full expandable standings so host can manage 10, 20, or 30+ players cleanly */}
        <div className="rounded-[26px] border border-border/60 bg-[var(--surface2)]/95 p-5 shadow-sm backdrop-blur-md sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-black tracking-tight">
              <Trophy className="size-5 text-amber-500" /> Standings
            </h2>
            <span className="text-xs font-bold text-muted-foreground tabular-nums">
              {totalPlayers} total
            </span>
          </div>
          <TeamStandings teams={results.teamLeaderboard} />
          <LeaderboardList
            entries={results.leaderboard}
            limit={10}
            compact={totalPlayers >= 8}
            expandable
            showQuestionScore={results.questionType !== 'poll'}
            renderActions={(e) => (
              <div className="ml-1 flex shrink-0 gap-1">
                {e.questionScore > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="text-destructive hover:bg-destructive/10"
                    title="Remove points for this question"
                    onClick={() => onRemovePoints(e.playerId, results.questionId)}
                  >
                    −pts
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  title="View all answers"
                  onClick={() => onOpenPlayerAnswers(e.playerId)}
                >
                  ···
                </Button>
              </div>
            )}
          />
        </div>
      </div>
    </MainContent>
  );
}
