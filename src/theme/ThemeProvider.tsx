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
    // Only the SVG follows the theme; Safari ignores it and keeps the pink PNGs.
    document
      .querySelector('link[rel="icon"][type="image/svg+xml"]')
      ?.setAttribute('href', name === 'pink' ? '/favicon-pink.svg' : '/favicon.svg');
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
