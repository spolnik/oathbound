import { test, expect } from "@playwright/test";
import { playOut } from "./battle";

for (const [width, height] of [
  [1366, 768],
  [390, 844],
]) {
  test(
    "Manual targeting and Auto handoff at " + width,
    async ({ page }, info) => {
      test.setTimeout(80000);
      await page.setViewportSize({ width, height });
      const button = (name: RegExp) => page.getByRole("button", { name });
      const auto = page.getByRole("switch", { name: "Auto battle" });
      await page.goto("/");
      await button(/^New game$/).click();
      await expect(auto).toBeChecked();
      await auto.click();
      await page.reload();
      await button(/^Continue$/).click();
      await expect(auto).not.toBeChecked();
      await button(/^Begin battle/).click();
      await button(/^Piercing shot/).click({ timeout: 15000 });
      const arena = page.locator(".arena");
      const field = arena.locator("canvas");
      // A regular campaign keeps rendering while the player decides.
      const actor = arena.locator(".orderHeader h2");
      const before = await actor.innerText();
      const pose = await field.screenshot();
      await page.waitForTimeout(600);
      expect(pose.equals(await field.screenshot())).toBe(false);
      await expect(actor).toHaveText(before);
      // Tap the torso below the bar. No HUD button or confirmation is involved.
      const torso = async (slot: number) => {
        const bar = await arena.locator(".unitHud").nth(slot).boundingBox();
        return {
          x: bar!.x + bar!.width / 2,
          y: bar!.y + bar!.height + (width < 600 ? 37 : 48),
        };
      };
      const target = await torso(6);
      await page.mouse.move(target.x, target.y);
      await page.screenshot({ path: info.outputPath("orders.png") });
      await expect(arena.locator(".aimHint")).toHaveText("Attack Raider 2");
      await page.mouse.click(target.x, target.y);
      await expect(page.locator(".log h2")).toContainText("Piercing shot");
      await expect(page.locator(".orderHeader h2")).toHaveText("Aldric", {
        timeout: 15000,
      });
      await expect(
        page.locator(".enemy .fighter").nth(2).locator("meter"),
      ).not.toHaveAttribute("value", "255");
      await button(/^Switch camera angle/).click();
      await button(/^Zoom in/).click();
      await expect(field).toHaveAttribute("data-camera", "diagonal");
      await button(/^Shield bash/).click();
      const near = await torso(4);
      await page.mouse.move(near.x, near.y);
      await page.mouse.down();
      await page.mouse.move(near.x + 24, near.y + 10, { steps: 5 });
      await page.mouse.up();
      await expect(button(/^Shield bash/)).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      const foe = await torso(4);
      await page.mouse.click(foe.x, foe.y);
      await expect(page.locator(".log h2")).toContainText("Shield bash");
      await expect(
        page.locator(".enemy .fighter").nth(0).locator("meter"),
      ).not.toHaveAttribute("value", "255");
      await expect(arena.locator(".orders")).toBeVisible({ timeout: 15000 });
      await button(/^Portraits/).click();
      await expect(page.locator(".orders")).toBeVisible();
      await page
        .locator(".arena")
        .getByRole("switch", { name: "Auto battle" })
        .click();
      await playOut(page);
      await expect(page.locator(".result h1")).toHaveText("Victory");
      await button(/^Next stage/).click();
      await expect(auto).toBeChecked();
    },
  );
}
test("Skills tabs show a knight, both legendary skills and enemy moves", async ({
  page,
}, info) => {
  const click = (name: RegExp) => page.getByRole("button", { name }).click();
  await page.goto("/");
  await click(/^New game$/);
  await click(/^Knights$/);
  await click(/^Skills$/);
  await expect(page.locator(".skillEntry")).toHaveCount(3);
  await expect(page.locator(".skillBook")).toContainText("Shield bash");
  await click(/^Gallery$/);
  await click(/^Legendary/);
  await click(/^Seraph Legendary/);
  await click(/^Skills$/);
  await expect(page.locator(".skillEntry:not(.enemyArt)")).toHaveCount(4);
  await expect(page.locator(".enemyArt")).toContainText("Judgment of dawn");
  await expect(page.locator(".enemyArt")).toContainText(
    "As an enemy · Full board",
  );
  await expect(page.locator(".skillBook")).toContainText("Dawn chorus");
  await page.screenshot({ path: info.outputPath("book.png") });
  await click(/^Enemies/);
  await click(/^Ashwing Boss/);
  await expect(page.locator(".skillBook")).toContainText("Furnace breath");
  await expect(page.locator(".skillBook")).toContainText("Ember bite");
  await click(/^History$/);
  await expect(page.locator(".story")).toBeVisible();
});

