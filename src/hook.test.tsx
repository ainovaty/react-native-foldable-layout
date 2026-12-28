import { createElement } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createUseWindowLayout } from "./hook";
import { neutralSnapshot } from "./snapshot";
import { createWindowLayoutStore } from "./store";
import type { WindowLayoutSnapshot } from "./types";

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function setup() {
  let snapshot = neutralSnapshot(390, 844);
  let notify: (() => void) | undefined;
  const stop = vi.fn(() => {
    notify = undefined;
  });
  const store = createWindowLayoutStore({
    read: () => snapshot,
    listen(onChange) {
      notify = onChange;
      return stop;
    },
  });
  const useWindowLayout = createUseWindowLayout(store);
  let renderer: ReactTestRenderer;
  return {
    useWindowLayout,
    stop,
    render(Component: () => ReturnType<typeof createElement>) {
      act(() => {
        renderer = create(createElement(Component));
      });
      return renderer;
    },
    move(next: WindowLayoutSnapshot) {
      act(() => {
        snapshot = next;
        notify?.();
      });
    },
    unmount() {
      act(() => renderer.unmount());
    },
  };
}

describe("useWindowLayout", () => {
  it("renders the new snapshot when called without a selector", () => {
    const { useWindowLayout, render, move, unmount } = setup();
    const tree = render(() => {
      const { width, height } = useWindowLayout();
      return createElement("span", null, `${width}×${height}`);
    });
    expect(tree.root.findByType("span").children).toEqual(["390×844"]);
    move(neutralSnapshot(844, 390));
    expect(tree.root.findByType("span").children).toEqual(["844×390"]);
    unmount();
  });

  it("selects a field with an inline selector and renders only when it changes", () => {
    const { useWindowLayout, render, move, unmount, stop } = setup();
    const rendered = vi.fn();
    const tree = render(() => {
      const width = useWindowLayout((value) => value.width);
      rendered(width);
      return createElement("span", null, width);
    });
    expect(tree.root.findByType("span").children).toEqual(["390"]);

    move(neutralSnapshot(390, 900));
    expect(rendered.mock.calls).toEqual([[390]]);
    move(neutralSnapshot(844, 390));
    expect(rendered.mock.calls).toEqual([[390], [844]]);

    unmount();
    expect(stop).toHaveBeenCalledOnce();
    move(neutralSnapshot(100, 100));
    expect(rendered).toHaveBeenCalledTimes(2);
  });

  it("renders an inline selector that returns an object without looping", () => {
    const { useWindowLayout, render, move, unmount } = setup();
    const rendered = vi.fn();
    render(() => {
      const size = useWindowLayout((value) => ({ width: value.width }));
      rendered(size);
      return createElement("span", null, size.width);
    });
    move(neutralSnapshot(500, 844));
    expect(rendered.mock.calls).toEqual([[{ width: 390 }], [{ width: 500 }]]);
    unmount();
  });

  it("keeps equivalent results from an inline selector with custom equality", () => {
    const { useWindowLayout, render, move, unmount } = setup();
    const rendered = vi.fn();
    render(() => {
      const size = useWindowLayout(
        (value) => ({ large: value.width >= 600 }),
        (a, b) => a.large === b.large,
      );
      rendered(size);
      return createElement("span", null, String(size.large));
    });
    move(neutralSnapshot(500, 844));
    move(neutralSnapshot(600, 844));
    expect(rendered.mock.calls).toEqual([[{ large: false }], [{ large: true }]]);
    unmount();
  });
});
