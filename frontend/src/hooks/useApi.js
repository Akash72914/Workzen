"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

const MAX_CACHED = 100;
const NO_ACCESS = [401, 403, 404];
const EMPTY = { key: null, data: null, error: null };

// The last result of each key, in memory only. A page that was opened before
// shows it at once, while the current data is loaded in the background.
const cache = new Map();

export const readApiCache = (key) => cache.get(key) ?? null;

// Must run whenever the signed-in user changes, because the data is personal.
export const clearApiCache = () => cache.clear();

function writeApiCache(key, data) {
  cache.delete(key);
  if (data === null) return;

  cache.set(key, data);
  if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value);
}

// Loads data whenever `key` changes. Pass a null key to skip loading.
// While reloading the same key, the previous data stays on screen.
// Use { cached: false } where old data must never show, such as in edit forms.
export function useApi(key, fetcher, { cached = true } = {}) {
  const [state, setState] = useState(EMPTY);
  const [version, setVersion] = useState(0);
  const load = useEffectEvent(fetcher);
  const request = useRef(null);

  useEffect(() => {
    if (key === null) return undefined;

    const current = {};
    request.current = current;

    load().then(
      (data) => {
        if (request.current === current) setState({ key, data, error: null });
      },
      (error) => {
        if (request.current !== current) return;

        setState((previous) => {
          if (NO_ACCESS.includes(error.response?.status)) return { key, data: null, error };
          if (previous.key === key) return { key, data: previous.data, error };
          return { key, data: cached ? readApiCache(key) : null, error };
        });
      },
    );

    return () => {
      request.current = null;
    };
  }, [cached, key, version]);

  useEffect(() => {
    if (cached && state.key !== null) writeApiCache(state.key, state.data);
  }, [cached, state]);

  const isCurrent = key !== null && state.key === key;
  const remembered = cached && key !== null && !isCurrent ? readApiCache(key) : null;

  return {
    data: isCurrent ? state.data : remembered,
    error: isCurrent ? state.error : null,
    loading: key !== null && !isCurrent && remembered === null,
    reload: () => setVersion((current) => current + 1),
    setData: (update) => {
      // An answer that is still on its way does not know about this change.
      request.current = null;
      setState((previous) => {
        const data = previous.key === key ? previous.data : remembered;
        if (typeof update !== "function") return { key, data: update, error: null };
        return data === null ? previous : { key, data: update(data), error: null };
      });
    },
  };
}
