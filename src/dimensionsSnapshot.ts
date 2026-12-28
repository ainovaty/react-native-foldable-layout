import { Dimensions } from "react-native";
import { neutralSnapshot } from "./snapshot";
import type { WindowLayoutSnapshot } from "./types";

export const readDimensionsSnapshot = (): WindowLayoutSnapshot => {
  const { width, height } = Dimensions.get("window");
  return neutralSnapshot(width, height);
};
