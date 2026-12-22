import { useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { sound } from '@/lib/sound';
import { getThemeMeta } from '@/lib/themes';
import type { BgStyle, ThemeId } from '@/types';

/**
 * Temporarily applies a quiz's theme and background style to `<html>`, and
 * switches the Web Audio sound pack to match. Automatically restores the app
 * default when the session view unmounts.
 */
export function useApplyTheme(theme?: ThemeId | null, bgStyle?: BgStyle | null) {
  const { defaultTheme } = useApp();

  useEffect(() => {
    const active = theme ?? defaultTheme;
    const root = document.documentElement;
    root.dataset.theme = active;
    if (bgStyle && bgStyle !== 'solid') {
      root.dataset.bgStyle = bgStyle;
    } else {
      delete root.dataset.bgStyle;
    }
    sound.setSoundPack(getThemeMeta(active).soundPack);

    return () => {
      root.dataset.theme = defaultTheme;
      delete root.dataset.bgStyle;
      sound.setSoundPack(getThemeMeta(defaultTheme).soundPack);
    };
  }, [theme, bgStyle, defaultTheme]);
}
