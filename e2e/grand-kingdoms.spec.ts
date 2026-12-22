import { test, expect } from "@playwright/test";

for (const [size, width, chapter] of [
  ["grand", 1440, 0],
  ["epic", 390, 2],
] as const) {
  test(
    "Grand Kingdoms · " + size + " campaign and reputation at " + width,
    async ({ page }) => {
      test.setTimeout(60000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      const click = async (name: string | RegExp) =>
        page
          .getByRole("button", { name, exact: typeof name === "string" })
          .click();
      await page.goto("/");
      await click("Kingdoms");
      await page.locator(".paintedRealms button").nth(chapter).click();
      await expect(page.getByLabel("Campaign size")).toHaveValue("grand");
      await page.getByLabel("Campaign size").selectOption(size);
      await expect(page.locator(".bannerOptions")).toContainText(
        size === "grand" ? "Four kingdoms" : "Six kingdoms",
      );
      if (process.env.REVIEW)
        await page.screenshot({
          path: ".cache/choose-" + size + ".jpg",
          fullPage: true,
        });
      await click("Begin campaign");
      await click("Skip story");
      await expect(
        page.locator(".atlasStage canvas[data-terrain=ready]"),
      ).toBeVisible({ timeout: 20000 });
      await expect(page.locator(".warBeacon")).toHaveCount(9);
      await expect(page.locator(".warFrontier")).toHaveCount(4);
      if (process.env.REVIEW)
        await page.screenshot({ path: ".cache/start-" + size + ".jpg" });
      await click(/Reputation ·/);
      const modal = page.getByRole("dialog", { name: "Wars of Renown" });
      await modal.getByRole("button", { name: /Spiral Tower/ }).click();
      await click(/Find on map/);
      await expect(page.locator(".warBeacon[aria-pressed=true]")).toContainText(
        "Spiral Tower",
      );
      await page.reload();
      await click(/^Continue ·/);
      await expect(page.locator(".rnEntry")).toContainText("0 / 500");
      expect(errors).toEqual([]);
    },
  );
}

for (const width of [1366, 390]) {
  test("Epic river victory survives a reload at " + width, async ({ page }) => {
    test.setTimeout(60000);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
    const click = (name: string | RegExp) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .click();
    await page.goto("/");
    await click("Kingdoms");
    await expect(page.locator(".epicChoice")).toHaveCount(0);
    await page.getByLabel("Campaign size").selectOption("epic");
    await expect(
      page.getByRole("button", { name: "Frontier keeps" }),
    ).toHaveAttribute("aria-pressed", "true");
    await click("River wonder");
    const options = page.locator(".bannerOptions");
    await expect(options).toContainText("seven dawns");
    await expect(options).toContainText("day 57");
    expect(
      await options.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    if (process.env.REVIEW)
      await page.screenshot({ path: ".cache/choose-river-" + width + ".jpg" });
    await click("Begin campaign");
    await click("Skip story");
    await expect(
      page.locator(".atlasStage canvas[data-terrain=ready]"),
    ).toBeVisible({ timeout: 20000 });
    await click("Explore in 3D");
    const canvas = page.locator(".valleyWindow canvas[data-valley=ready]");
    await expect(canvas).toBeVisible({ timeout: 20000 });
    await canvas.evaluate((el) => el.setAttribute("data-probe", "original"));
    await click("Realm");
    await expect(page.locator(".wonderPanel")).toContainText("River estate");
    await expect(canvas).toBeHidden();
    await click(/Diplomacy · 6/);
    await expect(page.locator(".embassies .keepTerms")).toHaveCount(4);
    await click("Back to map");
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveAttribute("data-probe", "original");
    await click(/Diplomacy · 6/);
    await page.getByRole("button", { name: "Declare war" }).first().click();
    await expect(canvas).toHaveCount(0);
    await click("Back to map");
    await expect(canvas).toBeVisible({ timeout: 20000 });
    await expect(canvas).not.toHaveAttribute("data-probe", "original");
    await page.reload();
    await click(/^Continue ·/);
    await click("Realm");
    await expect(page.locator(".wonderPanel")).toContainText("Supply road");
    expect(errors).toEqual([]);
  });
}
