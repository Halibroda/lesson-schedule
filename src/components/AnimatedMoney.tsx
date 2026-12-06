import { useEffect, useRef, useState } from 'react';
import { formatMoney } from '../domain/money';
import type { Currency } from '../domain/types';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The number glides to a new value instead of jumping. The first value is shown at once. */
function useTweened(target: number, duration = 500): number {
  const [value, setValue] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    if (current.current === target || reducedMotion()) return;
    const begin = current.current;
    const start = performance.now();
    let frame = 0;
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      current.current = progress === 1 ? target : begin + (target - begin) * eased;
      setValue(current.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return reducedMotion() ? target : Math.round(value);
}

export function AnimatedMoney({ amount, currency }: { amount: number; currency?: Currency }) {
  return <>{formatMoney(useTweened(amount), currency)}</>;
}
