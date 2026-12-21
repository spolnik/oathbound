import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { emptyBook } from "../src/kingdom/world";
import { xpAtLevel, makeTreasure } from "../src/game";
import { bossGem } from "../src/builds";
import { heirlooms } from "../src/kingdom/heirlooms";
for (const width of [1440, 390])
  test("Build workshop and awakened relic at " + width, async ({ page }) => {
    test.setTimeout(100000);
    page.setDefaultTimeout(10500);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.setViewportSize({ width, height: 900 });
    const w = newCampaign(0, "grand", false, "Heron"),
      book = emptyBook(),
      s = w.sides[0].save,
      id = s.team[0];
    s.xp[id] = xpAtLevel(s, 28);
    s.ore = 40;
    bossGem(s, -1, () => 0);
    const ring = makeTreasure("signet", 4);
    ring.regalia = "Peakkeeper";
    ring.owner = id;
    ring.awakening = 5;
    s.gear.unshift(ring);
    book.games[0] = w;
    book.last = 0;
    await seedWorld(page, book);
    await page.reload();
    const click = (name: RegExp | string) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .first()
        .click();
    const go = async () => {
      await click(/^Continue ·/);
      await click("Knights");
      await click("Mastery");
    };
    await go();
    await click(/War marshal/);
    await click(/Breach/);
    const gem = page.locator(".skillSlot select").first();
    const key = s.builds!.stones.at(-1)!.key;
    await gem.selectOption(key);
    await expect(gem).toHaveValue(key);
    await click(/Corrupt Dragonfire/);
    await expect(page.locator(".corrupt")).toContainText("20% shattered");
    await page.screenshot({ path: ".cache/build" + width + ".jpg" });
    await click("Cancel");
    await page.reload();
    await go();
    await expect(gem).toHaveValue(key);
    await expect(
      page.getByRole("button", { name: /Breach/ }).first(),
    ).toHaveAttribute("aria-pressed", "true");
    await click(/Corrupt Dragonfire/);
    await click("Confirm corruption");
    await expect(page.locator(".buildTree [role=status]")).toContainText(
      /Radiant|Fractured|Shattered/,
    );
    await click("Gear");
    await click("Forge");
    await click("Heirlooms");
    const dlg = page.getByRole("dialog", { name: "Forge" });
    await dlg.getByRole("button", { name: "View original" }).click();
    await dlg.getByRole("button", { name: "Preview awakening" }).click();
    for (const n of width === 390
      ? [29]
      : Array.from({ length: 30 }, (_, i) => i)) {
      await dlg
        .locator(".realmChoices button")
        .nth(Math.floor(n / 5))
        .click();
      await dlg
        .getByRole("button", { name: heirlooms[n][0], exact: true })
        .click();
      const view = dlg.locator(
        'canvas[data-model="heirloom-' +
          String(n).padStart(2, "0") +
          '"][data-awakened=true]',
      );
      await expect(view).toBeVisible();
      await view.scrollIntoViewIfNeeded();
      await page.waitForTimeout(170);
      await page.screenshot({
        path: ".cache/awaken" + width + "-" + n + ".jpg",
      });
      await dlg.getByLabel("Rotate right").click();
      expect(
        await dlg.evaluate((e) => e.scrollWidth - e.clientWidth),
      ).toBeLessThan(3);
    }
    expect(errors).toEqual([]);
  });

test("Awakened heirlooms on the battlefield", async ({ page }) => {
  test.setTimeout(80000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/scripts/courtyard.html?awakened");
  await expect(page.locator("#veil")).toHaveCount(0, { timeout: 25000 });
  const options = await page.locator("#step option").allTextContents();
  await expect(page.locator("#step option:checked")).toContainText(
    "Five arrows",
  );
  for (const name of ["Glass bees", "Phoenix Oath", "Five arrows"]) {
    const index = options.findIndex((t) => t.includes(name));
    expect(index, name).toBeGreaterThanOrEqual(0);
    await page.locator("#step").selectOption({ index });
    await page.getByRole("slider").fill(name === "Five arrows" ? "425" : "360");
    await page.screenshot({
      path: ".cache/field-" + name.replace(" ", "") + ".jpg",
    });
  }
  expect(errors).toEqual([]);
});
