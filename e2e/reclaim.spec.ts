import { test, expect } from "@playwright/test";
import { emptyBook } from "../src/kingdom/world";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { production, takeEstate } from "../src/kingdom/realms";
import { names } from "../src/game";
import { seedWorld } from "./seedKingdom";

for (const width of [1440, 390])
  test(
    "Compare recapture routes without marching at " + width,
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: 890 });
      const w = newCampaign(0, "grand", false, "Heron");
      w.day = 7;
      w.seenScenes = [0, 1, 2];
      const p = w.sides[0];
      const captain = 4;
      p.save.roster.push(captain);
      p.companies = [
        { id: 1, team: [captain], position: p.position, moves: 2 },
      ];
      p.moves = 0;
      const ids = w.map
        .flatMap((v, i) => (production[v.kind] && v.owner === null ? [i] : []))
        .sort((a, b) => Math.abs(a - p.position) - Math.abs(b - p.position))
        .slice(0, 3);
      for (const at of ids) {
        if (!p.seen.includes(at)) p.seen.push(at);
        const v = w.map[at];
        takeEstate(v, 0, 3);
        takeEstate(v, 1, 6);
      }
      const book = emptyBook();
      book.games[0] = w;
      book.last = 0;
      await seedWorld(page, book);
      await page.reload();
      await page.getByRole("button", { name: /^Continue ·/ }).click();
      const btn = page.locator(".newsRibbon");
      await expect(btn).toContainText("3 lost estates");
      await btn.click();
      const modal = page.getByRole("dialog", { name: "War chronicle" });
      const cards = modal.locator(".lostLands article");
      await expect(cards).toHaveCount(3);
      await expect(cards.first()).toContainText("250 MP left");
      await expect(cards.first()).toContainText("0 MP left");
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: ".cache/recapture" + width + ".jpg" });
      expect(
        await modal
          .locator(".warNews")
          .evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      const title = await cards.first().locator("h3").innerText();
      await cards
        .first()
        .getByRole("button", { name: new RegExp(names[captain]) })
        .click();
      await expect(modal).toBeHidden();
      await expect(page.locator(".destination h2").first()).toHaveText(title);
      await expect(page.locator(".armyTabs")).toContainText(names[captain]);
      await btn.click();
      await expect(cards.first()).toContainText("250 MP left");
      expect(errors).toEqual([]);
    },
  );
