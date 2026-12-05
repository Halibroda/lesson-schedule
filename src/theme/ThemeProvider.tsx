import { MantineProvider } from '@mantine/core';
import '@fontsource/carlito/400.css';
import '@fontsource/carlito/700.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/500.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import { useLayoutEffect, useState, type ReactNode } from 'react';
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
  const [name, setName] = useState(savedTheme);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = name;
    document
      .querySelector('link[rel="icon"]')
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
        {children}
      </MantineProvider>
    </ThemeContext>
  );
}
