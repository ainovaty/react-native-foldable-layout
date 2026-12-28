import { describe, expect, it } from "vitest";
import { neutralSnapshot, parseNativeSnapshot, snapshotsEqual } from "./snapshot";

const native = {
  width: 904,
  height: 640,
  folds: [
    {
      bounds: { x: 436, y: 0, width: 32, height: 640 },
      orientation: "vertical",
      state: "halfOpened",
      separating: true,
    },
  ],
  occlusions: [{ x: 800, y: 10, width: 60, height: 20 }],
  hinge: "partiallyOpen",
  hingeAngle: 100,
  verticalBarEdge: "trailing",
  windowControlsBottom: null,
};

describe("neutralSnapshot", () => {
  it("has the size and nothing else", () => {
    expect(neutralSnapshot(390, 844)).toEqual({
      width: 390,
      height: 844,
      folds: [],
      occlusions: [],
      hinge: null,
      hingeAngle: null,
      verticalBarEdge: null,
      windowControlsBottom: null,
    });
  });
});

describe("parseNativeSnapshot", () => {
  it("reads a complete payload", () => {
    expect(parseNativeSnapshot(native)).toEqual(native);
  });

  it("turns unknown values into neutral ones", () => {
    const parsed = parseNativeSnapshot({
      ...native,
      folds: [{ ...native.folds[0], orientation: "diagonal" }, { nope: true }],
      occlusions: ["x"],
      hinge: "wobbly",
      hingeAngle: Number.NaN,
      verticalBarEdge: "top",
    });
    expect(parsed).toEqual({
      width: 904,
      height: 640,
      folds: [],
      occlusions: [],
      hinge: null,
      hingeAngle: null,
      verticalBarEdge: null,
      windowControlsBottom: null,
    });
  });

  it("rejects a payload without a usable size", () => {
    expect(parseNativeSnapshot(null)).toBeNull();
    expect(parseNativeSnapshot({ ...native, width: "wide" })).toBeNull();
    expect(parseNativeSnapshot({ ...native, height: Number.POSITIVE_INFINITY })).toBeNull();
  });

  it("treats missing lists as empty", () => {
    expect(parseNativeSnapshot({ width: 390, height: 844 })).toEqual(neutralSnapshot(390, 844));
  });
});

describe("snapshotsEqual", () => {
  it("compares by value", () => {
    const a = parseNativeSnapshot(native);
    const b = parseNativeSnapshot(structuredClone(native));
    expect(a !== null && b !== null && snapshotsEqual(a, b)).toBe(true);
  });

  it("sees a moved fold", () => {
    const a = parseNativeSnapshot(native);
    const b = parseNativeSnapshot({
      ...native,
      folds: [{ ...native.folds[0], bounds: { x: 450, y: 0, width: 32, height: 640 } }],
    });
    expect(a !== null && b !== null && snapshotsEqual(a, b)).toBe(false);
  });

  it("sees a different hinge angle", () => {
    const a = parseNativeSnapshot(native);
    const b = parseNativeSnapshot({ ...native, hingeAngle: 101 });
    expect(a !== null && b !== null && snapshotsEqual(a, b)).toBe(false);
  });

  it("sees the window controls come, and reads them only as a number", () => {
    const full = parseNativeSnapshot({ ...native, windowControlsBottom: null });
    const windowed = parseNativeSnapshot({ ...native, windowControlsBottom: 46 });
    expect(full?.windowControlsBottom).toBeNull();
    expect(
      parseNativeSnapshot({ ...native, windowControlsBottom: Number.NaN })?.windowControlsBottom,
    ).toBeNull();
    expect(windowed?.windowControlsBottom).toBe(46);
    expect(full !== null && windowed !== null && snapshotsEqual(full, windowed)).toBe(false);
  });
});
