import { Check, SkipForward, Users } from 'lucide-react';

interface Props {
  isCorrect: boolean;
  score: number;
  wasPassJoker?: boolean;
  answeredCount: number;
  totalPlayers: number;
}

export function AnsweredScreen({ wasPassJoker, answeredCount, totalPlayers }: Props) {
  const answerPct = totalPlayers > 0 ? Math.min(100, (answeredCount / totalPlayers) * 100) : 0;

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col items-center justify-center overflow-hidden px-4 py-6">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 size-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/18 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-sm rounded-[28px] border border-border/60 bg-[var(--surface2)]/95 p-7 text-center shadow-[0_24px_60px_-18px_rgba(15,23,42,0.18)] backdrop-blur-xl sm:p-9">
        <div className="mx-auto mb-5 flex size-20 items-center justify-center rounded-3xl bg-primary text-primary-foreground shadow-[0_14px_30px_-8px_color-mix(in_oklch,var(--primary),transparent_25%)]">
          {wasPassJoker ? (
            <SkipForward className="size-9" />
          ) : (
            <Check className="size-10 stroke-[2.75]" />
          )}
        </div>

        <h1 className="text-2xl font-black tracking-tight">
          {wasPassJoker ? 'Question Skipped' : 'Locked in!'}
        </h1>
        <p className="mt-1.5 text-sm font-medium text-muted-foreground">
          {wasPassJoker ? 'Base points banked for this round.' : 'Fingers crossed — waiting for the reveal'}
          <span className="dots">
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </p>

        {totalPlayers > 0 && (
          <div className="mt-6 rounded-2xl border border-border/60 bg-muted/50 p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-3.5 text-primary" /> Room progress
              </span>
              <span className="text-foreground tabular-nums">
                {answeredCount} / {totalPlayers}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${answerPct}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
