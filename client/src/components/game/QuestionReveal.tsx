import { ArrowRight, Check, MapPin, Sparkles, Star, Trophy } from 'lucide-react';
import { type MapGuess, MapReveal } from '@/components/GeoMap';
import { QuadGlyph } from '@/components/game/QuadGlyph';
import { ReverseSpaceZoomViewer } from '@/components/game/ReverseSpaceZoomViewer';
import { SpaceZoomViewer } from '@/components/game/SpaceZoomViewer';
import { OptionText } from '@/components/OptionText';
import { QuestionExplanation } from '@/components/QuestionExplanation';
import { optionLetter } from '@/helpers';
import type { QuestionResults } from '@/types';

const THEME_TILE_STYLE = {
  background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
  color: 'var(--primary-foreground)',
  boxShadow:
    '0 10px 24px -10px color-mix(in srgb, var(--accent) 55%, transparent), inset 0 1px 0 rgba(255, 255, 255, 0.3)',
};

const SUCCESS_TILE_STYLE = {
  background:
    'linear-gradient(135deg, color-mix(in srgb, var(--success) 92%, #000) 0%, color-mix(in srgb, var(--success) 78%, var(--accent)) 100%)',
  color: '#ffffff',
  boxShadow:
    '0 12px 28px -10px color-mix(in srgb, var(--success) 55%, transparent), inset 0 1px 0 rgba(255, 255, 255, 0.32)',
};

