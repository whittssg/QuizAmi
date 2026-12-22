import { LogOut, Menu, Play, X, Zap } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

const navBtn =
  'rounded-full px-3.5 py-1.5 text-sm font-bold text-muted-foreground transition-all hover:bg-muted/80 hover:text-foreground';

interface Props {
  basePath: string;
  loginPath: string;
  showUsers?: boolean;
  showMyGames?: boolean;
  playLabel?: string;
}

export default function CreatorNavBar({
  basePath,
  loginPath,
  showUsers = false,
  showMyGames = false,
  playLabel = 'Play ↗',
}: Props) {
  const { logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { appName } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  const active = (path: string) =>
    cn(
      navBtn,
      location.pathname === path &&
        'bg-secondary text-secondary-foreground shadow-2xs ring-1 ring-primary/15',
    );

  const links = [
    { to: basePath, label: 'Dashboard' },
    { to: `${basePath}/quiz/new`, label: '+ New Quiz' },
    { to: `${basePath}/history`, label: 'History' },
    ...(showMyGames ? [{ to: `${basePath}/my-games`, label: 'My games' }] : []),
    ...(showUsers ? [{ to: `${basePath}/users`, label: 'Users' }] : []),
    { to: `${basePath}/settings`, label: 'Settings' },
  ];

  async function handleLogout() {
    setMenuOpen(false);
    await logout();
    navigate(loginPath);
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-border/60 bg-card/85 shadow-[0_4px_20px_-8px_rgba(15,23,42,0.08)] backdrop-blur-xl">
      <div className="flex min-h-16 w-full items-center gap-3 px-4 sm:px-8">
        <Link
          to={basePath}
          className="mr-3 flex min-w-0 items-center gap-2.5 text-lg font-black tracking-tight sm:mr-6 sm:text-xl"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_6px_16px_-4px_color-mix(in_oklch,var(--primary),transparent_35%)]">
            <Zap className="size-4.5 fill-current" />
          </span>
          <span className="truncate">{appName || 'QuizAmi'}</span>
        </Link>

        <div className="hidden flex-wrap items-center gap-1.5 md:flex">
          {links.map(({ to, label }) => {
            const isNewQuiz = label === '+ New Quiz';
            return (
              <Link
                key={to}
                to={to}
                className={
                  isNewQuiz
                    ? 'ml-1.5 rounded-full bg-primary px-4 py-1.5 text-sm font-bold text-primary-foreground shadow-[0_4px_14px_-4px_color-mix(in_oklch,var(--primary),transparent_30%)] transition hover:-translate-y-px hover:brightness-108'
                    : active(to)
                }
              >
                {label}
              </Link>
            );
          })}
        </div>

        <div className="flex-1" />

        <div className="hidden items-center gap-1.5 md:flex">
          <a href="/play" target="_blank" className={navBtn} rel="noopener">
            {playLabel}
          </a>
          <Button type="button" onClick={handleLogout} variant="ghost" size="sm">
            Log out
          </Button>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="md:hidden"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </Button>
      </div>

      {menuOpen && (
        <div className="border-t border-border bg-card px-3 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {links.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className={cn(active(to), 'block px-3 py-2.5')}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </Link>
            ))}
            <a
              href="/play"
              target="_blank"
              rel="noopener"
              className={cn(navBtn, 'flex items-center gap-2 px-3 py-2.5')}
              onClick={() => setMenuOpen(false)}
            >
              <Play className="size-4" /> {playLabel}
            </a>
            <Button
              type="button"
              variant="ghost"
              className="justify-start px-3"
              onClick={handleLogout}
            >
              <LogOut className="size-4" /> Log out
            </Button>
          </div>
        </div>
      )}
    </nav>
  );
}
