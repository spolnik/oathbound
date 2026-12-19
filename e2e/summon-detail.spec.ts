import { test, expect } from "@playwright/test";
import { heroes, ranks } from "../src/game";

for (const width of [1460, 390])
  test(
    "Imani's complete painting fits single and ten-pull reveals at " + width,
    async ({ page }, info) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1182 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await page.getByRole("button", { name: "New game" }).click();
      await page.getByText("Summon", { exact: true }).click();
      const pool = heroes.filter((id) => ranks[id] === 2);
      // Deterministically select the third Rare to check the original four-column sheet.
      async function summon(n: number) {
        await page
          .getByRole("button", {
            name: n === 1 ? /Summon ×1 100/ : /Summon ×10/,
          })
          .evaluate(
            (button, pick) => {
              const original = Math.random;
              let i = 0;
              Math.random = () => (i++ % 2 === 0 ? 0.12 : pick);
              try {
                (button as HTMLButtonElement).click();
              } finally {
                Math.random = original;
              }
            },
            (pool.indexOf(6) + 0.5) / pool.length,
          );
      }
      for (const n of [1, 10]) {
        await summon(n);
        if (n === 10) await page.locator(".oathCard").first().click();
        const art = page.getByRole("img", { name: "Imani in armor" });
        await expect(art).toBeVisible();
        await expect(art).toHaveCSS("background-size", "400% 100%");
        await expect(art).toHaveCSS("background-repeat", "no-repeat");
        const box = await art.boundingBox();
        expect(box!.height / box!.width).toBeCloseTo(2, 1);
        await page.evaluate(async () => {
          const im = new Image();
          im.src = "/company-1.webp";
          await im.decode();
        });
        await page.screenshot({
          path: info.outputPath("summon-" + n + ".jpg"),
        });
      }
    },
  );
