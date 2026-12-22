import {
  ArrowRight,
  Check,
  GripVertical,
  Minus,
  Plus,
  Presentation,
  SkipForward,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { type LatLng, MapPicker } from '@/components/GeoMap';
import { QuadOptionGrid } from '@/components/game/QuadOptionGrid';
import { QuestionReadingCard } from '@/components/game/QuestionReadingCard';
import { ReverseSpaceZoomViewer } from '@/components/game/ReverseSpaceZoomViewer';
import { SpaceZoomViewer } from '@/components/game/SpaceZoomViewer';
import { TimerBar } from '@/components/game/TimerBar';
import { IntegerInput } from '@/components/Input';
import { OptionText } from '@/components/OptionText';
import { QuestionImage } from '@/components/QuestionImage';
import { QuestionMedia } from '@/components/QuestionMedia';
import { QuestionText } from '@/components/QuestionText';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { countBlanks, hasQuestionImage, quadColor } from '@/helpers';
import { arrayMove, usePointerReorder } from '@/hooks/usePointerReorder';
import { cn } from '@/lib/utils';
import type { QuestionPayload } from '@/types';

interface Props {
  question: QuestionPayload;
  /** Presentation mode: media lives on the big screen, this phone only answers. */
  controller?: boolean;
  showQuestionText?: boolean;
  timeLeft: number;
  /** Reading phase: show the question alone; choices + timer come after. */
  reading?: boolean;
  readLeft?: number;
  selectedIndex: number | null;
  selectedIndices: number[];
  multiSelectSubmitted: boolean;
  openTextInput: string;
  openTextSubmitted: boolean;
  closestValue: number;
  closestSubmitted: boolean;
  eliminatedIndices: number[];
  answeredCount: number;
  totalPlayers: number;
  jokersEnabled: { pass: boolean; fiftyFifty: boolean };
  jokersUsed: { pass: boolean; fiftyFifty: boolean };
  onAnswer: (index: number) => void;
  onToggleMultiSelect: (index: number) => void;
  onMultiSelectSubmit: () => void;
  onOpenTextChange: (value: string) => void;
  onOpenTextSubmit: () => void;
  onClosestChange: (value: number) => void;
  onClosestSubmit: () => void;
  onPassJoker: () => void;
  onFiftyFiftyJoker: () => void;
  onFillSubmit: (answers: string[]) => void;
  onOrderSubmit: (order: number[]) => void;
  onGeoSubmit: (lat: number, lng: number) => void;
  onMatchingSubmit: (links: Array<number | null>) => void;
}

export function QuestionScreen({
  question,
  controller = false,
  showQuestionText = true,
  timeLeft,
  reading = false,
  readLeft = 0,
  selectedIndex,
  selectedIndices,
  multiSelectSubmitted,
  openTextInput,
  openTextSubmitted,
  closestValue,
  closestSubmitted,
  eliminatedIndices,
  answeredCount,
  totalPlayers,
  jokersEnabled,
  jokersUsed,
  onAnswer,
  onToggleMultiSelect,
  onMultiSelectSubmit,
  onOpenTextChange,
  onOpenTextSubmit,
  onClosestChange,
  onClosestSubmit,
  onPassJoker,
  onFiftyFiftyJoker,
  onFillSubmit,
  onOrderSubmit,
  onGeoSubmit,
  onMatchingSubmit,
}: Props) {
  const isTrueFalse = question.questionType === 'true_false';
  const isOpenText = question.questionType === 'open_text';
  const isClosestTo = question.questionType === 'closest_to';
  const isMultiSelect = question.questionType === 'multi_select';
  const isMultipleChoice =
    question.questionType === 'multiple_choice' || question.questionType === 'space_zoom';
  const isSpaceZoom = question.questionType === 'space_zoom' && !!question.geo && !question.imageUrl;
  const isReverseSpaceZoom = question.questionType === 'space_zoom' && !!question.imageUrl;
  const isFillBlank = question.questionType === 'fill_blank';
  const isOrdering = question.questionType === 'ordering';
  const isGeo = question.questionType === 'geo';
  const isMatching = question.questionType === 'matching';
  const isPoll = question.questionType === 'poll';
  const rangeMin = question.rangeMin ?? 0;
  const rangeMax = question.rangeMax ?? 100;

  // Ephemeral answer state for the newer types. Lazy-initialised from the
  // question (this component remounts per question), then reset below if the
  // same instance ever receives a new questionId.
  const blankCount = question.blankCount ?? countBlanks(question.text);
  const [fillValues, setFillValues] = useState<string[]>(() =>
    Array.from({ length: blankCount }, () => ''),
  );
  const [order, setOrder] = useState<number[]>(() => question.options.map((_, i) => i));
  const [localSubmitted, setLocalSubmitted] = useState(false);
  const [pinPoint, setPinPoint] = useState<LatLng | null>(null);
  const [closestInputIsInteger, setClosestInputIsInteger] = useState(() =>
    Number.isInteger(closestValue),
  );
  const [rightOrder, setRightOrder] = useState<number[]>(() =>
    (question.rightOptions ?? []).map((_, i) => i),
  );
  const reorder = usePointerReorder(
    (from, to) => setOrder((prev) => arrayMove(prev, from, to)),
    localSubmitted || !isOrdering,
  );
  const matchReorder = usePointerReorder(
    (from, to) =>
      setRightOrder((prev) => {
        if (from === to) return prev;
        const next = [...prev];
        [next[from], next[to]] = [next[to], next[from]];
        return next;
      }),
    localSubmitted || !isMatching,
  );

  // Reset ephemeral answer state when a new question arrives — the React
  // "reset state on prop change" pattern (runs during render, no effect needed).
  const [renderedFor, setRenderedFor] = useState(question.questionId);
  if (renderedFor !== question.questionId) {
    setRenderedFor(question.questionId);
    setFillValues(Array.from({ length: blankCount }, () => ''));
    setOrder(question.options.map((_, i) => i));
    setLocalSubmitted(false);
    setPinPoint(null);
    setClosestInputIsInteger(Number.isInteger(closestValue));
    setRightOrder((question.rightOptions ?? []).map((_, i) => i));
  }

  const hasAnswered =
    selectedIndex !== null ||
    openTextSubmitted ||
    multiSelectSubmitted ||
    closestSubmitted ||
    localSubmitted;
  // Presentation mode: the big screen plays audio/video, but the phone still shows
  // the question and its image so players can read along.
  const showImage = hasQuestionImage(question.imageUrl);
  const revealMode = question.questionType === 'geo' ? undefined : question.imageReveal;
  const revealDuration = Math.max(1, question.imageRevealSec ?? question.timeSec);
  const revealElapsed = Math.max(0, question.timeSec - timeLeft);
  const revealProgress = reading ? 0 : Math.max(0, Math.min(1, revealElapsed / revealDuration));
  const controllerMedia = controller && !!question.mediaType;

  function submitFill() {
    if (localSubmitted) return;
    setLocalSubmitted(true);
    onFillSubmit(fillValues);
  }

  function submitOrder() {
    if (localSubmitted) return;
    setLocalSubmitted(true);
    onOrderSubmit(order);
  }

  function submitGeo() {
    if (localSubmitted || !pinPoint) return;
    setLocalSubmitted(true);
    onGeoSubmit(pinPoint.lat, pinPoint.lng);
  }

  // Auto-submit the player's latest placed pin right before the timer expires so
  // nobody gets 0 points on mobile just because they didn't hit Submit in time.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally submits once when timer hits <= 1
  useEffect(() => {
    if (!isGeo || reading || localSubmitted || !pinPoint) return;
    if (timeLeft <= 1 && timeLeft >= 0 && question.timeSec > 2) {
      setLocalSubmitted(true);
      onGeoSubmit(pinPoint.lat, pinPoint.lng);
    }
  }, [isGeo, reading, localSubmitted, pinPoint, timeLeft, question.timeSec]);

  function submitMatching() {
    if (localSubmitted) return;
    setLocalSubmitted(true);
    // Row i on the left pairs with rightOrder[i] (the right-column slot dragged beside it).
    const paired: Array<number | null> = question.options.map((_, i) => rightOrder[i] ?? null);
    onMatchingSubmit(paired);
  }

  if (reading) {
    return (
      <QuestionReadingCard question={question} readLeft={readLeft} hideText={!showQuestionText} />
    );
  }

  // Choice questions get a no-scroll layout: question, then image (shrinks to fit), then
  // the choices pinned at the bottom. Videos keep the regular layout (fixed 16:9 player).
  const isChoice = isTrueFalse || isMultipleChoice || isMultiSelect || isPoll;
  if (isChoice && question.mediaType !== 'video') {
    // No image/media: the question takes the free space instead of a blank gap.
    const hasVisual =
      isSpaceZoom || isReverseSpaceZoom || (question.mediaType ? !controller : showImage);
    const hint = isMultiSelect
      ? 'Select all correct answers'
      : isPoll
        ? 'Poll: no right answer, just vote'
        : null;
    return (
      <div className={cn('q-compact mx-auto max-w-[920px]', !hasVisual && 'q-compact--solo')}>
        {/* Sleek floating mobile HUD pill */}
        <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-border/60 bg-[var(--surface2)]/90 px-3.5 py-2 shadow-[0_6px_22px_-8px_rgba(15,23,42,0.12)] backdrop-blur-md">
          <span className="inline-flex shrink-0 items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-secondary-foreground tabular-nums">
            Q{question.questionIndex + 1}/{question.totalQuestions}
          </span>
          <TimerBar
            timeLeft={timeLeft}
            totalSec={question.timeSec}
            untimed={question.untimed}
            className="flex-1 gap-3"
          />
        </div>

        {controllerMedia && (
          <p className="inline-flex shrink-0 items-center justify-center gap-1.5 self-center rounded-full bg-secondary/75 px-3.5 py-1 text-xs font-bold text-secondary-foreground">
            <Presentation className="size-4" /> Listen / watch on the big screen
          </p>
        )}

        {/* When text-only, center a sleek full-width hero card aligned with the HUD & answer grid */}
        {!hasVisual ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 py-2">
            {showQuestionText && (
              <div className="q-compact-text q-compact-text--solo relative w-full overflow-hidden rounded-[26px] border border-border/60 bg-[var(--surface2)]/95 px-5 py-6 shadow-[0_18px_48px_-16px_rgba(15,23,42,0.16)] backdrop-blur-xl sm:px-8 sm:py-8">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary/70 via-brand to-primary/70 opacity-85"
                />
                <QuestionText text={question.text} />
              </div>
            )}
            {hint && (
              <p className="rounded-full bg-muted/80 px-3.5 py-1 text-xs font-semibold text-muted-foreground">
                {hint}
              </p>
            )}
          </div>
        ) : (
          <>
            {showQuestionText && (
              <div className="q-compact-text rounded-2xl border border-border/60 bg-[var(--surface2)]/92 px-4 py-2.5 shadow-[0_8px_24px_-10px_rgba(15,23,42,0.12)] backdrop-blur-md sm:px-6 sm:py-3.5">
                <QuestionText text={question.text} />
              </div>
            )}
            {hint && (
              <p className="shrink-0 text-center text-xs font-semibold text-muted-foreground">
                {hint}
              </p>
            )}
            <div className="q-compact-media">
              {isSpaceZoom && question.geo ? (
                <SpaceZoomViewer
                  geo={question.geo}
                  totalSec={question.timeSec}
                  timeLeft={timeLeft}
                  reading={reading}
                  mode={question.spaceZoomMode}
                  className="h-full min-h-[180px] w-full"
                />
              ) : isReverseSpaceZoom && question.imageUrl ? (
                <ReverseSpaceZoomViewer
                  imageUrl={question.imageUrl}
                  geo={question.geo}
                  totalSec={question.timeSec}
                  timeLeft={timeLeft}
                  reading={reading}
                  mode={question.spaceZoomMode}
                  className="h-full min-h-[180px] w-full"
                />
              ) : question.mediaType ? (
                <QuestionMedia url={question.mediaUrl} kind={question.mediaType} />
              ) : (
                <QuestionImage
                  src={question.imageUrl}
                  className="q-compact-img"
                  reveal={revealMode}
                  progress={revealProgress}
                  gridSize={question.imageRevealTiles}
                  intensity={question.imageRevealIntensity}
                  seed={question.questionId}
                />
              )}
            </div>
          </>
        )}

        {(jokersEnabled.pass || jokersEnabled.fiftyFifty) && !hasAnswered && !isPoll && (
          <div className="flex shrink-0 justify-end gap-2">
            {jokersEnabled.pass && (
              <Button
                type="button"
                variant="warning"
                size="sm"
                disabled={jokersUsed.pass}
                title={
                  jokersUsed.pass
                    ? 'Pass already used'
                    : 'Skip this question and receive the base score'
                }
                onClick={onPassJoker}
              >
                <span className="inline-flex items-center gap-1.5">
                  {jokersUsed.pass ? (
                    <Check className="size-4" />
                  ) : (
                    <SkipForward className="size-4" />
                  )}{' '}
                  Pass
                </span>
              </Button>
            )}
            {jokersEnabled.fiftyFifty && isMultipleChoice && (
              <Button
                type="button"
                variant="warning"
                size="sm"
                disabled={jokersUsed.fiftyFifty}
                title={jokersUsed.fiftyFifty ? '50/50 already used' : 'Eliminate 2 wrong answers'}
                onClick={onFiftyFiftyJoker}
              >
                <span className="inline-flex items-center gap-1.5">
                  {jokersUsed.fiftyFifty && <Check className="size-4" />} 50/50
                </span>
              </Button>
            )}
          </div>
        )}

        {isTrueFalse ? (
          <QuadOptionGrid
            options={['True', 'False']}
            selectedIndex={selectedIndex}
            colorFor={(i) => (i === 0 ? '#1f9d57' : '#e2455a')}
            badgeFor={(i) => (i === 0 ? <Check className="size-5" /> : <X className="size-5" />)}
            optionClassName="justify-center"
            labelClassName="flex-none"
            onSelect={onAnswer}
          />
        ) : isMultiSelect ? (
          <>
            <QuadOptionGrid
              options={question.options}
              selectedIndices={selectedIndices}
              selectedBadge={<Check className="size-5" />}
              disabled={multiSelectSubmitted}
              onSelect={onToggleMultiSelect}
            />
            <Button
              type="button"
              variant="default"
              size="lg"
              className="w-full shrink-0"
              onClick={onMultiSelectSubmit}
              disabled={multiSelectSubmitted || selectedIndices.length === 0}
            >
              {multiSelectSubmitted ? (
                'Submitted!'
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  Submit {selectedIndices.length > 0 ? `(${selectedIndices.length} selected)` : ''}
                  <ArrowRight className="size-4" />
                </span>
              )}
            </Button>
          </>
        ) : (
          <QuadOptionGrid
            options={question.options}
            selectedIndex={selectedIndex}
            eliminatedIndices={eliminatedIndices}
            onSelect={onAnswer}
          />
        )}
      </div>
    );
  }

  // Non-choice & video questions: compact, silky zero-scroll mobile app layout!
  return (
    <div className="q-compact mx-auto max-w-[920px]">
      {/* Compact floating HUD pill */}
      <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-border/60 bg-[var(--surface2)]/90 px-3.5 py-2 shadow-[0_6px_22px_-8px_rgba(15,23,42,0.12)] backdrop-blur-md">
        <span className="inline-flex shrink-0 items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-secondary-foreground tabular-nums">
          Q{question.questionIndex + 1}/{question.totalQuestions}
        </span>
        <TimerBar
          timeLeft={timeLeft}
          totalSec={question.timeSec}
          untimed={question.untimed}
          className="flex-1 gap-3"
        />
        {totalPlayers > 0 && (
          <span className="hidden shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground tabular-nums sm:inline-flex">
            {answeredCount}/{totalPlayers}
          </span>
        )}
      </div>

      {/* Scrollable middle stage only if content truly overflows very small screens */}
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pb-1">
        {showQuestionText && (
          <div className="q-compact-text shrink-0 rounded-2xl border border-border/60 bg-[var(--surface2)]/92 px-4 py-2.5 shadow-[0_8px_24px_-10px_rgba(15,23,42,0.12)] backdrop-blur-md sm:px-6 sm:py-3.5">
            <QuestionText text={question.text} />
            {isClosestTo && (
              <p className="mt-1 text-xs font-semibold text-muted-foreground">
                Pick the closest number ({rangeMin}–{rangeMax})
              </p>
            )}
            {isPoll && (
              <p className="mt-1 text-xs font-semibold text-muted-foreground">
                Poll: no right answer, just vote
              </p>
            )}
            {isMultiSelect && (
              <p className="mt-1 text-xs font-semibold text-muted-foreground">
                Select all correct answers
              </p>
            )}
          </div>
        )}

        {controllerMedia ? (
          <p className="inline-flex shrink-0 items-center justify-center gap-1.5 self-center rounded-full bg-secondary/75 px-3.5 py-1 text-xs font-bold text-secondary-foreground">
            <Presentation className="size-4" /> Listen / watch on the big screen
          </p>
        ) : question.mediaType ? (
          <QuestionMedia url={question.mediaUrl} kind={question.mediaType} className="shrink-0" />
        ) : (
          showImage && (
            <div className="flex max-h-[24dvh] shrink-0 items-center justify-center overflow-hidden rounded-2xl">
              <QuestionImage
                src={question.imageUrl}
                className="max-h-[24dvh] w-auto rounded-2xl object-contain"
                reveal={revealMode}
                progress={revealProgress}
                gridSize={question.imageRevealTiles}
                intensity={question.imageRevealIntensity}
                seed={question.questionId}
              />
            </div>
          )
        )}

        {/* Joker buttons */}
        {(jokersEnabled.pass || jokersEnabled.fiftyFifty) && !hasAnswered && !isPoll && (
          <div className="flex shrink-0 justify-end gap-2">
            {jokersEnabled.pass && (
              <Button
                type="button"
                variant="warning"
                size="sm"
                disabled={jokersUsed.pass}
                title={
                  jokersUsed.pass
                    ? 'Pass already used'
                    : 'Skip this question and receive the base score'
                }
                onClick={onPassJoker}
              >
                <span className="inline-flex items-center gap-1.5">
                  {jokersUsed.pass ? (
                    <Check className="size-4" />
                  ) : (
                    <SkipForward className="size-4" />
                  )}{' '}
                  Pass
                </span>
              </Button>
            )}
            {jokersEnabled.fiftyFifty && isMultipleChoice && (
              <Button
                type="button"
                variant="warning"
                size="sm"
                disabled={jokersUsed.fiftyFifty}
                title={jokersUsed.fiftyFifty ? '50/50 already used' : 'Eliminate 2 wrong answers'}
                onClick={onFiftyFiftyJoker}
              >
                <span className="inline-flex items-center gap-1.5">
                  {jokersUsed.fiftyFifty && <Check className="size-4" />} 50/50
                </span>
              </Button>
            )}
          </div>
        )}

        {isTrueFalse ? (
          <QuadOptionGrid
            className="p-5"
            options={['True', 'False']}
            selectedIndex={selectedIndex}
            colorFor={(i) => (i === 0 ? '#1f9d57' : '#e2455a')}
            badgeFor={(i) => (i === 0 ? <Check className="size-5" /> : <X className="size-5" />)}
            optionClassName="justify-center"
            labelClassName="flex-none"
            onSelect={onAnswer}
          />
        ) : isClosestTo ? (
          <div className="my-auto w-full">
            <div className="option-stagger rounded-3xl border border-border/60 bg-[var(--surface2)]/95 p-4 shadow-[0_14px_36px_-14px_rgba(15,23,42,0.14)] backdrop-blur-md sm:p-6">
              {(() => {
                const outOfRange =
                  !closestInputIsInteger ||
                  !Number.isInteger(closestValue) ||
                  closestValue < rangeMin ||
                  closestValue > rangeMax;
                return (
                  <>
                    <label
                      htmlFor="closest-answer"
                      className="mb-2 block text-sm font-medium text-muted-foreground"
                    >
                      Your answer — whole number between {rangeMin} and {rangeMax}
                    </label>
                    <div className="mb-3 flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-lg"
                        aria-label="Decrease answer"
                        disabled={closestSubmitted || closestValue <= rangeMin}
                        onClick={() =>
                          onClosestChange(
                            Math.max(
                              rangeMin,
                              (Number.isInteger(closestValue) ? closestValue : rangeMin) - 1,
                            ),
                          )
                        }
                        className="shrink-0 rounded-xl border-solid"
                      >
                        <Minus className="size-5" />
                      </Button>
                      <div className="min-w-0 flex-1">
                        <IntegerInput
                          id="closest-answer"
                          min={rangeMin}
                          max={rangeMax}
                          value={closestValue}
                          randomOnInvalid
                          disabled={closestSubmitted}
                          aria-invalid={outOfRange}
                          onValueChange={onClosestChange}
                          onValidityChange={setClosestInputIsInteger}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !closestSubmitted && !outOfRange) {
                              onClosestSubmit();
                            }
                          }}
                          noMargin
                          className="h-11 text-center font-mono text-xl font-bold"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-lg"
                        aria-label="Increase answer"
                        disabled={closestSubmitted || closestValue >= rangeMax}
                        onClick={() =>
                          onClosestChange(
                            Math.min(
                              rangeMax,
                              (Number.isInteger(closestValue) ? closestValue : rangeMin) + 1,
                            ),
                          )
                        }
                        className="shrink-0 rounded-xl border-solid"
                      >
                        <Plus className="size-5" />
                      </Button>
                    </div>
                    <div className="mb-3">
                      <input
                        type="range"
                        min={rangeMin}
                        max={rangeMax}
                        step={1}
                        disabled={closestSubmitted}
                        value={
                          Number.isInteger(closestValue)
                            ? Math.min(rangeMax, Math.max(rangeMin, closestValue))
                            : Math.round((rangeMin + rangeMax) / 2)
                        }
                        onChange={(e) => {
                          setClosestInputIsInteger(true);
                          onClosestChange(Number(e.target.value));
                        }}
                        aria-label="Slide to choose number"
                        className="h-2.5 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-primary disabled:cursor-default disabled:opacity-50"
                      />
                      <div className="mt-1 flex justify-between font-mono text-xs text-muted-foreground tabular-nums">
                        <span>{rangeMin}</span>
                        <span>{rangeMax}</span>
                      </div>
                    </div>
                    {outOfRange && (
                      <p className="mb-3 text-sm text-destructive">
                        Enter a whole number from {rangeMin} to {rangeMax}.
                      </p>
                    )}
                    <Button
                      type="button"
                      variant="default"
                      size="lg"
                      className="w-full"
                      onClick={onClosestSubmit}
                      disabled={closestSubmitted || outOfRange}
                    >
                      {closestSubmitted ? (
                        'Submitted!'
                      ) : (
                        <span className="inline-flex items-center gap-1.5">
                          Submit Answer <ArrowRight className="size-4" />
                        </span>
                      )}
                    </Button>
                  </>
                );
              })()}
            </div>
          </div>
        ) : isOpenText ? (
          <div className="my-auto w-full">
            <div className="option-stagger rounded-3xl border border-border/60 bg-[var(--surface2)]/95 p-4 shadow-[0_14px_36px_-14px_rgba(15,23,42,0.14)] backdrop-blur-md sm:p-6">
              <label
                htmlFor="open-text-answer"
                style={{
                  display: 'block',
                  color: 'var(--text2)',
                  fontSize: '0.85rem',
                  marginBottom: 10,
                  fontWeight: 500,
                }}
              >
                Your answer
              </label>
              <Input
                id="open-text-answer"
                type="text"
                value={openTextInput}
                onChange={(e) => onOpenTextChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !openTextSubmitted && onOpenTextSubmit()}
                disabled={openTextSubmitted}
                placeholder="Type your answer…"
                className="mb-3 text-lg"
              />
              <Button
                type="button"
                variant="default"
                size="lg"
                className="w-full"
                onClick={onOpenTextSubmit}
                disabled={openTextSubmitted || !openTextInput.trim()}
              >
                {openTextSubmitted ? (
                  'Submitted!'
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    Submit Answer <ArrowRight className="size-4" />
                  </span>
                )}
              </Button>
            </div>
          </div>
        ) : isMultiSelect ? (
          <div className="p-5">
            <QuadOptionGrid
              options={question.options}
              selectedIndices={selectedIndices}
              selectedBadge={<Check className="size-5" />}
              disabled={multiSelectSubmitted}
              onSelect={onToggleMultiSelect}
            />
            <Button
              type="button"
              variant="default"
              size="lg"
              className="mt-4 w-full"
              onClick={onMultiSelectSubmit}
              disabled={multiSelectSubmitted || selectedIndices.length === 0}
            >
              {multiSelectSubmitted ? (
                'Submitted!'
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  Submit {selectedIndices.length > 0 ? `(${selectedIndices.length} selected)` : ''}
                  <ArrowRight className="size-4" />
                </span>
              )}
            </Button>
          </div>
        ) : isFillBlank ? (
          <div className="my-auto w-full">
            <div className="option-stagger rounded-3xl border border-border/60 bg-[var(--surface2)]/95 p-4 shadow-[0_14px_36px_-14px_rgba(15,23,42,0.14)] backdrop-blur-md sm:p-6">
              <p className="text-[1.05rem] leading-loose">
                {question.text.split(/_{3,}/).map((frag, fi) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: fragments are positional
                  <span key={fi}>
                    {frag}
                    {fi < blankCount && (
                      <input
                        type="text"
                        value={fillValues[fi] ?? ''}
                        disabled={localSubmitted}
                        onChange={(e) =>
                          setFillValues((v) => {
                            const n = [...v];
                            n[fi] = e.target.value;
                            return n;
                          })
                        }
                        onKeyDown={(e) => e.key === 'Enter' && submitFill()}
                        placeholder={`#${fi + 1}`}
                        className="mx-1 inline-block w-[120px] rounded-md border border-border bg-background px-2 py-1 text-center align-middle text-base"
                      />
                    )}
                  </span>
                ))}
              </p>
              <Button
                type="button"
                variant="default"
                size="lg"
                className="mt-4 w-full"
                onClick={submitFill}
                disabled={localSubmitted || fillValues.slice(0, blankCount).some((v) => !v.trim())}
              >
                {localSubmitted ? (
                  'Submitted!'
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    Submit Answer <ArrowRight className="size-4" />
                  </span>
                )}
              </Button>
            </div>
          </div>
        ) : isOrdering ? (
          <div className="flex flex-1 flex-col justify-center gap-2.5">
            <p className="text-center text-xs font-semibold text-muted-foreground">
              Drag to arrange items in the right order
            </p>
            <div
              className={cn(
                'flex flex-col gap-2',
                reorder.dragPos !== null && 'touch-none select-none',
              )}
              {...reorder.listProps}
            >
              {order.map((optIdx, pos) => (
                <div
                  key={optIdx}
                  style={reorder.dragStyle(pos)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-2xl border bg-[var(--surface2)]/95 px-3 py-2.5 shadow-xs',
                    reorder.dragPos === pos
                      ? 'scale-[1.02] cursor-grabbing border-primary shadow-2xl ring-2 ring-primary'
                      : 'border-border/70 transition-transform',
                    reorder.dragPos !== null && reorder.dragPos !== pos && 'opacity-60',
                  )}
                >
                  <button
                    type="button"
                    aria-label="Reorder — drag or use arrow keys"
                    disabled={localSubmitted}
                    {...reorder.handleProps(pos)}
                    className="flex shrink-0 cursor-grab touch-none items-center text-muted-foreground active:cursor-grabbing disabled:cursor-default disabled:opacity-40"
                  >
                    <GripVertical className="size-5" />
                  </button>
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[0.8rem] font-extrabold text-white"
                    style={{ background: quadColor(pos) }}
                  >
                    {pos + 1}
                  </span>
                  <span className="flex-1">
                    <OptionText value={question.options[optIdx]} imgClassName="option-img-sm" />
                  </span>
                </div>
              ))}
            </div>
            <Button
              type="button"
              variant="default"
              size="lg"
              className="mt-4 w-full"
              onClick={submitOrder}
              disabled={localSubmitted}
            >
              {localSubmitted ? (
                'Submitted!'
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  Submit Order <ArrowRight className="size-4" />
                </span>
              )}
            </Button>
          </div>
        ) : isGeo ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2">
            <p className="shrink-0 text-center text-xs font-semibold text-muted-foreground">
              {localSubmitted
                ? 'Location locked in!'
                : pinPoint
                  ? 'Tap ✓ to lock in — or move your pin (auto-submits at 0s)'
                  : 'Tap the map to drop your pin'}
            </p>
            <div className="relative min-h-[240px] flex-1 overflow-hidden rounded-2xl border border-border/60 shadow-md">
              <MapPicker
                value={pinPoint}
                onChange={localSubmitted ? () => {} : setPinPoint}
                height="100%"
              />
              {/* Floating confirm check button (bottom-right, above Leaflet layers) */}
              <button
                type="button"
                onClick={submitGeo}
                disabled={localSubmitted || !pinPoint}
                aria-label={
                  localSubmitted
                    ? 'Location submitted'
                    : pinPoint
                      ? 'Confirm and lock in location'
                      : 'Place a pin first'
                }
                title={
                  localSubmitted
                    ? 'Location locked in'
                    : pinPoint
                      ? 'Lock in this location'
                      : 'Tap the map to place a pin'
                }
                className={cn(
                  'absolute right-3 bottom-3 z-[1000] flex size-14 cursor-pointer items-center justify-center rounded-full shadow-xl transition-all duration-150 focus:outline-none',
                  localSubmitted
                    ? 'cursor-default bg-emerald-700 text-white ring-4 ring-white/80 opacity-95'
                    : pinPoint
                      ? 'bg-emerald-500 text-white ring-4 ring-white/90 hover:scale-105 hover:bg-emerald-600 active:scale-95'
                      : 'cursor-not-allowed bg-black/45 text-white/60 ring-2 ring-white/40 backdrop-blur-xs',
                )}
              >
                <Check className="size-7 stroke-[2.75]" />
              </button>
            </div>
          </div>
        ) : isMatching ? (
          <div className="flex flex-1 flex-col justify-center gap-2.5">
            <p className="text-center text-xs font-semibold text-muted-foreground">
              Drag the right column to match each item on the left
            </p>
            <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-2">
              {/* Fixed Left Column */}
              <div className="flex flex-col gap-2">
                {question.options.map((left, i) => (
                  <div
                    // biome-ignore lint/suspicious/noArrayIndexKey: left items may repeat text
                    key={`left-${i}`}
                    className="flex h-[56px] items-center gap-2 rounded-2xl border px-2.5 py-1.5 text-left text-white shadow-xs sm:h-[64px]"
                    style={{ background: quadColor(i), borderColor: 'transparent' }}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/20 text-[0.75rem] font-extrabold text-white">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 text-xs leading-snug font-bold sm:text-sm">
                      <OptionText value={left} imgClassName="option-img-sm" />
                    </span>
                  </div>
                ))}
              </div>

              {/* Center Connectors */}
              <div className="flex flex-col gap-2" aria-hidden>
                {question.options.map((_, i) => (
                  <div
                    // biome-ignore lint/suspicious/noArrayIndexKey: connector aligns with fixed row i
                    key={`conn-${i}`}
                    className="flex h-[56px] items-center justify-center text-muted-foreground sm:h-[64px]"
                  >
                    <ArrowRight className="size-4 opacity-70" />
                  </div>
                ))}
              </div>

              {/* Draggable Right Column */}
              <div
                className={cn(
                  'flex flex-col gap-2',
                  matchReorder.dragPos !== null && 'touch-none select-none',
                )}
                {...matchReorder.listProps}
              >
                {rightOrder.map((slot, rowIdx) => {
                  const right = (question.rightOptions ?? [])[slot];
                  return (
                    <div
                      key={`right-${slot}`}
                      style={matchReorder.dragStyle(rowIdx)}
                      className={cn(
                        'flex h-[56px] items-center gap-2 rounded-2xl border border-border/70 bg-[var(--surface2)]/95 px-2.5 py-1.5 text-left shadow-xs transition-all sm:h-[64px]',
                        !localSubmitted && 'cursor-grab touch-none active:cursor-grabbing',
                        matchReorder.dragPos === rowIdx &&
                          'z-10 scale-[1.02] border-primary shadow-lg ring-2 ring-primary/30',
                      )}
                      {...(localSubmitted ? {} : matchReorder.handleProps(rowIdx))}
                    >
                      <span className="min-w-0 flex-1 text-xs leading-snug font-semibold sm:text-sm">
                        <OptionText value={right ?? ''} imgClassName="option-img-sm" />
                      </span>
                      {!localSubmitted && (
                        <GripVertical className="size-4 shrink-0 touch-none text-muted-foreground" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <Button
              type="button"
              variant="default"
              size="lg"
              className="mt-1 w-full shrink-0"
              onClick={submitMatching}
              disabled={localSubmitted}
            >
              {localSubmitted ? (
                'Submitted!'
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  Submit Matches <ArrowRight className="size-4" />
                </span>
              )}
            </Button>
          </div>
        ) : (
          <QuadOptionGrid
            options={question.options}
            selectedIndex={selectedIndex}
            eliminatedIndices={eliminatedIndices}
            onSelect={onAnswer}
          />
        )}
      </div>
    </div>
  );
}
