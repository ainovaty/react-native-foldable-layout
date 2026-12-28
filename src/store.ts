import { snapshotsEqual } from "./snapshot";
import type { WindowLayoutSnapshot } from "./types";

/** Where a store reads the window from: the native module, the window dimensions, or a test double. */
export interface WindowLayoutSource {
  /** The window right now. */
  read(): WindowLayoutSnapshot;
  /** Starts watching; `onChange` is called after every change. Returns the stop function. */
  listen(onChange: () => void): () => void;
}

/** Stores the current snapshot and notifies listeners when it changes. */
export interface WindowLayoutStore {
  /** The current snapshot. The same object is returned until the window actually changes. */
  get(): WindowLayoutSnapshot;
  /** Calls the listener with each new snapshot. Returns a function that removes the listener. */
  subscribe(listener: (snapshot: WindowLayoutSnapshot) => void): () => void;
}

/** Shares a source subscription and preserves snapshot identity for React. */
export const createWindowLayoutStore = (source: WindowLayoutSource): WindowLayoutStore => {
  let current: WindowLayoutSnapshot | null = null;
  let stop: (() => void) | null = null;
  const listeners = new Set<{ notify: (snapshot: WindowLayoutSnapshot) => void }>();

  const refresh = (): WindowLayoutSnapshot | null => {
    const next = source.read();
    if (current !== null && snapshotsEqual(current, next)) return null;
    current = next;
    return next;
  };

  const onSourceChange = (): void => {
    if (stop === null) return;
    const next = refresh();
    if (next === null) return;
    let firstError: { value: unknown } | undefined;
    for (const listener of [...listeners]) {
      if (!listeners.has(listener)) continue;
      try {
        listener.notify(next);
      } catch (error) {
        firstError ??= { value: error };
      }
    }
    if (firstError !== undefined) throw firstError.value;
  };

  return {
    get: () => {
      // While nobody listens, nothing tells the store that the window moved: read again.
      if (current === null || stop === null) refresh();
      return current as WindowLayoutSnapshot;
    },
    subscribe: (listener) => {
      const entry = { notify: listener };
      listeners.add(entry);
      const unsubscribe = () => {
        if (listeners.delete(entry) && listeners.size === 0 && stop !== null) {
          const stopWatching = stop;
          stop = null;
          stopWatching();
        }
      };
      if (stop === null) {
        try {
          stop = source.listen(onSourceChange);
          // Reread after attaching to catch changes between the last read and listen.
          if (current === null) refresh();
          else onSourceChange();
        } catch (error) {
          unsubscribe();
          throw error;
        }
      }
      return unsubscribe;
    },
  };
};
