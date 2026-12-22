import {
  ArrowLeft,
  Braces,
  Check,
  ClipboardList,
  Copy,
  Eye,
  Languages,
  Library,
  MoreHorizontal,
  PencilLine,
  Search,
  SlidersHorizontal,
  Trash2,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AmbientEffect as AmbientOverlay } from '@/components/AmbientEffect';
import { AppAlert } from '@/components/AppAlert';
import { Input, Textarea } from '@/components/Input';
import { MediaPicker } from '@/components/MediaPicker';
import { QuizPreviewModal } from '@/components/QuizPreviewModal';
import { ThemePicker } from '@/components/ThemePicker';
import { Button } from '@/components/ui/button';
import {
  copyText,
  isSlideType,
  type QuestionWithKey,
  validateQuizPayload,
  withKey,
} from '@/helpers';
import { COMMON_LOCALES, DEFAULT_LOCALE, localeName } from '@/helpers/locale';
import { useApplyTheme } from '@/hooks/useApplyTheme';
import { arrayMove } from '@/hooks/usePointerReorder';
import { AMBIENT_EFFECTS, BG_STYLES, getThemeMeta } from '@/lib/themes';
import { cn } from '@/lib/utils';
import type { AmbientEffect, BgStyle, ImportPayload, ImportQuestion, ThemeId } from '@/types';
import { PropertiesPanel } from './PropertiesPanel';
import { QuestionBankDialog } from './QuestionBankDialog';
import { QuestionCanvas } from './QuestionCanvas';
import {
  blankQuestion,
  isBlankQuestion,
  normalizeQuestion,
  questionOps,
  stripTrailingEmptyOptions,
} from './questionOps';
import { SlideRail } from './SlideRail';

// Autosaved new-quiz draft, so a reload mid-creation doesn't lose work.
const DRAFT_KEY = 'quizz:create-draft-v1';

interface Draft {
  title: string;
  description: string;
  coverImage: string;
  language?: string;
  theme?: ThemeId;
  bgStyle?: BgStyle;
  bgImage?: string;
  ambientEffect?: AmbientEffect;
  questions: QuestionWithKey[];
}

function readDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Draft;
    if (!d || !Array.isArray(d.questions) || d.questions.length === 0) return null;
    // Older drafts (or hand-edited storage) may lack the React list keys.
    d.questions = d.questions.map((q) => (q?._key ? q : withKey(q)));
    return d;
  } catch {
    return null;
  }
}

/**
 * Drop the autosaved create draft. Exported so the JSON-import path in
 * CreateQuiz (where this component is unmounted) can also clear it on success.
 */
export function clearCreateDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore storage errors */
  }
}

/** Write a create draft — used when JSON import hydrates the studio. */
export function saveCreateDraft(draft: Draft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* ignore storage errors (quota / private mode) */
  }
}

/** True while the studio state is still the untouched blank quiz. */
function isPristine(
  title: string,
  description: string,
  coverImage: string,
  questions: QuestionWithKey[],
): boolean {
  if (title !== '' || description !== '' || coverImage !== '') return false;
  if (questions.length !== 1) return false;
  const { _key, ...q } = questions[0];
  return JSON.stringify(q) === JSON.stringify(blankQuestion());
}

interface Props {
  mode: 'create' | 'edit';
  initialTitle?: string;
  initialDescription?: string;
  initialCoverImage?: string;
  initialLanguage?: string;
  initialTheme?: ThemeId;
  initialBgStyle?: BgStyle;
  initialBgImage?: string;
  initialAmbientEffect?: AmbientEffect;
  initialQuestions?: QuestionWithKey[];
  saving: boolean;
  error: string;
  success: string;
  onSave: (payload: ImportPayload) => void;
  onCancel: () => void;
  onValidationError: (msg: string) => void;
  onImportJson?: () => void;
  onOpenTranslations?: () => void;
  translationsCount?: number;
  /** Hydrate immediately from localStorage draft (used when JSON import hands off to Studio). */
  autoRestoreDraft?: boolean;
}

