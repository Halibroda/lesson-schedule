import { describe, expect, it } from 'vitest';
import { formatMoney, parseMoney } from './money';
import { priceFor } from './pricing';

const plain = (text: string) => text.replace(/\s/g, ' ');

describe('money', () => {
  it.each([
    ['500', 50000],
    ['500,5', 50050],
    ['1 200.05', 120005],
    ['', null],
    ['-5', null],
    ['1,234', null],
    ['abc', null],
  ])('parses "%s"', (input, expected) => {
    expect(parseMoney(input)).toBe(expected);
  });

  it('formats hryvnias', () => {
    expect(plain(formatMoney(120000))).toBe('UAH 1,200');
    expect(plain(formatMoney(50050))).toBe('UAH 500.50');
  });

  it('takes the per-lesson rate', () => {
    expect(priceFor({ type: 'perLesson', amountMinor: 40000 })).toBe(40000);
  });
});
