import {
  ArrowRight,
  Calendar,
  Eye,
  FileText,
  Gamepad2,
  Globe,
  HelpCircle,
  Music,
  Pencil,
  Play,
  Sparkles,
  Trash2,
  Trophy,
  Tv,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MainContent, Page, PageLoading, Subtitle } from '@/components/layout';
import { QuizPreviewModal } from '@/components/QuizPreviewModal';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { mapDbQuestionToImport } from '@/helpers';
import CreatorNav from '../../components/CreatorNav';
import { UserGroupPanel } from '../../components/UserGroupPanel';
import { useAuth } from '../../context/AuthContext';
import { useDialog } from '../../context/DialogContext';
import { groupQuizzesByOwner } from '../../helpers/groupByOwner';
import { useAuthFetch } from '../../hooks/useAuthFetch';
import { useCreatorBase } from '../../hooks/useCreatorBase';
import type { AppConfig, GameSettings, ImportQuestion, Quiz, Session } from '../../types';
import { PreGameSettingsModal, type SessionOptions } from './components/PreGameSettingsModal';

export default function Dashboard() {
  const { isSuperAdmin } = useAuth();
  const api = useAuthFetch();
  const navigate = useNavigate();
  const basePath = useCreatorBase();
  const { confirm, alert } = useDialog();
  const showGroupedByUser = basePath === '/admin' && isSuperAdmin;
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [activeSessions, setActiveSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [pendingStartQuizId, setPendingStartQuizId] = useState<number | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [appConfig, setAppConfig] = useState<AppConfig | null>(null);
  const [previewing, setPreviewing] = useState<number | null>(null);
  const [preview, setPreview] = useState<{
    title: string;
    questions: ImportQuestion[];
  } | null>(null);

  const [closing, setClosing] = useState<number | null>(null);

  const loadSessions = useCallback(async () => {
    const { ok, data } = await api.get<Session[]>('/api/admin/sessions');
    if (ok && Array.isArray(data)) setActiveSessions(data.filter((s) => s.status !== 'finished'));
  }, [api]);

  const load = useCallback(async () => {
    try {
      const [qRes, sRes] = await Promise.all([
        api.get<Quiz[]>('/api/admin/quizzes'),
        api.get<Session[]>('/api/admin/sessions'),
      ]);
      if (qRes.ok && Array.isArray(qRes.data)) setQuizzes(qRes.data);
      if (sRes.ok && Array.isArray(sRes.data)) {
        setActiveSessions(sRes.data.filter((s) => s.status !== 'finished'));
      }
    } finally {
      setLoading(false);
    }
  }, [api]);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    load();
    pollRef.current = setInterval(() => {
      if (document.visibilityState === 'visible') loadSessions();
    }, 5000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [load, loadSessions]);

  async function forceClose(sessionId: number) {
    const ok = await confirm({
      title: 'Force-close session?',
      message: 'All connected players will be disconnected.',
      confirmText: 'Force-close',
      variant: 'danger',
    });
    if (!ok) return;
    setClosing(sessionId);
    await api.post(`/api/admin/sessions/${sessionId}/force-end`);
    setClosing(null);
    loadSessions();
  }

  async function handleStartClick(quizId: number) {
    if (!appConfig) {
      const { ok, data } = await api.get<AppConfig>('/api/admin/config');
      if (!ok || !data) {
        await alert({ message: 'Could not load game settings. Please try again.' });
        return;
      }
      setAppConfig(data);
    }
    setPendingStartQuizId(quizId);
    setShowSettingsModal(true);
  }

  async function confirmStart(gameSettings: GameSettings, options: SessionOptions) {
    if (!pendingStartQuizId) return;
    setStarting(pendingStartQuizId);
    setShowSettingsModal(false);
    const { ok, data } = await api.post<{ id: number }>('/api/admin/sessions', {
      quizId: pendingStartQuizId,
      ...options,
    });
    setStarting(null);
    setPendingStartQuizId(null);
    if (ok) {
      sessionStorage.setItem(`gameSettings:${data.id}`, JSON.stringify(gameSettings));
      navigate(`${basePath}/game/${data.id}`);
    }
  }

  async function deleteQuiz(id: number) {
    const ok = await confirm({
      title: 'Delete quiz?',
      message: 'This permanently deletes the quiz and all its data.',
      confirmText: 'Delete',
      variant: 'danger',
    });
    if (!ok) return;
    setDeleting(id);
    await api.delete(`/api/admin/quizzes/${id}`);
    setDeleting(null);
    load();
  }

  async function openPreview(id: number) {
    setPreviewing(id);
    const { ok, data } = await api.get<{ title: string; questions: unknown[] }>(
      `/api/admin/quizzes/${id}`,
    );
    setPreviewing(null);
    if (!ok) return;
    setPreview({
      title: data.title,
      questions: (data.questions ?? []).map((q) =>
        mapDbQuestionToImport(q as Parameters<typeof mapDbQuestionToImport>[0]),
      ),
    });
  }

  const quizGroups = useMemo(
    () => (showGroupedByUser ? groupQuizzesByOwner(quizzes) : []),
    [showGroupedByUser, quizzes],
  );

  const COVER_ICONS = [Globe, Music, Gamepad2, Trophy, Sparkles, Tv] as const;

  function renderQuizCard(q: Quiz, idx: number) {
    const CoverIcon = COVER_ICONS[idx % COVER_ICONS.length];
    return (
      <div
        key={q.id}
        className="group relative flex flex-col overflow-hidden rounded-3xl border border-border/60 bg-[var(--surface2)]/95 shadow-[0_10px_30px_-14px_rgba(15,23,42,0.1)] backdrop-blur-md transition-all duration-200 hover:-translate-y-1 hover:border-primary/35 hover:shadow-[0_22px_44px_-16px_rgba(15,23,42,0.16)]"
      >
        {/* Only render a top photo banner when the quiz actually has a cover image */}
        {q.cover_image && (
          <div className="relative h-32 w-full overflow-hidden">
            <img
              src={q.cover_image}
              alt=""
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
          </div>
        )}

        <div className="flex flex-1 flex-col p-5">
          {/* Clean top row: soft tinted icon squircle + question count pill */}
          <div className="mb-4 flex items-center justify-between gap-2">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15 transition-transform duration-200 group-hover:scale-105">
              <CoverIcon className="size-5" />
            </span>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-muted/80 px-3 py-1 text-xs font-bold text-foreground tabular-nums">
                <HelpCircle className="size-3.5 text-primary" />
                {q.question_count} Q
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="text-muted-foreground/70 opacity-75 transition hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                onClick={() => deleteQuiz(q.id)}
                disabled={deleting === q.id}
                title="Delete quiz"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          </div>

          {/* Title & real description (no generic filler) */}
          <h3 className="line-clamp-2 text-xl leading-snug font-black tracking-tight text-foreground">
            {q.title}
          </h3>
          {q.description && (
            <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{q.description}</p>
          )}

          <div className="mt-auto pt-4">
            <div className="mb-3.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Calendar className="size-3.5 opacity-70" />
              {new Date(q.created_at).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </div>

            {/* Cohesive theme-matched action bar */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="default"
                size="sm"
                className="h-9 flex-1 rounded-xl font-bold"
                onClick={() => handleStartClick(q.id)}
                disabled={starting === q.id}
              >
                {starting === q.id ? (
                  'Starting…'
                ) : (
                  <span className="flex items-center gap-1.5">
                    <Play className="size-3.5 fill-current" /> Play
                  </span>
                )}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-9 rounded-xl px-3"
                onClick={() => openPreview(q.id)}
                disabled={previewing === q.id}
                title="Preview quiz"
              >
                {previewing === q.id ? '…' : <Eye className="size-4" />}
              </Button>
              <Button variant="outline" size="sm" className="h-9 rounded-xl px-3" asChild title="Edit quiz">
                <Link to={`${basePath}/quiz/${q.id}/edit`}>
                  <Pencil className="size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loading) return <PageLoading />;

  const hasOpenSessions = activeSessions.length > 0;

  return (
    <Page>
      <CreatorNav />
      <MainContent>
        {/* Top header: All Quiz + inline stat pills */}
        <div className="mb-6 flex flex-col gap-2.5">
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            {showGroupedByUser ? 'All Quiz' : 'My Quiz'}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-muted-foreground">
            <span className="rounded-full border border-border/60 bg-[var(--surface2)]/90 px-3 py-1 tabular-nums shadow-2xs">
              {quizzes.length} quiz
            </span>
            <span className="rounded-full border border-border/60 bg-[var(--surface2)]/90 px-3 py-1 tabular-nums shadow-2xs">
              {quizzes.reduce((sum, q) => sum + (q.question_count ?? 0), 0)} questions
            </span>
            {hasOpenSessions && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-3 py-1 text-emerald-600 tabular-nums dark:text-emerald-400">
                <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
                {activeSessions.length} live
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          {/* Main quizzes grid on the left */}
          <div className="min-w-0 flex-1">
            {quizzes.length === 0 ? (
              <Card>
                <CardContent className="px-8 py-16 text-center">
                  <FileText className="mx-auto mb-3 size-10 text-muted-foreground" />
                  <h2>No quizzes yet</h2>
                  <Subtitle className="mt-2 mb-6">Create your first quiz to get started</Subtitle>
                  <Button size="lg" asChild>
                    <Link to={`${basePath}/quiz/new`}>Create Quiz</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : showGroupedByUser && quizGroups.length > 1 ? (
              <div className="flex flex-col gap-5">
                {quizGroups.map((group, index) => (
                  <UserGroupPanel
                    key={group.key}
                    email={group.email}
                    username={group.username}
                    count={group.items.length}
                    countLabel={group.items.length === 1 ? 'quiz' : 'quizzes'}
                    defaultOpen={index === 0}
                  >
                    <div
                      className={`grid grid-cols-1 gap-5 p-4 sm:grid-cols-2 ${
                        hasOpenSessions
                          ? 'xl:grid-cols-3 2xl:grid-cols-4'
                          : 'lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'
                      }`}
                    >
                      {group.items.map((q, idx) => renderQuizCard(q, idx))}
                    </div>
                  </UserGroupPanel>
                ))}
              </div>
            ) : (
              <div
                className={`grid w-full grid-cols-1 gap-5 sm:grid-cols-2 ${
                  hasOpenSessions
                    ? 'xl:grid-cols-3 2xl:grid-cols-4'
                    : 'lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'
                }`}
              >
                {quizzes.map((q, idx) => renderQuizCard(q, idx))}
              </div>
            )}
          </div>

          {/* Floating right side panel for live/open sessions — distinct emerald live accent */}
          {hasOpenSessions && (
            <aside className="w-full shrink-0 lg:sticky lg:top-22 lg:w-80 xl:w-[340px]">
              <div className="overflow-hidden rounded-3xl border border-emerald-500/40 bg-gradient-to-b from-emerald-500/[0.08] via-[var(--surface2)]/95 to-[var(--surface2)]/95 p-5 shadow-[0_16px_40px_-14px_rgba(16,185,129,0.25)] ring-1 ring-emerald-500/15 backdrop-blur-md">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-black tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                    <span className="relative flex size-2.5">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                      <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
                    </span>
                    Live · Open Sessions
                  </span>
                  <span className="flex size-6 items-center justify-center rounded-full bg-emerald-500 text-xs font-black text-white tabular-nums shadow-xs">
                    {activeSessions.length}
                  </span>
                </div>

                <div className="flex flex-col gap-3">
                  {activeSessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-col gap-3 rounded-2xl border border-emerald-500/25 bg-[var(--surface2)] p-3.5 shadow-xs transition hover:border-emerald-500/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <StatusBadge status={s.status} className="mb-1.5" />
                          <div className="truncate text-sm font-extrabold text-foreground">
                            {s.quiz_title}
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => forceClose(s.id)}
                          disabled={closing === s.id}
                          title="Force-close this session"
                          className="shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          {closing === s.id ? '…' : <X className="size-3.5" />}
                        </Button>
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/60 px-3 py-1.5">
                        <span className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                          Game PIN
                        </span>
                        <span className="font-mono text-sm font-extrabold tracking-widest text-foreground tabular-nums">
                          {s.pin}
                        </span>
                      </div>

                      <Button
                        type="button"
                        variant="success"
                        size="sm"
                        className="h-9 w-full rounded-xl font-bold"
                        onClick={() => navigate(`${basePath}/game/${s.id}`)}
                      >
                        <span className="flex items-center gap-1.5">
                          Resume <ArrowRight className="size-3.5" />
                        </span>
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      </MainContent>

      {showSettingsModal && appConfig && (
        <PreGameSettingsModal
          config={appConfig}
          onConfirm={confirmStart}
          onCancel={() => {
            setShowSettingsModal(false);
            setPendingStartQuizId(null);
          }}
        />
      )}

      {preview && (
        <QuizPreviewModal
          title={preview.title}
          questions={preview.questions}
          onClose={() => setPreview(null)}
        />
      )}
    </Page>
  );
}
