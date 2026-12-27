import { useState, useEffect } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Global API search hook:
 * - Returns '' immediately when cleared (instant reset to full list).
 * - Suppresses API calls while user has typed fewer than `minLength` characters (default 3).
 * - Debounces valid queries by `delay` ms (default 350ms) to avoid per-keystroke API floods.
 */
export function useSearchQuery(
  rawQuery: string,
  delay = 350,
  minLength = 3
): string {
  const trimmed = rawQuery.trim();
  const effective = trimmed.length >= minLength ? trimmed : '';
  const debounced = useDebounce(effective, delay);
  return trimmed.length === 0 ? '' : debounced;
}
