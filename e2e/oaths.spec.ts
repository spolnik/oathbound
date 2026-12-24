import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { startWorld, emptyBook } from "../src/kingdom/world";
import { callKnight } from "../src/kingdom/orders";
import { earnBond, tales } from "../src/kingdom/oaths";
for (const width of [390, 1366])
  test(
    "Hall petition and lasting consequence at " + width,
    async ({ page }) => {
      test.setTimeout(52000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const house = width === 390 ? "hobgoblin" : "human",
        choice = width === 390 ? "road" : "hearth";
      const w = startWorld(0, false, false, house, "River", 2, true),
        book = emptyBook(),
        p = w.sides[0];
      p.castleTier = 3;
      p.built = [1];
      p.upgrades = { 1: 3 };
      p.society!.charge = 24;
      const id = callKnight(w, 0, 3, house === "human" ? 11 : 48)!;
      expect(id).toBeDefined();
      p.save.team[3] = id;
      earnBond(w, 0, p.save.team);
      book.games[0] = w;
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({
        reducedMotion: width === 390 ? "reduce" : "no-preference",
      });
      await seedWorld(page, book);
      const btn = (name: string | RegExp) =>
        page
          .getByRole("button", { name, exact: typeof name === "string" })
          .first();
      async function open() {
        for (const name of ["Kingdoms", "Resume · Day 1", "Summon"])
          await btn(name).click({ timeout: 8000 });
      }
      await open();
      await btn(/Hear petition/).click({ timeout: 5000 });
      const panel = page.getByRole("dialog", { name: "Hall of Vows" });
      await expect(panel).toContainText(tales[house].title);
      expect(
        await panel
          .locator(".oathLine i")
          .evaluateAll((els) =>
            els.every((el) => getComputedStyle(el).backgroundImage !== "none"),
          ),
      ).toBe(true);
      await panel.screenshot({
        path: ".cache/vow-" + width + ".jpg",
        animations: "disabled",
      });
      expect(
        await panel.evaluate((e) => e.scrollWidth - e.clientWidth),
      ).toBeLessThan(2);
      await panel
        .getByRole("button", { name: new RegExp(tales[house][choice][0]) })
        .click();
      await expect(panel).toContainText(tales[house][choice][1]);
      await btn("Close petition").click();
      await page.waitForTimeout(600);
      await page.reload();
      await open();
      await btn(/Recall vow/).click({ timeout: 5000 });
      await expect(panel).toContainText(tales[house][choice][1]);
      await expect(panel.getByRole("button")).toHaveCount(1);
      expect(errors).toEqual([]);
    },
  );

test("rehearse a vow and a focused hunt outside the chronicle", async ({
  page,
}) => {
  await page.goto("/scripts/siege-review.html?vow=elf");
  await page
    .getByRole("button", { name: "Summon", exact: true })
    .first()
    .click({ timeout: 10000 });
  await page.getByRole("button", { name: /Hear petition/ }).click();
  await page.getByRole("button", { name: /Follow the blazes/ }).click();
  await expect(
    page.getByRole("dialog", { name: "Hall of Vows" }),
  ).toContainText("her bow");
  await page.reload();
  await page.getByRole("button", { name: /Gear hunts · 3 of 3/ }).click();
  await page.locator(".masterHunt summary").first().click();
  await expect(
    page.getByRole("button", { name: "Perfect cuts" }).first(),
  ).toBeEnabled();
});

for (const width of [390, 1366])
  test("Preview the petition before fighting at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/scripts/siege-review.html?vow=elf&pair");
    await page
      .getByRole("button", { name: "Choose party", exact: true })
      .first()
      .click();
    const panel = page.locator(".warCouncil");
    const hint = panel.locator(".partyVow");
    await expect(hint).toContainText("can earn a petition");
    const expected = await hint.textContent();
    await panel.locator(".bannerSlot").nth(2).click();
    await panel.locator(".command button").click();
    await expect(hint).not.toHaveText(expected!);
    await expect(hint).toContainText("can earn a petition");
    await hint.scrollIntoViewIfNeeded();
    await expect(hint).toBeInViewport();
    expect(
      await panel.evaluate((n) => n.scrollWidth - n.clientWidth),
    ).toBeLessThan(3);
    await page.screenshot({
      path: ".cache/vow-" + width + ".png",
      animations: "disabled",
    });
  });

for (const width of [390, 1366])
  test("Read a grievance and its ending at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const outcome of ["lost", "won"]) {
      await page.goto("/scripts/siege-review.html?vow=elf&rematch=" + outcome);
      await page
        .getByRole("button", { name: "Summon", exact: true })
        .first()
        .click();
      await page
        .getByRole("button", {
          name: outcome === "lost" ? /A score to settle/ : /Reconciled/,
        })
        .click();
      const panel = page.getByRole("dialog", { name: "Hall of Vows" });
      const scene = panel.getByRole("region", { name: "Rival encounter" });
      await expect(scene).toContainText("Day 19 · Defeat by");
      await expect(scene).toContainText(
        outcome === "lost" ? "earn 8 ore" : "Day 23 · Reconciled · +8 ore",
      );
      if (outcome === "won")
        await expect(scene).toContainText("arrow strike the elm");
      await expect(scene.locator("i")).toHaveCSS(
        "background-image",
        /knights\.webp/,
      );
      await scene.scrollIntoViewIfNeeded();
      expect(
        await panel.evaluate((n) => n.scrollWidth - n.clientWidth),
      ).toBeLessThan(3);
      await page.screenshot({
        path: ".cache/duel-" + outcome + "-" + width + ".png",
        animations: "disabled",
      });
      await panel.getByRole("button", { name: "Close petition" }).click();
    }
  });
