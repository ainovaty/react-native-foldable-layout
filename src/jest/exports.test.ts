import { expect, it, vi } from "vitest";
import * as api from "../index";
import * as mock from "./index";

const dimensions = vi.hoisted(() => ({
  get: vi.fn(),
  addEventListener: vi.fn<(event: "change", onChange: () => void) => { remove(): void }>(),
}));

vi.mock("react-native", () => ({
  Dimensions: dimensions,
  TurboModuleRegistry: { get: () => null },
}));

it("provides every public runtime export in the mock", () => {
  expect(Object.keys(mock)).toEqual(expect.arrayContaining(Object.keys(api)));
});

it("passes the new snapshot through the public subscribe export", () => {
  dimensions.get.mockReturnValue({ width: 390, height: 844 });
  const remove = vi.fn();
  dimensions.addEventListener.mockReturnValue({ remove });
  const listener = vi.fn<(snapshot: api.WindowLayoutSnapshot) => void>();
  const off = api.subscribe(listener);

  dimensions.get.mockReturnValue({ width: 844, height: 390 });
  dimensions.addEventListener.mock.lastCall?.[1]();

  expect(listener).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ width: 844 }));
  expect(listener.mock.calls[0]?.[0]).toBe(api.getWindowLayout());
  off();
  expect(remove).toHaveBeenCalledOnce();
});
