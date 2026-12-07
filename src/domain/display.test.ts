import { expect, it } from 'vitest';
import { scheduleName } from './display';

it('shows Tolia in full and leaves other names alone', () => {
  expect(scheduleName('Tolia')).toBe('The Best Student (Anatolii)');
  expect(scheduleName(' tolia ')).toBe('The Best Student (Anatolii)');
  expect(scheduleName('Toliana')).toBe('Toliana');
});
