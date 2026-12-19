import { it, expect } from "vitest";
import { startWorld, navigation, march } from "../src/kingdom/world";
import { selectArmy } from "../src/kingdom/armies";
import { councilOfWar, maneuverStep, sighting } from "../src/kingdom/strategy";
import {
  summit,
  negotiate,
  envoy,
  decline,
  pact,
} from "../src/kingdom/diplomacy";
import { support } from "../src/kingdom/warfare";

it("deploys a wing first and preserves its order on reload", () => {
  const w = startWorld(0),
    p = w.sides[1];
  p.position = 19;
  p.seals = [10, 28];
  p.wins = 22;
  for (const i of [19, 20, 21, 22, 23]) w.map[i].owner = 1;
  p.seen = w.map.map((_, i) => i);
  p.companies = [{ id: 1, team: [4, 5, 6, 7], position: 19, moves: 3 }];
  expect(councilOfWar(w, 18)).toEqual([1, 0]);
  const next = structuredClone(w);
  selectArmy(next, 1, 1);
  const step = maneuverStep(next, navigation(next, 1))!;
  expect(step.at).not.toBe(18);
  if (next.sides[1].position !== step.at)
    expect(march(next, 1, step.at)).toBe(true);
  selectArmy(next, 1, 0);
  expect(support(next, 1, 18)).toHaveLength(1);
});
it("withdraws from an overwhelming force and respects concealment", () => {
  const w = startWorld(0),
    [p, r] = w.sides;
  p.position = 24;
  r.position = 25;
  p.save.xp.fill(100000);
  w.map[25].owner = 1;
  p.ambushes = [0];
  councilOfWar(w, 24);
  expect(w.maneuver?.retreat).toEqual([]);
  p.ambushes = [];
  councilOfWar(w, 24);
  expect(w.maneuver?.retreat).toEqual([0]);
  const step = maneuverStep(w, navigation(w, 1));
  expect(step?.intent).toBe("Falling back");
  expect(march(w, 1, step!.at)).toBe(true);
  r.ambushes = [0];
  sighting(w, "Scouts");
  expect(w.scouts).toBeUndefined();
});
it("sends a free offer when a common enemy reaches the border, with refusal and expiry", () => {
  const w = startWorld(0, false, false, "human", "", 3);
  w.day = 8;
  w.council!.pacts["1-2"] = { since: 1, status: "War" };
  w.map[w.map[w.sides[2].position].links[0]].owner = 1;
  w.sides[0].save.gold = 0;
  summit(w, () => {});
  expect(envoy(w, 2)?.status).toBe("Alliance");
  const other = structuredClone(w);
  expect(negotiate(w, 2, "Alliance")).toBe(true);
  expect(pact(w, 0, 2).status).toBe("Alliance");
  other.day += 3;
  expect(negotiate(other, 2, "Alliance")).toBe(false);
  other.day -= 3;
  decline(other, 2);
  expect(envoy(other, 2)).toBeUndefined();
});
it("offers peace when losing and honors the seven day term", () => {
  const w = startWorld(0, false, false, "human", "", 3);
  negotiate(w, 2, "War");
  w.day = 8;
  w.sides[0].wins = 5;
  summit(w, () => {});
  expect(envoy(w, 2)?.status).toBe("Truce");
  expect(negotiate(w, 2, "Truce")).toBe(true);
  w.day += 7;
  expect(pact(w, 0, 2).status).toBe("War");
});
