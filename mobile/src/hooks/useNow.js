import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export function msUntilNextHour(now) {
  const next = new Date(now);
  next.setHours(now.getHours() + 1, 0, 0, 0);
  return Math.max(next - now, 1000);
}

export function useNow() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setTimeout(() => setNow(new Date()), msUntilNextHour(now));
    return () => clearTimeout(timer);
  }, [now]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') setNow(new Date());
    });
    return () => subscription?.remove?.();
  }, []);

  return now;
}
