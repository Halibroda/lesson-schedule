import type { Pricing } from './types';

/** New rate types (for example hourly, using duration) are added here. */
export function priceFor(pricing: Pricing): number {
  switch (pricing.type) {
    case 'perLesson':
      return pricing.amountMinor;
  }
}
