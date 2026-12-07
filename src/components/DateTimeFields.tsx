import { DatePickerInput, TimePicker } from '@mantine/dates';
import type { MantineStyleProps } from '@mantine/core';

const POPOVER = { zIndex: 400 };

interface DateFieldProps extends MantineStyleProps {
  label?: string;
  'aria-label'?: string;
  /** YYYY-MM-DD, or an empty string. */
  value: string;
  onChange: (value: string) => void;
  /** YYYY-MM-DD */
  min?: string;
  clearable?: boolean;
}

/** A calendar picker that looks and works the same in Chrome and Safari. */
export function DateField({ value, onChange, min, clearable, ...rest }: DateFieldProps) {
  return (
    <DatePickerInput
      {...rest}
      value={value || null}
      onChange={(next) => onChange(next ?? '')}
      minDate={min}
      clearable={clearable}
      valueFormat="DD MMM YYYY"
      placeholder="Pick a date"
      firstDayOfWeek={1}
      popoverProps={POPOVER}
    />
  );
}

interface TimeFieldProps extends MantineStyleProps {
  label?: string;
  'aria-label'?: string;
  /** HH:mm, or an empty string. */
  value: string;
  onChange: (value: string) => void;
}

/** A 24-hour time field with a dropdown, the same in every browser. */
export function TimeField({ value, onChange, ...rest }: TimeFieldProps) {
  return (
    <TimePicker
      {...rest}
      value={value}
      onChange={onChange}
      format="24h"
      withDropdown
      popoverProps={POPOVER}
    />
  );
}
