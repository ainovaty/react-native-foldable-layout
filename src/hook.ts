import { useCallback, useRef, useSyncExternalStore } from "react";
import type { WindowLayoutStore } from "./store";
import type { WindowLayoutSnapshot } from "./types";

/** A React hook for reading and subscribing to window layout. */
export interface UseWindowLayout {
  /**
   * Reads and subscribes to the whole window layout.
   * @returns The current snapshot.
   * @example
   * ```ts
   * const { width, height } = useWindowLayout();
   * ```
   */
  (): WindowLayoutSnapshot;

  /**
   * Subscribes to a value selected from the window layout. Layout updates only trigger a render
   * when that value changes.
   * @typeParam T - The selected value type.
   * @param selector - Reads a value from the current snapshot.
   * @param isEqual - Compares the previous and next values. Defaults to `Object.is`.
   * @returns The selected value. Equal values keep the previous reference.
   * @example
   * ```ts
   * const width = useWindowLayout((snapshot) => snapshot.width);
   * ```
   */
  <T>(selector: (snapshot: WindowLayoutSnapshot) => T, isEqual?: (a: T, b: T) => boolean): T;
}

/**
 * Builds the `useWindowLayout` hook of a store. With a selector the component re-renders only when
 * the selected value changes (`Object.is` unless `isEqual` is given).
 */
export const createUseWindowLayout = (store: WindowLayoutStore): UseWindowLayout => {
  const useWindowLayout = <T>(
    selector?: (snapshot: WindowLayoutSnapshot) => T,
    isEqual: (a: T, b: T) => boolean = Object.is,
  ): T | WindowLayoutSnapshot => {
    const memo = useRef<{
      snapshot: WindowLayoutSnapshot;
      selector: typeof selector;
      selected: T;
    } | null>(null);
    const select = useCallback((): T | WindowLayoutSnapshot => {
      const snapshot = store.get();
      if (selector === undefined) return snapshot;
      const last = memo.current;
      if (last !== null && last.snapshot === snapshot && last.selector === selector) {
        return last.selected;
      }
      const selected = selector(snapshot);
      if (last !== null && isEqual(last.selected, selected)) {
        memo.current = { snapshot, selector, selected: last.selected };
        return last.selected;
      }
      memo.current = { snapshot, selector, selected };
      return selected;
    }, [selector, isEqual]);
    return useSyncExternalStore(store.subscribe, select, select);
  };
  return useWindowLayout as UseWindowLayout;
};
