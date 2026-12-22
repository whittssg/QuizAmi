import { useState } from 'react';
import { tagChipStyle } from '@/helpers';
import { cn } from '@/lib/utils';

type TagList = Array<[string, number]> | string[];

interface Props {
  tags?: TagList | null;
  /** Optional cap before showing a "+N more" toggle. */
  max?: number;
  className?: string;
}

/** Colored quiz tag pills (same tag → same color), with an optional ×count. */
export function TagChips({ tags, max, className }: Props) {
  const [expanded, setExpanded] = useState(false);
  if (!tags || tags.length === 0) return null;
  const entries: Array<[string, number]> = tags.map((t) =>
    Array.isArray(t) ? [t[0], t[1]] : [t, 1],
  );
  const limit = max && !expanded ? max : entries.length;
  const visible = entries.slice(0, limit);
  const hiddenCount = entries.length - visible.length;

  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {visible.map(([tag, count]) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
          style={tagChipStyle(tag)}
        >
          {tag}
          {count > 1 && <b>×{count}</b>}
        </span>
      ))}
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="cursor-pointer rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
        >
          +{hiddenCount} more
        </button>
      )}
      {max && expanded && entries.length > max && (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="cursor-pointer rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
        >
          Show less
        </button>
      )}
    </div>
  );
}
