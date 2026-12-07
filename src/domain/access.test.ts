import { describe, expect, it } from 'vitest';
import { normalizeEmail } from './access';

describe('normalize email', () => {
  it('trims and lowercases', () => {
    expect(normalizeEmail('  Teacher@Example.COM ')).toBe('teacher@example.com');
  });

  it('rejects anything that is not an email', () => {
    for (const bad of ['', 'teacher', 'teacher@', '@example.com', 'a b@example.com', 'a@b']) {
      expect(normalizeEmail(bad)).toBeNull();
    }
  });
});
