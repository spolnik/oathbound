import { test, expect } from "@playwright/test";
for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test(
    "battle, equip, summon and reload at " + width,
    async ({ page }, info) => {
      await page.setViewportSize({ width, height });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto("/");
      const click = (name: RegExp) =>
        page.getByRole("button", { name }).click();
      await expect(page.getByText("Outrider Camp")).toBeVisible();
      await page.screenshot({
        path: info.outputPath("campaign.png"),
        fullPage: true,
      });
      await click(/Stage 1.2/);
      await expect(
        page.getByRole("button", { name: /Clear 1/ }),
      ).toBeDisabled();
      await click(/Stage 1.1/);
      await click(/Begin battle/i);
      await click(/Pause/);
      await click(/Skip/);
      await click(/View in armory/);
      await click(/Enhance/);
      await click(/^Equip · Aldric/);
      await page.reload();
      await expect(page.getByText("Watch Hill")).toBeVisible();
      await click(/^Armory$/);
      await expect(page.getByText("Unequip · Aldric")).toBeVisible();
      await click(/^Summon$/);
      await expect(page.getByText(/Legendary in 80/)).toBeVisible();
      await expect(page.locator("canvas")).toBeVisible();
      await page.screenshot({
        path: info.outputPath("summon.png"),
        fullPage: true,
      });
      await click(/Summon ×10/);
      await expect(page.locator(".reveal")).toHaveCount(10);
      await click(/^Knights$/);
      await page.locator(".card:enabled").last().click();
      await click(/Add to party/);
      await click(/Replace Aldric/);
      await page.reload();
      await expect(page.getByTitle("Aldric")).toHaveCount(0);
      await expect(page.getByRole("alert")).toHaveCount(0);
      expect(errors).toEqual([]);
    },
  );
}

test("backup round trip", async ({ page }) => {
  await page.goto("/");
  const settings = page.getByRole("button", { name: "Settings" });
  await settings.click();
  const downloaded = page.waitForEvent("download");
  await page.getByText("Export save").click();
  const file = await (await downloaded).path();
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: /Begin battle/i }).click();
  await page.getByText("Skip").click();
  await page.getByText("Next stage").click();
  await settings.click();
  await page.getByLabel("Import a backup").setInputFiles(file);
  await page.getByText("Replace current save").click();
  await page.reload();
  await expect(page.getByText("Outrider Camp")).toBeVisible();
  await expect(page.getByText("0 / 5 stages cleared")).toBeVisible();
});