export function QuizStudio({
  mode,
  initialTitle = '',
  initialDescription = '',
  initialCoverImage = '',
  initialLanguage = DEFAULT_LOCALE,
  initialTheme,
  initialBgStyle,
  initialBgImage = '',
  initialAmbientEffect,
  initialQuestions,
  saving,
  error,
  success,
  onSave,
  onCancel,
  onValidationError,
  onImportJson,
  onOpenTranslations,
  translationsCount = 0,
  autoRestoreDraft = false,
}: Props) {
  // Always start a fresh quiz when clicking Create Quiz! If an old unsaved draft exists,
  // offer a clean "Resume draft" banner instead of silently hijacking New Quiz.
  const [initialSavedDraft] = useState<Draft | null>(() =>
    mode === 'create' ? readDraft() : null,
  );
  const restored = autoRestoreDraft ? initialSavedDraft : null;
  const [pendingDraft, setPendingDraft] = useState<Draft | null>(() =>
    !autoRestoreDraft ? initialSavedDraft : null,
  );
  const [draft, setDraft] = useState<Draft | null>(restored);
  const [title, setTitle] = useState(restored?.title ?? initialTitle);
  const [description, setDescription] = useState(restored?.description ?? initialDescription);
  const [coverImage, setCoverImage] = useState(restored?.coverImage ?? initialCoverImage);
  const [language, setLanguage] = useState(restored?.language ?? initialLanguage);
  const [theme, setTheme] = useState<ThemeId | undefined>(restored?.theme ?? initialTheme);
  const [bgStyle, setBgStyle] = useState<BgStyle | undefined>(restored?.bgStyle ?? initialBgStyle);
  const [bgImage, setBgImage] = useState(restored?.bgImage ?? initialBgImage);
  const [ambientEffect, setAmbientEffect] = useState<AmbientEffect | undefined>(
    restored?.ambientEffect ?? initialAmbientEffect,
  );
  const [questions, setQuestions] = useState<QuestionWithKey[]>(() =>
    (
      restored?.questions ??
      (initialQuestions && initialQuestions.length > 0
        ? initialQuestions
        : [withKey(blankQuestion())])
    ).map((q) => ({ ...normalizeQuestion(q), _key: q._key })),
  );
  const [active, setActive] = useState(0);
  const [tab, setTab] = useState<'props' | 'quiz'>('props');
  const [previewing, setPreviewing] = useState(false);
  const [coverPicker, setCoverPicker] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  const activeQ = questions[Math.min(active, questions.length - 1)];

  // Live-preview the quiz's theme right inside Studio.
  useApplyTheme(theme, bgStyle);

  // Autosave the create draft (debounced) once the user starts editing a fresh quiz.
  // While `pendingDraft` is still offered and the new quiz is blank, don't overwrite the saved draft.
  useEffect(() => {
    if (mode !== 'create') return;
    const timer = setTimeout(() => {
      try {
        if (isPristine(title, description, coverImage, questions)) {
          if (!pendingDraft) clearCreateDraft();
        } else {
          setPendingDraft(null);
          localStorage.setItem(
            DRAFT_KEY,
            JSON.stringify({
              title,
              description,
              coverImage,
              language,
              theme,
              bgStyle,
              bgImage,
              ambientEffect,
              questions,
            }),
          );
        }
      } catch {
        /* ignore storage errors (quota / private mode) */
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [
    mode,
    pendingDraft,
    title,
    description,
    coverImage,
    language,
    theme,
    bgStyle,
    bgImage,
    ambientEffect,
    questions,
  ]);

  // Once the quiz is created, drop the draft so it doesn't reappear next time.
  useEffect(() => {
    if (mode === 'create' && success) clearCreateDraft();
  }, [mode, success]);

  function updateActive(field: keyof ImportQuestion, value: unknown) {
    setQuestions((prev) => prev.map((q, i) => (i === active ? { ...q, [field]: value } : q)));
  }

  function addSlide() {
    // setActive stays outside the updater — updaters must be pure (StrictMode
    // double-invokes them), so use the current length for the new index.
    setQuestions((prev) => [...prev, withKey(blankQuestion())]);
    setActive(questions.length);
  }

  function addFromBank(picked: ImportQuestion[]) {
    // An untouched starter slide would otherwise fail validation on save.
    const untouched = questions.length === 1 && isBlankQuestion(questions[0]);
    setQuestions((prev) => [...(untouched ? [] : prev), ...picked.map(withKey)]);
    setActive(untouched ? 0 : questions.length);
    setBankOpen(false);
  }

  function moveSlide(from: number, to: number) {
    setQuestions((prev) => arrayMove(prev, from, to));
    // Keep the same slide selected as it (or a neighbour) moves.
    setActive((a) => {
      if (a === from) return to;
      if (from < a && to >= a) return a - 1;
      if (from > a && to <= a) return a + 1;
      return a;
    });
  }

  function removeSlide(i: number) {
    setQuestions((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((_, idx) => idx !== i);
    });
    setActive((a) => Math.max(0, Math.min(a, questions.length - 2)));
  }

  function duplicateSlide(i: number) {
    const source = questions[i];
    if (!source) return;
    const { _key, ...rest } = source;
    const copy = withKey(JSON.parse(JSON.stringify(rest)) as ImportQuestion);
    setQuestions((prev) => [...prev.slice(0, i + 1), copy, ...prev.slice(i + 1)]);
    setActive(i + 1);
  }

  function applyToAllQuestions(field: keyof ImportQuestion, value: unknown) {
    setQuestions((prev) =>
      prev.map((q) => (isSlideType(q.questionType) ? q : { ...q, [field]: value })),
    );
  }

  /** Group questions by their primary topic tag and insert clean "Round N: Topic" title slides. */
  function insertRoundSlides() {
    const NOISE = new Set([
      'easy',
      'medium',
      'hard',
      'picture',
      'reveal',
      'blur',
      'tiles',
      'zoom',
      'audio',
      'video',
      'map',
      'ordering',
      'matching',
      'closest',
      'closest_to',
      'multi-select',
    ]);
    const realQs = questions.filter((q) => !isSlideType(q.questionType));
    if (realQs.length === 0) return;

    const groups = new Map<string, typeof realQs>();
    for (const q of realQs) {
      const topic =
        q.tags?.find((t) => t.trim() && !NOISE.has(t.trim().toLowerCase()))?.trim() ?? 'General';
      const list = groups.get(topic) ?? [];
      list.push(q);
      groups.set(topic, list);
    }

    const next: QuestionWithKey[] = [];
    let roundNum = 1;
    for (const [topic, list] of groups) {
      next.push(
        withKey({
          text: `Round ${roundNum}: ${topic}`,
          explanation: `${list.length} question${list.length === 1 ? '' : 's'}`,
          options: [],
          correctIndex: 0,
          baseScore: 0,
          timeSec: 0,
          questionType: 'title_slide',
        }),
      );
      next.push(...list);
      roundNum += 1;
    }
    setQuestions(next);
    setActive(0);
  }

  // Warn before accidental refresh / tab close when there are unsaved questions.
  useEffect(() => {
    if (success) return;
    const dirty = !isPristine(title, description, coverImage, questions);
    if (!dirty) return;
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
    }
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [success, title, description, coverImage, questions]);

  // Studio keyboard shortcuts: Ctrl/Cmd+S (save), Ctrl/Cmd+D (duplicate), Alt+Up/Down (switch slide).
  // biome-ignore lint/correctness/useExhaustiveDependencies: handlers read fresh state each render via deps below
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateSlide(active);
      } else if (e.altKey && e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((a) => Math.max(0, a - 1));
      } else if (e.altKey && e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((a) => Math.min(questions.length - 1, a + 1));
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, questions, title, description, coverImage, language, theme, bgStyle, bgImage, ambientEffect]);

  function handleSave() {
    const prepared = questions.map((q) => ({
      ...stripTrailingEmptyOptions(normalizeQuestion(q)),
      _key: q._key,
    }));
    const err = validateQuizPayload(title, prepared);
    if (err) {
      onValidationError(err);
      return;
    }
    onSave({
      title,
      description,
      coverImage: coverImage || undefined,
      language,
      theme: theme ?? null,
      bgStyle: bgStyle ?? null,
      bgImage: bgImage.trim() || null,
      ambientEffect: ambientEffect ?? null,
      questions: prepared,
    });
  }

  function buildExportPayload(): ImportPayload {
    return {
      title,
      description: description || undefined,
      coverImage: coverImage || undefined,
      language,
      theme: theme ?? undefined,
      bgStyle: bgStyle ?? undefined,
      bgImage: bgImage.trim() || undefined,
      ambientEffect: ambientEffect ?? undefined,
      questions: questions.map((q) => {
        const { _key, ...base } = q;
        return stripTrailingEmptyOptions(normalizeQuestion(base));
      }),
    };
  }

  async function handleExportJson() {
    if (!(await copyText(JSON.stringify(buildExportPayload(), null, 2)))) return;
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1500);
  }

  function resumePendingDraft() {
    if (!pendingDraft) return;
    setDraft(pendingDraft);
    setTitle(pendingDraft.title);
    setDescription(pendingDraft.description);
    setCoverImage(pendingDraft.coverImage);
    setLanguage(pendingDraft.language ?? DEFAULT_LOCALE);
    setTheme(pendingDraft.theme);
    setBgStyle(pendingDraft.bgStyle);
    setBgImage(pendingDraft.bgImage ?? '');
    setAmbientEffect(pendingDraft.ambientEffect);
    setQuestions(
      pendingDraft.questions.map((q) => ({ ...normalizeQuestion(q), _key: q._key })),
    );
    setActive(0);
    setPendingDraft(null);
  }

  function discardDraft() {
    clearCreateDraft();
    setPendingDraft(null);
    setDraft(null);
    setTitle('');
    setDescription('');
    setCoverImage('');
    setLanguage(DEFAULT_LOCALE);
    setTheme(undefined);
    setBgStyle(undefined);
    setBgImage('');
    setAmbientEffect(undefined);
    setQuestions([withKey(blankQuestion())]);
    setActive(0);
  }

  const ops = questionOps(activeQ, updateActive);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      {/* Clean 2027 Studio Header: Back + Brand + Title on left; Question Bank, Preview, ⋯ Menu, Save on right */}
      <header className="z-30 flex min-h-15 shrink-0 items-center gap-2 border-b border-border/60 bg-card/90 px-3 py-2 shadow-[0_4px_20px_-10px_rgba(15,23,42,0.08)] backdrop-blur-xl sm:gap-3 sm:px-5">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onCancel}
          title="Back to Dashboard"
          aria-label="Back to Dashboard"
          className="shrink-0 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4.5" />
        </Button>

        <span className="flex shrink-0 items-center gap-2 text-base font-black tracking-tight text-foreground">
          <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Zap className="size-4 fill-current" />
          </span>
          <span className="hidden md:inline">QuizAmi</span>
        </span>

        <span className="hidden h-5 w-px bg-border/70 sm:block" />

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Untitled quiz…"
          className="min-w-0 flex-1 rounded-xl border border-transparent bg-muted/50 px-3 py-1.5 text-[15px] font-bold text-foreground outline-none transition focus:border-primary/40 focus:bg-[var(--surface2)] focus:ring-2 focus:ring-primary/15 sm:max-w-xs lg:w-72 lg:max-w-sm"
        />

        {mode === 'create' && draft && (
          <span className="hidden items-center gap-1 rounded-full bg-muted/80 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground xl:flex">
            <PencilLine className="size-3" /> Draft
          </span>
        )}

        <div className="flex-1" />

        {/* Focused right toolbar: only the 3 key actions + a tidy ⋯ menu */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => setBankOpen(true)}>
            <Library className="size-4" />
            <span className="hidden sm:inline">Question bank</span>
          </Button>

          <Button type="button" variant="outline" size="sm" onClick={() => setPreviewing(true)}>
            <Eye className="size-4" />
            <span className="hidden sm:inline">Preview</span>
          </Button>

          {/* ⋯ Overflow Menu for secondary tools */}
          <div ref={menuRef} className="relative">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label="More quiz tools"
              title="More tools"
              className="border border-border/60 bg-card/70"
            >
              <MoreHorizontal className="size-4.5" />
            </Button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 origin-top-right rounded-2xl border border-border/70 bg-[var(--surface2)]/98 p-1.5 shadow-[0_20px_50px_-14px_rgba(15,23,42,0.25)] backdrop-blur-xl">
                <div className="px-2.5 py-1.5 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                  Organize &amp; Localize
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    insertRoundSlides();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-foreground transition hover:bg-muted"
                >
                  <ClipboardList className="size-4 text-muted-foreground" />
                  <span>Auto-insert Rounds</span>
                </button>
                {onOpenTranslations && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenTranslations();
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-foreground transition hover:bg-muted"
                  >
                    <span className="flex items-center gap-2.5">
                      <Languages className="size-4 text-muted-foreground" />
                      <span>Translations</span>
                    </span>
                    {translationsCount > 0 && (
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-bold text-secondary-foreground">
                        {translationsCount}
                      </span>
                    )}
                  </button>
                )}

                <div className="my-1.5 h-px bg-border/60" />
                <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                  JSON
                </div>
                {onImportJson && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onImportJson();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-foreground transition hover:bg-muted"
                  >
                    <Braces className="size-4 text-muted-foreground" />
                    <span>Import JSON</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    handleExportJson();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-foreground transition hover:bg-muted"
                >
                  {copiedJson ? (
                    <>
                      <Check className="size-4 text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400">Copied JSON!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-4 text-muted-foreground" />
                      <span>Export JSON</span>
                    </>
                  )}
                </button>

                {mode === 'create' && (
                  <>
                    <div className="my-1.5 h-px bg-border/60" />
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        discardDraft();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-destructive transition hover:bg-destructive/10"
                    >
                      <Trash2 className="size-4" />
                      <span>Discard draft</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <Button type="button" size="sm" onClick={handleSave} disabled={saving}>
            {saving ? (
              '…'
            ) : (
              <>
                <Check className="size-4" />
                <span className="hidden sm:inline">
                  {mode === 'create' ? 'Create quiz' : 'Save'}
                </span>
                <span className="sm:hidden">{mode === 'create' ? 'Create' : 'Save'}</span>
              </>
            )}
          </Button>
        </div>
      </header>

      {pendingDraft && (
        <div className="z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-primary/20 bg-secondary/70 px-4 py-2 text-sm backdrop-blur-md">
          <span className="flex items-center gap-2 font-medium text-secondary-foreground">
            <PencilLine className="size-4 shrink-0 text-primary" />
            <span>
              Unsaved draft found
              {pendingDraft.title ? ` (“${pendingDraft.title}”)` : ''} ·{' '}
              {pendingDraft.questions.length} slide{pendingDraft.questions.length === 1 ? '' : 's'}
            </span>
          </span>
          <div className="flex items-center gap-2">
            <Button type="button" size="xs" variant="default" onClick={resumePendingDraft}>
              Resume draft
            </Button>
            <Button type="button" size="xs" variant="ghost" onClick={discardDraft}>
              Discard
            </Button>
          </div>
        </div>
      )}

      {(error || success) && (
        <div className="shrink-0 px-4 py-2">
          {error && <AppAlert variant="error">{error}</AppAlert>}
          {success && <AppAlert variant="success">{success}</AppAlert>}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <SlideRail
          layout="horizontal"
          className="lg:hidden"
          questions={questions}
          active={active}
          onSelect={setActive}
          onAdd={addSlide}
          onRemove={removeSlide}
          onDuplicate={duplicateSlide}
        />

        <SlideRail
          className="hidden lg:flex"
          questions={questions}
          active={active}
          onSelect={setActive}
          onAdd={addSlide}
          onRemove={removeSlide}
          onDuplicate={duplicateSlide}
          onMove={moveSlide}
        />

        {/* Center canvas — 2027 studio desk with subtle dot-grid & warm ambient glow */}
        <main
          className={cn(
            'studio-scroll relative min-h-0 min-w-0 flex-1 overflow-y-auto',
            bgStyle === 'gradient' && 'bg-style-gradient',
            bgStyle === 'dots' && 'bg-style-dots',
            bgStyle === 'grid' && 'bg-style-grid',
          )}
          style={{
            backgroundImage:
              bgStyle && bgStyle !== 'solid'
                ? undefined
                : 'radial-gradient(color-mix(in srgb, var(--foreground) 9%, transparent) 1px, transparent 1px), radial-gradient(760px 440px at 20% 0%, color-mix(in srgb, var(--primary) 13%, transparent), transparent 65%), radial-gradient(700px 420px at 85% 95%, color-mix(in srgb, var(--accent2) 12%, transparent), transparent 65%)',
            backgroundSize: bgStyle && bgStyle !== 'solid' ? undefined : '22px 22px, 100% 100%, 100% 100%',
          }}
        >
          <AmbientOverlay effect={ambientEffect} bgImage={bgImage} />
          <div className="relative z-10 px-3 py-5 sm:px-6 sm:py-8">
            {activeQ && <QuestionCanvas q={activeQ} ops={ops} onChange={updateActive} />}
          </div>
        </main>

        {/* Right panel — full width strip on mobile, frosted inspector sidebar on desktop */}
        <aside className="studio-scroll flex max-h-[42vh] w-full shrink-0 flex-col overflow-y-auto border-t border-border/60 bg-card/80 backdrop-blur-xl lg:max-h-none lg:w-[350px] lg:border-t-0 lg:border-l">
          <div className="flex gap-1 p-3">
            <button
              type="button"
              onClick={() => setTab('props')}
              className={cn(
                'flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[0.8rem] font-semibold transition-colors',
                tab === 'props'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <SlidersHorizontal className="size-3.5" /> Properties
            </button>
            <button
              type="button"
              onClick={() => setTab('quiz')}
              className={cn(
                'flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[0.8rem] font-semibold transition-colors',
                tab === 'quiz'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <ClipboardList className="size-3.5" /> Quiz
            </button>
          </div>

          {tab === 'props' ? (
            activeQ && (
              <PropertiesPanel
                q={activeQ}
                ops={ops}
                onChange={updateActive}
                onApplyToAll={applyToAllQuestions}
                slideCount={questions.length}
              />
            )
          ) : (
            <div className="flex flex-col gap-4 p-4">
              <div>
                <Input
                  noMargin
                  label="Language"
                  list="quiz-language-suggestions"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value || DEFAULT_LOCALE)}
                  placeholder={DEFAULT_LOCALE}
                  hint={`Single base code (e.g. "fr" or "en"). Bilingual Question Bank questions automatically let each player choose English or French when joining.`}
                />
                <datalist id="quiz-language-suggestions">
                  {COMMON_LOCALES.map((code) => (
                    <option key={code} value={code}>
                      {localeName(code)}
                    </option>
                  ))}
                </datalist>
              </div>
              <Textarea
                noMargin
                label="Description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Shown to players in the lobby"
              />
              <div>
                <Input
                  noMargin
                  label="Cover image URL"
                  type="url"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://…"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mt-2"
                  onClick={() => setCoverPicker(true)}
                >
                  <Search className="size-3.5" /> Search image
                </Button>
                {coverImage.trim() && (
                  <img
                    src={coverImage}
                    alt="Cover preview"
                    className="mt-2 max-h-[140px] w-full rounded-lg object-cover"
                  />
                )}
              </div>

              <div className="border-t border-border pt-4">
                <p className="mb-2 text-xs font-bold text-foreground">Theme & Style</p>
                <ThemePicker
                  compact
                  allowDefault
                  value={theme}
                  onChange={(next) => {
                    setTheme(next);
                    // Suggest the theme's matching ambient effect when switching presets
                    if (next) {
                      const meta = getThemeMeta(next);
                      setAmbientEffect(meta.defaultAmbient);
                      if (!bgStyle) setBgStyle('gradient');
                    } else {
                      setAmbientEffect(undefined);
                    }
                  }}
                />
                <div className="mt-3">
                  <p className="mb-1.5 text-xs font-semibold text-muted-foreground">Background</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BG_STYLES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setBgStyle(s.id)}
                        className={cn(
                          'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
                          (bgStyle ?? 'solid') === s.id
                            ? 'border-transparent bg-primary text-primary-foreground'
                            : 'border-border text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-3">
                  <p className="mb-1.5 text-xs font-semibold text-muted-foreground">
                    Ambient effect
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {AMBIENT_EFFECTS.map((ef) => (
                      <button
                        key={ef.id}
                        type="button"
                        onClick={() => setAmbientEffect(ef.id)}
                        className={cn(
                          'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
                          (ambientEffect ?? 'none') === ef.id
                            ? 'border-transparent bg-primary text-primary-foreground'
                            : 'border-border text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {ef.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-3">
                  <Input
                    noMargin
                    label="Background image URL"
                    type="url"
                    value={bgImage}
                    onChange={(e) => setBgImage(e.target.value)}
                    placeholder="https://… (optional)"
                  />
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {bankOpen && (
        <QuestionBankDialog
          language={language}
          onAdd={addFromBank}
          onClose={() => setBankOpen(false)}
        />
      )}

      {previewing && (
        <QuizPreviewModal
          title={title}
          questions={questions}
          onClose={() => setPreviewing(false)}
        />
      )}
      <MediaPicker
        open={coverPicker}
        onClose={() => setCoverPicker(false)}
        allow={['image']}
        onPick={(m) => {
          if (m.kind === 'image') setCoverImage(m.url);
        }}
      />
    </div>
  );
}
