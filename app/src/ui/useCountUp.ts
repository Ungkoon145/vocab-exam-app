import { useEffect, useRef, useState } from 'react';

/**
 * Animates a displayed integer up (or down) to `target` over `durationMs`.
 * Purely cosmetic — never used for anything the app's logic depends on —
 * and respects prefers-reduced-motion by jumping straight to the value.
 */
export function useCountUp(target: number, durationMs = 500): number {
  const [value, setValue] = useState(target);
  const prevTarget = useRef(target);
  const fromRef = useRef(target);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || prevTarget.current === target) {
      prevTarget.current = target;
      setValue(target);
      return;
    }
    const from = fromRef.current;
    const to = target;
    prevTarget.current = target;
    const start = performance.now();
    let raf = 0;

    function tick(now: number) {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - (1 - t) * (1 - t); // ease-out quad
      const current = Math.round(from + (to - from) * eased);
      setValue(current);
      fromRef.current = current;
      if (t < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, durationMs]);

  return value;
}
