import { afterEach, test, expect, vi } from "vitest";
import {
  budget,
  graphics,
  chooseGraphics,
  chooseDragonLighting,
  dragonLighting,
  startInValley,
  chooseValleyStart,
  presets,
  resolution,
  shadowSize,
} from "../src/graphics";
import { MeshStandardMaterial, Texture } from "three";
import { burnish } from "../src/arena/metal";
afterEach(() => vi.unstubAllGlobals());

test("presets bound both render area and a single long edge", () => {
  for (const mode of presets)
    for (const [w, h, dpr] of [
      [390, 844, 3],
      [3840, 2160, 2],
      [10300, 320, 1],
      [1440, 900, 1],
    ]) {
      for (const view of [
        "battle",
        "castle",
        "gallery",
        "summon",
        "forge",
      ] as const) {
        const scale = resolution(mode, view, w, h, dpr);
        expect(w * h * scale * scale).toBeLessThanOrEqual(
          budget[mode].pixels + 0.01,
        );
        expect(Math.max(w, h) * scale).toBeLessThanOrEqual(4096);
        expect(scale).toBeGreaterThan(0);
      }
    }
  expect(
    presets.map((mode) => resolution(mode, "castle", 850, 700, 3)),
  ).toEqual([1, 1.8, 2]);
  expect(presets.map((mode) => shadowSize(mode, 2048))).toEqual([
    768, 2048, 3072,
  ]);
  expect(budget.Performance.mirror).toBe(0);
});

test("unknown preferences start balanced and a blocked storage write works for this session", () => {
  const setItem = vi.fn((): void => {
    throw Error("blocked");
  });
  vi.stubGlobal("localStorage", { getItem: () => "other", setItem });
  expect(graphics()).toBe("Balanced");
  expect(chooseGraphics("Performance")).toBe(false);
  expect(graphics()).toBe("Performance");
  setItem.mockImplementation(() => undefined);
  expect(chooseGraphics("Balanced")).toBe(true);
});

test("burnishing applies to metallic plate, leaving skin and leather alone", () => {
  const m = new MeshStandardMaterial({ map: new Texture() });
  const original = m.onBeforeCompile;
  m.name = "Cuirass";
  burnish(m);
  expect(m.onBeforeCompile).toBe(original);
  m.metalness = 0.7;
  m.name = "Complexion";
  burnish(m);
  expect(m.onBeforeCompile).toBe(original);
  m.name = "Spaulder";
  burnish(m);
  expect(m.onBeforeCompile).not.toBe(original);
});

test("Enhanced dragon lighting is opt-in and separate from quality, including session-only changes", () => {
  const values = new Map([
    ["oathbound.graphics", "Cinematic"],
    ["oathbound.dragonLighting", "old"],
  ]);
  const storage = {
    getItem: (key: string) => values.get(key),
    setItem: (key: string, v: string) => values.set(key, v),
  };
  vi.stubGlobal("localStorage", storage);
  expect(dragonLighting()).toBe(false);
  expect(chooseDragonLighting(true)).toBe(true);
  expect(dragonLighting()).toBe(true);
  expect(graphics()).toBe("Cinematic");
  vi.stubGlobal("localStorage", {
    setItem() {
      throw Error("blocked");
    },
  });
  expect(chooseDragonLighting(false)).toBe(false);
  vi.stubGlobal("localStorage", storage);
  expect(dragonLighting()).toBe(false);
  expect(chooseDragonLighting(false)).toBe(true);
  expect(values.get("oathbound.dragonLighting")).toBe("webgl");
});

test("The valley start preference defaults to painted, survives blocked storage and stays independent of lighting", () => {
  const values = new Map([
    ["oathbound.campaignView", "obsolete"],
    ["oathbound.dragonLighting", "webgpu"],
  ]);
  const store = {
    getItem: (key: string) => values.get(key),
    setItem: (key: string, value: string) => values.set(key, value),
  };
  vi.stubGlobal("localStorage", store);
  expect(startInValley()).toBe(false);
  expect(chooseValleyStart(true)).toBe(true);
  expect(values.get("oathbound.campaignView")).toBe("valley");
  expect(startInValley()).toBe(true);
  expect(dragonLighting()).toBe(true);
  vi.stubGlobal("localStorage", undefined);
  expect(chooseValleyStart(false)).toBe(false);
  vi.stubGlobal("localStorage", store);
  expect(startInValley()).toBe(false);
  expect(chooseValleyStart(false)).toBe(true);
  expect(values.get("oathbound.campaignView")).toBe("painted");
});
