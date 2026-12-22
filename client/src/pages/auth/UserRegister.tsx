import { Zap } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppAlert } from '@/components/AppAlert';
import { AppLogo, AuthCard, Subtitle } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { Input } from '../../components/Input';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

export default function UserRegister() {
  const { registerUser } = useAuth();
  const { appName, allowedDomain, configStatus } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const domainHint = allowedDomain ? `@${allowedDomain}` : 'configured domain';
  // Only call registration "disabled" once the server has actually said so. While the
  // config is loading (or couldn't load) the form stays usable: the server checks the domain.
  const disabled = configStatus === 'ready' && !allowedDomain;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const err = await registerUser(email, password, username);
    setLoading(false);
    if (err) setError(err);
    else navigate('/u');
  }

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col items-center justify-center overflow-hidden px-4 py-8">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-20 size-80 rounded-full bg-primary/18 blur-3xl sm:size-96" />
        <div className="absolute -right-20 -bottom-24 size-80 rounded-full bg-emerald-400/14 blur-3xl sm:size-96" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex size-13 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_10px_28px_-8px_color-mix(in_oklch,var(--primary),transparent_25%)]">
            <Zap className="size-6.5 fill-current" />
          </div>
          <AppLogo className="text-3xl font-black tracking-tight">{appName || 'QuizAmi'}</AppLogo>
          <Subtitle className="mt-1.5">Create your host account</Subtitle>
          {allowedDomain && (
            <p className="mt-1.5 text-xs font-semibold text-muted-foreground">
              Use an email ending in {domainHint}
            </p>
          )}
        </div>

        <AuthCard className="max-w-none rounded-[28px] border border-border/60 bg-[var(--surface2)]/95 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl">
          {error && <AppAlert variant="error">{error}</AppAlert>}

          {disabled && (
            <AppAlert variant="error" className="mb-4">
              Registration is currently disabled (no allowed domain configured).
            </AppAlert>
          )}

          <form onSubmit={handleSubmit}>
            <Input
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              placeholder={allowedDomain ? `you@${allowedDomain}` : 'you@example.com'}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={disabled}
            />
            <Input
              id="username"
              label="Display name"
              type="text"
              autoComplete="username"
              placeholder="Your name"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={disabled}
            />
            <Input
              id="password"
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 6 characters"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={disabled}
            />
            <Button
              type="submit"
              disabled={loading || disabled}
              variant="default"
              size="lg"
              className="mt-2 w-full"
            >
              {loading ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-primary hover:underline">
              Sign in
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
