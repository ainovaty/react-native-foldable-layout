import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WindowLayoutSnapshot } from "../types";
import {
  getWindowLayout,
  resetMockWindowLayout,
  setMockWindowLayout,
  splitByFolds,
  subscribe,
  windowLayoutPoseNames,
  windowLayoutPoses,
} from "./index";

describe("mock window layout", () => {
  beforeEach(() => {
    resetMockWindowLayout();
  });

  it("starts as a phone", () => {
    expect(getWindowLayout()).toEqual(windowLayoutPoses.iphone);
    expect(getWindowLayout().windowControlsBottom).toBeNull();
  });

  it("lists every preset pose", () => {
    expect([...windowLayoutPoseNames].sort()).toEqual(
      [
        "duoBook",
        "duoClosed",
        "duoOpen",
        "duoPortrait",
        "duoTabletop",
        "foldCover",
        "foldFlex",
        "foldLandscape",
        "foldOpen",
        "iphone",
        "ipadLandscape",
        "ipadPortrait",
      ].sort(),
    );
  });

  it("changes pose at runtime and tells subscribers", () => {
    const listener = vi.fn<(snapshot: WindowLayoutSnapshot) => void>();
    const off = subscribe(listener);
    setMockWindowLayout("duoBook");
    expect(listener).toHaveBeenCalledExactlyOnceWith(windowLayoutPoses.duoBook);
    expect(listener.mock.calls[0]?.[0]).toBe(getWindowLayout());
    expect(getWindowLayout().folds[0]?.bounds).toEqual({ x: 455.5, y: 0, width: 40, height: 669 });
    setMockWindowLayout({ ...windowLayoutPoses.duoBook });
    expect(listener).toHaveBeenCalledTimes(1);
    off();
    setMockWindowLayout("iphone");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("accepts a snapshot", () => {
    const listener = vi.fn(() => getWindowLayout().width);
    const off = subscribe(listener);
    const next = { ...windowLayoutPoses.iphone, width: 300 };
    setMockWindowLayout(next);
    expect(getWindowLayout().width).toBe(300);
    expect(listener).toHaveReturnedWith(300);
    off();
  });

  it("gives the open Duo two areas that end on the book margins", () => {
    const { width, height, folds } = windowLayoutPoses.duoBook;
    const areas = splitByFolds({ x: 0, y: 0, width, height }, folds);
    expect(areas.map((area) => [area.x, area.width])).toEqual([
      [0, 455.5],
      [495.5, 455.5],
    ]);
  });

  it("splits the Duo tabletop posture at its horizontal fold", () => {
    const { width, height, folds } = windowLayoutPoses.duoTabletop;
    expect(folds).toEqual([
      {
        bounds: { x: 0, y: 455.5, width: 669, height: 40 },
        orientation: "horizontal",
        state: "halfOpened",
        separating: true,
      },
    ]);
    const areas = splitByFolds({ x: 0, y: 0, width, height }, folds);
    expect(areas.map((area) => [area.y, area.height])).toEqual([
      [0, 455.5],
      [495.5, 455.5],
    ]);
  });

  it("keeps the flat inner display of the book-style foldable whole", () => {
    const { width, height, folds } = windowLayoutPoses.foldOpen;
    expect(splitByFolds({ x: 0, y: 0, width, height }, folds)).toHaveLength(1);
  });

  it("splits the tabletop posture at its horizontal fold", () => {
    const { width, height, folds } = windowLayoutPoses.foldFlex;
    const areas = splitByFolds({ x: 0, y: 0, width, height }, folds);
    expect(areas.map((area) => [area.y, area.height])).toEqual([
      [0, 478],
      [506, 478],
    ]);
  });
});
