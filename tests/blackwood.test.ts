import { it, expect } from "vitest";
import {
  startWorld,
  makeBattle,
  settle,
  ready,
  march,
  type World,
  type Challenge,
} from "../src/kingdom/world";
import { home } from "../src/kingdom/realms";
import { grandMap } from "../src/kingdom/grand";
import {
  createBells,
  fireShrine,
  districtFire,
  learned,
  challengeBell,
  bellOrders,
  shelter,
  rescueVillage,
  champions,
  swearChampion,
  nextGrave,
  toll,
  settleBells,
  escorting,
  survivorAid,
} from "../src/kingdom/blackwood";
import { gateStats } from "../src/kingdom/citadels";
import {
  snapshot,
  encodeBookmark,
  readBookmark,
} from "../src/kingdom/archives";
const start = () => startWorld(1, false, false, undefined, "", 2, true);
const restore = async (w: World) =>
  (await readBookmark(await encodeBookmark(snapshot(w, "Briarwatch")))).world;
function occupy(w: World, at: number) {
  w.sides[0].position = at;
  if (w.map[at].kind === "V") w.map[at].owner = 0;
  else w.map[at].next = w.day + 7;
}
const battleAt = (at: number): Challenge => ({
  type: "neutral",
  attacker: 0,
  at,
});

it("reserves three different verse ruins plus the source on 100 Blackwood maps and leaves Classic alone", () => {
  expect(startWorld(1).bells).toBeUndefined();
  const w = start();
  for (let seed = 0; seed < 100; seed++) {
    w.map = grandMap(1, seed ? "Birch" + seed : "");
    const b = (w.bells = createBells(w.map));
    expect(new Set([...b.shrines, ...b.verses, b.source]).size).toBe(7);
    expect(b.shrines.every((i) => w.map[i].kind === "H")).toBe(true);
    expect([...b.verses, b.source].every((i) => w.map[i].kind === "R")).toBe(
      true,
    );
    expect(b.verses.map((i) => districtFire(w, i))).toEqual(b.shrines);
    expect(districtFire(w, w.map.length + 1)).toBeUndefined();
  }
});
it("raises only unoccupied graves on the fifth dawn and banishes the whole parish once", () => {
  const w = start(),
    b = w.bells!,
    p = w.sides[0],
    at = b.verses[0],
    shrine = b.shrines[0];
  settleBells(w, battleAt(at), true, true);
  settleBells(w, battleAt(at), true, true);
  expect(b.graves).toEqual([at]);
  w.day = 4;
  toll(w);
  expect(nextGrave(w)).toBe(at);
  p.position = at;
  w.day = 5;
  toll(w);
  expect(b.risen).toEqual([]);
  p.position = home[0];
  w.day = 10;
  toll(w);
  expect(b.risen).toEqual([at]);
  expect(bellOrders(w, battleAt(at))[0].effects).toContain("shield");
  expect(fireShrine(w, shrine, "dawn")).toBe(false);
  occupy(w, shrine);
  expect(fireShrine(w, shrine, "dawn")).toBe(true);
  expect(fireShrine(w, shrine, "shadow")).toBe(false);
  expect(b.risen).toEqual([]);
  settleBells(w, battleAt(at), true, true);
  expect(b.graves).toEqual([]);
});
it("applies borrowed fire at battle opening, spends it on resolution and carries debt to both routes", () => {
  const w = start(),
    b = w.bells!;
  for (const at of b.shrines.slice(0, 2)) {
    occupy(w, at);
    expect(fireShrine(w, at, "shadow")).toBe(true);
  }
  const q = battleAt(b.verses[0]);
  expect(b.charges).toBe(6);
  expect(bellOrders(w, { ...q, replay: true })).toEqual([]);
  settleBells(w, { ...q, replay: true }, true, true);
  w.pending = q;
  const fight = makeBattle(w, q, () => 0.4);
  for (const row of fight.frames[fight.openingStep].statuses.slice(0, 4))
    expect(row.map((s) => s.kind)).toEqual(
      expect.arrayContaining(["might", "crit"]),
    );
  expect(b.charges).toBe(6);
  while (fight.turn) fight.advance();
  settle(w, fight);
  settle(w, fight);
  expect(b.charges).toBe(5);
  for (const end of [
    { ...q, bell: true },
    { ...q, type: "gate" as const },
    { ...q, type: "last" as const },
  ])
    expect(bellOrders(w, end)[0]).toMatchObject({
      friendly: false,
      turns: 2,
      effects: ["might", "haste"],
    });
});
it("locks the echo until all parishes are learned, then preserves the challenge in a bookmark", async () => {
  const w = start(),
    b = w.bells!;
  for (const shrine of b.shrines) {
    occupy(w, shrine);
    fireShrine(w, shrine, "dawn");
  }
  occupy(w, b.source);
  w.sides[0].seals = [b.verses[0], b.verses[1], b.verses[1]];
  expect(learned(w).size).toBe(2);
  expect(challengeBell(w)).toBe(false);
  w.sides[0].seals = [...b.verses];
  expect(challengeBell(w)).toBe(true);
  expect(challengeBell(w)).toBe(false);
  const copy = await restore(w);
  expect(copy.pending?.bell).toBe(true);
  settleBells(copy, copy.pending!, true, true);
  expect(copy.winner).toBe(0);
  expect(copy.bells!.ending).toBe("Silence");
  b.verses[2] = b.source;
  await expect(restore(w)).rejects.toThrow("intact");
});
it("keeps escorts per company, returns families after defeat and shelters them on arrival exactly once", async () => {
  const w = start(),
    p = w.sides[0],
    b = w.bells!;
  occupy(w, 27);
  expect(rescueVillage(w, 27)).toBe(true);
  expect(escorting(await restore(w))).toBe(27);
  p.command = 1;
  expect(escorting(w)).toBeUndefined();
  expect(rescueVillage(w, 27)).toBe(false);
  p.command = 0;
  settleBells(w, { attacker: 1, type: "field", at: 27 }, true, false);
  expect(escorting(w)).toBeUndefined();
  expect(rescueVillage(w, 27)).toBe(true);
  p.moves = 6;
  const before = p.save.shards;
  expect(march(w, 0, home[0])).toBe(true);
  expect(shelter(w, home[0])).toBe(false);
  expect(p.save.shards).toBe(before + 100);
  expect(b.rescued).toEqual([27]);
  expect(champions(w)).toEqual([]);
  occupy(w, 10);
  expect(rescueVillage(w, 10)).toBe(true);
  occupy(w, b.shrines[0]);
  expect(fireShrine(w, p.position, "dawn")).toBe(true);
  expect(champions(w)).toContain(11);
  expect(swearChampion(w, 11)).toBe(true);
  expect(swearChampion(w, 10)).toBe(false);
  expect(p.save.roster).toContain(11);
  expect(survivorAid(w)).toBe(24);
  expect(gateStats(w, 1, 0, home[0], true).archers).toBe(3);
  expect(gateStats(w, 0, 0, home[1], true).archers).toBe(1);
  p.seals = [...b.verses];
  p.wins = 12;
  for (const v of w.map.filter((v) => v.kind === "V").slice(0, 5)) v.owner = 0;
  expect(ready(w, 0)).toBe(true);
  const last: Challenge = { attacker: 0, type: "last", at: home[1] };
  expect(bellOrders(w, last).map((o) => o.label)).toEqual([
    "Seraph’s light",
    "Survivor coalition",
  ]);
  settleBells(w, last, true, true);
  expect(b.ending).toBe("Coalition");
});
