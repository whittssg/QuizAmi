import { Award, Flame, Target, TrendingUp, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSocketEvent } from '@/hooks/useSocket';
import { sound } from '@/lib/sound';
import type { ResultCallouts, SuperlativeAward } from '@/types';

const PARTY_EMOJIS = ['👍', '😂', '🔥', '😱', '👏', '🎉'] as const;

export function ResultCalloutsStrip({ callouts }: { callouts?: ResultCallouts }) {
  if (!callouts || (!callouts.fastest && !callouts.biggestClimb && !callouts.hotStreak)) {
    return null;
  }
  return (
    <div className="mb-4 flex flex-wrap justify-center gap-2">
      {callouts.fastest && (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
          <Zap className="size-3.5 text-amber-600" />
          Fastest: <strong>{callouts.fastest.username}</strong> ({callouts.fastest.timeSec}s)
        </span>
      )}
      {callouts.biggestClimb && (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
          <TrendingUp className="size-3.5 text-emerald-600" />
          Biggest climb: <strong>{callouts.biggestClimb.username}</strong> (+
          {callouts.biggestClimb.delta})
        </span>
      )}
      {callouts.hotStreak && (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-300 bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-900">
          <Flame className="size-3.5 text-orange-600" />
          Hot streak: <strong>{callouts.hotStreak.username}</strong> ({callouts.hotStreak.streak} in a
          row)
        </span>
      )}
    </div>
  );
}

const AWARD_META: Record<SuperlativeAward['id'], { icon: typeof Zap; tone: string }> = {
  speed: { icon: Zap, tone: 'border-amber-300 bg-amber-50 text-amber-900' },
  streak: { icon: Flame, tone: 'border-orange-300 bg-orange-50 text-orange-900' },
  sharp: { icon: Award, tone: 'border-sky-300 bg-sky-50 text-sky-900' },
  map: { icon: Target, tone: 'border-emerald-300 bg-emerald-50 text-emerald-900' },
};

export function SuperlativeAwardsGrid({ awards }: { awards?: SuperlativeAward[] }) {
  useEffect(() => {
    if (awards && awards.length > 0) {
      const id = setTimeout(() => sound.play('award'), 250);
      return () => clearTimeout(id);
    }
  }, [awards]);

  if (!awards || awards.length === 0) return null;
  return (
    <div className="mt-5 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
      {awards.map((a) => {
        const meta = AWARD_META[a.id] ?? AWARD_META.sharp;
        const Icon = meta.icon;
        return (
          <div
            key={a.id}
            className={`flex flex-col items-center rounded-2xl border px-4 py-3 text-center shadow-xs ${meta.tone}`}
          >
            <Icon className="mb-1 size-5" />
            <div className="text-[11px] font-bold tracking-wider uppercase opacity-80">
              {a.title}
            </div>
            <div className="mt-0.5 text-base font-extrabold">{a.username}</div>
            <div className="text-xs font-medium opacity-75">{a.stat}</div>
          </div>
        );
      })}
    </div>
  );
}

interface FloatingBubble {
  id: number;
  emoji: string;
  leftPct: number;
}

/** Floating emoji bubbles overlaid on the TV / host screen when players react. */
export function FloatingReactionsOverlay() {
  const [bubbles, setBubbles] = useState<FloatingBubble[]>([]);

  useSocketEvent<{ emoji: string }>('game:reaction', (data) => {
    sound.play('pop');
    const id = Date.now() + Math.random();
    const leftPct = 10 + Math.random() * 80;
    setBubbles((prev) => [...prev.slice(-18), { id, emoji: data.emoji, leftPct }]);
    setTimeout(() => {
      setBubbles((prev) => prev.filter((b) => b.id !== id));
    }, 2600);
  });

  if (bubbles.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[250] overflow-hidden" aria-hidden>
      {bubbles.map((b) => (
        <span
          key={b.id}
          className="absolute bottom-6 animate-bounce text-4xl drop-shadow-lg sm:text-5xl"
          style={{
            left: `${b.leftPct}%`,
            animation: 'floatReactionUp 2.5s ease-out forwards',
          }}
        >
          {b.emoji}
        </span>
      ))}
    </div>
  );
}

/** Compact emoji reaction bar shown on player phones. */
export function ReactionBar({ onReact }: { onReact: (emoji: string) => void }) {
  return (
    <div className="mt-3 flex items-center justify-center gap-2">
      {PARTY_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onReact(emoji)}
          aria-label={`React with ${emoji}`}
          className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-[var(--surface2)] text-xl shadow-xs transition-transform hover:scale-110 active:scale-90"
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
