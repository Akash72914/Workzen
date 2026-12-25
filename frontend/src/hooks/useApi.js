"use client";

import { useEffect, useEffectEvent, useState } from "react";

// Loads data whenever `key` changes. Pass a null key to skip loading.
// While reloading the same key, the previous data stays on screen.
export function useApi(key, fetcher) {
  const [state, setState] = useState({ key: null, data: null, error: null });
  const [version, setVersion] = useState(0);
  const load = useEffectEvent(fetcher);

  useEffect(() => {
    if (key === null) return undefined;

    let active = true;

    load().then(
      (data) => {
        if (active) setState({ key, data, error: null });
      },
      (error) => {
        if (active) {
          setState((previous) => ({
            key,
            data: previous.key === key ? previous.data : null,
            error,
          }));
        }
      },
    );

    return () => {
      active = false;
    };
  }, [key, version]);

  const isCurrent = key !== null && state.key === key;

  return {
    data: isCurrent ? state.data : null,
    error: isCurrent ? state.error : null,
    loading: key !== null && !isCurrent,
    reload: () => setVersion((current) => current + 1),
    setData: (update) =>
      setState((previous) => ({
        ...previous,
        data: typeof update === "function" ? update(previous.data) : update,
      })),
  };
}
