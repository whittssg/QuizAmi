import { Zap } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppAlert } from '@/components/AppAlert';
import { AppLogo, AuthCard, Subtitle } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Input } from '../../components/Input';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

export default function UserLogin() {
  const { login } = useAuth();
  const { appName } = useApp();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(identifier, password);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    navigate(result.role === 'super_admin' ? '/admin' : '/u');
  }

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col items-center justify-center overflow-hidden px-4 py-8">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-20 size-80 rounded-full bg-primary/18 blur-3xl sm:size-96" />
        <div className="absolute -right-20 -bottom-24 size-80 rounded-full bg-amber-400/14 blur-3xl sm:size-96" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex size-13 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_10px_28px_-8px_color-mix(in_oklch,var(--primary),transparent_25%)]">
            <Zap className="size-6.5 fill-current" />
          </div>
          <AppLogo className="text-3xl font-black tracking-tight">{appName || 'QuizAmi'}</AppLogo>
          <Subtitle className="mt-1.5">Sign in to create and host game nights</Subtitle>
        </div>

        <AuthCard className="max-w-none rounded-[28px] border border-border/60 bg-[var(--surface2)]/95 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl">
          {error && <AppAlert variant="error">{error}</AppAlert>}

          <form onSubmit={handleSubmit}>
            <Input
              id="identifier"
              label="Email or username"
              type="text"
              autoComplete="username"
              placeholder="you@example.com"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
            <Input
              id="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button
              type="submit"
              disabled={loading}
              variant="default"
              size="lg"
              className="mt-2 w-full"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            No account?{' '}
            <Link to="/register" className="font-bold text-primary hover:underline">
              Create one
            </Link>
          </p>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            <Link to="/play" className="font-semibold hover:text-foreground">
              Join a game
            </Link>{' '}
            ·{' '}
            <Link to="/" className="font-semibold hover:text-foreground">
              Home
            </Link>
          </p>
        </AuthCard>
      </div>
    </div>
  );
}
