import { describe, expect, it } from 'vitest';
import { kyivDateTime } from './dates';
import { gridHours } from './hours';

const at = (time: string, durationMin = 60) => ({
  startAt: kyivDateTime('2026-12-10', time),
  durationMin,
});

describe('grid hours', () => {
  it('shows 10 to 21 by default', () => {
    expect(gridHours([])).toEqual({ from: 10, to: 21 });
    expect(gridHours([at('10:00'), at('20:00')])).toEqual({ from: 10, to: 21 });
  });

  it('widens to whole hours for early and late lessons', () => {
    expect(gridHours([at('08:30'), at('21:00', 45)])).toEqual({ from: 8, to: 22 });
  });

  it('handles midnight', () => {
    expect(gridHours([at('23:00')])).toEqual({ from: 10, to: 24 });
    expect(gridHours([at('23:30')])).toEqual({ from: 0, to: 24 });
  });
});
