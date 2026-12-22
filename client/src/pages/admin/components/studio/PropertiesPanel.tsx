import { Eye, Globe, type LucideIcon, Timer, Trophy, Volume2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { IntegerInput, Textarea } from '@/components/Input';
import { TagInput } from '@/components/TagInput';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { hasQuestionImage, isSlideType } from '@/helpers';
import { sound } from '@/lib/sound';
import { cn } from '@/lib/utils';
import type {
  ImageRevealIntensity,
  ImageRevealMode,
  ImportQuestion,
  QuestionSoundEffect,
  QuestionType,
} from '@/types';
import type { questionOps } from './questionOps';
import { ALL_TYPES, TYPE_META } from './types';

function SectionTitle({
  icon: Icon,
  action,
  children,
}: {
  icon?: LucideIcon;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h4 className="flex items-center gap-1.5 text-xs font-bold text-foreground">
        {Icon && <Icon className="size-3.5 text-muted-foreground" />}
        {children}
      </h4>
      {action}
    </div>
  );
}

interface Props {
  q: ImportQuestion;
  ops: ReturnType<typeof questionOps>;
  onChange: (field: keyof ImportQuestion, value: unknown) => void;
  /** Apply a field value (time limit, points, sound cue) to every non-slide question. */
  onApplyToAll?: (field: keyof ImportQuestion, value: unknown) => void;
  /** Total number of slides — "Apply to all" only shows when > 1. */
  slideCount?: number;
}

const TIME_PRESETS = [10, 20, 30, 60, 90];
const POINT_PRESETS: { label: string; value: number }[] = [
  { label: 'Standard', value: 500 },
  { label: 'Double', value: 1000 },
  { label: 'None', value: 0 },
];
const REVEAL_MODES: { label: string; value: ImageRevealMode | undefined; title: string }[] = [
  { label: 'None', value: undefined, title: 'Show the full image immediately' },
  { label: 'Blur', value: 'blur', title: 'Starts blurred and gradually sharpens' },
  { label: 'Tiles', value: 'tiles', title: 'Covered by a 4×4 grid that clears one by one' },
  { label: 'Zoom-out', value: 'zoom', title: 'Starts zoomed in on a detail and pulls back' },
];
const REVEAL_SEC_PRESETS = [5, 10, 15, 20];
const REVEAL_INTENSITIES: { label: string; value: ImageRevealIntensity }[] = [
  { label: 'Light', value: 'light' },
  { label: 'Medium', value: 'medium' },
  { label: 'Intense', value: 'intense' },
];
const SOUND_EFFECTS: { label: string; value: QuestionSoundEffect | undefined }[] = [
  { label: 'None', value: undefined },
  { label: 'Heartbeat', value: 'heartbeat' },
  { label: 'Drumroll', value: 'drumroll' },
  { label: 'Fanfare', value: 'fanfare' },
  { label: '2× Hype Sting', value: 'doublePoints' },
  { label: 'Countdown Beep', value: 'countdown' },
  { label: 'GO! Hit', value: 'go' },
  { label: 'Whoosh', value: 'whoosh' },
  { label: "Time's Up Horn", value: 'timesUp' },
  { label: 'Streak Sparkle', value: 'streak' },
  { label: 'Joker Shimmer', value: 'joker' },
  { label: 'Bonus Time Chime', value: 'extend' },
  { label: 'Slide Chime', value: 'slide' },
  { label: 'Podium Step', value: 'podiumStep' },
  { label: 'Trophy Ding', value: 'award' },
  { label: 'Bubble Pop', value: 'pop' },
  { label: 'Lock-In Click', value: 'lock' },
  { label: 'Correct Chime', value: 'correct' },
  { label: 'Wrong Buzzer', value: 'wrong' },
];

function chip(active: boolean) {
  return cn(
    'rounded-lg border px-3 py-1.5 text-[0.8rem] font-semibold transition-colors',
    active
      ? 'border-transparent bg-primary text-primary-foreground'
      : 'border-border text-muted-foreground hover:text-foreground',
  );
}

export function PropertiesPanel({ q, ops, onChange, onApplyToAll, slideCount = 1 }: Props) {
  const { type } = ops;
  const isSlide = isSlideType(type);
  const supportsReveal = !isSlide && type !== 'geo' && hasQuestionImage(q.imageUrl);
  const canApplyAll = Boolean(onApplyToAll && slideCount > 1);

  const applyAllBtn = (field: keyof ImportQuestion, value: unknown, label: string) =>
    canApplyAll ? (
      <button
        type="button"
        onClick={() => onApplyToAll?.(field, value)}
        title={`Apply ${label} to every question`}
        className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
      >
        Apply to all
      </button>
    ) : null;

  return (
    <div className="flex flex-col gap-5 p-4">
      {/* Question type */}
      <section>
        <SectionTitle>Slide type</SectionTitle>
        <Select value={type} onValueChange={(v) => ops.setType(v as QuestionType)}>
          <SelectTrigger className="h-10 w-full font-semibold" aria-label="Slide type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ALL_TYPES.map((t) => {
              const Icon = TYPE_META[t].icon;
              return (
                <SelectItem key={t} value={t}>
                  <span className="inline-flex items-center gap-2 font-medium">
                    <Icon className="size-4 shrink-0 text-muted-foreground" />
                    {TYPE_META[t].label}
                  </span>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </section>

      {/* Time limit */}
      {!isSlide && (
        <section>
          <SectionTitle
            icon={Timer}
            action={applyAllBtn('timeSec', q.timeSec ?? 20, 'this time limit')}
          >
            Time limit
          </SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {TIME_PRESETS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onChange('timeSec', t)}
                className={chip((q.timeSec ?? 20) === t)}
              >
                {t}s
              </button>
            ))}
          </div>
          <IntegerInput
            noMargin
            className="mt-2"
            min={5}
            max={120}
            value={q.timeSec ?? 20}
            onValueChange={(value) => onChange('timeSec', value)}
          />
        </section>
      )}

      {/* Points */}
      {!isSlide && (
        <section>
          <SectionTitle icon={Trophy} action={applyAllBtn('baseScore', q.baseScore, 'these points')}>
            Points
          </SectionTitle>
          <div className="mb-2 flex gap-1.5">
            {POINT_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onChange('baseScore', p.value)}
                className={cn(chip(q.baseScore === p.value), 'flex-1 text-center')}
              >
                {p.label}
              </button>
            ))}
          </div>
          <IntegerInput
            noMargin
            label="Base score"
            min={0}
            step={50}
            value={q.baseScore}
            onValueChange={(value) => onChange('baseScore', value)}
          />
        </section>
      )}

      {/* Image reveal */}
      {supportsReveal && (
        <section>
          <SectionTitle icon={Eye}>Image reveal</SectionTitle>
          <Select
            value={q.imageReveal ?? 'none'}
            onValueChange={(v) =>
              ops.setImageReveal(v === 'none' ? undefined : (v as ImageRevealMode))
            }
          >
            <SelectTrigger className="h-9 w-full font-medium" aria-label="Image reveal mode">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REVEAL_MODES.map((m) => (
                <SelectItem key={m.label} value={m.value ?? 'none'} title={m.title}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {q.imageReveal && (
            <div className="mt-3 flex flex-col gap-2">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onChange('imageRevealSec', undefined)}
                  className={chip(q.imageRevealSec === undefined)}
                >
                  Full timer
                </button>
                {REVEAL_SEC_PRESETS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onChange('imageRevealSec', s)}
                    className={chip(q.imageRevealSec === s)}
                  >
                    {s}s
                  </button>
                ))}
              </div>
              <IntegerInput
                noMargin
                label="Reveal duration (seconds)"
                min={1}
                max={120}
                value={q.imageRevealSec ?? q.timeSec ?? 20}
                onValueChange={(value) => onChange('imageRevealSec', value)}
              />
              <p className="text-xs text-muted-foreground">
                {q.imageRevealSec === undefined
                  ? `Reveals over the full ${q.timeSec ?? 20}s timer.`
                  : `Fully clear after ${q.imageRevealSec}s.`}
              </p>
              {q.imageReveal === 'tiles' && (
                <div className="mt-1">
                  <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Grid size</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([3, 4, 6] as const).map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => onChange('imageRevealTiles', size)}
                        className={cn(
                          chip((q.imageRevealTiles ?? 4) === size),
                          'text-center',
                        )}
                      >
                        {size}×{size}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {(q.imageReveal === 'blur' || q.imageReveal === 'zoom') && (
                <div className="mt-1">
                  <p className="mb-1.5 text-xs font-semibold text-muted-foreground">
                    Start intensity
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {REVEAL_INTENSITIES.map((it) => (
                      <button
                        key={it.value}
                        type="button"
                        onClick={() => onChange('imageRevealIntensity', it.value)}
                        className={cn(
                          chip((q.imageRevealIntensity ?? 'medium') === it.value),
                          'text-center',
                        )}
                      >
                        {it.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Space Zoom scoring mode */}
      {type === 'space_zoom' && (
        <section>
          <SectionTitle icon={Globe}>Space Zoom scoring</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              className={chip((q.spaceZoomMode ?? 'speed') === 'speed')}
              onClick={() => onChange('spaceZoomMode', 'speed')}
            >
              Speed (default)
            </button>
            <button
              type="button"
              className={chip(q.spaceZoomMode === 'first_correct')}
              onClick={() => onChange('spaceZoomMode', 'first_correct')}
            >
              First correct wins
            </button>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {q.spaceZoomMode === 'first_correct'
              ? 'Ends immediately when the first player picks the right city.'
              : 'Everyone answers; faster correct picks score more points.'}
          </p>
        </section>
      )}

      {/* Sound cue */}
      {!isSlide && (
        <section>
          <SectionTitle
            icon={Volume2}
            action={applyAllBtn('soundEffect', q.soundEffect, 'this sound cue')}
          >
            Sound cue
          </SectionTitle>
          <Select
            value={q.soundEffect ?? 'none'}
            onValueChange={(v) => {
              const fx = v === 'none' ? undefined : (v as QuestionSoundEffect);
              onChange('soundEffect', fx);
              if (fx) {
                sound.stop('drumroll');
                sound.play(fx);
                if (fx === 'drumroll') setTimeout(() => sound.stop('drumroll'), 1500);
              }
            }}
          >
            <SelectTrigger className="h-9 w-full font-medium" aria-label="Question sound cue">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SOUND_EFFECTS.map((fx) => (
                <SelectItem key={fx.label} value={fx.value ?? 'none'}>
                  {fx.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {q.soundEffect && (
            <p className="mt-1.5 text-xs text-muted-foreground">
              Plays dramatically when this question starts.
            </p>
          )}
        </section>
      )}

      {/* Tags */}
      {!isSlide && (
        <section>
          <TagInput
            label="Tags"
            value={q.tags ?? []}
            onChange={(tags) => onChange('tags', tags)}
            placeholder="Type a tag, press comma…"
          />
        </section>
      )}

      {/* Explanation */}
      {!isSlide && (
        <section>
          <Textarea
            noMargin
            label="Explanation (shown after timer)"
            rows={3}
            className="resize-y"
            value={q.explanation ?? ''}
            onChange={(e) => onChange('explanation', e.target.value || undefined)}
            placeholder="Why is this the answer?"
          />
        </section>
      )}
    </div>
  );
}
