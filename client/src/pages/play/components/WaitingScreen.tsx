import { Clock, HelpCircle, Sparkles, Tv } from 'lucide-react';
import { useRef, useState } from 'react';
import { getSocket } from '@/hooks/useSocket';
import type { QuizIntro } from '@/types';
import { AvatarDisplay } from '../../../components/AvatarPicker';

/** Must match the server-side allowlist in socket/index.ts. */
const REACTIONS = ['👍', '😂', '🔥', '❤️', '🎉', '😮'];
const REACTION_COOLDOWN_MS = 1500;

interface Props {
  username: string;
  avatar: string;
  reconnecting?: boolean;
  intro?: QuizIntro | null;
  sessionId: number;
  playerId: number;
  presentationMode?: boolean;
}

export function WaitingScreen({
  username,
  avatar,
  reconnecting,
  intro,
  sessionId,
  playerId,
  presentationMode,
}: Props) {
  const title = intro ? intro.title : reconnecting ? 'Welcome back!' : 'Get ready!';

  const [cooling, setCooling] = useState(false);
  const [lastEmoji, setLastEmoji] = useState<string | null>(null);
  const cooldownTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function sendReaction(emoji: string) {
    if (cooling || !sessionId || !playerId) return;
    getSocket().emit('player:reaction', { sessionId, playerId, emoji });
    setLastEmoji(emoji);
    setCooling(true);
    cooldownTimer.current = setTimeout(() => {
      setCooling(false);
      setLastEmoji(null);
    }, REACTION_COOLDOWN_MS);
  }

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col items-center justify-center overflow-hidden px-4 py-5">
      {/* Soft living-room glow */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 left-1/2 size-80 -translate-x-1/2 rounded-full bg-primary/18 blur-3xl" />
        <div className="absolute right-0 -bottom-24 size-72 rounded-full bg-emerald-400/15 blur-3xl" />
      </div>

      <div className="relative z-10 flex w-full max-w-md flex-col gap-4">
        {/* Main zero-scroll lobby card */}
        <div className="overflow-hidden rounded-[28px] border border-border/60 bg-[var(--surface2)]/95 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl">
          {/* Top cover strip */}
          <div
            className="relative flex flex-col items-center px-6 pt-7 pb-6 text-center text-primary-foreground"
            style={
              intro?.coverImage
                ? {
                    backgroundImage: `linear-gradient(180deg, rgba(15,23,42,0.28) 0%, rgba(15,23,42,0.78) 100%), url(${intro.coverImage})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }
                : {
                    background:
                      'linear-gradient(135deg, var(--primary) 0%, color-mix(in srgb, var(--primary) 68%, var(--accent2)) 100%)',
                  }
            }
          >
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-extrabold tracking-wider text-white uppercase backdrop-blur-md">
              <span className="size-2 animate-pulse rounded-full bg-emerald-300" />
              {reconnecting ? 'Reconnecting' : "You're in!"}
            </span>
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">{title}</h1>
            {intro && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-white/90">
                <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-3 py-1 backdrop-blur-xs">
                  <HelpCircle className="size-3.5" />
                  {intro.questionCount} questions
                </span>
                {intro.totalTimeSec > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-3 py-1 backdrop-blur-xs">
                    <Clock className="size-3.5" />~
                    {Math.max(1, Math.round(intro.totalTimeSec / 60))} min
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Player badge + status */}
          <div className="p-5 sm:p-6">
            <div className="flex items-center gap-3.5 rounded-2xl border border-border/60 bg-muted/40 p-3.5">
              <AvatarDisplay
                avatar={avatar}
                size={50}
                style={{ border: '3px solid var(--primary)' }}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-extrabold tracking-tight">{username}</p>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  {presentationMode ? (
                    <>
                      <Tv className="size-3.5 text-primary" /> Watch the big screen
                    </>
                  ) : (
                    <>
                      <Sparkles className="size-3.5 text-primary" />
                      {reconnecting ? 'Resuming your game' : 'Waiting for host to start'}
                    </>
                  )}
                  <span className="dots">
                    <span>.</span>
                    <span>.</span>
                    <span>.</span>
                  </span>
                </p>
              </div>
              <span className="inline-block size-2.5 shrink-0 animate-pulse rounded-full bg-ok" />
            </div>

            {/* Tactile emoji reaction dock */}
            <div className="mt-5">
              <p className="mb-2.5 text-center text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                Throw a reaction on the TV
              </p>
              <div className="grid grid-cols-6 gap-2">
                {REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    disabled={cooling}
                    onClick={() => sendReaction(emoji)}
                    aria-label={`React with ${emoji}`}
                    className={`flex h-12 cursor-pointer items-center justify-center rounded-2xl border border-border/60 bg-card text-2xl shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-secondary/60 active:scale-90 disabled:opacity-50 ${
                      lastEmoji === emoji ? 'scale-110 ring-2 ring-primary' : ''
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
