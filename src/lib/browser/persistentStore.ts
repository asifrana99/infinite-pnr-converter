/**
 * Tiny localStorage-backed store for per-device conveniences (display options, agency profile).
 * Works with useSyncExternalStore: the server snapshot is always the defaults, so hydration is safe.
 * Every storage access is wrapped: private windows or blocked storage just fall back to memory.
 * Never used for PNR text.
 */
export interface PersistentStore<T> {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => T;
  getServerSnapshot: () => T;
  /** persist=false keeps the value in memory only and removes any stored copy. */
  set: (value: T, persist?: boolean) => void;
  clear: () => void;
}

export function createPersistentStore<T>(key: string, parse: (raw: unknown) => T, defaults: T): PersistentStore<T> {
  let cache: T | undefined;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  return {
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getSnapshot() {
      if (cache === undefined) {
        cache = defaults;
        try {
          const raw = window.localStorage.getItem(key);
          if (raw) cache = parse(JSON.parse(raw));
        } catch {
          /* storage unavailable or corrupt: use defaults */
        }
      }
      return cache;
    },
    getServerSnapshot: () => defaults,
    set(value, persist = true) {
      cache = value;
      try {
        if (persist) window.localStorage.setItem(key, JSON.stringify(value));
        else window.localStorage.removeItem(key);
      } catch {
        /* storage unavailable: keep in memory */
      }
      emit();
    },
    clear() {
      cache = defaults;
      try {
        window.localStorage.removeItem(key);
      } catch {
        /* ignore */
      }
      emit();
    },
  };
}
