import { createUseWindowLayout } from "./hook";
import { createNativeSource } from "./nativeSource";
import { createWindowLayoutStore } from "./store";
import type { WindowLayoutSnapshot } from "./types";

const store = createWindowLayoutStore(createNativeSource());

/**
 * Reads the current window layout.
 * @returns The same snapshot object until a value changes.
 */
export const getWindowLayout = (): WindowLayoutSnapshot => store.get();

/**
 * Subscribes to window layout changes. Subscribers share one source subscription.
 * @param listener - Receives the new snapshot when its values change. It can ignore the argument.
 * @returns A function that removes the listener.
 */
export const subscribe = (listener: (snapshot: WindowLayoutSnapshot) => void): (() => void) =>
  store.subscribe(listener);

/** Reads and subscribes to the window layout or a value selected from it. */
export const useWindowLayout = createUseWindowLayout(store);

export { splitByFolds } from "./splitByFolds";
export type { FoldFeature, HingeState, Rect, VerticalBarEdge, WindowLayoutSnapshot } from "./types";
