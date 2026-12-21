import { test, expect } from "@playwright/test";

test("the Fire Mage leaves one scorch per knight and the preview can rewind the impact", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto("/scripts/courtyard.html?mage");
  await expect(page.locator("#veil")).toHaveCount(0, { timeout: 15000 });
  const canvas = page.locator("canvas");
  const time = page.getByRole("slider");
  const attack = page.getByRole("combobox");
  await attack.selectOption({ label: "3 · Veyr · Pyre of dawn" });
  await time.fill("450");
  await expect(canvas).not.toHaveAttribute("data-scorches");
  await page.getByText("Impact", { exact: true }).click();
  await expect(canvas).toHaveAttribute("data-scorches", "4");
  await time.fill("605");
  const first = await canvas.screenshot({
    path: info.outputPath("contact.png"),
  });
  await time.fill("950");
  await expect(canvas).toHaveAttribute("data-scorches", "4");
  expect(first.equals(await canvas.screenshot())).toBe(false);
  await time.fill("450");
  await expect(canvas).not.toHaveAttribute("data-scorches");
  await page.getByRole("button", { name: "Diagonal" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await time.fill("605");
  await expect(canvas).toHaveAttribute("data-scorches", "4");
  await canvas.screenshot({ path: info.outputPath("mobile.png") });
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  expect(errors).toEqual([]);
});

for (const reduced of [false, true]) {
  test(
    "Tower targeting and pause with " +
      (reduced ? "reduced" : "full") +
      " motion",
    async ({ page }) => {
      await page.emulateMedia({
        reducedMotion: reduced ? "reduce" : "no-preference",
      });
      await page.addInitScript(() =>
        localStorage.setItem("oathbound.autoBattle", "off"),
      );
      await page.goto("/");
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      await button("New game").click();
      await button("Tower").click();
      await button("Begin battle").click();
      const field = page.locator(".arena canvas");
      await expect(page.locator(".orders")).toBeVisible({ timeout: 15000 });
      const first = await field.screenshot();
      await page.waitForTimeout(360);
      expect(first.equals(await field.screenshot())).toBe(reduced);
      await expect(button("Pause")).toBeDisabled();
      await page
        .locator(".arena")
        .getByRole("switch", { name: "Auto battle" })
        .click();
      await button("Pause").click();
      await expect(button("Play")).toBeVisible();
      // Allow the switch from the manual layout to settle in the compositor.
      // Then require an identical frame through a second pause interval.
      let paused = await field.screenshot();
      await expect
        .poll(
          async () => {
            const image = await field.screenshot();
            const settled = paused.equals(image);
            paused = image;
            return settled;
          },
          { timeout: 2500 },
        )
        .toBe(true);
      await page.waitForTimeout(290);
      expect(paused.equals(await field.screenshot())).toBe(true);
    },
  );
}
