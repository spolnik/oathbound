import { it, expect } from "vitest";
import { hoofSample } from "../src/hoofbeats";
it("gives hoof pairs different timbres without clipping at common device rates", () => {
  for (const rate of [44100, 48000]) {
    const samples = ["road", "bridge", "grass"].flatMap((ground) =>
      [0, 1, 2, 3].map((i) =>
        hoofSample(ground as "road" | "bridge" | "grass", i, rate),
      ),
    );
    for (const s of samples) {
      expect(Math.max(...s.map(Math.abs))).toBeLessThan(1);
      expect(Math.max(...s.slice(0.039 * rate, 0.068 * rate))).toBeGreaterThan(
        0.1,
      );
      expect(Math.abs(s.at(-1)!)).toBeLessThan(0.01);
    }
    expect(new Set(samples.map((s) => s[300])).size).toBe(samples.length);
  }
});
