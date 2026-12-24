import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { playOut } from "./battle";
import { emptyBook, startWorld } from "../src/kingdom/world";
import { makeGear, weaponFor, names } from "../src/game";
for (const width of [390, 1366])
  test("Commission a reward at " + width, async ({ page }) => {
    test.setTimeout(80000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const w = startWorld(0, false, false, undefined, "River", 2, true),
      book = emptyBook(),
      p = w.sides[0],
      s = p.save;
    p.moves = 0;
    p.castleTier = 2;
    p.firstClears = [w.map.findIndex((v) => v.kind === "D")];
    s.xp.fill(2900);
    s.gear = s.team.flatMap((owner) =>
      [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
        ...makeGear(slot, set, 6, 5, weaponFor(owner)),
        owner,
        plus: 16,
      })),
    );
    s.goldsmith = { wins: 3, target: "vigil" };
    book.games[0] = w;
    await page.setViewportSize({ width, height: 844 });
    await seedWorld(page, book);
    for (const name of [
      "Kingdoms",
      "Resume · Day 1",
      "Gear hunts · 2 of 2 attack points",
    ])
      await page.getByRole("button", { name, exact: true }).first().click();
    const pane = page.locator(".masterHunt");
    await pane.locator("summary").click();
    const target = names[s.team[1]];
    await pane.getByRole("button", { name: "Arm " + target }).click();
    await pane.getByRole("button", { name: "Hound of Winter" }).click();
    if (width > 400)
      await pane.getByRole("button", { name: "Perfect cuts" }).click();
    await pane.scrollIntoViewIfNeeded();
    await pane.screenshot({ path: ".cache/commission-" + width + ".png" });
    expect(
      await page
        .locator(".huntBook")
        .evaluate((e) => e.scrollWidth - e.clientWidth),
    ).toBeLessThan(3);
    await pane.getByRole("button", { name: "Hunt · 2 AP · 0 MP" }).click();
    await playOut(page);
    const banner = page.getByRole("region", { name: "Focused hunt reward" });
    await expect(banner).toContainText(width > 400 ? "Perfect cuts" : target);
    await banner.screenshot({
      path: ".cache/commission-reward-" + width + ".png",
      animations: "disabled",
    });
    await expect(page.locator(".newTreasure")).toHaveCount(3);
    await page.getByRole("button", { name: "Return to map" }).click();
    await expect(
      page.getByRole("button", { name: /Gear hunts · 0 of 2/ }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
