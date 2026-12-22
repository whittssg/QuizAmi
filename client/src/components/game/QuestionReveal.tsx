import { ArrowRight, Check, MapPin, Sparkles, Star, Trophy } from 'lucide-react';
import { type MapGuess, MapReveal } from '@/components/GeoMap';
import { QuadGlyph } from '@/components/game/QuadGlyph';
import { ReverseSpaceZoomViewer } from '@/components/game/ReverseSpaceZoomViewer';
import { SpaceZoomViewer } from '@/components/game/SpaceZoomViewer';
import { OptionText } from '@/components/OptionText';
import { QuestionExplanation } from '@/components/QuestionExplanation';
import { optionLetter } from '@/helpers';
import type { QuestionResults } from '@/types';

const HERO_ACCENT_STYLE = {
  background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
  color: 'var(--primary-foreground)',
  boxShadow:
    '0 12px 28px -12px color-mix(in srgb, var(--accent) 45%, transparent), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
};

interface Props {
  results: Pick<
    QuestionResults,
    | 'questionType'
    | 'correctAnswer'
    | 'correctIndex'
    | 'correctIndices'
    | 'correctBlanks'
    | 'correctOrder'
    | 'correctPairs'
    | 'geo'
    | 'imageUrl'
    | 'options'
    | 'rangeMin'
    | 'rangeMax'
    | 'explanation'
  >;
  /** Player view: highlight chosen vs correct options */
  myChosenIndex?: number | null;
  myChosenIndices?: number[] | null;
  /** Player view: where this player dropped their pin, for geo questions */
  myChosenPoint?: { lat: number; lng: number } | null;
  /** Player's submitted order (item strings) for inline slot-by-slot comparison. */
  myChosenOrder?: string[] | null;
  /** Player's submitted pairs for inline match-by-match comparison. */
  myChosenPairs?: Array<{ left: string; right: string | null }> | null;
  /** Geo: every player's pin. Without it the map shows only `myChosenPoint`. */
  mapGuesses?: MapGuess[];
  animate?: boolean;
}

