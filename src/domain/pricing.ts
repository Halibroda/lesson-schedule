import type { Pricing } from './types';

/** Нові типи ставок (наприклад, за годину з урахуванням тривалості) додаються тут. */
export function priceFor(pricing: Pricing): number {
  switch (pricing.type) {
    case 'perLesson':
      return pricing.amountMinor;
  }
}
