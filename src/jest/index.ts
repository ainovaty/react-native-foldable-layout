import { createUseWindowLayout } from "../hook";
import { neutralSnapshot } from "../snapshot";
import { createWindowLayoutStore } from "../store";
import type { WindowLayoutSnapshot } from "../types";
import { windowLayoutPoses, type WindowLayoutPose } from "./poses";

let current: WindowLayoutSnapshot = windowLayoutPoses.iphone;
const watchers = new Set<() => void>();

const store = createWindowLayoutStore({
  read: () => current,
  listen: (onChange) => {
    watchers.add(onChange);
    return () => {
      watchers.delete(onChange);
    };
  },
});

/**
 * Reads the current mock window layout.
 * @returns The same snapshot object until a value changes.
 */
export const getWindowLayout = (): WindowLayoutSnapshot => store.get();

/**
 * Subscribes to mock window layout changes.
 * @param listener - Receives the new snapshot when its values change. It can ignore the argument.
 * @returns A function that removes the listener.
 */
export const subscribe = (listener: (snapshot: WindowLayoutSnapshot) => void): (() => void) =>
  store.subscribe(listener);

/** Reads and subscribes to the mock window layout or a value selected from it. */
export const useWindowLayout = createUseWindowLayout(store);

/**
 * Sets the mock window layout. Subscribers are notified if the values change.
 * @param next - A preset pose name or a complete snapshot.
 * @example
 * ```ts
 * setMockWindowLayout("duoBook");
 * ```
 */
export const setMockWindowLayout = (next: WindowLayoutPose | WindowLayoutSnapshot): void => {
  current = typeof next === "string" ? windowLayoutPoses[next] : next;
  for (const notify of [...watchers]) notify();
};

/** Restores the default `iphone` pose. Use in `beforeEach` to reset between tests. */
export const resetMockWindowLayout = (): void => {
  setMockWindowLayout("iphone");
};

/**
 * Creates a plain window snapshot.
 * @param width - Window width in points or dp.
 * @param height - Window height in points or dp.
 * @returns A snapshot with no folds, occlusions or posture data.
 */
export const plainWindow = (width: number, height: number): WindowLayoutSnapshot =>
  neutralSnapshot(width, height);

export { splitByFolds } from "../splitByFolds";
export { windowLayoutPoseNames, windowLayoutPoses, type WindowLayoutPose } from "./poses";
export type {
  FoldFeature,
  HingeState,
  Rect,
  VerticalBarEdge,
  WindowLayoutSnapshot,
} from "../types";
