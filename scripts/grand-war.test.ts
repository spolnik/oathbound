import { test, vi, expect } from "vitest";

import {
  startWorld,
  endDay,
  makeBattle,
  finishBattle,
} from "../src/kingdom/world";

import { randomFor } from "../src/kingdom/land";

import { charterWar, reputation } from "../src/kingdom/renown";

import {
  readBookmark,
  encodeBookmark,
  snapshot,
} from "../src/kingdom/archives";

for (const epic of [undefined, "crags", "wilds", "downs"] as const)
  for (let i = 0; i < 6; i++)
    test(
      "combined " + epic + " " + i,
      async () => {
        const mock = vi
          .spyOn(Math, "random")
          .mockImplementation(randomFor(63 + i));

        try {
          const w = charterWar(
              startWorld(
                i,
                false,
                false,
                undefined,
                "NewMoon",
                epic ? 6 : 4,
                true,
                epic,
                !!epic,
              ),
            ),
            r = w.renown![1];

          await readBookmark(await encodeBookmark(snapshot(w, "Seed")));

          for (let day = 1; day <= 180 && w.winner === undefined; day++) {
            endDay(w);

            let j = 0;

            while (w.pending && w.winner === undefined) {
              if (++j > 20) throw Error("loop");

              const sim = makeBattle(w, w.pending, randomFor(day + i));

              while (sim.turn) sim.advance();
              finishBattle(w, sim);
            }
          }

          console.log(
            "Conquest",
            i,
            epic ?? "grand",
            w.day,
            reputation(r),
            r.opened,
          );

          await readBookmark(await encodeBookmark(snapshot(w, "Test")));

          expect(w.winner).toBe(1);
          expect(r.opened.length).toBe(5);
          expect(w.banners?.length).toBe(6);
        } finally {
          mock.mockRestore();
        }
      },
      90000,
    );
