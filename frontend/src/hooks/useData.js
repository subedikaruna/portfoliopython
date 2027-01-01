import { useCallback, useEffect, useState } from 'react';
import { get } from '../api';

const cache = new Map();

/** Fetch public content once per visit. `retry` clears a failure and asks again. */
export function useData(path) {
  const [state, setState] = useState(() => ({ path, data: cache.get(path) ?? null, error: null }));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    if (!cache.has(path)) cache.set(path, get(path));
    Promise.resolve(cache.get(path)).then(
      (data) => {
        cache.set(path, data);
        if (current) setState({ path, data, error: null });
      },
      (error) => {
        cache.delete(path);
        if (current) setState({ path, data: null, error });
      },
    );
    return () => { current = false; };
  }, [path, attempt]);

  const retry = useCallback(() => {
    setState({ path, data: null, error: null });
    setAttempt((n) => n + 1);
  }, [path]);

  const fresh = state.path === path;
  const data = fresh && !(state.data instanceof Promise) ? state.data : null;
  const error = fresh ? state.error : null;
  return { data, error, loading: !data && !error, retry };
}

/** Forget cached content after it changes in the studio. */
export const clearData = () => cache.clear();
