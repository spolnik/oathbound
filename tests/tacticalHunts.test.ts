import { test, expect } from "vitest";
import { huntTrial, vaultTrial } from "../src/trialParty";
import { randomFor, hallIndex } from "../src/kingdom/land";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import {
  makeBattle,
  siteAt,
  settle,
  attackPoints,
  replaySite,
} from "../src/kingdom/world";
import { dungeons } from "../src/modes";
import { xpAtLevel } from "../src/game";
import { present } from "../src/routes";
import { hexes, rupture, newVault } from "../src/vault";
import { omenFor } from "../src/hunt";
import { boardFor } from "../src/kingdom/land";

test("every third dragon strike hits all survivors and leaves the next pattern avoidable", () => {
  const v = newVault(5);
  for (let i = 1; i <= 9; i++) {
    expect(v.danger.length === hexes.length).toBe(i % 3 === 0);
    rupture(v, [1, 1, 1, 1], i > 4);
  }
  const f = vaultTrial(randomFor(23));
  while (f.turn) f.advance();
  const blasts = f.frames.filter((x) => x.fracture);
  expect(blasts.length).toBeGreaterThanOrEqual(3);
  for (const [i, x] of blasts.entries()) {
    const prev = f.frames[f.frames.indexOf(x) - 1];
    if (i % 3 === 2) {
      expect(prev.warning).toContain("No safe hex");
      expect(x.skill?.name).toBe("Vault inferno");
      expect(x.affected).toEqual([0, 1, 2, 3].filter((j) => prev.hp[j]));
      expect(x.fracture?.hit).toEqual(hexes);
      expect(x.log).not.toContain("Evaded");
    } else expect(x.fracture!.hit.length).toBeLessThan(hexes.length);
  }
});

for (const mode of dungeons)
  test(
    mode +
      " keeps slot identities, injuries and locked forecasts through three rooms",
    () => {
      const f = huntTrial(mode, randomFor(33));
      while (f.turn) f.advance();
      expect(f.frames.filter((x) => x.advancing).length).toBe(2);
      expect(f.frames.filter((x) => x.hazard).length).toBeGreaterThan(0);
      for (const [index, x] of f.frames.entries()) {
        const prev = f.frames[index - 1],
          v = x.vault!;
        expect(v.positions.map((c) => c >= 0)).toEqual(
          f.ids.map((_, i) => present(i, x.wave)),
        );
        if (x.advancing) expect(x.hp.slice(0, 4)).toEqual(prev.hp.slice(0, 4));
        if (!x.hazard) continue;
        expect(x.hazard.kind).toBe(omenFor(f.ids[x.actor]));
        expect(prev.vault!.danger).toEqual(x.hazard.cells);
        expect(x.affected).toEqual(
          [0, 1, 2, 3].filter(
            (i) =>
              prev.hp[i] && x.hazard!.cells.includes(prev.vault!.positions[i]),
          ),
        );
        expect(v.danger).toEqual([]);
      }
    },
  );

for (const size of ["grand", "epic"] as const)
  test(
    size + " awards each gear hunt once and spends a single attack point",
    () => {
      for (const [index, mode] of dungeons.entries()) {
        const w = newCampaign(0, size, false, "Ember"),
          lord = w.sides[0];
        const at = [...w.map.keys(), ...boardFor(w).extras.keys()].find((i) => {
          const v = siteAt(w, i);
          return v?.kind === "F" && hallIndex(w.chapter, i, v) === index;
        })!;
        expect(at).toBeDefined();
        for (const id of lord.save.team)
          lord.save.xp[id] = xpAtLevel(lord.save, 50);
        lord.firstClears = [at];
        expect(replaySite(w, at)).toBe(true);
        const f = makeBattle(w, w.pending!, randomFor(33));
        expect(f.mode).toBe(mode);
        while (f.turn) f.advance();
        expect(f.frames.every((x) => !!x.vault?.line)).toBe(true);
        expect(f.frames.some((x) => x.wave === 3)).toBe(true);
        expect(settle(w, f)?.item).toBeDefined();
        expect(settle(w, f)).toBeUndefined();
        expect(attackPoints(w)).toBe(0);
      }
    },
  );

test("standing still on the warning gets hit even across the room", () => {
  for (const mode of dungeons) {
    const f = huntTrial(mode, randomFor(33));
    while (f.turn && f.frames.at(-1)?.wave !== 3) f.advance();
    const forecast = f.frames.at(-1)!;
    expect(forecast.vault!.danger).toContain(forecast.vault!.positions[0]);
    if (mode === "Forge") expect(forecast.furnace?.needed).toBe(3);
    while (f.turn && !f.frames.some((x) => x.hazard))
      f.advance({ guard: true });
    const pulse = f.frames.find((x) => x.hazard)!;
    expect(pulse.affected).toContain(0);
    expect(pulse.hazard?.cells).toEqual(forecast.vault?.danger);
    expect(pulse.hazard?.vented).toBe(false);
  }
});
