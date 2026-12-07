import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import '@mantine/notifications/styles.css';
import '@fontsource/carlito/400.css';
import '@fontsource/carlito/700.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/500.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import { useCallback, useLayoutEffect, useState, type ReactNode } from 'react';
import { ThemeContext } from './themeContext';
import { themes, type ThemeName } from './themes';
import './themes.css';

const KEY = 'theme';

// Storage can be unavailable (private mode, blocked site data).
function savedTheme(): ThemeName {
  try {
    return localStorage.getItem(KEY) === 'pink' ? 'pink' : 'excel';
  } catch {
    return 'excel';
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [name, setThemeName] = useState(savedTheme);

  // Colours fade for a moment, only when the person switches (not on load).
  const setName = useCallback((next: ThemeName) => {
    const root = document.documentElement;
    root.classList.add('theme-fading');
    setTimeout(() => root.classList.remove('theme-fading'), 500);
    setThemeName(next);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = name;
    // Safari ignores SVG icons, so every format follows the theme.
    const suffix = name === 'pink' ? '-pink' : '';
    const icons: [string, string][] = [
      ['link[rel="icon"][type="image/svg+xml"]', `/favicon${suffix}.svg`],
      ['link[rel="icon"][sizes="32x32"]', `/favicon${suffix}-32.png`],
      ['link[rel="icon"][sizes="64x64"]', `/favicon${suffix}-64.png`],
      ['link[rel="apple-touch-icon"]', `/apple-touch-icon${suffix}.png`],
    ];
    for (const [selector, href] of icons) {
      document.querySelector(selector)?.setAttribute('href', href);
    }
    try {
      localStorage.setItem(KEY, name);
    } catch {
      // The choice then lasts until the page is closed.
    }
  }, [name]);

  return (
    <ThemeContext value={{ name, setName }}>
      <MantineProvider theme={themes[name]} forceColorScheme="light">
        <Notifications position="top-center" zIndex={1000} />
        {children}
      </MantineProvider>
    </ThemeContext>
  );
}
