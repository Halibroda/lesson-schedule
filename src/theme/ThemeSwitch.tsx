import { ActionIcon, SegmentedControl } from '@mantine/core';
import { useAppTheme } from './themeContext';
import type { ThemeName } from './themes';

const swatch: Record<ThemeName, string> = { excel: '#107c41', pink: '#f6bdd2' };

export function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const { name, setName } = useAppTheme();
  if (compact) {
    const next = name === 'excel' ? 'pink' : 'excel';
    return (
      <ActionIcon
        variant="default"
        size="lg"
        aria-label={`Switch to the ${next === 'pink' ? 'Pink' : 'Excel'} theme`}
        onClick={() => setName(next)}
      >
        <span
          style={{
            width: 18,
            height: 18,
            borderRadius: '50%',
            background: swatch[next],
            border: '1px solid rgba(0,0,0,0.25)',
          }}
        />
      </ActionIcon>
    );
  }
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
