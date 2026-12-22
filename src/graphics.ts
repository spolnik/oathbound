// A device preference. Campaigns and exported profiles never own it.
export const presets = ["Performance", "Balanced", "Cinematic"] as const;
export type Preset = (typeof presets)[number];
export type View = "battle" | "gallery" | "castle" | "summon" | "forge";
const key = "oathbound.graphics";
let temporary: Preset | undefined;
export function graphics(): Preset {
  if (temporary) return temporary;
  try {
    const saved = localStorage.getItem(key);
    return presets.find((t) => t === saved) ?? "Balanced";
  } catch {
    return "Balanced";
  }
}
export function chooseGraphics(value: Preset) {
  try {
    localStorage.setItem(key, value);
    temporary = undefined;
    return true;
  } catch {
    temporary = value;
    return false;
  }
}

// Work in CSS pixels for input and camera framing. Bound the total number
// of shaded pixels as well as density on large and high-DPI displays.
const density = { battle: 1.6, gallery: 2, castle: 1.8, summon: 1.7, forge: 2 };
export const budget = {
  Performance: { pixels: 1100000, atlas: 1250000, rider: 192, mirror: 0 },
  Balanced: { pixels: 3300000, atlas: 2350000, rider: 300, mirror: 560 },
  Cinematic: { pixels: 5400000, atlas: 4000000, rider: 400, mirror: 960 },
};
export function resolution(
  mode: Preset,
  view: View,
  w: number,
  h: number,
  dpr: number,
) {
  const close = view === "gallery" || view === "forge";
  const densityLimit =
    mode === "Performance"
      ? close
        ? 1.15
        : 1
      : mode === "Cinematic"
        ? close
          ? 2.5
          : 2
        : density[view];
  const scale = mode === "Cinematic" ? Math.max(1.25, dpr) : dpr;
  return Math.min(
    densityLimit,
    scale,
    Math.sqrt(budget[mode].pixels / Math.max(1, w * h)),
    4096 / Math.max(w, h, 1),
  );
}
export function shadowSize(mode: Preset, original: number) {
  return mode === "Performance"
    ? Math.min(768, original / 2)
    : mode === "Cinematic"
      ? Math.min(3072, original * 2)
      : original;
}

// Local display choices stay separate from save files and resolution.
// A blocked storage backend still allows session preferences.
function deviceToggle(key: string, on: string, off: string) {
  let temporary: boolean | undefined;
  return {
    read() {
      if (temporary !== undefined) return temporary;
      try {
        return localStorage.getItem(key) === on;
      } catch {
        return false;
      }
    },
    write(enabled: boolean) {
      try {
        localStorage.setItem(key, enabled ? on : off);
        temporary = undefined;
        return true;
      } catch {
        temporary = enabled;
        return false;
      }
    },
  };
}

export const { read: dragonLighting, write: chooseDragonLighting } =
  deviceToggle("oathbound.dragonLighting", "webgpu", "webgl");
export const { read: startInValley, write: chooseValleyStart } = deviceToggle(
  "oathbound.campaignView",
  "valley",
  "painted",
);
