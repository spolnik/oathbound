import { test, expect } from "@playwright/test";
import { rollAffixes } from "../src/affixes";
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

for (const width of [1366, 390])
  test(
    "Search a long forge list and cancel without changing the sacrifice at " +
      width,
    async ({ page }) => {
      test.setTimeout(50000);
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      await page.addInitScript(() =>
        localStorage.setItem("oathbound.knightView", "Portrait"),
      );
      const book = emptyBook(),
        w = startWorld(0);
      w.day = 14;
      book.games[0] = w;
      const s = w.sides[0].save;
      s.runeBook = ["wind"];
      s.gold = 5000;
      s.ore = 100;
      const helm = { ...makeGear(0, 0, 6, 0), rank: 4, main: 0 };
      rollAffixes(helm, () => 0);
      s.gear = [
        helm,
        ...Array.from({ length: 99 }, (_, i) => {
          const donor = {
            ...makeGear(1, i === 98 ? 2 : 1, 6, 0),
            rank: 4,
            main: 0,
          };
          rollAffixes(donor, () => 0);
          donor.affixes![0].tier = 1;
          donor.subs[0] = [7, 6];
          return donor;
        }),
      ];
      await seedWorld(page, book);
      const click = (name: string | RegExp) =>
        page
          .getByRole("button", { name, exact: typeof name === "string" })
          .first()
          .click();
      await click("Kingdoms");
      await click("Resume · Day 14");
      await click("Knights");
      await click("Gear");
      await click("Forge");
      await click("Rework & dismantle");
      const picker = page.locator(".forgePicker");
      const find = picker.getByLabel("Find workshop gear");
      const rows = picker.locator(".forgeChoices button");
      await click(/^Workshop item/);
      await expect(rows).toHaveCount(20);
      await find.fill("#1");
      await expect(rows).toHaveCount(1);
      await expect(rows.first()).toContainText("Resistance +6");
      await rows.first().click();
      await expect(page.locator(".reforgeTarget .item")).toContainText(
        "Vitality",
      );
      await click(/^Workshop item/);
      await find.fill("helm");
      await rows.first().click();
      await click(/^Donor item/);
      await find.fill("vitality");
      await rows.first().click();
      await expect(page.locator(".affixWarning")).toContainText("Vitality");
      await click("Polish, fuse & corrupt");
      await click("Fusion");
      await click(/^Legendary to sacrifice/);
      await find.fill("vitality");
      await rows.first().click();
      const warning = page
        .locator(".bloodMark")
        .filter({ hasText: "Destroys" });
      await expect(warning).toContainText("Vitality");
      await click(/^Legendary to sacrifice/);
      await find.fill("marauder");
      await expect(rows).toHaveCount(20);
      await page.screenshot({
        path: ".cache/forgeList" + width + ".jpg",
        quality: 94,
      });
      expect(
        await picker.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      await click("Close item search");
      await click(/^Legendary to sacrifice/);
      await page.keyboard.press("Escape");
      await expect(picker).toHaveCount(0);
      await expect(warning).toContainText("Vitality");
      await click("Runes");
      await click(/^Gale item/);
      await find.fill("vitality");
      await rows.first().click();
      await expect(
        page.locator(".runeSocket").first().locator(".gearPickerOpen"),
      ).toContainText("Vitality");
      expect(errors).toEqual([]);
    },
  );
