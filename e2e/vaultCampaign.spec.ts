import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { emptyBook } from "../src/kingdom/world";
import { xpAtLevel } from "../src/game";

test("Grand dragon hunt · both gates, tactical wave and saved hoard", async ({
  page,
}) => {
  test.setTimeout(155000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const w = newCampaign(0, "grand", false, "Ember"),
    lord = w.sides[0],
    s = lord.save;
  for (const id of s.team) s.xp[id] = xpAtLevel(s, 45);
  const at = w.map.findIndex((v) => v.kind === "D");
  lord.firstClears = [at];
  lord.moves = 0;
  const book = emptyBook();
  book.games[0] = w;
  book.last = 0;
  await seedWorld(page, book);
  await page.reload();
  const go = async () =>
    await page
      .getByRole("button", { name: /^Continue ·/ })
      .first()
      .click();
  await go();
  await page.getByRole("button", { name: /Gear hunts · 1 of 1/ }).click();
  await page
    .getByRole("button", { name: "Replay · 1 AP · 0 MP" })
    .first()
    .click();
  const speed = page.getByTitle("Battle speed");
  await speed.click();
  await speed.click();
  const field = page.locator("canvas[data-auto]");
  for (const wave of ["1", "2", "3"])
    await expect(field).toHaveAttribute("data-wave", wave, { timeout: 35000 });
  await expect(page.locator(".arena.inVault")).toBeVisible();
  await expect(page.locator(".result")).toContainText("Victory", {
    timeout: 50000,
  });
  await expect(
    page
      .getByRole("dialog", { name: "Battle results" })
      .getByRole("heading", { name: "Cinder Signet", exact: true })
      .first(),
  ).toBeVisible();
  await expect(
    page.locator(".vaultDrop canvas[data-model=signet]"),
  ).toBeVisible();
  await expect(
    page.locator(".vaultDrop canvas[data-model=signet]"),
  ).toHaveAttribute("data-reveal", "ready", { timeout: 12000 });
  await page.screenshot({ path: ".cache/vault-real.jpg" });
  await page.getByRole("button", { name: "Return to map" }).click();
  await page.reload();
  await go();
  await expect(
    page.getByRole("button", { name: /Gear hunts · 0 of 1/ }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("Reduced motion and the portrait map keep tactical movement available", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#ashwing");
  await page.getByRole("button", { name: "Enter the vault" }).click();
  await page.getByRole("button", { name: "Portraits", exact: true }).click();
  await page.getByRole("button", { name: /Move to D3/ }).click();
  await page.getByRole("button", { name: /Piercing shot/ }).click();
  await page.getByRole("button", { name: "Target Ashwing" }).click();
  await expect(page.locator(".orderHeader h2")).toHaveText("Aldric");
  await page.getByRole("button", { name: "Brace" }).click();
  await expect(page.locator(".orderHeader h2")).toHaveText("Gareth");
});
