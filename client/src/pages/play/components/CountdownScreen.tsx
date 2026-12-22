import { useEffect, useState } from 'react';
import { sound } from '@/lib/sound';

interface Props {
  seconds: number;
}

export function CountdownScreen({ seconds }: Props) {
  const [count, setCount] = useState(seconds);

  useEffect(() => {
    sound.play(count > 0 ? 'countdown' : 'go');
    if (count <= 0) return;
    const id = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [count]);

  const label = count > 0 ? String(count) : 'GO!';

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col items-center justify-center gap-6 overflow-hidden px-4 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 size-80 -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full bg-primary/20 blur-3xl sm:size-[28rem]" />
      </div>

      <span className="relative z-10 inline-flex items-center gap-2 rounded-full border border-border/60 bg-[var(--surface2)]/90 px-4 py-1.5 text-xs font-extrabold tracking-[0.2em] text-muted-foreground uppercase shadow-sm backdrop-blur-md">
        Get Ready
      </span>

      <div className="relative z-10 flex size-44 items-center justify-center sm:size-56">
        <div
          aria-hidden
          className="absolute inset-0 animate-ping rounded-full border-2 border-primary/35"
          style={{ animationDuration: '1s' }}
        />
        <div className="flex size-full items-center justify-center rounded-full border border-primary/25 bg-[var(--surface2)]/95 shadow-[0_24px_60px_-14px_color-mix(in_oklch,var(--primary),transparent_40%)] backdrop-blur-xl">
          <div className="countdown-number" key={label}>
            {label}
          </div>
        </div>
      </div>

      <p className="relative z-10 text-base font-semibold text-muted-foreground">
        Eyes on the screen — first question coming up!
      </p>
    </div>
  );
}
