import { test, expect } from "@playwright/test";
for (const width of [390, 1366])
  test("Linked runes from smithy to Ashwing at " + width, async ({ page }) => {
    test.setTimeout(135000);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.setViewportSize({ width, height: width === 390 ? 844 : 850 });
    await page.addInitScript(() =>
      localStorage.setItem("oathbound.battleSpeed", "4"),
    );
    await page.goto("/#runes");
    const button = (name: string | RegExp) =>
      page.getByRole("button", { name, exact: typeof name === "string" });
    const shot = async (name: string) => {
      await page.waitForTimeout(460);
      await page.screenshot({ path: ".cache/links" + name + width + ".jpg" });
    };
    await expect(page.locator(".fullKnight canvas")).toHaveAttribute(
      "data-model",
      "blender",
      { timeout: 18000 },
    );
    await button("Dragonfire").click();
    await button(/^Carve link/).click();
    await expect(page.locator(".runeWorn")).toContainText(
      "Aldric · Dragonfire",
    );
    await button("Winterhold").click();
    await button(/^Carve link/).click();
    await expect(page.locator(".runeWorn")).toContainText(
      "Dragonfire · Winterhold",
    );
    await expect(page.locator(".trialWallet")).toContainText(
      "88 ore · 4640 gold",
    );
    await page.locator(".runeBench").scrollIntoViewIfNeeded();
    await shot("Forge");
    expect(
      await page
        .locator("main")
        .evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThan(2);
    await button("Test against Ashwing").click();
    await expect(page.locator(".orderHeader h2")).toBeVisible({
      timeout: 20000,
    });
    await button("Battle effects").click();
    await expect(page.locator(".battleEffects")).toContainText("Winterhold");
    await expect(page.locator(".battleEffects")).toContainText("Dragonfire");
    await shot("Effects");
    await button("Close effects").click();
    if (width === 390) await button("Back to forge").click();
    else {
      await page.getByRole("switch", { name: "Auto battle" }).click();
      await expect(page.locator(".smithControls")).toContainText("No rewards", {
        timeout: 100000,
      });
    }
    await expect(page.locator(".runeWorn")).toContainText(
      "Dragonfire · Winterhold",
    );
    await button("Main menu").click();
    await expect(button("New game")).toBeVisible();
    await expect(button("Continue")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
