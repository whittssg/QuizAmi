import {
  ArrowRight,
  Check,
  Flame,
  Globe,
  Hash,
  Languages,
  MapPin,
  Music,
  Palette,
  Smartphone,
  Sparkles,
  Trophy,
  Tv,
  Users,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { QuadGlyph } from '@/components/game/QuadGlyph';
import { QuestionReveal } from '@/components/game/QuestionReveal';
import { SpaceZoomViewer } from '@/components/game/SpaceZoomViewer';
import { TimerBar } from '@/components/game/TimerBar';
import { quadColor } from '@/helpers';
import type { ThemeId } from '@/types';

const TOTAL_MS = 30_000;
const MONTREAL_GEO = { lat: 45.5017, lng: -73.5673 };

const THEME_SEQUENCE: Array<{ id: ThemeId; label: string }> = [
  { id: 'indigo-light', label: 'Indigo' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'christmas', label: 'Christmas' },
  { id: 'neon', label: 'Party Neon' },
];

function applyTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id;
}

function CaptionPill({
  icon,
  tag,
  title,
}: {
  icon: React.ReactNode;
  tag: string;
  title: string;
}) {
  return (
    <div className="pointer-events-none fixed top-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/25 bg-slate-950/85 px-5 py-2.5 text-white shadow-[0_14px_38px_-10px_rgba(0,0,0,0.55)] backdrop-blur-xl">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/16 px-3 py-0.5 text-xs font-extrabold tracking-wide text-amber-300 uppercase">
        {icon} {tag}
      </span>
      <span className="text-sm font-extrabold tracking-tight sm:text-base">{title}</span>
    </div>
  );
}

function ProgressStrip({ elapsed }: { elapsed: number }) {
  const pct = Math.min(100, (elapsed / TOTAL_MS) * 100);
  return (
    <div className="pointer-events-none fixed right-0 bottom-0 left-0 z-50 h-1.5 bg-black/15">
      <div
        className="h-full transition-[width] duration-75 ease-linear"
        style={{
          width: `${pct}%`,
          background: 'linear-gradient(90deg, var(--accent) 0%, var(--accent2) 100%)',
        }}
      />
    </div>
  );
}

function TvFrame({
  label,
  children,
}: {
  label?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full overflow-hidden rounded-[28px] border-[8px] border-slate-900 bg-[var(--bg)] shadow-[0_30px_80px_-20px_rgba(15,23,42,0.5)]">
        <div className="flex items-center justify-between bg-slate-900/95 px-4 py-1.5 text-[11px] font-bold text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <Tv className="size-3.5 text-emerald-400" /> LIVING ROOM TV · BIG SCREEN
          </span>
          {label && <span className="text-amber-300">{label}</span>}
        </div>
        <div className="relative p-5">{children}</div>
      </div>
      {/* Subtle TV stand */}
      <div className="h-3 w-28 rounded-b-xl bg-slate-800" />
      <div className="h-1.5 w-52 rounded-full bg-slate-700/80 shadow-md" />
    </div>
  );
}

function PhoneFrame({
  playerName,
  langBadge,
  children,
}: {
  playerName: string;
  langBadge: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex w-[275px] flex-col overflow-hidden rounded-[36px] border-[7px] border-slate-900 bg-[var(--surface2)] shadow-[0_24px_60px_-16px_rgba(15,23,42,0.45)]">
      {/* Dynamic island / status bar */}
      <div className="flex items-center justify-between bg-slate-900 px-4 py-2 text-[11px] font-bold text-white">
        <span className="inline-flex items-center gap-1.5">
          <Smartphone className="size-3 text-sky-400" /> {playerName}
        </span>
        <span className="rounded-full bg-white/18 px-2 py-0.5 text-[10px] font-extrabold">
          {langBadge}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-3.5">{children}</div>
    </div>
  );
}

const WAVE_BARS = [24, 48, 36, 72, 92, 58, 84, 42, 66, 95, 52, 78, 38, 62, 86, 44, 70, 32, 54, 40];

/**
 * 30-second Living-Room Party Showcase for QuizAmi.
 * Highlights TV + Phones multiplayer gameplay, bilingual EN / FR-QC support,
 * 3D Space Zoom, all major question types, live themes, and podium awards.
 */
