import { useCallback, useEffect, useState } from 'react';
import { loadTheme, saveTheme, type ThemePreference } from '../lib/extension';

const query = () => window.matchMedia('(prefers-color-scheme: dark)');

export function resolveTheme(pref: ThemePreference, prefersDark: boolean): 'light' | 'dark' {
  if (pref === 'system') return prefersDark ? 'dark' : 'light';
  return pref;
}

/** Theme preference persisted in chrome.storage.local and applied to <html data-theme>. */
export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>('system');
  const [prefersDark, setPrefersDark] = useState(() => query().matches);

  useEffect(() => {
    void loadTheme().then(setPreference);
    const mq = query();
    const onChange = (e: MediaQueryListEvent) => {
      setPrefersDark(e.matches);
    };
    mq.addEventListener('change', onChange);
    return () => {
      mq.removeEventListener('change', onChange);
    };
  }, []);

  const resolved = resolveTheme(preference, prefersDark);

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
  }, [resolved]);

  const update = useCallback((next: ThemePreference) => {
    setPreference(next);
    void saveTheme(next);
  }, []);

  return { preference, resolved, setPreference: update };
}
