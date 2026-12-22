import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  ChevronDown,
  Clock,
  Dices,
  Eye,
  Film,
  Globe,
  Headphones,
  Image as ImageIcon,
  Languages,
  LayoutGrid,
  List,
  ListOrdered,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  ToggleLeft,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { sound } from '@/lib/sound';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuthFetch } from '@/hooks/useAuthFetch';
import { cn } from '@/lib/utils';
import type {
  GeoPoint,
  ImageRevealIntensity,
  ImageRevealMode,
  ImportQuestion,
  QuestionSoundEffect,
} from '@/types';

interface BankSource {
  source: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
}

type QuestionOrigin = 'builtin' | 'custom';

interface OriginFacets {
  categories: Array<{ name: string; count: number }>;
  tags: Array<{ name: string; count: number }>;
}

interface BankMeta {
  sources: BankSource[];
  total: number;
  originCounts?: { builtin: number; custom: number };
  categories: Array<{ name: string; count: number }>;
  tags?: Array<{ name: string; count: number }>;
  metaByOrigin?: { builtin: OriginFacets; custom: OriginFacets };
}

interface BankQuestion {
  id: number;
  category: string;
  difficulty: string;
  type: string;
  text: string;
  origin?: QuestionOrigin;
  correct?: string;
  correctFr?: string;
  incorrect?: string[];
  incorrectFr?: string[];
  textFr?: string;
  geo?: GeoPoint;
  spaceZoomMode?: 'speed' | 'first_correct';
  tags?: string[];
  imageUrl?: string;
  imageReveal?: ImageRevealMode;
  imageRevealSec?: number;
  imageRevealTiles?: number;
  imageRevealIntensity?: ImageRevealIntensity;
  mediaUrl?: string;
  mediaType?: 'audio' | 'video';
  soundEffect?: QuestionSoundEffect;
  options?: string[];
  optionsFr?: string[];
  matches?: string[];
  matchesFr?: string[];
  correctIndices?: number[];
  rangeMin?: number;
  rangeMax?: number;
}

interface Props {
  /** The quiz's language: map questions have French text too. */
  language: string;
  onAdd: (questions: ImportQuestion[]) => void;
  onClose: () => void;
}

type ViewMode = 'grid' | 'list';

const ALL = 'all';
const DEFAULT_RANDOM_COUNT = 10;
const MAX_RANDOM_COUNT = 200;
const FILTERS_STORAGE_KEY = 'quizz:bank-filters-v1';
const VIEW_STORAGE_KEY = 'quizz:bank-view-v1';
const RANDOM_COUNT_STORAGE_KEY = 'quizz:bank-random-count-v1';

interface SavedFilters {
  source?: string;
  category?: string;
  categories?: string[];
  difficulty?: string;
  difficulties?: string[];
  type?: string;
  types?: string[];
  media?: string;
  mediaFilters?: string[];
  lang?: string;
  tag?: string;
  search?: string;
}

