import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { emptyBook, startWorld } from "../src/kingdom/world";
import { makeGear, makeTreasure } from "../src/game";

for (const width of [1366, 390])
  test(
    "Inspect and equip across a thousand captured items at " + width,
    async ({ page }) => {
      test.setTimeout(52000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      await page.addInitScript(() =>
        localStorage.setItem("oathbound.knightView", "Portrait"),
      );
      const book = emptyBook(),
        w = startWorld(0);
      w.day = 14;
      book.games[0] = w;
      const s = w.sides[0].save;
      s.gear = Array.from({ length: 1013 }, (_, i) => ({
        ...makeGear(5, 0, 1, 0),
        main: 3,
        plus: i === 613 ? 16 : 0,
      }));
      s.gear.push(makeTreasure("signet", 4));
      await seedWorld(page, book);
      const click = (name: string | RegExp) =>
        page
          .getByRole("button", { name, exact: typeof name === "string" })
          .first()
          .click();
      async function visit() {
        await click("Kingdoms");
        await click("Resume · Day 14");
        await click("Knights");
        await click("Gear");
      }
      await visit();
      const grid = page.locator(".stash button");
      await expect(grid).toHaveCount(20);
      await click("Next gear page");
      await expect(page.getByLabel("Gear page", { exact: true })).toHaveValue(
        "1",
      );
      await page.getByLabel("Gear page", { exact: true }).selectOption("50");
      await expect(grid).toHaveCount(14);
      await expect(
        page.getByRole("button", { name: "Next gear page" }),
      ).toBeDisabled();
      await grid.last().click();
      await expect(page.locator(".equipmentDetails")).toContainText(
        "Cinder Signet",
      );
      await click(/Ring II.*Empty/);
      await expect(page.locator(".gearCompare")).toContainText("Ring II");
      await click("Reset gear filters");
      const search = page.getByLabel("Search gear");
      await search.fill("helm");
      await expect(page.getByText("No matching gear")).toBeVisible();
      await click("Show all gear");
      await search.fill("speed boots");
      await page.getByLabel("Sort gear").selectOption("3");
      await page.getByLabel("Filter gear status").selectOption("spare");
      await page.getByRole("checkbox", { name: /Only Speed upgrades/ }).check();
      await expect(grid.first()).toHaveAttribute("aria-label", /Boots \+16/);
      const speed = page.locator(".attributes strong").nth(3);
      const before = Number(await speed.innerText());
      const change = Number(
        await grid.first().locator(".gearDelta").innerText(),
      );
      expect(change).toBeGreaterThan(0);
      await page.locator(".stashSearch").scrollIntoViewIfNeeded();
      await page.screenshot({
        path: ".cache/gearRanks" + width + ".jpg",
        quality: 94,
      });
      expect(
        await page
          .locator(".bag")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      await click(/^Equip · /);
      await expect(speed).toHaveText(String(before + change));
      await expect(page.getByText("No matching gear")).toBeVisible();
      await click("Show all gear");
      await page.getByLabel("Filter gear status").selectOption("worn");
      await expect(grid).toHaveCount(1);
      await expect(grid.first()).toHaveAttribute("aria-label", /Boots \+16/);
      await page.reload();
      await visit();
      await click(/^Boots · /);
      await expect(
        page.locator(".stash button[aria-pressed=true]"),
      ).toHaveAttribute("aria-label", /Boots \+16/);
      await expect(page.getByLabel("Gear page", { exact: true })).toHaveValue(
        "30",
      );
      expect(errors).toEqual([]);
    },
  );
