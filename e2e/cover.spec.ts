import { test, expect } from "@playwright/test";
import { startWorld, emptyBook, navigation } from "../src/kingdom/world";
import { marchRisk, scoutReach } from "../src/kingdom/exposure";
import { seedWorld } from "./seedKingdom";
for (const valley of [false, true])
  for (const withdraw of [false, true])
    test(
      (withdraw ? "Withdraw" : "Stop short") +
        " in " +
        (valley ? "3D" : "atlas"),
      async ({ page }) => {
        test.setTimeout(52000);
        const errors: string[] = [];
        page.on("pageerror", (err) => errors.push(err.message));
        const w = startWorld(0, false, false, undefined, "River", 2, true),
          book = emptyBook();
        w.sides[1].position = 9802;
        w.sides[1].save.xp.fill(2000);
        if (withdraw) {
          w.sides[0].position = 72;
          w.map[72].next = 8;
        }
        const nav = navigation(w, 0),
          offer = marchRisk(
            w,
            nav,
            scoutReach(w, 0, nav),
            nav.plan(72),
          )!.cover!;
        expect(offer.withdraw).toBe(withdraw);
        book.games[0] = w;
        const width = valley === withdraw ? 390 : 1366;
        await page.setViewportSize({ width, height: 844 });
        await seedWorld(page, book);
        const btn = (name: string | RegExp) =>
          page
            .getByRole("button", { name, exact: typeof name === "string" })
            .first();
        async function resume() {
          await btn("Kingdoms").click();
          await btn("Resume · Day 1").click();
        }
        await resume();
        if (valley) {
          await btn("Explore in 3D").click();
          await expect(page.locator(".valleyWindow canvas")).toHaveAttribute(
            "data-valley",
            "ready",
            { timeout: 15000 },
          );
        }
        if (!withdraw)
          await page
            .locator(
              valley
                ? 'button.valleyPin[data-valley-pin="72"]'
                : '.mapPlace[data-site="72"]',
            )
            .first()
            .press("Enter");
        const warning = page.getByLabel("Interception risk");
        await expect(warning).toBeVisible();
        await page.waitForTimeout(650);
        await page.screenshot({
          animations: "disabled",
          path: ".cache/cover-" + width + "-" + valley + ".png",
        });
        const action = btn(
          (withdraw ? "Withdraw" : "Stop short") + " · " + offer.spent + " MP",
        );
        await expect(action).toBeInViewport();
        await action.click();
        const mp = String(250 - offer.spent) + " MP";
        await expect(btn(/Lead army 1/)).toContainText(mp, { timeout: 10000 });
        await expect(warning).toHaveCount(0);
        await expect(btn(/Review route to/)).toHaveCount(withdraw ? 0 : 1);
        if (!withdraw) {
          await btn(/Review route to/).click();
          await expect(warning).toBeVisible();
        }
        await page.waitForTimeout(500);
        await page.reload();
        await resume();
        await expect(btn(/Lead army 1/)).toContainText(mp);
        if (!withdraw) await expect(warning).toBeVisible();
        expect(errors).toEqual([]);
      },
    );

for (const drill of ["cover", "withdraw"])
  test("Rehearse " + drill + " without a save", async ({ page }) => {
    await page.goto("/scripts/siege-review.html?recovery=" + drill);
    await page
      .getByRole("button", {
        name: drill === "cover" ? /^Stop short/ : /^Withdraw ·/,
      })
      .click();
    if (drill === "cover") {
      await page
        .getByRole("button", { name: "Clear route", exact: true })
        .click();
      await expect(
        page.getByRole("button", { name: /Review route to/ }),
      ).toHaveCount(0);
    }
    await expect(page.getByLabel("Interception risk")).toHaveCount(0, {
      timeout: 10000,
    });
  });
