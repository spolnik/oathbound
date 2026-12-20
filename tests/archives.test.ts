import { it, expect } from "vitest";
import {
  encodeBookmark,
  readBookmark,
  snapshot,
} from "../src/kingdom/archives";
import { startWorld, endDay } from "../src/kingdom/world";
it("can archive a Grand or Classic world with each rival and seven AI courts", async () => {
  for (let chapter = 0; chapter < 6; chapter++)
    for (const grand of [false, true]) {
      const w = startWorld(
        chapter,
        false,
        false,
        undefined,
        "Branch",
        8,
        grand,
      );
      endDay(w);
      const entry = snapshot(w, "After dawn"),
        text = await encodeBookmark(entry);
      w.day++;
      const restored = await readBookmark(text);
      expect(restored.world.day).toBe(w.day - 1);
      expect(restored).toEqual(JSON.parse(JSON.stringify(entry)));
      expect(restored.name).toContain("After dawn");
    }
});
it("rejects damaged transfers and invalid army positions", async () => {
  const entry = snapshot(startWorld(0), "War");
  const file = await encodeBookmark(entry);
  await expect(readBookmark(file.replace("War", "Peace"))).rejects.toThrow();
  entry.world.sides[1].position = 999999;
  await expect(readBookmark(await encodeBookmark(entry))).rejects.toThrow();
});
