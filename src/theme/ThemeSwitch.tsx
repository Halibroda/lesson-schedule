import { SegmentedControl } from '@mantine/core';
import { useAppTheme } from './themeContext';
import type { ThemeName } from './themes';

export function ThemeSwitch() {
  const { name, setName } = useAppTheme();
  return (
    <SegmentedControl
      fullWidth
      aria-label="Colour theme"
      value={name}
      onChange={(value) => setName(value as ThemeName)}
      data={[
        { value: 'excel', label: 'Excel' },
        { value: 'pink', label: 'Pink' },
      ]}
    />
  );
}
