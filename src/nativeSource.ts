import { Dimensions } from "react-native";
import { readDimensionsSnapshot } from "./dimensionsSnapshot";
import NativeWindowLayout from "./specs/NativeWindowLayout";
import { parseNativeSnapshot } from "./snapshot";
import type { WindowLayoutSource } from "./store";

/**
 * The source behind the default store. It uses the native snapshot when available and falls back to
 * the window size from `Dimensions` when the native read fails or has no usable size.
 */
export const createNativeSource = (): WindowLayoutSource => ({
  read: () => {
    if (NativeWindowLayout == null) return readDimensionsSnapshot();
    try {
      return parseNativeSnapshot(NativeWindowLayout.getSnapshot()) ?? readDimensionsSnapshot();
    } catch {
      return readDimensionsSnapshot();
    }
  },
  listen: (onChange) => {
    const subscriptions: { remove(): void }[] = [Dimensions.addEventListener("change", onChange)];
    if (NativeWindowLayout != null) {
      try {
        subscriptions.push(NativeWindowLayout.onChange(onChange));
      } catch {
        // Without the event the window size from `Dimensions` is all that keeps the snapshot current.
      }
    }
    return () => {
      for (const subscription of subscriptions) subscription.remove();
    };
  },
});
