import { keepId } from "./town";
import type { Plot } from "./capital";
import { centers } from "./ward.json";
import type { WardArt } from "./wardArt";

export function drawDistricts(
  context: CanvasRenderingContext2D,
  sheet: WardArt,
  lots: Plot[],
  ghost = -1,
) {
  function tile(key: string, dx = 0, dy = 0) {
    const [sx, sy, sw, sh, left, top] = sheet.regions[key];
    context.drawImage(
      sheet.buildings,
      sx,
      sy,
      sw,
      sh,
      left + dx,
      top + dy,
      sw,
      sh,
    );
  }
  // Composite from the ridge to the outer gate.
  for (const id of [keepId, 4, 1, 0, 5, 2, 3, 8, 7, 6]) {
    const p = lots[id];
    const battered = p.repair && ghost !== id;
    if (battered) {
      context.save();
      context.filter = "sepia(0.75) brightness(0.57)";
    }
    if (p.district && sheet.academy) {
      const [x, y] = centers[id];
      const level = ghost === id ? p.target : p.level;
      if (ghost === id) context.globalAlpha = 0.66;
      context.drawImage(
        sheet.academy,
        (level - 1) * 240,
        p.district === "civic" ? 0 : 288,
        240,
        288,
        x - 120,
        y - 210,
        240,
        288,
      );
      context.globalAlpha = 1;
    } else if (ghost === id) {
      context.globalAlpha = 0.66;
      tile(id + "-" + p.target);
      context.globalAlpha = 1;
    } else if (p.complete) tile(id + "-" + p.level);
    if (battered) context.restore();
    if (p.active || (battered && p.repair === 1)) {
      const [px, py] = centers[id];
      tile(
        "work-" + (id === 6 || id === keepId ? id : 0),
        px - centers[keepId][0] - (id === keepId ? 100 : 0),
        py - centers[keepId][1],
      );
    }
  }
}
