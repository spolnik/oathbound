import { test, expect } from "@playwright/test";
import { emptyBook, startWorld } from "../src/kingdom/world";
import { seedWorld } from "./seedKingdom";
for (const width of [390, 1366])
  test(
    "Grand construction remembers the paid crew at " + width,
    async ({ page }) => {
      test.setTimeout(60000);
      const book = emptyBook(),
        w = startWorld(0, false, false, undefined, "River", 2, true);
      book.games[0] = w;
      w.sides[0].work = { id: 1, ready: 4 };
      w.sides[0].save.gold = 400;
      await page.setViewportSize({ width, height: 844 });
      await seedWorld(page, book);
      const enter = async () => {
        for (const name of ["Kingdoms", "Resume · Day 1", "Castle"])
          await page
            .getByRole("button", { name, exact: true })
            .first()
            .click({ timeout: 8000 });
      };
      await enter();
      const guild = page.getByRole("region", { name: "Builders’ guild" });
      await expect(guild).toContainText("1 crew available");
      await guild.scrollIntoViewIfNeeded();
      expect(
        await guild.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await guild.screenshot({ path: ".cache/builders-" + width + ".png" });
      const hire = page.getByRole("button", {
        name: /Hire builders.*130 gold/,
      });
      await hire.click();
      await expect(guild).toContainText("0 crews available");
      await expect(hire).toHaveCount(0);
      await page.waitForTimeout(600);
      await page.reload();
      await enter();
      await expect(guild).toContainText("0 crews available");
    },
  );
