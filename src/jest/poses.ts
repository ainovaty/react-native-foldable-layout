import { neutralSnapshot } from "../snapshot";
import type { FoldFeature, Rect, WindowLayoutSnapshot } from "../types";

/**
 * Name of a preset mock snapshot. Duo poses were measured on the iOS 27.1 simulator.
 * Android and iPad poses use example values.
 */
export type WindowLayoutPose =
  | "iphone"
  | "duoClosed"
  | "duoOpen"
  | "duoBook"
  | "duoPortrait"
  | "duoTabletop"
  | "foldCover"
  | "foldOpen"
  | "foldLandscape"
  | "foldFlex"
  | "ipadPortrait"
  | "ipadLandscape";

const vertical = (
  x: number,
  height: number,
  width: number,
  state: FoldFeature["state"],
  separating: boolean,
): FoldFeature => ({
  bounds: { x, y: 0, width, height },
  orientation: "vertical",
  state,
  separating,
});

const horizontal = (
  y: number,
  width: number,
  height: number,
  state: FoldFeature["state"],
  separating: boolean,
): FoldFeature => ({
  bounds: { x: 0, y, width, height },
  orientation: "horizontal",
  state,
  separating,
});

const snapshot = (
  width: number,
  height: number,
  rest: Partial<Omit<WindowLayoutSnapshot, "width" | "height">>,
): WindowLayoutSnapshot => ({ ...neutralSnapshot(width, height), ...rest });

const duoLandscapeOcclusions: readonly Rect[] = [{ x: 867, y: 0, width: 84, height: 124 }];
const duoPortraitOcclusions: readonly Rect[] = [{ x: 525, y: 0, width: 144, height: 82 }];

/** Preset snapshots by name. Sizes are in points on iOS or dp on Android. */
export const windowLayoutPoses: Readonly<Record<WindowLayoutPose, WindowLayoutSnapshot>> = {
  /** A phone that does not fold. */
  iphone: snapshot(390, 844, {}),
  /** A folding iPhone closed: the vertical bar sits on the trailing edge. */
  duoClosed: snapshot(466, 678, {
    occlusions: [
      { x: 399.6666666666667, y: 29.333333333333332, width: 37, height: 37 },
      { x: 382, y: 0, width: 84, height: 174 },
    ],
    hinge: "closed",
    hingeAngle: 0,
    verticalBarEdge: "trailing",
  }),
  /** Open, flat, held in landscape: a vertical fold in the middle of the window. */
  duoOpen: snapshot(951, 669, {
    folds: [vertical(475.5, 669, 0, "flat", true)],
    occlusions: duoLandscapeOcclusions,
    hinge: "fullyOpen",
    hingeAngle: 180,
    verticalBarEdge: "trailing",
  }),
  /** Half open like a book, with a vertical division region. */
  duoBook: snapshot(951, 669, {
    folds: [vertical(455.5, 669, 40, "halfOpened", true)],
    occlusions: duoLandscapeOcclusions,
    hinge: "partiallyOpen",
    hingeAngle: 100,
    verticalBarEdge: "trailing",
  }),
  /** Open, held upright: the fold is horizontal and the system keeps its bars horizontal. */
  duoPortrait: snapshot(669, 951, {
    folds: [horizontal(475.5, 669, 0, "flat", true)],
    occlusions: duoPortraitOcclusions,
    hinge: "fullyOpen",
    hingeAngle: 180,
  }),
  /** Half open on a table, with a horizontal division region. */
  duoTabletop: snapshot(669, 951, {
    folds: [horizontal(455.5, 669, 40, "halfOpened", true)],
    occlusions: duoPortraitOcclusions,
    hinge: "partiallyOpen",
    hingeAngle: 120,
  }),
  /** The cover display of a book-style foldable. */
  foldCover: snapshot(412, 960, {}),
  /** The inner display, flat: the fold does not separate, content may cross it. */
  foldOpen: snapshot(984, 1092, {
    folds: [vertical(492, 1092, 0, "flat", false)],
    hinge: "fullyOpen",
    hingeAngle: 180,
  }),
  /** The inner display turned to landscape: the fold is horizontal and flat. */
  foldLandscape: snapshot(1092, 984, {
    folds: [horizontal(492, 1092, 0, "flat", false)],
    hinge: "fullyOpen",
    hingeAngle: 180,
  }),
  /** Half open on a table (tabletop posture): a horizontal fold that separates, 28 high. */
  foldFlex: snapshot(1092, 984, {
    folds: [horizontal(478, 1092, 28, "halfOpened", true)],
    hinge: "partiallyOpen",
    hingeAngle: 110,
  }),
  ipadPortrait: snapshot(820, 1180, {}),
  ipadLandscape: snapshot(1180, 820, {}),
};

/** Names of all preset mock snapshots. */
export const windowLayoutPoseNames = Object.keys(windowLayoutPoses) as readonly WindowLayoutPose[];
