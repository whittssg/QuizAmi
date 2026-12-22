import { Film, Music, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { parseYouTubeId, parseYouTubeStart } from '@/helpers';
import { cn } from '@/lib/utils';

const EQ_BARS = Array.from({ length: 40 }, (_, i) => `bar-${i}`);

interface Props {
  url?: string;
  kind?: 'audio' | 'video';
  className?: string;
  /** Autoplay on mount. True in-game; pass false for editor previews. */
  autoPlay?: boolean;
}

/**
 * YouTube-backed question media.
 * - video: responsive 16:9 player with spoiler-free framing. YouTube always
 *   renders the video title/channel/Watch-on-YouTube overlays inside the top
 *   and bottom edges of the embed even when `modestbranding=1` is set. We
 *   extend the iframe vertically (YouTube letterboxes the 16:9 video centered
 *   inside the taller frame) and clip the top/bottom chrome with overflow-hidden,
 *   cover paused/unstarted states behind a clean Play overlay, and drive playback
 *   with custom controls via the IFrame postMessage API (enablejsapi=1).
 * - audio: the player is rendered off-screen (so only the sound is heard, no
 *   picture) behind a custom audio card with a play/pause control.
 */
export function QuestionMedia({ url, kind, className, autoPlay = true }: Props) {
  const id = parseYouTubeId(url);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const isDirectAudio = kind === 'audio' && !id && Boolean(url);
  // Never assume autoplay succeeded — browsers block unmuted autoplay without a
  // user gesture. The player's onStateChange messages drive this instead.
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);

  // Reset playback state when switching to a different video/track.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset when media changes
  useEffect(() => {
    setPlaying(false);
    setMuted(false);
    if (isDirectAudio && audioRef.current && autoPlay) {
      audioRef.current.play().catch(() => {
        /* autoplay blocked until gesture */
      });
    }
  }, [id, url, isDirectAudio, autoPlay]);

  useEffect(() => {
    if (!kind) return;
    function onMessage(e: MessageEvent) {
      if (e.source !== iframeRef.current?.contentWindow) return;
      let data: { info?: { playerState?: number } };
      try {
        data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      const state = data?.info?.playerState;
      // 1 = playing, 3 = buffering (about to play), 0 = ended
      if (typeof state === 'number') setPlaying(state === 1 || state === 3);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [kind]);

  if (isDirectAudio && url) {
    const toggleAudio = () => {
      const el = audioRef.current;
      if (!el) return;
      if (el.paused) {
        el.play().catch(() => {});
      } else {
        el.pause();
      }
    };
    const replayAudio = () => {
      const el = audioRef.current;
      if (!el) return;
      el.currentTime = 0;
      el.play().catch(() => {});
    };
    return (
      <div
        className={cn(
          'relative flex w-full flex-col gap-3 overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-secondary/45 via-card/90 to-card px-5 py-4 shadow-xs',
          className,
        )}
      >
        <div className="relative z-10 flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
            <Music className="size-4" /> Audio Clip
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleAudio}
              className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground transition hover:brightness-110"
              aria-label={playing ? 'Pause' : 'Play'}
            >
              {playing ? (
                <Pause className="size-5 fill-current" />
              ) : (
                <Play className="size-5 fill-current ps-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={replayAudio}
              className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-secondary text-secondary-foreground transition hover:brightness-125"
              aria-label="Replay from start"
              title="Replay from start"
            >
              <RotateCcw className="size-[18px]" />
            </button>
          </div>
        </div>
        <div className="relative z-10 flex h-12 w-full items-center gap-[3px]" aria-hidden>
          {EQ_BARS.map((bar, i) => (
            <span
              key={bar}
              className="min-h-[3px] flex-1 rounded-full bg-primary/80"
              style={{
                height: playing ? undefined : '22%',
                animation: playing
                  ? `eqBar ${0.7 + (i % 5) * 0.12}s ease-in-out ${(i % 7) * 0.07}s infinite alternate`
                  : 'none',
              }}
            />
          ))}
        </div>
        {/* biome-ignore lint/a11y/useMediaCaption: music trivia audio clips have no captions */}
        <audio
          ref={audioRef}
          src={url}
          autoPlay={autoPlay}
          preload="auto"
          onCanPlay={() => {
            if (autoPlay && audioRef.current?.paused) {
              audioRef.current.play().catch(() => {});
            }
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />
      </div>
    );
  }

  if (!id || !kind) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const common = `rel=0&playsinline=1&modestbranding=1&iv_load_policy=3&disablekb=1&controls=0&enablejsapi=1&origin=${encodeURIComponent(origin)}`;
  const autoParam = autoPlay ? '&autoplay=1' : '';
  const start = parseYouTubeStart(url);
  const startParam = start > 0 ? `&start=${start}` : '';
  const videoSrc = `https://www.youtube.com/embed/${id}?${common}${autoParam}${startParam}`;
  // Audio: avoid `&loop=1&playlist=${id}` which causes choppy rebuffer loops in
  // some embeds; users can hit Replay cleanly when a clip ends.
  const audioSrc = `https://www.youtube.com/embed/${id}?${common}${autoParam}${startParam}`;

  function command(func: string, args: unknown[] = []) {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func, args }),
      '*',
    );
  }
  function sendListening() {
    // Handshake so the player starts posting state updates back to us.
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
      '*',
    );
    // Explicitly trigger autoplay once the iframe is ready so the host never
    // has to walk across the room to click Play.
    if (autoPlay) {
      command('playVideo');
      setTimeout(() => command('playVideo'), 500);
    }
  }
  function toggle() {
    if (playing) {
      command('pauseVideo');
      setPlaying(false);
    } else {
      command('playVideo');
      setPlaying(true);
    }
  }
  function replay() {
    command('seekTo', [start, true]);
    command('playVideo');
    setPlaying(true);
  }
  function toggleMute() {
    if (muted) {
      command('unMute');
      setMuted(false);
    } else {
      command('mute');
      setMuted(true);
    }
  }

  if (kind === 'video') {
    return (
      <div
        className={cn(
          'group relative mx-auto aspect-video w-full max-w-[820px] overflow-hidden rounded-xl border border-border bg-black select-none',
          className,
        )}
      >
        {/*
          Extend the iframe vertically by 136px (68px above and below). YouTube
          keeps the 16:9 video centered vertically in black letterbox bars, so
          the top title/channel bar and bottom "Watch on YouTube" chrome fall
          outside the overflow-hidden container without cropping the video.
        */}
        <iframe
          ref={iframeRef}
          src={videoSrc}
          title="Question video"
          className="pointer-events-none absolute -top-[14%] left-0 h-[128%] w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          tabIndex={-1}
          onLoad={sendListening}
        />

        {/* Click-to-play/pause surface + spoiler shield while paused/unstarted */}
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? 'Pause video' : 'Play video'}
          className={cn(
            'absolute inset-0 flex cursor-pointer items-center justify-center transition-colors focus:outline-none',
            playing ? 'bg-transparent' : 'bg-black/95 backdrop-blur-sm',
          )}
        >
          {!playing && (
            <span className="flex flex-col items-center gap-2.5 text-white">
              <span className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform group-hover:scale-105">
                <Play className="size-7 fill-current ps-1" />
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-white/90">
                <Film className="size-3.5" /> Play video
              </span>
            </span>
          )}
        </button>

        {/* Minimal custom control bar (visible on hover while playing, or always when paused) */}
        <div
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 pt-6 pb-2.5 transition-opacity duration-200',
            playing ? 'opacity-0 group-hover:opacity-100 focus-within:opacity-100' : 'opacity-100',
          )}
        >
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggle}
              className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs transition hover:bg-black/85"
              aria-label={playing ? 'Pause video' : 'Play video'}
            >
              {playing ? (
                <Pause className="size-4 fill-current" />
              ) : (
                <Play className="size-4 fill-current ps-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={replay}
              className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs transition hover:bg-black/85"
              aria-label="Replay video from start"
              title="Replay from start"
            >
              <RotateCcw className="size-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            className="pointer-events-auto flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs transition hover:bg-black/85"
            aria-label={muted ? 'Unmute video' : 'Mute video'}
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative flex w-full flex-col gap-3 overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-secondary/45 via-card/90 to-card px-5 py-4 shadow-xs',
        className,
      )}
    >
      <div className="relative z-10 flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
          <Music className="size-4" /> Audio
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground transition hover:brightness-110"
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? (
              <Pause className="size-5 fill-current" />
            ) : (
              <Play className="size-5 fill-current ps-0.5" />
            )}
          </button>
          <button
            type="button"
            onClick={replay}
            className="flex size-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition hover:brightness-125"
            aria-label="Replay from start"
            title="Replay from start"
          >
            <RotateCcw className="size-[18px]" />
          </button>
        </div>
      </div>
      {/* Full-width equalizer */}
      <div className="relative z-10 flex h-12 w-full items-center gap-[3px]" aria-hidden>
        {EQ_BARS.map((bar, i) => (
          <span
            key={bar}
            className="min-h-[3px] flex-1 rounded-full bg-primary/80"
            style={{
              height: playing ? undefined : '22%',
              animation: playing
                ? `eqBar ${0.7 + (i % 5) * 0.12}s ease-in-out ${(i % 7) * 0.07}s infinite alternate`
                : 'none',
            }}
          />
        ))}
      </div>
      {/* Invisible in-bounds player: keeps the iframe active so browsers don't
          throttle/stutter the audio decoder, while the picture is never shown. */}
      <iframe
        ref={iframeRef}
        src={audioSrc}
        title="Question audio"
        className="pointer-events-none absolute inset-0 h-full w-full border-0 opacity-0"
        tabIndex={-1}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={sendListening}
      />
    </div>
  );
}
