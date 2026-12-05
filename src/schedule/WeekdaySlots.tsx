import { ActionIcon, Box, Button, Group, NumberInput, SimpleGrid, Stack, Text, TextInput } from '@mantine/core';
import type { Slot } from './lessonForm';

export const weekdayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const short = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface Props {
  slots: Record<string, Slot>;
  /** Time and duration for a newly added day. */
  defaults: Slot;
  warnings: Map<string, string>;
  onChange: (slots: Record<string, Slot>) => void;
}

export function WeekdaySlots({ slots, defaults, warnings, onChange }: Props) {
  const remove = (day: string) =>
    onChange(Object.fromEntries(Object.entries(slots).filter(([key]) => key !== day)));
  const update = (day: string, changes: Partial<Slot>) =>
    onChange({ ...slots, [day]: { ...slots[day]!, ...changes } });

  return (
    <Stack gap="xs">
      <Text size="sm" fw={500}>
        Weekdays
      </Text>
      <SimpleGrid cols={7} spacing={4}>
        {short.map((label, index) => {
          const day = String(index + 1);
          const selected = day in slots;
          return (
            <Button
              key={day}
              px={0}
              variant={selected ? 'filled' : 'default'}
              aria-pressed={selected}
              onClick={() => (selected ? remove(day) : onChange({ ...slots, [day]: defaults }))}
            >
              {label}
            </Button>
          );
        })}
      </SimpleGrid>
      {Object.entries(slots).map(([day, slot]) => {
        const name = weekdayNames[Number(day) - 1]!;
        const warning = warnings.get(day);
        return (
          <Box
            key={day}
            p={4}
            bg={warning ? 'var(--mantine-color-red-light)' : undefined}
            style={{ borderRadius: 'var(--mantine-radius-sm)' }}
          >
            <Group gap="xs" wrap="nowrap">
              <Text size="sm" style={{ flex: 1, minWidth: 0 }}>
                {name}
              </Text>
              <TextInput
                type="time"
                w={100}
                aria-label={`Time, ${name}`}
                value={slot.time}
                onChange={(e) => update(day, { time: e.currentTarget.value })}
              />
              <NumberInput
                w={70}
                min={1}
                allowDecimal={false}
                hideControls
                aria-label={`Duration in minutes, ${name}`}
                suffix=" min"
                value={slot.duration}
                onChange={(duration) => update(day, { duration })}
              />
              <ActionIcon variant="default" size="lg" aria-label={`Remove ${name}`} onClick={() => remove(day)}>
                ✕
              </ActionIcon>
            </Group>
            {warning && (
              <Text size="xs" c="red" mt={4}>
                {warning}
              </Text>
            )}
          </Box>
        );
      })}
    </Stack>
  );
}