function loadSavedFilters(): SavedFilters {
  try {
    const raw = localStorage.getItem(FILTERS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SavedFilters;
  } catch {
    return {};
  }
}

function loadSavedView(): ViewMode {
  try {
    const raw = localStorage.getItem(VIEW_STORAGE_KEY);
    return raw === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
}

function loadSavedRandomCount(): number {
  try {
    const parsed = Number.parseInt(localStorage.getItem(RANDOM_COUNT_STORAGE_KEY) ?? '', 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= MAX_RANDOM_COUNT) return parsed;
  } catch {
    /* ignore storage quota / private mode */
  }
  return DEFAULT_RANDOM_COUNT;
}

const DIFFICULTIES = [
  { value: 'easy', label: 'Easy', className: 'border-emerald-300 bg-emerald-50 text-emerald-800' },
  { value: 'medium', label: 'Medium', className: 'border-amber-300 bg-amber-50 text-amber-800' },
  { value: 'hard', label: 'Hard', className: 'border-rose-300 bg-rose-50 text-rose-800' },
] as const;

const TYPES = [
  {
    value: 'multiple',
    label: 'Multiple choice',
    short: 'Choice',
    icon: LayoutGrid,
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
    thumbBg: 'from-sky-50 to-indigo-50',
  },
  {
    value: 'boolean',
    label: 'True / False',
    short: 'True / False',
    icon: ToggleLeft,
    badge: 'bg-teal-50 text-teal-800 border-teal-200',
    thumbBg: 'from-teal-50 to-emerald-50',
  },
  {
    value: 'multi_select',
    label: 'Multi-select',
    short: 'Multi',
    icon: Check,
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    thumbBg: 'from-indigo-50 to-sky-50',
  },
  {
    value: 'geo',
    label: 'Map',
    short: 'Map',
    icon: MapPin,
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    thumbBg: 'from-emerald-50 to-lime-50',
  },
  {
    value: 'space_zoom',
    label: 'Space Zoom',
    short: 'Space',
    icon: MapPin,
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
    thumbBg: 'from-slate-900/10 to-sky-50',
  },
  {
    value: 'ordering',
    label: 'Put in order',
    short: 'Order',
    icon: ListOrdered,
    badge: 'bg-violet-50 text-violet-800 border-violet-200',
    thumbBg: 'from-violet-50 to-purple-50',
  },
  {
    value: 'matching',
    label: 'Match pairs',
    short: 'Match',
    icon: ArrowLeftRight,
    badge: 'bg-orange-50 text-orange-800 border-orange-200',
    thumbBg: 'from-orange-50 to-amber-50',
  },
  {
    value: 'closest_to',
    label: 'Closest number',
    short: 'Closest',
    icon: SlidersHorizontal,
    badge: 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200',
    thumbBg: 'from-fuchsia-50 to-pink-50',
  },
] as const;

const MEDIA_FILTERS = [
  { value: 'image', label: 'Picture', icon: ImageIcon },
  { value: 'reveal', label: 'Reveal', icon: Sparkles },
  { value: 'video', label: 'Video', icon: Film },
  { value: 'audio', label: 'Audio', icon: Headphones },
] as const;

const SEARCH_DELAY_MS = 220;

function typeMeta(type: string) {
  return TYPES.find((t) => t.value === type) ?? TYPES[0];
}

function difficultyBadgeClass(difficulty: string) {
  return (
    DIFFICULTIES.find((d) => d.value === difficulty)?.className ??
    'border-border bg-muted text-muted-foreground'
  );
}

function originBadge(origin?: QuestionOrigin) {
  if (origin === 'custom') {
    return (
      <span className="rounded-full border border-amber-300/80 bg-amber-50 px-1.5 py-px text-[10px] font-medium text-amber-900">
        Added
      </span>
    );
  }
  return (
    <span className="rounded-full border border-border/80 bg-muted px-1.5 py-px text-[10px] font-medium text-muted-foreground">
      Built-in
    </span>
  );
}

/** "Entertainment: Film" reads better as "Film" in filters and tags. */
function categoryLabel(name: string): string {
  return name.replace(/^(Entertainment|Science): /, '');
}

function questionText(q: BankQuestion, language: string): string {
  return language.startsWith('fr') && q.textFr ? q.textFr : q.text;
}

function answerPeek(q: BankQuestion): string {
  if (q.type === 'multi_select') {
    const count = q.correctIndices?.length ?? 0;
    return `${count} correct answer${count === 1 ? '' : 's'}`;
  }
  if (q.type === 'ordering') return `${q.options?.length ?? 0} steps to order`;
  if (q.type === 'matching') return `${q.options?.length ?? 0} pairs to match`;
  if (q.type === 'closest_to') {
    return `Target: ${q.correct ?? '—'} (${q.rangeMin ?? 0}–${q.rangeMax ?? 100})`;
  }
  if (q.type === 'geo' && q.geo) {
    return `${q.geo.lat.toFixed(1)}°, ${q.geo.lng.toFixed(1)}°`;
  }
  return q.correct ? `Answer: ${q.correct}` : '';
}

function toQuizQuestion(q: BankQuestion, language: string): ImportQuestion {
  const rawTags = [categoryLabel(q.category), q.difficulty, ...(q.tags ?? [])];
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const t of rawTags) {
    const clean = t.trim();
    const key = clean.toLowerCase();
    if (clean && !seen.has(key)) {
      seen.add(key);
      tags.push(clean);
    }
    if (tags.length >= 12) break;
  }
  const shared = {
    text: questionText(q, language),
    baseScore: 500,
    timeSec: q.imageReveal ? 25 : 20,
    tags,
    imageUrl: q.imageUrl,
    imageReveal: q.imageReveal,
    imageRevealSec: q.imageRevealSec,
    imageRevealTiles: q.imageRevealTiles,
    imageRevealIntensity: q.imageRevealIntensity,
    mediaUrl: q.mediaUrl,
    mediaType: q.mediaType,
    soundEffect: q.soundEffect,
  };
  if (q.type === 'multi_select') {
    const useFrOpts = language === 'fr' && Array.isArray(q.optionsFr) && q.optionsFr.length > 0;
    return {
      ...shared,
      options: useFrOpts ? (q.optionsFr ?? []) : (q.options ?? []),
      correctIndex: q.correctIndices?.[0] ?? 0,
      correctIndices: q.correctIndices ?? [],
      questionType: 'multi_select',
    };
  }
  if (q.type === 'space_zoom') {
    const useFr = language === 'fr' && Boolean(q.correctFr);
    const correctAns = useFr ? (q.correctFr ?? '') : (q.correct ?? '');
    const wrongAns = useFr ? (q.incorrectFr ?? q.incorrect ?? []) : (q.incorrect ?? []);
    const opts = [correctAns, ...wrongAns].filter(Boolean);
    const correctIndex = Math.floor(Math.random() * Math.max(1, opts.length));
    const shuffled = [...wrongAns].filter(Boolean);
    shuffled.splice(correctIndex, 0, correctAns);
    return {
      ...shared,
      options: shuffled.length >= 2 ? shuffled : ['', '', '', ''],
      correctIndex: shuffled.length >= 2 ? correctIndex : 0,
      geo: q.geo,
      spaceZoomMode: q.spaceZoomMode ?? 'speed',
      questionType: 'space_zoom',
    };
  }
  if (q.type === 'geo') {
    return { ...shared, options: [], correctIndex: 0, geo: q.geo, questionType: 'geo' };
  }
  if (q.type === 'ordering') {
    const useFrOpts = language === 'fr' && Array.isArray(q.optionsFr) && q.optionsFr.length > 0;
    return {
      ...shared,
      options: useFrOpts ? (q.optionsFr ?? []) : (q.options ?? []),
      correctIndex: 0,
      questionType: 'ordering',
    };
  }
  if (q.type === 'matching') {
    const useFrOpts = language === 'fr' && Array.isArray(q.optionsFr) && q.optionsFr.length > 0;
    const useFrMatches = language === 'fr' && Array.isArray(q.matchesFr) && q.matchesFr.length > 0;
    return {
      ...shared,
      options: useFrOpts ? (q.optionsFr ?? []) : (q.options ?? []),
      matches: useFrMatches ? (q.matchesFr ?? []) : (q.matches ?? []),
      correctIndex: 0,
      questionType: 'matching',
    };
  }
  if (q.type === 'closest_to') {
    return {
      ...shared,
      options: [],
      correctIndex: 0,
      correctAnswer: q.correct ?? '0',
      rangeMin: q.rangeMin ?? 0,
      rangeMax: q.rangeMax ?? 100,
      questionType: 'closest_to',
    };
  }
  const useFr = language === 'fr' && Boolean(q.correctFr);
  const correct = useFr ? (q.correctFr ?? '') : (q.correct ?? '');
  const incorrect = useFr ? (q.incorrectFr ?? q.incorrect ?? []) : (q.incorrect ?? []);
  if (q.type === 'boolean' || q.type === 'true_false') {
    const isTrue = (q.correct ?? '').toLowerCase() === 'true' || correct.toLowerCase() === 'vrai';
    return {
      ...shared,
      options: language === 'fr' ? ['Vrai', 'Faux'] : ['True', 'False'],
      correctIndex: isTrue ? 0 : 1,
      questionType: 'true_false',
    };
  }
  // The correct answer must not always land in the same slot of the editor.
  const correctIndex = Math.floor(Math.random() * (incorrect.length + 1));
  const options = [...incorrect];
  options.splice(correctIndex, 0, correct);
  return { ...shared, options, correctIndex, questionType: 'multiple_choice' };
}

/** Visual mini-thumbnail showing the question's real media or a schematic of its type. */
function QuestionThumbnail({ q, compact = false }: { q: BankQuestion; compact?: boolean }) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = typeMeta(q.type);
  const Icon = meta.icon;

  // 1. Actual image thumbnail (with reveal badge when applicable)
  if (q.imageUrl && !imgFailed) {
    return (
      <div
        className={cn(
          'relative overflow-hidden bg-muted',
          compact ? 'h-12 w-18 shrink-0 rounded-md border border-border/70' : 'h-24 w-full',
        )}
      >
        <img
          src={q.imageUrl}
          alt={q.text}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={cn(
            'size-full object-cover transition-transform duration-200 group-hover:scale-[1.03]',
            q.imageReveal === 'blur' && 'blur-[1.5px]',
          )}
        />
        {q.imageReveal && (
          <span
            className={cn(
              'absolute inline-flex items-center gap-0.5 rounded bg-black/70 font-medium text-white backdrop-blur-xs',
              compact
                ? 'right-1 bottom-1 px-1 py-px text-[9px] leading-tight'
                : 'top-1.5 right-1.5 px-1.5 py-0.5 text-[10px] capitalize',
            )}
          >
            <Sparkles className={compact ? 'size-2.5' : 'size-3'} />
            {compact ? '' : q.imageReveal}
          </span>
        )}
        {!compact && q.soundEffect && (
          <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-white backdrop-blur-xs">
            <Volume2 className="size-3" /> {q.soundEffect}
          </span>
        )}
      </div>
    );
  }

  // 2. Video media tile
  if (q.mediaType === 'video') {
    return (
      <div
        className={cn(
          'relative flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-white',
          compact ? 'h-12 w-18 shrink-0 rounded-md border border-border/70' : 'h-24 w-full gap-1',
        )}
      >
        <Film className={compact ? 'size-5 opacity-90' : 'size-7 opacity-90'} />
        {!compact && (
          <span className="text-[10px] font-medium tracking-wider uppercase opacity-75">
            Video clip
          </span>
        )}
      </div>
    );
  }

  // 3. Audio media tile
  if (q.mediaType === 'audio') {
    return (
      <div
        className={cn(
          'relative flex flex-col items-center justify-center bg-gradient-to-br from-amber-100 to-orange-100 text-amber-900',
          compact ? 'h-12 w-18 shrink-0 rounded-md border border-border/70' : 'h-24 w-full gap-1.5',
        )}
      >
        {compact ? (
          <Headphones className="size-5" />
        ) : (
          <>
            <div className="flex items-end gap-1">
              {[10, 20, 14, 24, 16, 22, 12, 18].map((h, idx) => (
                <span
                  key={`bar-${idx}-${h}`}
                  className="w-1.5 rounded-full bg-amber-600/70"
                  style={{ height: `${h}px` }}
                />
              ))}
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium tracking-wider uppercase">
              <Headphones className="size-3" /> Audio clip
            </span>
          </>
        )}
      </div>
    );
  }

  // Compact icon thumbnail for list mode (for non-media question types)
  if (compact) {
    return (
      <div
        className={cn(
          'flex h-12 w-18 shrink-0 items-center justify-center rounded-md border border-border/70 bg-gradient-to-br',
          meta.thumbBg,
        )}
      >
        <Icon className="size-5 opacity-75" />
      </div>
    );
  }

  // Full schematic mini-preview thumbnails for grid mode
  if (q.type === 'space_zoom') {
    return (
      <div className="relative flex h-24 w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-sky-950 to-slate-900">
        <div className="flex size-11 items-center justify-center rounded-full border border-emerald-400/70 shadow-[0_0_20px_rgba(52,211,153,0.4)]">
          <span className="size-2 rounded-full bg-emerald-400" />
        </div>
        <span className="mt-1.5 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-sky-200 uppercase">
          Space Zoom
        </span>
      </div>
    );
  }
  if (q.type === 'geo') {
    return (
      <div className="relative flex h-24 w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-50 via-teal-50 to-lime-50">
        {/* Stylized map grid lines */}
        <div
          className="absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(39,57,24,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(39,57,24,0.18) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div className="relative flex flex-col items-center gap-1">
          <span className="flex size-9 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm ring-4 ring-emerald-200/70">
            <MapPin className="size-4" />
          </span>
          {q.geo && (
            <span className="rounded bg-white/85 px-1.5 py-0.5 font-mono text-[10px] text-emerald-950 shadow-xs">
              {q.geo.lat.toFixed(1)}°, {q.geo.lng.toFixed(1)}°
            </span>
          )}
        </div>
      </div>
    );
  }

  if (q.type === 'boolean') {
    const isTrue = q.correct === 'True';
    return (
      <div className="flex h-24 w-full items-center justify-center gap-2.5 bg-gradient-to-br from-teal-50 to-emerald-50 px-4">
        <div
          className={cn(
            'flex flex-1 flex-col items-center justify-center rounded-lg border py-2.5 text-xs font-semibold transition-colors',
            isTrue
              ? 'border-emerald-500 bg-emerald-600 text-white shadow-xs'
              : 'border-border/70 bg-white/80 text-muted-foreground',
          )}
        >
          True
        </div>
        <div
          className={cn(
            'flex flex-1 flex-col items-center justify-center rounded-lg border py-2.5 text-xs font-semibold transition-colors',
            !isTrue
              ? 'border-rose-500 bg-rose-600 text-white shadow-xs'
              : 'border-border/70 bg-white/80 text-muted-foreground',
          )}
        >
          False
        </div>
      </div>
    );
  }

  if (q.type === 'ordering') {
    const steps = (q.options ?? []).slice(0, 3);
    return (
      <div className="flex h-24 w-full flex-col justify-center gap-1.5 bg-gradient-to-br from-violet-50 to-purple-50 px-3.5 py-2">
        {steps.map((item, idx) => (
          <div
            key={`ord-${item}`}
            className="flex items-center gap-1.5 rounded bg-white/90 px-2 py-0.5 text-[10px] text-foreground/85 shadow-xs"
          >
            <span className="flex size-3.5 shrink-0 items-center justify-center rounded-full bg-violet-600 text-[9px] font-semibold text-white">
              {idx + 1}
            </span>
            <span className="truncate">{item}</span>
          </div>
        ))}
        {(q.options?.length ?? 0) > 3 && (
          <span className="pl-5 text-[9px] font-medium text-violet-700/80">
            +{(q.options?.length ?? 0) - 3} more
          </span>
        )}
      </div>
    );
  }

  if (q.type === 'matching') {
    const pairs = (q.options ?? []).slice(0, 2);
    return (
      <div className="flex h-24 w-full flex-col justify-center gap-2 bg-gradient-to-br from-orange-50 to-amber-50 px-3 py-2">
        {pairs.map((left, idx) => (
          <div key={`pair-${left}`} className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
            <span className="truncate rounded bg-white/90 px-1.5 py-1 text-center text-[10px] font-medium text-foreground/85 shadow-xs">
              {left}
            </span>
            <ArrowLeftRight className="size-3 text-orange-500" />
            <span className="truncate rounded bg-orange-100/90 px-1.5 py-1 text-center text-[10px] font-medium text-orange-900 shadow-xs">
              {q.matches?.[idx] ?? '…'}
            </span>
          </div>
        ))}
        {(q.options?.length ?? 0) > 2 && (
          <span className="text-center text-[9px] font-medium text-orange-800/80">
            +{(q.options?.length ?? 0) - 2} more pairs
          </span>
        )}
      </div>
    );
  }

  if (q.type === 'closest_to') {
    const min = q.rangeMin ?? 0;
    const max = q.rangeMax ?? 100;
    const target = Number(q.correct);
    const pct =
      Number.isFinite(target) && max > min
        ? Math.min(100, Math.max(0, ((target - min) / (max - min)) * 100))
        : 50;
    return (
      <div className="flex h-24 w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-fuchsia-50 to-pink-50 px-4">
        <span className="rounded-md bg-fuchsia-600 px-2 py-0.5 font-mono text-xs font-semibold text-white shadow-xs">
          {q.correct ?? '—'}
        </span>
        <div className="w-full">
          <div className="relative h-2 w-full rounded-full bg-fuchsia-200/80">
            <div
              className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-fuchsia-600 shadow-sm"
              style={{ left: `${pct}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between font-mono text-[10px] text-fuchsia-900/75">
            <span>{min}</span>
            <span>{max}</span>
          </div>
        </div>
      </div>
    );
  }

  // Default: Multiple choice 2x2 option mini-grid
  const previewOptions = [
    ...(q.correct ? [{ text: q.correct, correct: true }] : []),
    ...(q.incorrect ?? []).slice(0, 3).map((text) => ({ text, correct: false })),
  ].slice(0, 4);
  const dotColors = ['bg-sky-500', 'bg-amber-500', 'bg-rose-500', 'bg-emerald-500'];

  return (
    <div className="grid h-24 w-full grid-cols-2 grid-rows-2 gap-1.5 bg-gradient-to-br from-sky-50 to-indigo-50/70 p-2.5">
      {previewOptions.map((opt, idx) => (
        <div
          key={`opt-${opt.text}-${idx}`}
          className={cn(
            'flex items-center gap-1.5 overflow-hidden rounded-md border px-2 text-[10px] leading-tight shadow-2xs',
            opt.correct
              ? 'border-emerald-300 bg-emerald-50/95 font-medium text-emerald-950'
              : 'border-border/60 bg-white/90 text-foreground/80',
          )}
        >
          <span
            className={cn(
              'size-1.5 shrink-0 rounded-full',
              opt.correct ? 'bg-emerald-600' : dotColors[idx % dotColors.length],
            )}
          />
          <span className="truncate">{opt.text}</span>
        </div>
      ))}
    </div>
  );
}

/** Multi-select dropdown for picking one or more topics at once. */
function TopicMultiSelect({
  options,
  selected,
  onChange,
}: {
  options: Array<{ name: string; count: number }>;
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => categoryLabel(o.name).toLowerCase().includes(q));
  }, [options, query]);

  const selectedSet = useMemo(() => new Set(selected), [selected]);

  function toggleTopic(name: string) {
    if (selectedSet.has(name)) onChange(selected.filter((x) => x !== name));
    else onChange([...selected, name]);
  }

  const label =
    selected.length === 0
      ? 'All topics'
      : selected.length === 1
        ? categoryLabel(selected[0])
        : `${selected.length} topics`;

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="Topics"
        className={cn(
          'flex h-9 w-48 cursor-pointer items-center justify-between gap-2 rounded-md border bg-[var(--surface2)] px-3 text-sm transition-colors outline-none hover:border-foreground/30 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
          selected.length > 0 ? 'border-primary/60 font-medium text-foreground' : 'border-input',
        )}
      >
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          <span className="truncate">{label}</span>
          {selected.length > 1 && (
            <span className="shrink-0 rounded-full bg-secondary px-1.5 py-px text-[10px] font-semibold text-secondary-foreground">
              {selected.length}
            </span>
          )}
        </span>
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-muted-foreground transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && (
        <div className="absolute top-full left-0 z-50 mt-1.5 flex w-64 flex-col overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-lg">
          {options.length > 6 && (
            <div className="border-b border-border p-1.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter topics…"
                  className="h-7 w-full rounded-sm border border-input bg-[var(--surface2)] pr-2 pl-7 text-xs outline-none focus:border-ring"
                />
              </div>
            </div>
          )}
          <div className="max-h-64 overflow-y-auto p-1">
            {filtered.map((c) => {
              const checked = selectedSet.has(c.name);
              return (
                <button
                  key={c.name}
                  type="button"
                  role="option"
                  aria-selected={checked}
                  onClick={() => toggleTopic(c.name)}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-muted',
                    checked && 'bg-secondary/45 font-medium text-foreground',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors',
                      checked
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input bg-[var(--surface2)]',
                    )}
                  >
                    {checked && <Check className="size-3 stroke-[2.5]" />}
                  </span>
                  <span className="flex-1 truncate">{categoryLabel(c.name)}</span>
                  <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                    {c.count}
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="px-2 py-4 text-center text-xs text-muted-foreground">No matching topics</p>
            )}
          </div>
          {selected.length > 0 && (
            <div className="flex items-center justify-between border-t border-border bg-muted/40 px-2.5 py-1.5">
              <span className="text-[11px] text-muted-foreground">
                {selected.length} selected
              </span>
              <button
                type="button"
                onClick={() => onChange([])}
                className="cursor-pointer text-[11px] font-medium text-primary hover:underline"
              >
                Clear topics
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Detailed inspector panel shown inside the right side of the fixed-height modal. */
function QuestionPreviewPanel({
  q,
  language,
  isSelected,
  onToggleSelect,
  onClose,
}: {
  q: BankQuestion;
  language: string;
  isSelected: boolean;
  onToggleSelect: () => void;
  onClose: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = typeMeta(q.type);
  const Icon = meta.icon;

  // Reset image failure state when inspecting a different question
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset when question id changes
  useEffect(() => {
    setImgFailed(false);
  }, [q.id]);

  return (
    <aside className="flex w-full shrink-0 flex-col border-t border-border bg-[var(--surface2)] md:h-full md:w-[330px] md:border-t-0 md:border-l">
      <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-2.5">
        <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Question preview
        </span>
        <Button type="button" variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close preview">
          <X className="size-4" />
        </Button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* Badges */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium',
              meta.badge,
            )}
          >
            <Icon className="size-3" /> {meta.label}
          </span>
          <span
            className={cn(
              'rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize',
              difficultyBadgeClass(q.difficulty),
            )}
          >
            {q.difficulty}
          </span>
          {q.textFr && (
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-800">
              <Languages className="size-3" /> EN / FR
            </span>
          )}
          {originBadge(q.origin)}
        </div>

        {/* Media Preview */}
        {q.imageUrl && !imgFailed ? (
          <div className="overflow-hidden rounded-lg border border-border bg-muted">
            <img
              src={q.imageUrl}
              alt={q.text}
              onError={() => setImgFailed(true)}
              className="max-h-44 w-full object-cover"
            />
            {(q.imageReveal || q.soundEffect) && (
              <div className="flex flex-wrap items-center gap-2 border-t border-border bg-muted/50 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                {q.imageReveal && (
                  <span className="inline-flex items-center gap-1 capitalize">
                    <Sparkles className="size-3" /> Reveal: {q.imageReveal}
                    {q.imageRevealSec ? ` (${q.imageRevealSec}s)` : ''}
                  </span>
                )}
                {q.soundEffect && (
                  <span className="inline-flex items-center gap-1 capitalize">
                    <Volume2 className="size-3" /> {q.soundEffect}
                  </span>
                )}
              </div>
            )}
          </div>
        ) : q.mediaType ? (
          <QuestionThumbnail q={q} />
        ) : null}

        {/* Question text (EN + FR if bilingual) */}
        <div className="space-y-2">
          <div>
            <div className="mb-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {language.startsWith('fr') && q.textFr ? 'Selected (FR)' : 'Question'}
            </div>
            <p className="text-sm leading-snug font-medium text-foreground">
              {questionText(q, language)}
            </p>
          </div>
          {q.textFr && (
            <div className="rounded-md border border-border/70 bg-muted/40 p-2.5">
              <div className="mb-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {language.startsWith('fr') ? 'English' : 'French (FR)'}
              </div>
              <p className="text-xs leading-snug text-foreground/85">
                {language.startsWith('fr') ? q.text : q.textFr}
              </p>
            </div>
          )}
        </div>

        {/* Answer key breakdown */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            Answer key
          </div>

          {q.type === 'multi_select' && (
            <div className="space-y-1.5">
              {(q.options ?? []).map((opt, idx) => {
                const isRight = q.correctIndices?.includes(idx) ?? false;
                return (
                  <div
                    key={opt}
                    className={cn(
                      'flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-xs',
                      isRight
                        ? 'border-emerald-300 bg-emerald-50 font-medium text-emerald-900'
                        : 'border-border/70 bg-muted/30 text-muted-foreground',
                    )}
                  >
                    {isRight && <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />}
                    <span>{opt}</span>
                  </div>
                );
              })}
            </div>
          )}

          {q.type === 'multiple' && (
            <div className="space-y-1.5">
              {q.correct && (
                <div className="flex items-start gap-2 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-900">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                  <span>{q.correct}</span>
                </div>
              )}
              {(q.incorrect ?? []).map((opt) => (
                <div
                  key={opt}
                  className="rounded-md border border-border/70 bg-muted/30 px-2.5 py-1.5 text-xs text-muted-foreground"
                >
                  {opt}
                </div>
              ))}
            </div>
          )}

          {q.type === 'boolean' && (
            <div className="grid grid-cols-2 gap-2">
              {['True', 'False'].map((val) => {
                const isRight = q.correct === val;
                return (
                  <div
                    key={val}
                    className={cn(
                      'flex items-center justify-center gap-1 rounded-md border py-2 text-xs font-medium',
                      isRight
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : 'border-border/70 bg-muted/30 text-muted-foreground',
                    )}
                  >
                    {isRight && <Check className="size-3.5 text-emerald-600" />}
                    {val}
                  </div>
                );
              })}
            </div>
          )}

          {q.type === 'ordering' && (
            <div className="space-y-1.5">
              {(q.options ?? []).map((step, idx) => (
                <div
                  key={`preview-ord-${step}`}
                  className="flex items-center gap-2 rounded-md border border-violet-200 bg-violet-50/70 px-2.5 py-1.5 text-xs text-violet-950"
                >
                  <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-violet-600 text-[10px] font-semibold text-white">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          )}

          {q.type === 'matching' && (
            <div className="space-y-1.5">
              {(q.options ?? []).map((left, idx) => (
                <div
                  key={`preview-pair-${left}`}
                  className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 text-xs"
                >
                  <span className="rounded border border-border bg-muted/40 px-2 py-1 text-center font-medium">
                    {left}
                  </span>
                  <ArrowLeftRight className="size-3 text-orange-500" />
                  <span className="rounded border border-orange-200 bg-orange-50 px-2 py-1 text-center font-medium text-orange-950">
                    {q.matches?.[idx] ?? '—'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {q.type === 'closest_to' && (
            <div className="rounded-lg border border-fuchsia-200 bg-fuchsia-50/70 p-3">
              <div className="text-center font-mono text-lg font-semibold text-fuchsia-950">
                {q.correct ?? '—'}
              </div>
              <div className="mt-1 text-center text-[11px] text-fuchsia-800">
                Accepted range: {q.rangeMin ?? 0} to {q.rangeMax ?? 100}
              </div>
            </div>
          )}

          {q.type === 'geo' && q.geo && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
              <MapPin className="size-4 shrink-0 text-emerald-600" />
              <span className="font-mono">
                lat {q.geo.lat.toFixed(4)}, lng {q.geo.lng.toFixed(4)}
              </span>
            </div>
          )}
        </div>

        {/* Category & Tags */}
        <div className="space-y-1.5 border-t border-border/70 pt-3">
          <div className="text-xs text-muted-foreground">
            Topic: <span className="font-medium text-foreground">{categoryLabel(q.category)}</span>
          </div>
          {q.tags && q.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {q.tags.map((t) => (
                <span
                  key={t}
                  className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-border p-3">
        <Button
          type="button"
          className="w-full"
          variant={isSelected ? 'outline' : 'default'}
          onClick={onToggleSelect}
        >
          {isSelected ? (
            <>
              <Check className="size-4" /> Selected (click to remove)
            </>
          ) : (
            'Select this question'
          )}
        </Button>
      </div>
    </aside>
  );
}

export function QuestionBankDialog({ language, onAdd, onClose }: Props) {
  const api = useAuthFetch();
  const initialFilters = useMemo(() => loadSavedFilters(), []);
  const [meta, setMeta] = useState<BankMeta | null>(null);
  const [error, setError] = useState('');
  const [source, setSource] = useState(initialFilters.source ?? ALL);
  const [categories, setCategories] = useState<string[]>(() => {
    if (Array.isArray(initialFilters.categories)) return initialFilters.categories;
    if (initialFilters.category && initialFilters.category !== ALL) return [initialFilters.category];
    return [];
  });
  const [difficulties, setDifficulties] = useState<string[]>(() => {
    if (Array.isArray(initialFilters.difficulties)) return initialFilters.difficulties;
    if (initialFilters.difficulty && initialFilters.difficulty !== ALL) {
      return [initialFilters.difficulty];
    }
    return [];
  });
  const [types, setTypes] = useState<string[]>(() => {
    if (Array.isArray(initialFilters.types)) return initialFilters.types;
    if (initialFilters.type && initialFilters.type !== ALL) return [initialFilters.type];
    return [];
  });
  const [mediaFilters, setMediaFilters] = useState<string[]>(() => {
    if (Array.isArray(initialFilters.mediaFilters)) return initialFilters.mediaFilters;
    if (initialFilters.media && initialFilters.media !== ALL) return [initialFilters.media];
    return [];
  });
  const [lang, setLang] = useState(initialFilters.lang ?? ALL);
  const [tag, setTag] = useState(initialFilters.tag ?? ALL);
  const [search, setSearch] = useState(initialFilters.search ?? '');
  const [viewMode, setViewMode] = useState<ViewMode>(() => loadSavedView());
  const [randomCount, setRandomCount] = useState<number>(() => loadSavedRandomCount());
  const [results, setResults] = useState<BankQuestion[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Map<number, BankQuestion>>(new Map());
  const [previewId, setPreviewId] = useState<number | null>(null);
  const [configuringImport, setConfiguringImport] = useState(false);
  const [defaultTimeSec, setDefaultTimeSec] = useState(20);
  const [defaultAnswerShowSec, setDefaultAnswerShowSec] = useState<number | null>(null);
  const [defaultBaseScore, setDefaultBaseScore] = useState(500);
  const [defaultSound, setDefaultSound] = useState<'keep' | 'none' | QuestionSoundEffect>('keep');
  const [defaultRevealSec, setDefaultRevealSec] = useState<'match' | number>('match');
  const [defaultSpaceZoomMode, setDefaultSpaceZoomMode] = useState<
    'keep' | 'speed' | 'first_correct'
  >('keep');

  const selectedHasSpaceZoom = useMemo(
    () => [...selected.values()].some((q) => q.type === 'space_zoom'),
    [selected],
  );
  const selectedHasReveal = useMemo(
    () => [...selected.values()].some((q) => Boolean(q.imageReveal)),
    [selected],
  );

  async function confirmImportWithDefaults() {
    if (defaultAnswerShowSec !== null) {
      const clamped = Math.max(0, Math.min(60, Math.round(defaultAnswerShowSec)));
      const { ok, data: currentCfg } = await api.get<Record<string, unknown>>('/api/admin/config');
      if (ok && currentCfg) {
        await api.put('/api/admin/config', { ...currentCfg, resultsAutoAdvanceSec: clamped });
      }
    }
    const imported = [...selected.values()].map((q) => {
      const base = toQuizQuestion(q, language);
      const next: ImportQuestion = {
        ...base,
        timeSec: Math.max(5, Math.min(300, Math.round(defaultTimeSec) || 20)),
        baseScore: Math.max(0, Math.round(defaultBaseScore) || 500),
      };
      if (defaultSound === 'none') next.soundEffect = undefined;
      else if (defaultSound !== 'keep') next.soundEffect = defaultSound;
      if (base.imageReveal) {
        next.imageRevealSec =
          defaultRevealSec === 'match'
            ? next.timeSec
            : Math.max(1, Math.min(next.timeSec ?? 20, defaultRevealSec));
      }
      if (base.questionType === 'space_zoom' && defaultSpaceZoomMode !== 'keep') {
        next.spaceZoomMode = defaultSpaceZoomMode;
      }
      return next;
    });
    setConfiguringImport(false);
    onAdd(imported);
  }

  const previewQuestion = useMemo(() => {
    if (previewId === null) return null;
    return results.find((q) => q.id === previewId) ?? selected.get(previewId) ?? null;
  }, [previewId, results, selected]);

  const availableCategories = useMemo(() => {
    if (!meta) return [];
    if (source === 'custom' && meta.metaByOrigin) return meta.metaByOrigin.custom.categories;
    if (source === 'builtin' && meta.metaByOrigin) return meta.metaByOrigin.builtin.categories;
    return meta.categories;
  }, [meta, source]);

  const availableTags = useMemo(() => {
    if (!meta) return [];
    if (source === 'custom' && meta.metaByOrigin) return meta.metaByOrigin.custom.tags;
    if (source === 'builtin' && meta.metaByOrigin) return meta.metaByOrigin.builtin.tags;
    return meta.tags ?? [];
  }, [meta, source]);

  // Reset selected topic/tag if it doesn't exist in the active source tab.
  useEffect(() => {
    if (!meta) return;
    const valid = new Set(availableCategories.map((c) => c.name));
    if (categories.some((c) => !valid.has(c))) {
      setCategories((prev) => prev.filter((c) => valid.has(c)));
    }
    if (tag !== ALL && !availableTags.some((t) => t.name === tag)) {
      setTag(ALL);
    }
  }, [meta, categories, tag, availableCategories, availableTags]);

  const activeFilterCount =
    (source !== ALL ? 1 : 0) +
    categories.length +
    difficulties.length +
    types.length +
    mediaFilters.length +
    (lang !== ALL ? 1 : 0) +
    (tag !== ALL ? 1 : 0) +
    (search.trim().length > 0 ? 1 : 0);

  // Persist filters & view mode so reopening restores your exact setup.
  useEffect(() => {
    try {
      localStorage.setItem(
        FILTERS_STORAGE_KEY,
        JSON.stringify({ source, categories, difficulties, types, mediaFilters, lang, tag, search }),
      );
    } catch {
      /* ignore storage quota / private mode */
    }
  }, [source, categories, difficulties, types, mediaFilters, lang, tag, search]);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, viewMode);
    } catch {
      /* ignore storage quota / private mode */
    }
  }, [viewMode]);

  useEffect(() => {
    try {
      localStorage.setItem(RANDOM_COUNT_STORAGE_KEY, String(randomCount));
    } catch {
      /* ignore storage quota / private mode */
    }
  }, [randomCount]);

  function resetFilters() {
    setSource(ALL);
    setCategories([]);
    setDifficulties([]);
    setTypes([]);
    setMediaFilters([]);
    setLang(ALL);
    setTag(ALL);
    setSearch('');
  }

  const baseQuery = useMemo(() => {
    const params = new URLSearchParams();
    if (source !== ALL) params.set('source', source);
    if (categories.length > 0) params.set('categories', categories.join(','));
    if (difficulties.length > 0) params.set('difficulty', difficulties.join(','));
    if (types.length > 0) params.set('type', types.join(','));
    if (mediaFilters.length > 0) params.set('media', mediaFilters.join(','));
    if (lang !== ALL) params.set('lang', lang);
    if (tag !== ALL) params.set('tag', tag);
    if (search.trim()) params.set('search', search.trim());
    return params;
  }, [source, categories, difficulties, types, mediaFilters, lang, tag, search]);

  useEffect(() => {
    api.get<BankMeta>('/api/admin/question-bank/meta').then(({ ok, data }) => {
      if (ok) setMeta(data);
      else setError('The question bank is not available.');
    });
  }, [api]);

  useEffect(() => {
    let stale = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      const { ok, data } = await api.get<{ total: number; questions: BankQuestion[] }>(
        `/api/admin/question-bank?${baseQuery}`,
      );
      if (stale) return;
      setLoading(false);
      if (!ok) return;
      setResults(data.questions);
      setTotal(data.total);
    }, SEARCH_DELAY_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [api, baseQuery]);

  function toggle(q: BankQuestion) {
    setSelected((prev) => {
      const next = new Map(prev);
      if (!next.delete(q.id)) next.set(q.id, q);
      return next;
    });
  }

  function selectAllVisible() {
    setSelected((prev) => {
      const next = new Map(prev);
      for (const q of results) next.set(q.id, q);
      return next;
    });
  }

  function clearSelection() {
    setSelected(new Map());
  }

  const maxPickable = Math.min(MAX_RANDOM_COUNT, Math.max(1, total));
  const effectiveRandomCount = Math.min(Math.max(1, randomCount || 1), maxPickable);

  async function pickRandom() {
    if (total === 0) return;
    const params = new URLSearchParams(baseQuery);
    params.set('random', '1');
    params.set('limit', String(effectiveRandomCount));
    const { ok, data } = await api.get<{ questions: BankQuestion[] }>(
      `/api/admin/question-bank?${params}`,
    );
    if (!ok) return;
    setSelected((prev) => {
      const next = new Map(prev);
      for (const q of data.questions) next.set(q.id, q);
      return next;
    });
  }

  const allVisibleSelected =
    results.length > 0 && results.every((q) => selected.has(q.id));

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        className="flex h-[min(88vh,820px)] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        {/* Pinned Header */}
        <DialogHeader className="shrink-0 border-b border-border bg-[var(--surface2)] px-5 py-3.5 pr-12">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <DialogTitle className="text-base font-semibold">Question bank</DialogTitle>
                {meta && (
                  <span className="text-xs text-muted-foreground">
                    {meta.total.toLocaleString()} ready-made questions
                  </span>
                )}
              </div>
              <DialogDescription className="text-xs">
                Switch between your added packs and the original built-in questions, then preview
                and select.
              </DialogDescription>
            </div>

            {/* Source Origin Tabs: All / Added / Built-in */}
            <fieldset
              className="inline-flex h-8 items-center rounded-lg border border-input bg-[var(--surface)] p-0.5"
              aria-label="Question source"
            >
              {[
                { value: ALL, label: 'All', count: meta?.total },
                { value: 'custom', label: 'Added packs', count: meta?.originCounts?.custom },
                { value: 'builtin', label: 'Built-in', count: meta?.originCounts?.builtin },
              ].map((tab) => {
                const active = source === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setSource(tab.value)}
                    aria-pressed={active}
                    className={cn(
                      'inline-flex h-full cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors',
                      active
                        ? 'bg-[var(--surface2)] text-foreground shadow-xs ring-1 ring-border/70'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span>{tab.label}</span>
                    {typeof tab.count === 'number' && (
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-px text-[10px] tabular-nums',
                          active
                            ? 'bg-secondary text-secondary-foreground'
                            : 'bg-muted/80 text-muted-foreground',
                        )}
                      >
                        {tab.count.toLocaleString()}
                      </span>
                    )}
                  </button>
                );
              })}
            </fieldset>
          </div>
        </DialogHeader>

        {error ? (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted-foreground">
            {error}
          </div>
        ) : (
          <>
            {/* Pinned Filter Toolbar */}
            <div className="shrink-0 space-y-2.5 border-b border-border bg-[var(--surface)]/55 px-5 py-3">
              {/* Row 1: Search, Topic/Tag popper dropdowns, Random, View toggle */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-48 flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search questions or #tags…"
                    aria-label="Search questions"
                    className="h-9 bg-[var(--surface2)] pr-8 pl-8"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      aria-label="Clear search"
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>

                <TopicMultiSelect
                  options={availableCategories}
                  selected={categories}
                  onChange={setCategories}
                />

                {availableTags.length > 0 && (
                  <Select value={tag} onValueChange={setTag}>
                    <SelectTrigger className="h-9 w-40" aria-label="Tag">
                      <SelectValue placeholder="All tags" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>All tags</SelectItem>
                      {availableTags.map((t) => (
                        <SelectItem key={t.name} value={t.name}>
                          #{t.name} ({t.count})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {/* Pick Random X (respects all active filters & dropdowns) */}
                <div className="inline-flex h-9 items-center overflow-hidden rounded-md border border-input bg-[var(--surface2)]">
                  <button
                    type="button"
                    onClick={pickRandom}
                    disabled={total === 0}
                    title={`Pick ${effectiveRandomCount} random question${effectiveRandomCount === 1 ? '' : 's'} matching current filters`}
                    className="inline-flex h-full cursor-pointer items-center gap-1.5 px-2.5 text-xs font-medium whitespace-nowrap transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Dices className="size-4" />
                    <span className="hidden sm:inline">Pick random</span>
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={maxPickable}
                    value={randomCount}
                    onChange={(e) => {
                      const val = Number.parseInt(e.target.value, 10);
                      if (Number.isNaN(val)) setRandomCount(1);
                      else setRandomCount(Math.min(MAX_RANDOM_COUNT, Math.max(1, val)));
                    }}
                    disabled={total === 0}
                    aria-label="Number of random questions to pick"
                    className="h-full w-13 border-l border-input bg-transparent px-1.5 text-center text-xs font-medium tabular-nums outline-none focus:bg-muted/40 disabled:opacity-50"
                  />
                </div>

                {/* View Mode Toggle: Thumbnail Grid vs List */}
                <fieldset
                  className="inline-flex h-9 items-center rounded-md border border-input bg-[var(--surface2)] p-0.5"
                  aria-label="View mode"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-pressed={viewMode === 'grid'}
                    title="Thumbnail grid view"
                    className={cn(
                      'inline-flex h-full cursor-pointer items-center gap-1 rounded-sm px-2.5 text-xs font-medium transition-colors',
                      viewMode === 'grid'
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <LayoutGrid className="size-3.5" />
                    <span className="hidden sm:inline">Grid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-pressed={viewMode === 'list'}
                    title="List view"
                    className={cn(
                      'inline-flex h-full cursor-pointer items-center gap-1 rounded-sm px-2.5 text-xs font-medium transition-colors',
                      viewMode === 'list'
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <List className="size-3.5" />
                    <span className="hidden sm:inline">List</span>
                  </button>
                </fieldset>
              </div>

              {/* Row 2: One-click Type chips + Difficulty + Media/Language pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTypes([])}
                  aria-pressed={types.length === 0}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                    types.length === 0
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-[var(--surface2)] text-foreground/80 hover:border-foreground/30',
                  )}
                >
                  All types
                </button>
                {TYPES.map((t) => {
                  const Icon = t.icon;
                  const active = types.includes(t.value);
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() =>
                        setTypes((prev) =>
                          prev.includes(t.value)
                            ? prev.filter((x) => x !== t.value)
                            : [...prev, t.value],
                        )
                      }
                      aria-pressed={active}
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                        active
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-[var(--surface2)] text-foreground/80 hover:border-foreground/30',
                      )}
                    >
                      <Icon className="size-3" />
                      {t.short}
                    </button>
                  );
                })}

                <span className="mx-1 hidden h-4 w-px bg-border sm:inline-block" />

                {DIFFICULTIES.map((d) => {
                  const active = difficulties.includes(d.value);
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() =>
                        setDifficulties((prev) =>
                          prev.includes(d.value)
                            ? prev.filter((x) => x !== d.value)
                            : [...prev, d.value],
                        )
                      }
                      aria-pressed={active}
                      className={cn(
                        'cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                        active
                          ? cn(d.className, 'ring-1 ring-current/25')
                          : 'border-border bg-[var(--surface2)] text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                      )}
                    >
                      {d.label}
                    </button>
                  );
                })}

                <span className="mx-1 hidden h-4 w-px bg-border sm:inline-block" />

                {MEDIA_FILTERS.map((m) => {
                  const Icon = m.icon;
                  const active = mediaFilters.includes(m.value);
                  return (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() =>
                        setMediaFilters((prev) =>
                          prev.includes(m.value)
                            ? prev.filter((x) => x !== m.value)
                            : [...prev, m.value],
                        )
                      }
                      aria-pressed={active}
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium transition-colors',
                        active
                          ? 'border-primary bg-secondary text-secondary-foreground'
                          : 'border-border bg-[var(--surface2)] text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                      )}
                    >
                      <Icon className="size-3" />
                      {m.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setLang(lang === 'bilingual' ? ALL : 'bilingual')}
                  aria-pressed={lang === 'bilingual'}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium transition-colors',
                    lang === 'bilingual'
                      ? 'border-indigo-400 bg-indigo-100 text-indigo-900'
                      : 'border-border bg-[var(--surface2)] text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                  )}
                >
                  <Languages className="size-3" />
                  EN+FR
                </button>
              </div>
            </div>

            {/* Middle Split Area: Scrollable Questions + Optional Right Preview Drawer */}
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
              {/* Scrollable Results Container */}
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                {/* Subtle status / quick actions strip */}
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 bg-[var(--bg)] px-5 py-1.5 text-xs text-muted-foreground">
                  <span>
                    {loading
                      ? 'Searching…'
                      : total === 0
                        ? '0 questions found'
                        : results.length < total
                          ? `Showing ${results.length} of ${total.toLocaleString()} questions`
                          : `${total.toLocaleString()} question${total === 1 ? '' : 's'}`}
                  </span>
                  <div className="flex items-center gap-3">
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="inline-flex cursor-pointer items-center gap-1 font-medium text-foreground/80 hover:text-primary"
                      >
                        <RotateCcw className="size-3" /> Reset filters ({activeFilterCount})
                      </button>
                    )}
                    {results.length > 0 && !loading && (
                      <button
                        type="button"
                        onClick={allVisibleSelected ? clearSelection : selectAllVisible}
                        className="cursor-pointer font-medium text-primary hover:underline"
                      >
                        {allVisibleSelected ? 'Deselect all' : `Select shown (${results.length})`}
                      </button>
                    )}
                  </div>
                </div>

                {/* Actual scrolling grid or list */}
                <div className="flex-1 overflow-y-auto bg-[var(--bg)] p-4">
                  {loading ? (
                    viewMode === 'grid' ? (
                      <div
                        className={cn(
                          'grid gap-3',
                          previewQuestion
                            ? 'grid-cols-1 sm:grid-cols-2'
                            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
                        )}
                      >
                        {['a', 'b', 'c', 'd', 'e', 'f'].map((k) => (
                          <div
                            key={`sk-grid-${k}`}
                            className="h-52 animate-pulse rounded-xl border border-border/60 bg-muted/60"
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((k) => (
                          <div
                            key={`sk-list-${k}`}
                            className="h-18 animate-pulse rounded-lg border border-border/60 bg-muted/60"
                          />
                        ))}
                      </div>
                    )
                  ) : results.length === 0 ? (
                    <div className="flex h-full min-h-48 flex-col items-center justify-center gap-2 text-center">
                      <p className="text-sm font-medium text-foreground">
                        No questions match these filters.
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Try clearing your search or switching to another topic or question type.
                      </p>
                      {activeFilterCount > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="mt-1"
                          onClick={resetFilters}
                        >
                          <RotateCcw className="size-3.5" /> Reset filters
                        </Button>
                      )}
                    </div>
                  ) : viewMode === 'grid' ? (
                    /* Thumbnail Grid View */
                    <div
                      className={cn(
                        'grid gap-3',
                        previewQuestion
                          ? 'grid-cols-1 sm:grid-cols-2'
                          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
                      )}
                    >
                      {results.map((q) => {
                        const isSelected = selected.has(q.id);
                        const isPreviewing = previewId === q.id;
                        const meta = typeMeta(q.type);
                        const Icon = meta.icon;
                        return (
                          <div
                            key={q.id}
                            className={cn(
                              'group relative flex flex-col overflow-hidden rounded-xl border bg-[var(--surface2)] text-left transition-all',
                              isSelected
                                ? 'border-primary ring-2 ring-primary/25'
                                : isPreviewing
                                  ? 'border-foreground/50 shadow-sm'
                                  : 'border-border hover:border-foreground/35 hover:shadow-sm',
                            )}
                          >
                            {/* Top Mini-Preview Thumbnail */}
                            <button
                              type="button"
                              onClick={() => toggle(q)}
                              className="relative w-full cursor-pointer text-left focus:outline-none"
                              aria-label={`Select question: ${questionText(q, language)}`}
                            >
                              <QuestionThumbnail q={q} />
                              {/* Checkbox overlay top-left */}
                              <span
                                className={cn(
                                  'absolute top-2 left-2 flex size-5 items-center justify-center rounded-md border shadow-xs transition-colors',
                                  isSelected
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'border-border/80 bg-white/90 text-transparent group-hover:border-primary/60',
                                )}
                              >
                                <Check className="size-3.5 stroke-[2.5]" />
                              </span>
                            </button>

                            {/* Card Body */}
                            <button
                              type="button"
                              onClick={() => toggle(q)}
                              className="flex flex-1 cursor-pointer flex-col p-3 text-left focus:outline-none"
                            >
                              {/* Type + Difficulty + Lang badges */}
                              <div className="mb-1.5 flex flex-wrap items-center gap-1">
                                <span
                                  className={cn(
                                    'inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[10px] font-medium',
                                    meta.badge,
                                  )}
                                >
                                  <Icon className="size-2.5" /> {meta.short}
                                </span>
                                <span
                                  className={cn(
                                    'rounded-full border px-1.5 py-px text-[10px] font-medium capitalize',
                                    difficultyBadgeClass(q.difficulty),
                                  )}
                                >
                                  {q.difficulty}
                                </span>
                                {q.textFr && (
                                  <span className="rounded-full border border-indigo-200 bg-indigo-50 px-1.5 py-px text-[10px] font-medium text-indigo-800">
                                    EN/FR
                                  </span>
                                )}
                              </div>

                              {/* Question text */}
                              <p className="line-clamp-2 text-[13px] leading-snug font-medium text-foreground">
                                {questionText(q, language)}
                              </p>

                              {/* Bottom metadata */}
                              <div className="mt-auto flex items-center gap-1.5 pt-2 pr-8 text-[11px] text-muted-foreground">
                                {originBadge(q.origin)}
                                <span className="truncate">{categoryLabel(q.category)}</span>
                              </div>
                            </button>

                            {/* Quick Inspect Eye button */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewId(isPreviewing ? null : q.id);
                              }}
                              title="Inspect full question & answer"
                              aria-label="Inspect full question & answer"
                              className={cn(
                                'absolute right-2 bottom-2 flex size-7 cursor-pointer items-center justify-center rounded-md border transition-colors',
                                isPreviewing
                                  ? 'border-primary bg-primary text-primary-foreground'
                                  : 'border-border/70 bg-[var(--surface2)] text-muted-foreground hover:border-foreground/40 hover:text-foreground',
                              )}
                            >
                              <Eye className="size-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* List View */
                    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-[var(--surface2)]">
                      {results.map((q) => {
                        const isSelected = selected.has(q.id);
                        const isPreviewing = previewId === q.id;
                        const meta = typeMeta(q.type);
                        const Icon = meta.icon;
                        return (
                          <div
                            key={q.id}
                            className={cn(
                              'group flex items-center gap-3 px-3 py-2.5 transition-colors',
                              isSelected
                                ? 'bg-secondary/35'
                                : isPreviewing
                                  ? 'bg-muted/60'
                                  : 'hover:bg-muted/35',
                            )}
                          >
                            <Checkbox
                              id={`bank-${q.id}`}
                              checked={isSelected}
                              onCheckedChange={() => toggle(q)}
                              aria-label={`Select: ${questionText(q, language)}`}
                            />
                            <button
                              type="button"
                              onClick={() => toggle(q)}
                              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left focus:outline-none"
                            >
                              <QuestionThumbnail q={q} compact />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-foreground">
                                  {questionText(q, language)}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                                  <span>{categoryLabel(q.category)}</span>
                                  {answerPeek(q) && (
                                    <>
                                      <span>·</span>
                                      <span className="truncate">{answerPeek(q)}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </button>

                            <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium',
                                  meta.badge,
                                )}
                              >
                                <Icon className="size-2.5" /> {meta.short}
                              </span>
                              <span
                                className={cn(
                                  'rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize',
                                  difficultyBadgeClass(q.difficulty),
                                )}
                              >
                                {q.difficulty}
                              </span>
                              {q.textFr && (
                                <span className="rounded-full border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-800">
                                  EN/FR
                                </span>
                              )}
                              {originBadge(q.origin)}
                            </div>

                            <button
                              type="button"
                              onClick={() => setPreviewId(isPreviewing ? null : q.id)}
                              title="Inspect full question & answer"
                              aria-label="Inspect full question & answer"
                              className={cn(
                                'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors',
                                isPreviewing
                                  ? 'border-primary bg-primary text-primary-foreground'
                                  : 'border-border/70 bg-[var(--surface2)] text-muted-foreground hover:border-foreground/40 hover:text-foreground',
                              )}
                            >
                              <Eye className="size-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Optional Right-side Question Preview Drawer */}
              {previewQuestion && (
                <QuestionPreviewPanel
                  q={previewQuestion}
                  language={language}
                  isSelected={selected.has(previewQuestion.id)}
                  onToggleSelect={() => toggle(previewQuestion)}
                  onClose={() => setPreviewId(null)}
                />
              )}
            </div>

        {configuringImport ? (
          <div className="absolute inset-0 z-30 flex flex-col bg-background">
            <div className="flex-1 overflow-y-auto px-6 py-6">
              <div className="mx-auto max-w-xl space-y-6">
                <div>
                  <h3 className="text-lg font-extrabold tracking-tight text-foreground">
                    Import defaults
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Apply these defaults to all{' '}
                    <strong>
                      {selected.size} question{selected.size === 1 ? '' : 's'}
                    </strong>{' '}
                    being added. You can still fine-tune any question individually afterwards.
                  </p>
                </div>

                {/* Default question length */}
                <section className="space-y-2">
                  <label
                    htmlFor="bank-default-time"
                    className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-foreground uppercase"
                  >
                    <Clock className="size-3.5 text-muted-foreground" /> Default question length
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[10, 15, 20, 30, 45, 60].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setDefaultTimeSec(sec)}
                        className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          defaultTimeSec === sec
                            ? 'border-transparent bg-primary text-primary-foreground'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                    <div className="ml-1 flex items-center gap-1.5">
                      <Input
                        id="bank-default-time"
                        type="number"
                        min={5}
                        max={300}
                        value={defaultTimeSec}
                        onChange={(e) => setDefaultTimeSec(Number(e.target.value) || 20)}
                        className="h-8 w-20 text-xs font-semibold"
                      />
                      <span className="text-xs text-muted-foreground">sec</span>
                    </div>
                  </div>
                </section>

                {/* How long the answer shows */}
                <section className="space-y-2">
                  <label
                    htmlFor="bank-answer-show-sec"
                    className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-foreground uppercase"
                  >
                    <Eye className="size-3.5 text-muted-foreground" /> Show answer duration
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { label: 'Keep current', value: null },
                        { label: 'Manual', value: 0 },
                        { label: '3s', value: 3 },
                        { label: '5s', value: 5 },
                        { label: '8s', value: 8 },
                        { label: '10s', value: 10 },
                        { label: '15s', value: 15 },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setDefaultAnswerShowSec(opt.value)}
                        className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          defaultAnswerShowSec === opt.value
                            ? 'border-transparent bg-primary text-primary-foreground'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                    {defaultAnswerShowSec !== null && (
                      <div className="ml-1 flex items-center gap-1.5">
                        <Input
                          id="bank-answer-show-sec"
                          type="number"
                          min={0}
                          max={60}
                          value={defaultAnswerShowSec}
                          onChange={(e) => setDefaultAnswerShowSec(Number(e.target.value) || 0)}
                          className="h-8 w-20 text-xs font-semibold"
                        />
                        <span className="text-xs text-muted-foreground">sec</span>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Updates the global results screen timer (0 = stay on answer until host clicks
                    Next).
                  </p>
                </section>

                {/* Default points */}
                <section className="space-y-2">
                  <label
                    htmlFor="bank-default-points"
                    className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-foreground uppercase"
                  >
                    <Trophy className="size-3.5 text-muted-foreground" /> Default points
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[250, 500, 750, 1000].map((pts) => (
                      <button
                        key={pts}
                        type="button"
                        onClick={() => setDefaultBaseScore(pts)}
                        className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          defaultBaseScore === pts
                            ? 'border-transparent bg-primary text-primary-foreground'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {pts}
                      </button>
                    ))}
                    <div className="ml-1 flex items-center gap-1.5">
                      <Input
                        id="bank-default-points"
                        type="number"
                        min={0}
                        step={50}
                        value={defaultBaseScore}
                        onChange={(e) => setDefaultBaseScore(Number(e.target.value) || 0)}
                        className="h-8 w-24 text-xs font-semibold"
                      />
                      <span className="text-xs text-muted-foreground">pts</span>
                    </div>
                  </div>
                </section>

                {/* Default sound cue */}
                <section className="space-y-2">
                  <h4 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-foreground uppercase">
                    <Volume2 className="size-3.5 text-muted-foreground" /> Default sound cue
                  </h4>
                  <Select
                    value={defaultSound}
                    onValueChange={(v) => {
                      const next = v as 'keep' | 'none' | QuestionSoundEffect;
                      setDefaultSound(next);
                      if (next !== 'keep' && next !== 'none') {
                        sound.stop('drumroll');
                        sound.play(next);
                        if (next === 'drumroll') setTimeout(() => sound.stop('drumroll'), 1500);
                      }
                    }}
                  >
                    <SelectTrigger className="h-9 w-full font-medium">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="keep">Keep bank default</SelectItem>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="whoosh">Whoosh</SelectItem>
                      <SelectItem value="heartbeat">Heartbeat</SelectItem>
                      <SelectItem value="drumroll">Drumroll</SelectItem>
                      <SelectItem value="fanfare">Fanfare</SelectItem>
                      <SelectItem value="doublePoints">2× Hype Sting</SelectItem>
                      <SelectItem value="countdown">Countdown Beep</SelectItem>
                      <SelectItem value="go">GO! Hit</SelectItem>
                      <SelectItem value="timesUp">Time&apos;s Up Horn</SelectItem>
                      <SelectItem value="streak">Streak Sparkle</SelectItem>
                      <SelectItem value="joker">Joker Shimmer</SelectItem>
                      <SelectItem value="extend">Bonus Time Chime</SelectItem>
                      <SelectItem value="slide">Slide Chime</SelectItem>
                      <SelectItem value="podiumStep">Podium Step</SelectItem>
                      <SelectItem value="award">Trophy Ding</SelectItem>
                      <SelectItem value="pop">Bubble Pop</SelectItem>
                      <SelectItem value="lock">Lock-In Click</SelectItem>
                      <SelectItem value="correct">Correct Chime</SelectItem>
                      <SelectItem value="wrong">Wrong Buzzer</SelectItem>
                    </SelectContent>
                  </Select>
                </section>

                {/* Image reveal duration (only when relevant) */}
                {selectedHasReveal && (
                  <section className="space-y-2">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-foreground uppercase">
                      <ImageIcon className="size-3.5 text-muted-foreground" /> Image reveal duration
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {(['match', 5, 10, 15, 20] as const).map((val) => (
                        <button
                          key={String(val)}
                          type="button"
                          onClick={() => setDefaultRevealSec(val)}
                          className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                            defaultRevealSec === val
                              ? 'border-transparent bg-primary text-primary-foreground'
                              : 'border-border bg-background text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {val === 'match' ? 'Match timer' : `${val}s`}
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* Space Zoom scoring mode (only when relevant) */}
                {selectedHasSpaceZoom && (
                  <section className="space-y-2">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-foreground uppercase">
                      <Globe className="size-3.5 text-muted-foreground" /> Space Zoom scoring
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'keep', label: 'Keep bank default' },
                          { id: 'speed', label: 'Speed' },
                          { id: 'first_correct', label: 'First correct wins' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDefaultSpaceZoomMode(opt.id)}
                          className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                            defaultSpaceZoomMode === opt.id
                              ? 'border-transparent bg-primary text-primary-foreground'
                              : 'border-border bg-background text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                <p className="rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-xs text-muted-foreground">
                  Tip: Reading pause before choices appear and between-question auto-advance pause
                  are global settings — adjust them anytime under <strong>Settings</strong>.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-[var(--surface2)] px-5 py-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfiguringImport(false)}
              >
                <ArrowLeft className="mr-1.5 size-3.5" /> Back
              </Button>
              <Button type="button" size="sm" onClick={confirmImportWithDefaults}>
                Import {selected.size} question{selected.size === 1 ? '' : 's'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-[var(--surface2)] px-5 py-3">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                {selected.size > 0 ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 font-medium text-secondary-foreground">
                      <Check className="size-3.5" /> {selected.size} selected
                    </span>
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="cursor-pointer font-medium text-muted-foreground hover:text-foreground hover:underline"
                    >
                      Clear
                    </button>
                  </>
                ) : (
                  <span>Click any question to select it, or use the eye icon to inspect.</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={selected.size === 0}
                  onClick={() => setConfiguringImport(true)}
                >
                  Import {selected.size} question{selected.size === 1 ? '' : 's'}…
                </Button>
              </div>
            </div>
        )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
