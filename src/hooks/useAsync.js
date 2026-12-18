import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../services/apiClient';

/** Loads data and ignores responses that arrive after the inputs changed (e.g. a project switch). */
export function useAsync(load, deps) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const sequence = useRef(0);

  const reload = useCallback(async () => {
    const run = ++sequence.current;
    setLoading(true);
    setError(null);
    try {
      const result = await load();
      if (run === sequence.current) setData(result);
    } catch (e) {
      if (run === sequence.current) {
        setData(null);
        setError(errorMessage(e));
      }
    } finally {
      if (run === sequence.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    void reload();
    return () => {
      sequence.current++;
    };
  }, [reload]);

  return { data, error, loading, reload };
}
