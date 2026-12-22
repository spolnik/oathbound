import { test, expect } from "@playwright/test";
for (const width of [390, 1366])
  test(
    "Practice the royal forge without saving at " + width,
    async ({ page }) => {
      test.setTimeout(50000);
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      await page.setViewportSize({ width, height: width === 390 ? 844 : 850 });
      if (width === 390) await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/#forge");
      const button = (name: string | RegExp) =>
        page.getByRole("button", { name, exact: typeof name === "string" });
      const canvas = page.locator(".fullKnight canvas");
      await expect(canvas).toHaveAttribute("data-model", "blender", {
        timeout: 15000,
      });
      await expect(canvas).toHaveAttribute("data-gear", "0,1,2,6");
      async function capture(name: string) {
        await page.waitForTimeout(650);
        await page.screenshot({ path: ".cache/royal" + name + width + ".jpg" });
        expect(
          await page
            .locator("main")
            .evaluate((el) => el.scrollWidth - el.clientWidth),
        ).toBeLessThan(2);
      }
      await capture("Stock");
      await button(/^Polish ·/).click();
      await expect(page.locator(".trialWallet")).toContainText(
        "97 ore · 4900 gold",
      );
      await button("Fusion").click();
      await page
        .getByLabel("Legendary to sacrifice")
        .selectOption({ index: 2 });
      await button(/^Fuse legendaries/).click();
      await button("Cancel").click();
      await expect(page.locator(".trialWallet")).toContainText(
        "97 ore · 4900 gold",
      );
      await button(/^Fuse legendaries/).click();
      await button(/^Confirm sacrifice/).click();
      await expect(canvas).toHaveAttribute("data-gear", "0,1,6");
      await expect(page.locator(".oldGold")).toContainText(
        "Crown of the Watch",
      );
      await button("Corrupt").click();
      await button("Gale").click();
      await expect(page.locator(".fateList")).toContainText("+8% Speed");
      await button(/^Corrupt item/).click();
      await button("Iron").click();
      await expect(button(/^Confirm corruption/)).toHaveCount(0);
      await expect(page.locator(".fateList")).toContainText("+14% DEF");
      await button(/^Corrupt item/).click();
      await button(/^Confirm corruption/).scrollIntoViewIfNeeded();
      await capture("Risk");
      await button(/^Confirm corruption/).click();
      await expect(page.locator(".trialWallet")).toContainText(
        "67 ore · 3800 gold",
      );
      await expect(page.locator(".fateReveal")).toContainText("Corrupted");
      await expect(canvas).toHaveAttribute("data-model", "blender");
      await capture("Sealed");
      if (width > 800) {
        await canvas.dblclick();
        for (let i = 0; i < 4; i++) {
          await page.waitForTimeout(300);
          await canvas.screenshot({ path: ".cache/royalTurn" + i + ".jpg" });
          for (let j = 0; j < (i % 3 === 0 ? 6 : 7); j++)
            await canvas.press("ArrowRight");
        }
      }
      await button("Reset gear").click();
      await expect(page.locator(".trialWallet")).toContainText(
        "100 ore · 5000 gold",
      );
      await expect(canvas).toHaveAttribute("data-gear", "0,1,2,6");
      await button("Main menu").click();
      await expect(button("New game")).toBeVisible();
      await expect(button("Continue")).toHaveCount(0);
      await button("Try forging").click();
      await expect(page.locator(".trialWallet")).toContainText(
        "100 ore · 5000 gold",
      );
      expect(errors).toEqual([]);
    },
  );