test.describe("Touch controls", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("take over from Auto in wave three and tap the dragon model", async ({
    page,
  }) => {
    test.setTimeout(50000);
    const button = (name: RegExp) => page.getByRole("button", { name });
    await page.goto("/");
    await button(/^New game$/).click();
    await button(/^Dungeons$/).click();
    await button(/Dragon’s Lair/).click();
    await button(/^Begin battle/).click();
    const arena = page.locator(".arena");
    const auto = arena.getByRole("switch", { name: "Auto battle" });
    const speed = page.getByTitle("Battle speed");
    await speed.click();
    await speed.click();
    await expect(arena.locator("canvas")).toHaveAttribute("data-wave", "3", {
      timeout: 30000,
    });
    await auto.click();
    await speed.click();
    await expect(arena.locator(".orders")).toBeVisible();
    const basic = arena.locator(".orderSkills button").first();
    await basic.tap();
    const name = await basic
      .locator("span")
      .evaluate((el) => el.firstChild?.textContent ?? "");
    await expect(arena.locator(".unitHud.dragon")).toBeVisible();
    const bar = await arena.locator(".unitHud.dragon").boundingBox();
    await page.touchscreen.tap(bar!.x + bar!.width / 2, bar!.y + 95);
    await expect(arena.locator(".log h2")).toContainText(name);
    await expect(arena.locator(".orders")).toBeVisible({ timeout: 10000 });
    await button(/^Portraits/).click();
    await expect(button(/^Target Ashwing/)).toHaveCount(1);
    await auto.click();
    await expect(arena.locator(".orders")).toHaveCount(0);
  });
});
test("manual play tracks cooldowns and cannot target later defenders", async ({
  page,
}) => {
  test.setTimeout(50000);
  await page.addInitScript(() =>
    localStorage.setItem("oathbound.battleSpeed", "4"),
  );
  await page.goto("/");
  const button = (name: RegExp) => page.getByRole("button", { name }).first();
  await button(/^New game$/).click();
  await button(/^Dungeons$/).click();
  await button(/Dragon’s Lair/).click();
  await page.locator(".routePreview summary").click();
  await expect(page.locator(".routePreview .face")).toHaveCount(9);
  await page.getByRole("switch", { name: "Auto battle" }).click();
  await button(/^Begin battle/).click();
  await button(/^Portraits/).click();
  await button(/^Piercing shot/).click({ timeout: 15000 });
  await expect(button(/^Target Ashwing/)).toHaveCount(0);
  await button(/^Target Bog Skulker/).click();
  const arena = page.locator(".arena");
  for (let i = 0; i < 3; i++) {
    await arena.locator(".orders").waitFor();
    await arena.locator(".enemy .pickTarget").first().click();
  }
  await expect(button(/^Piercing shot Ready in 2 turns/)).toBeDisabled({
    timeout: 10000,
  });
  await expect(button(/^Quick shot/)).toBeEnabled();
});

for (const width of [1366, 390])
  test(
    "Auto focuses a tapped model or portrait without interrupting play at " +
      width,
    async ({ page }) => {
      test.setTimeout(60000);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
      await page.goto("/");
      const button = (name: RegExp) => page.getByRole("button", { name });
      await button(/^New game$/).click();
      await button(/^Begin battle/).click();
      const arena = page.locator(".arena");
      await expect(arena.locator(".battleLoading")).toHaveCount(0, {
        timeout: 20000,
      });
      await button(/^Pause$/).click();
      const bar = arena.locator(".unitHud").nth(6);
      const pos = await bar.boundingBox();
      const x = pos!.x + pos!.width / 2,
        y = pos!.y + pos!.height + (width === 390 ? 37 : 48);
      const pick = button(/^Focus Raider 2$/);
      await page.mouse.click(x, y);
      await expect(pick).toHaveAttribute("aria-pressed", "true");
      await expect(bar).toHaveClass(/marked/);
      const clear = button(/^Clear focus on Raider 2$/);
      await expect(clear).toBeVisible();
      await expect(bar).toHaveClass(/lockedOn/);
      await expect(arena.locator("canvas")).toHaveAttribute("data-focus", "6");
      await expect(arena.locator(".focusBadge")).toHaveCount(1);
      await expect(arena.locator(".battleBar")).toBeInViewport();
      expect(
        await arena.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(3);
      await page.screenshot({
        path: ".cache/target-" + width + ".jpg",
        quality: 94,
      });
      await clear.click();
      await expect(bar).not.toHaveClass(/lockedOn/);
      await page.mouse.click(x, y);
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 18, y + 12, { steps: 4 });
      await page.mouse.up();
      await expect(pick).toHaveAttribute("aria-pressed", "true");
      await page.mouse.click(pos!.x + pos!.width / 2, pos!.y + 5);
      await expect(pick).toHaveAttribute("aria-pressed", "false");
      await button(/^Portraits/).click();
      await pick.click();
      const auto = arena.getByRole("switch", { name: "Auto battle" });
      await expect(auto).toBeChecked();
      await button(/^Play$/).click();
      await expect(
        arena.locator(".enemy .fighter").nth(2).locator("meter"),
      ).not.toHaveAttribute("value", "255");
      await expect(pick).toHaveAttribute("aria-pressed", "true");
      await auto.click();
      await expect(pick).toHaveCount(0);
      await auto.click();
      await expect(pick).toHaveAttribute("aria-pressed", "false");
    },
  );
