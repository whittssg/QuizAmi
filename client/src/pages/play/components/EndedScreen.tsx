import { Flag, Gamepad2, RotateCcw, ThumbsUp, Trophy } from 'lucide-react';
import type { ReactNode } from 'react';
import { FinalLeaderboard } from '@/components/game/LeaderboardList';
import { MedalIcon } from '@/components/game/MedalIcon';
import { Button } from '@/components/ui/button';
import type { GameEndedPayload } from '@/types';

interface Props {
  leaderboard: GameEndedPayload['leaderboard'];
  username: string;
  onPlayAgain: () => void;
}

function getRankMessage(rank: number, total: number): { icon: ReactNode; title: string } {
  if (rank === 1) return { icon: <Trophy className="size-11 text-amber-400" />, title: 'Champion!' };
  if (rank === 2)
    return { icon: <MedalIcon place={2} className="size-11" />, title: 'Almost there!' };
  if (rank === 3)
    return { icon: <MedalIcon place={3} className="size-11" />, title: 'On the podium!' };
  if (rank <= Math.ceil(total / 2))
    return { icon: <ThumbsUp className="size-10 text-emerald-400" />, title: 'Well played!' };
  return { icon: <Gamepad2 className="size-10 text-sky-400" />, title: 'Nice try!' };
}

export function EndedScreen({ leaderboard, username, onPlayAgain }: Props) {
  const myRank = leaderboard.find((e) => e.username === username);
  const { icon, title } = myRank
    ? getRankMessage(myRank.rank, leaderboard.length)
    : { icon: <Flag className="size-10 text-primary" />, title: 'Game Over!' };

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col items-center justify-center overflow-hidden px-4 py-5">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 left-1/2 size-80 -translate-x-1/2 rounded-full bg-primary/18 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-[28px] border border-border/60 bg-[var(--surface2)]/95 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl">
        {/* Celebratory top banner */}
        <div
          className="px-6 pt-7 pb-6 text-center text-white"
          style={{
            background:
              'linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 68%, var(--accent2)) 100%)',
          }}
        >
          <div className="mx-auto mb-3 flex size-16 items-center justify-center rounded-2xl bg-white/15 shadow-inner backdrop-blur-md">
            {icon}
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white">{title}</h1>
          {myRank && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-black/25 px-4 py-1 text-sm font-extrabold text-white backdrop-blur-xs">
              <span>#{myRank.rank}</span>
              <span className="opacity-50">·</span>
              <span className="tabular-nums">{myRank.totalScore.toLocaleString()} pts</span>
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6">
          <h2 className="mb-3 flex items-center justify-center gap-1.5 text-sm font-extrabold tracking-wide text-muted-foreground uppercase">
            <Trophy className="size-4 text-amber-500" /> Final Standings
          </h2>
          <FinalLeaderboard
            entries={leaderboard}
            highlightUsername={username}
            footer={
              <Button
                type="button"
                variant="default"
                size="lg"
                className="mt-5 w-full"
                onClick={onPlayAgain}
              >
                <span className="inline-flex items-center gap-2">
                  <RotateCcw className="size-4" /> Play Again
                </span>
              </Button>
            }
          />
        </div>
      </div>
    </div>
  );
}
