import { Copy, GripVertical, Plus, X } from 'lucide-react';
import type { QuestionWithKey } from '@/helpers';
import { isSlideType, quadColor } from '@/helpers';
import { usePointerReorder } from '@/hooks/usePointerReorder';
import { cn } from '@/lib/utils';
import { TYPE_SHORT } from './types';

interface Props {
  questions: QuestionWithKey[];
  active: number;
  onSelect: (i: number) => void;
  onAdd: () => void;
  onRemove: (i: number) => void;
  /** Duplicate a slide right after its current position. */
  onDuplicate?: (i: number) => void;
  /** Move a slide from one position to another (drag handle / arrow keys). */
  onMove?: (from: number, to: number) => void;
  /** Vertical sidebar (desktop) or horizontal strip (mobile). */
  layout?: 'vertical' | 'horizontal';
  className?: string;
}

export function SlideRail({
  questions,
  active,
  onSelect,
  onAdd,
  onRemove,
  onDuplicate,
  onMove,
  layout = 'vertical',
  className,
}: Props) {
  const horizontal = layout === 'horizontal';
  // Drag-reorder is vertical-only (the hook tracks Y); the mobile strip keeps tap-select.
  const canReorder = !horizontal && !!onMove && questions.length > 1;
  const reorder = usePointerReorder((from, to) => onMove?.(from, to), !canReorder);

  return (
    <aside
      className={cn(
        'studio-scroll shrink-0 border-border/60 bg-card/80 backdrop-blur-xl',
        horizontal
          ? 'flex w-full gap-2 overflow-x-auto border-b p-2'
          : 'flex w-[220px] flex-col overflow-y-auto border-r p-3',
        className,
      )}
    >
      {!horizontal && (
        <div className="mb-3 px-1 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
          Slides · {questions.length}
        </div>
      )}

      <div
        className={cn(
          horizontal ? 'contents' : 'flex flex-col',
          reorder.dragPos !== null && 'touch-none select-none',
        )}
        {...(canReorder ? reorder.listProps : {})}
      >
        {questions.map((q, i) => {
          const type = q.questionType ?? 'multiple_choice';
          const optCount = Math.max((q.options ?? []).length, type === 'true_false' ? 2 : 1);
          return (
            <div
              key={q._key}
              className={cn(
                'group relative',
                horizontal ? 'w-[140px] shrink-0' : 'mb-2',
                reorder.dragPos === i && 'opacity-90 shadow-lg',
              )}
              style={reorder.dragStyle(i)}
            >
              <button
                type="button"
                onClick={() => onSelect(i)}
                className={cn(
                  'w-full cursor-pointer rounded-2xl border p-2.5 text-left transition-all',
                  i === active
                    ? 'border-primary/70 bg-[var(--surface2)] shadow-[0_8px_20px_-8px_color-mix(in_oklch,var(--primary),transparent_45%)] ring-2 ring-primary/20'
                    : 'border-border/60 bg-[var(--surface2)]/60 hover:border-border hover:bg-[var(--surface2)]',
                )}
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <span
                    className={cn(
                      'text-xs font-extrabold',
                      canReorder && 'pl-4',
                      i === active ? 'text-primary' : 'text-muted-foreground',
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="text-[0.6rem] font-semibold uppercase tracking-wide text-muted-foreground">
                    {TYPE_SHORT[type]}
                  </span>
                </div>
                <div
                  className={cn(
                    'line-clamp-2 font-medium text-foreground/80',
                    horizontal
                      ? 'mb-1.5 min-h-[2em] text-[0.65rem]'
                      : 'mb-2 min-h-[2.2em] text-[0.7rem]',
                  )}
                >
                  {q.text || (isSlideType(type) ? 'Untitled slide' : 'Untitled question')}
                </div>
                {!isSlideType(type) && (
                  <div className="grid grid-cols-2 gap-1">
                    {Array.from({ length: Math.min(optCount, 4) }, (_, oi) => (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: decorative color bars
                        key={oi}
                        className="h-2.5 rounded-sm"
                        style={{ background: quadColor(oi) }}
                      />
                    ))}
                  </div>
                )}
              </button>
              {canReorder && (
                <button
                  type="button"
                  aria-label={`Move slide ${i + 1} (drag, or arrow keys)`}
                  title="Drag to reorder"
                  className="absolute left-1.5 top-2.5 cursor-grab touch-none rounded text-muted-foreground/60 hover:text-foreground active:cursor-grabbing"
                  {...reorder.handleProps(i)}
                >
                  <GripVertical className="size-3.5" />
                </button>
              )}
              {onDuplicate && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicate(i);
                  }}
                  title="Duplicate slide"
                  aria-label={`Duplicate slide ${i + 1}`}
                  className={cn(
                    'absolute -top-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border border-border bg-[var(--surface2)] text-muted-foreground shadow-xs hover:border-primary hover:text-primary',
                    questions.length > 1 ? 'right-4' : '-right-1.5',
                    horizontal ? 'opacity-100' : 'hidden group-hover:flex',
                  )}
                >
                  <Copy className="size-2.5" />
                </button>
              )}
              {questions.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(i);
                  }}
                  title="Delete slide"
                  className={cn(
                    'absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-white',
                    horizontal ? 'opacity-100' : 'hidden group-hover:flex',
                  )}
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onAdd}
        className={cn(
          'flex items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-border py-2.5 text-xs font-bold text-primary transition-colors hover:border-primary hover:bg-primary/5',
          horizontal ? 'w-[100px] shrink-0 px-2' : 'mt-1 w-full',
        )}
      >
        <Plus className="size-3.5" /> Add
      </button>
    </aside>
  );
}
