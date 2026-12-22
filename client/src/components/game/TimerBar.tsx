import { Flame } from 'lucide-react';
import { useEffect } from 'react';
import { sound } from '@/lib/sound';
import { cn } from '@/lib/utils';

interface Props {
  timeLeft: number;
  /** Total question time, used to compute the fill percentage. */
  totalSec: number;
  /** Layout extras for the row (margins, gap). */
  className?: string;
  /** Suppress the last-5-seconds tick sound (e.g. on a second device in the room). */
  silent?: boolean;
  /** Untimed pure-knowledge mode: hides the countdown bar and shows an ∞ badge. */
  untimed?: boolean;
}

const DIAL_RADIUS = 19;
const DIAL_CIRC = 2 * Math.PI * DIAL_RADIUS;

/**
 * Playful 2027 game-show countdown bar + animated circular radial dial.
 * Shifts smoothly from theme primary → warm amber → fiery coral-red with a
 * glowing fuse spark at the tip and a spring-popping dial in the final 5s!
 */
export function TimerBar({ timeLeft, totalSec, className, silent, untimed }: Props) {
  useEffect(() => {
    if (silent || untimed) return;
    if (timeLeft <= 5 && timeLeft > 0) sound.play('tick');
    else if (timeLeft === 0 && totalSec > 0) sound.play('timesUp');
  }, [timeLeft, totalSec, silent, untimed]);

  if (untimed) {
    return (
      <div className={cn('flex items-center justify-center', className)}>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-3.5 py-1 text-xs font-extrabold tracking-wide text-emerald-600 uppercase dark:text-emerald-400">
          ∞ No time limit
        </span>
      </div>
    );
  }

  const safeTotal = Math.max(1, totalSec || 20);
  const pct = Math.max(0, Math.min(100, (timeLeft / safeTotal) * 100));
  const isUrgent = timeLeft <= 5 && timeLeft > 0;
  const state: 'calm' | 'warn' | 'danger' =
    isUrgent || pct <= 25 ? 'danger' : pct <= 50 ? 'warn' : 'calm';
  const dashOffset = DIAL_CIRC * (1 - pct / 100);

  return (
    <div className={cn('flex items-center gap-3', className)}>
      {/* Animated energy fuse bar */}
      <div className={cn('timer-bar', `timer-bar--${state}`)}>
        <div
          className={cn('timer-bar-fill', `timer-bar-fill--${state}`)}
          style={{ width: `${pct}%` }}
        >
          {pct > 3 && <span aria-hidden className="timer-spark" />}
        </div>
      </div>

      {/* Circular SVG radial dial badge — bounces on every tick in the last 5 seconds! */}
      <div
        key={isUrgent ? timeLeft : 'steady'}
        className={cn(
          'timer-dial relative flex shrink-0 items-center justify-center',
          `timer-dial--${state}`,
          isUrgent && 'timer-dial--pop',
        )}
      >
        <svg viewBox="0 0 46 46" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="23" cy="23" r={DIAL_RADIUS} className="timer-dial-track" strokeWidth="4.5" />
          <circle
            cx="23"
            cy="23"
            r={DIAL_RADIUS}
            className="timer-dial-arc"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={DIAL_CIRC}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span className="timer-dial-num tabular-nums">{timeLeft}</span>
        {isUrgent && (
          <Flame
            aria-hidden
            className="pointer-events-none absolute -top-2 -right-1.5 size-4 animate-bounce fill-amber-400 text-rose-500 drop-shadow"
          />
        )}
      </div>
    </div>
  );
}
