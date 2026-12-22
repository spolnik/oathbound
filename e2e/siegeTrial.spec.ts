import { test, expect } from "@playwright/test";
for (const width of [1440, 390])
  test(
    "Tactical siege orders and incoming attacks · " + width,
    async ({ page }) => {
      test.setTimeout(220000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      const shot = (name: string) =>
        page.screenshot({ path: ".cache/siege" + name + width + ".jpg" });
      const attack = width === 1440;
      await page.setViewportSize({ width, height: attack ? 900 : 844 });
      await page.addInitScript(() =>
        localStorage.setItem("oathbound.battleSpeed", "4"),
      );
      await page.goto("/#siege");
      if (!attack) {
        await page.getByRole("button", { name: "Hold the walls" }).click();
        await page.getByRole("button", { name: "Catapult" }).click();
      }
      await page.waitForLoadState("networkidle");
      await shot("Gate");
      await page.getByRole("button", { name: "Begin siege" }).click();
      await expect(page.locator(".orderHeader h2")).toHaveText("Rowan", {
        timeout: 30000,
      });
      await expect(page.locator('canvas[data-gate="closed"]')).toBeVisible();
      await shot("Start");
      const angle = page.getByLabel("Switch camera angle");
      await angle.click();
      await expect(page.getByLabel("3D battlefield")).toHaveAttribute(
        "data-camera",
        "diagonal",
      );
      await shot("Angle");
      await angle.click();
      await expect(page.getByLabel("3D battlefield")).not.toHaveAttribute(
        "data-camera",
        "diagonal",
      );
      if (attack) {
        const move = page.getByRole("button", { name: "Move", exact: true });
        if ((await move.getAttribute("aria-pressed")) !== "true")
          await move.click();
        await shot("Move");
        await page
          .getByRole("button", { name: /^Move to A5 .*Ladder/ })
          .click({ timeout: 8000 });
        await expect(
          page.getByRole("button", { name: "Moved", exact: true }),
        ).toBeVisible();
        await shot("Deck");
      }
      const crew = page.locator(".crewOrder");
      await expect(crew).toContainText(attack ? "Ram" : "Volley");
      await crew.click({ timeout: 8000 });
      await expect(crew).toHaveCount(0);
      if (attack)
        await expect(page.locator(".siegeHud")).toContainText("175/275");
      await page.getByRole("switch", { name: "Auto battle" }).click();
      await expect(page.locator(".fullBoardWarning")).toContainText(
        "Black covenant",
        { timeout: 45000 },
      );
      await shot("Warning");
      await page.waitForFunction(
        () =>
          document
            .querySelector("canvas[data-full-board]")
            ?.getAttribute("data-full-board") === "Black covenant",
        undefined,
        { timeout: 42000 },
      );
      await shot("Hit");
      if (attack)
        await expect(page.locator('canvas[data-gate="open"]')).toBeVisible({
          timeout: 48000,
        });
      await expect(
        page.getByRole("button", { name: "Fight again" }),
      ).toBeVisible({ timeout: 145000 });
      expect(errors).toEqual([]);
    },
  );
