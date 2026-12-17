import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { subscribe, type Topic } from '@/services';

/**
 * Small data-fetching hook used by every screen.
 * - Loads when the screen opens and when `deps` change.
 * - Reloads when you come back to the screen (picks up changes made by others).
 * - Reloads when one of `topics` changes, e.g. after you create a request.
 */
export function useQuery<T>(fetcher: () => Promise<T>, deps: unknown[], topics: Topic[] = []) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Always use the newest fetcher (it may close over new filters).
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  // Number each request so an old, slow answer can't overwrite a newer one.
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const result = await fetcherRef.current();
      if (id === requestId.current) {
        setData(result);
        setError(null);
      }
    } catch (e) {
      if (id === requestId.current) setError(e instanceof Error ? e.message : 'Noget gik galt');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const isFirstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (isFirstFocus.current) isFirstFocus.current = false;
      else load();
    }, [load]),
  );

  const topicKey = topics.join(',');
  useEffect(() => {
    if (!topicKey) return;
    const wanted = topicKey.split(',');
    return subscribe((t) => {
      if (wanted.includes(t)) load();
    });
  }, [topicKey, load]);

  /** Pull-to-refresh. */
  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  /** "Prøv igen" button after an error. */
  const retry = () => {
    setLoading(true);
    load();
  };

  return { data, loading, refreshing, error, refresh, retry };
}