export default function Showcase() {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    applyTheme('indigo-light');
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const ms = now - start;
      setElapsed(Math.min(ms, TOTAL_MS));
      if (ms < TOTAL_MS) {
        raf = requestAnimationFrame(tick);
      } else {
        (window as unknown as { __SHOWCASE_DONE__?: boolean }).__SHOWCASE_DONE__ = true;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      applyTheme('indigo-light');
    };
  }, []);

  const t = elapsed / 1000;

  // Scene timeline:
  // 0.0 - 3.0s  : Intro Hook
  // 3.0 - 8.0s  : Living-Room TV Lobby + Phones Joining (FR-QC & EN + Teams)
  // 8.0 - 14.0s : TV + Phones Live Gameplay (Bilingual Multiple Choice + Audio + Reactions + Reveal)
  // 14.0 - 19.5s: Real 3D Space Zoom on TV + Phone Racing to Guess Montréal
  // 19.5 - 25.0s: All Other Question Types (Multi-Select, Put in Order, Match Pairs, Closest # & Geo Map) + Live Theme Morph
  // 25.0 - 28.0s: Final Podium & Superlative Awards (TV + Phones)
  // 28.0 - 30.0s: Clean Outro

  let activeTheme: ThemeId = 'indigo-light';
  let activeThemeLabel = 'Indigo';
  if (t >= 22.0 && t < 25.0) {
    const idx = Math.min(3, Math.floor((t - 22.0) / 0.75));
    activeTheme = THEME_SEQUENCE[idx]?.id ?? 'indigo-light';
    activeThemeLabel = THEME_SEQUENCE[idx]?.label ?? 'Indigo';
  }

  useEffect(() => {
    applyTheme(activeTheme);
  }, [activeTheme]);

  // Scene 2: Players joining lobby progressively
  const lobbyPlayers = [
    { name: 'Sarah', team: 'Team Montréal', emoji: '🦊', lang: 'EN', joinedAt: 3.3 },
    { name: 'Marc', team: 'Équipe Québec', emoji: '🐻', lang: 'FR', joinedAt: 4.1 },
    { name: 'Chloé', team: 'Team Montréal', emoji: '🦄', lang: 'FR', joinedAt: 4.9 },
    { name: 'Léo', team: 'Équipe Québec', emoji: '🦁', lang: 'EN', joinedAt: 5.6 },
  ];
  const visiblePlayers = lobbyPlayers.filter((p) => t >= p.joinedAt);

  // Scene 3: TV + Phones live bilingual question + audio
  const s3MarcPicked = t >= 9.7;
  const s3SarahPicked = t >= 10.6;
  const s3Revealed = t >= 11.8;
  const s3AnsweredCount = (s3MarcPicked ? 2 : 0) + (s3SarahPicked ? 2 : 0);
  const s3TimeLeft = Math.max(1, Math.ceil(15 - (t - 8.0) * 2.5));

  // Scene 4: 3D Space Zoom on TV + Phone
  const s4ProgressSec = Math.max(0, t - 14.0);
  const s4TotalSec = 4.2;
  const s4TimeLeft = Math.max(0, s4TotalSec - s4ProgressSec);
  const s4PhonePicked = t >= 16.8;
  const s4Revealed = t >= 18.0;

  return (
    <div className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-[var(--bg)] px-8 py-14 text-foreground transition-colors duration-300">
      {/* Ambient themed glow */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute -top-36 left-1/4 size-[540px] rounded-full blur-3xl transition-colors duration-500"
          style={{ background: 'color-mix(in srgb, var(--accent) 22%, transparent)' }}
        />
        <div
          className="absolute -bottom-36 right-1/4 size-[500px] rounded-full blur-3xl transition-colors duration-500"
          style={{ background: 'color-mix(in srgb, var(--accent2) 18%, transparent)' }}
        />
      </div>

      {/* SCENE 1: INTRO HOOK (0.0 - 3.0s) */}
      {t < 3.0 && (
        <div className="relative z-10 flex max-w-4xl flex-col items-center text-center animate-in fade-in zoom-in-95 duration-500">
          <div
            className="mb-6 flex size-24 items-center justify-center rounded-[28px] shadow-[0_24px_60px_-12px_rgba(67,56,202,0.55)]"
            style={{
              background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
              color: 'var(--primary-foreground)',
            }}
          >
            <Zap className="size-12 fill-current" />
          </div>
          <h1 className="text-6xl font-black tracking-tight sm:text-7xl">
            Quiz<span style={{ color: 'var(--accent)' }}>Ami</span>
          </h1>
          <p className="mt-4 max-w-2xl text-2xl font-bold text-muted-foreground sm:text-3xl">
            Big-screen TV trivia where everyone plays from their phone
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {[
              'English & Français (Québec)',
              'Solo & Team Modes',
              '8 Question Types',
              '3D Space Zoom',
              '2,000+ Questions',
              'Self-Hosted',
            ].map((pill) => (
              <span
                key={pill}
                className="rounded-full border border-border/70 bg-[var(--surface2)]/90 px-5 py-2 text-sm font-extrabold shadow-sm backdrop-blur-md"
              >
                {pill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* SCENE 2: LIVING ROOM TV LOBBY + PHONES JOINING (3.0 - 8.0s) */}
      {t >= 3.0 && t < 8.0 && (
        <>
          <CaptionPill
            icon={<Users className="size-3.5" />}
            tag="TV + Phones"
            title="Put QuizAmi on the TV — friends & teams join instantly from any phone"
          />

          <div className="relative z-10 grid w-full max-w-[1440px] grid-cols-[1.45fr_1fr] items-center gap-8 animate-in fade-in duration-300">
            <TvFrame label="4 PLAYERS · 2 TEAMS">
              <div className="flex flex-col items-center py-3 text-center">
                <div className="flex items-center gap-6">
                  <div className="rounded-2xl border border-border/70 bg-[var(--surface2)] px-6 py-3 shadow-sm">
                    <div className="text-[11px] font-extrabold tracking-widest text-muted-foreground uppercase">
                      Game PIN
                    </div>
                    <div
                      className="font-mono text-5xl font-black tracking-widest"
                      style={{ color: 'var(--accent)' }}
                    >
                      482 910
                    </div>
                  </div>
                  <div className="flex flex-col items-start text-left">
                    <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-extrabold text-emerald-700">
                      ● Live Lobby · Scan QR or enter PIN
                    </span>
                    <div className="mt-1.5 text-2xl font-black tracking-tight">
                      Friday Family Game Night
                    </div>
                    <div className="text-sm font-semibold text-muted-foreground">
                      Bilingual EN / FR-QC · 20 Questions · Teams Enabled
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid w-full grid-cols-2 gap-3">
                  {visiblePlayers.map((p) => (
                    <div
                      key={p.name}
                      className="flex items-center gap-3 rounded-2xl border border-border/60 bg-[var(--surface2)] px-4 py-3 shadow-sm animate-in zoom-in-95 duration-200"
                    >
                      <span className="flex size-11 items-center justify-center rounded-2xl bg-muted text-2xl">
                        {p.emoji}
                      </span>
                      <div className="text-left">
                        <div className="text-base font-black">{p.name}</div>
                        <div className="text-xs font-bold text-muted-foreground">{p.team}</div>
                      </div>
                      <span
                        className="ml-auto rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
                        style={{
                          background: 'var(--accent-soft)',
                          color: 'var(--on-soft)',
                        }}
                      >
                        {p.lang}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </TvFrame>

            {/* Two phones joining in FR & EN */}
            <div className="flex items-center justify-center gap-5">
              <PhoneFrame playerName="Marc" langBadge="FR-QC">
                <div className="flex flex-1 flex-col items-center justify-center py-4 text-center">
                  <div className="mb-2 flex size-16 items-center justify-center rounded-3xl bg-muted text-4xl shadow-inner">
                    🐻
                  </div>
                  <div className="text-lg font-black">Marc</div>
                  <div className="mt-1 text-xs font-bold text-muted-foreground">
                    Équipe Québec
                  </div>
                  <div
                    className="mt-4 w-full rounded-2xl py-2.5 text-xs font-extrabold shadow-sm"
                    style={{
                      background: 'var(--success)',
                      color: '#ffffff',
                    }}
                  >
                    ✓ Connecté au salon !
                  </div>
                  <div className="mt-3 text-[11px] font-semibold text-muted-foreground">
                    En attente du début de la partie…
                  </div>
                </div>
              </PhoneFrame>

              <PhoneFrame playerName="Sarah" langBadge="EN">
                <div className="flex flex-1 flex-col items-center justify-center py-4 text-center">
                  <div className="mb-2 flex size-16 items-center justify-center rounded-3xl bg-muted text-4xl shadow-inner">
                    🦊
                  </div>
                  <div className="text-lg font-black">Sarah</div>
                  <div className="mt-1 text-xs font-bold text-muted-foreground">
                    Team Montréal
                  </div>
                  <div
                    className="mt-4 w-full rounded-2xl py-2.5 text-xs font-extrabold shadow-sm"
                    style={{
                      background: 'var(--success)',
                      color: '#ffffff',
                    }}
                  >
                    ✓ You&apos;re in!
                  </div>
                  <div className="mt-3 text-[11px] font-semibold text-muted-foreground">
                    Watch the TV screen…
                  </div>
                </div>
              </PhoneFrame>
            </div>
          </div>
        </>
      )}

      {/* SCENE 3: LIVE TV + PHONES BILINGUAL AUDIO & MULTI-CHOICE + REVEAL (8.0 - 14.0s) */}
      {t >= 8.0 && t < 14.0 && (
        <>
          <CaptionPill
            icon={<Languages className="size-3.5" />}
            tag="Bilingual Live Play"
            title="Audio, image & trivia questions — players answer in EN or FR-QC on their phones"
          />

          <div className="relative z-10 grid w-full max-w-[1460px] grid-cols-[1.45fr_1fr] items-center gap-7 animate-in fade-in duration-300">
            <TvFrame label={`${s3AnsweredCount}/4 ANSWERED`}>
              {!s3Revealed ? (
                <div className="space-y-4">
                  <TimerBar
                    timeLeft={s3TimeLeft}
                    totalSec={15}
                    questionIndex={0}
                    totalQuestions={20}
                  />
                  <div className="rounded-3xl border border-border/60 bg-[var(--surface2)] p-5 shadow-sm">
                    <div className="mb-2 flex items-center justify-between">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold"
                        style={{
                          background: 'var(--accent)',
                          color: 'var(--primary-foreground)',
                        }}
                      >
                        <Music className="size-3.5" /> Auto-Play Audio Clip
                      </span>
                      <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-extrabold text-emerald-700">
                        {s3AnsweredCount} / 4 answered
                      </span>
                    </div>
                    <h2 className="text-center text-2xl font-black tracking-tight">
                      Quel ballet de Tchaïkovski est célèbre pour cette mélodie ?
                    </h2>
                    <p className="mt-0.5 text-center text-sm font-bold text-muted-foreground">
                      Which Tchaikovsky ballet is famous for this oboe melody?
                    </p>

                    {/* Animated full-width audio waveform */}
                    <div className="mt-4 flex h-16 items-center justify-center gap-1.5 rounded-2xl border border-border/60 bg-muted/40 px-4">
                      {WAVE_BARS.map((h, idx) => {
                        const pulse = Math.sin(t * 9 + idx * 0.7) * 18;
                        return (
                          <div
                            // biome-ignore lint/suspicious/noArrayIndexKey: decorative bars
                            key={idx}
                            className="w-2.5 rounded-full transition-all duration-75"
                            style={{
                              height: `${Math.max(18, Math.min(94, h + pulse))}%`,
                              background: 'var(--accent)',
                            }}
                          />
                        );
                      })}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      {['The Nutcracker', 'Swan Lake · Le Lac des cygnes', 'Sleeping Beauty', 'Giselle'].map(
                        (opt, i) => (
                          <div
                            key={opt}
                            className="flex items-center gap-3 rounded-2xl px-4 py-3 text-white shadow-md"
                            style={{ background: quadColor(i) }}
                          >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white/22">
                              <QuadGlyph index={i} size={16} />
                            </span>
                            <span className="truncate text-sm font-black">{opt}</span>
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="overflow-hidden rounded-3xl border border-border/60 bg-[var(--surface2)] shadow-sm animate-in zoom-in-95 duration-200">
                  <div
                    className="flex items-center justify-between px-6 py-4"
                    style={{
                      background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
                      color: 'var(--primary-foreground)',
                    }}
                  >
                    <div className="text-xl font-black">Swan Lake · Le Lac des cygnes</div>
                    <span
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--surface2)] px-3.5 py-1 text-xs font-extrabold"
                      style={{ color: 'var(--success)' }}
                    >
                      <Check className="size-3.5 stroke-[3]" /> 100% Got It!
                    </span>
                  </div>
                  <div className="p-5">
                    <QuestionReveal
                      results={{
                        questionType: 'multiple_choice',
                        options: [
                          'The Nutcracker',
                          'Swan Lake · Le Lac des cygnes',
                          'Sleeping Beauty',
                          'Giselle',
                        ],
                        correctIndex: 1,
                      }}
                      myChosenIndex={1}
                      animate
                    />
                    <div className="mt-3 flex items-center justify-center gap-3 text-xs font-extrabold text-muted-foreground">
                      <span className="rounded-full bg-muted px-3 py-1">
                        ⚡ Fastest: Marc (1.6s)
                      </span>
                      <span className="rounded-full bg-muted px-3 py-1">
                        🔥 Hot Streak: Sarah (3 in a row)
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </TvFrame>

            {/* Players answering on their phones in FR & EN */}
            <div className="flex items-center justify-center gap-5">
              <PhoneFrame playerName="Marc" langBadge="FR-QC">
                {!s3Revealed ? (
                  <div className="space-y-2.5">
                    <div className="text-center text-xs font-extrabold text-foreground">
                      Quel ballet de Tchaïkovski ?
                    </div>
                    {['Casse-Noisette', 'Le Lac des cygnes', 'La Belle au bois dormant', 'Giselle'].map(
                      (opt, i) => {
                        const chosen = s3MarcPicked && i === 1;
                        return (
                          <div
                            key={opt}
                            className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-black text-white transition-all ${
                              chosen ? 'scale-[1.03] ring-2 ring-slate-900 shadow-lg' : ''
                            }`}
                            style={{
                              background: quadColor(i),
                              opacity: s3MarcPicked && !chosen ? 0.35 : 1,
                            }}
                          >
                            <QuadGlyph index={i} size={13} />
                            <span className="truncate">{opt}</span>
                            {chosen && <Check className="ml-auto size-4 stroke-[3]" />}
                          </div>
                        );
                      },
                    )}
                    {s3MarcPicked && (
                      <div className="pt-1 text-center text-[11px] font-extrabold text-emerald-600">
                        ✓ Réponse envoyée !
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center py-4 text-center">
                    <div
                      className="w-full rounded-2xl p-4 text-white shadow-md"
                      style={{
                        background:
                          'linear-gradient(135deg, color-mix(in srgb, var(--success) 90%, #000) 0%, color-mix(in srgb, var(--success) 75%, var(--accent)) 100%)',
                      }}
                    >
                      <div className="text-lg font-black">✓ Bravo !</div>
                      <div className="mt-1 text-2xl font-black">+960 pts</div>
                      <div className="mt-1 text-[11px] font-bold opacity-90">
                        #1 · Équipe Québec
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2 text-lg">🔥 👏 😂</div>
                  </div>
                )}
              </PhoneFrame>

              <PhoneFrame playerName="Sarah" langBadge="EN">
                {!s3Revealed ? (
                  <div className="space-y-2.5">
                    <div className="text-center text-xs font-extrabold text-foreground">
                      Which Tchaikovsky ballet?
                    </div>
                    {['The Nutcracker', 'Swan Lake', 'Sleeping Beauty', 'Giselle'].map((opt, i) => {
                      const chosen = s3SarahPicked && i === 1;
                      return (
                        <div
                          key={opt}
                          className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-black text-white transition-all ${
                            chosen ? 'scale-[1.03] ring-2 ring-slate-900 shadow-lg' : ''
                          }`}
                          style={{
                            background: quadColor(i),
                            opacity: s3SarahPicked && !chosen ? 0.35 : 1,
                          }}
                        >
                          <QuadGlyph index={i} size={13} />
                          <span className="truncate">{opt}</span>
                          {chosen && <Check className="ml-auto size-4 stroke-[3]" />}
                        </div>
                      );
                    })}
                    {s3SarahPicked && (
                      <div className="pt-1 text-center text-[11px] font-extrabold text-emerald-600">
                        ✓ Locked in!
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center py-4 text-center">
                    <div
                      className="w-full rounded-2xl p-4 text-white shadow-md"
                      style={{
                        background:
                          'linear-gradient(135deg, color-mix(in srgb, var(--success) 90%, #000) 0%, color-mix(in srgb, var(--success) 75%, var(--accent)) 100%)',
                      }}
                    >
                      <div className="text-lg font-black">✓ Nailed it!</div>
                      <div className="mt-1 text-2xl font-black">+910 pts</div>
                      <div className="mt-1 text-[11px] font-bold opacity-90">
                        #2 · Team Montréal
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2 text-lg">🎉 🔥 ⚡</div>
                  </div>
                )}
              </PhoneFrame>
            </div>
          </div>
        </>
      )}

      {/* SCENE 4: 3D SPACE ZOOM ON TV + PHONE RACING TO GUESS (14.0 - 19.5s) */}
      {t >= 14.0 && t < 19.5 && (
        <>
          <CaptionPill
            icon={<Globe className="size-3.5" />}
            tag="3D Space Zoom"
            title="TV zooms from 2K NASA Earth orbit into the city — race to guess on your phone!"
          />

          <div className="relative z-10 grid w-full max-w-[1440px] grid-cols-[1.8fr_0.85fr] items-center gap-7 animate-in fade-in duration-300">
            <TvFrame label={s4Revealed ? 'TARGET LOCKED: MONTRÉAL' : 'ZOOMING FROM ORBIT'}>
              <div className="space-y-3">
                <TimerBar
                  timeLeft={Math.ceil(s4TimeLeft)}
                  totalSec={Math.ceil(s4TotalSec)}
                  questionIndex={5}
                  totalQuestions={20}
                />
                <div className="h-[430px] w-full overflow-hidden rounded-2xl shadow-lg ring-1 ring-border/50">
                  <SpaceZoomViewer
                    geo={MONTREAL_GEO}
                    totalSec={s4TotalSec}
                    timeLeft={s4TimeLeft}
                    revealed={s4Revealed}
                  />
                </div>
              </div>
            </TvFrame>

            <div className="flex justify-center">
              <PhoneFrame playerName="Sarah" langBadge="EN / FR">
                <div className="space-y-2.5">
                  <div className="rounded-xl bg-muted/60 px-3 py-2 text-center text-xs font-extrabold">
                    Which city is on the TV?
                    <div className="text-[11px] font-semibold text-muted-foreground">
                      Quelle ville voit-on ?
                    </div>
                  </div>
                  {['Montréal', 'Toronto', 'Québec', 'Ottawa'].map((city, i) => {
                    const picked = s4PhonePicked && i === 0;
                    const win = s4Revealed && i === 0;
                    return (
                      <div
                        key={city}
                        className={`flex items-center gap-2.5 rounded-xl px-3.5 py-3 text-sm font-black text-white transition-all ${
                          picked || win ? 'scale-[1.03] ring-2 ring-slate-900 shadow-lg' : ''
                        }`}
                        style={{
                          background: win ? 'var(--success)' : quadColor(i),
                          opacity: (s4PhonePicked || s4Revealed) && i !== 0 ? 0.35 : 1,
                        }}
                      >
                        <QuadGlyph index={i} size={15} />
                        <span>{city}</span>
                        {(picked || win) && <Check className="ml-auto size-4 stroke-[3]" />}
                      </div>
                    );
                  })}
                  {s4Revealed ? (
                    <div
                      className="rounded-xl py-2 text-center text-xs font-extrabold text-white"
                      style={{ background: 'var(--success)' }}
                    >
                      ⚡ Fastest guess! +1,150 pts
                    </div>
                  ) : s4PhonePicked ? (
                    <div className="text-center text-xs font-extrabold text-emerald-600">
                      ⚡ Locked in at 2.1s!
                    </div>
                  ) : (
                    <div className="text-center text-[11px] font-bold text-muted-foreground">
                      Faster guess = more points!
                    </div>
                  )}
                </div>
              </PhoneFrame>
            </div>
          </div>
        </>
      )}

      {/* SCENE 5: ALL OTHER QUESTION TYPES + LIVE THEME MORPH (19.5 - 25.0s) */}
      {t >= 19.5 && t < 25.0 && (
        <>
          <CaptionPill
            icon={<Palette className="size-3.5" />}
            tag={t >= 22.0 ? `Live Theme: ${activeThemeLabel}` : '8 Question Types'}
            title="Multi-Select · Put in Order · Match Pairs · Closest Number · Geo Map Pins"
          />

          <div className="relative z-10 grid w-full max-w-[1380px] grid-cols-2 gap-5 animate-in fade-in duration-300">
            {/* 1. Multi-Select */}
            <div className="overflow-hidden rounded-[26px] border border-border/60 bg-[var(--surface2)]/95 shadow-xl">
              <div
                className="flex items-center justify-between px-5 py-3"
                style={{
                  background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
                  color: 'var(--primary-foreground)',
                }}
              >
                <span className="text-sm font-black">Multi-Select · Choix multiples</span>
                <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-extrabold text-foreground">
                  Lobes du cortex cérébral
                </span>
              </div>
              <div className="p-4">
                <QuestionReveal
                  results={{
                    questionType: 'multi_select',
                    options: ['Frontal lobe', 'Parietal lobe', 'Occipital lobe', 'Ventral lobe'],
                    correctIndices: [0, 1, 2],
                  }}
                  myChosenIndices={[1, 2, 3]}
                />
              </div>
            </div>

            {/* 2. Put in Order */}
            <div className="overflow-hidden rounded-[26px] border border-border/60 bg-[var(--surface2)]/95 shadow-xl">
              <div
                className="flex items-center justify-between px-5 py-3"
                style={{
                  background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
                  color: 'var(--primary-foreground)',
                }}
              >
                <span className="text-sm font-black">Put in Order · Remettre en ordre</span>
                <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-extrabold text-foreground">
                  Geological Eras
                </span>
              </div>
              <div className="p-4">
                <QuestionReveal
                  results={{
                    questionType: 'ordering',
                    options: ['Paleozoic', 'Mesozoic', 'Cenozoic'],
                    correctOrder: ['Paleozoic', 'Mesozoic', 'Cenozoic'],
                  }}
                  myChosenOrder={['Paleozoic', 'Cenozoic', 'Mesozoic']}
                />
              </div>
            </div>

            {/* 3. Match Pairs */}
            <div className="overflow-hidden rounded-[26px] border border-border/60 bg-[var(--surface2)]/95 shadow-xl">
              <div
                className="flex items-center justify-between px-5 py-3"
                style={{
                  background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
                  color: 'var(--primary-foreground)',
                }}
              >
                <span className="text-sm font-black">Match Pairs · Associer les paires</span>
                <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-extrabold text-foreground">
                  Drag &amp; Match
                </span>
              </div>
              <div className="space-y-2.5 p-4">
                {[
                  { left: 'Québec', right: 'Château Frontenac', ok: true },
                  { left: 'Montréal', right: 'Oratoire Saint-Joseph', ok: true },
                  { left: 'Ottawa', right: 'Parliament Hill', ok: false },
                ].map((pair) => (
                  <div
                    key={pair.left}
                    className="flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-black shadow-sm"
                    style={
                      pair.ok
                        ? {
                            background:
                              'linear-gradient(135deg, color-mix(in srgb, var(--success) 92%, #000) 0%, color-mix(in srgb, var(--success) 78%, var(--accent)) 100%)',
                            color: '#ffffff',
                          }
                        : {
                            background:
                              'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
                            color: 'var(--primary-foreground)',
                          }
                    }
                  >
                    <span className="rounded-lg bg-white/22 px-2.5 py-0.5 text-xs">
                      {pair.left}
                    </span>
                    <ArrowRight className="size-3.5 shrink-0" />
                    <span className="flex-1 truncate">{pair.right}</span>
                    {pair.ok && (
                      <span
                        className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-extrabold"
                        style={{ color: 'var(--success)' }}
                      >
                        ✓ Matched
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 4. Closest Number + Geo Map Pin */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col justify-between overflow-hidden rounded-[26px] border border-border/60 bg-[var(--surface2)]/95 shadow-xl">
                <div
                  className="px-4 py-3 text-sm font-black"
                  style={{
                    background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
                    color: 'var(--primary-foreground)',
                  }}
                >
                  <Hash className="mr-1 inline size-4" /> Closest Number
                </div>
                <div className="flex flex-1 flex-col items-center justify-center p-4 text-center">
                  <div className="text-xs font-bold text-muted-foreground">
                    Expo 67 — Montréal
                  </div>
                  <div
                    className="my-2 text-5xl font-black tabular-nums"
                    style={{ color: 'var(--accent)' }}
                  >
                    1967
                  </div>
                  <span
                    className="rounded-full px-3 py-1 text-xs font-extrabold text-white"
                    style={{ background: 'var(--success)' }}
                  >
                    Sarah guessed 1968!
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between overflow-hidden rounded-[26px] border border-border/60 bg-[var(--surface2)]/95 shadow-xl">
                <div
                  className="px-4 py-3 text-sm font-black"
                  style={{
                    background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
                    color: 'var(--primary-foreground)',
                  }}
                >
                  <MapPin className="mr-1 inline size-4" /> Geo Map Pin
                </div>
                <div className="flex flex-1 flex-col items-center justify-center p-4 text-center">
                  <div
                    className="mb-2 flex size-14 items-center justify-center rounded-2xl shadow-inner"
                    style={{
                      background: 'color-mix(in srgb, var(--accent) 16%, transparent)',
                      color: 'var(--accent)',
                    }}
                  >
                    <MapPin className="size-8" />
                  </div>
                  <div className="text-sm font-black">Drop a pin anywhere on Earth</div>
                  <span
                    className="mt-2 rounded-full px-3 py-1 text-xs font-extrabold text-white"
                    style={{ background: 'var(--success)' }}
                  >
                    🎯 12 km from target!
                  </span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* SCENE 6: PODIUM & SUPERLATIVE AWARDS (25.0 - 28.0s) */}
      {t >= 25.0 && t < 28.0 && (
        <>
          <CaptionPill
            icon={<Trophy className="size-3.5" />}
            tag="Podium & Awards"
            title="Live leaderboard, team standings & fun end-of-game superlative trophies"
          />

          <div className="relative z-10 w-full max-w-[1060px] animate-in fade-in zoom-in-95 duration-300">
            <TvFrame label="FINAL PODIUM">
              <div className="py-2 text-center">
                <div className="mb-6 flex items-end justify-center gap-6">
                  {/* 2nd */}
                  <div className="flex w-48 flex-col items-center">
                    <div className="text-4xl">🐻</div>
                    <div className="mt-1 text-lg font-black">Marc</div>
                    <div className="text-xs font-bold text-muted-foreground">3,180 pts</div>
                    <div className="mt-2 flex h-24 w-full items-center justify-center rounded-t-2xl bg-slate-300 text-2xl font-black text-slate-800 shadow-inner">
                      2nd
                    </div>
                  </div>
                  {/* 1st */}
                  <div className="flex w-56 flex-col items-center">
                    <div className="text-5xl">🦊</div>
                    <div className="mt-1 text-xl font-black">Sarah</div>
                    <div className="text-xs font-extrabold text-amber-600">3,420 pts</div>
                    <div
                      className="mt-2 flex h-36 w-full items-center justify-center rounded-t-2xl text-3xl font-black shadow-lg"
                      style={{
                        background:
                          'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
                        color: 'var(--primary-foreground)',
                      }}
                    >
                      🏆 1st
                    </div>
                  </div>
                  {/* 3rd */}
                  <div className="flex w-48 flex-col items-center">
                    <div className="text-4xl">🦄</div>
                    <div className="mt-1 text-lg font-black">Chloé</div>
                    <div className="text-xs font-bold text-muted-foreground">2,950 pts</div>
                    <div className="mt-2 flex h-20 w-full items-center justify-center rounded-t-2xl bg-amber-200 text-2xl font-black text-amber-900 shadow-inner">
                      3rd
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-3">
                  {[
                    { icon: <Zap className="size-4" />, title: 'Speed Demon', who: 'Marc · 1.6s avg' },
                    { icon: <Flame className="size-4" />, title: 'Hot Streak', who: 'Sarah · 7 in a row' },
                    { icon: <MapPin className="size-4" />, title: 'Map Sniper', who: 'Chloé · 12 km' },
                  ].map((award) => (
                    <div
                      key={award.title}
                      className="flex items-center gap-2.5 rounded-2xl border border-border/60 bg-[var(--surface2)] px-4 py-2.5 shadow-sm"
                    >
                      <span
                        className="flex size-8 items-center justify-center rounded-xl"
                        style={{
                          background: 'var(--accent)',
                          color: 'var(--primary-foreground)',
                        }}
                      >
                        {award.icon}
                      </span>
                      <div className="text-left">
                        <div className="text-xs font-black">{award.title}</div>
                        <div className="text-[11px] font-bold text-muted-foreground">
                          {award.who}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </TvFrame>
          </div>
        </>
      )}

      {/* SCENE 7: CLEAN OUTRO (28.0 - 30.0s) */}
      {t >= 28.0 && (
        <div className="relative z-10 flex max-w-3xl flex-col items-center text-center animate-in fade-in zoom-in-95 duration-400">
          <div
            className="mb-5 flex size-20 items-center justify-center rounded-[26px] shadow-2xl"
            style={{
              background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)',
              color: 'var(--primary-foreground)',
            }}
          >
            <Sparkles className="size-10" />
          </div>
          <h1 className="text-6xl font-black tracking-tight sm:text-7xl">
            Quiz<span style={{ color: 'var(--accent)' }}>Ami</span>
          </h1>
          <p className="mt-3 text-2xl font-extrabold text-muted-foreground">
            TV + Phones Party Trivia · English &amp; Français (Québec)
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {[
              'React + Three.js + Socket.IO',
              '8 Question Types + 3D Space Zoom',
              '2,000+ EN/FR Questions',
              '10 Live Themes',
            ].map((tag) => (
              <span
                key={tag}
                className="rounded-full px-4 py-1.5 text-sm font-extrabold shadow-sm"
                style={{
                  background: 'var(--accent)',
                  color: 'var(--primary-foreground)',
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      <ProgressStrip elapsed={elapsed} />
    </div>
  );
}
