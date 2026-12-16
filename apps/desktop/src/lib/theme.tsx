import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ThemePref = 'light' | 'dark' | 'system';

const KEY = 'cinefolify:theme';
const media = () => (typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null);

export function readThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
  } catch {
    // sem localStorage: segue o sistema
  }
  return 'system';
}

function resolveDark(pref: ThemePref) {
  return pref === 'dark' || (pref === 'system' && !!media()?.matches);
}

/** Aplica a classe .dark no <html> e ajusta a cor da barra do sistema. */
export function applyTheme(pref: ThemePref) {
  const dark = resolveDark(pref);
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1B1B1E' : '#F9FBF2');
  return dark;
}

interface ThemeContextValue {
  pref: ThemePref;
  isDark: boolean;
  setPref: (pref: ThemePref) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>(readThemePref);
  const [isDark, setIsDark] = useState(() => resolveDark(readThemePref()));

  useEffect(() => {
    setIsDark(applyTheme(pref));
    if (pref !== 'system') return;
    const m = media();
    if (!m) return;
    const onChange = () => setIsDark(applyTheme('system'));
    m.addEventListener('change', onChange);
    return () => m.removeEventListener('change', onChange);
  }, [pref]);

  const setPref = useCallback((next: ThemePref) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // ignora
    }
    setPrefState(next);
  }, []);

  const value = useMemo(() => ({ pref, isDark, setPref }), [pref, isDark, setPref]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme precisa do ThemeProvider');
  return ctx;
}
