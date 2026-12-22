import { test, expect } from "@playwright/test";
for (const width of [1440, 390])
  test(
    "Awakened Ashes and two spectral strikes · " + width,
    async ({ page }) => {
      test.setTimeout(155000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      const mobile = width === 390;
      await page.setViewportSize({ width, height: mobile ? 844 : 900 });
      await page.addInitScript(
        (speed) => localStorage.setItem("oathbound.battleSpeed", speed),
        mobile ? "4" : "1",
      );
      await page.goto("/#ashes");
      await page.waitForLoadState("networkidle");
      const shot = (name: string) =>
        page.screenshot({ path: ".cache/ashes" + name + width + ".jpg" });
      await shot("Trial");
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      await page.getByRole("button", { name: "Light the pyre" }).click();
      await expect(page.locator(".orderHeader h2")).toHaveText("Flamus", {
        timeout: 30000,
      });
      await shot("Start");
      await page.getByRole("switch", { name: "Auto battle" }).click();
      await page.waitForFunction(
        () => !!document.querySelector("canvas[data-pyre='1']"),
        undefined,
        { timeout: 30000 },
      );
      if (!mobile) {
        await page.waitForTimeout(330);
        await shot("Fire");
      }
      await page.waitForFunction(
        () => !!document.querySelector("canvas[data-pyre=guard]"),
        undefined,
        { timeout: 30000 },
      );
      await page.waitForTimeout(mobile ? 92 : 650);
      await shot("Guard");
      if (!mobile) {
        await page.getByTitle("Battle speed").click();
        await page.getByTitle("Battle speed").click();
      }
      await expect(
        page.getByRole("button", { name: "Fight again" }),
      ).toBeVisible({ timeout: 90000 });
      await expect(page.locator(".vaultInner")).toContainText(
        "2 Guard strikes",
      );
      await shot("End");
      expect(errors).toEqual([]);
    },
  );

test("the suggested move works in portrait view, showing all five rubies", async ({
  page,
}) => {
  test.setTimeout(65000);
  await page.goto("/#ashes");
  await page.getByRole("button", { name: "Light the pyre" }).click();
  await page
    .getByRole("button", { name: "Portraits", exact: true })
    .click({ timeout: 30000 });
  const meter = page.getByRole("meter", { name: /Flamus · King's Guard/ });
  await expect(meter).toHaveAttribute("aria-valuenow", "0");
  const move = page.getByRole("button", { name: "Move", exact: true });
  if ((await move.getAttribute("aria-pressed")) !== "true") await move.click();
  await page.getByRole("button", { name: /^Move to B4/ }).click();
  await page.getByRole("button", { name: /^Phoenix volley/ }).click();
  await page
    .getByRole("button", { name: /^Target (Outlaw|Raider|Blackguard)/ })
    .first()
    .click();
  await expect(meter).toHaveAttribute("aria-valuenow", "5", { timeout: 20000 });
  await expect(page.locator(".orderHeader h2")).toHaveText("Aldric", {
    timeout: 12000,
  });
  await expect(meter).toHaveAttribute("aria-valuenow", "0");
});
