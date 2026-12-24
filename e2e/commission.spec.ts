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
    const worn = s.gear.filter((g) => g.owner === s.team[1]);
    worn[0].inscription = { key: "hunter", value: 18, source: "Ironhold" };
    worn[6].inscription = { key: "ward", value: 8, source: "Ironhold" };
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
    await expect(pane.getByRole("status")).toContainText(
      "No improvement possible",
    );
    await expect(pane.getByRole("status")).toContainText(
      "Iron Vigil from 8% to 0%",
    );
    await pane.getByRole("button", { name: "Cinderwake", exact: true }).click();
    await expect(pane.getByRole("status")).toContainText("New effect");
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

test("Preview the cost of giving up a guarantee, then refit with a compatible mark", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const mode of ["trade", "refit"]) {
    await page.goto("/scripts/siege-review.html?vow=elf&hunt=" + mode);
    await page.getByRole("button", { name: /Gear hunts · 3 of 3/ }).click();
    const card = page
      .locator(".masterHunt")
      .filter({ has: page.locator("summary") });
    await card.first().locator("summary").click();
    await expect(card.first()).toBeVisible();
    if (mode === "trade") {
      await expect(card.first()).toContainText(
        "Win 3 ordinary hunts here today to guarantee Last Vigil",
      );
      await expect(card.first().locator(".huntAdvice")).toHaveCount(0);
    } else {
      await card
        .first()
        .getByRole("button", { name: /Preview for/ })
        .click();
      await expect(
        card.first().locator(".huntPortraits [aria-pressed=true]"),
      ).toHaveCount(1);
      await expect(
        card.first().getByRole("button", { name: "Hunt · 2 AP · 0 MP" }),
      ).toBeEnabled();
      await expect(
        page.getByRole("button", { name: /Gear hunts · 3 of 3/ }),
      ).toBeVisible();
    }
  }
});
