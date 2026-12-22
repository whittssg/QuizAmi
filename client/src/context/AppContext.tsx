import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { sound } from '@/lib/sound';
import { DEFAULT_THEME_ID, getThemeMeta } from '@/lib/themes';
import type { ThemeId } from '@/types';

interface AppContextValue {
  appName: string;
  appSubtitle: string;
  allowedDomain: string;
  /** Configured base URL for phones; empty means use the current origin. */
  publicUrl: string;
  /** Hosting machine's LAN IPv4 address (fallback for QR codes on localhost). */
  lanIp: string;
  /** Global default visual theme across the app. */
  defaultTheme: ThemeId;
  /** Update the in-memory default theme immediately (e.g. from Admin Settings). */
  setDefaultTheme: (theme: ThemeId) => void;
  /** Full display string: "Scaleway by ⚡ Quizz" or "⚡ Quizz" */
  displayName: string;
  /** Short brand string: "Scaleway" or "⚡ Quizz" */
  brandName: string;
  /** Whether /api/public has answered yet. Until 'ready', empty fields mean "unknown", not "off". */
  configStatus: 'loading' | 'ready' | 'error';
}

const noop = () => {};

const AppContext = createContext<AppContextValue>({
  appName: '',
  appSubtitle: '',
  allowedDomain: '',
  publicUrl: '',
  lanIp: '',
  defaultTheme: DEFAULT_THEME_ID,
  setDefaultTheme: noop,
  displayName: '⚡ QuizAmi',
  brandName: '⚡ QuizAmi',
  configStatus: 'loading',
});

function buildDisplay(
  appName: string,
  appSubtitle: string,
  allowedDomain: string,
  publicUrl: string,
  lanIp: string,
  defaultTheme: ThemeId,
  setDefaultTheme: (theme: ThemeId) => void,
  configStatus: AppContextValue['configStatus'],
): AppContextValue {
  const trimmed = appName.trim();
  return {
    appName: trimmed,
    appSubtitle: appSubtitle.trim(),
    allowedDomain: allowedDomain.trim(),
    publicUrl: publicUrl.trim(),
    lanIp: lanIp.trim(),
    defaultTheme,
    setDefaultTheme,
    displayName: trimmed ? `${trimmed} by ⚡ QuizAmi` : '⚡ QuizAmi',
    brandName: trimmed || '⚡ QuizAmi',
    configStatus,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [defaultTheme, setDefaultThemeState] = useState<ThemeId>(DEFAULT_THEME_ID);
  const setDefaultTheme = useCallback((theme: ThemeId) => {
    setDefaultThemeState(theme);
    document.documentElement.dataset.theme = theme;
    sound.setSoundPack(getThemeMeta(theme).soundPack);
  }, []);

  const [value, setValue] = useState<AppContextValue>(() =>
    buildDisplay('', '', '', '', '', DEFAULT_THEME_ID, setDefaultTheme, 'loading'),
  );

  useEffect(() => {
    document.documentElement.dataset.theme = defaultTheme;
    sound.setSoundPack(getThemeMeta(defaultTheme).soundPack);
  }, [defaultTheme]);

  useEffect(() => {
    let cancelled = false;
    async function load(attempt: number): Promise<void> {
      try {
        const r = await fetch('/api/public', { cache: 'no-store' });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const {
          appName,
          appSubtitle,
          allowedDomain,
          publicUrl,
          lanIp,
          defaultTheme: serverTheme,
        } = (await r.json()) as {
          appName?: string;
          appSubtitle?: string;
          allowedDomain?: string;
          publicUrl?: string;
          lanIp?: string;
          defaultTheme?: ThemeId;
        };
        if (cancelled) return;
        const resolvedTheme = serverTheme ?? DEFAULT_THEME_ID;
        setDefaultThemeState(resolvedTheme);
        setValue(
          buildDisplay(
            appName ?? '',
            appSubtitle ?? '',
            allowedDomain ?? '',
            publicUrl ?? '',
            lanIp ?? '',
            resolvedTheme,
            setDefaultTheme,
            'ready',
          ),
        );
      } catch {
        if (cancelled) return;
        if (attempt < 4) {
          setTimeout(() => void load(attempt + 1), 1000 * 2 ** attempt);
        } else {
          setValue((v) => ({ ...v, configStatus: 'error' }));
        }
      }
    }
    void load(0);
    return () => {
      cancelled = true;
    };
  }, [setDefaultTheme]);

  // Keep value.defaultTheme in sync when updated via setDefaultTheme
  useEffect(() => {
    setValue((v) => (v.defaultTheme === defaultTheme ? v : { ...v, defaultTheme }));
  }, [defaultTheme]);

  // Keep browser tab title in sync
  useEffect(() => {
    document.title = value.displayName;
  }, [value.displayName]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  return useContext(AppContext);
}
