import { describe, expect, it } from 'vitest';
import { formatMoney, parseMoney } from './money';
import { priceFor } from './pricing';

const plain = (text: string) => text.replace(/\s/g, ' ');

describe('гроші', () => {
  it.each([
    ['500', 50000],
    ['500,5', 50050],
    ['1 200.05', 120005],
    ['', null],
    ['-5', null],
    ['1,234', null],
    ['abc', null],
  ])('розбирає "%s"', (input, expected) => {
    expect(parseMoney(input)).toBe(expected);
  });

  it('форматує гривні', () => {
    expect(plain(formatMoney(120000))).toBe('1 200 ₴');
    expect(plain(formatMoney(50050))).toBe('500,50 ₴');
  });

  it('бере ставку за урок', () => {
    expect(priceFor({ type: 'perLesson', amountMinor: 40000 })).toBe(40000);
  });
});
