import { beforeEach, describe, expect, it, vi } from "vitest";
import { createNativeSource } from "./nativeSource";
import { neutralSnapshot } from "./snapshot";

const mocked = vi.hoisted(() => {
  const module = {
    getSnapshot: vi.fn<() => unknown>(),
    onChange: vi.fn<(onChange: () => void) => { remove(): void }>(),
  };
  return {
    module,
    registry: { current: module as typeof module | null },
    dimensions: { get: vi.fn(), addEventListener: vi.fn() },
  };
});

vi.mock("react-native", () => ({ Dimensions: mocked.dimensions }));
vi.mock("./specs/NativeWindowLayout", () => ({
  get default() {
    return mocked.registry.current;
  },
}));

const fallback = neutralSnapshot(390, 844);

beforeEach(() => {
  vi.resetAllMocks();
  mocked.registry.current = mocked.module;
  mocked.dimensions.get.mockReturnValue(fallback);
});

describe("createNativeSource", () => {
  it("uses dimensions when the native module is missing", () => {
    mocked.registry.current = null;
    expect(createNativeSource().read()).toEqual(fallback);
  });

  it("uses dimensions when the native read throws", () => {
    mocked.module.getSnapshot.mockImplementation(() => {
      throw new Error("native read failed");
    });
    expect(createNativeSource().read()).toEqual(fallback);
  });

  it.each([
    { width: "wide", height: 100 },
    { width: 0, height: 0 },
    { width: 0, height: 100 },
    { width: 100, height: 0 },
    { width: -1, height: 100 },
    { width: 100, height: -1 },
    { width: Number.NaN, height: 100 },
    { width: 100, height: Number.POSITIVE_INFINITY },
  ])("uses dimensions for a native size of $width by $height", (size) => {
    mocked.module.getSnapshot.mockReturnValue(size);
    expect(createNativeSource().read()).toEqual(fallback);
  });

  it.each([
    { width: 375, height: 667, hinge: "fullyOpen" },
    { width: 466, height: 678, hinge: "partiallyOpen" },
  ])("keeps the $width×$height window whole when no fold is reported", (snapshot) => {
    mocked.module.getSnapshot.mockReturnValue({ ...snapshot, folds: [] });
    expect(createNativeSource().read()).toMatchObject({ ...snapshot, folds: [] });
  });

  it("removes both event subscriptions", () => {
    const removeDimensions = vi.fn();
    const removeNative = vi.fn();
    mocked.dimensions.addEventListener.mockReturnValue({ remove: removeDimensions });
    mocked.module.onChange.mockReturnValue({ remove: removeNative });
    const notify = vi.fn();
    const unsubscribe = createNativeSource().listen(notify);
    expect(mocked.dimensions.addEventListener).toHaveBeenCalledWith("change", notify);
    expect(mocked.module.onChange).toHaveBeenCalledWith(notify);
    unsubscribe();
    expect(removeDimensions).toHaveBeenCalledOnce();
    expect(removeNative).toHaveBeenCalledOnce();
  });
});
