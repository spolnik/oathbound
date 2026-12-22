import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { boardFor } from "../src/kingdom/land";
import { emptyBook } from "../src/kingdom/world";
import { landmarks } from "../src/kingdom/renown";
import { xpAtLevel } from "../src/game";
for (const venue of [-1, 0, 1, 7])
  test("Grand hex combat at landmark " + venue, async ({ page }) => {
    test.setTimeout(95000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const w = newCampaign(0, "grand", false, "Ember"),
      lord = w.sides[0];
    for (const id of lord.save.team)
      lord.save.xp[id] = xpAtLevel(lord.save, 45);
    const at =
      venue === -1
        ? [...boardFor(w).extras].find(([, v]) => v.kind === "P")![0]
        : landmarks(0)[venue];
    w.pending = {
      type: "neutral",
      attacker: 0,
      at,
      ...(venue === -1
        ? {}
        : { trial: { venue, step: venue === 1 ? 100 : 1 } }),
    };
    const book = emptyBook();
    book.games[0] = w;
    book.last = 0;
    await seedWorld(page, book);
    await page.evaluate(() => {
      localStorage.setItem("oathbound.autoBattle", "off");
      localStorage.setItem("oathbound.battleSpeed", "4");
    });
    await page.reload();
    await page
      .getByRole("button", { name: /^Continue ·/ })
      .first()
      .click();
    const move = page.getByRole("button", { name: "Move", exact: true });
    await expect(move).toBeVisible({ timeout: 26000 });
    if ((await move.getAttribute("aria-pressed")) !== "true")
      await move.click();
    await expect(page.locator(".hexMount")).toBeAttached();
    if (venue === -1)
      await expect(
        page.locator(".hexTarget[data-storm=true]").first(),
      ).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: ".cache/fieldCampaign" + venue + ".jpg" });
    await page.getByRole("switch", { name: "Auto battle" }).click();
    await expect(page.locator(".result")).toContainText("Victory", {
      timeout: 48000,
    });
    await page.getByRole("button", { name: "Return to map" }).click();
    await page.reload();
    await page
      .getByRole("button", { name: /^Continue ·/ })
      .first()
      .click();
    await expect(
      page.locator(".atlasStage canvas[data-terrain=ready]"),
    ).toBeVisible({ timeout: 20000 });
    expect(errors).toEqual([]);
  });
