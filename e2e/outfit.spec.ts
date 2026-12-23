import { test, expect } from "@playwright/test";
import { applyOutfit, freeOrders } from "../src/kingdom/outfit";
import { seedWorld } from "./seedKingdom";
import { emptyBook, startWorld } from "../src/kingdom/world";
import { makeGear, xpAtLevel } from "../src/game";

for (const width of [1366, 390])
  test(
    "Preview the active company, opt into one rune and reload at " + width,
    async ({ page }) => {
      test.setTimeout(52000);
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const book = emptyBook(),
        w = startWorld(0);
      book.games[0] = w;
      const save = w.sides[0].save;
      save.gold = 1100;
      save.ore = 12;
      save.runeBook = ["wind", "ember"];
      save.gear = [];
      for (const id of save.team) {
        save.xp[id] = xpAtLevel(save, 10);
        for (const slot of [0, 1, 2, 4, 5])
          save.gear.push(makeGear(slot, 1, 3, 2));
      }
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      await seedWorld(page, book);
      const click = (name: string | RegExp) =>
        page
          .getByRole("button", { name, exact: typeof name === "string" })
          .first()
          .click({ timeout: 8000 });
      const resume = async () => {
        await click("Kingdoms");
        await click("Resume · Day 1");
      };
      await resume();
      const open = page.getByRole("button", { name: /Prepare company/ });
      await expect(open).toContainText("0/40");
      await open.click();
      const dialog = page.getByRole("dialog", { name: "Prepare company" });
      await expect(dialog.locator("article")).toHaveCount(4);
      await expect(dialog.locator(".outfitGear .item")).toHaveCount(20);
      await expect(dialog).toContainText("Garnet");
      expect(
        await dialog
          .locator(".outfitBody")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      await page.waitForTimeout(320);
      await page.screenshot({
        path: ".cache/prepare" + width + ".jpg",
        quality: 95,
      });
      await dialog.locator(".outfitGear button").first().click();
      await expect(dialog.locator(".outfitDetail")).toHaveCount(1);
      await click("Include Aldric");
      await expect(dialog).toContainText("Keeping current build");
      await click("Include Aldric");
      await click("Spare gear");
      await expect(dialog.locator(".outfitGear")).toHaveCount(0);
      await click("Skill gems");
      await expect(dialog).not.toContainText("Garnet");
      await click("Specializations");
      await expect(
        dialog.getByRole("button", { name: "Apply for free" }),
      ).toBeDisabled();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(open).toContainText("0/40");
      await open.click();
      const select = dialog.getByLabel("Optional rune link");
      await select.selectOption({ index: 1 });
      await expect(dialog).toContainText("Start battle with Speed up");
      await click("Apply · 180 gold · 6 ore");
      await expect(open).toContainText("20/40");
      await page.reload();
      await resume();
      await expect(open).toContainText("20/40");
      await open.click();
      await expect(dialog.locator(".outfitEffect")).toHaveCount(0);
      await expect(
        dialog.getByRole("button", { name: "Apply for free" }),
      ).toBeDisabled();
      await select.selectOption({ index: 1 });
      await expect(dialog).toContainText("920 gold · 6 ore");
      await click("Close preparation");
      expect(errors).toEqual([]);
    },
  );
test("Use free field orders on the 3D practice map", async ({ page }) => {
  await page.goto("/#wonders");
  await page.getByRole("button", { name: "Challenge the court" }).click();
  const map = page.locator(".valleyWindow canvas[data-valley=ready]");
  await map.waitFor();
  const prepare = page.getByRole("button", { name: /Prepare company/ });
  await prepare.click();
  await page.getByRole("button", { name: "Apply for free" }).click();
  await map.waitFor();
  await prepare.click();
  await expect(
    page.getByRole("button", { name: "Apply for free" }),
  ).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(page.locator(".wonderClock")).toContainText("7d left");
});

test("Scouting compares a visible rival with the active company after fitting", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  const at = w.road!.seats[0];
  w.sides[0].position = w.map[at].links[0];
  w.map[w.sides[0].position].owner = 0;
  w.sides[1].position = at;
  expect(applyOutfit(w.sides[1].save, freeOrders)).toBe(true);
  book.games[0] = w;
  await seedWorld(page, book);
  for (const name of ["Kingdoms", "Resume · Day 1"])
    await page.getByRole("button", { name, exact: true }).first().click();
  await page.locator('.mapPlace[data-site="' + at + '"]').press("Enter");
  const rows = page
    .getByRole("table", { name: "Company builds" })
    .locator("tbody tr");
  await expect(rows.first().locator("td")).toHaveText(["0", "0", "0"]);
  await expect(rows.last().locator("td")).toHaveText(["4", "3", "0"]);
  await page.getByRole("button", { name: /Prepare company/ }).click();
  await page.getByRole("button", { name: "Apply for free" }).click();
  await expect(rows.first().locator("td")).toHaveText(["4", "3", "0"]);
});

for (const width of [1366, 390])
  test(
    "Faction forge previews a matched set and confirms one charge at " + width,
    async ({ page }) => {
      const w = startWorld(0, false, false, "goblin"),
        book = emptyBook();
      book.games[0] = w;
      const s = w.sides[0].save;
      s.gold = 500;
      s.ore = 24;
      await page.setViewportSize({ width, height: 844 });
      await seedWorld(page, book);
      const click = async (name: string) =>
        page.getByRole("button", { name, exact: true }).first().click();
      const open = page.getByRole("button", { name: /Prepare company/ });
      const resume = async () => {
        await click("Kingdoms");
        await click("Resume · Day 1");
      };
      await resume();
      await open.click();
      const dialog = page.getByRole("dialog", { name: "Prepare company" });
      const forge = dialog.getByRole("region", { name: "Faction forge" });
      const input = dialog.getByLabel("Faction forge order");
      await click("Faction forge");
      await expect(input).toBeFocused();
      await expect(forge).toContainText("Inferno");
      await expect(forge).toContainText("Burn");
      await input.selectOption({ index: 2 });
      await expect(forge).toContainText("Aldric · Chestplate + Helm");
      await expect(forge).toContainText("Completes a pair");
      await expect(
        dialog.getByRole("button", { name: "Apply · 400 gold · 24 ore" }),
      ).toBeEnabled();
      await forge.scrollIntoViewIfNeeded();
      expect(
        await dialog
          .locator(".outfitBody")
          .evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(1);
      await page.screenshot({ path: ".cache/faction-forge-" + width + ".jpg" });
      await page.keyboard.press("Escape");
      await expect(open).toContainText("0/40");
      await open.click();
      await expect(input).toHaveValue("");
      await input.selectOption({ index: 2 });
      await click("Apply · 400 gold · 24 ore");
      await expect(open).toContainText("2/40");
      await page.reload();
      await resume();
      await expect(open).toContainText("2/40");
      await open.click();
      await input.selectOption({ index: 1 });
      await expect(dialog).toContainText("100 gold · 0 ore");
      await expect(
        dialog.getByRole("button", { name: "Apply · 200 gold · 12 ore" }),
      ).toBeDisabled();
    },
  );
