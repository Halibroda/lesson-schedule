import { Button, Group, Stack, TextInput } from '@mantine/core';
import { kyivDate, monthPeriod, type Period } from '../domain/dates';

interface Props {
  period: Period;
  onChange: (period: Period) => void;
}

export function PeriodPicker({ period, onChange }: Props) {
  const today = kyivDate(new Date());
  const presets: [string, number][] = [
    ['This month', 0],
    ['Last month', -1],
    ['Next month', 1],
  ];
  return (
    <Stack gap="xs">
      <Group grow>
        <TextInput
          type="date"
          label="From"
          value={period.from}
          onChange={(e) => onChange({ ...period, from: e.currentTarget.value })}
        />
        <TextInput
          type="date"
          label="To"
          value={period.to}
          onChange={(e) => onChange({ ...period, to: e.currentTarget.value })}
        />
      </Group>
      <Group gap="xs">
        {presets.map(([label, offset]) => (
          <Button
            key={label}
            variant="default"
            size="xs"
            onClick={() => onChange(monthPeriod(today, offset))}
          >
            {label}
          </Button>
        ))}
      </Group>
    </Stack>
  );
}
