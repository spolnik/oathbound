import { test, expect } from "vitest";
import { auguries } from "../src/kingdom/tales";
import { home, production } from "../src/kingdom/realms";
import {
  daily,
  navigation,
  startWorld,
  threatened,
} from "../src/kingdom/world";
import { valleyGround } from "../src/kingdom/valleyGround";
import { convoyArrival } from "../src/kingdom/valleyTraffic";
import { cargo, payCargo, trade } from "../src/kingdom/warfare";
import { newCampaign } from "../src/kingdom/grandKingdoms";
const fresh = () => startWorld(0, false, false, undefined, "Highroad", 2, true);
const read = (w: ReturnType<typeof fresh>) => valleyGround(w, navigation(w, 0));

for (const id of [16, 65])
  test(
    "Rebuild after a raid by boss " +
      id +
      " and keep dragon damage only after Ashwing",
    () => {
      let w = fresh();
      const at = w.opening!.mill;
      const site = w.map[at];
      site.owner = 0;
      w.day = 10;
      w.portents = {
        week: 2,
        index: 1,
        boss: { id, at: site.links.find((k) => k !== home[0])! },
      };
      const income = daily(w, 0);
      auguries(
        w,
        () => {},
        () => 0,
      );
      expect(w.portents.boss?.at).toBe(at);
      const estate = () => read(w).places.get(at)?.estate;
      expect(estate()).toMatchObject({ stage: "ruins", supply: "cut" });
      expect(estate()?.scorchedOn).toBe(id === 16 ? 10 : undefined);
      delete w.portents.boss;
      expect(estate()).toMatchObject({ stage: "ruins", supply: "linked" });
      expect(daily(w, 0)).toEqual(income);
      w = JSON.parse(JSON.stringify(w));
      w.day++;
      expect(estate()?.stage).toBe("framing");
      w.day++;
      expect(estate()?.stage).toBe("restored");
      expect(estate()?.scorchedOn).toBe(id === 16 ? 10 : undefined);
      expect(daily(w, 0)).toEqual(income);
    },
  );
test("Fog hides work, damage and fortifications outside sight, including on an old save", () => {
  const w = fresh(),
    v = read(w);
  const i = w.map.findIndex(
    (s, i) => !!production[s.kind] && !v.lit[v.b.at(i)],
  );
  expect(i).toBeGreaterThanOrEqual(0);
  w.sides[0].seen.push(i);
  Object.assign(w.map[i], { owner: 1, fortified: true, repairsUntil: 3 });
  expect(read(w).places.has(i)).toBe(true);
  expect(read(w).places.get(i)?.estate).toBeUndefined();
  w.map[i].owner = 0;
  expect(read(w).places.get(i)?.estate).toMatchObject({
    stage: "ruins",
    fortified: true,
    scorchedOn: undefined,
  });
});
for (const size of ["classic", "grand", "epic"] as const)
  test(
    "Track every morning of a " +
      size +
      " delivery to the home gates across six realms",
    () => {
      for (let chapter = 0; chapter < 6; chapter++) {
        let w = newCampaign(chapter, size, false, "Gatehouse");
        for (const i of w.map[home[0]].links) {
          if (production[w.map[i].kind]) w.map[i].owner = 0;
        }
        w.sides[0].seen = w.map.map((_, i) => i);
        const next = () =>
          trade(
            w,
            (s, i) => threatened(w, i, s),
            () => {},
          );
        next();
        const c = w.convoys?.find((c) => !c.side);
        expect(c, "chapter " + chapter).toBeDefined();
        const source = c!.source;
        const gold = w.sides[0].save.gold;
        let v = read(w);
        for (let i = 0; i < 20 && w.convoys?.some((c) => !c.side); i++) {
          const prev = { day: w.day, caravans: v.caravans };
          const last = prev.caravans.find((c) => !c.side)!;
          w = JSON.parse(JSON.stringify(w));
          w.day++;
          next();
          v = read(w);
          const now = v.caravans.find((c) => !c.side) ?? v.delivery;
          expect(now).toBeDefined();
          expect(last.preview.at(-1)).toBe(now!.position);
          expect(convoyArrival(v, prev, w.day, now!)).toEqual(last.preview);
        }
        expect(v.delivery?.position).toBe(home[0]);
        expect(v.delivery?.source).toBe(source);
        expect(w.sides[0].save.gold).toBe(gold + cargo.gold);
        expect(v.places.get(home[0])?.notes.join(" ")).toContain("delivered");
        expect(read(JSON.parse(JSON.stringify(w))).delivery).toEqual(
          v.delivery,
        );
        w.day++;
        expect(read(w).delivery).toBeUndefined();
      }
    },
  );
test("A captured wagon never unloads at the player's gates", () => {
  const w = fresh();
  w.map[w.opening!.payroll].owner = 0;
  trade(
    w,
    () => false,
    () => {},
  );
  const c = w.convoys!.find((c) => !c.side)!;
  expect(payCargo(w, c, 1)).toContain("seized");
  expect(read(w).delivery).toBeUndefined();
});
