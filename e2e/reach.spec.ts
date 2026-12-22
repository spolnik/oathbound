import { test, expect } from "@playwright/test";

for (const width of [1440, 390])
  test(
    "direct model targeting, even in Move mode · " + width,
    async ({ page }) => {
      test.setTimeout(80000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.goto("/#ford");
      await page.getByRole("button", { name: "Cross the ford" }).click();
      await page
        .getByRole("button", { name: "Move", exact: true })
        .click({ timeout: 30000 });
      const actor = page.locator(".orderHeader h2"),
        bars = page.locator(".unitHud");
      await expect(actor).toHaveText("Rowan");
      await expect(page.locator(".rangeLabel")).toHaveText(/5 hexes/);
      const color = async (selector: string) =>
        page
          .locator(selector + " .hpFill")
          .first()
          .evaluate((x) => getComputedStyle(x).backgroundImage);
      expect(await color(".unitHud.hostile")).toBe(
        await color(".enemy .fighter"),
      );
      expect(await color(".unitHud.hostile")).not.toBe(
        await color(".unitHud.ally"),
      );
      const tap = async (i: number) => {
        const rect = (await bars.nth(i).boundingBox())!;
        const x = rect.x + rect.width / 2,
          y = rect.y + (width === 390 ? 40 : 65);
        expect(
          await page.evaluate(
            ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
            { x, y },
          ),
        ).toBe("CANVAS");
        if (width === 390) {
          const client = await page.context().newCDPSession(page);
          await client.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [{ x, y }],
          });
          await page.waitForTimeout(380);
          await client.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
          await client.detach();
        } else {
          await page.mouse.move(x, y);
          await page.mouse.down();
          await page.waitForTimeout(380);
          await page.mouse.up();
          await page.mouse.move(0, 0);
        }
      };
      await tap(6);
      await expect(page.locator(".aimGroup")).toContainText("6 away");
      await expect(page.locator(".aimHint")).toContainText("gold star");
      await expect(
        page.locator(".enemy [data-pinned=true]"),
      ).toHaveAccessibleName("Inspect Corvin");
      await expect(
        page.locator(".hexMount [data-reach=true]").first(),
      ).toBeVisible();
      await page.screenshot({ path: ".cache/range" + width + ".jpg" });
      await tap(4);
      await expect(actor).toHaveText("Flamus", { timeout: 15000 });
      expect(errors).toEqual([]);
    },
  );
