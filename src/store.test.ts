import { describe, expect, it, vi } from "vitest";
import { neutralSnapshot } from "./snapshot";
import { createWindowLayoutStore, type WindowLayoutSource } from "./store";
import type { WindowLayoutSnapshot } from "./types";

const fakeSource = (initial: WindowLayoutSnapshot) => {
  let current = initial;
  let notify: (() => void) | null = null;
  const stop = vi.fn(() => {
    notify = null;
  });
  const listen = vi.fn((onChange: () => void) => {
    notify = onChange;
    return stop;
  });
  const source: WindowLayoutSource = { read: () => current, listen };
  return {
    source,
    listen,
    stop,
    move: (next: WindowLayoutSnapshot) => {
      current = next;
      notify?.();
    },
  };
};

describe("createWindowLayoutStore", () => {
  it("shares one native subscription between all listeners", () => {
    const fake = fakeSource(neutralSnapshot(390, 844));
    const store = createWindowLayoutStore(fake.source);
    const a = vi.fn<(snapshot: WindowLayoutSnapshot) => void>();
    let calls = 0;
    const offA = store.subscribe(a);
    const offB = store.subscribe(() => {
      calls += 1;
    });
    expect(fake.listen).toHaveBeenCalledTimes(1);

    const next = neutralSnapshot(844, 390);
    fake.move(next);
    expect(a).toHaveBeenCalledExactlyOnceWith(next);
    expect(a.mock.calls[0]?.[0]).toBe(store.get());
    expect(calls).toBe(1);

    offA();
    expect(fake.stop).not.toHaveBeenCalled();
    fake.move(neutralSnapshot(390, 844));
    expect(a).toHaveBeenCalledTimes(1);
    expect(calls).toBe(2);

    offB();
    expect(fake.stop).toHaveBeenCalledTimes(1);
  });

  it("starts watching again after the last listener left", () => {
    const fake = fakeSource(neutralSnapshot(390, 844));
    const store = createWindowLayoutStore(fake.source);
    store.subscribe(() => undefined)();
    store.subscribe(() => undefined);
    expect(fake.listen).toHaveBeenCalledTimes(2);
  });

  it("returns the same object until the window changes", () => {
    const fake = fakeSource(neutralSnapshot(390, 844));
    const store = createWindowLayoutStore(fake.source);
    store.subscribe(() => undefined);
    const first = store.get();
    expect(store.get()).toBe(first);

    const listener = vi.fn();
    store.subscribe(listener);
    fake.move(neutralSnapshot(390, 844));
    expect(listener).not.toHaveBeenCalled();
    expect(store.get()).toBe(first);

    fake.move(neutralSnapshot(844, 390));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.get()).not.toBe(first);
    expect(store.get().width).toBe(844);
  });

  it("reads the source again while nobody listens", () => {
    const fake = fakeSource(neutralSnapshot(390, 844));
    const store = createWindowLayoutStore(fake.source);
    expect(store.get().width).toBe(390);
    fake.move(neutralSnapshot(844, 390));
    expect(store.get().width).toBe(844);
  });
});

describe("subscribe", () => {
  it("notifies when the window changes between get and listen", () => {
    const fake = fakeSource(neutralSnapshot(390, 844));
    const store = createWindowLayoutStore(fake.source);
    expect(store.get().width).toBe(390);

    const next = neutralSnapshot(844, 390);
    fake.move(next);
    const listener = vi.fn((snapshot: WindowLayoutSnapshot) => expect(snapshot).toBe(store.get()));
    store.subscribe(listener);
    expect(listener).toHaveBeenCalledExactlyOnceWith(next);
  });

  it("notifies other listeners before propagating a listener error", () => {
    const fake = fakeSource(neutralSnapshot(390, 844));
    const store = createWindowLayoutStore(fake.source);
    const error = new Error("listener failed");
    store.subscribe(() => {
      throw error;
    });
    const listener = vi.fn();
    store.subscribe(listener);

    expect(() => fake.move(neutralSnapshot(844, 390))).toThrow(error);
    expect(listener).toHaveBeenCalledOnce();
    expect(store.get().width).toBe(844);
  });

  it("scopes each unsubscribe to its own registration", () => {
    const fake = fakeSource(neutralSnapshot(390, 844));
    const store = createWindowLayoutStore(fake.source);
    const listener = vi.fn();
    const first = store.subscribe(listener);
    const second = store.subscribe(listener);

    first();
    first();
    expect(fake.stop).not.toHaveBeenCalled();
    fake.move(neutralSnapshot(844, 390));
    expect(listener).toHaveBeenCalledOnce();
    second();
    second();
    expect(fake.stop).toHaveBeenCalledOnce();
  });
});
