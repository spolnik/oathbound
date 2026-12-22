import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { emptyBook } from "../src/kingdom/world";
import { castleTown } from "../src/kingdom/citadels";
import { xpAtLevel } from "../src/game";

test("Grand siege orders unlock a town and return to the campaign", async ({
  page,
}) => {
  test.setTimeout(115000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const w = newCampaign(0, "grand", false, "Ember");
  const { save } = w.sides[0];
  for (const id of save.team) save.xp[id] = xpAtLevel(save, 45);
  const at = w.map.findIndex((_, i) => castleTown(0, i));
  w.map[at].owner = null;
  w.pending = { type: "neutral", attacker: 0, at };
  const book = emptyBook();
  book.games[0] = w;
  book.last = 0;
  await seedWorld(page, book);
  await page.evaluate(() => {
    localStorage.setItem("oathbound.autoBattle", "off");
    localStorage.setItem("oathbound.battleSpeed", "4");
  });
  const resume = async () => {
    await page.reload();
    await page
      .getByRole("button", { name: /^Continue ·/ })
      .first()
      .click();
  };
  await resume();
  await expect(page.locator('canvas[data-gate="closed"]')).toBeVisible({
    timeout: 30000,
  });
  await page.locator(".crewOrder").click();
  await expect(page.locator('canvas[data-gate="open"]')).toBeVisible();
  await page.getByRole("switch", { name: "Auto battle" }).click();
  await expect(page.locator(".result")).toContainText("Victory", {
    timeout: 55000,
  });
  await page.getByRole("button", { name: "Return to map" }).click();
  await resume();
  await expect(
    page.locator(".atlasStage canvas[data-terrain=ready]"),
  ).toBeVisible({ timeout: 20000 });
  expect(errors).toEqual([]);
});
