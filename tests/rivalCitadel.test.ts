import { expect, test } from "vitest";
import * as T from "three";
import { rivalCitadel } from "../src/kingdom/rivalCitadel";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { navigation } from "../src/kingdom/world";
import { home } from "../src/kingdom/realms";
import { valleyGround, coordinate } from "../src/kingdom/valleyGround";
import { landmarks } from "../src/kingdom/valleyArt";
import { repairCapital } from "../src/kingdom/capitalRepairs";
import { valleySites } from "../src/kingdom/valleySites";
import { disposeScene } from "../src/arena/forge";

test("the six citadels differ in silhouette without colour and use the existing gate footprint", () => {
  const forms = new Set<string>();
  const banner = 0xdf3325;
  for (let chapter = 0; chapter < 6; chapter++) {
    const style: string[] = [];
    const materials = new Set<string>();
    const surfaces: number[] = [];
    let windows = 0;
    rivalCitadel(
      (shape, x, y, z, w, h, d, tint, yaw = 0, tilt = 0) => {
        style.push([shape, x, y, z, w, h, d, yaw, tilt].join("/"));
        materials.add(shape);
        if (shape === "pane") windows++;
        if (tint === banner) surfaces.push(x);
        if (
          ![x, y, z, w, h, d, yaw, tilt].every(Number.isFinite) ||
          Math.min(w, h, d) <= 0 ||
          Math.abs(x) + w / 2 > 2.36 ||
          Math.abs(z) + d / 2 > 2.4 ||
          y + h / 2 > 3.5
        )
          throw Error("Outside capital: " + style.at(-1));
      },
      chapter,
      0,
      0,
      0,
      banner,
      false,
    );
    forms.add(style.join("|"));
    expect(windows).toBeGreaterThan(10);
    expect(materials.size).toBeLessThanOrEqual(9);
    expect(surfaces).toContain(-0.704);
    expect(surfaces).toContain(0.704);
  }
  expect(forms.size).toBe(6);
});

test("only a scouted wall shows the breach, scaffolding and rebuilt corner", () => {
  const w = newCampaign(3, "grand", false, "Briarleaf");
  const rival = home[1];
  w.sides[0].seen.push(rival);
  const nav = navigation(w, 0),
    v = valleyGround(w, nav);
  const { x, z: gate } = coordinate(v.b, rival);
  const lit = new Uint8Array(nav.board.ids.length);
  const render = () => {
    const group = new T.Group();
    const places = valleySites(w, nav, [rival], lit);
    landmarks(group, { ...v, places, sights: [rival], chests: [] }, nav);
    const corner = new T.Raycaster(
      new T.Vector3(x + 1.27, 8, gate - 2.24 + 1.23),
      new T.Vector3(0, -1, 0),
    );
    const top =
      corner.intersectObject(group, true)[0].point.y - v.deck(x, gate);
    const blocks = group.getObjectByName("block") as T.InstancedMesh;
    const count = blocks.count;
    disposeScene(group);
    return { top, count };
  };
  const whole = render();
  expect(whole.top).toBeGreaterThan(1);
  repairCapital(w, 1);
  expect(render()).toEqual(whole);
  lit[nav.board.at(rival)] = 1;
  const rubble = render();
  expect(rubble.top).toBeLessThan(0.6);
  w.day++;
  const repairs = render();
  expect(repairs.count).toBeGreaterThan(rubble.count);
  expect(repairs.top).toBeLessThan(whole.top);
  w.day++;
  expect(render()).toEqual(whole);
});
