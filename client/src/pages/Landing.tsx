import {
  Globe,
  Headphones,
  Languages,
  MapPin,
  Play,
  Sparkles,
  Telescope,
  Trophy,
  Tv,
  Users,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const FEATURES = [
  {
    icon: Globe,
    title: 'Space Zoom',
    desc: 'Dive straight from orbit into Montréal, Québec City, Paris, Tokyo & 30+ cities.',
    accent: 'from-sky-500 to-indigo-600',
    bg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  },
  {
    icon: Telescope,
    title: 'Stars & Galaxies',
    desc: 'Reverse zoom-out across planets, nebulae & live twinkling star constellations.',
    accent: 'from-violet-500 to-fuchsia-600',
    bg: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
  },
  {
    icon: Headphones,
    title: 'Music Audio Clips',
    desc: '115+ instant 30-second song clips — guess the title, artist, or decade.',
    accent: 'from-pink-500 to-rose-500',
    bg: 'bg-pink-500/10 text-pink-600 dark:text-pink-400',
  },
  {
    icon: Languages,
    title: 'Bilingual EN / FR',
    desc: 'English & Québécois French players in the exact same room, on the same game.',
    accent: 'from-emerald-500 to-teal-600',
    bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  {
    icon: MapPin,
    title: 'Live Map Pins',
    desc: 'Drop a pin anywhere on Earth and score points by real-world distance.',
    accent: 'from-amber-500 to-orange-600',
    bg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  {
    icon: Trophy,
    title: 'Party Mode & Awards',
    desc: 'Teams, floating emoji reactions, 2× final question & podium trophies.',
    accent: 'from-yellow-500 to-amber-600',
    bg: 'bg-yellow-500/10 text-amber-600 dark:text-amber-400',
  },
] as const;

export default function Landing() {
  const { displayName } = useApp();

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Animated aurora background orbs */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-32 -left-24 size-[28rem] rounded-full bg-indigo-500/20 blur-3xl sm:size-[36rem]"
          style={{ animation: 'orbDriftA 14s ease-in-out infinite' }}
        />
        <div
          className="absolute top-1/4 -right-28 size-[26rem] rounded-full bg-pink-500/20 blur-3xl sm:size-[34rem]"
          style={{ animation: 'orbDriftB 16s ease-in-out infinite' }}
        />
        <div
          className="absolute -bottom-32 left-1/3 size-[24rem] rounded-full bg-amber-400/20 blur-3xl sm:size-[32rem]"
          style={{ animation: 'orbDriftA 18s ease-in-out infinite reverse' }}
        />
      </div>

      {/* Top bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Zap className="size-4.5 fill-current" />
          </span>
          <span className="text-xl font-black tracking-tight">{displayName}</span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="rounded-xl px-3.5 py-2 text-sm font-bold text-foreground/80 transition hover:bg-muted hover:text-foreground"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="hidden rounded-xl border border-border bg-card/80 px-3.5 py-2 text-sm font-bold text-foreground shadow-xs backdrop-blur-sm transition hover:bg-card sm:inline-flex"
          >
            Create account
          </Link>
        </div>
      </header>

      {/* Hero section */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center px-5 pt-6 pb-16 text-center sm:px-8 sm:pt-12">
        <div
          className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-card/80 px-4 py-1.5 text-xs font-extrabold tracking-wide text-foreground shadow-sm backdrop-blur-md sm:text-sm"
          style={{ animation: 'heroRise 0.4s ease both' }}
        >
          <Sparkles className="size-4 text-amber-500" />
          <span>EN · FR</span>
          <span className="opacity-35">|</span>
          <span>Live Family Game Night</span>
        </div>

        <h1
          className="max-w-4xl text-4xl leading-[1.06] font-black tracking-tight sm:text-6xl lg:text-7xl"
          style={{ animation: 'heroRise 0.5s ease 0.06s both' }}
        >
          Turn any living room into a{' '}
          <span className="hero-shimmer-text">live game show.</span>
        </h1>

        <p
          className="mt-5 max-w-2xl text-base leading-relaxed font-medium text-muted-foreground sm:text-xl"
          style={{ animation: 'heroRise 0.5s ease 0.12s both' }}
        >
          Big-screen trivia built for Québec &amp; Canadian game nights — scan the QR code, pick an
          avatar, and play in English or French at the exact same time.
        </p>

        {/* Primary CTA row */}
        <div
          className="mt-8 flex w-full max-w-md flex-col items-center justify-center gap-3.5 sm:max-w-none sm:flex-row"
          style={{ animation: 'heroRise 0.5s ease 0.18s both' }}
        >
          <Link
            to="/play"
            className="game-cta-btn inline-flex h-13 w-full items-center justify-center gap-2.5 rounded-xl bg-primary px-8 text-base font-bold text-primary-foreground sm:w-auto"
          >
            <Play className="size-4.5 fill-current" />
            Play a Game
          </Link>
          <Link
            to="/login"
            className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-border bg-card/85 px-7 text-base font-extrabold text-foreground shadow-sm backdrop-blur-md transition hover:-translate-y-0.5 hover:border-foreground/30 hover:bg-card sm:w-auto"
          >
            <Tv className="size-5" />
            Host a Night
          </Link>
        </div>

        {/* Social proof pills */}
        <div
          className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-bold text-muted-foreground sm:text-sm"
          style={{ animation: 'heroRise 0.5s ease 0.24s both' }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-4 text-indigo-500" /> Zero app download
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Languages className="size-4 text-emerald-500" /> 2,000+ EN/FR questions
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Tv className="size-4 text-pink-500" /> TV + phone sync
          </span>
        </div>

        {/* Feature showcase grid */}
        <section className="mt-14 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, idx) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="feature-pop-card group relative overflow-hidden rounded-3xl border border-border/80 bg-card/80 p-5 shadow-sm backdrop-blur-md"
                style={{ animationDelay: `${0.26 + idx * 0.06}s` }}
              >
                <div
                  aria-hidden
                  className={`pointer-events-none absolute -top-10 -right-10 size-28 rounded-full bg-gradient-to-br opacity-10 blur-2xl transition-opacity group-hover:opacity-25 ${f.accent}`}
                />
                <div
                  className={`mb-3.5 inline-flex size-12 items-center justify-center rounded-2xl ${f.bg}`}
                >
                  <Icon className="size-6" />
                </div>
                <h2 className="text-lg font-extrabold tracking-tight text-foreground">{f.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
              </div>
            );
          })}
        </section>

        <p className="mt-12 text-xs font-semibold text-muted-foreground">
          Soirée quiz en direct · Built for living rooms across Québec &amp; Canada
        </p>
      </main>
    </div>
  );
}
