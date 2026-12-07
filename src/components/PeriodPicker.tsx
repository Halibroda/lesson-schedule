import { DateField } from './DateTimeFields';
import { Button, Group, Stack } from '@mantine/core';
import { kyivDate, monthPeriod, type Period } from '../domain/dates';

interface Props {
  period: Period;
  onChange: (period: Period) => void;
}

export function PeriodPicker({ period, onChange }: Props) {
  const today = kyivDate(new Date());
  const presets: [string, number][] = [
    ['Last month', -1],
    ['This month', 0],
    ['Next month', 1],
  ];
  return (
    <Stack gap="xs">
      <Group grow>
        <DateField label="From" value={period.from} onChange={(from) => onChange({ ...period, from })} />
        <DateField label="To" value={period.to} onChange={(to) => onChange({ ...period, to })} />
      </Group>
      <Group gap="xs">
        {presets.map(([label, offset]) => {
          const preset = monthPeriod(today, offset);
          const selected = preset.from === period.from && preset.to === period.to;
          return (
            <Button
              key={label}
              variant={selected ? 'filled' : 'default'}
              aria-pressed={selected}
              size="xs"
              onClick={() => onChange(preset)}
            >
              {label}
            </Button>
          );
        })}
      </Group>
    </Stack>
  );
}
