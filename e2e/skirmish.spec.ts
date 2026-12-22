import { test, expect } from "@playwright/test";
for (const width of [1440, 390])
  test("Field duel · " + width, async ({ page }) => {
    test.setTimeout(150000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto("/#skirmish");
    await page.getByRole("button", { name: "Start duel" }).click();
    const move = page.getByRole("button", { name: "Move", exact: true });
    await expect(move).toBeVisible({ timeout: 26000 });
    if ((await move.getAttribute("aria-pressed")) !== "true")
      await move.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: ".cache/field" + width + ".jpg" });
    await page
      .getByRole("button", { name: /Move to .*In reach/ })
      .first()
      .click();
    await expect(
      page.getByRole("button", { name: "Moved", exact: true }),
    ).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: ".cache/fieldMoved" + width + ".jpg" });
    if (width === 1440) {
      const medal = page.getByRole("button", { name: /^Piercing shot/ });
      await medal.hover();
      await expect(
        page.getByRole("tooltip").getByRole("img").first(),
      ).toBeVisible();
      await expect(
        page.getByRole("tooltip").getByRole("img").first(),
      ).toHaveCSS("background-image", /knights\.webp/);
      await page.screenshot({ path: ".cache/fieldTargets.jpg" });
      await page.mouse.move(0, 0);
      await expect(page.getByRole("tooltip")).toHaveCount(0);
      const speed = page.getByTitle("Battle speed");
      await speed.click();
      await speed.click();
      await page.getByRole("button", { name: /Overwatch|Brace/ }).click();
      await page.getByRole("switch", { name: "Auto battle" }).click();
      await expect(
        page.getByRole("button", { name: "Fight again" }),
      ).toBeVisible({ timeout: 109000 });
      await page.screenshot({ path: ".cache/duelResult.jpg" });
    }
    expect(errors).toEqual([]);
  });
