import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { startWorld, emptyBook } from "../src/kingdom/world";
for (const width of [1366, 390])
  test(
    "Red Lances recruitment, ceremony and reload at " + width,
    async ({ page }) => {
      test.setTimeout(52000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const w = startWorld(0, false, false, "hobgoblin"),
        book = emptyBook(),
        p = w.sides[0];
      p.castleTier = 3;
      p.built = [1];
      p.upgrades = { 1: 3 };
      p.society!.charge = 24;
      p.save.shards = 0;
      book.games[0] = w;
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      await page.emulateMedia({
        reducedMotion: width === 390 ? "reduce" : "no-preference",
      });
      await seedWorld(page, book);
      const button = (name: string | RegExp) =>
        page
          .getByRole("button", { name, exact: typeof name === "string" })
          .first();
      async function open() {
        for (const name of ["Kingdoms", "Resume · Day 1", "Summon"])
          await button(name).click({ timeout: 8000 });
        await button(/Faction order/).click({ timeout: 8000 });
      }
      await open();
      const panel = page.getByRole("dialog", { name: "Faction order" });
      await button(/III · Legendary/).click();
      await button("Preview Caladren").click();
      await expect(panel).toContainText("Caladren");
      await button("Preview Rhaz").click();
      await expect(panel).toContainText("Rhaz");
      await page.waitForTimeout(700);
      await page.screenshot({
        path: ".cache/order" + width + ".jpg",
        quality: 94,
      });
      expect(
        await panel.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth + 1 &&
            el.scrollHeight <= el.clientHeight + 1,
        ),
      ).toBe(true);
      await button(/Recruit Rhaz/).click();
      if (width !== 390) {
        await expect(page.locator(".skipRite")).toBeVisible({ timeout: 9000 });
        await page.locator(".skipRite").click();
      }
      await expect(page.locator(".swornKnight")).toContainText("Rhaz");
      await page.waitForTimeout(500);
      await page.reload();
      await open();
      await expect(panel).toContainText("6 glory");
      await button(/III · Legendary/).click();
      await expect(panel).toContainText("Rhaz answered the call");
      await button(/II · Epic/).click();
      await expect(button(/Random ·/)).toBeDisabled();
      await button(/I · Rare/).click();
      await button(/Random ·/).click();
      if (width !== 390)
        await page.locator(".skipRite").click({ timeout: 6000 });
      await expect(page.locator(".swornKnight")).toContainText(/Ghor|Eirwen/);
      expect(errors).toEqual([]);
    },
  );
