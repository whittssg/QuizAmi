import { LeaderboardList } from '@/components/game/LeaderboardList';
import { QuestionImage } from '@/components/QuestionImage';
import { QuestionText } from '@/components/QuestionText';
import { hasQuestionImage } from '@/helpers';
import type { SlidePayload } from '@/types';

const STANDINGS_LIMIT = 10;

interface Props {
  slide: SlidePayload;
  /** Big-screen sizing for the room display. */
  stage?: boolean;
  /** Player view: highlight this player, and show their rank if outside the top rows. */
  playerId?: number;
}

/** A non-question slide: a section title with optional body and image, or live standings. */
export function SlideDisplay({ slide, stage, playerId }: Props) {
  const standings = slide.slideType === 'standings_slide';
  const entries = slide.leaderboard ?? [];
  const me = entries.find((e) => e.playerId === playerId);

  return (
    <div
      className={`relative mx-auto flex w-full flex-col items-center gap-6 overflow-hidden rounded-[32px] border border-border/60 bg-[var(--surface2)]/95 text-center shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl ${
        stage ? 'max-w-[1240px] px-10 py-12' : 'max-w-[720px] px-6 py-8'
      }`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-primary/70 via-brand to-primary/70 opacity-90"
      />
      <div
        className="w-full font-black tracking-tight"
        style={{
          fontSize: stage ? 'clamp(2.2rem, 4.8vw, 4.8rem)' : 'clamp(1.6rem, 5vw, 2.5rem)',
          lineHeight: 1.12,
        }}
      >
        <QuestionText text={slide.title} />
      </div>

      {hasQuestionImage(slide.imageUrl) && (
        <QuestionImage src={slide.imageUrl} className="question-image rounded-2xl" />
      )}

      {slide.body && (
        <p
          className="w-full whitespace-pre-line font-semibold text-muted-foreground"
          style={{ fontSize: stage ? 'clamp(1.25rem, 2.2vw, 2.2rem)' : '1.05rem' }}
        >
          {slide.body}
        </p>
      )}

      {standings &&
        (entries.length > 0 ? (
          <div className="w-full text-left">
            <LeaderboardList
              entries={entries}
              limit={STANDINGS_LIMIT}
              columns={stage && entries.length >= 7 ? 2 : 1}
              highlightPlayerId={playerId}
              animate
            />
            {me && me.rank > STANDINGS_LIMIT && (
              <p className="mt-3 text-center font-semibold">
                You're #{me.rank} with {me.totalScore.toLocaleString()} points
              </p>
            )}
          </div>
        ) : (
          <p className="text-muted-foreground">The live standings appear here during the game.</p>
        ))}
    </div>
  );
}
