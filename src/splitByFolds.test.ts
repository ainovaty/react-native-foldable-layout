import { describe, expect, it } from "vitest";
import { splitByFolds } from "./splitByFolds";
import type { FoldFeature, Rect } from "./types";

const window: Rect = { x: 0, y: 0, width: 904, height: 640 };

const vertical = (x: number, width: number, separating = true): FoldFeature => ({
  bounds: { x, y: 0, width, height: 640 },
  orientation: "vertical",
  state: "flat",
  separating,
});

const horizontal = (y: number, height: number, separating = true): FoldFeature => ({
  bounds: { x: 0, y, width: 904, height },
  orientation: "horizontal",
  state: "halfOpened",
  separating,
});

describe("splitByFolds", () => {
  it("returns the rectangle whole without folds", () => {
    expect(splitByFolds(window, [])).toEqual([window]);
  });

  it("cuts along a vertical separating fold and ends both areas on its bounds", () => {
    expect(splitByFolds(window, [vertical(436, 32)])).toEqual([
      { x: 0, y: 0, width: 436, height: 640 },
      { x: 468, y: 0, width: 436, height: 640 },
    ]);
  });

  it("splits a zero-width fold in two areas that meet on it", () => {
    expect(splitByFolds(window, [vertical(452, 0)])).toEqual([
      { x: 0, y: 0, width: 452, height: 640 },
      { x: 452, y: 0, width: 452, height: 640 },
    ]);
  });

  it("cuts along a horizontal fold, top area first", () => {
    expect(splitByFolds(window, [horizontal(300, 28)])).toEqual([
      { x: 0, y: 0, width: 904, height: 300 },
      { x: 0, y: 328, width: 904, height: 312 },
    ]);
  });

  it("leaves the rectangle whole for a fold that does not separate", () => {
    expect(splitByFolds(window, [vertical(452, 0, false)])).toEqual([window]);
  });

  it("ignores a fold that lies outside the rectangle", () => {
    expect(splitByFolds({ x: 0, y: 0, width: 400, height: 640 }, [vertical(452, 0)])).toEqual([
      { x: 0, y: 0, width: 400, height: 640 },
    ]);
  });

  it("drops an area the fold leaves empty", () => {
    expect(splitByFolds(window, [vertical(0, 100)])).toEqual([
      { x: 100, y: 0, width: 804, height: 640 },
    ]);
  });

  it("cuts a rectangle that does not start at the origin", () => {
    expect(splitByFolds({ x: 100, y: 50, width: 800, height: 500 }, [vertical(500, 20)])).toEqual([
      { x: 100, y: 50, width: 400, height: 500 },
      { x: 520, y: 50, width: 380, height: 500 },
    ]);
  });

  it("applies several folds and returns the areas in reading order", () => {
    expect(splitByFolds(window, [vertical(452, 0), horizontal(320, 0)])).toEqual([
      { x: 0, y: 0, width: 452, height: 320 },
      { x: 452, y: 0, width: 452, height: 320 },
      { x: 0, y: 320, width: 452, height: 320 },
      { x: 452, y: 320, width: 452, height: 320 },
    ]);
  });
});
