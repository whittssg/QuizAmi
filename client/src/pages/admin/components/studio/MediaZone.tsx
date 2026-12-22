import { ImagePlus, Play, RotateCcw, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MediaPicker, type MediaTab } from '@/components/MediaPicker';
import { QuestionImage } from '@/components/QuestionImage';
import { QuestionMedia } from '@/components/QuestionMedia';
import { Button } from '@/components/ui/button';
import { hasQuestionImage, isSlideType, parseYouTubeId } from '@/helpers';
import type { ImportQuestion } from '@/types';
import type { questionOps } from './questionOps';

interface Props {
  q: ImportQuestion;
  ops: ReturnType<typeof questionOps>;
  /** Restrict which media tabs are offered (e.g. geo: no audio). */
  allow?: MediaTab[];
  /** Prompt shown in the empty state. */
  label?: string;
}

const REVEAL_LABELS = {
  blur: 'Blur reveal',
  tiles: 'Tile reveal',
  zoom: 'Zoom-out reveal',
} as const;

/**
 * The 16:9 media area on the studio canvas — shows the question's current image
 * / GIF / YouTube media, or an empty state that opens the search picker.
 */
export function MediaZone({ q, ops, allow, label }: Props) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewProgress, setPreviewProgress] = useState<number>(1);
  const [previewing, setPreviewing] = useState(false);

  const hasImage = hasQuestionImage(q.imageUrl);
  const hasYouTube = q.mediaType && parseYouTubeId(q.mediaUrl);
  // A mediaUrl that doesn't parse (e.g. a non-YouTube link from a JSON import)
  // must stay visible and removable — hiding it behind the empty state would
  // silently ship broken media to players.
  const hasBrokenMedia = !!q.mediaType && !!q.mediaUrl && !hasYouTube;
  const hasMedia = hasImage || hasYouTube;
  const activeReveal =
    hasImage && !isSlideType(q.questionType) && q.questionType !== 'geo'
      ? q.imageReveal
      : undefined;

  // Reset preview back to crisp full image when switching image or reveal mode.
  useEffect(() => {
    void q.imageUrl;
    setPreviewing(false);
    setPreviewProgress(activeReveal ? 1 : 1);
  }, [activeReveal, q.imageUrl]);

  // Step through a quick 4-second preview when the author presses Preview.
  useEffect(() => {
    if (!previewing || !activeReveal) return;
    const durationMs = 4000;
    const startedAt = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const next = Math.min(1, (now - startedAt) / durationMs);
      setPreviewProgress(next);
      if (next < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setPreviewing(false);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [previewing, activeReveal]);

  return (
    <div className="mb-5">
      {hasBrokenMedia ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-destructive/60 bg-destructive/5 p-6">
          <span className="flex items-center gap-2 text-sm font-semibold text-destructive">
            <TriangleAlert className="size-4" /> Unsupported media link
          </span>
          <code className="max-w-full truncate text-xs text-muted-foreground">{q.mediaUrl}</code>
          <span className="text-xs text-muted-foreground">
            Only YouTube links play in the game — replace it or remove it.
          </span>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
              Replace
            </Button>
            <Button type="button" size="sm" variant="destructive" onClick={() => ops.clearMedia()}>
              Remove
            </Button>
          </div>
        </div>
      ) : hasMedia ? (
        <div className="group relative overflow-hidden rounded-2xl border border-border bg-muted/30">
          {hasImage && (
            <div className="flex items-center justify-center">
              <QuestionImage
                src={q.imageUrl}
                alt="Question media"
                className="mx-auto max-h-[320px] w-full object-contain"
                reveal={activeReveal}
                progress={activeReveal ? previewProgress : 1}
                gridSize={q.imageRevealTiles}
                intensity={q.imageRevealIntensity}
                animate={!previewing}
              />
            </div>
          )}
          {hasYouTube && (
            <div className="p-3">
              <QuestionMedia url={q.mediaUrl} kind={q.mediaType} autoPlay={false} />
            </div>
          )}
          {activeReveal && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-background/80 px-3 py-2 text-xs backdrop-blur-sm">
              <span className="font-semibold text-foreground">
                {REVEAL_LABELS[activeReveal]} ·{' '}
                {q.imageRevealSec ? `${q.imageRevealSec}s` : `Full timer (${q.timeSec ?? 20}s)`}
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(previewProgress * 100)}
                  onChange={(e) => {
                    setPreviewing(false);
                    setPreviewProgress(Number(e.target.value) / 100);
                  }}
                  aria-label="Preview reveal progress"
                  className="h-1.5 w-24 accent-primary"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="h-7 gap-1 px-2 text-xs"
                  onClick={() => {
                    setPreviewProgress(0);
                    setPreviewing(true);
                  }}
                >
                  {previewing ? <RotateCcw className="size-3" /> : <Play className="size-3" />}
                  {previewing ? 'Restart' : 'Preview'}
                </Button>
              </div>
            </div>
          )}
          <div className="absolute right-3 top-3 flex gap-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
            <Button type="button" size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
              Replace
            </Button>
            <Button type="button" size="sm" variant="destructive" onClick={() => ops.clearMedia()}>
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="group flex aspect-[16/8] w-full flex-col items-center justify-center gap-2.5 rounded-2xl border border-border/70 bg-gradient-to-br from-secondary/50 via-muted/40 to-muted/10 p-6 transition-all hover:border-primary/50 hover:from-secondary/80 hover:shadow-sm"
        >
          <span className="flex size-13 items-center justify-center rounded-2xl bg-[var(--surface2)] text-primary shadow-sm ring-1 ring-border/60 transition-transform group-hover:scale-105">
            <ImagePlus className="size-6" />
          </span>
          <span className="text-sm font-bold text-foreground">
            {label ?? 'Add an image, GIF, video or audio'}
          </span>
          <span className="text-xs text-muted-foreground">
            Search providers or paste a link — no upload needed
          </span>
        </button>
      )}

      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        allow={allow}
        onPick={(m) => {
          if (m.kind === 'image') ops.setImage(m.url);
          else ops.setYouTube(m.kind, m.url);
        }}
      />
    </div>
  );
}
