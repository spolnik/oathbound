import { it, expect } from "vitest";
import {
  startWorld,
  guildCrews,
  hireBuilders,
  laborCost,
  rallyWest,
  ready,
  type World,
} from "../src/kingdom/world";
import {
  encodeBookmark,
  readBookmark,
  snapshot,
} from "../src/kingdom/archives";
import { home } from "../src/kingdom/realms";
import { keepId } from "../src/kingdom/town";
const grand = () => startWorld(0, false, false, undefined, "River", 2, true);
const restore = async (w: World) =>
  (await readBookmark(await encodeBookmark(snapshot(w, "Crews")))).world;
for (const s of [0, 1] as const)
  it(
    "rushing uses weekly labour and both live roads for side " + s,
    async () => {
      const source = grand(),
        lord = source.sides[s];
      lord.save.gold = 129;
      lord.work = { id: 1, ready: 4 };
      expect(laborCost(source, s)).toBe(130);
      expect(hireBuilders(source, s)).toBe(false);
      lord.save.gold = 400;
      expect(hireBuilders(source, s)).toBe(true);
      expect(lord.work.ready).toBe(2);
      expect(lord.save.gold).toBe(270);
      const w = await restore(source),
        p = w.sides[s];
      expect(guildCrews(w, s)).toMatchObject({ used: 1, left: 0, refresh: 8 });
      expect(guildCrews(w, s ? 0 : 1)?.used).toBe(0);
      w.day = 2;
      p.work = { id: 2, ready: 5 };
      const wood = w.map.findIndex(
          (v) => v.kind === "W" && (s === 0 ? v.x < 7 : v.x > 7),
        ),
        stone = w.map.findIndex(
          (v) => v.kind === "S" && (s === 0 ? v.x < 7 : v.x > 7),
        );
      w.map[home[s]].links = [wood];
      w.map[wood].links = [home[s], stone];
      w.map[wood].owner = s;
      expect(hireBuilders(w, s)).toBe(false);
      w.map[stone].owner = s;
      expect(guildCrews(w, s)?.left).toBe(1);
      const foe = w.sides[s ? 0 : 1];
      foe.position = wood;
      expect(hireBuilders(w, s)).toBe(false);
      foe.position = home[s ? 0 : 1];
      expect(hireBuilders(w, s)).toBe(true);
      expect(p.save.gold).toBe(140);
      w.day = 7;
      p.work = { id: 3, ready: 10 };
      w.map[stone].owner = s ? 0 : 1;
      expect(guildCrews(w, s)?.left).toBe(0);
      w.map[stone].owner = s;
      expect(hireBuilders(w, s)).toBe(false);
      w.day = 8;
      expect(guildCrews(w, s)?.left).toBe(2);
      p.work = { id: keepId, ready: 13 };
      expect(hireBuilders(w, s)).toBe(false);
      p.castleTier = 3;
      expect(guildCrews(w, s)).toBeUndefined();
      p.work = { id: 1, ready: 10 };
      expect(hireBuilders(w, s)).toBe(true);
      expect(p.builders?.week).toBe(1);
    },
  );
it("rejects fake crew ledgers and accepts fresh campaigns", async () => {
  const w = await restore(grand());
  expect(guildCrews(w, 0)?.left).toBe(1);
  for (const ledger of [
    { week: 2, used: 1 },
    { week: 1, used: 3 },
    { week: 1, used: 0 },
  ]) {
    w.sides[0].builders = ledger;
    await expect(restore(w)).rejects.toThrow();
  }
});
it("preserves classic construction", () => {
  const w = startWorld(0);
  expect(guildCrews(w, 0)).toBeUndefined();
  for (let i = 1; i <= 3; i++) {
    w.day = i;
    w.sides[0].work = { id: i, ready: i + 2 };
    expect(hireBuilders(w, 0)).toBe(true);
  }
  expect(w.sides[0].builders).toBeUndefined();
});
it("a Grand rival can call one existing wing to its gate against a visible siege", () => {
  const w = grand(),
    [p, r] = w.sides;
  w.day = 15;
  w.map.find((v) => v.kind === "O")!.owner = 0;
  expect(ready(w, 0)).toBe(true);
  const team = Array.from({ length: 10 }, (_, i) => i)
    .filter((i) => !r.save.roster.includes(i))
    .slice(0, 4);
  r.save.roster.push(...team);
  r.companies = [{ id: 1, team, position: home[0], moves: 1 }];
  expect(rallyWest(w)).toBeUndefined();
  p.position = home[1];
  expect(rallyWest(w)).toBe(1);
  expect(r.recalledWeek).toBe(3);
  expect(r.companies[0].position).toBe(home[1]);
  r.companies[0].position = home[0];
  expect(rallyWest(w)).toBeUndefined();
});
