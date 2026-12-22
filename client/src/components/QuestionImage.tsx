import { useEffect, useMemo, useState } from 'react';
import { hasQuestionImage } from '@/helpers';
import { cn } from '@/lib/utils';
import type { ImageRevealIntensity, ImageRevealMode } from '@/types';

const TILE_COLS = 4;
const TILE_ROWS = 4;

interface Props {
  src?: string | null;
  alt?: string;
  className?: string;
  /** Optional progressive reveal mode driven by `progress`. */
  reveal?: ImageRevealMode;
  /** Reveal progress from 0 (fully obscured) to 1 (fully revealed). */
  progress?: number;
  /** Tile grid size (3, 4, or 6) when `reveal === 'tiles'`. Defaults to 4. */
  gridSize?: number;
  /** Starting intensity ('light' | 'medium' | 'intense') for blur/zoom reveals. */
  intensity?: ImageRevealIntensity;
  /** Deterministic seed so host, screen, and players reveal in the exact same order. */
  seed?: number;
  /** Smoothly transition between timer ticks. Default true. */
  animate?: boolean;
}

/** Deterministic PRNG (Mulberry32) so every client gets the same reveal pattern. */
function mulberry32(seed: number): () => number {
  let a = (seed | 0) + 0x6d2b79f5;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Returns each tile's reveal threshold in (0, 1] using a seeded shuffle. */
function tileThresholds(seed: number, tileCount: number): number[] {
  const rand = mulberry32(seed);
  const order = Array.from({ length: tileCount }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const thresholds = new Array<number>(tileCount);
  order.forEach((tileIndex, rank) => {
    // Spread reveals evenly from 0.04 to 0.94 so all tiles cover at t=0 and clear before t=1.
    thresholds[tileIndex] = 0.04 + (rank / Math.max(1, tileCount - 1)) * 0.9;
  });
  return thresholds;
}

/** Deterministic zoom focal point kept safely inside the image center area. */
function zoomOrigin(seed: number): { x: number; y: number } {
  const rand = mulberry32(seed ^ 0x9e3779b9);
  return {
    x: Math.round(30 + rand() * 40),
    y: Math.round(30 + rand() * 40),
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function QuestionImage({
  src,
  alt = 'Question',
  className,
  reveal,
  progress = 1,
  gridSize,
  intensity = 'medium',
  seed,
  animate = true,
}: Props) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    void src;
    setFailed(false);
  }, [src]);

  const cols = gridSize === 3 || gridSize === 4 || gridSize === 6 ? gridSize : TILE_COLS;
  const rows = gridSize === 3 || gridSize === 4 || gridSize === 6 ? gridSize : TILE_ROWS;
  const tileCount = cols * rows;

  const effectiveSeed = useMemo(
    () => (seed !== undefined ? seed : hashString(src?.trim() ?? '')),
    [seed, src],
  );
  const thresholds = useMemo(
    () => tileThresholds(effectiveSeed, tileCount),
    [effectiveSeed, tileCount],
  );
  const origin = useMemo(() => zoomOrigin(effectiveSeed), [effectiveSeed]);

  if (!hasQuestionImage(src) || failed) return null;

  const trimmed = src.trim();
  const clamped = Math.max(0, Math.min(1, progress));

  if (!reveal) {
    return (
      <img src={trimmed} alt={alt} className={cn(className)} onError={() => setFailed(true)} />
    );
  }

  const remaining = 1 - clamped;
  const imgStyle: React.CSSProperties = {
    maxHeight: 'inherit',
  };

  if (reveal === 'blur') {
    const maxBlur = intensity === 'light' ? 14 : intensity === 'intense' ? 46 : 28;
    const blurPx = remaining <= 0 ? 0 : remaining ** 1.35 * maxBlur;
    const scale = remaining <= 0 ? 1 : 1 + Math.min(0.1, blurPx * 0.003);
    imgStyle.filter = blurPx > 0.1 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
    imgStyle.transform = scale > 1.001 ? `scale(${scale.toFixed(3)})` : 'none';
    imgStyle.transition = animate ? 'filter 0.9s linear, transform 0.9s linear' : 'none';
  } else if (reveal === 'zoom') {
    const maxExtra = intensity === 'light' ? 2.0 : intensity === 'intense' ? 7.0 : 4.5;
    const scale = remaining <= 0 ? 1 : 1 + maxExtra * remaining ** 1.8;
    imgStyle.transformOrigin = `${origin.x}% ${origin.y}%`;
    imgStyle.transform = scale > 1.001 ? `scale(${scale.toFixed(3)})` : 'none';
    imgStyle.transition = animate ? 'transform 0.9s linear' : 'none';
  }

  return (
    <div className={cn('relative overflow-hidden rounded-xl', className)}>
      <img
        src={trimmed}
        alt={alt}
        className="block h-auto w-full object-contain"
        style={imgStyle}
        onError={() => setFailed(true)}
      />
      {reveal === 'tiles' && (
        <div
          className="pointer-events-none absolute inset-0 grid"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          }}
          aria-hidden
        >
          {thresholds.map((threshold, i) => {
            const revealed = clamped >= threshold;
            return (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed 4x4 grid positions
                key={i}
                className={cn(
                  'flex items-center justify-center border border-border/40 bg-[var(--surface)] text-sm font-bold text-muted-foreground/40',
                  animate && 'transition-all duration-500 ease-out',
                  revealed ? 'scale-90 opacity-0' : 'scale-100 opacity-100',
                )}
              >
                ?
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
