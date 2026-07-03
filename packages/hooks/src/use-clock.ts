import { useEffect, useState } from 'react';

/** Ticks once per minute (or per second) — used by taskbar clock & lock screen. */
export function useClock(precision: 'minute' | 'second' = 'minute'): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const ms = precision === 'second' ? 1000 : 60_000 - (Date.now() % 60_000);
    const id = setInterval(() => setNow(new Date()), precision === 'second' ? 1000 : 60_000);
    const align = setTimeout(() => setNow(new Date()), ms);
    return () => {
      clearInterval(id);
      clearTimeout(align);
    };
  }, [precision]);
  return now;
}
