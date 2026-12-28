import { Dimensions } from "react-native";
import { readDimensionsSnapshot } from "./dimensionsSnapshot";
import type { WindowLayoutSource } from "./store";

/** The web source uses window dimensions. React Native Web has no `TurboModuleRegistry`. */
export const createNativeSource = (): WindowLayoutSource => ({
  read: readDimensionsSnapshot,
  listen: (onChange) => {
    const subscription = Dimensions.addEventListener("change", onChange);
    return () => subscription.remove();
  },
});
