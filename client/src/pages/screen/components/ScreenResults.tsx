import { Heart, Trophy, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ClosestGuessesList, LeaderboardList, TeamStandings } from '@/components/game/LeaderboardList';
import { ResultCalloutsStrip } from '@/components/game/PartyWidgets';
import { QuestionDistribution } from '@/components/game/QuestionDistribution';
import { QuestionText } from '@/components/QuestionText';
import { sound } from '@/lib/sound';
import type { QuestionResults } from '@/types';

export function ScreenResults({ results }: { results: QuestionResults }) {
  const closest = results.closestRanking ?? [];
  const showStandings = results.showLeaderboard !== false;
  const totalPlayers = results.leaderboard.length;
  const rightCount = results.leaderboard.filter((e) => e.isCorrect).length;
  const accuracyPct = totalPlayers > 0 ? Math.round((rightCount / totalPlayers) * 100) : 0;
  // Large party mode: 7+ players switch to a clean 2-column Top-10 TV board!
  const largeRoom = totalPlayers >= 7;

  const [revealed, setRevealed] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-runs each question (keyed on questionId)
  useEffect(() => {
    setRevealed(false);
    sound.play('heartbeat');
    const t = setTimeout(() => setRevealed(true), 1200);
    return () => clearTimeout(t);
  }, [results.questionId]);

  return (
    <div
      className={`mx-auto grid w-full max-w-[1760px] flex-1 content-center gap-6 p-4 lg:p-8 ${
        showStandings
          ? largeRoom
            ? 'lg:grid-cols-[minmax(0,11fr)_minmax(0,12fr)]'
            : 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'
          : ''
      }`}
    >
      {/* Left: Answer Breakdown & Round Callouts */}
      <div className="rounded-[28px] border border-border/60 bg-[var(--surface2)]/95 p-6 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl lg:p-8">
        <div
          className="mb-5 font-black tracking-tight"
          style={{ fontSize: 'clamp(1.35rem, 2.4vw, 2.6rem)', lineHeight: 1.18 }}
        >
          <QuestionText text={results.questionText} />
        </div>
        {revealed && <ResultCalloutsStrip callouts={results.callouts} />}
        {revealed ? (
          <QuestionDistribution results={results} />
        ) : (
          <div className="pre-reveal">
            <Heart className="pre-reveal-heart" fill="currentColor" />
            <span>Revealing…</span>
          </div>
        )}
      </div>

      {/* Right: Multi-player TV Standings (scales seamlessly from 2 to 30+ players) */}
      {showStandings && (
        <div className="rounded-[28px] border border-border/60 bg-[var(--surface2)]/95 p-6 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl lg:p-8">
          {closest.length > 0 && (
            <div className="mb-5">
              <h2 className="mb-3 text-xl font-black tracking-tight">Closest guesses</h2>
              <ClosestGuessesList entries={closest} limit={4} />
            </div>
          )}

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-2xl font-black tracking-tight">
              <Trophy className="size-6 text-amber-500" /> Standings
            </h2>
            <div className="flex items-center gap-2 text-xs font-extrabold">
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-secondary-foreground tabular-nums">
                <Users className="size-3.5" /> {totalPlayers}
              </span>
              {results.questionType !== 'poll' && totalPlayers > 0 && (
                <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-600 tabular-nums dark:text-emerald-400">
                  {accuracyPct}% right
                </span>
              )}
            </div>
          </div>

          <TeamStandings teams={results.teamLeaderboard} />

          <LeaderboardList
            entries={results.leaderboard}
            limit={largeRoom ? 10 : 6}
            columns={largeRoom ? 2 : 1}
            compact={largeRoom}
            expandable={false}
            showQuestionScore={results.questionType !== 'poll'}
            animate
          />
        </div>
      )}
    </div>
  );
}
