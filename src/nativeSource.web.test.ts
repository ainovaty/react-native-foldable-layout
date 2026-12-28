import { describe, expect, it, vi } from "vitest";
import { createNativeSource } from "./nativeSource.web";
import { neutralSnapshot } from "./snapshot";

const dimensions = vi.hoisted(() => ({
  get: vi.fn(() => ({ width: 1024, height: 768 })),
  addEventListener: vi.fn(() => ({ remove: vi.fn() })),
}));

// react-native-web provides Dimensions without TurboModuleRegistry.
vi.mock("react-native", () => ({ Dimensions: dimensions }));

describe("createNativeSource on web", () => {
  it("reports the window size without a native module", () => {
    expect(createNativeSource().read()).toEqual(neutralSnapshot(1024, 768));
  });

  it("listens to dimension changes and removes the listener", () => {
    const remove = vi.fn();
    dimensions.addEventListener.mockReturnValueOnce({ remove });
    const onChange = vi.fn();
    const unsubscribe = createNativeSource().listen(onChange);
    expect(dimensions.addEventListener).toHaveBeenCalledWith("change", onChange);
    unsubscribe();
    expect(remove).toHaveBeenCalledOnce();
  });
});
