import { ArrowRight, Zap } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppAlert } from '@/components/AppAlert';
import {
  AvatarDisplay,
  AvatarPicker,
  loadSavedAvatar,
  saveAvatar,
} from '@/components/AvatarPicker';
import { Input } from '@/components/Input';
import { AppLogo, AuthCard, Subtitle } from '@/components/layout';
import { Button } from '@/components/ui/button';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { localeName } from '@/helpers/locale';
import {
  cleanPin,
  clearPlayerSession,
  loadPlayerSession,
  savePlayerSession,
} from '@/helpers/playerSession';
import { getSocket, useSocketEvent } from '@/hooks/useSocket';
import { apiFetch } from '@/lib/api';

import type { AuthUser } from '@/types';

function defaultJoinName(user: AuthUser | null): string {
  if (!user) return '';
  return (user.playDisplayName?.trim() || user.username || '').slice(0, 24);
}

function defaultJoinAvatar(user: AuthUser | null): string {
  if (user?.playAvatar?.trim()) return user.playAvatar.trim();
  return loadSavedAvatar();
}

export default function Join() {
  const { pin: pinParam } = useParams<{ pin?: string }>();
  const navigate = useNavigate();
  const socket = getSocket();
  const { token, user } = useAuth();

  const { appName, appSubtitle } = useApp();
  const [pin, setPin] = useState(pinParam ?? '');
  const [username, setUsername] = useState('');
  const [avatar, setAvatar] = useState<string>(() => loadSavedAvatar());
  const [locale, setLocale] = useState<string>(() => loadPlayerSession().locale || 'base');
  const [availableLocales, setAvailableLocales] = useState<string[]>([]);
  const [baseLocale, setBaseLocale] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);
  const [step, setStep] = useState<'form' | 'avatar'>('form');

  const resolvedLocale = locale === 'base' ? (baseLocale ?? 'en') : locale;
  const isFr = resolvedLocale.toLowerCase().startsWith('fr');

  useEffect(() => {
    const cleaned = cleanPin(pinParam ?? '');
    if (!cleaned || cleaned.length < 4) return;
    apiFetch<{ baseLocale: string | null; locales: string[] }>(
      `/api/play/sessions/${cleaned}/locales`,
    )
      .then(({ ok, data }) => {
        if (!ok) return;
        setAvailableLocales(data.locales);
        setBaseLocale(data.baseLocale);
      })
      .catch(() => {});
  }, [pinParam]);

  useEffect(() => {
    if (!user) return;
    setUsername((prev) => prev || defaultJoinName(user));
    setAvatar((prev) => prev || defaultJoinAvatar(user));
  }, [user]);

  useEffect(() => {
    const stored = loadPlayerSession();

    if (!stored.playerId || !stored.username || !stored.pin || !stored.sessionId) return;

    setJoining(true);

    // socket.io buffers emits until connected — no 'connect' listener needed.
    socket.connect();
    socket.emit('player:join', {
      pin: stored.pin,
      username: stored.username,
      avatar: stored.avatar ?? '',
      playerId: Number(stored.playerId),
      authToken: token ?? undefined,
      locale: stored.locale || 'base',
    });
  }, [socket, token]);

  useSocketEvent<{ playerId: number; sessionId: number; status: string; username?: string }>(
    'player:joined',
    (data) => {
      savePlayerSession({
        playerId: data.playerId,
        sessionId: data.sessionId,
        username: data.username,
        avatar,
        pin: cleanPin(pin),
        locale,
      });
      if (avatar) saveAvatar(avatar);
      navigate(`/play/game/${data.sessionId}`);
    },
  );

  useSocketEvent<{ message: string }>('player:error', (data) => {
    setError(data.message);
    setJoining(false);
    setStep('form');
    // Only clear session on hard failures — keep storage for retry on reload/reconnect
    if (data.message === 'Invalid PIN' || data.message === 'Game has ended') {
      clearPlayerSession();
    }
  });

  function handleFormNext(e: FormEvent) {
    e.preventDefault();
    setError('');
    const cleanedPin = cleanPin(pin);
    const cleanName = username.trim();
    if (!cleanedPin || cleanedPin.length < 4) {
      setError('Enter a valid PIN');
      return;
    }
    if (!cleanName) {
      setError('Enter your name');
      return;
    }
    setStep('avatar');
    // Best-effort: populate the language selector. Never blocks joining if
    // this fails or the quiz has no translations — the selector still shows
    // "Original" and the server falls back to the base language regardless.
    apiFetch<{ baseLocale: string | null; locales: string[] }>(
      `/api/play/sessions/${cleanedPin}/locales`,
    )
      .then(({ ok, data }) => {
        setAvailableLocales(ok ? data.locales : []);
        setBaseLocale(ok ? data.baseLocale : null);
      })
      .catch(() => {
        setAvailableLocales([]);
        setBaseLocale(null);
      });
  }

  function handleJoin() {
    if (joining) return;
    setError('');
    setJoining(true);

    // socket.io buffers emits until connected — no 'connect' listener needed.
    socket.connect();
    socket.emit('player:join', {
      pin: cleanPin(pin),
      username: username.trim(),
      avatar,
      authToken: token ?? undefined,
      locale,
    });
  }

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col justify-center overflow-hidden px-4 py-6 sm:items-center sm:p-6">
      {/* Subtle warm living-room ambient glow */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-20 size-72 rounded-full bg-indigo-500/18 blur-3xl sm:size-96" />
        <div className="absolute -right-20 -bottom-24 size-72 rounded-full bg-amber-400/16 blur-3xl sm:size-96" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[430px] flex-col">
        {/* Compact brand header above the card */}
        <div className="mb-5 text-center sm:mb-6">
          <div className="mx-auto mb-3 flex size-13 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_10px_28px_-8px_color-mix(in_oklch,var(--primary),transparent_25%)]">
            <Zap className="size-6.5 fill-current" />
          </div>
          <AppLogo className="text-3xl font-black tracking-tight sm:text-4xl">
            {appName || 'QuizAmi'}
          </AppLogo>
          {appSubtitle && step === 'form' && (
            <p className="mt-1.5 text-sm font-semibold text-foreground/85">{appSubtitle}</p>
          )}
          <Subtitle className="mt-1">
            {step === 'form'
              ? pinParam
                ? isFr
                  ? 'Entrez votre nom pour rejoindre la partie'
                  : 'Enter your name to join the game'
                : isFr
                  ? `Entrez un code PIN pour rejoindre${appName ? ` ${appName}` : ''}`
                  : `Enter a PIN to join${appName ? ` ${appName}` : ''}`
              : isFr
                ? 'Choisissez votre avatar et rejoignez la partie'
                : 'Pick your avatar and jump in'}
          </Subtitle>
        </div>

        <AuthCard
          maxWidth="lg"
          className="max-w-none rounded-3xl border border-border/60 bg-[var(--surface2)]/95 shadow-[0_20px_50px_-16px_rgba(15,23,42,0.16)] backdrop-blur-xl"
        >
          {error && <AppAlert variant="error">{error}</AppAlert>}

          {step === 'form' ? (
            <form onSubmit={handleFormNext} className="space-y-4">
              {pinParam ? (
                <div className="flex items-center justify-between rounded-xl border border-primary/25 bg-secondary/40 px-4 py-2.5">
                  <div>
                    <div className="text-[10px] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                      {isFr ? 'Code PIN' : 'Game PIN'}
                    </div>
                    <div className="font-mono text-xl font-bold tracking-[0.18em] text-primary tabular-nums">
                      {pin}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => navigate('/play')}
                  >
                    {isFr ? 'Changer' : 'Change'}
                  </Button>
                </div>
              ) : (
                <Input
                  id="pin"
                  label={isFr ? 'Code PIN' : 'Game PIN'}
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="123456"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="h-14 text-center font-mono text-[1.6rem] font-bold tracking-[0.15em]"
                  noMargin
                  required
                />
              )}

              <Input
                id="username"
                label={isFr ? 'Votre nom' : 'Your Name'}
                type="text"
                maxLength={24}
                placeholder={isFr ? 'ex. Alice' : 'e.g. Alice'}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="h-12 text-base"
                noMargin
                required
              />

              {availableLocales.length > 0 && (
                <div>
                  <label
                    htmlFor="join-locale"
                    className="mb-1.5 block text-sm font-medium text-foreground"
                  >
                    {isFr ? 'Langue' : 'Language'}
                  </label>
                  <select
                    id="join-locale"
                    value={locale}
                    onChange={(e) => setLocale(e.target.value)}
                    className="h-10 w-full rounded-lg border border-border bg-[var(--surface2)] px-3 text-sm"
                  >
                    <option value="base">{baseLocale ? localeName(baseLocale) : 'Original'}</option>
                    {availableLocales.map((code) => (
                      <option key={code} value={code}>
                        {localeName(code)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <Button
                type="submit"
                variant="default"
                size="lg"
                className="mt-1 h-12 w-full rounded-xl text-base font-semibold shadow-sm"
              >
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  {isFr ? 'Choisir un avatar' : 'Next: Pick Avatar'}{' '}
                  <ArrowRight className="size-4 shrink-0" />
                </span>
              </Button>
            </form>
          ) : (
            <div>
              <div className="mb-5 flex items-center gap-3 rounded-xl border border-border bg-muted/50 px-3.5 py-2.5">
                <AvatarDisplay avatar={avatar} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold">{username}</p>
                  <p className="text-[0.78rem] text-muted-foreground">PIN: {pin}</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-[0.78rem]"
                  onClick={() => setStep('form')}
                >
                  {isFr ? 'Modifier' : 'Edit'}
                </Button>
              </div>

              <AvatarPicker
                value={avatar}
                onChange={(a) => {
                  setAvatar(a);
                  saveAvatar(a);
                }}
              />

              <label htmlFor="locale" className="mt-4 block text-sm font-medium text-foreground">
                {isFr ? 'Langue' : 'Language'}
              </label>
              <select
                id="locale"
                value={locale}
                onChange={(e) => setLocale(e.target.value)}
                className="mt-2 h-10 w-full rounded-lg border border-border bg-[var(--surface2)] px-3 text-sm"
              >
                <option value="base">{baseLocale ? localeName(baseLocale) : 'Original'}</option>
                {availableLocales.map((code) => (
                  <option key={code} value={code}>
                    {localeName(code)}
                  </option>
                ))}
              </select>
              {availableLocales.length > 0 && (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {isFr
                    ? 'Certaines questions peuvent s’afficher dans la langue d’origine du quiz si aucune traduction n’est disponible.'
                    : "Some questions may show in the quiz's original language if not yet translated."}
                </p>
              )}

              <Button
                type="button"
                variant="default"
                size="lg"
                className="mt-5 h-12 w-full rounded-xl text-base font-semibold shadow-sm"
                onClick={handleJoin}
                disabled={joining}
              >
                {joining ? (
                  isFr ? (
                    'Connexion…'
                  ) : (
                    'Joining…'
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    {isFr ? 'Rejoindre la partie' : 'Join Game'} <ArrowRight className="size-4" />
                  </span>
                )}
              </Button>
            </div>
          )}
        </AuthCard>

        <p className="mt-5 text-center text-xs text-muted-foreground">
          {user ? (
            <>
              Signed in as <strong className="text-foreground">{user.username}</strong> ·{' '}
              <a href="/u/my-games">My games</a> · <a href="/">Home</a>
            </>
          ) : (
            <>
              <a href="/login">Sign in</a> · <a href="/register">Register</a> · <a href="/">Home</a>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
