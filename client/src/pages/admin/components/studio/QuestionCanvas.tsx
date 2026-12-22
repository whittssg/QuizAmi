import { Check, GripVertical, ImageIcon, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MapPicker } from '@/components/GeoMap';
import { Input, IntegerInput, Textarea } from '@/components/Input';
import { MediaPicker } from '@/components/MediaPicker';
import { Button } from '@/components/ui/button';
import { countBlanks, isImageUrl, optionLetter, quadColor, quadIcon } from '@/helpers';
import { usePointerReorder } from '@/hooks/usePointerReorder';
import { cn } from '@/lib/utils';
import type { ImportQuestion } from '@/types';
import { MediaZone } from './MediaZone';
import { QuestionTextEditor } from './QuestionTextEditor';
import type { questionOps } from './questionOps';

interface Props {
  q: ImportQuestion;
  ops: ReturnType<typeof questionOps>;
  onChange: (field: keyof ImportQuestion, value: unknown) => void;
}

export function QuestionCanvas({ q, ops, onChange }: Props) {
  const { type } = ops;

  // closest_to range defaults are owned by normalizeQuestion/setType in
  // questionOps — no mount-scoped repair needed here.

  // Keep fill_blank answer rows in sync with the number of ___ markers.
  const blankCount = countBlanks(q.text);
  useEffect(() => {
    if (type !== 'fill_blank') return;
    const cur = q.blanks ?? [];
    if (cur.length !== blankCount) {
      onChange(
        'blanks',
        Array.from({ length: blankCount }, (_, i) => cur[i] ?? []),
      );
    }
  }, [type, blankCount, q.blanks, onChange]);

  const choiceMode =
    type === 'multiple_choice' ||
    type === 'multi_select' ||
    type === 'poll' ||
    type === 'space_zoom';

  if (type === 'title_slide' || type === 'standings_slide') {
    return (
      <div className="mx-auto w-full max-w-3xl rounded-[28px] border border-border/60 bg-[var(--surface2)]/95 p-5 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.14)] backdrop-blur-xl sm:p-8">
        <QuestionTextEditor value={q.text} onChange={(v) => onChange('text', v)} />
        {type === 'title_slide' ? (
          <>
            <MediaZone
              q={q}
              ops={ops}
              allow={['image', 'gif']}
              label="Add an image to this slide (optional)"
            />
            <Textarea
              noMargin
              label="Body text (optional)"
              rows={4}
              className="resize-y"
              value={q.explanation ?? ''}
              onChange={(e) => onChange('explanation', e.target.value || undefined)}
              placeholder="What are the next questions about?"
            />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Everyone sees the current leaderboard under this title.
          </p>
        )}
        <p className="mt-3 text-sm text-muted-foreground">
          Players don't answer anything here. The slide stays up until the host moves on.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl rounded-[28px] border border-border/60 bg-[var(--surface2)]/95 p-5 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.14)] backdrop-blur-xl sm:p-8">
      {/* Subtle TV stage slide header bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground capitalize">
          {type.replace(/_/g, ' ')}
        </span>
        <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
          <span className="rounded-full bg-muted/80 px-2.5 py-1 tabular-nums">
            {q.timeSec ?? 20}s
          </span>
          {(q.baseScore ?? 500) > 0 && (
            <span className="rounded-full bg-muted/80 px-2.5 py-1 tabular-nums">
              {q.baseScore ?? 500} pts
            </span>
          )}
        </div>
      </div>

      {/* Question text — block editor (text lines + real code boxes). */}
      <QuestionTextEditor value={q.text} onChange={(v) => onChange('text', v)} />

      <MediaZone
        q={q}
        ops={ops}
        allow={type === 'geo' ? ['image', 'gif', 'video'] : undefined}
        label={type === 'geo' ? 'Add a photo — players guess where it was taken' : undefined}
      />

      {choiceMode && (
        <ChoiceTiles
          q={q}
          ops={ops}
          onChange={onChange}
          multi={type === 'multi_select'}
          poll={type === 'poll'}
        />
      )}

      {type === 'true_false' && (
        <div className="grid grid-cols-2 gap-4">
          {['True', 'False'].map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => onChange('correctIndex', i)}
              className={cn(
                'flex h-24 items-center justify-center gap-2 rounded-2xl text-xl font-extrabold text-white transition-all',
                i === 0 ? 'bg-emerald-500' : 'bg-rose-500',
                q.correctIndex === i
                  ? 'ring-4 ring-offset-2 ring-offset-background'
                  : 'opacity-60 hover:opacity-100',
                q.correctIndex === i && (i === 0 ? 'ring-emerald-300' : 'ring-rose-300'),
              )}
            >
              {i === 0 ? <Check className="size-6" /> : <X className="size-6" />} {label}
            </button>
          ))}
        </div>
      )}

      {type === 'open_text' && (
        <Input
          label="Correct Answer *"
          value={q.correctAnswer ?? ''}
          onChange={(e) => onChange('correctAnswer', e.target.value)}
          placeholder="e.g. Paris (case-insensitive)"
        />
      )}

      {type === 'closest_to' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <IntegerInput
              noMargin
              label="Range Min *"
              value={q.rangeMin ?? 1}
              onValueChange={(value) => onChange('rangeMin', value)}
            />
            <IntegerInput
              noMargin
              label="Range Max *"
              value={q.rangeMax ?? 100}
              onValueChange={(value) => onChange('rangeMax', value)}
            />
          </div>
          <IntegerInput
            noMargin
            label="Correct Answer (integer) *"
            value={q.correctAnswer ?? ''}
            onValueChange={(value) => onChange('correctAnswer', String(value))}
            placeholder="Must be within the range"
          />
          <p className="text-sm text-muted-foreground">
            Players type a whole number within the range. Closest guesses score the most points.
          </p>
        </div>
      )}

      {type === 'fill_blank' && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Write <code className="rounded bg-border px-1">___</code> (3+ underscores) in the
            question text for each blank — {blankCount} detected. Partial credit is awarded per
            blank.
          </p>
          {blankCount === 0 && (
            <p className="text-sm text-destructive">
              Add ___ to the question text above to create a blank.
            </p>
          )}
          {Array.from({ length: blankCount }, (_, bi) => (
            <Input
              // biome-ignore lint/suspicious/noArrayIndexKey: blanks are positional by design
              key={`blank-${bi}`}
              noMargin
              label={`Blank ${bi + 1} — accepted answers (comma-separated)`}
              value={(q.blanks?.[bi] ?? []).join(', ')}
              onChange={(e) => ops.setBlankAccepted(bi, e.target.value)}
              placeholder="Paris, City of Light"
            />
          ))}
        </div>
      )}

      {type === 'ordering' && <OrderingItems q={q} ops={ops} />}

      {type === 'matching' && <MatchingPairs q={q} ops={ops} />}

      {(type === 'geo' || type === 'space_zoom') && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {type === 'space_zoom'
              ? 'Click the map to set the city center. The camera starts in space and zooms smoothly into this spot over the timer.'
              : 'Click the map to set the correct location. Players drop a pin on a live map and score by real-world distance.'}
          </p>
          <MapPicker value={q.geo ?? null} onChange={(p) => onChange('geo', p)} height={340} />
          {q.geo && (
            <p className="text-xs text-muted-foreground">
              {type === 'space_zoom' ? 'Target city' : 'Correct location'}: {q.geo.lat.toFixed(4)},{' '}
              {q.geo.lng.toFixed(4)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Kahoot-style answer tiles (single + multi select) ───────────────────────────
function ChoiceTiles({
  q,
  ops,
  onChange,
  multi,
  poll = false,
}: {
  q: ImportQuestion;
  ops: ReturnType<typeof questionOps>;
  onChange: (field: keyof ImportQuestion, value: unknown) => void;
  multi: boolean;
  /** Poll: no correct answer, so the mark-correct toggle is hidden. */
  poll?: boolean;
}) {
  const opts = q.options ?? [];
  // Which answer index the media picker is open for (null = closed).
  const [pickFor, setPickFor] = useState<number | null>(null);
  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {opts.map((opt, oi) => {
          const correct =
            !poll && (multi ? (q.correctIndices ?? []).includes(oi) : q.correctIndex === oi);
          const Glyph = quadIcon(oi);
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: option rows are positional
              key={`opt-${oi}`}
              className={cn(
                'group/tile relative flex items-center gap-2.5 overflow-hidden rounded-2xl border border-white/25 py-2 pr-2.5 pl-2.5 text-white transition-all duration-150',
                correct
                  ? 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-[var(--surface2)]'
                  : 'hover:-translate-y-0.5',
              )}
              style={{
                backgroundColor: quadColor(oi),
                backgroundImage:
                  'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.03) 48%, rgba(0,0,0,0.08) 100%)',
                boxShadow: `inset 0 1px 0 rgba(255,255,255,0.38), 0 10px 22px -10px color-mix(in srgb, ${quadColor(oi)} 68%, rgba(15,23,42,0.45))`,
              }}
            >
              {/* Frosted squircle shape badge */}
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/20 shadow-inner backdrop-blur-xs">
                <Glyph className="size-4.5 fill-current" />
              </span>

              <div className="min-w-0 flex-1">
                <input
                  value={opt}
                  onChange={(e) => ops.updateOption(oi, e.target.value)}
                  placeholder={`Add answer ${oi + 1}${oi >= 2 ? ' (optional)' : ''}`}
                  className="w-full bg-transparent py-2.5 text-[15px] font-bold tracking-tight text-white outline-none placeholder:text-white/65"
                />
                {isImageUrl(opt) && (
                  <img
                    src={opt}
                    alt={`Option ${optionLetter(oi)} preview`}
                    className="mb-1.5 max-h-[80px] max-w-full rounded-lg object-contain shadow-sm"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                )}
              </div>

              {/* Clean floating circular controls */}
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPickFor(oi)}
                  title="Pick an image or GIF for this answer"
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/15 text-white/85 transition hover:bg-white/25 hover:text-white"
                >
                  <ImageIcon className="size-3.5" />
                </button>
                {!poll && (
                  <button
                    type="button"
                    onClick={() =>
                      multi ? ops.toggleCorrectIndex(oi) : onChange('correctIndex', oi)
                    }
                    title={correct ? 'Correct answer' : 'Mark as correct'}
                    className={cn(
                      'flex size-8 cursor-pointer items-center justify-center rounded-full transition-all',
                      correct
                        ? 'scale-105 bg-white text-emerald-600 shadow-md'
                        : 'border border-white/40 bg-white/10 text-white/75 hover:bg-white/25 hover:text-white',
                    )}
                  >
                    <Check className="size-4 stroke-[2.75]" />
                  </button>
                )}
                {opts.length > 2 && (
                  <button
                    type="button"
                    onClick={() => ops.removeOption(oi)}
                    title="Remove option"
                    className="flex size-7 cursor-pointer items-center justify-center rounded-full text-white/65 transition hover:bg-black/20 hover:text-white"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-between">
        <Button type="button" variant="ghost" size="sm" onClick={() => ops.addOption()}>
          <Plus className="size-3.5" /> Add answer
        </Button>
        <p className="text-xs text-muted-foreground">
          {poll
            ? 'Poll: no right answer, no points. Everyone sees the vote split.'
            : multi
              ? 'Mark every correct answer.'
              : 'Mark the correct answer.'}{' '}
          Use the image button to set a picture or GIF answer.
        </p>
      </div>
      <MediaPicker
        open={pickFor !== null}
        allow={['image', 'gif']}
        onClose={() => setPickFor(null)}
        onPick={(m) => {
          if (pickFor !== null) ops.updateOption(pickFor, m.url);
        }}
      />
    </div>
  );
}

function OrderingItems({ q, ops }: { q: ImportQuestion; ops: ReturnType<typeof questionOps> }) {
  const opts = q.options ?? [];
  const reorder = usePointerReorder((from, to) => ops.reorderOptions(from, to));
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-muted-foreground">
        Items in correct order{' '}
        <span className="font-normal text-muted-foreground/70">
          — drag to reorder; players see them shuffled and drag into order
        </span>
      </p>
      <div
        className={cn(reorder.dragPos !== null && 'touch-none select-none')}
        {...reorder.listProps}
      >
        {opts.map((opt, oi) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: item rows are positional
            key={`order-${oi}`}
            style={reorder.dragStyle(oi)}
            className={cn(
              'mb-2 flex items-center gap-2 rounded-lg p-1',
              reorder.dragPos === oi
                ? 'cursor-grabbing bg-muted shadow-2xl ring-2 ring-primary'
                : reorder.dragPos !== null
                  ? 'opacity-60 transition-transform'
                  : '',
            )}
          >
            <button
              type="button"
              aria-label="Drag to reorder"
              {...reorder.handleProps(oi)}
              className="flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground active:cursor-grabbing"
            >
              <GripVertical className="size-4" />
            </button>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-border text-[0.8rem] font-extrabold text-muted-foreground">
              {oi + 1}
            </span>
            <Input
              className="mb-0 flex-1"
              noMargin
              value={opt}
              onChange={(e) => ops.updateOption(oi, e.target.value)}
              placeholder={`Item ${oi + 1}`}
            />
            {opts.length > 2 && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => ops.removeOption(oi)}
                title="Remove item"
              >
                <X className="size-4" />
              </Button>
            )}
          </div>
        ))}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-1"
        onClick={() => ops.addOption()}
      >
        <Plus className="size-3.5" /> Add Item
      </Button>
    </div>
  );
}

function MatchingPairs({ q, ops }: { q: ImportQuestion; ops: ReturnType<typeof questionOps> }) {
  const opts = q.options ?? [];
  const matches = q.matches ?? [];
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-muted-foreground">
        Pairs (2–6){' '}
        <span className="font-normal text-muted-foreground/70">
          — players match each left item to its right item; the right column is shuffled for them
        </span>
      </p>
      {opts.map((left, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: pair rows are positional
        <div key={`pair-${i}`} className="mb-2 flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-border text-[0.8rem] font-extrabold text-muted-foreground">
            {i + 1}
          </span>
          <Input
            className="mb-0 flex-1"
            noMargin
            value={left}
            onChange={(e) => ops.updateMatchLeft(i, e.target.value)}
            placeholder={`Left ${i + 1}`}
          />
          <span className="text-muted-foreground">↔</span>
          <Input
            className="mb-0 flex-1"
            noMargin
            value={matches[i] ?? ''}
            onChange={(e) => ops.updateMatchRight(i, e.target.value)}
            placeholder={`Right ${i + 1}`}
          />
          {opts.length > 2 && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => ops.removeMatchPair(i)}
              title="Remove pair"
            >
              <X className="size-4" />
            </Button>
          )}
        </div>
      ))}
      {opts.length < 6 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-1"
          onClick={() => ops.addMatchPair()}
        >
          <Plus className="size-3.5" /> Add Pair
        </Button>
      )}
    </div>
  );
}
