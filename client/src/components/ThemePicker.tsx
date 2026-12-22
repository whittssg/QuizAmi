import { Check } from 'lucide-react';
import { THEMES } from '@/lib/themes';
import { cn } from '@/lib/utils';
import type { ThemeId } from '@/types';

interface Props {
  value: ThemeId | null | undefined;
  onChange: (value: ThemeId | undefined) => void;
  /** Allow clearing back to the app default (used in per-quiz Studio picker). */
  allowDefault?: boolean;
  defaultLabel?: string;
  compact?: boolean;
}

export function ThemePicker({
  value,
  onChange,
  allowDefault = false,
  defaultLabel = 'App default',
  compact = false,
}: Props) {
  return (
    <div className="flex flex-col gap-2">
      {allowDefault && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className={cn(
            'flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors',
            !value
              ? 'border-primary bg-primary/10 text-foreground'
              : 'border-border text-muted-foreground hover:text-foreground',
          )}
        >
          <span>{defaultLabel}</span>
          {!value && <Check className="size-3.5 text-primary" />}
        </button>
      )}
      <div className={cn('grid gap-2', compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5')}>
        {THEMES.map((theme) => {
          const active = value === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => onChange(theme.id)}
              title={theme.description}
              className={cn(
                'group relative flex flex-col gap-1.5 rounded-xl border p-2 text-left transition-all',
                active
                  ? 'border-primary bg-primary/10 ring-1 ring-primary'
                  : 'border-border bg-card hover:border-primary/50',
              )}
            >
              <div className="flex h-7 w-full overflow-hidden rounded-md border border-black/10">
                <span className="flex-1" style={{ background: theme.swatch[0] }} />
                <span className="flex-1" style={{ background: theme.swatch[1] }} />
                <span className="flex-1" style={{ background: theme.swatch[2] }} />
                <span className="flex-1" style={{ background: theme.swatch[3] }} />
              </div>
              <div className="flex items-center justify-between gap-1 px-0.5">
                <span className="truncate text-xs font-semibold text-foreground">{theme.name}</span>
                {active && <Check className="size-3.5 shrink-0 text-primary" />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
