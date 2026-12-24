import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { emptyBook, startWorld } from "../src/kingdom/world";
import { injure } from "../src/kingdom/injuries";
import { recordRetreat } from "../src/kingdom/rally";

for (const width of [390, 1366]) {
  test("Last stand reserve decision at " + width, async ({ page }) => {
    const book = emptyBook(),
      w = startWorld(0, false, false, undefined, "River", 2, true),
      p = w.sides[0];
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    w.day = 24;
    w.pending = {
      type: "last",
      attacker: 1,
      at: 18,
      breach: { health: [1, 1, 0.4, 0.7] },
    };
    for (const id of p.save.team) injure(p, id, w.day, true, false);
    p.save.gold = width === 390 ? 359 : 360;
    p.save.ore = 16;
    book.games[0] = w;
    await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
    await seedWorld(page, book);
    await page.getByRole("button", { name: "Kingdoms", exact: true }).click();
    await page.getByRole("button", { name: "Resume · Day 24" }).click();
    const panel = page.getByRole("dialog", { name: "Last stand" });
    await expect(panel).toBeVisible();
    await expect(panel.locator(".face")).toHaveCount(4);
    const call = panel.getByRole("button", { name: /Call reserves/ });
    await expect(call).toContainText("360 gold · 16 ore");
    expect(
      await panel.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThan(2);
    await page.screenshot({ path: ".cache/stand-" + width + ".jpg" });
    if (width === 390) {
      await expect(call).toBeDisabled();
      await panel
        .getByRole("button", { name: "Defend without spending" })
        .click();
    } else await call.click();
    await expect(panel).toHaveCount(0);
    await expect(page.locator(".battleBar").first()).toBeVisible({
      timeout: 15000,
    });
    expect(errors).toEqual([]);
  });
  test("One item per knight at " + width, async ({ page }) => {
    const book = emptyBook(),
      w = startWorld(0, false, false, undefined, "River", 2, true),
      p = w.sides[0];
    w.day = 24;
    p.save.gold = 800;
    p.save.ore = 48;
    p.save.gear = [];
    recordRetreat(w, 0);
    book.games[0] = w;
    await page.setViewportSize({ width, height: 844 });
    await seedWorld(page, book);
    await page.getByRole("button", { name: "Kingdoms", exact: true }).click();
    await page.getByRole("button", { name: "Resume · Day 24" }).click();
    await page.getByRole("button", { name: /Rearm Company I/ }).click();
    const dialog = page.getByRole("dialog", { name: "Rearm Company I" });
    await dialog.getByRole("button", { name: /One per knight/ }).click();
    await expect(dialog.locator(".gearArt")).toHaveCount(4);
    await page.screenshot({ path: ".cache/one-" + width + ".jpg" });
    await dialog.getByRole("button", { name: /Forge & equip/ }).click();
    await expect(
      page.getByText("Company I rearmed", { exact: true }),
    ).toBeVisible();
  });
}
