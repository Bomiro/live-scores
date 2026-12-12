// Live polling hook.
// Polls every 30s while any match is live, 60s otherwise, and pauses
// entirely while the tab is hidden (document.visibilityState).
//
// `liveCheck` inspects the latest fetched data to decide the interval;
// pass `null` to always poll at 60s.

import { useEffect, useRef, useState } from "react";

export function useLivePoll<T>(
  fetcher: () => Promise<T>,
  liveCheck: ((data: T | null) => boolean) | null = null,
  enabled = true,
): { data: T | null; lastUpdated: Date | null; loading: boolean; error: string | null } {
  const [data, setData] = useState<T | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const liveCheckRef = useRef(liveCheck);
  liveCheckRef.current = liveCheck;
  const dataRef = useRef<T | null>(null);
  dataRef.current = data;

  useEffect(() => {
    if (!enabled) return;
    // A new fetcher (e.g. the date on /matches just became known, or
    // changed) means the data on screen is stale/empty — show loading
    // again instead of flashing the empty state ("No matches…") while
    // the first real fetch is still in flight.
    setLoading(true);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const tick = async () => {
      if (document.visibilityState === "hidden") {
        // Tab hidden: pause polling, check again in 60s.
        timer = setTimeout(tick, 60_000);
        return;
      }
      try {
        const result = await fetcherRef.current();
        if (!cancelled) {
          setData(result);
          dataRef.current = result;
          setLastUpdated(new Date());
          setError(null);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load data");
      } finally {
        if (!cancelled) {
          setLoading(false);
          const anyLive = liveCheckRef.current
            ? liveCheckRef.current(dataRef.current)
            : false;
          timer = setTimeout(tick, anyLive ? 30_000 : 60_000);
        }
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        // Resume immediately when the tab comes back.
        if (timer) clearTimeout(timer);
        void tick();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    void tick();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
    // Re-run when the fetcher identity changes (e.g. the selected date on
    // /matches) so the new filter fetches immediately instead of waiting
    // for the next poll tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, fetcher]);

  return { data, lastUpdated, loading, error };
}
