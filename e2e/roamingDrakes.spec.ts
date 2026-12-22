import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { emptyBook } from "../src/kingdom/world";
import { wings, sky, hunt } from "../src/kingdom/cinder";
import { xpAtLevel } from "../src/game";

for (const [i, wing] of wings.entries())
  test("Resume a roaming hunt · " + wing.name, async ({ page }) => {
    test.setTimeout(135000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const w = newCampaign(5, i ? "epic" : "grand", false, "Ember"),
      p = w.sides[0];
    p.position = sky(w, i).at;
    p.save.xp.fill(xpAtLevel(p.save, 15));
    expect(hunt(w, i)).toBe(true);
    const book = emptyBook();
    book.games[w.chapter] = w;
    book.last = w.chapter;
    w.seenScenes = [0, 1, 2];
    await page.setViewportSize(
      i ? { width: 1366, height: 840 } : { width: 390, height: 844 },
    );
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
    await expect(page.locator(".orderHeader h2")).toBeVisible({
      timeout: 35000,
    });
    await expect(page.locator(".enemy .fighter").first()).toContainText(
      wing.name,
    );
    await expect(
      page.getByRole("button", { name: "Move", exact: true }),
    ).toBeVisible();
    await page.getByRole("switch", { name: "Auto battle" }).click();
    await expect(page.locator(".prophecy")).toContainText("No safe hex", {
      timeout: 46000,
    });
    await page.screenshot({ path: ".cache/roaming" + wing.name + ".jpg" });
    await expect(page.locator(".result")).toContainText(wing.name, {
      timeout: 59000,
    });
    await expect(page.locator(".report")).toContainText(wing.name);
    await expect(page.locator(".report .face[data-dragon]")).toHaveAttribute(
      "title",
      wing.name,
    );
    await expect(page.locator(".report .face[data-dragon]")).toHaveAttribute(
      "data-dragon",
      i ? "black" : "red",
    );
    await page
      .getByRole("button", { name: "Return to map" })
      .click({ timeout: 8000 });
    await expect(
      page.locator(".atlasStage canvas[data-terrain=ready]"),
    ).toBeVisible({ timeout: 20000 });
    expect(errors).toEqual([]);
  });
