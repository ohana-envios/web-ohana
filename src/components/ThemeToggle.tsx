import { useEffect, useState } from 'react';

const storageKey = 'ohana-theme';

export function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.dataset.theme = saved;
      setTheme(saved);
      return;
    }
    delete document.documentElement.dataset.theme;
    setTheme(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const media = matchMedia('(prefers-color-scheme: dark)');
    const update = () => setTheme(media.matches ? 'dark' : 'light');
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(storageKey, next);
    document.documentElement.dataset.theme = next;
    setTheme(next);
  }

  return <button className="theme-toggle" type="button" onClick={toggle} aria-label={`Activar modo ${theme === 'dark' ? 'claro' : 'oscuro'}`} title={`Modo ${theme === 'dark' ? 'oscuro' : 'claro'}`}><span aria-hidden="true">{theme === 'dark' ? '☼' : '☾'}</span><span className="theme-toggle-label">{theme === 'dark' ? 'Claro' : 'Oscuro'}</span></button>;
}
