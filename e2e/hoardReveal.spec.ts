import { test, expect } from "@playwright/test";
test("Trial rewards follow the selected lair and disappear on reload", async ({
  page,
}) => {
  test.setTimeout(75000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (
      m.type() === "error" ||
      /invalid (shader|bind)|draw failed|error while parsing|validation error/i.test(
        m.text(),
      )
    )
      errors.push(m.text().slice(0, 220));
  });
  await page.goto("/#ashwing");
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const preview = button(/^Preview hoard/);
  const modal = page.getByRole("dialog", { name: "Trial treasures" });
  const view = modal.locator("canvas");
  await preview.click();
  await expect(view).toHaveAttribute(
    "data-backend",
    /WebGPU|WebGL 2 fallback/,
    { timeout: 15000 },
  );
  await expect(view).toHaveAttribute("data-reveal", "ready", {
    timeout: 12000,
  });
  await button("Zoom in").click();
  await button("Replay reveal").click();
  await expect(view).toHaveAttribute("data-reveal", "arriving");
  await expect(button("Zoom in")).toBeVisible();
  await button("Cinder Signet").click();
  await expect(view).toHaveAttribute("data-model", "signet");
  await button("Target in trial").click();
  await expect(preview).toContainText("Cinder Signet");
  await page.setViewportSize({ width: 390, height: 844 });
  await button("Hunts").click();
  for (const [hall, key] of [
    ["Cathedral", "vesper"],
    ["Necropolis", "thornwake"],
    ["Forge", "sunderspark"],
  ]) {
    await page
      .getByRole("group", { name: "Select dungeon" })
      .getByRole("button", { name: hall })
      .click();
    await preview.click();
    await expect(view).toHaveAttribute("data-model", key);
    await expect(view).toBeVisible({ timeout: 15000 });
    expect(await modal.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(
      true,
    );
    if (hall === "Cathedral") {
      await button("Rimewall").click();
      await button("Target in trial").click();
      await expect(preview).toContainText("Rimewall");
    } else await page.keyboard.press("Escape");
  }
  await button("Ashwing").click();
  await expect(preview).toContainText("Cinder Signet");
  await page.reload();
  await expect(preview).toContainText("Coalheart");
  expect(errors).toEqual([]);
});
for (const mode of ["Balanced", "Performance"]) {
  test(
    mode + " hoard remains interactive without WebGPU or motion",
    async ({ page }) => {
      await page.addInitScript((mode) => {
        Object.defineProperty(navigator, "gpu", { value: undefined });
        localStorage.setItem("oathbound.graphics", mode);
      }, mode);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/#ashwing");
      await page.locator(".previewHoard").click();
      const view = page.locator("dialog canvas");
      await expect(view).toHaveAttribute("data-reveal", "ready", {
        timeout: 15000,
      });
      await expect(view).toHaveAttribute(
        "data-backend",
        mode === "Performance" ? "WebGL 2" : "WebGL 2 fallback",
      );
      await page.getByLabel("Replay reveal").click();
      await expect(view).toHaveAttribute("data-reveal", "ready");
      await page.getByLabel("Rotate right").click();
      if (mode === "Balanced") {
        await view.dispatchEvent("webglcontextlost");
        await expect(view).toHaveAttribute("data-backend", "WebGL 2", {
          timeout: 15000,
        });
      }
      await expect(view).toBeVisible();
    },
  );
}
test("A missing treasure model leaves the illustration and target usable", async ({
  page,
}) => {
  // The production artwork worker also requests the model on a cache miss.
  await page
    .context()
    .route("**/hoard/coalheart.glb", (route) => route.abort());
  await page.goto("/#ashwing");
  await page.locator(".previewHoard").click();
  await expect(page.getByText("Still view · 3D unavailable")).toBeVisible();
  await expect(page.locator(".relicView img")).toBeVisible();
  await page.getByText("Target in trial").click();
  await expect(page.getByText("Enter the vault")).toBeVisible();
});

test("Winning with a different target reveals that piece, replay preserves the roll", async ({
  page,
}) => {
  test.setTimeout(155000);
  await page.addInitScript(() =>
    localStorage.setItem("oathbound.battleSpeed", "4"),
  );
  await page.goto("/#ashwing");
  await page.locator(".previewHoard").click();
  await page.getByRole("button", { name: "Reliquary of Ash" }).click();
  await page.getByRole("button", { name: "Target in trial" }).click();
  await page.getByRole("button", { name: "Enter the vault" }).click();
  await page.getByRole("button", { name: "Portraits", exact: true }).click();
  await page.getByRole("switch", { name: "Auto battle" }).click();
  await expect(
    page.getByRole("heading", { name: "Reliquary of Ash" }),
  ).toBeVisible({ timeout: 115000 });
  const view = page.locator(".vaultTreasure canvas[data-model=reliquary]");
  await expect(view).toHaveAttribute("data-reveal", "ready", {
    timeout: 15000,
  });
  const text = page.locator(".vaultInner p").filter({ hasText: "Roll" });
  const roll = await text.innerText();
  await page.getByLabel("Replay reveal").click();
  await expect(view).toHaveAttribute("data-reveal", "ready", {
    timeout: 12000,
  });
  await expect(text).toHaveText(roll);
});
