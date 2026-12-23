import { test, expect } from "vitest";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { coordinate, valleyGround } from "../src/kingdom/valleyGround";
import { startWorld, navigation, march } from "../src/kingdom/world";
import { home } from "../src/kingdom/realms";
import { boardFor } from "../src/kingdom/land";

for (const scale of ["classic", "grand", "epic"] as const)
  test(
    "3D map centres, loot visibility and MP agree on every " + scale + " realm",
    () => {
      for (let chapter = 0; chapter < 6; chapter++) {
        const w = newCampaign(chapter, scale, false, "Valley");
        const nav = navigation(w, 0),
          b = nav.board,
          view = valleyGround(w, nav);
        let invalid = 0;
        b.ids.forEach((id, k) => {
          const { x, z } = coordinate(b, id);
          if (view.hit(x, z) !== (nav.allowed[k] ? id : undefined)) invalid++;
          if (!Number.isFinite(view.deck(x, z))) invalid++;
          const shade = view.shelter(x, z);
          const crop = view.harvest(x, z);
          if (
            crop < 0 ||
            crop > 1 ||
            (crop > 0 &&
              (!nav.allowed[k] || !["grass", "heath"].includes(b.surface[k])))
          )
            invalid++;
          if (
            !Number.isFinite(shade) ||
            shade < 0 ||
            shade > 0.69 ||
            (!view.known(k) && shade !== 0)
          )
            invalid++;
          if (!nav.allowed[k] && id !== home[1] && view.light(x, z) !== 0)
            invalid++;
        });
        expect(invalid).toBe(0);
        expect(view.hit(-1, 0)).toBeUndefined();
        expect(view.hit(b.cols, 0)).toBeUndefined();
        expect(view.sights).toContain(home[0]);
        expect(view.enemies).toHaveLength(0);
        expect(view.chests).toEqual(
          [...b.finds].filter((id) => nav.allowed[b.at(id)]),
        );
        const move = b.exits[b.at(w.sides[0].position)].find(
          (e) => nav.plan(b.ids[e.cell])?.today.length,
        )!;
        const { x, z } = coordinate(b, b.ids[move.cell]),
          id = view.hit(x, z)!;
        const plan = nav.plan(id)!;
        const before = w.sides[0].moves;
        expect(march(w, 0, id)).toBe(true);
        expect(w.sides[0].position).toBe(id);
        expect(Math.round((before - w.sides[0].moves) * 125)).toBe(plan.spent);
      }
    },
    30000,
  );
test("rival companies disappear in ambush and leave no pin on remembered ground", () => {
  const w = startWorld(0);
  const nav = navigation(w, 0);
  w.sides[1].position = w.sides[0].position;
  expect(valleyGround(w, nav).enemies).toHaveLength(1);
  w.sides[1].ambushes = [0];
  expect(valleyGround(w, nav).enemies).toHaveLength(0);
  delete w.sides[1].ambushes;
  w.sides[1].position = home[1];
  w.sides[0].seen.push(home[1]);
  expect(valleyGround(w, navigation(w, 0)).enemies).toHaveLength(0);
});
test("water stays below each crossing and runs downhill past its rapids", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const w = startWorld(chapter),
      b = boardFor(w);
    const nav = navigation(w, 0);
    nav.allowed.fill(1);
    const view = valleyGround(w, nav);
    const bridges = b.ids.filter((_, k) => b.surface[k] === "bridge");
    expect(bridges.length).toBeGreaterThan(0);
    for (const id of bridges) {
      const { x, z } = coordinate(b, id);
      expect(view.height(x, z)).toBeLessThan(view.river(x, z));
      expect(view.deck(x, z)).toBeGreaterThan(view.river(x, z) + 0.28);
      expect(view.river(x, z + 3)).toBeGreaterThan(view.river(x, z + 4));
      expect(
        b.exits[b.at(id)].every((e) => coordinate(b, b.ids[e.cell]).z === z),
      ).toBe(true);
    }
  }
});

test("streamed vertices match scouting, road and water samples along fractional rows", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const w = startWorld(chapter),
      nav = navigation(w, 0);
    const v = valleyGround(w, nav),
      read = v.terrainSampler();
    const bridge = coordinate(v.b, v.b.ids[v.b.surface.indexOf("bridge")]);
    const castle = coordinate(v.b, home[0]);
    const { cols, rows } = v.b;
    let errors = 0;
    for (const z of [
      -0.125,
      castle.z + 0.25,
      bridge.z + 3.625,
      rows + 0.25,
      bridge.z + 3.25,
      castle.z,
    ]) {
      for (let x = -0.25; x <= cols + 0.25; x += 0.125) {
        const q = read(x, z);
        if (
          q.ground + q.river !== v.height(x, z) ||
          q.river !== v.river(x, z) ||
          q.harvest !== v.harvest(x, z) ||
          q.light !== v.light(x, z) ||
          q.shelter !== v.shelter(x, z) ||
          q.track !== v.track(x, z)
        )
          errors++;
      }
    }
    expect(errors).toBe(0);
  }
});

test("Ironhold's diagonal approach keeps its track through both bends", () => {
  const w = newCampaign(0, "grand", false, "Briarleaf");
  const nav = navigation(w, 0);
  nav.allowed.fill(1);
  const view = valleyGround(w, nav);
  const { x, z } = coordinate(nav.board, home[0]);
  for (const [dx, dz] of [
    [-4, -4],
    [0, -7],
  ]) {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      expect(view.track(x + dx + t, z + dz - t)).toBeGreaterThan(0.61);
    }
  }
  nav.allowed.fill(0);
  const hidden = valleyGround(w, nav);
  expect(hidden.track(x - 3.5, z - 4.5)).toBe(0);
});
