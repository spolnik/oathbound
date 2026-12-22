import { test, expect } from "@playwright/test";
for (const width of [1440, 390])
  test("Stormford · " + width, async ({ page }) => {
    test.setTimeout(110000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    const button = (name: RegExp) => page.getByRole("button", { name });
    const shot = (name: string) =>
      page.screenshot({ path: ".cache/ford" + name + width + ".jpg" });
    await page.goto("/#ford");
    await page.waitForLoadState("networkidle");
    await shot("Intro");
    await button(/^Cross the ford$/).click();
    await button(/^Move$/).click({ timeout: 26000 });
    const rune = button(/^Move to B3 .*Storm rune/);
    await expect(rune).toBeVisible();
    await shot("Move");
    await rune.click();
    await expect(page.locator(".reactionHint")).toHaveText("Storm chain", {
      timeout: 12000,
    });
    const quick = button(/^Quick shot/);
    await quick.focus();
    await page.keyboard.down("Space");
    await expect(page.getByRole("tooltip")).toContainText("45% of ATK");
    await expect(page.getByRole("tooltip")).toHaveCSS("opacity", "1");
    await shot("Read");
    await page.keyboard.up("Space");
    await button(/^Target Osric/).click();
    await expect(page.locator("canvas[data-reaction~=storm]")).toBeVisible();
    await shot("Bolt");
    await expect(page.locator(".reactionHint")).toHaveText("Venom flare", {
      timeout: 10000,
    });
    await button(/^Target Osric/).click();
    await expect(page.locator("canvas[data-reaction~=venom]")).toBeVisible();
    await shot("Flare");
    await button(/^Brace$/).click({ timeout: 18000 });
    await button(/^Move to E6 /).click();
    await expect(page.locator(".reactionHint")).toHaveText("Shatter", {
      timeout: 9000,
    });
    await button(/^Target Corvin/).click();
    await expect(page.locator("canvas[data-reaction~=ice]")).toBeVisible();
    await shot("Ice");
    await button(/^Leave trial$/).click();
    expect(errors).toEqual([]);
  });