export function QuestionReveal({
  results,
  myChosenIndex,
  myChosenIndices,
  myChosenPoint,
  myChosenOrder,
  myChosenPairs,
  mapGuesses,
  animate = false,
}: Props) {
  const isOpenText = results.questionType === 'open_text';
  const isMultiSelect = results.questionType === 'multi_select';
  const isClosestTo = results.questionType === 'closest_to';
  const isFillBlank = results.questionType === 'fill_blank';
  const isOrdering = results.questionType === 'ordering';
  const isGeo = results.questionType === 'geo';
  const isSpaceZoom = results.questionType === 'space_zoom';
  const isMatching = results.questionType === 'matching';
  const isPoll = results.questionType === 'poll';

  return (
    <>
      {isFillBlank ? (
        <div
          className="result-reveal-correct rounded-[22px] p-5"
          style={HERO_ACCENT_STYLE}
        >
          <p className="mb-3 flex items-center gap-1.5 text-xs font-extrabold tracking-wider opacity-85 uppercase">
            <Sparkles className="size-4" /> Winning Answers
          </p>
          <div className="flex flex-wrap gap-2">
            {(results.correctBlanks ?? []).map((ans, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: positional blanks
                key={i}
                className="inline-flex items-center gap-2 rounded-2xl bg-white/20 px-4 py-2 text-base font-extrabold backdrop-blur-xs"
              >
                <span className="flex size-6 items-center justify-center rounded-lg bg-white/25 text-xs font-black">
                  {i + 1}
                </span>
                {ans}
              </span>
            ))}
          </div>
        </div>
      ) : isOrdering ? (
        (() => {
          const correctList = results.correctOrder ?? results.options;
          const hasMine = Boolean(myChosenOrder && myChosenOrder.length > 0);
          const exactMatches = hasMine
            ? correctList.filter((item, i) => myChosenOrder?.[i] === item).length
            : 0;
          const isPerfect = hasMine && exactMatches === correctList.length;
          return (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                  <Trophy className="size-3.5 text-primary" /> Winning Order
                </span>
                {hasMine && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold"
                    style={
                      isPerfect
                        ? {
                            background: 'color-mix(in srgb, var(--success) 14%, transparent)',
                            color: 'var(--success)',
                          }
                        : {
                            background: 'var(--accent-soft)',
                            color: 'var(--on-soft)',
                          }
                    }
                  >
                    {isPerfect ? (
                      <>
                        <Check className="size-3.5 stroke-[3]" /> Perfect order!
                      </>
                    ) : exactMatches > 0 ? (
                      `${exactMatches} of ${correctList.length} in the right spot`
                    ) : (
                      'Here’s the winning order'
                    )}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-2.5">
                {correctList.map((item, i) => {
                  const myItem = hasMine ? myChosenOrder?.[i] : undefined;
                  const isSpotRight = hasMine && myItem === item;
                  const isSpotWrong = hasMine && myItem !== item;
                  return (
                    <div
                      // biome-ignore lint/suspicious/noArrayIndexKey: positional order
                      key={i}
                      className={`flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 transition-all ${
                        animate ? 'result-reveal' : ''
                      }`}
                      style={{
                        borderColor: isSpotRight
                          ? 'color-mix(in srgb, var(--success) 45%, transparent)'
                          : 'color-mix(in srgb, var(--border) 75%, transparent)',
                        background: isSpotRight
                          ? 'color-mix(in srgb, var(--success) 10%, var(--surface2))'
                          : 'var(--surface2)',
                        ...(animate ? { animationDelay: `${i * 0.05}s` } : {}),
                      }}
                    >
                      <span
                        className="flex size-8 shrink-0 items-center justify-center rounded-xl text-sm font-black tabular-nums"
                        style={
                          isSpotRight
                            ? { background: 'var(--success)', color: '#ffffff' }
                            : { background: 'var(--accent-soft)', color: 'var(--on-soft)' }
                        }
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1 text-sm leading-snug font-extrabold text-foreground sm:text-base">
                        <OptionText value={item} imgClassName="option-img-sm" />
                      </div>
                      {isSpotRight && (
                        <span
                          className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold"
                          style={{
                            background: 'color-mix(in srgb, var(--success) 16%, transparent)',
                            color: 'var(--success)',
                          }}
                        >
                          <Check className="size-3.5 stroke-[3]" /> Spot on!
                        </span>
                      )}
                      {isSpotWrong && myItem && (
                        <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
                          <span>You put:</span>
                          <span className="font-extrabold text-foreground">{myItem}</span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()
      ) : isMatching ? (
        (() => {
          const pairs = results.correctPairs ?? [];
          const hasMine = Boolean(myChosenPairs && myChosenPairs.length > 0);
          const matchedCount = hasMine
            ? pairs.filter((p, i) => myChosenPairs?.[i]?.right === p.right).length
            : 0;
          const isPerfect = hasMine && matchedCount === pairs.length;
          return (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
                  <Trophy className="size-3.5 text-primary" /> Winning Pairs
                </span>
                {hasMine && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold"
                    style={
                      isPerfect
                        ? {
                            background: 'color-mix(in srgb, var(--success) 14%, transparent)',
                            color: 'var(--success)',
                          }
                        : {
                            background: 'var(--accent-soft)',
                            color: 'var(--on-soft)',
                          }
                    }
                  >
                    {isPerfect
                      ? 'Perfect matches!'
                      : matchedCount > 0
                        ? `${matchedCount} of ${pairs.length} matched`
                        : 'Here are the winning matches'}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-2.5">
                {pairs.map((p, i) => {
                  const myRight = hasMine ? myChosenPairs?.[i]?.right : undefined;
                  const isRight = hasMine && myRight === p.right;
                  const isWrong = hasMine && myRight !== p.right;
                  return (
                    <div
                      // biome-ignore lint/suspicious/noArrayIndexKey: left items may repeat text
                      key={`pair-${i}`}
                      className={`flex flex-wrap items-center gap-2.5 rounded-2xl border px-4 py-3 ${
                        animate ? 'result-reveal' : ''
                      }`}
                      style={{
                        borderColor: isRight
                          ? 'color-mix(in srgb, var(--success) 45%, transparent)'
                          : 'color-mix(in srgb, var(--border) 75%, transparent)',
                        background: isRight
                          ? 'color-mix(in srgb, var(--success) 10%, var(--surface2))'
                          : 'var(--surface2)',
                        ...(animate ? { animationDelay: `${i * 0.05}s` } : {}),
                      }}
                    >
                      <span
                        className="rounded-xl px-2.5 py-1 text-xs font-extrabold"
                        style={
                          isRight
                            ? { background: 'var(--success)', color: '#ffffff' }
                            : { background: 'var(--accent-soft)', color: 'var(--on-soft)' }
                        }
                      >
                        {p.left}
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1 text-sm font-extrabold text-foreground sm:text-base">
                        {p.right}
                      </span>
                      {isRight && (
                        <span
                          className="ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold"
                          style={{
                            background: 'color-mix(in srgb, var(--success) 16%, transparent)',
                            color: 'var(--success)',
                          }}
                        >
                          <Check className="size-3.5 stroke-[3]" /> Matched
                        </span>
                      )}
                      {isWrong && (
                        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
                          <span>You picked:</span>
                          <span className="font-extrabold text-foreground">{myRight ?? 'none'}</span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()
      ) : isGeo ? (
        <div
          className="result-reveal-correct rounded-[22px] border p-4 shadow-2xs"
          style={{
            borderColor: 'color-mix(in srgb, var(--accent) 28%, transparent)',
            background: 'var(--surface2)',
          }}
        >
          <p className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-primary uppercase">
            <MapPin className="size-4" /> Winning Location
          </p>
          {results.geo ? (
            <MapReveal
              correct={results.geo}
              guess={myChosenPoint ?? undefined}
              guesses={mapGuesses}
              height={300}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Location revealed on the host screen.</p>
          )}
          <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-xs font-bold text-muted-foreground">
            <Check className="size-3.5 text-ok stroke-[3]" /> Correct spot
            {myChosenPoint ? (
              <>
                · <MapPin className="size-3.5 text-primary" /> Your pin
              </>
            ) : null}
            {mapGuesses?.length ? (
              <>
                · {mapGuesses.length} player{mapGuesses.length === 1 ? '' : 's'}
              </>
            ) : null}
          </p>
        </div>
      ) : isClosestTo ? (
        <div
          className="result-reveal-correct rounded-[22px] px-6 py-5 text-center"
          style={HERO_ACCENT_STYLE}
        >
          <p className="mb-1 text-xs font-extrabold tracking-wider opacity-85 uppercase">
            Exact Answer
          </p>
          <p className="text-4xl font-black tracking-tight tabular-nums sm:text-5xl">
            {results.correctAnswer}
          </p>
          <p className="mt-2 inline-flex rounded-full bg-white/20 px-3.5 py-1 text-xs font-bold backdrop-blur-xs">
            Range: {results.rangeMin} – {results.rangeMax}
          </p>
        </div>
      ) : isOpenText ? (
        <div
          className="result-reveal-correct rounded-[22px] px-6 py-5 text-center"
          style={HERO_ACCENT_STYLE}
        >
          <p className="mb-1 text-xs font-extrabold tracking-wider opacity-85 uppercase">
            Winning Answer
          </p>
          <p className="text-2xl font-black tracking-tight sm:text-3xl">
            {results.correctAnswer}
          </p>
        </div>
      ) : (
        <>
          {isSpaceZoom && results.geo && !results.imageUrl && (
            <div className="mb-4 h-52 w-full overflow-hidden rounded-2xl shadow-lg ring-1 ring-border/50 sm:h-64">
              <SpaceZoomViewer geo={results.geo} totalSec={1} timeLeft={0} revealed />
            </div>
          )}
          {isSpaceZoom && results.imageUrl && (
            <div className="mb-4 h-52 w-full overflow-hidden rounded-2xl shadow-lg ring-1 ring-border/50 sm:h-64">
              <ReverseSpaceZoomViewer
                imageUrl={results.imageUrl}
                geo={results.geo}
                totalSec={1}
                timeLeft={0}
                revealed
              />
            </div>
          )}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {results.options.map((opt, i) => {
              const isCorrect = isMultiSelect
                ? (results.correctIndices ?? []).includes(i)
                : i === results.correctIndex;
              const hasPlayerPicks =
                isMultiSelect
                  ? myChosenIndices !== undefined && myChosenIndices !== null && myChosenIndices.length > 0
                  : myChosenIndex !== undefined && myChosenIndex !== null;
              const myChoice =
                myChosenIndex !== undefined || myChosenIndices !== undefined
                  ? isMultiSelect
                    ? (myChosenIndices ?? []).includes(i)
                    : myChosenIndex === i
                  : false;
              const isMissed = isMultiSelect && hasPlayerPicks && isCorrect && !myChoice;
              const isGotIt = isCorrect && (!isMultiSelect || !hasPlayerPicks || myChoice);
              const isWrongPick = myChoice && !isCorrect && !isPoll;
              return (
                <div
                  key={optionLetter(i)}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3 transition-all ${
                    animate ? 'result-reveal' : ''
                  } ${
                    !isGotIt && !isMissed && !isWrongPick && !isPoll
                      ? 'border-border/50 bg-muted/40 text-muted-foreground opacity-60'
                      : 'text-foreground'
                  }`}
                  style={{
                    ...(isGotIt
                      ? {
                          borderColor: 'color-mix(in srgb, var(--success) 55%, transparent)',
                          background: 'color-mix(in srgb, var(--success) 12%, var(--surface2))',
                        }
                      : {}),
                    ...(isMissed
                      ? {
                          borderColor: 'color-mix(in srgb, var(--success) 38%, transparent)',
                          background: 'color-mix(in srgb, var(--success) 6%, var(--surface2))',
                        }
                      : {}),
                    ...(isWrongPick
                      ? {
                          borderColor: 'color-mix(in srgb, var(--border) 90%, transparent)',
                          background: 'var(--surface2)',
                        }
                      : {}),
                    ...(isPoll
                      ? {
                          borderColor: 'color-mix(in srgb, var(--accent) 30%, transparent)',
                          background: 'var(--surface2)',
                        }
                      : {}),
                    ...(animate ? { animationDelay: `${i * 0.05}s` } : {}),
                  }}
                >
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
                      isGotIt || isMissed
                        ? 'text-white'
                        : isWrongPick
                          ? 'bg-muted text-foreground'
                          : 'bg-background/70 text-muted-foreground'
                    }`}
                    style={
                      isGotIt
                        ? { background: 'var(--success)' }
                        : isMissed
                          ? {
                              background: 'color-mix(in srgb, var(--success) 75%, transparent)',
                            }
                          : undefined
                    }
                  >
                    <QuadGlyph index={i} size={17} />
                  </span>
                  <div
                    className={`min-w-0 flex-1 text-sm leading-snug sm:text-base ${
                      isGotIt || isMissed ? 'font-extrabold text-foreground' : 'font-semibold'
                    }`}
                  >
                    <OptionText value={opt} imgClassName="option-img-sm" />
                  </div>
                  {isGotIt && (
                    <span
                      className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold text-white"
                      style={{ background: 'var(--success)' }}
                    >
                      <Check className="size-3.5 stroke-[3]" />{' '}
                      {isMultiSelect && myChoice ? 'Nailed it!' : 'Correct'}
                    </span>
                  )}
                  {isMissed && (
                    <span
                      className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold"
                      style={{
                        background: 'color-mix(in srgb, var(--success) 15%, transparent)',
                        color: 'var(--success)',
                      }}
                    >
                      <Star className="size-3 fill-current" /> Also right
                    </span>
                  )}
                  {isWrongPick && (
                    <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
                      Your pick
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
      <QuestionExplanation explanation={results.explanation} />
    </>
  );
}
