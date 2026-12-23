import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { knightCache } from "../src/arena/knightCache";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
});

function setup(capacity = 4) {
  const cache = knightCache<string, string>(capacity);
  const view = (id: number) => {
    const release = cache.retain([id]);
    cache.set(id, "model" + id);
    release();
    vi.advanceTimersByTime(1);
  };
  return { cache, view };
}

test("all waves and a simultaneous ten-pull can finish in any order", () => {
  const { cache, view } = setup();
  const battle = Array.from({ length: 13 }, (_, i) => i);
  const draw = [0, 0, 9, 13, 14, 15, 16, 17, 18, 19];
  const releaseBattle = cache.retain(battle);
  const releaseDraw = cache.retain(draw);
  for (const id of [...battle, ...draw].reverse()) view(id);
  vi.advanceTimersByTime(5000);
  for (const id of [...battle, ...draw])
    expect(cache.get(id)).toBe("model" + id);
  releaseBattle();
  releaseBattle();
  vi.advanceTimersByTime(5000);
  for (const id of draw) expect(cache.get(id)).toBe("model" + id);
  expect(cache.get(4)).toBeUndefined();
  releaseDraw();
  vi.advanceTimersByTime(1);
  expect([...new Set(draw)].filter((id) => cache.get(id))).toHaveLength(4);
  vi.advanceTimersByTime(3000);
  expect([...new Set(draw)].filter((id) => cache.get(id))).toHaveLength(2);
});

test("a stale request cannot displace the more recently viewed models", () => {
  const { cache, view } = setup();
  const late = cache.retain([0]);
  for (const id of [1, 2, 3]) view(id);
  cache.set(0, "late");
  late();
  view(4);
  expect(cache.get(0)).toBeUndefined();
  const release = cache.retain([1]);
  vi.advanceTimersByTime(4000);
  expect(cache.get(2)).toBeDefined();
  release();
  view(5);
  expect(cache.get(2)).toBeUndefined();
  expect(cache.get(1)).toBeDefined();
  vi.advanceTimersByTime(3100);
  expect(cache.get(3)).toBeUndefined();
  expect(cache.get(1)).toBeDefined();
});

test("shared sheets live through the last user and reload after eviction", async () => {
  const { cache, view } = setup(2);
  const fetch = vi.fn(async () => "elves");
  view(1);
  await cache.sheet(1, "company", fetch);
  view(2);
  await cache.sheet(2, "company", fetch);
  view(3);
  expect(cache.get(1)).toBeUndefined();
  await cache.sheet(2, "company", fetch);
  expect(fetch).toHaveBeenCalledTimes(1);
  view(4);
  expect(cache.get(2)).toBeUndefined();
  await cache.sheet(4, "company", fetch);
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("a failed sheet frees its slot without removing a later retry", async () => {
  const { cache, view } = setup(2);
  const release = cache.retain([1]);
  let reject!: (error: Error) => void;
  const old = cache.sheet(
    1,
    "faces",
    () =>
      new Promise<string>((_, fail) => {
        reject = fail;
      }),
  );
  release();
  vi.advanceTimersByTime(1);
  view(2);
  const fetch = vi.fn(async () => "restored");
  const next = cache.sheet(2, "faces", fetch);
  reject(Error("cancelled"));
  await expect(old).rejects.toThrow("cancelled");
  expect(cache.sheet(2, "faces", fetch)).toBe(next);
  await expect(next).resolves.toBe("restored");
  expect(fetch).toHaveBeenCalledTimes(1);
});
