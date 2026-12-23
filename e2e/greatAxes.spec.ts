import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { emptyBook } from "../src/kingdom/world";
import { xpAtLevel } from "../src/game";

for (const backend of ["WebGL 2", "WebGPU"])
  test(
    backend === "WebGPU"
      ? "Edric and Thorek on the WebGPU Ashwing route"
      : "Four two-handed axe fighters in a Grand field battle",
    async ({ page }) => {
      test.setTimeout(155000);
      const hunt = backend === "WebGPU";
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const w = newCampaign(0, "grand", false, hunt ? "Ember" : "Irongate");
      if (hunt)
        w.sides[0].firstClears = [w.map.findIndex((v) => v.kind === "D")];
      else {
        const at = w.sides[1].position;
        w.sides[0].position = at;
        w.pending = { type: "field", at, attacker: 0 };
      }
      for (const [side, team] of [
        [10, 38, 0, 3],
        [15, 54, 13, 14],
      ].entries()) {
        if (side && hunt) continue;
        const s = w.sides[side].save;
        s.team = team;
        for (const id of team) {
          if (!s.roster.includes(id)) s.roster.push(id);
          s.xp[id] = xpAtLevel(s, hunt ? 45 : side ? 9 : 20);
        }
      }
      const book = emptyBook();
      book.games[0] = w;
      book.last = 0;
      await seedWorld(page, book);
      if (backend === "WebGPU")
        test.skip(
          !(await page.evaluate(() => !!navigator.gpu)),
          "WebGPU unavailable",
        );
      await page.evaluate((backend) => {
        localStorage.setItem(
          "oathbound.autoBattle",
          backend === "WebGPU" ? "on" : "off",
        );
        localStorage.setItem("oathbound.battleSpeed", "4");
        if (backend === "WebGPU")
          localStorage.setItem("oathbound.dragonLighting", "webgpu");
      }, backend);
      await page.reload();
      const files = new Set<string>();
      page.on("response", (response) => {
        if (response.ok()) files.add(new URL(response.url()).pathname);
      });
      await page
        .getByRole("button", { name: /^Continue ·/ })
        .first()
        .click();
      if (hunt) {
        await page.getByRole("button", { name: /Gear hunts · 1 of 1/ }).click();
        await page
          .getByRole("button", { name: /Replay · 1 AP · 0 MP/ })
          .first()
          .click();
      }
      await expect(page.locator(".arena canvas[data-backend]")).toHaveAttribute(
        "data-backend",
        backend,
        { timeout: 40000 },
      );
      if (hunt) {
        for (const wave of ["1", "2", "3"])
          await expect(page.locator("canvas[data-auto]")).toHaveAttribute(
            "data-wave",
            wave,
            { timeout: 35000 },
          );
      } else
        await expect(
          page.getByRole("button", { name: "Move", exact: true }),
        ).toBeVisible({ timeout: 15000 });
      for (const id of hunt ? [10, 38, 16] : [10, 38, 15, 54])
        expect(files.has("/knights/" + id + ".glb"), "model " + id).toBe(true);
      await page.screenshot({ path: ".cache/axes-" + backend + ".jpg" });
      if (!hunt)
        await page.getByRole("switch", { name: "Auto battle" }).click();
      await expect(page.locator(".result")).toBeVisible({ timeout: 48000 });
      await expect(page.locator(".result")).toContainText(
        hunt ? /Victory/ : /Victory|Defeat/,
      );
      expect(errors).toEqual([]);
    },
  );