const WARN_TILE_STYLE = {
  background:
    'linear-gradient(135deg, color-mix(in srgb, var(--warn) 92%, #000) 0%, color-mix(in srgb, var(--warn) 78%, var(--accent)) 100%)',
  color: '#ffffff',
  boxShadow:
    '0 10px 24px -10px color-mix(in srgb, var(--warn) 50%, transparent), inset 0 1px 0 rgba(255, 255, 255, 0.28)',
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
          className="result-reveal-correct rounded-[24px] p-5"
          style={THEME_TILE_STYLE}
        >
          <p className="mb-3 flex items-center gap-1.5 text-xs font-black tracking-wider opacity-85 uppercase">
            <Sparkles className="size-4" /> Winning Answers
          </p>
          <div className="flex flex-wrap gap-2">
            {(results.correctBlanks ?? []).map((ans, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: positional blanks
                key={i}
                className="inline-flex items-center gap-2 rounded-2xl bg-white/20 px-4 py-2 text-base font-black backdrop-blur-xs"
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
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black tracking-wider text-muted-foreground uppercase">
                  <Trophy className="size-4 text-primary" /> Winning Order
                </span>
                {hasMine && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold shadow-sm"
                    style={
                      isPerfect
                        ? { background: 'var(--success)', color: '#ffffff' }
                        : exactMatches > 0
                          ? { background: 'var(--warn)', color: '#ffffff' }
                          : { background: 'var(--accent)', color: 'var(--primary-foreground)' }
                    }
                  >
                    {isPerfect ? (
                      <>
                        <Check className="size-3.5 stroke-[3]" /> Perfect order!
                      </>
                    ) : exactMatches > 0 ? (
                      `So close! ${exactMatches}/${correctList.length} spot on`
                    ) : (
                      'Here’s the winning order!'
                    )}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-3">
                {correctList.map((item, i) => {
                  const myItem = hasMine ? myChosenOrder?.[i] : undefined;
                  const isSpotRight = hasMine && myItem === item;
                  const isSpotWrong = hasMine && myItem !== item;
                  const tileStyle = isSpotRight ? SUCCESS_TILE_STYLE : THEME_TILE_STYLE;
                  return (
                    <div
                      // biome-ignore lint/suspicious/noArrayIndexKey: positional order
                      key={i}
                      className={`flex flex-wrap items-center gap-3.5 rounded-[22px] px-4 py-3.5 transition-all ${
                        animate ? 'result-reveal' : ''
                      }`}
                      style={{
                        ...tileStyle,
                        ...(animate ? { animationDelay: `${i * 0.06}s` } : {}),
                      }}
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white/22 text-base font-black tabular-nums shadow-inner backdrop-blur-xs">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1 text-base leading-snug font-black tracking-tight sm:text-lg">
                        <OptionText value={item} imgClassName="option-img-sm" />
                      </div>
                      {isSpotRight && (
                        <span
                          className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface2)] px-3.5 py-1 text-xs font-extrabold shadow-sm"
                          style={{ color: 'var(--success)' }}
                        >
                          <Check className="size-3.5 stroke-[3]" /> Spot on!
                        </span>
                      )}
                      {isSpotWrong && myItem && (
                        <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--surface2)] px-3.5 py-1 text-xs font-extrabold text-foreground shadow-sm">
                          <span className="font-semibold text-muted-foreground">You put:</span>
                          <span>{myItem}</span>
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
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black tracking-wider text-muted-foreground uppercase">
                  <Trophy className="size-4 text-primary" /> Winning Pairs
                </span>
                {hasMine && (
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold shadow-sm"
                    style={
                      isPerfect
                        ? { background: 'var(--success)', color: '#ffffff' }
                        : matchedCount > 0
                          ? { background: 'var(--warn)', color: '#ffffff' }
                          : { background: 'var(--accent)', color: 'var(--primary-foreground)' }
                    }
                  >
                    {isPerfect
                      ? 'Perfect matches!'
                      : matchedCount > 0
                        ? `Nice! ${matchedCount}/${pairs.length} matched`
                        : 'Here are the winning matches!'}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-3">
                {pairs.map((p, i) => {
                  const myRight = hasMine ? myChosenPairs?.[i]?.right : undefined;
                  const isRight = hasMine && myRight === p.right;
                  const isWrong = hasMine && myRight !== p.right;
                  const tileStyle = isRight ? SUCCESS_TILE_STYLE : THEME_TILE_STYLE;
                  return (
                    <div
                      // biome-ignore lint/suspicious/noArrayIndexKey: left items may repeat text
                      key={`pair-${i}`}
                      className={`flex flex-wrap items-center gap-3 rounded-[22px] px-4 py-3.5 ${
                        animate ? 'result-reveal' : ''
                      }`}
                      style={{
                        ...tileStyle,
                        ...(animate ? { animationDelay: `${i * 0.06}s` } : {}),
                      }}
                    >
                      <span className="rounded-xl bg-white/22 px-3 py-1.5 text-xs font-black backdrop-blur-xs sm:text-sm">
                        {p.left}
                      </span>
                      <ArrowRight className="size-4 shrink-0 opacity-85" />
                      <span className="min-w-0 flex-1 text-base font-black">{p.right}</span>
                      {isRight && (
                        <span
                          className="ml-auto inline-flex items-center gap-1 rounded-full bg-[var(--surface2)] px-3.5 py-1 text-xs font-extrabold shadow-sm"
                          style={{ color: 'var(--success)' }}
                        >
                          <Check className="size-3.5 stroke-[3]" /> Matched!
                        </span>
                      )}
                      {isWrong && (
                        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[var(--surface2)] px-3.5 py-1 text-xs font-extrabold text-foreground shadow-sm">
                          <span className="font-semibold text-muted-foreground">You picked:</span>
                          <span>{myRight ?? 'none'}</span>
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
          className="result-reveal-correct rounded-[24px] border p-4 shadow-sm"
          style={{
            borderColor: 'color-mix(in srgb, var(--accent) 35%, transparent)',
            background: 'color-mix(in srgb, var(--accent) 8%, transparent)',
          }}
        >
          <p className="mb-2.5 flex items-center gap-1.5 text-xs font-black tracking-wider text-primary uppercase">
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
                · <MapPin className="size-3.5 text-warn" /> Your pin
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
          className="result-reveal-correct rounded-[24px] px-6 py-5 text-center"
          style={THEME_TILE_STYLE}
        >
          <p className="mb-1 text-xs font-black tracking-wider opacity-85 uppercase">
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
          className="result-reveal-correct rounded-[24px] px-6 py-5 text-center"
          style={THEME_TILE_STYLE}
        >
          <p className="mb-1 text-xs font-black tracking-wider opacity-85 uppercase">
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                  className={`flex items-center gap-3 rounded-[22px] px-4 py-3.5 transition-all ${
                    animate ? 'result-reveal' : ''
                  } ${
                    isGotIt || isWrongPick || isPoll
                      ? ''
                      : isMissed
                        ? 'border-2 text-foreground shadow-xs'
                        : 'border border-border/50 bg-muted/45 text-muted-foreground opacity-55'
                  }`}
                  style={{
                    ...(isGotIt ? SUCCESS_TILE_STYLE : {}),
                    ...(isMissed
                      ? {
                          borderColor: 'color-mix(in srgb, var(--success) 65%, transparent)',
                          background: 'color-mix(in srgb, var(--success) 13%, transparent)',
                        }
                      : {}),
                    ...(isWrongPick ? WARN_TILE_STYLE : {}),
                    ...(isPoll ? THEME_TILE_STYLE : {}),
                    ...(animate ? { animationDelay: `${i * 0.06}s` } : {}),
                  }}
                >
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${
                      isGotIt || isWrongPick || isPoll
                        ? 'bg-white/22 shadow-inner backdrop-blur-xs'
                        : isMissed
                          ? 'text-white shadow-xs'
                          : 'bg-background/70 text-muted-foreground'
                    }`}
                    style={isMissed ? { background: 'var(--success)' } : undefined}
                  >
                    <QuadGlyph index={i} size={18} />
                  </span>
                  <div
                    className={`min-w-0 flex-1 text-sm leading-snug sm:text-base ${
                      isGotIt || isWrongPick || isPoll
                        ? 'font-black'
                        : isMissed
                          ? 'font-extrabold text-foreground'
                          : 'font-semibold'
                    }`}
                  >
                    <OptionText value={opt} imgClassName="option-img-sm" />
                  </div>
                  {isGotIt && (
                    <span
                      className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface2)] px-3 py-1 text-xs font-extrabold shadow-sm"
                      style={{ color: 'var(--success)' }}
                    >
                      <Check className="size-3.5 stroke-[3]" />{' '}
                      {isMultiSelect && myChoice ? 'Nailed it!' : 'Correct'}
                    </span>
                  )}
                  {isMissed && (
                    <span
                      className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold text-white shadow-xs"
                      style={{
                        background: 'color-mix(in srgb, var(--success) 90%, #000)',
                      }}
                    >
                      <Star className="size-3 fill-current" /> Also right
                    </span>
                  )}
                  {isWrongPick && (
                    <span
                      className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--surface2)] px-3 py-1 text-xs font-extrabold shadow-sm"
                      style={{ color: 'var(--warn)' }}
                    >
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
