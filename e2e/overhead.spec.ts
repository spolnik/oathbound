import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(
    "Ashwing · a party cast leaves health and effects visible at " + width,
    async ({ page }) => {
      test.setTimeout(60000);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.addInitScript(() => {
        localStorage.setItem("oathbound.battleSpeed", "4");
        let seed = 47;
        Math.random = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      });
      await page.goto("/#ashwing");
      await page.getByRole("button", { name: "Enter the vault" }).click();
      const tile = page.getByRole("button", { name: /Move to D3/ });
      await expect(tile).toBeVisible({ timeout: 30000 });
      await tile.hover();
      await expect(tile).toHaveCSS("background-color", "rgb(255, 224, 149)");
      await page.getByRole("switch", { name: "Auto battle" }).click();
      const sample = await page.waitForFunction(
        () => {
          const field = document.querySelector(".arena .field");
          if (!field) return;
          const visible = (selector: string) =>
            Array.from(field.querySelectorAll(selector))
              .filter(
                (el) =>
                  getComputedStyle(el).visibility === "visible" &&
                  Number(getComputedStyle(el).opacity) > 0.2 &&
                  el.getBoundingClientRect().width > 0,
              )
              .map((el) => el.getBoundingClientRect());
          const hits = visible(".impactNumber");
          if (hits.length !== 4) return;
          const bars = visible(".unitHud .hpStrip");
          const effects = visible(".unitHud .effects");
          const bounds = field.getBoundingClientRect();
          const boxes = [...hits, ...bars, ...effects];
          return {
            bars: bars.length,
            stacks: effects.length,
            inside: hits.every(
              (b) =>
                b.left >= bounds.left &&
                b.top >= bounds.top &&
                b.bottom <= bounds.bottom &&
                b.right <= bounds.right,
            ),
            clear: boxes.every((a, i) =>
              boxes
                .slice(i + 1)
                .every(
                  (b) =>
                    a.right <= b.left ||
                    b.right <= a.left ||
                    a.bottom <= b.top ||
                    b.bottom <= a.top,
                ),
            ),
          };
        },
        null,
        { timeout: 20000 },
      );
      const result = await sample.jsonValue();
      expect(result).toMatchObject({ bars: 5, inside: true, clear: true });
      expect(result.stacks).toBeGreaterThan(0);
    },
  );
}
