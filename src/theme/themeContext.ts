import { createContext, useContext } from 'react';
import type { ThemeName } from './themes';

export const ThemeContext = createContext<{ name: ThemeName; setName: (name: ThemeName) => void }>({
  name: 'excel',
  setName: () => {},
});

export const useAppTheme = () => useContext(ThemeContext);
