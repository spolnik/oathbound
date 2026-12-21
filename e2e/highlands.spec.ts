import { test, expect } from "@playwright/test";
const preview = "/scripts/atlas-review.html";
test("losing the terrain context repaints the campaign and restores the same view", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(preview);
  const relief = page.locator(".highlands");
  await expect(relief).toBeVisible({ timeout: 15000 });
  const position = await page.locator(".overland").getAttribute("style");
  await relief.evaluate((canvas: HTMLCanvasElement) => {
    const ext = canvas
      .getContext("webgl2")!
      .getExtension("WEBGL_lose_context")!;
    Object.assign(window, { recoverTerrain: () => ext.restoreContext() });
    ext.loseContext();
  });
  await expect(relief).toBeHidden();
  await expect(page.locator(".guardTerrain")).toBeVisible();
  await expect(page.locator(".mapDetail[data-painted]")).toBeVisible();
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible();
  await page.evaluate(() =>
    (window as Window & { recoverTerrain: () => void }).recoverTerrain(),
  );
  await expect(relief).toBeVisible();
  await expect(page.locator(".guardTerrain")).toBeHidden();
  await expect(page.locator(".overland")).toHaveAttribute("style", position!);
  expect(errors).toEqual([]);
});
test("riding out returns to the same keep with no lingering dust", async ({
  page,
}) => {
  await page.goto(preview);
  await expect(page.locator(".highlands")).toBeVisible({ timeout: 15000 });
  const mount = page.locator(".standardBearer").first();
  const start = await mount.getAttribute("style");
  const ride = page.getByRole("button", { name: "Ride out" });
  await ride.click();
  await expect(page.locator(".hoofDust").first()).toBeVisible();
  await expect(mount).not.toHaveAttribute("style", start!);
  await expect(ride).toBeEnabled();
  await expect(mount).toHaveAttribute("data-walk", "0");
  await expect(mount).toHaveAttribute("style", start!);
  await expect(page.locator(".hoofDust")).toHaveCount(0);
});
test("reduced motion keeps the relief, suppresses the ride and still allows zoom", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(preview);
  const relief = page.locator(".highlands");
  await expect(relief).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".realmSky")).toBeHidden();
  await page.getByRole("button", { name: "Ride out" }).click();
  await expect(page.locator(".hoofDust")).toHaveCount(0);
  const stage = page.locator(".overland");
  const transform = await stage.getAttribute("style");
  await page.getByLabel("Zoom in", { exact: true }).click();
  await expect(stage).not.toHaveAttribute("style", transform!);
  expect(
    await relief.evaluate((el: HTMLCanvasElement) => el.width * el.height),
  ).toBeLessThan(2360000);
});
