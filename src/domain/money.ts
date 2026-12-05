import type { Currency } from './types';

// Суми завжди зберігаються цілими числами в копійках.

export function formatMoney(amountMinor: number, currency: Currency = 'UAH'): string {
  return new Intl.NumberFormat('uk-UA', {
    style: 'currency',
    currency,
    minimumFractionDigits: amountMinor % 100 === 0 ? 0 : 2,
  }).format(amountMinor / 100);
}

/** "500", "500,50" або "1 200.5" у копійки; null, якщо це не сума. */
export function parseMoney(input: string): number | null {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(input.replace(/\s/g, ''));
  if (!match) return null;
  const result = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(result) ? result : null;
}

export function assertSameCurrency(items: { currency: Currency }[]): void {
  if (new Set(items.map((item) => item.currency)).size > 1) {
    throw new Error('Не можна рахувати разом суми в різних валютах');
  }
}

export function sum(items: { amountMinor: number }[]): number {
  return items.reduce((total, item) => total + item.amountMinor, 0);
}
