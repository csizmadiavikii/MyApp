import { useCallback, useEffect, useRef, useState } from 'react';
import { getWorkouts, getWorkoutsVersion } from '../services/authService';

const CACHE_TTL_MS = 60 * 1000;
const EMPTY = { key: null, promise: null, fetchedAt: 0, settled: true };
let shared = EMPTY;

function fetchShared(token, refreshKey, force) {
  const key = `${token}|${refreshKey ?? ''}|${getWorkoutsVersion()}`;
  if (shared.key === key && shared.promise) {
    const fresh = Date.now() - shared.fetchedAt < CACHE_TTL_MS;
    if (!shared.settled || (!force && fresh)) return shared.promise;
  }

  const promise = getWorkouts(token).then(result => result.workouts || []);
  const entry = { key, promise, fetchedAt: Date.now(), settled: false };
  shared = entry;
  promise.then(
    () => {
      entry.settled = true;
    },
    () => {
      entry.settled = true;

      if (shared === entry) shared = EMPTY;
    },
  );
  return promise;
}

export function clearWorkoutsCache() {
  shared = EMPTY;
}

export function useWorkouts(token, refreshKey) {
  const [workouts, setWorkouts] = useState([]);
  const [status, setStatus] = useState(token ? 'loading' : 'idle');
  const [reloadCount, setReloadCount] = useState(0);
  const latestRequest = useRef(0);
  const handledReload = useRef(0);

  useEffect(() => {
    if (!token) {
      setStatus('idle');
      return undefined;
    }

    const requestId = latestRequest.current + 1;
    latestRequest.current = requestId;
    let active = true;
    setStatus('loading');

    const forced = reloadCount !== handledReload.current;
    handledReload.current = reloadCount;
    fetchShared(token, refreshKey, forced)
      .then(list => {
        if (!active || requestId !== latestRequest.current) return;
        setWorkouts(list);
        setStatus('ready');
      })
      .catch(() => {
        if (!active || requestId !== latestRequest.current) return;
        setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [token, refreshKey, reloadCount]);

  const reload = useCallback(() => setReloadCount(count => count + 1), []);

  return { workouts, status, reload };
}
