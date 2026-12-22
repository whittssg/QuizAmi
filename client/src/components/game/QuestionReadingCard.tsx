import { Presentation } from 'lucide-react';
import { QuestionText } from '@/components/QuestionText';
import { cn } from '@/lib/utils';
import type { QuestionPayload } from '@/types';

interface Props {
  question: QuestionPayload;
  /** Seconds left before the choices appear. */
  readLeft: number;
  /** Room-scale sizing for the presentation screen. */
  stage?: boolean;
  /** Presentation-mode phone: the question is on the big screen, not here. */
  hideText?: boolean;
}

/**
 * Reading phase: the question alone, big and centered, before choices and the
 * answer timer appear. Fills the viewport so nothing scrolls.
 */
export function QuestionReadingCard({ question, readLeft, stage, hideText }: Props) {
  const total = Math.max(1, question.readSec ?? readLeft);
  const pct = Math.max(0, Math.min(100, (readLeft / total) * 100));

  return (
    <div
      className={cn(
        'q-reading relative flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden text-center',
        stage ? 'gap-[4vh] px-[6vw]' : 'gap-6 px-4',
      )}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 size-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/15 blur-3xl sm:size-[34rem]" />
      </div>

      <span className="relative z-10 inline-flex items-center rounded-full border border-border/60 bg-[var(--surface2)]/90 px-4 py-1.5 text-xs font-extrabold tracking-[0.16em] text-muted-foreground uppercase shadow-xs backdrop-blur-md">
        Question {question.questionIndex + 1} of {question.totalQuestions}
      </span>

      {hideText ? (
        <div className="relative z-10 rounded-3xl border border-border/60 bg-[var(--surface2)]/95 px-6 py-5 shadow-lg backdrop-blur-xl">
          <p className="inline-flex items-center gap-2.5 text-lg font-extrabold text-foreground sm:text-xl">
            <Presentation className="size-6 text-primary" /> Read the question on the big screen
          </p>
        </div>
      ) : (
        <div
          className={cn(
            'q-reading-text relative z-10 max-w-[1300px] overflow-hidden rounded-[28px] border border-border/60 bg-[var(--surface2)]/95 font-black shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl',
            stage ? 'px-12 py-10' : 'w-full max-w-2xl px-6 py-7',
          )}
          style={{
            fontSize: stage ? 'clamp(2.2rem, 5vw, 5.5rem)' : 'clamp(1.4rem, 6vw, 2.45rem)',
            lineHeight: 1.15,
            letterSpacing: '-0.025em',
          }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-primary/70 via-brand to-primary/70 opacity-85"
          />
          <QuestionText text={question.text} />
        </div>
      )}

      <div
        className={cn(
          'relative z-10 flex w-full flex-col items-center gap-2',
          stage ? 'max-w-xl' : 'max-w-xs',
        )}
      >
        <div className="q-reading-bar">
          <div className="q-reading-bar-fill" style={{ width: `${pct}%` }} />
        </div>
        <span
          className={cn('font-bold text-muted-foreground', stage ? 'text-2xl' : 'text-xs')}
        >
          Choices in <strong className="text-primary tabular-nums">{readLeft}s</strong>…
        </span>
      </div>
    </div>
  );
}
