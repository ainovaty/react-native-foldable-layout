import type { FoldFeature, HingeState, Rect, VerticalBarEdge, WindowLayoutSnapshot } from "./types";

/** What a device that does not fold reports: the window size, no folds, no hinge, no vertical bar edge. */
export const neutralSnapshot = (width: number, height: number): WindowLayoutSnapshot => ({
  width,
  height,
  folds: [],
  occlusions: [],
  hinge: null,
  hingeAngle: null,
  verticalBarEdge: null,
  windowControlsBottom: null,
});

const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const parseRect = (raw: unknown): Rect | null => {
  if (typeof raw !== "object" || raw === null) return null;
  const { x, y, width, height } = raw as Record<string, unknown>;
  if (!finite(x) || !finite(y) || !finite(width) || !finite(height)) return null;
  return { x, y, width: Math.max(0, width), height: Math.max(0, height) };
};

const parseFold = (raw: unknown): FoldFeature | null => {
  if (typeof raw !== "object" || raw === null) return null;
  const { bounds, orientation, state, separating } = raw as Record<string, unknown>;
  const rect = parseRect(bounds);
  if (rect === null) return null;
  if (orientation !== "vertical" && orientation !== "horizontal") return null;
  return {
    bounds: rect,
    orientation,
    state: state === "halfOpened" ? "halfOpened" : "flat",
    separating: separating === true,
  };
};

const parseHinge = (raw: unknown): HingeState | null =>
  raw === "closed" || raw === "partiallyOpen" || raw === "fullyOpen" ? raw : null;

const parseEdge = (raw: unknown): VerticalBarEdge | null =>
  raw === "leading" || raw === "trailing" ? raw : null;

const compact = <T>(items: readonly (T | null)[]): T[] =>
  items.filter((item): item is T => item !== null);

/**
 * Reads what the native module returned. Unknown values become neutral ones (a fold with an unknown
 * orientation is dropped, an unknown hinge state is `null`); a payload without a usable size is rejected.
 */
export const parseNativeSnapshot = (raw: unknown): WindowLayoutSnapshot | null => {
  if (typeof raw !== "object" || raw === null) return null;
  const value = raw as Record<string, unknown>;
  const { width, height } = value;
  if (!finite(width) || width <= 0 || !finite(height) || height <= 0) return null;
  const folds = Array.isArray(value["folds"]) ? value["folds"] : [];
  const occlusions = Array.isArray(value["occlusions"]) ? value["occlusions"] : [];
  return {
    width,
    height,
    folds: compact(folds.map(parseFold)),
    occlusions: compact(occlusions.map(parseRect)),
    hinge: parseHinge(value["hinge"]),
    hingeAngle: finite(value["hingeAngle"]) ? value["hingeAngle"] : null,
    verticalBarEdge: parseEdge(value["verticalBarEdge"]),
    windowControlsBottom: finite(value["windowControlsBottom"])
      ? value["windowControlsBottom"]
      : null,
  };
};

const sameRect = (a: Rect, b: Rect): boolean =>
  a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

const sameList = <T>(a: readonly T[], b: readonly T[], same: (x: T, y: T) => boolean): boolean =>
  a.length === b.length && a.every((item, index) => same(item, b[index] as T));

const sameFold = (a: FoldFeature, b: FoldFeature): boolean =>
  sameRect(a.bounds, b.bounds) &&
  a.orientation === b.orientation &&
  a.state === b.state &&
  a.separating === b.separating;

/** Deep equality of two snapshots. */
export const snapshotsEqual = (a: WindowLayoutSnapshot, b: WindowLayoutSnapshot): boolean =>
  a === b ||
  (a.width === b.width &&
    a.height === b.height &&
    a.hinge === b.hinge &&
    a.hingeAngle === b.hingeAngle &&
    a.verticalBarEdge === b.verticalBarEdge &&
    a.windowControlsBottom === b.windowControlsBottom &&
    sameList(a.folds, b.folds, sameFold) &&
    sameList(a.occlusions, b.occlusions, sameRect));
