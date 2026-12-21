import { describe, it, expect } from "vitest";
import { adventure, storyFoes } from "../src/kingdom/campaignStories";
import { heirlooms } from "../src/kingdom/heirlooms";
import { names, heroes, gearName, xpAtLevel } from "../src/game";
import { startWorld, makeBattle, settle } from "../src/kingdom/world";
import {
  charterWar,
  discover,
  landmarks,
  reputation,
  validWar,
  venueName,
} from "../src/kingdom/renown";
import { randomFor } from "../src/kingdom/land";
import { enterTrial, opposition, settleTrial } from "../src/kingdom/trials";
import {
  encodeBookmark,
  readBookmark,
  snapshot,
} from "../src/kingdom/archives";
import { inscriptions } from "../src/kingdom/treasure";

const realms = [0, 1, 2, 3, 4, 5];
const slots = [0, 1, 2, 3, 4];
describe("Campaign adventures", () => {
  it("ties 30 different bosses to 30 unique stories and heirlooms", () => {
    const all = realms.flatMap((ch) => {
      const w = charterWar(startWorld(ch));
      return slots.map((k) => {
        const a = adventure(w, 0, k);
        expect(a).toEqual(adventure(w, 1, k));
        expect(a.lines).toHaveLength(5);
        expect(a.choices).toHaveLength(2);
        expect(a.boons[0]).not.toBe(a.boons[1]);
        expect(a.relic).toBe(heirlooms[ch * 5 + k]);
        expect(a.promise).toContain(a.relic![0]);
        if (a.recruit !== undefined) expect(heroes).toContain(a.recruit);
        for (let n = 1; n <= 12; n++) {
          const left = storyFoes(a, k, n, 0),
            right = storyFoes(a, k, n, 1);
          for (const group of [left, right]) {
            expect(group.every((id) => names[id])).toBe(true);
            expect(new Set(group).size).toBe(group.length);
            expect(group.includes(a.boss)).toBe(n === 12);
          }
          if (n === 5 || n === 12) expect(left).not.toEqual(right);
        }
        return a;
      });
    });
    expect(new Set(all.map((a) => a.boss)).size).toBe(30);
    expect(new Set(all.map((a) => a.title)).size).toBe(30);
    expect(new Set(all.map((a) => a.relic![0])).size).toBe(30);
    expect(new Set(all.map((a) => a.relic!.slice(1).join())).size).toBe(30);
  });
  it.each(realms)(
    "plays both paths and awards the correct loot and reputation in chapter %i",
    async (ch) => {
      const w = charterWar(startWorld(ch));
      for (const s of [0, 1] as const) {
        const r = w.renown![s],
          save = w.sides[s].save;
        for (const id of save.team) save.xp[id] = xpAtLevel(save, 30);
        for (const k of slots) {
          w.day++;
          const i = k + 2,
            a = adventure(w, s, k);
          discover(w, s, landmarks(s)[i]);
          expect(r.reports.join()).toContain(a.title);
          expect(venueName(w, s, i)).toBe(a.title);
          r.chapters[k] = 4;
          expect(enterTrial(w, s, i, s)).toBe(true);
          settleTrial(w, s, w.pending!.trial!, true);
          expect(r.choices[k]).toBe(s);
          w.day++;
          r.chapters[k] = 11;
          expect(enterTrial(w, s, i)).toBe(true);
          const fight = makeBattle(w, w.pending!, randomFor(200 + ch * 5 + k));
          const bossFrame = fight.frames.find((f) => f.log.includes(a.title))!;
          expect(bossFrame.affected).toEqual([5]);
          expect(bossFrame.statuses[5].map((x) => x.kind)).toEqual(
            expect.arrayContaining(a.opening),
          );
          const buff = fight.frames.find((f) => f.log.includes(a.choices[s]))!;
          expect(buff.affected).toEqual([0, 1, 2, 3]);
          for (const target of buff.affected)
            expect(buff.statuses[target].map((x) => x.kind)).toContain(
              a.boons[s],
            );
          while (fight.turn) fight.advance();
          expect(fight.won, a.title).toBe(true);
          const prize = settle(w, fight)!;
          const g = save.gear.find((g) => g.id === prize.item)!;
          expect(gearName(g)).toBe(a.relic![0]);
          expect(g.treasure).toBe(a.relic![1]);
          expect(g.inscription).toEqual({
            source: a.title,
            key: a.relic![2],
            value: inscriptions[a.relic![2]][2],
          });
          if (a.recruit !== undefined) expect(save.roster).toContain(a.recruit);
          expect(reputation(r)).toBe(350 * (k + 1));
          expect(r.deeds.at(-1)?.title).toBe(a.title);
          w.day++;
          expect(enterTrial(w, s, i)).toBe(false);
        }
      }
      const saved = await readBookmark(
        await encodeBookmark(snapshot(w, "Rewards")),
      );
      for (const s of [0, 1] as const)
        expect(saved.world.sides[s].save.gear.map(gearName)).toEqual(
          w.sides[s].save.gear.map(gearName),
        );
    },
  );
  it("keeps an old pending battle and completed story while replacing unopened tales", async () => {
    const w = charterWar(startWorld(4)),
      r = w.renown![0];
    r.discovered = [2, 3, 4];
    r.chapters[1] = 12;
    expect(enterTrial(w, 0, 2)).toBe(true);
    delete r.inherited;
    const { world: again } = await readBookmark(
      await encodeBookmark(snapshot(w, "Original")),
    );
    expect(opposition(again, 0, again.pending!.trial!).title).toContain(
      "The Fallen Order",
    );
    settleTrial(again, 0, again.pending!.trial!, false);
    expect(adventure(again, 0, 0).relic).toBeUndefined();
    expect(venueName(again, 0, 3)).toBe("The Hollow Hunt");
    expect(venueName(again, 0, 4)).toBe("The Widow’s Mint");
    expect(venueName(again, 1, 2)).toBe("The Knocking Shift");
    expect(validWar(again)).toBe(true);
    again.renown![0].inherited = [5];
    expect(validWar(again)).toBe(false);
  });
});
