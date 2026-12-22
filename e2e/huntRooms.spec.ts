import { test, expect } from "@playwright/test";
for (const [mode, omen, width] of [
  ["Ashwing", "Vault inferno", 1280],
  ["Cathedral", "Whiteout", 1440],
  ["Necropolis", "Soul tithe", 390],
  ["Forge", "Crucible", 1280],
] as const) {
  test(
    mode + " · read the danger and resolve the boss move",
    async ({ page }) => {
      test.setTimeout(200000);
      const dragon = mode === "Ashwing";
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await page.setViewportSize({ width, height: width === 390 ? 844 : 840 });
      await page.addInitScript(() =>
        localStorage.setItem("oathbound.battleSpeed", "4"),
      );
      await page.goto(dragon ? "/#ashwing" : "/#hunts");
      if (!dragon) await page.getByRole("button", { name: mode }).click();
      const shot = async (name: string) =>
        page.screenshot({ path: ".cache/route" + mode + name + ".jpg" });
      await page.waitForLoadState("networkidle");
      await shot("Intro");
      await page
        .getByRole("button", {
          name: dragon ? "Enter the vault" : "Enter the hunt",
        })
        .click();
      const field = page.locator("canvas[data-auto]");
      await expect(page.locator(".orderHeader h2")).toBeVisible({
        timeout: 30000,
      });
      if (!dragon) await expect(field).toHaveAttribute("data-wave", "1");
      await page.getByRole("switch", { name: "Auto battle" }).click();
      if (!dragon)
        await expect(field).toHaveAttribute("data-wave", "2", {
          timeout: 64000,
        });
      await expect(field).toHaveAttribute("data-omen", omen, {
        timeout: 85000,
      });
      if (!dragon) {
        await expect(field).toHaveAttribute("data-wave", "3");
        await expect(page.locator(".waveProgress")).toContainText(omen, {
          timeout: 10000,
        });
      }
      if (dragon)
        await expect(page.locator(".prophecy")).toContainText("No safe hex");
      await shot("Omen");
      const monitor = dragon
        ? // Check the banner throughout impact, including after the HP update.
          page.evaluate(
            () =>
              new Promise<string[]>((resolve) => {
                const captured: string[] = [];
                function check() {
                  if (
                    document.querySelector(
                      'canvas[data-hazard="Vault inferno"]',
                    )
                  ) {
                    captured.push(
                      document.querySelector(".prophecy")?.textContent ?? "",
                    );
                  } else if (captured.length) {
                    resolve(captured);
                    return;
                  }
                  requestAnimationFrame(check);
                }
                check();
              }),
          )
        : undefined;
      await page.waitForFunction(
        (value) =>
          document
            .querySelector("canvas[data-hazard]")
            ?.getAttribute("data-hazard") === value,
        omen,
        { timeout: 45000 },
      );
      await shot("Hit");
      if (monitor) {
        const warnings = await monitor;
        expect(warnings.every((label) => label.includes("Vault inferno"))).toBe(
          true,
        );
      }
      await expect(
        page.getByRole("button", { name: "Fight again" }),
      ).toBeVisible({ timeout: 95000 });
      expect(errors).toEqual([]);
    },
  );
}
