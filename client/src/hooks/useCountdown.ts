import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Wall-clock countdown timer anchored to `Date.now()` so mobile browsers
 * (which throttle/delay `setInterval` ticks during image reveals or tab
 * switches) stay locked in sync with the host and big screen.
 */
export function useCountdown(initialSeconds = 0) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const endAtRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    endAtRef.current = null;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const start = useCallback(
    (from?: number) => {
      stop();
      const total = from ?? initialSeconds;
      setSeconds(total);
      if (total <= 0) return;
      endAtRef.current = Date.now() + total * 1000;
      intervalRef.current = setInterval(() => {
        if (endAtRef.current === null) return;
        const remaining = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
        setSeconds(remaining);
        if (remaining <= 0) {
          endAtRef.current = null;
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
        }
      }, 250);
    },
    [stop, initialSeconds],
  );

  const reset = useCallback(
    (value = 0) => {
      stop();
      setSeconds(value);
    },
    [stop],
  );

  useEffect(() => () => stop(), [stop]);

  return { seconds, setSeconds, start, stop, reset };
}
